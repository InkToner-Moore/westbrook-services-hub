const box = { x: 0.85, y: 1.1, w: 4.25, h: 2.2 };

const text = {
  ...box,
  id: 'text',
  type: 'text',
  runs: [{ text: 'Pickup ' }, { text: 'here', bold: true }],
  font: 'arimo',
  size: 72,
  color: '#123456',
} as const;

const image = {
  ...box,
  id: 'image',
  type: 'image',
  asset: '0123456789abcdef'.repeat(4),
  alt: 'Store counter',
} as const;

const shape = {
  ...box,
  id: 'shape',
  type: 'shape',
  shape: 'rect',
  fill: '#abcdef',
  stroke: '#123456',
  strokeWidth: 2,
  radius: 0.15,
} as const;

const line = {
  ...box,
  id: 'line',
  type: 'line',
  stroke: '#123456',
  strokeWidth: 2,
  dash: 'dotted',
} as const;

const qr = {
  ...box,
  id: 'qr',
  type: 'qr',
  target: 'this-design',
  fg: '#000000',
  bg: '#ffffff',
} as const;

const group = {
  ...box,
  id: 'group',
  type: 'group',
  children: [
    { ...shape, id: 'child-shape', x: 0, y: 0, w: 4.25, h: 2.2 },
    { ...text, id: 'child-text', x: 0.425, y: 0.22, w: 3.4, h: 1.76, size: 18 },
  ],
} as const;

export const designFixture = {
  id: 'k7f29qxm',
  code: 'k7f29qxm',
  title: 'Pickup sign',
  status: 'draft',
  kind: 'sign',
  page: { w: 8.5, h: 11, unit: 'in', bg: '#ffffff', margin: 0.25 },
  elements: [text, image, shape, line, qr, group],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
  schemaVersion: 1,
} as const;
