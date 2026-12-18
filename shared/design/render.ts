// The one renderer: Design JSON -> HTML and CSS strings. No React, no DOM.
//
// Used by the editor canvas (React adds handles on top of the same markup), library
// thumbnails, printing, and the worker's published pages, so all four agree.
//
// Scaling needs no JavaScript: the page is a size container (`container-type:
// inline-size`) with the page's aspect ratio. Element boxes are percentages of the
// page, and every length inside (font size, stroke, radius) is in `cqw`, a
// percentage of the page width. For print the page gets its physical width.

import type { Design, DesignElement, Page, PageUnit, TextElement } from './schema';
import { fontByKey, fontFile, snapWeight, type FontStyle } from './fonts';
import { qrSvg } from './qr';

export type RenderMode = 'public' | 'editor' | 'print' | 'thumb';

export interface RenderOptions {
  mode?: RenderMode;
  /** URL for a stored image. Default `/a/<hash>`. */
  assetUrl?: (hash: string) => string;
  /** Where a `this-design` QR points. Without it such a QR renders empty. */
  thisDesignUrl?: string;
  /** Folder that holds the woff2 files. Default `/design-fonts/`. */
  fontBase?: string;
  /** Editor: ids rendered invisible (e.g. the text being typed into). */
  hidden?: ReadonlySet<string>;
}

export interface UsedFace {
  key: string;
  weight: number;
  style: FontStyle;
}

export interface RenderedPage {
  /** The page markup: one `.dz-page` element. */
  html: string;
  /** Font faces the page uses (for @font-face and preloading). */
  faces: UsedFace[];
}

// ---- escaping and numbers ---------------------------------------------------------

export function escapeHtml(text: string): string {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const escapeAttr = escapeHtml;

/** Compact number for CSS: at most 4 decimals, no trailing zeros, never `-0`. */
export function num(n: number): string {
  if (!Number.isFinite(n)) return '0';
  const r = Math.round(n * 10000) / 10000;
  return Object.is(r, -0) ? '0' : String(r);
}

const HEX = /^(#[0-9a-fA-F]{3}|#[0-9a-fA-F]{6}|#[0-9a-fA-F]{8}|transparent)$/;
/** Colours are validated by the schema; this is the belt to that braces. */
function color(c: string | undefined, fallback = '#000000'): string {
  return c && HEX.test(c) ? c : fallback;
}

// ---- units -----------------------------------------------------------------------

const UNIT_INCHES: Record<PageUnit, number> = { in: 1, mm: 1 / 25.4, px: 1 / 96 };

/** Points -> page units. */
export function ptToUnits(pt: number, unit: PageUnit): number {
  return pt / 72 / UNIT_INCHES[unit];
}

/** Page units -> points. */
export function unitsToPt(v: number, unit: PageUnit): number {
  return v * UNIT_INCHES[unit] * 72;
}

/** Page size as CSS lengths for @page and print (px pages print at 96 per inch). */
export function physicalSize(page: Pick<Page, 'w' | 'h' | 'unit'>): { w: string; h: string } {
  if (page.unit === 'px') return { w: `${num(page.w / 96)}in`, h: `${num(page.h / 96)}in` };
  return { w: `${num(page.w)}${page.unit}`, h: `${num(page.h)}${page.unit}` };
}

// ---- fonts -----------------------------------------------------------------------

function faceId(f: UsedFace): string {
  return `${f.key}:${f.weight}:${f.style}`;
}

export function fontFamilyCss(key: string): string {
  const f = fontByKey(key);
  return `'${f.family}', ${f.fallback}`;
}

/** @font-face rules for exactly the faces given. */
export function fontFaceCss(faces: UsedFace[], fontBase = '/design-fonts/'): string {
  const base = fontBase.endsWith('/') ? fontBase : `${fontBase}/`;
  return faces
    .map((u) => {
      const f = fontByKey(u.key);
      return `@font-face{font-family:'${f.family}';font-style:${u.style};font-weight:${u.weight};font-display:swap;src:url(${base}${fontFile(f.key, u.weight, u.style)}) format('woff2')}`;
    })
    .join('');
}

// ---- base CSS --------------------------------------------------------------------

/** Shared rules for every rendered page. Scoped by the `dz-` prefix. */
export const BASE_CSS = [
  '.dz-page{position:relative;width:100%;container-type:inline-size;overflow:hidden;box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}',
  '.dz-el{position:absolute;box-sizing:border-box}',
  '.dz-text{display:flex;flex-direction:column}',
  '.dz-tx{white-space:pre-wrap;overflow-wrap:break-word;font-kerning:normal;margin:0}',
  '.dz-img{display:block;width:100%;height:100%}',
  '.dz-qr svg,.dz-qr{display:block;width:100%;height:100%}',
  '.dz-line{position:absolute;left:0;right:0;top:50%;height:0}',
  '.dz-hidden{visibility:hidden}',
].join('');

// ---- elements --------------------------------------------------------------------

interface Ctx {
  page: Page;
  opts: RenderOptions;
  faces: Map<string, UsedFace>;
  /** Identical QRs on one page are encoded once. */
  qrs: Map<string, string>;
}

function qrFor(ctx: Ctx, text: string, fg: string, bg: string): string {
  const key = `${fg}|${bg}|${text}`;
  let svg = ctx.qrs.get(key);
  if (svg === undefined) {
    try {
      svg = qrSvg(text, { fg, bg, border: 1 });
    } catch {
      svg = ''; // too long to encode; preflight warns, the page still renders
    }
    ctx.qrs.set(key, svg);
  }
  return svg;
}

/** Page-unit length -> cqw of the page width. */
function cqw(ctx: Ctx, units: number): string {
  return `${num((units / ctx.page.w) * 100)}cqw`;
}

function ptCqw(ctx: Ctx, pt: number): string {
  return cqw(ctx, ptToUnits(pt, ctx.page.unit));
}

function noteFace(ctx: Ctx, key: string, weight: number, italic: boolean): number {
  const font = fontByKey(key);
  const w = snapWeight(font, weight);
  const style: FontStyle = italic && font.italic ? 'italic' : 'normal';
  const face = { key: font.key, weight: w, style };
  ctx.faces.set(faceId(face), face);
  return w;
}

function boxStyle(el: DesignElement, parentW: number, parentH: number): string {
  let s = `left:${num((el.x / parentW) * 100)}%;top:${num((el.y / parentH) * 100)}%;width:${num((el.w / parentW) * 100)}%;height:${num((el.h / parentH) * 100)}%`;
  if (el.rotation) s += `;transform:rotate(${num(el.rotation)}deg)`;
  if (el.opacity !== undefined && el.opacity < 1) s += `;opacity:${num(Math.max(0, el.opacity))}`;
  return s;
}

function dataAttrs(ctx: Ctx, el: DesignElement): string {
  if (ctx.opts.mode !== 'editor') return '';
  let a = ` data-el="${escapeAttr(el.id)}"`;
  if (el.slot) a += ` data-slot="${escapeAttr(el.slot.key)}"`;
  return a;
}

function hiddenClass(ctx: Ctx, el: DesignElement): string {
  return ctx.opts.hidden?.has(el.id) ? ' dz-hidden' : '';
}

function renderText(ctx: Ctx, el: TextElement, parentW: number, parentH: number): string {
  const baseItalic = !!el.italic;
  const weight = noteFace(ctx, el.font, el.weight ?? 400, baseItalic);
  const justify = el.vAlign === 'middle' ? 'center' : el.vAlign === 'bottom' ? 'flex-end' : 'flex-start';
  let inner = `font-family:${fontFamilyCss(el.font)};font-size:${ptCqw(ctx, el.size)};font-weight:${weight};line-height:${num(el.lineHeight ?? 1.2)};color:${color(el.color)};text-align:${el.align ?? 'left'}`;
  if (baseItalic) inner += ';font-style:italic';
  if (el.letterSpacing) inner += `;letter-spacing:${num(el.letterSpacing)}em`;
  if (el.uppercase) inner += ';text-transform:uppercase';

  const runs = el.runs
    .map((r) => {
      let s = '';
      const bold = r.bold === true;
      const italic = r.italic ?? baseItalic;
      if (bold || italic !== baseItalic) {
        const w = noteFace(ctx, el.font, bold ? 700 : el.weight ?? 400, italic);
        if (bold) s += `font-weight:${w};`;
        if (italic !== baseItalic) s += `font-style:${italic ? 'italic' : 'normal'};`;
      }
      if (r.color) s += `color:${color(r.color)};`;
      const text = escapeHtml(r.text);
      return s ? `<span style="${escapeAttr(s.slice(0, -1))}">${text}</span>` : text;
    })
    .join('');

  return `<div class="dz-el dz-text${hiddenClass(ctx, el)}"${dataAttrs(ctx, el)} style="${escapeAttr(`${boxStyle(el, parentW, parentH)};justify-content:${justify}`)}"><p class="dz-tx" style="${escapeAttr(inner)}">${runs}</p></div>`;
}

function renderElement(ctx: Ctx, el: DesignElement, parentW: number, parentH: number): string {
  const box = boxStyle(el, parentW, parentH);
  const attrs = dataAttrs(ctx, el);
  const hid = hiddenClass(ctx, el);
  switch (el.type) {
    case 'text':
      // Inside a group the box is relative to the group; type still sizes off the page.
      return renderText(ctx, el, parentW, parentH);
    case 'image': {
      const radius = el.radius ? `;border-radius:${cqw(ctx, el.radius)};overflow:hidden` : '';
      if (!el.asset) {
        if (ctx.opts.mode !== 'editor') return '';
        return `<div class="dz-el dz-img-empty${hid}"${attrs} style="${escapeAttr(box + radius)}"></div>`;
      }
      const src = (ctx.opts.assetUrl ?? ((h: string) => `/a/${h}`))(el.asset);
      const lazy = ctx.opts.mode === 'thumb' ? ' loading="lazy"' : '';
      return `<div class="dz-el${hid}"${attrs} style="${escapeAttr(box + radius)}"><img class="dz-img" src="${escapeAttr(src)}" alt="${escapeAttr(el.alt ?? '')}" decoding="async"${lazy} style="object-fit:${el.fit === 'contain' ? 'contain' : 'cover'}"></div>`;
    }
    case 'shape': {
      let s = `${box};background:${color(el.fill, 'transparent')}`;
      if (el.shape === 'ellipse') s += ';border-radius:50%';
      else if (el.radius) s += `;border-radius:${cqw(ctx, el.radius)}`;
      if (el.stroke && el.strokeWidth) s += `;border:${ptCqw(ctx, el.strokeWidth)} ${el.dash ? 'dashed' : 'solid'} ${color(el.stroke)}`;
      return `<div class="dz-el${hid}"${attrs} style="${escapeAttr(s)}"></div>`;
    }
    case 'line': {
      const style = el.dash ?? 'solid';
      const t = ptCqw(ctx, el.strokeWidth);
      return `<div class="dz-el${hid}"${attrs} style="${escapeAttr(box)}"><div class="dz-line" style="${escapeAttr(`border-top:${t} ${style} ${color(el.stroke)};transform:translateY(-50%)`)}"></div></div>`;
    }
    case 'qr': {
      const target = el.target === 'this-design' ? ctx.opts.thisDesignUrl : el.url;
      const svg = target ? qrFor(ctx, target, el.fg, el.bg) : '';
      return `<div class="dz-el dz-qr${hid}"${attrs} style="${escapeAttr(`${box};background:${color(el.bg, '#ffffff')}`)}">${svg}</div>`;
    }
    case 'group': {
      const kids = el.children.map((c) => renderElement(ctx, c, el.w || 1, el.h || 1)).join('');
      return `<div class="dz-el${hid}"${attrs} style="${escapeAttr(box)}">${kids}</div>`;
    }
    default:
      return '';
  }
}

// ---- pages and documents ---------------------------------------------------------

export function renderPage(design: Pick<Design, 'page' | 'elements'>, opts: RenderOptions = {}): RenderedPage {
  const ctx: Ctx = { page: design.page, opts, faces: new Map(), qrs: new Map() };
  const body = design.elements.map((el) => renderElement(ctx, el, design.page.w, design.page.h)).join('');
  const style = `aspect-ratio:${num(design.page.w)}/${num(design.page.h)};background:${color(design.page.bg, '#ffffff')}`;
  return {
    html: `<div class="dz-page" style="${escapeAttr(style)}">${body}</div>`,
    faces: [...ctx.faces.values()].sort((a, b) => faceId(a).localeCompare(faceId(b))),
  };
}

const DOC_BG = '#e9e7e2';

function docShell(title: string, css: string, body: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${escapeHtml(title)}</title><style>${css}</style></head><body>${body}</body></html>`;
}

export interface DocumentOptions extends RenderOptions {
  title: string;
}

/**
 * A complete, script-free HTML page holding one design: centred, scaled to the
 * screen on a quiet background, and printing at its real size.
 */
export function renderDocument(design: Pick<Design, 'page' | 'elements'>, opts: DocumentOptions): string {
  const page = renderPage(design, { ...opts, mode: opts.mode ?? 'public' });
  const phys = physicalSize(design.page);
  const ratio = `${num(design.page.w)} / ${num(design.page.h)}`;
  const css =
    fontFaceCss(page.faces, opts.fontBase) +
    BASE_CSS +
    `html,body{margin:0;background:${DOC_BG}}` +
    'body{min-height:100vh;min-height:100dvh;display:grid;place-items:center}' +
    `.dz-frame{width:min(calc(100vw - 32px),calc((100vh - 32px) * ${ratio}));width:min(calc(100vw - 32px),calc((100dvh - 32px) * ${ratio}));margin:16px 0;box-shadow:0 1px 2px rgba(20,20,20,.12),0 6px 20px rgba(20,20,20,.08)}` +
    `@page{size:${phys.w} ${phys.h};margin:0}` +
    `@media print{html,body{background:none;min-height:0;display:block}.dz-frame{width:${phys.w};margin:0;box-shadow:none}}`;
  return docShell(opts.title, css, `<main class="dz-frame">${page.html}</main>`);
}

/** The page for the print iframe: just the design at its physical size. */
export function renderPrintDocument(design: Pick<Design, 'page' | 'elements'>, opts: DocumentOptions): string {
  const page = renderPage(design, { ...opts, mode: 'print' });
  const phys = physicalSize(design.page);
  const css =
    fontFaceCss(page.faces, opts.fontBase) +
    BASE_CSS +
    `@page{size:${phys.w} ${phys.h};margin:0}html,body{margin:0;padding:0;background:#fff}.dz-frame{width:${phys.w}}`;
  return docShell(opts.title, css, `<div class="dz-frame">${page.html}</div>`);
}

/** The neutral page for drafts, deleted designs and unknown codes. */
export function renderNotAvailableDocument(): string {
  const css =
    `html,body{margin:0;background:${DOC_BG};color:#2b2d2b}` +
    "body{min-height:100vh;display:grid;place-items:center;font:16px/1.5 Arial,Helvetica,sans-serif}" +
    '.na{background:#fff;padding:40px 32px;max-width:420px;margin:16px;text-align:center;box-shadow:0 1px 2px rgba(20,20,20,.12),0 6px 20px rgba(20,20,20,.08)}' +
    '.na h1{font-size:22px;margin:0 0 8px}.na p{margin:0;color:#5d605d}';
  return docShell(
    "This page isn't available",
    css,
    "<main class=\"na\"><h1>This page isn't available.</h1><p>It may have been taken down, or the link may be mistyped.</p></main>",
  );
}

/** The text of a text element, runs joined. Handy for titles and search. */
export function plainText(el: Pick<TextElement, 'runs'>): string {
  return el.runs.map((r) => r.text).join('');
}
