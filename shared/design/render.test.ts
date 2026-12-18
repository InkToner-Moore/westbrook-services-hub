import { describe, expect, it } from 'vitest';
import { designFixture } from './__fixtures__';
import { qrSvg } from './qr';
import {
  fontFaceCss, num, ptToUnits, renderDocument, renderNotAvailableDocument, renderPage, unitsToPt,
} from './render';
import { flattenElements, parseDesign, type DesignElement, type Page } from './schema';

const design = parseDesign(designFixture);
const [text, image, shape] = designFixture.elements;
const qrUrl = 'https://inktonermoore.ca/d/k7f29qxm';
const pixelPage: Page = { ...design.page, w: 1080, h: 1080, unit: 'px' };

describe('renderPage', () => {
  const [textElement, imageElement, shapeElement, lineElement, qrElement, groupElement] = design.elements;
  const renderPublicElement = (element: DesignElement) =>
    renderPage({ page: design.page, elements: [element] }, { mode: 'public', thisDesignUrl: qrUrl }).html;

  it('renders a text element in public mode', () => {
    expect(renderPublicElement(textElement)).toMatchInlineSnapshot(`"<div class="dz-page" style="aspect-ratio:8.5/11;background:#ffffff"><div class="dz-el dz-text" style="left:10%;top:10%;width:50%;height:20%;justify-content:flex-start"><p class="dz-tx" style="font-family:&#39;Arimo&#39;, Arial, Helvetica, sans-serif;font-size:11.7647cqw;font-weight:400;line-height:1.2;color:#123456;text-align:left">Pickup <span style="font-weight:700">here</span></p></div></div>"`);
  });

  it('renders a image element in public mode', () => {
    expect(renderPublicElement(imageElement)).toMatchInlineSnapshot(`"<div class="dz-page" style="aspect-ratio:8.5/11;background:#ffffff"><div class="dz-el" style="left:10%;top:10%;width:50%;height:20%"><img class="dz-img" src="/a/0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef" alt="Store counter" decoding="async" style="object-fit:cover"></div></div>"`);
  });

  it('renders a shape element in public mode', () => {
    expect(renderPublicElement(shapeElement)).toMatchInlineSnapshot(`"<div class="dz-page" style="aspect-ratio:8.5/11;background:#ffffff"><div class="dz-el" style="left:10%;top:10%;width:50%;height:20%;background:#abcdef;border-radius:1.7647cqw;border:0.3268cqw solid #123456"></div></div>"`);
  });

  it('renders a line element in public mode', () => {
    expect(renderPublicElement(lineElement)).toMatchInlineSnapshot(`"<div class="dz-page" style="aspect-ratio:8.5/11;background:#ffffff"><div class="dz-el" style="left:10%;top:10%;width:50%;height:20%"><div class="dz-line" style="border-top:0.3268cqw dotted #123456;transform:translateY(-50%)"></div></div></div>"`);
  });

  it('renders a qr element in public mode', () => {
    expect(renderPublicElement(qrElement)).toMatchInlineSnapshot(`"<div class="dz-page" style="aspect-ratio:8.5/11;background:#ffffff"><div class="dz-el dz-qr" style="left:10%;top:10%;width:50%;height:20%;background:#ffffff"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 31 31" shape-rendering="crispEdges" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><rect width="31" height="31" fill="#ffffff"/><path fill="#000000" d="M1 1h7v1h-7zM11 1h3v1h-3zM16 1h2v1h-2zM19 1h3v1h-3zM23 1h7v1h-7zM1 2h1v1h-1zM7 2h1v1h-1zM10 2h1v1h-1zM12 2h2v1h-2zM18 2h2v1h-2zM23 2h1v1h-1zM29 2h1v1h-1zM1 3h1v1h-1zM3 3h3v1h-3zM7 3h1v1h-1zM9 3h2v1h-2zM12 3h2v1h-2zM15 3h1v1h-1zM17 3h1v1h-1zM20 3h2v1h-2zM23 3h1v1h-1zM25 3h3v1h-3zM29 3h1v1h-1zM1 4h1v1h-1zM3 4h3v1h-3zM7 4h1v1h-1zM9 4h3v1h-3zM18 4h1v1h-1zM20 4h1v1h-1zM23 4h1v1h-1zM25 4h3v1h-3zM29 4h1v1h-1zM1 5h1v1h-1zM3 5h3v1h-3zM7 5h1v1h-1zM9 5h2v1h-2zM12 5h1v1h-1zM14 5h3v1h-3zM19 5h2v1h-2zM23 5h1v1h-1zM25 5h3v1h-3zM29 5h1v1h-1zM1 6h1v1h-1zM7 6h1v1h-1zM9 6h1v1h-1zM12 6h6v1h-6zM19 6h1v1h-1zM21 6h1v1h-1zM23 6h1v1h-1zM29 6h1v1h-1zM1 7h7v1h-7zM9 7h1v1h-1zM11 7h1v1h-1zM13 7h1v1h-1zM15 7h1v1h-1zM17 7h1v1h-1zM19 7h1v1h-1zM21 7h1v1h-1zM23 7h7v1h-7zM9 8h2v1h-2zM14 8h1v1h-1zM16 8h2v1h-2zM21 8h1v1h-1zM1 9h1v1h-1zM3 9h5v1h-5zM12 9h2v1h-2zM15 9h1v1h-1zM18 9h2v1h-2zM23 9h5v1h-5zM1 10h5v1h-5zM8 10h5v1h-5zM17 10h9v1h-9zM29 10h1v1h-1zM1 11h2v1h-2zM4 11h1v1h-1zM7 11h1v1h-1zM10 11h1v1h-1zM16 11h1v1h-1zM18 11h1v1h-1zM23 11h1v1h-1zM25 11h1v1h-1zM1 12h1v1h-1zM4 12h2v1h-2zM8 12h1v1h-1zM11 12h3v1h-3zM15 12h2v1h-2zM20 12h1v1h-1zM23 12h4v1h-4zM28 12h1v1h-1zM2 13h3v1h-3zM7 13h2v1h-2zM10 13h1v1h-1zM12 13h2v1h-2zM17 13h2v1h-2zM21 13h1v1h-1zM24 13h1v1h-1zM26 13h2v1h-2zM5 14h1v1h-1zM11 14h1v1h-1zM13 14h3v1h-3zM17 14h1v1h-1zM19 14h7v1h-7zM29 14h1v1h-1zM1 15h2v1h-2zM4 15h1v1h-1zM6 15h2v1h-2zM14 15h4v1h-4zM21 15h1v1h-1zM23 15h2v1h-2zM26 15h2v1h-2zM1 16h1v1h-1zM4 16h3v1h-3zM8 16h2v1h-2zM11 16h1v1h-1zM14 16h1v1h-1zM16 16h1v1h-1zM19 16h5v1h-5zM28 16h1v1h-1zM2 17h2v1h-2zM6 17h3v1h-3zM10 17h2v1h-2zM13 17h1v1h-1zM15 17h6v1h-6zM26 17h2v1h-2zM1 18h2v1h-2zM4 18h1v1h-1zM8 18h1v1h-1zM10 18h1v1h-1zM13 18h1v1h-1zM17 18h9v1h-9zM27 18h1v1h-1zM29 18h1v1h-1zM1 19h1v1h-1zM4 19h1v1h-1zM7 19h1v1h-1zM11 19h1v1h-1zM13 19h1v1h-1zM16 19h3v1h-3zM21 19h1v1h-1zM27 19h1v1h-1zM1 20h1v1h-1zM3 20h4v1h-4zM8 20h2v1h-2zM15 20h2v1h-2zM20 20h2v1h-2zM24 20h1v1h-1zM28 20h1v1h-1zM1 21h1v1h-1zM3 21h1v1h-1zM5 21h1v1h-1zM7 21h7v1h-7zM17 21h2v1h-2zM20 21h6v1h-6zM27 21h3v1h-3zM9 22h1v1h-1zM12 22h1v1h-1zM14 22h2v1h-2zM18 22h2v1h-2zM21 22h1v1h-1zM25 22h5v1h-5zM1 23h7v1h-7zM10 23h2v1h-2zM14 23h3v1h-3zM18 23h4v1h-4zM23 23h1v1h-1zM25 23h3v1h-3zM1 24h1v1h-1zM7 24h1v1h-1zM9 24h2v1h-2zM13 24h2v1h-2zM20 24h2v1h-2zM25 24h1v1h-1zM29 24h1v1h-1zM1 25h1v1h-1zM3 25h3v1h-3zM7 25h1v1h-1zM9 25h4v1h-4zM15 25h5v1h-5zM21 25h5v1h-5zM27 25h2v1h-2zM1 26h1v1h-1zM3 26h3v1h-3zM7 26h1v1h-1zM9 26h1v1h-1zM11 26h3v1h-3zM20 26h1v1h-1zM26 26h4v1h-4zM1 27h1v1h-1zM3 27h3v1h-3zM7 27h1v1h-1zM9 27h1v1h-1zM11 27h1v1h-1zM14 27h3v1h-3zM18 27h1v1h-1zM20 27h2v1h-2zM23 27h6v1h-6zM1 28h1v1h-1zM7 28h1v1h-1zM10 28h2v1h-2zM15 28h1v1h-1zM17 28h1v1h-1zM21 28h2v1h-2zM24 28h3v1h-3zM28 28h1v1h-1zM1 29h7v1h-7zM9 29h1v1h-1zM14 29h1v1h-1zM16 29h1v1h-1zM18 29h1v1h-1zM20 29h1v1h-1zM22 29h2v1h-2zM27 29h1v1h-1z"/></svg></div></div>"`);
  });

  it('renders a group element in public mode', () => {
    expect(renderPublicElement(groupElement)).toMatchInlineSnapshot(`"<div class="dz-page" style="aspect-ratio:8.5/11;background:#ffffff"><div class="dz-el" style="left:10%;top:10%;width:50%;height:20%"><div class="dz-el" style="left:0%;top:0%;width:100%;height:100%;background:#abcdef;border-radius:1.7647cqw;border:0.3268cqw solid #123456"></div><div class="dz-el dz-text" style="left:10%;top:10%;width:80%;height:80%;justify-content:flex-start"><p class="dz-tx" style="font-family:&#39;Arimo&#39;, Arial, Helvetica, sans-serif;font-size:2.9412cqw;font-weight:400;line-height:1.2;color:#123456;text-align:left">Pickup <span style="font-weight:700">here</span></p></div></div></div>"`);
  });

  it('adds element IDs in editor mode and omits all data attributes in public mode', () => {
    const editor = renderPage(design, { mode: 'editor', thisDesignUrl: qrUrl }).html;
    const publicHtml = renderPage(design, { mode: 'public', thisDesignUrl: qrUrl }).html;

    for (const { id } of flattenElements(design.elements)) {
      expect(editor).toContain(`data-el="${id}"`);
    }
    expect(publicHtml).not.toContain('data-');
    expect(editor).toMatchInlineSnapshot(`"<div class="dz-page" style="aspect-ratio:8.5/11;background:#ffffff"><div class="dz-el dz-text" data-el="text" style="left:10%;top:10%;width:50%;height:20%;justify-content:flex-start"><p class="dz-tx" style="font-family:&#39;Arimo&#39;, Arial, Helvetica, sans-serif;font-size:11.7647cqw;font-weight:400;line-height:1.2;color:#123456;text-align:left">Pickup <span style="font-weight:700">here</span></p></div><div class="dz-el" data-el="image" style="left:10%;top:10%;width:50%;height:20%"><img class="dz-img" src="/a/0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef" alt="Store counter" decoding="async" style="object-fit:cover"></div><div class="dz-el" data-el="shape" style="left:10%;top:10%;width:50%;height:20%;background:#abcdef;border-radius:1.7647cqw;border:0.3268cqw solid #123456"></div><div class="dz-el" data-el="line" style="left:10%;top:10%;width:50%;height:20%"><div class="dz-line" style="border-top:0.3268cqw dotted #123456;transform:translateY(-50%)"></div></div><div class="dz-el dz-qr" data-el="qr" style="left:10%;top:10%;width:50%;height:20%;background:#ffffff"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 31 31" shape-rendering="crispEdges" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><rect width="31" height="31" fill="#ffffff"/><path fill="#000000" d="M1 1h7v1h-7zM11 1h3v1h-3zM16 1h2v1h-2zM19 1h3v1h-3zM23 1h7v1h-7zM1 2h1v1h-1zM7 2h1v1h-1zM10 2h1v1h-1zM12 2h2v1h-2zM18 2h2v1h-2zM23 2h1v1h-1zM29 2h1v1h-1zM1 3h1v1h-1zM3 3h3v1h-3zM7 3h1v1h-1zM9 3h2v1h-2zM12 3h2v1h-2zM15 3h1v1h-1zM17 3h1v1h-1zM20 3h2v1h-2zM23 3h1v1h-1zM25 3h3v1h-3zM29 3h1v1h-1zM1 4h1v1h-1zM3 4h3v1h-3zM7 4h1v1h-1zM9 4h3v1h-3zM18 4h1v1h-1zM20 4h1v1h-1zM23 4h1v1h-1zM25 4h3v1h-3zM29 4h1v1h-1zM1 5h1v1h-1zM3 5h3v1h-3zM7 5h1v1h-1zM9 5h2v1h-2zM12 5h1v1h-1zM14 5h3v1h-3zM19 5h2v1h-2zM23 5h1v1h-1zM25 5h3v1h-3zM29 5h1v1h-1zM1 6h1v1h-1zM7 6h1v1h-1zM9 6h1v1h-1zM12 6h6v1h-6zM19 6h1v1h-1zM21 6h1v1h-1zM23 6h1v1h-1zM29 6h1v1h-1zM1 7h7v1h-7zM9 7h1v1h-1zM11 7h1v1h-1zM13 7h1v1h-1zM15 7h1v1h-1zM17 7h1v1h-1zM19 7h1v1h-1zM21 7h1v1h-1zM23 7h7v1h-7zM9 8h2v1h-2zM14 8h1v1h-1zM16 8h2v1h-2zM21 8h1v1h-1zM1 9h1v1h-1zM3 9h5v1h-5zM12 9h2v1h-2zM15 9h1v1h-1zM18 9h2v1h-2zM23 9h5v1h-5zM1 10h5v1h-5zM8 10h5v1h-5zM17 10h9v1h-9zM29 10h1v1h-1zM1 11h2v1h-2zM4 11h1v1h-1zM7 11h1v1h-1zM10 11h1v1h-1zM16 11h1v1h-1zM18 11h1v1h-1zM23 11h1v1h-1zM25 11h1v1h-1zM1 12h1v1h-1zM4 12h2v1h-2zM8 12h1v1h-1zM11 12h3v1h-3zM15 12h2v1h-2zM20 12h1v1h-1zM23 12h4v1h-4zM28 12h1v1h-1zM2 13h3v1h-3zM7 13h2v1h-2zM10 13h1v1h-1zM12 13h2v1h-2zM17 13h2v1h-2zM21 13h1v1h-1zM24 13h1v1h-1zM26 13h2v1h-2zM5 14h1v1h-1zM11 14h1v1h-1zM13 14h3v1h-3zM17 14h1v1h-1zM19 14h7v1h-7zM29 14h1v1h-1zM1 15h2v1h-2zM4 15h1v1h-1zM6 15h2v1h-2zM14 15h4v1h-4zM21 15h1v1h-1zM23 15h2v1h-2zM26 15h2v1h-2zM1 16h1v1h-1zM4 16h3v1h-3zM8 16h2v1h-2zM11 16h1v1h-1zM14 16h1v1h-1zM16 16h1v1h-1zM19 16h5v1h-5zM28 16h1v1h-1zM2 17h2v1h-2zM6 17h3v1h-3zM10 17h2v1h-2zM13 17h1v1h-1zM15 17h6v1h-6zM26 17h2v1h-2zM1 18h2v1h-2zM4 18h1v1h-1zM8 18h1v1h-1zM10 18h1v1h-1zM13 18h1v1h-1zM17 18h9v1h-9zM27 18h1v1h-1zM29 18h1v1h-1zM1 19h1v1h-1zM4 19h1v1h-1zM7 19h1v1h-1zM11 19h1v1h-1zM13 19h1v1h-1zM16 19h3v1h-3zM21 19h1v1h-1zM27 19h1v1h-1zM1 20h1v1h-1zM3 20h4v1h-4zM8 20h2v1h-2zM15 20h2v1h-2zM20 20h2v1h-2zM24 20h1v1h-1zM28 20h1v1h-1zM1 21h1v1h-1zM3 21h1v1h-1zM5 21h1v1h-1zM7 21h7v1h-7zM17 21h2v1h-2zM20 21h6v1h-6zM27 21h3v1h-3zM9 22h1v1h-1zM12 22h1v1h-1zM14 22h2v1h-2zM18 22h2v1h-2zM21 22h1v1h-1zM25 22h5v1h-5zM1 23h7v1h-7zM10 23h2v1h-2zM14 23h3v1h-3zM18 23h4v1h-4zM23 23h1v1h-1zM25 23h3v1h-3zM1 24h1v1h-1zM7 24h1v1h-1zM9 24h2v1h-2zM13 24h2v1h-2zM20 24h2v1h-2zM25 24h1v1h-1zM29 24h1v1h-1zM1 25h1v1h-1zM3 25h3v1h-3zM7 25h1v1h-1zM9 25h4v1h-4zM15 25h5v1h-5zM21 25h5v1h-5zM27 25h2v1h-2zM1 26h1v1h-1zM3 26h3v1h-3zM7 26h1v1h-1zM9 26h1v1h-1zM11 26h3v1h-3zM20 26h1v1h-1zM26 26h4v1h-4zM1 27h1v1h-1zM3 27h3v1h-3zM7 27h1v1h-1zM9 27h1v1h-1zM11 27h1v1h-1zM14 27h3v1h-3zM18 27h1v1h-1zM20 27h2v1h-2zM23 27h6v1h-6zM1 28h1v1h-1zM7 28h1v1h-1zM10 28h2v1h-2zM15 28h1v1h-1zM17 28h1v1h-1zM21 28h2v1h-2zM24 28h3v1h-3zM28 28h1v1h-1zM1 29h7v1h-7zM9 29h1v1h-1zM14 29h1v1h-1zM16 29h1v1h-1zM18 29h1v1h-1zM20 29h1v1h-1zM22 29h2v1h-2zM27 29h1v1h-1z"/></svg></div><div class="dz-el" data-el="group" style="left:10%;top:10%;width:50%;height:20%"><div class="dz-el" data-el="child-shape" style="left:0%;top:0%;width:100%;height:100%;background:#abcdef;border-radius:1.7647cqw;border:0.3268cqw solid #123456"></div><div class="dz-el dz-text" data-el="child-text" style="left:10%;top:10%;width:80%;height:80%;justify-content:flex-start"><p class="dz-tx" style="font-family:&#39;Arimo&#39;, Arial, Helvetica, sans-serif;font-size:2.9412cqw;font-weight:400;line-height:1.2;color:#123456;text-align:left">Pickup <span style="font-weight:700">here</span></p></div></div></div>"`);
    expect(publicHtml).toMatchInlineSnapshot(`"<div class="dz-page" style="aspect-ratio:8.5/11;background:#ffffff"><div class="dz-el dz-text" style="left:10%;top:10%;width:50%;height:20%;justify-content:flex-start"><p class="dz-tx" style="font-family:&#39;Arimo&#39;, Arial, Helvetica, sans-serif;font-size:11.7647cqw;font-weight:400;line-height:1.2;color:#123456;text-align:left">Pickup <span style="font-weight:700">here</span></p></div><div class="dz-el" style="left:10%;top:10%;width:50%;height:20%"><img class="dz-img" src="/a/0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef" alt="Store counter" decoding="async" style="object-fit:cover"></div><div class="dz-el" style="left:10%;top:10%;width:50%;height:20%;background:#abcdef;border-radius:1.7647cqw;border:0.3268cqw solid #123456"></div><div class="dz-el" style="left:10%;top:10%;width:50%;height:20%"><div class="dz-line" style="border-top:0.3268cqw dotted #123456;transform:translateY(-50%)"></div></div><div class="dz-el dz-qr" style="left:10%;top:10%;width:50%;height:20%;background:#ffffff"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 31 31" shape-rendering="crispEdges" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><rect width="31" height="31" fill="#ffffff"/><path fill="#000000" d="M1 1h7v1h-7zM11 1h3v1h-3zM16 1h2v1h-2zM19 1h3v1h-3zM23 1h7v1h-7zM1 2h1v1h-1zM7 2h1v1h-1zM10 2h1v1h-1zM12 2h2v1h-2zM18 2h2v1h-2zM23 2h1v1h-1zM29 2h1v1h-1zM1 3h1v1h-1zM3 3h3v1h-3zM7 3h1v1h-1zM9 3h2v1h-2zM12 3h2v1h-2zM15 3h1v1h-1zM17 3h1v1h-1zM20 3h2v1h-2zM23 3h1v1h-1zM25 3h3v1h-3zM29 3h1v1h-1zM1 4h1v1h-1zM3 4h3v1h-3zM7 4h1v1h-1zM9 4h3v1h-3zM18 4h1v1h-1zM20 4h1v1h-1zM23 4h1v1h-1zM25 4h3v1h-3zM29 4h1v1h-1zM1 5h1v1h-1zM3 5h3v1h-3zM7 5h1v1h-1zM9 5h2v1h-2zM12 5h1v1h-1zM14 5h3v1h-3zM19 5h2v1h-2zM23 5h1v1h-1zM25 5h3v1h-3zM29 5h1v1h-1zM1 6h1v1h-1zM7 6h1v1h-1zM9 6h1v1h-1zM12 6h6v1h-6zM19 6h1v1h-1zM21 6h1v1h-1zM23 6h1v1h-1zM29 6h1v1h-1zM1 7h7v1h-7zM9 7h1v1h-1zM11 7h1v1h-1zM13 7h1v1h-1zM15 7h1v1h-1zM17 7h1v1h-1zM19 7h1v1h-1zM21 7h1v1h-1zM23 7h7v1h-7zM9 8h2v1h-2zM14 8h1v1h-1zM16 8h2v1h-2zM21 8h1v1h-1zM1 9h1v1h-1zM3 9h5v1h-5zM12 9h2v1h-2zM15 9h1v1h-1zM18 9h2v1h-2zM23 9h5v1h-5zM1 10h5v1h-5zM8 10h5v1h-5zM17 10h9v1h-9zM29 10h1v1h-1zM1 11h2v1h-2zM4 11h1v1h-1zM7 11h1v1h-1zM10 11h1v1h-1zM16 11h1v1h-1zM18 11h1v1h-1zM23 11h1v1h-1zM25 11h1v1h-1zM1 12h1v1h-1zM4 12h2v1h-2zM8 12h1v1h-1zM11 12h3v1h-3zM15 12h2v1h-2zM20 12h1v1h-1zM23 12h4v1h-4zM28 12h1v1h-1zM2 13h3v1h-3zM7 13h2v1h-2zM10 13h1v1h-1zM12 13h2v1h-2zM17 13h2v1h-2zM21 13h1v1h-1zM24 13h1v1h-1zM26 13h2v1h-2zM5 14h1v1h-1zM11 14h1v1h-1zM13 14h3v1h-3zM17 14h1v1h-1zM19 14h7v1h-7zM29 14h1v1h-1zM1 15h2v1h-2zM4 15h1v1h-1zM6 15h2v1h-2zM14 15h4v1h-4zM21 15h1v1h-1zM23 15h2v1h-2zM26 15h2v1h-2zM1 16h1v1h-1zM4 16h3v1h-3zM8 16h2v1h-2zM11 16h1v1h-1zM14 16h1v1h-1zM16 16h1v1h-1zM19 16h5v1h-5zM28 16h1v1h-1zM2 17h2v1h-2zM6 17h3v1h-3zM10 17h2v1h-2zM13 17h1v1h-1zM15 17h6v1h-6zM26 17h2v1h-2zM1 18h2v1h-2zM4 18h1v1h-1zM8 18h1v1h-1zM10 18h1v1h-1zM13 18h1v1h-1zM17 18h9v1h-9zM27 18h1v1h-1zM29 18h1v1h-1zM1 19h1v1h-1zM4 19h1v1h-1zM7 19h1v1h-1zM11 19h1v1h-1zM13 19h1v1h-1zM16 19h3v1h-3zM21 19h1v1h-1zM27 19h1v1h-1zM1 20h1v1h-1zM3 20h4v1h-4zM8 20h2v1h-2zM15 20h2v1h-2zM20 20h2v1h-2zM24 20h1v1h-1zM28 20h1v1h-1zM1 21h1v1h-1zM3 21h1v1h-1zM5 21h1v1h-1zM7 21h7v1h-7zM17 21h2v1h-2zM20 21h6v1h-6zM27 21h3v1h-3zM9 22h1v1h-1zM12 22h1v1h-1zM14 22h2v1h-2zM18 22h2v1h-2zM21 22h1v1h-1zM25 22h5v1h-5zM1 23h7v1h-7zM10 23h2v1h-2zM14 23h3v1h-3zM18 23h4v1h-4zM23 23h1v1h-1zM25 23h3v1h-3zM1 24h1v1h-1zM7 24h1v1h-1zM9 24h2v1h-2zM13 24h2v1h-2zM20 24h2v1h-2zM25 24h1v1h-1zM29 24h1v1h-1zM1 25h1v1h-1zM3 25h3v1h-3zM7 25h1v1h-1zM9 25h4v1h-4zM15 25h5v1h-5zM21 25h5v1h-5zM27 25h2v1h-2zM1 26h1v1h-1zM3 26h3v1h-3zM7 26h1v1h-1zM9 26h1v1h-1zM11 26h3v1h-3zM20 26h1v1h-1zM26 26h4v1h-4zM1 27h1v1h-1zM3 27h3v1h-3zM7 27h1v1h-1zM9 27h1v1h-1zM11 27h1v1h-1zM14 27h3v1h-3zM18 27h1v1h-1zM20 27h2v1h-2zM23 27h6v1h-6zM1 28h1v1h-1zM7 28h1v1h-1zM10 28h2v1h-2zM15 28h1v1h-1zM17 28h1v1h-1zM21 28h2v1h-2zM24 28h3v1h-3zM28 28h1v1h-1zM1 29h7v1h-7zM9 29h1v1h-1zM14 29h1v1h-1zM16 29h1v1h-1zM18 29h1v1h-1zM20 29h1v1h-1zM22 29h2v1h-2zM27 29h1v1h-1z"/></svg></div><div class="dz-el" style="left:10%;top:10%;width:50%;height:20%"><div class="dz-el" style="left:0%;top:0%;width:100%;height:100%;background:#abcdef;border-radius:1.7647cqw;border:0.3268cqw solid #123456"></div><div class="dz-el dz-text" style="left:10%;top:10%;width:80%;height:80%;justify-content:flex-start"><p class="dz-tx" style="font-family:&#39;Arimo&#39;, Arial, Helvetica, sans-serif;font-size:2.9412cqw;font-weight:400;line-height:1.2;color:#123456;text-align:left">Pickup <span style="font-weight:700">here</span></p></div></div></div>"`);
  });

  it('positions text as percentages of the page dimensions', () => {
    const { html } = renderPage(design);
    expect(html).toContain('left:10%;top:10%;width:50%;height:20%;');
  });

  it('scales 72pt text across an 8.5in page', () => {
    const { html } = renderPage(design);
    expect(html).toContain('font-size:11.7647cqw;');
  });

  it('scales 12pt text across a 1080px page at 96 dpi', () => {
    const input = parseDesign({ ...designFixture, page: pixelPage, elements: [{ ...text, size: 12 }] });
    const { html } = renderPage(input);
    expect(html).toContain(`font-size:${num((12 / 72 * 96) / 1080 * 100)}cqw;`);
  });

  it('escapes hostile text runs and image alt text', () => {
    const input = parseDesign({
      ...designFixture,
      elements: [
        {
          ...text,
          runs: [
            { text: '<script>alert(1)</script>' },
            { text: '"><img src=x onerror=alert(1)>' },
            { text: '</p><style>body{}</style>' },
            { text: "' onmouseover='x" },
          ],
        },
        { ...image, alt: '"><script>' },
      ],
    });
    const { html } = renderPage(input, { mode: 'public' });

    expect(html).not.toContain('<script');
    expect(html).not.toContain('<img src=x');
    expect(html).not.toContain('<style>');
    expect(html).not.toContain("' onmouseover='x");
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('&quot;&gt;&lt;img src=x onerror=alert(1)&gt;');
    expect(html).toContain('&lt;/p&gt;&lt;style&gt;body{}&lt;/style&gt;');
    expect(html).toContain('&#39; onmouseover=&#39;x');
    expect(html).toContain('alt="&quot;&gt;&lt;script&gt;" decoding="async"');
  });

  it('uses a safe fallback for a fill that bypasses schema validation', () => {
    const valid = parseDesign({ ...designFixture, elements: [shape] });
    const [element] = valid.elements;
    if (element.type !== 'shape') throw new Error('Expected a shape fixture');
    const { html } = renderPage({
      page: valid.page,
      elements: [{ ...element, fill: 'red;background:url(x)' }],
    });

    expect(html).not.toContain('url(x)');
    expect(html).toContain('background:transparent');
  });

  it('collects regular and bold Arimo faces once each', () => {
    const input = parseDesign({
      ...designFixture,
      elements: [{ ...text, weight: 400 }, { ...text, id: 'repeated-text', weight: 400 }],
    });
    expect(renderPage(input).faces).toEqual([
      { key: 'arimo', weight: 400, style: 'normal' },
      { key: 'arimo', weight: 700, style: 'normal' },
    ]);
  });

  it('snaps Archivo Black to its available weight', () => {
    const input = parseDesign({ ...designFixture, elements: [{ ...text, font: 'archivo-black', weight: 700 }] });
    const { faces, html } = renderPage(input);
    expect(faces).toEqual([{ key: 'archivo-black', weight: 400, style: 'normal' }]);
    expect(html).toContain('font-weight:400;');
  });

  it('collects a normal face when Caveat has no italic font file', () => {
    const input = parseDesign({
      ...designFixture,
      elements: [{ ...text, font: 'caveat', italic: true, runs: [{ text: 'Pickup here' }] }],
    });
    expect(renderPage(input).faces).toEqual([{ key: 'caveat', weight: 400, style: 'normal' }]);
  });
});

it('emits one @font-face rule per face with its WOFF2 URL', () => {
  const css = fontFaceCss(renderPage(design).faces);
  expect(css.match(/@font-face\{/g)).toHaveLength(2);
  expect(css).toContain('url(/design-fonts/arimo-400-normal.woff2)');
  expect(css).toContain('url(/design-fonts/arimo-700-normal.woff2)');
});

describe('renderDocument', () => {
  it('sets the print size and robots metadata in a script-free document', () => {
    const html = renderDocument(design, { title: design.title });
    expect(html).toContain('@page{size:8.5in 11in;margin:0}');
    expect(html).toContain('<meta name="robots" content="noindex,nofollow">');
    expect(html).not.toContain('<script');
  });

  it('prints a 1080px square at 11.25 inches per side', () => {
    const html = renderDocument({ ...design, page: pixelPage }, { title: design.title });
    expect(html).toContain('@page{size:11.25in 11.25in;margin:0}');
  });

  it('escapes a title that attempts to close the title element', () => {
    const input = { ...design, title: '</title><script>' };
    const html = renderDocument(input, { title: input.title });
    expect(html).toContain('<title>&lt;/title&gt;&lt;script&gt;</title>');
    expect(html).not.toContain('<script');
  });
});

it('returns a neutral unavailable document', () => {
  const html = renderNotAvailableDocument();
  expect(html).toContain("This page isn't available.");
  expect(html).not.toMatch(/\b(staff|login|dashboard)\b/i);
});

it('renders a QR SVG with a viewBox and one path', () => {
  const svg = qrSvg(qrUrl);
  expect(svg).toMatch(/^<svg\b[^>]*\bviewBox="0 0 \d+ \d+"[^>]*>.*<\/svg>$/);
  expect(svg.match(/<path\b/g)).toHaveLength(1);
});

it('falls back to black for a malformed QR foreground', () => {
  const svg = qrSvg(qrUrl, { fg: 'red;x' });
  expect(svg).toContain('<path fill="#000000"');
  expect(svg).not.toContain('red;x');
});

it.each([
  ['in', 1],
  ['mm', 25.4],
  ['px', 96],
] as const)('round-trips points through %s', (unit, unitsPerInch) => {
  const points = 18;
  const units = ptToUnits(points, unit);
  expect(units).toBeCloseTo(unitsPerInch / 4, 10);
  expect(unitsToPt(units, unit)).toBeCloseTo(points, 10);
});
