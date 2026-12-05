import { describe, expect, it } from 'vitest';
import { aliasProblem, CODE_ALPHABET, formatCode, generateCode, parseCode, parseLookup } from './codes';

describe('generateCode', () => {
  it('generates 2,000 distinct, eight-character codes without look-alikes', () => {
    const codes = Array.from({ length: 2_000 }, () => generateCode());
    const codePattern = new RegExp(`^[${CODE_ALPHABET}]{8}$`);
    for (const code of codes) {
      expect(code).toMatch(codePattern);
      expect(code).not.toMatch(/[0o1li]/);
    }
    expect(new Set(codes).size).toBe(2_000);
  });

  it('skips bytes from 248 through 255 and requests more bytes', () => {
    let calls = 0;
    const code = generateCode((bytes) => {
      calls++;
      if (calls === 1) {
        for (let i = 0; i < bytes.length; i++) bytes[i] = 248 + (i % 8);
      } else {
        for (let i = 0; i < bytes.length; i++) bytes[i] = 240 + i;
      }
      return bytes;
    });

    expect(code).toBe(CODE_ALPHABET.slice(23));
    expect(calls).toBe(2);
  });
});

it('formats a code with a dash after the fourth character', () => {
  expect(formatCode('k7f29qxm')).toBe('k7f2-9qxm');
});

describe('parseCode', () => {
  it.each(['k7f2-9qxm', 'K7F2 9QXM', ' k7f29qxm '])('normalizes %j', (input) => {
    expect(parseCode(input)).toBe('k7f29qxm');
  });

  it.each(['k7f2-9qx0', 'short', ''])('rejects %j', (input) => {
    expect(parseCode(input)).toBeNull();
  });
});

describe('aliasProblem', () => {
  it.each(['pickup-id', 'abc', 'x'.repeat(40)])('accepts %j', (alias) => {
    expect(aliasProblem(alias)).toBeNull();
  });

  it.each(['ab', 'x'.repeat(41)])('reports invalid length for %j', (alias) => {
    expect(aliasProblem(alias)).toBe('length');
  });

  it.each(['Pickup', 'pick_up', 'pick up'])('reports invalid characters for %j', (alias) => {
    expect(aliasProblem(alias)).toBe('characters');
  });

  it('reports consecutive dashes', () => {
    expect(aliasProblem('a--b')).toBe('dashes');
  });

  it.each(['-abc', 'abc-'])('reports a dash at either end of %j', (alias) => {
    expect(aliasProblem(alias)).toBe('dashes');
  });

  it.each(['admin', 'staff', 'api', 'login', 'new', 'edit', 'print'])('reports %j as reserved', (alias) => {
    expect(aliasProblem(alias)).toBe('reserved');
  });

  it.each(['qr', '-a', 'a-'])('rejects too-short %j (length is checked first)', (alias) => {
    expect(aliasProblem(alias)).toBe('length');
  });

  it.each(['d', 'a'])('rejects the single-letter reserved alias %j', (alias) => {
    expect(['length', 'reserved']).toContain(aliasProblem(alias));
  });

  it.each(['k7f29qxm', 'k7f2-9qxm'])('recognizes %j as code-like', (alias) => {
    expect(aliasProblem(alias)).toBe('looks-like-code');
  });
});

describe('parseLookup', () => {
  it.each(['k7f2-9qxm', 'k7f29qxm'])('looks up %j by code', (segment) => {
    expect(parseLookup(segment)).toEqual({ code: 'k7f29qxm' });
  });

  it.each(['pickup-id', 'PICKUP-ID'])('looks up %j by normalized alias', (segment) => {
    expect(parseLookup(segment)).toEqual({ alias: 'pickup-id' });
  });

  it.each(['admin', '%E0%A4%A', '../etc', ''])('rejects %j', (segment) => {
    expect(parseLookup(segment)).toBeNull();
  });
});

describe('aliases never resolve as codes (review fix)', () => {
  it.each(['ab-cdefgh', 'abcdefg-h', 'k7f2-9qxm', 'k7f29qxm'])('rejects %j', (alias) => {
    expect(aliasProblem(alias)).toBe('looks-like-code');
  });
  it('still allows longer slugs built from code letters', () => {
    expect(aliasProblem('abcd-efgh-sale')).toBeNull();
  });
});
