import { describe, expect, it } from 'vitest';
import { designFixture } from './__fixtures__';
import { flattenElements, parseDesign, safeParseDesign } from './schema';

const [text, image, shape, , qr, group] = designFixture.elements;

function expectIssue(input: unknown, path: (string | number)[], message?: string) {
  const result = safeParseDesign(input);
  expect(result.success).toBe(false);
  if (!result.success) {
    expect(result.error.issues).toContainEqual(
      expect.objectContaining(message === undefined ? { path } : { path, message }),
    );
  }
}

describe('parseDesign', () => {
  it('accepts a design with all element types and applies defaults', () => {
    const design = parseDesign(designFixture);

    expect(design).toMatchObject({ ...designFixture, locked: false, source: 'staff' });
    for (const element of flattenElements(design.elements)) {
      expect(element).toMatchObject({ rotation: 0, opacity: 1 });
    }
    expect(design.elements[0]).toMatchObject({ align: 'left', lineHeight: 1.2 });
  });

  it('rejects a valid id that differs from the code', () => {
    expectIssue({ ...designFixture, id: 'k7f29qxn' }, ['id'], 'id must equal code');
  });

  it('rejects a code containing "o"', () => {
    expectIssue({ ...designFixture, id: 'k7f29qxo', code: 'k7f29qxo' }, ['code']);
  });

  it.each(['red', '#12345', 'url(x)'])('rejects the colour %j', (fill) => {
    expectIssue({ ...designFixture, elements: [{ ...shape, fill }] }, ['elements', 0, 'fill']);
  });

  it('rejects an unlisted font', () => {
    expectIssue({ ...designFixture, elements: [{ ...text, font: 'comic-sans' }] }, ['elements', 0, 'font']);
  });

  it('rejects a JavaScript QR URL', () => {
    expectIssue({
      ...designFixture,
      elements: [{ ...qr, target: 'url', url: 'javascript:alert(1)' }],
    }, ['elements', 0, 'url']);
  });

  it('rejects a short asset hash', () => {
    expectIssue({ ...designFixture, elements: [{ ...image, asset: 'abc' }] }, ['elements', 0, 'asset']);
  });

  it('rejects duplicate top-level element IDs', () => {
    expectIssue({ ...designFixture, elements: [text, { ...image, id: text.id }] },
      ['elements'], 'Duplicate element id text');
  });

  it('rejects duplicate IDs between group children', () => {
    const [childShape, childText] = group.children;
    expectIssue({
      ...designFixture,
      elements: [{ ...group, children: [childShape, { ...childText, id: childShape.id }] }],
    }, ['elements'], 'Duplicate element id child-shape');
  });

  it('rejects duplicate IDs across groups', () => {
    expectIssue({ ...designFixture, elements: [group, { ...group, id: 'other-group' }] },
      ['elements'], 'Duplicate element id child-shape');
  });

  it('rejects groups nested five deep', () => {
    let elements: unknown[] = [];
    for (let depth = 5; depth >= 1; depth--) {
      elements = [{ ...group, id: `group-${depth}`, children: elements }];
    }
    expectIssue({ ...designFixture, elements }, ['elements'], 'Groups nest deeper than 4');
  });

  it('rejects more than 400 elements, including nested children', () => {
    const children = Array.from({ length: 400 }, (_, i) => ({ ...shape, id: `shape-${i}` }));
    expectIssue({ ...designFixture, elements: [{ ...group, children }] },
      ['elements'], 'More than 400 elements');
  });

  it('rejects schema version 2', () => {
    expectIssue({ ...designFixture, schemaVersion: 2 }, ['schemaVersion']);
  });

  it('rejects an empty title', () => {
    expectIssue({ ...designFixture, title: '' }, ['title']);
  });
});

it('flattens group children in order before the next sibling', () => {
  const elements = parseDesign({
    ...designFixture,
    elements: [text, group, image],
  }).elements;
  expect(flattenElements(elements).map(({ id }) => id))
    .toEqual(['text', 'group', 'child-shape', 'child-text', 'image']);
});
