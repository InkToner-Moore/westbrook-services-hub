// QR codes as compact SVG: one <path> of 1x1 squares on a viewBox, so it scales
// crisply to any size and prints sharp. Pure, no DOM; runs in the browser and the
// worker alike.

import { encode } from 'uqr';

export interface QrSvgOptions {
  fg?: string;
  bg?: string;
  /** Quiet zone in modules. The QR standard asks for 4; 2 is fine for print. */
  border?: number;
  ecc?: 'L' | 'M' | 'Q' | 'H';
  /** Accessible label; omitted means decorative. */
  title?: string;
}

const HEX = /^(#[0-9a-fA-F]{3,8}|transparent)$/;

function escapeXml(text: string): string {
  // eslint-disable-next-line no-control-regex
  return text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function qrSvg(text: string, opts: QrSvgOptions = {}): string {
  const fg = HEX.test(opts.fg ?? '') ? opts.fg! : '#000000';
  const bg = HEX.test(opts.bg ?? '') ? opts.bg! : '#ffffff';
  const border = Math.max(0, Math.min(8, Math.round(opts.border ?? 2)));
  const { data } = encode(text, { ecc: opts.ecc ?? 'M', border: 0 });
  const n = data.length;
  const full = n + border * 2;
  let d = '';
  for (let y = 0; y < n; y++) {
    const row = data[y];
    let x = 0;
    while (x < n) {
      if (!row[x]) {
        x++;
        continue;
      }
      let run = 1;
      while (x + run < n && row[x + run]) run++;
      d += `M${x + border} ${y + border}h${run}v1h-${run}z`;
      x += run;
    }
  }
  const title = opts.title ? `<title>${escapeXml(opts.title)}</title>` : '';
  const role = opts.title ? ' role="img"' : ' aria-hidden="true"';
  const rect = bg === 'transparent' ? '' : `<rect width="${full}" height="${full}" fill="${bg}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${full} ${full}" shape-rendering="crispEdges" preserveAspectRatio="xMidYMid meet"${role}>${title}${rect}<path fill="${fg}" d="${d}"/></svg>`;
}
