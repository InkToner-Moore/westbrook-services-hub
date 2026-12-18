// Minimal Firestore REST client for the Designs worker: typed value conversion,
// get, query by field, and atomic multi-write commits with preconditions.

import { googleAccessToken } from '../manager.js';

const tokenCache = new Map(); // client_email -> { token, until }

/** A cached OAuth token for the service account (re-minted 5 minutes before expiry). */
export async function datastoreToken(sa, now = Date.now()) {
  const hit = tokenCache.get(sa.client_email);
  if (hit && hit.until > now) return hit.token;
  const token = await googleAccessToken(sa, 'https://www.googleapis.com/auth/datastore');
  tokenCache.set(sa.client_email, { token, until: now + 55 * 60 * 1000 });
  return token;
}

// ---- value conversion ------------------------------------------------------------

export function toValue(v) {
  if (v === null) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isSafeInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.filter((x) => x !== undefined).map(toValue) } };
  if (typeof v === 'object') return { mapValue: { fields: toFields(v) } };
  throw new Error(`cannot store ${typeof v}`);
}

export function toFields(obj) {
  const out = {};
  for (const [k, v] of Object.entries(obj)) if (v !== undefined) out[k] = toValue(v);
  return out;
}

export function fromValue(val) {
  if (!val || typeof val !== 'object') return null;
  if ('nullValue' in val) return null;
  if ('booleanValue' in val) return val.booleanValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('stringValue' in val) return val.stringValue;
  if ('timestampValue' in val) return val.timestampValue;
  if ('arrayValue' in val) return (val.arrayValue.values || []).map(fromValue);
  if ('mapValue' in val) return fromFields(val.mapValue.fields || {});
  return null;
}

export function fromFields(fields) {
  const out = {};
  for (const [k, v] of Object.entries(fields || {})) out[k] = fromValue(v);
  return out;
}

// ---- client ------------------------------------------------------------------------

export function firestoreClient(sa, { fetchImpl = fetch } = {}) {
  const project = sa.project_id;
  const root = `projects/${project}/databases/(default)/documents`;
  const base = `https://firestore.googleapis.com/v1/${root}`;
  const name = (path) => `${root}/${path}`;

  async function call(url, init = {}) {
    const token = await datastoreToken(sa);
    return fetchImpl(url, {
      ...init,
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...(init.headers || {}) },
    });
  }

  return {
    project,
    name,

    /** { data, updateTime } or null when the doc does not exist. */
    async get(path) {
      const res = await call(`${base}/${path}`);
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`firestore get ${res.status}`);
      const doc = await res.json();
      return { data: fromFields(doc.fields), updateTime: doc.updateTime };
    },

    /** Docs in `collection` whose `field` equals `value` (at most `limit`). */
    async findBy(collection, field, value, limit = 2) {
      const res = await call(`${base}:runQuery`, {
        method: 'POST',
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: collection }],
            where: { fieldFilter: { field: { fieldPath: field }, op: 'EQUAL', value: toValue(value) } },
            limit,
          },
        }),
      });
      if (!res.ok) throw new Error(`firestore query ${res.status}`);
      const rows = await res.json();
      return rows
        .filter((r) => r.document)
        .map((r) => ({ id: r.document.name.split('/').pop(), data: fromFields(r.document.fields), updateTime: r.document.updateTime }));
    },

    /**
     * Atomic batch. Each write is one of:
     *   { set: path, data, mustExist?, updateTime?, mustNotExist? }   full replace
     *   { patch: path, data, remove?: [field], updateTime? }          listed fields only
     *   { del: path, updateTime?, mustExist? }
     * `updateTime` is an optimistic-lock precondition. Throws 'conflict' on a failed one.
     */
    async commit(writes) {
      const body = {
        writes: writes.map((w) => {
          const pre = w.updateTime
            ? { currentDocument: { updateTime: w.updateTime } }
            : w.mustNotExist
              ? { currentDocument: { exists: false } }
              : w.mustExist
                ? { currentDocument: { exists: true } }
                : {};
          if (w.del) return { delete: name(w.del), ...pre };
          if (w.set) return { update: { name: name(w.set), fields: toFields(w.data) }, ...pre };
          const fields = toFields(w.data || {});
          const mask = [...Object.keys(fields), ...(w.remove || [])];
          return {
            update: { name: name(w.patch), fields },
            updateMask: { fieldPaths: mask.map((f) => (/^[A-Za-z_][A-Za-z0-9_]*$/.test(f) ? f : `\`${f}\``)) },
            ...(Object.keys(pre).length ? pre : { currentDocument: { exists: true } }),
          };
        }),
      };
      const res = await call(`${base}:commit`, { method: 'POST', body: JSON.stringify(body) });
      if (res.status === 409 || res.status === 400 || res.status === 412) {
        const text = await res.text();
        if (/FAILED_PRECONDITION|ALREADY_EXISTS|NOT_FOUND|ABORTED/.test(text) || res.status !== 400) throw new Error('conflict');
        throw new Error(`firestore commit 400`);
      }
      if (res.status === 404) throw new Error('conflict');
      if (!res.ok) throw new Error(`firestore commit ${res.status}`);
      return res.json();
    },
  };
}
