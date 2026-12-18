// Design codes and custom links (aliases).
//
// A code is 8 random characters from an alphabet with no look-alikes (no 0 o 1 l i),
// shown to people as `k7f2-9qxm` and accepted with or without the dash. An alias is a
// short readable slug a manager can add, e.g. `pickup-id`.

export const CODE_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
export const CODE_LENGTH = 8;

const CODE_RE = new RegExp(`^[${CODE_ALPHABET}]{${CODE_LENGTH}}$`);

type RandomSource = (bytes: Uint8Array) => Uint8Array;
const defaultRandom: RandomSource = (bytes) => crypto.getRandomValues(bytes);

/** A fresh random code. Rejection sampling keeps every character equally likely. */
export function generateCode(random: RandomSource = defaultRandom): string {
  const n = CODE_ALPHABET.length;
  const limit = 256 - (256 % n);
  let out = '';
  while (out.length < CODE_LENGTH) {
    const bytes = random(new Uint8Array(16));
    for (const b of bytes) {
      if (b < limit) out += CODE_ALPHABET[b % n];
      if (out.length === CODE_LENGTH) break;
    }
  }
  return out;
}

export function isCode(value: string): boolean {
  return CODE_RE.test(value);
}

/** `k7f29qxm` -> `k7f2-9qxm`. Anything that is not a code comes back unchanged. */
export function formatCode(code: string): string {
  return isCode(code) ? `${code.slice(0, 4)}-${code.slice(4)}` : code;
}

/** What a person typed or scanned -> a code, or null. Accepts dashes, spaces, caps. */
export function parseCode(input: string): string | null {
  const cleaned = (input || '').trim().toLowerCase().replace(/[\s-]+/g, '');
  return isCode(cleaned) ? cleaned : null;
}

export const ALIAS_MIN = 3;
export const ALIAS_MAX = 40;

export const RESERVED_ALIASES = new Set([
  'admin', 'staff', 'api', 'd', 'a', 'qr', 'login', 'logout', 'new', 'edit', 'print',
  'www', 'app', 'help', 'about', 'contact', 'home', 'index', 'assets', 'static',
  'public', 'private', 'draft', 'drafts', 'design', 'designs', 'template', 'templates',
  'settings', 'manager', 'dashboard', 'account', 'signin', 'signup', 'register',
  'password', 'reset', 'null', 'undefined', 'robots', 'sitemap', 'favicon', 'test',
  'dev', 'v1', 'v2', 'preview', 'delete', 'replace', 'publish', 'import', 'upload',
]);

export type AliasProblem = 'length' | 'characters' | 'dashes' | 'reserved' | 'looks-like-code';

/** Lower-cases and trims what was typed. Validation is separate. */
export function normalizeAlias(input: string): string {
  return (input || '').trim().toLowerCase();
}

/** null when the alias is allowed, otherwise the first problem found. */
export function aliasProblem(alias: string): AliasProblem | null {
  if (alias.length < ALIAS_MIN || alias.length > ALIAS_MAX) return 'length';
  if (!/^[a-z0-9-]+$/.test(alias)) return 'characters';
  if (alias.startsWith('-') || alias.endsWith('-') || alias.includes('--')) return 'dashes';
  if (RESERVED_ALIASES.has(alias)) return 'reserved';
  // Codes and aliases share one namespace under /d/, so an alias may never be
  // something that reads as a code.
  // Same rule parseLookup uses, so an alias can never resolve as a code.
  if (alias.length <= CODE_LENGTH + 1 && isCode(alias.replace(/-/g, ''))) return 'looks-like-code';
  return null;
}

export const ALIAS_PROBLEM_TEXT: Record<AliasProblem, string> = {
  length: `Use ${ALIAS_MIN} to ${ALIAS_MAX} characters.`,
  characters: 'Use only lowercase letters, numbers and dashes.',
  dashes: 'A dash cannot start or end the link, or come twice in a row.',
  reserved: 'That word is kept for the site. Try another.',
  'looks-like-code': 'That looks like a design code. Add a word to it.',
};

/**
 * The part after /d/ -> what to look up. A code (with or without its dash) wins;
 * otherwise a valid alias; otherwise null (show the neutral page).
 */
export function parseLookup(segment: string): { code: string } | { alias: string } | null {
  let raw = segment || '';
  try {
    raw = decodeURIComponent(raw);
  } catch {
    return null;
  }
  const code = parseCode(raw);
  if (code && raw.trim().length <= CODE_LENGTH + 1) return { code };
  const alias = normalizeAlias(raw);
  return aliasProblem(alias) ? null : { alias };
}
