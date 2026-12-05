import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { bearer, clearKeyCache, fetchGoogleKeys, safeEqual, verifyIdToken } from './auth.js';

const fixedMs = 1_800_000_000_000;
const fixedSeconds = fixedMs / 1000;
const claims = {
  aud: 'proj',
  iss: 'https://securetoken.google.com/proj',
  sub: 'design-user',
  exp: fixedSeconds + 3600,
  iat: fixedSeconds,
};
const header = { alg: 'RS256', kid: 'k1' };
const rsa = {
  name: 'RSASSA-PKCS1-v1_5',
  hash: 'SHA-256',
  modulusLength: 2048,
  publicExponent: new Uint8Array([1, 0, 1]),
};

const encodeJson = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');

async function signToken(privateKey, payload = claims, tokenHeader = header) {
  const message = `${encodeJson(tokenHeader)}.${encodeJson(payload)}`;
  const signature = await crypto.subtle.sign(rsa.name, privateKey, new TextEncoder().encode(message));
  return `${message}.${Buffer.from(signature).toString('base64url')}`;
}

beforeEach(clearKeyCache);
afterEach(() => vi.unstubAllGlobals());

describe('verifyIdToken', () => {
  let keyPair;
  let token;
  let deps;

  beforeAll(async () => {
    keyPair = await crypto.subtle.generateKey(rsa, true, ['sign', 'verify']);
    const jwk = { ...await crypto.subtle.exportKey('jwk', keyPair.publicKey), kid: 'k1' };
    deps = { getKeys: async () => [jwk], now: () => fixedMs };
    token = await signToken(keyPair.privateKey);
  });

  it('returns the claims of a valid token', async () => {
    expect(await verifyIdToken(token, 'proj', deps)).toEqual(claims);
  });

  it.each([
    ['wrong audience', { aud: 'other' }],
    ['wrong issuer', { iss: 'https://securetoken.google.com/other' }],
    ['expired token', { exp: fixedSeconds - 1 }],
    ['issue time more than 300 seconds ahead', { iat: fixedSeconds + 301 }],
    ['empty subject', { sub: '' }],
  ])('rejects a signed token with %s', async (_reason, overrides) => {
    const invalid = await signToken(keyPair.privateKey, { ...claims, ...overrides });
    expect(await verifyIdToken(invalid, 'proj', deps)).toBeNull();
  });

  it.each(['none', 'HS256'])('rejects alg %s', async (alg) => {
    const invalid = await signToken(keyPair.privateKey, claims, { ...header, alg });
    expect(await verifyIdToken(invalid, 'proj', deps)).toBeNull();
  });

  it('rejects an unknown key ID', async () => {
    const invalid = await signToken(keyPair.privateKey, claims, { ...header, kid: 'unknown' });
    expect(await verifyIdToken(invalid, 'proj', deps)).toBeNull();
  });

  it('rejects a changed subject with the original signature', async () => {
    const [encodedHeader, , signature] = token.split('.');
    const payload = encodeJson({ ...claims, sub: 'different-user' });
    expect(await verifyIdToken(`${encodedHeader}.${payload}.${signature}`, 'proj', deps)).toBeNull();
  });

  it('rejects a token signed by another key with the same key ID', async () => {
    const otherKeyPair = await crypto.subtle.generateKey(rsa, true, ['sign', 'verify']);
    const invalid = await signToken(otherKeyPair.privateKey);
    expect(await verifyIdToken(invalid, 'proj', deps)).toBeNull();
  });

  it.each([123, 'header.payload'])('rejects malformed input %s', async (invalid) => {
    expect(await verifyIdToken(invalid, 'proj', deps)).toBeNull();
  });

  it('returns null when fetching keys fails', async () => {
    const getKeys = vi.fn().mockRejectedValue(new Error('keys unavailable'));
    expect(await verifyIdToken(token, 'proj', { ...deps, getKeys })).toBeNull();
    expect(getKeys).toHaveBeenCalledOnce();
  });
});

it('fetchGoogleKeys reuses keys until the Cache-Control max-age expires', async () => {
  const firstKeys = [{ kid: 'k1' }];
  const rotatedKeys = [{ kid: 'k2' }];
  const response = (keys) => Response.json({ keys }, { headers: { 'Cache-Control': 'public, max-age=100' } });
  const fetchMock = vi.fn()
    .mockResolvedValueOnce(response(firstKeys))
    .mockResolvedValueOnce(response(rotatedKeys));
  vi.stubGlobal('fetch', fetchMock);

  expect(await fetchGoogleKeys(fixedMs)).toEqual(firstKeys);
  expect(await fetchGoogleKeys(fixedMs + 99_000)).toEqual(firstKeys);
  expect(fetchMock).toHaveBeenCalledTimes(1);

  expect(await fetchGoogleKeys(fixedMs + 101_000)).toEqual(rotatedKeys);
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

describe('bearer', () => {
  it('extracts the bearer token', () => {
    const request = new Request('https://example.test', { headers: { Authorization: 'Bearer abc' } });
    expect(bearer(request)).toBe('abc');
  });

  it('returns an empty string when Authorization is missing', () => {
    expect(bearer(new Request('https://example.test'))).toBe('');
  });
});

it.each([
  ['abc', 'abc', true],
  ['abc', 'abd', false],
  ['abc', 'abcd', false],
  ['123', 123, false],
])('safeEqual(%j, %j) returns %s', (a, b, expected) => {
  expect(safeEqual(a, b)).toBe(expected);
});
