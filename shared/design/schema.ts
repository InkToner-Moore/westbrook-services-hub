// The Design document: one zod schema shared by the staff app, the worker and the
// Claude harness. Firestore doc id = code.
//
// Units: element boxes (x, y, w, h), page margin and corner radii are in PAGE units
// (`page.unit`). Font sizes and stroke widths are in POINTS, like any print tool.
// The renderer turns both into percentages and `cqw`, so a page scales with its box.
//
// Text is stored as runs, never as HTML. Colours are hex only. Fonts come from a
// fixed list. Together that means nothing in a design can inject markup or CSS.

import { z } from 'zod';
import { FONT_KEYS } from './fonts';
import { CODE_ALPHABET, CODE_LENGTH } from './codes';

export const SCHEMA_VERSION = 1 as const;

export const DESIGN_KINDS = ['sign', 'price-tag', 'flyer', 'social', 'card', 'label', 'custom'] as const;
export const PAGE_UNITS = ['in', 'mm', 'px'] as const;
export const DESIGN_SOURCES = ['staff', 'claude', 'template'] as const;

export const MAX_ELEMENTS = 400;
export const MAX_DEPTH = 4;
export const MAX_TEXT = 4000;

const finite = z.number().finite();
const coord = finite.min(-100_000).max(100_000);
const size = finite.min(0).max(100_000);

export const colorSchema = z
  .string()
  .regex(/^(#[0-9a-fA-F]{3}|#[0-9a-fA-F]{6}|#[0-9a-fA-F]{8}|transparent)$/, 'Use a hex colour');

export const codeSchema = z.string().regex(new RegExp(`^[${CODE_ALPHABET}]{${CODE_LENGTH}}$`), 'Not a design code');

const idSchema = z.string().regex(/^[A-Za-z0-9_-]{1,40}$/);

export const slotSchema = z.object({
  key: z.string().regex(/^[a-z0-9-]{1,40}$/),
  label: z.string().min(1).max(60),
  kind: z.enum(['text', 'image']),
});

const common = {
  id: idSchema,
  x: coord,
  y: coord,
  w: size,
  h: size,
  rotation: finite.min(-360).max(360).default(0),
  opacity: finite.min(0).max(1).default(1),
  locked: z.boolean().optional(),
  slot: slotSchema.optional(),
  /** A name shown in the layers list; not rendered. */
  name: z.string().max(60).optional(),
};

export const runSchema = z.object({
  text: z.string().max(MAX_TEXT),
  bold: z.boolean().optional(),
  italic: z.boolean().optional(),
  color: colorSchema.optional(),
});

export const textSchema = z.object({
  ...common,
  type: z.literal('text'),
  runs: z.array(runSchema).max(200),
  font: z.enum(FONT_KEYS),
  /** Points. With autoFit on, the editor stores the fitted size here. */
  size: finite.min(1).max(2000),
  weight: z.number().int().min(100).max(900).default(400),
  italic: z.boolean().optional(),
  align: z.enum(['left', 'center', 'right']).default('left'),
  vAlign: z.enum(['top', 'middle', 'bottom']).default('top'),
  lineHeight: finite.min(0.5).max(4).default(1.2),
  /** Em. */
  letterSpacing: finite.min(-0.5).max(2).default(0),
  color: colorSchema,
  autoFit: z.boolean().optional(),
  uppercase: z.boolean().optional(),
});

export const imageSchema = z.object({
  ...common,
  type: z.literal('image'),
  /** sha256 hex of the stored WebP; '' only for an empty image slot. */
  asset: z.string().regex(/^([0-9a-f]{64})?$/),
  fit: z.enum(['cover', 'contain']).default('cover'),
  radius: size.default(0),
  /** Pixel size of the stored image, for the low-resolution check. */
  px: z.object({ w: z.number().int().min(1).max(100_000), h: z.number().int().min(1).max(100_000) }).optional(),
  alt: z.string().max(200).optional(),
});

export const shapeSchema = z.object({
  ...common,
  type: z.literal('shape'),
  shape: z.enum(['rect', 'ellipse']),
  fill: colorSchema,
  stroke: colorSchema.optional(),
  strokeWidth: finite.min(0).max(200).optional(),
  radius: size.default(0),
  dash: z.boolean().optional(),
});

export const lineSchema = z.object({
  ...common,
  type: z.literal('line'),
  stroke: colorSchema,
  strokeWidth: finite.min(0.1).max(200),
  dash: z.enum(['dashed', 'dotted']).optional(),
});

export const qrSchema = z.object({
  ...common,
  type: z.literal('qr'),
  target: z.enum(['this-design', 'url']),
  url: z
    .string()
    .max(1000)
    .regex(/^https?:\/\/[^\s<>"']+$/i, 'Use a full web address')
    .optional(),
  fg: colorSchema,
  bg: colorSchema,
});

export type Run = z.infer<typeof runSchema>;
export type TextElement = z.infer<typeof textSchema>;
export type ImageElement = z.infer<typeof imageSchema>;
export type ShapeElement = z.infer<typeof shapeSchema>;
export type LineElement = z.infer<typeof lineSchema>;
export type QrElement = z.infer<typeof qrSchema>;
export type GroupElement = z.infer<typeof groupBase> & { type: 'group'; children: DesignElement[] };
export type DesignElement = TextElement | ImageElement | ShapeElement | LineElement | QrElement | GroupElement;
export type Slot = z.infer<typeof slotSchema>;

const groupBase = z.object({ ...common });

/** Group children are positioned relative to the group's own top-left corner. */
export const elementSchema: z.ZodType<DesignElement, z.ZodTypeDef, unknown> = z.lazy(() =>
  z.discriminatedUnion('type', [
    textSchema,
    imageSchema,
    shapeSchema,
    lineSchema,
    qrSchema,
    groupBase.extend({ type: z.literal('group'), children: z.array(elementSchema).max(MAX_ELEMENTS) }),
  ]),
) as z.ZodType<DesignElement, z.ZodTypeDef, unknown>;

export const pageSchema = z.object({
  w: finite.positive().max(100_000),
  h: finite.positive().max(100_000),
  unit: z.enum(PAGE_UNITS),
  bg: colorSchema,
  /** Safe-area inset in page units. */
  margin: size.default(0),
});

const isoDate = z.string().max(40);

export const designSchema = z
  .object({
    id: codeSchema,
    code: codeSchema,
    title: z.string().trim().min(1).max(120),
    status: z.enum(['draft', 'published']),
    kind: z.enum(DESIGN_KINDS),
    page: pageSchema,
    elements: z.array(elementSchema).max(MAX_ELEMENTS),
    locked: z.boolean().default(false),
    alias: z.string().max(40).optional(),
    source: z.enum(DESIGN_SOURCES).default('staff'),
    replacesCode: codeSchema.optional(),
    createdAt: isoDate,
    updatedAt: isoDate,
    publishedAt: isoDate.optional(),
    schemaVersion: z.literal(SCHEMA_VERSION),
  })
  .superRefine((d, ctx) => {
    if (d.id !== d.code) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['id'], message: 'id must equal code' });
    const stats = { count: 0, tooDeep: false, ids: new Set<string>(), dupe: '' };
    walk(d.elements, 1, stats);
    if (stats.count > MAX_ELEMENTS) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['elements'], message: `More than ${MAX_ELEMENTS} elements` });
    if (stats.tooDeep) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['elements'], message: `Groups nest deeper than ${MAX_DEPTH}` });
    if (stats.dupe) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['elements'], message: `Duplicate element id ${stats.dupe}` });
  });

function walk(els: DesignElement[], depth: number, s: { count: number; tooDeep: boolean; ids: Set<string>; dupe: string }) {
  if (depth > MAX_DEPTH) s.tooDeep = true;
  for (const el of els) {
    s.count++;
    if (s.ids.has(el.id) && !s.dupe) s.dupe = el.id;
    s.ids.add(el.id);
    if (el.type === 'group') walk(el.children, depth + 1, s);
  }
}

export type Design = z.infer<typeof designSchema>;
export type DesignInput = z.input<typeof designSchema>;
export type DesignKind = (typeof DESIGN_KINDS)[number];
export type PageUnit = (typeof PAGE_UNITS)[number];
export type Page = z.infer<typeof pageSchema>;

/** Parse anything into a Design, or throw a ZodError. */
export function parseDesign(input: unknown): Design {
  return designSchema.parse(input);
}

export function safeParseDesign(input: unknown) {
  return designSchema.safeParse(input);
}

/** Every element in paint order, groups flattened (children follow their group). */
export function flattenElements(els: DesignElement[]): DesignElement[] {
  const out: DesignElement[] = [];
  const visit = (list: DesignElement[]) => {
    for (const el of list) {
      out.push(el);
      if (el.type === 'group') visit(el.children);
    }
  };
  visit(els);
  return out;
}
