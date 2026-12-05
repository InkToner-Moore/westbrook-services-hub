// Firebase ID token verification for the Designs endpoints, with Google's signing
// keys cached per isolate (they rotate slowly and say how long to keep them).
// manager.js has an uncached twin used by the manager endpoints.

const SECURETOKEN_JWKS =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

function b64urlDecode(text) {
  const b64 = text.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function decodeJson(part) {
  return JSON.parse(new TextDecoder().decode(b64urlDecode(part)));
}

let keyCache = { keys: null, until: 0 };

/** Fetches Google's JWKS, honouring Cache-Control max-age (default 1 hour). */
export async function fetchGoogleKeys(now = Date.now()) {
  if (keyCache.keys && keyCache.until > now) return keyCache.keys;
  const res = await fetch(SECURETOKEN_JWKS);
  if (!res.ok) throw new Error(`jwks ${res.status}`);
  const { keys } = await res.json();
  const m = /max-age=(\d+)/.exec(res.headers.get('Cache-Control') || '');
  keyCache = { keys: keys || [], until: now + (m ? Number(m[1]) : 3600) * 1000 };
  return keyCache.keys;
}

export function clearKeyCache() {
  keyCache = { keys: null, until: 0 };
}

const importedKeys = new Map();
async function importKey(jwk) {
  let k = importedKeys.get(jwk.kid);
  if (!k) {
    k = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    importedKeys.set(jwk.kid, k);
  }
  return k;
}

/**
 * The claims of a valid Firebase ID token for `project`, or null. Checks the RS256
 * signature against Google's keys, `aud`, `iss`, `sub`, `exp` and `iat`.
 * `deps` lets tests pass their own keys and clock.
 */
export async function verifyIdToken(idToken, project, deps = {}) {
  const now = deps.now ? deps.now() : Date.now();
  const getKeys = deps.getKeys || (() => fetchGoogleKeys(now));
  if (typeof idToken !== 'string' || !project) return null;
  const parts = idToken.split('.');
  if (parts.length !== 3) return null;
  let header;
  let claims;
  try {
    header = decodeJson(parts[0]);
    claims = decodeJson(parts[1]);
  } catch {
    return null;
  }
  if (header.alg !== 'RS256' || typeof header.kid !== 'string') return null;
  const sec = Math.floor(now / 1000);
  if (claims.aud !== project) return null;
  if (claims.iss !== `https://securetoken.google.com/${project}`) return null;
  if (typeof claims.sub !== 'string' || !claims.sub || claims.sub.length > 128) return null;
  if (!(claims.exp > sec) || !(claims.iat <= sec + 300)) return null;
  if (claims.auth_time !== undefined && !(claims.auth_time <= sec + 300)) return null;

  let keys;
  try {
    keys = await getKeys();
  } catch {
    return null;
  }
  const jwk = (keys || []).find((k) => k.kid === header.kid);
  if (!jwk) return null;
  try {
    const key = deps.getKeys ? await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']) : await importKey(jwk);
    const ok = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      key,
      b64urlDecode(parts[2]),
      new TextEncoder().encode(`${parts[0]}.${parts[1]}`),
    );
    return ok ? claims : null;
  } catch {
    return null;
  }
}

/** `Authorization: Bearer <token>` -> token, or ''. */
export function bearer(request) {
  const h = request.headers.get('Authorization') || '';
  return h.startsWith('Bearer ') ? h.slice(7).trim() : '';
}

/** Constant-time string compare (for HARNESS_KEY). */
export function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const ea = new TextEncoder().encode(a);
  const eb = new TextEncoder().encode(b);
  let diff = ea.length ^ eb.length;
  for (let i = 0; i < Math.max(ea.length, eb.length); i++) diff |= (ea[i] || 0) ^ (eb[i] || 0);
  return diff === 0;
}
