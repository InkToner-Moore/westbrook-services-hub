// The curated font set for Designs. Files are latin-subset woff2 from @fontsource
// (SIL Open Font License), committed under public/design-fonts/ and named
// `<key>-<weight>-<style>.woff2`. The editor, print and published pages all load the
// same files, so text measures and wraps the same everywhere.

export type FontStyle = 'normal' | 'italic';

export interface DesignFont {
  key: string;
  /** CSS family name used in @font-face and font-family. */
  family: string;
  /** Shown in the editor's font menu. */
  label: string;
  /** Fallback stack after the web font. */
  fallback: string;
  weights: number[];
  italic: boolean;
}

export const FONTS = [
  { key: 'arimo', family: 'Arimo', label: 'Arimo (classic)', fallback: 'Arial, Helvetica, sans-serif', weights: [400, 700], italic: true },
  { key: 'atkinson', family: 'Atkinson Hyperlegible', label: 'Atkinson (easy to read)', fallback: 'Verdana, sans-serif', weights: [400, 700], italic: true },
  { key: 'archivo', family: 'Archivo', label: 'Archivo', fallback: 'Arial, sans-serif', weights: [400, 600, 800], italic: false },
  { key: 'archivo-black', family: 'Archivo Black', label: 'Archivo Black (headlines)', fallback: 'Arial Black, sans-serif', weights: [400], italic: false },
  { key: 'barlow-condensed', family: 'Barlow Condensed', label: 'Barlow Condensed (prices)', fallback: 'Arial Narrow, sans-serif', weights: [500, 700], italic: false },
  { key: 'source-serif', family: 'Source Serif 4', label: 'Source Serif', fallback: 'Georgia, serif', weights: [400, 700], italic: true },
  { key: 'caveat', family: 'Caveat', label: 'Caveat (handwritten)', fallback: 'cursive', weights: [400, 700], italic: false },
] as const satisfies readonly DesignFont[];

export type FontKey = (typeof FONTS)[number]['key'];
export const FONT_KEYS = FONTS.map((f) => f.key) as [FontKey, ...FontKey[]];
export const DEFAULT_FONT: FontKey = 'arimo';

const BY_KEY = new Map<string, DesignFont>(FONTS.map((f) => [f.key, f]));

export function fontByKey(key: string): DesignFont {
  return BY_KEY.get(key) ?? BY_KEY.get(DEFAULT_FONT)!;
}

/** The available weight closest to `weight` (ties go to the heavier one). */
export function snapWeight(font: DesignFont, weight: number): number {
  let best = font.weights[0];
  for (const w of font.weights) {
    if (Math.abs(w - weight) < Math.abs(best - weight) || (Math.abs(w - weight) === Math.abs(best - weight) && w > best)) best = w;
  }
  return best;
}

export function fontFile(key: string, weight: number, style: FontStyle): string {
  return `${key}-${weight}-${style}.woff2`;
}

/** Every file in the set, for the copy script and tests. */
export function allFontFiles(): string[] {
  const out: string[] = [];
  for (const f of FONTS) {
    for (const w of f.weights) {
      out.push(fontFile(f.key, w, 'normal'));
      if (f.italic) out.push(fontFile(f.key, w, 'italic'));
    }
  }
  return out;
}
