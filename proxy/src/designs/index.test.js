import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { designFixture } from '../../../shared/design/__fixtures__.ts';
import { handleDesigns, isDesignsPath, renderPublished } from './index.js';

const publicBase = 'https://dev.inktonermoore.ca';
const code = 'k7f29qxm';
const html = '<html>ok</html>';
const serviceAccount = JSON.stringify({ project_id: 'p', client_email: 'x@y', private_key: 'k' });

function fakeKv() {
  const entries = new Map();
  return {
    async get(key, type) {
      if (!entries.has(key)) return null;
      const response = new Response(entries.get(key));
      if (type === 'arrayBuffer') return response.arrayBuffer();
      if (type === 'stream') return response.body;
      return response.text();
    },
    async put(key, value) {
      entries.set(key, value);
    },
    async delete(key) {
      entries.delete(key);
    },
  };
}

let env;

beforeEach(() => {
  env = { DESIGNS: fakeKv(), ALLOWED_ORIGIN: publicBase, PUBLIC_BASE: publicBase };
});

afterEach(() => vi.unstubAllGlobals());

function request(path, init) {
  return handleDesigns(new Request(`${publicBase}${path}`, init), env);
}

it.each([
  ['/designs/x', true],
  ['/d/x', true],
  ['/a/x', true],
  ['/manager/unlock', false],
  ['/analytics/report', false],
  ['/', false],
])('isDesignsPath(%s) returns %s', (path, expected) => {
  expect(isDesignsPath(path)).toBe(expected);
});

describe('public design pages', () => {
  it.each([
    ['/d/k7f29qxm', false],
    ['/d/k7f2-9qxm', false],
    ['/d/pickup-id', true],
  ])('serves published HTML with restrictive headers for %s', async (path, usesAlias) => {
    await env.DESIGNS.put(`pub:${code}`, html);
    if (usesAlias) await env.DESIGNS.put('alias:pickup-id', code);

    const response = await request(path);

    expect(response.status).toBe(200);
    expect(await response.text()).toBe(html);
    expect(response.headers.get('X-Robots-Tag')).toContain('noindex');
    const csp = response.headers.get('Content-Security-Policy');
    expect(csp).toContain("default-src 'none'");
    expect(csp).not.toContain('script-src');
  });

  it.each(['/d/unknown1', '/d/admin', '/d/%E0%A4%A', '/d/k7f29qxm'])(
    'returns a generic unavailable page for %s with empty KV',
    async (path) => {
      const response = await request(path);
      const body = await response.text();

      expect(response.status).toBe(404);
      expect(body).toContain("This page isn't available.");
      expect(body).not.toMatch(/staff|login|dashboard/i);
    },
  );

  it('rejects POST to a public page', async () => {
    await env.DESIGNS.put(`pub:${code}`, html);
    const response = await request('/d/k7f29qxm', { method: 'POST' });
    expect(response.status).toBe(405);
  });
});

describe('public assets', () => {
  it('serves stored WebP bytes with immutable caching', async () => {
    const hash = '0123456789abcdef'.repeat(4);
    const bytes = new TextEncoder().encode('RIFF\u0000\u0000\u0000\u0000WEBP');
    await env.DESIGNS.put(`asset:${hash}`, bytes.buffer);

    const response = await request(`/a/${hash}`);

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toBe('image/webp');
    expect(response.headers.get('Cache-Control')).toContain('immutable');
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(bytes);
  });

  it('rejects an invalid asset hash', async () => {
    expect((await request('/a/xyz')).status).toBe(404);
  });
});

describe('API requests before Firebase access', () => {
  it('allows preflight from the configured origin', async () => {
    const response = await request('/designs/import', {
      method: 'OPTIONS',
      headers: { Origin: publicBase },
    });

    expect(response.status).toBe(204);
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe(publicBase);
    const methods = response.headers.get('Access-Control-Allow-Methods');
    expect(methods).toContain('PUT');
    expect(methods).toContain('DELETE');
    expect(response.headers.get('Access-Control-Allow-Headers')).toContain('Authorization');
  });

  it('reports missing Firebase configuration on import', async () => {
    const response = await request('/designs/import', { method: 'POST' });
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: 'not_configured' });
  });

  it.each([
    ['missing', {}],
    ['wrong', { Authorization: 'Bearer wrong' }],
  ])('rejects import with a %s harness bearer token', async (_reason, headers) => {
    env.FIREBASE_SA = serviceAccount;
    env.HARNESS_KEY = 'secret';
    const response = await request('/designs/import', { method: 'POST', headers });

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: 'unauthorized' });
  });

  it('rejects unsigned publish requests before calling fetch', async () => {
    env.FIREBASE_SA = serviceAccount;
    const fetchMock = vi.fn(() => { throw new Error('unexpected fetch'); });
    vi.stubGlobal('fetch', fetchMock);

    const response = await request('/designs/k7f29qxm/publish', { method: 'POST' });

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: 'not_signed_in' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects requests from a disallowed origin', async () => {
    const response = await request('/designs/assets', {
      method: 'POST',
      headers: { Origin: 'https://elsewhere.test' },
    });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: 'forbidden_origin' });
  });
});

it('renders the published fixture with a this-design SVG QR and no scripts', () => {
  const fixtureDesignPublished = {
    ...designFixture,
    status: 'published',
    publishedAt: designFixture.updatedAt,
  };

  const rendered = renderPublished(fixtureDesignPublished, { publicBase });

  expect(rendered).not.toMatch(/<script/i);
  expect(rendered).toContain('<svg');
});
