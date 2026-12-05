// Designs: published pages, image assets and the staff endpoints that change them.
// Only active when the worker has a DESIGNS KV binding (see wrangler.toml [env.dev]).
//
// KV keys
//   asset:<sha256>   WebP bytes, immutable
//   pub:<code>       the published page as one complete HTML string
//   alias:<slug>     -> <code>
//
// Public (no auth): GET /d/<codeOrAlias>, GET /d/<code>/qr.svg, GET /a/<hash>
// Staff (Firebase ID token in Authorization): /designs/* (see route() below).
// Manager actions also need the PIN in the body, every time, checked here.
// The same API also answers under /d/_api/designs/*, so on a routed domain the
// staff app can call it same-origin (and the colo cache can hold PIN counts).

import { renderDocument, renderNotAvailableDocument } from '../../../shared/design/render.ts';
import { qrSvg } from '../../../shared/design/qr.ts';
import { safeParseDesign, SCHEMA_VERSION } from '../../../shared/design/schema.ts';
import { aliasProblem, generateCode, isCode, normalizeAlias, parseLookup } from '../../../shared/design/codes.ts';
import { bearer, safeEqual, verifyIdToken } from './auth.js';
import { clientKey, defaultPinLimiter } from './ratelimit.js';
import { firestoreClient } from './firestore.js';
import { hashPin } from '../manager.js';

const MAX_ASSET_BYTES = 2 * 1024 * 1024;
const MAX_IMPORT_BYTES = 900 * 1024;
const COLLECTION = 'designs';
const ARCHIVE = 'deletedDesigns';

export function isDesignsPath(pathname) {
  return pathname.startsWith('/designs/') || pathname.startsWith('/d/') || pathname.startsWith('/a/');
}

// ---- config ------------------------------------------------------------------------

function config(env) {
  const prod = env.DESIGNS_ENV === 'prod';
  const saJson = prod ? env.FIREBASE_SA_PROD : env.FIREBASE_SA;
  let sa = null;
  try {
    sa = saJson ? JSON.parse(saJson) : null;
  } catch {
    sa = null;
  }
  const publicBase = (env.PUBLIC_BASE || '').replace(/\/+$/, '');
  return {
    sa,
    project: sa?.project_id || '',
    publicBase,
    staffBase: (env.STAFF_BASE || `${publicBase}/staff/designs`).replace(/\/+$/, ''),
    allowed: (env.ALLOWED_ORIGIN || '').split(',').map((o) => o.trim()).filter(Boolean),
  };
}

// ---- responses ---------------------------------------------------------------------

function cors(cfg, origin) {
  const allow = origin && cfg.allowed.includes(origin) ? origin : cfg.allowed[0] || '';
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Asset-Hash',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function json(body, status, headers) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers },
  });
}

const PAGE_HEADERS = {
  'Content-Type': 'text/html; charset=utf-8',
  'X-Robots-Tag': 'noindex, nofollow',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  // No scripts at all; styles inline; images and fonts from this site only.
  'Content-Security-Policy':
    "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'",
};

function page(html, status, cacheSeconds) {
  return new Response(html, {
    status,
    headers: { ...PAGE_HEADERS, 'Cache-Control': `public, max-age=${cacheSeconds}` },
  });
}

const notAvailable = () => page(renderNotAvailableDocument(), 404, 30);

// ---- helpers -----------------------------------------------------------------------

function publicUrl(cfg, design) {
  return `${cfg.publicBase}/d/${design.alias || design.code}`;
}

/** The static HTML for a published design. `alias` is the link its QR should use. */
export function renderPublished(design, cfg) {
  return renderDocument(design, {
    title: design.title,
    mode: 'public',
    assetUrl: (h) => `/a/${h}`,
    fontBase: '/design-fonts/',
    thisDesignUrl: publicUrl(cfg, design),
  });
}

async function sha256Hex(buf) {
  const d = await crypto.subtle.digest('SHA-256', buf);
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function isWebp(bytes) {
  return (
    bytes.length > 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && // RIFF
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50 // WEBP
  );
}

async function readJson(request, limit = 64 * 1024) {
  const len = Number(request.headers.get('Content-Length') || 0);
  if (len > limit) throw Object.assign(new Error('too_large'), { status: 413 });
  const text = await request.text();
  if (text.length > limit) throw Object.assign(new Error('too_large'), { status: 413 });
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    throw Object.assign(new Error('bad_json'), { status: 400 });
  }
}

/** Firestore data -> a validated Design whose id and code are its doc id, or null. */
function asDesign(data, docId) {
  if (!data || data.id !== docId || data.code !== docId) return null;
  const r = safeParseDesign(data);
  return r.success ? r.data : null;
}

/**
 * The manager PIN, checked on the server for every manager action. With PIN_PEPPER
 * set, the hash in accessPins/manager is compared here; otherwise the shared worker
 * checks it through the MANAGER service binding (same PIN, same pepper).
 * Returns 'ok' | 'wrong' | 'not_set' | 'error'.
 */
async function pinCheck(env, cfg, fs, idToken, pin) {
  if (typeof pin !== 'string' || !/^\d{4,8}$/.test(pin)) return 'wrong';
  if (env.PIN_PEPPER) {
    const doc = await fs.get('accessPins/manager');
    if (!doc?.data?.pinHash) return 'not_set';
    return (await hashPin(pin, env.PIN_PEPPER)) === doc.data.pinHash ? 'ok' : 'wrong';
  }
  if (env.MANAGER && env.MANAGER_ORIGIN) {
    const res = await env.MANAGER.fetch('https://manager.internal/manager/unlock', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: env.MANAGER_ORIGIN },
      body: JSON.stringify({ idToken, pin }),
    });
    if (res.status === 200) return 'ok';
    if (res.status === 403) return 'wrong';
    if (res.status === 409) return 'not_set';
    return 'error';
  }
  return 'error';
}

// ---- public routes -----------------------------------------------------------------

async function lookupCode(env, fs, segment) {
  const ref = parseLookup(segment);
  if (!ref) return null;
  if ('code' in ref) return { code: ref.code, viaAlias: null };
  const code = await env.DESIGNS.get(`alias:${ref.alias}`);
  if (code && isCode(code)) return { code, viaAlias: ref.alias };
  // KV is eventually consistent: a brand-new alias may not be visible here yet.
  if (!fs) return null;
  const hits = await fs.findBy(COLLECTION, 'alias', ref.alias, 5);
  const hit = hits.find((h) => h.data.status === 'published');
  return hit ? { code: hit.id, viaAlias: ref.alias } : null;
}

async function servePage(env, cfg, ctx, segment) {
  const fs = cfg.sa ? firestoreClient(cfg.sa) : null;
  const found = await lookupCode(env, fs, segment);
  if (!found) return notAvailable();
  const html = await env.DESIGNS.get(`pub:${found.code}`);
  if (html) return page(html, 200, 60);
  // Not in KV (yet): only a published Firestore doc may be rendered.
  if (!fs) return notAvailable();
  const doc = await fs.get(`${COLLECTION}/${found.code}`);
  const design = doc && doc.data.status === 'published' ? asDesign(doc.data, found.code) : null;
  if (!design) return notAvailable();
  // Render only. Writing KV here could bring back a page deleted meanwhile; the
  // publish endpoints are the only writers of pub:<code>.
  return page(renderPublished(design, cfg), 200, 60);
}

async function serveQr(env, cfg, segment) {
  const fs = cfg.sa ? firestoreClient(cfg.sa) : null;
  const found = await lookupCode(env, fs, segment);
  if (!found) return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'public, max-age=30' } });
  let design = null;
  if (fs) {
    const doc = await fs.get(`${COLLECTION}/${found.code}`);
    design = doc && doc.data.status === 'published' ? doc.data : null;
  }
  if (!design) return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'public, max-age=30' } });
  const svg = qrSvg(`${cfg.publicBase}/d/${found.viaAlias || design.alias || design.code}`, { border: 2, title: design.title });
  return new Response(svg, {
    headers: {
      'Content-Type': 'image/svg+xml',
      'Cache-Control': 'public, max-age=300',
      'Access-Control-Allow-Origin': '*',
      'X-Robots-Tag': 'noindex',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'",
    },
  });
}

async function serveAsset(env, hash) {
  if (!/^[0-9a-f]{64}$/.test(hash)) return new Response('Not found', { status: 404 });
  const buf = await env.DESIGNS.get(`asset:${hash}`, 'arrayBuffer');
  if (!buf) return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'public, max-age=30' } });
  return new Response(buf, {
    headers: {
      'Content-Type': 'image/webp',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Access-Control-Allow-Origin': '*',
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex',
    },
  });
}

// ---- staff routes ------------------------------------------------------------------

async function uploadAsset(request, env) {
  const len = Number(request.headers.get('Content-Length') || 0);
  if (len > MAX_ASSET_BYTES) return [413, { error: 'too_large' }];
  const claimed = (request.headers.get('X-Asset-Hash') || '').toLowerCase();
  if (/^[0-9a-f]{64}$/.test(claimed)) {
    const head = await env.DESIGNS.get(`asset:${claimed}`, 'stream');
    if (head) {
      await head.cancel();
      return [200, { hash: claimed, existed: true }];
    }
  }
  const buf = await request.arrayBuffer();
  if (buf.byteLength > MAX_ASSET_BYTES) return [413, { error: 'too_large' }];
  const bytes = new Uint8Array(buf);
  if (!isWebp(bytes)) return [415, { error: 'webp_only' }];
  const hash = await sha256Hex(buf);
  if (claimed && claimed !== hash) return [400, { error: 'hash_mismatch' }];
  await env.DESIGNS.put(`asset:${hash}`, buf);
  return [201, { hash, existed: false }];
}

/** Writes for archiving a design: copy to deletedDesigns, delete the original. */
function archiveWrites(code, data, updateTime, extra) {
  return [
    { set: `${ARCHIVE}/${code}`, data: { ...data, deletedAt: new Date().toISOString(), ...extra } },
    { del: `${COLLECTION}/${code}`, updateTime },
  ];
}

async function cleanupKv(env, code, alias) {
  const jobs = [env.DESIGNS.delete(`pub:${code}`)];
  if (alias) {
    // Only drop the alias key if it still points here (it may have moved).
    const at = await env.DESIGNS.get(`alias:${alias}`);
    if (at === code) jobs.push(env.DESIGNS.delete(`alias:${alias}`));
  }
  await Promise.all(jobs);
}

async function aliasTaken(env, fs, slug, exceptCode) {
  const kv = await env.DESIGNS.get(`alias:${slug}`);
  if (kv && kv !== exceptCode) return true;
  const hits = await fs.findBy(COLLECTION, 'alias', slug, 2);
  return hits.some((h) => h.id !== exceptCode);
}

async function publish(env, cfg, fs, code, body) {
  const doc = await fs.get(`${COLLECTION}/${code}`);
  if (!doc) return [404, { error: 'not_found' }];
  if (doc.data.status !== 'draft') return [409, { error: 'already_published' }];
  const draft = asDesign(doc.data, code);
  if (!draft) return [422, { error: 'invalid_design' }];
  if (draft.replacesCode) return [409, { error: 'use_replace' }];

  let alias;
  if (body.alias) {
    alias = normalizeAlias(body.alias);
    const problem = aliasProblem(alias);
    if (problem) return [400, { error: 'bad_alias', problem }];
    if (await aliasTaken(env, fs, alias, code)) return [409, { error: 'alias_taken' }];
  }
  const now = new Date().toISOString();
  const published = { ...draft, status: 'published', publishedAt: now, updatedAt: now, alias: alias || undefined };
  // Render before any write, so a design that cannot render never goes live.
  const html = renderPublished(published, cfg);
  // Firestore next: if KV then fails, GET /d falls back to rendering from Firestore.
  await fs.commit([
    {
      patch: `${COLLECTION}/${code}`,
      data: { status: 'published', publishedAt: now, updatedAt: now, ...(alias ? { alias } : {}) },
      remove: alias ? [] : ['alias'],
      updateTime: doc.updateTime,
    },
  ]);
  await env.DESIGNS.put(`pub:${code}`, html);
  if (alias) await env.DESIGNS.put(`alias:${alias}`, code);
  return [200, { code, alias: alias || null, publishedAt: now, url: publicUrl(cfg, published) }];
}

async function setAlias(env, cfg, fs, code, body) {
  const doc = await fs.get(`${COLLECTION}/${code}`);
  if (!doc) return [404, { error: 'not_found' }];
  if (doc.data.status !== 'published') return [409, { error: 'not_published' }];
  const old = doc.data.alias || null;
  const want = body.alias ? normalizeAlias(body.alias) : null;
  if (want === old) return [200, { code, alias: old }];
  if (want) {
    const problem = aliasProblem(want);
    if (problem) return [400, { error: 'bad_alias', problem }];
    if (await aliasTaken(env, fs, want, code)) return [409, { error: 'alias_taken' }];
  }
  const now = new Date().toISOString();
  await fs.commit([
    want
      ? { patch: `${COLLECTION}/${code}`, data: { alias: want, updatedAt: now }, updateTime: doc.updateTime }
      : { patch: `${COLLECTION}/${code}`, data: { updatedAt: now }, remove: ['alias'], updateTime: doc.updateTime },
  ]);
  if (want) await env.DESIGNS.put(`alias:${want}`, code);
  // The page's own "this design" QR uses the custom link, so re-render it.
  const current = asDesign({ ...doc.data, alias: want || undefined, updatedAt: now }, code);
  if (current) await env.DESIGNS.put(`pub:${code}`, renderPublished(current, cfg));
  if (old) {
    const at = await env.DESIGNS.get(`alias:${old}`);
    if (at === code) await env.DESIGNS.delete(`alias:${old}`);
  }
  return [200, { code, alias: want }];
}

/**
 * Publish the new draft in place of the design it replaces. Order matters so that a
 * failure part-way never leaves both without a page:
 *   1. one Firestore commit: new -> published (taking the old alias), old -> archived
 *   2. KV: pub:<new>, alias -> new, then drop pub:<old>
 * If step 2 fails, GET /d renders the new design from Firestore, and the old code
 * shows the neutral page because its doc is gone.
 */
async function replace(env, cfg, fs, newCode) {
  const doc = await fs.get(`${COLLECTION}/${newCode}`);
  if (!doc) return [404, { error: 'not_found' }];
  if (doc.data.status !== 'draft') return [409, { error: 'already_published' }];
  const draft = asDesign(doc.data, newCode);
  if (!draft) return [422, { error: 'invalid_design' }];
  const oldCode = draft.replacesCode;
  if (!oldCode) return [400, { error: 'nothing_to_replace' }];
  const old = await fs.get(`${COLLECTION}/${oldCode}`);
  if (!old || old.data.status !== 'published') return [409, { error: 'old_not_published' }];

  const alias = old.data.alias || null;
  const now = new Date().toISOString();
  const published = { ...draft, status: 'published', publishedAt: now, updatedAt: now, alias: alias || undefined };
  // Render before any write: the old design is archived in the same commit.
  const html = renderPublished(published, cfg);
  const oldData = { ...old.data };
  delete oldData.alias;
  await fs.commit([
    {
      patch: `${COLLECTION}/${newCode}`,
      data: { status: 'published', publishedAt: now, updatedAt: now, ...(alias ? { alias } : {}) },
      remove: alias ? [] : ['alias'],
      updateTime: doc.updateTime,
    },
    ...archiveWrites(oldCode, oldData, old.updateTime, { replacedBy: newCode, ...(alias ? { aliasMovedTo: newCode, alias } : {}) }),
  ]);
  await env.DESIGNS.put(`pub:${newCode}`, html);
  if (alias) await env.DESIGNS.put(`alias:${alias}`, newCode);
  await env.DESIGNS.delete(`pub:${oldCode}`);
  return [200, { code: newCode, alias, replaced: oldCode, publishedAt: now, url: publicUrl(cfg, published) }];
}

async function remove(env, fs, code) {
  const doc = await fs.get(`${COLLECTION}/${code}`);
  if (!doc) return [404, { error: 'not_found' }];
  if (doc.data.status !== 'published') return [409, { error: 'not_published' }];
  const alias = doc.data.alias || null;
  await fs.commit(archiveWrites(code, doc.data, doc.updateTime, {}));
  await cleanupKv(env, code, alias);
  return [200, { code, deleted: true }];
}

async function importDraft(cfg, fs, body) {
  const now = new Date().toISOString();
  for (let attempt = 0; attempt < 3; attempt++) {
    const code = generateCode();
    const candidate = {
      ...body,
      id: code,
      code,
      status: 'draft',
      source: 'claude',
      locked: body.locked ?? true,
      createdAt: now,
      updatedAt: now,
      schemaVersion: SCHEMA_VERSION,
    };
    delete candidate.alias;
    delete candidate.publishedAt;
    delete candidate.replacesCode;
    const parsed = safeParseDesign(candidate);
    if (!parsed.success) {
      return [422, { error: 'invalid_design', issues: parsed.error.issues.slice(0, 20).map((i) => ({ path: i.path.join('.'), message: i.message })) }];
    }
    try {
      await fs.commit([{ set: `${COLLECTION}/${code}`, data: parsed.data, mustNotExist: true }]);
    } catch (e) {
      if (e.message === 'conflict') continue;
      throw e;
    }
    const staffUrl = `${cfg.staffBase}/${code}`;
    return [201, { code, staffUrl, staffQrSvg: qrSvg(staffUrl, { border: 2, title: 'Staff QR, draft' }) }];
  }
  return [503, { error: 'try_again' }];
}

// ---- router ------------------------------------------------------------------------

async function staffApi(request, env, cfg, path) {
  if (!cfg.sa) return [500, { error: 'not_configured' }];
  const fs = firestoreClient(cfg.sa);

  if (path === '/designs/import' && request.method === 'POST') {
    if (!env.HARNESS_KEY || !safeEqual(bearer(request), env.HARNESS_KEY)) return [401, { error: 'unauthorized' }];
    return importDraft(cfg, fs, await readJson(request, MAX_IMPORT_BYTES));
  }

  const idToken = bearer(request);
  const claims = await verifyIdToken(idToken, cfg.project);
  if (!claims) return [401, { error: 'not_signed_in' }];

  if (path === '/designs/assets' && request.method === 'POST') return uploadAsset(request, env);

  const m = /^\/designs\/([a-z0-9]{8})(?:\/(publish|alias|replace))?$/.exec(path);
  if (!m || !isCode(m[1])) return [404, { error: 'not_found' }];
  const [, code, action] = m;
  const isManagerAction =
    (action === 'publish' && request.method === 'POST') ||
    (action === 'alias' && request.method === 'PUT') ||
    (action === 'replace' && request.method === 'POST') ||
    (!action && request.method === 'DELETE');
  if (!isManagerAction) return [405, { error: 'method_not_allowed' }];

  const body = await readJson(request);
  const limiter = defaultPinLimiter();
  const key = clientKey(request);
  const gate = await limiter.reserve(key);
  if (!gate.allowed) return [429, { error: 'too_many_tries', retryAfter: gate.retryAfter }];
  const pin = await pinCheck(env, cfg, fs, idToken, body.pin);
  if (pin === 'wrong') return [403, { error: 'wrong_pin', triesLeft: gate.left }];
  await limiter.refund(key);
  if (pin === 'not_set') return [409, { error: 'no_pin_set' }];
  if (pin !== 'ok') return [502, { error: 'pin_check_failed' }];

  if (action === 'publish') return publish(env, cfg, fs, code, body);
  if (action === 'alias') return setAlias(env, cfg, fs, code, body);
  if (action === 'replace') return replace(env, cfg, fs, code);
  return remove(env, fs, code);
}

export async function handleDesigns(request, env, ctx) {
  const cfg = config(env);
  const url = new URL(request.url);
  let path = url.pathname;
  if (path.startsWith('/d/_api/')) path = path.slice('/d/_api'.length);
  const origin = request.headers.get('Origin') || '';

  if (path.startsWith('/designs/')) {
    const headers = cors(cfg, origin);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (origin && !cfg.allowed.includes(origin)) return json({ error: 'forbidden_origin' }, 403, headers);
    try {
      const [status, body] = await staffApi(request, env, cfg, path);
      return json(body, status, headers);
    } catch (e) {
      if (e && e.status) return json({ error: e.message }, e.status, headers);
      if (e && e.message === 'conflict') return json({ error: 'changed_meanwhile' }, 409, headers);
      return json({ error: 'designs_failed' }, 500, headers);
    }
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
  try {
    if (path.startsWith('/a/')) return await serveAsset(env, path.slice(3));
    const qr = /^\/d\/([^/]+)\/qr\.svg$/.exec(path);
    if (qr) return await serveQr(env, cfg, qr[1]);
    const d = /^\/d\/([^/]+)\/?$/.exec(path);
    if (d) return await servePage(env, cfg, ctx, d[1]);
  } catch {
    return notAvailable();
  }
  return notAvailable();
}
