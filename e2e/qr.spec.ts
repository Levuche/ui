import { expect, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QrCode, qrEncode, qrLevelFor, qrSvg } from '../src/organisms/qr-code';

/* QR codes: real codes from the block's encoder, checked by their shape. */

/** The 7 by 7 corner square a scanner looks for, at row y, column x. */
function hasFinder(m: boolean[][], y: number, x: number) {
  for (let r = 0; r < 7; r++)
    for (let c = 0; c < 7; c++) {
      const ring = r === 0 || r === 6 || c === 0 || c === 6;
      const core = r >= 2 && r <= 4 && c >= 2 && c <= 4;
      if (m[y + r][x + c] !== (ring || core)) return false;
    }
  return true;
}

test('a link becomes a square code with three corner squares', () => {
  const m = qrEncode('https://levuche.com/desi-origins');
  const n = m.length;
  // Sizes go 21, 25, 29 … squares; this link needs the third.
  expect(n).toBe(29);
  for (const row of m) expect(row).toHaveLength(n);
  expect(hasFinder(m, 0, 0)).toBe(true);
  expect(hasFinder(m, 0, n - 7)).toBe(true);
  expect(hasFinder(m, n - 7, 0)).toBe(true);
});

test('any language fits, and a higher level makes a denser code', () => {
  const text = 'नमस्ते 👋 café';
  expect(qrEncode(text, 'H').length).toBeGreaterThan(
    qrEncode(text, 'L').length
  );
});

test('empty or too long text gives no code', () => {
  expect(qrEncode('')).toEqual([]);
  expect(qrEncode('x'.repeat(3000))).toEqual([]);
  // Fits at L, too long at H.
  expect(qrEncode('x'.repeat(2500), 'L').length).toBeGreaterThan(0);
  expect(qrEncode('x'.repeat(2500), 'H')).toEqual([]);
});

test('the SVG keeps a quiet border and escapes its title', () => {
  const m = qrEncode('hi');
  const svg = qrSvg(m, { title: 'a<b' });
  expect(svg).toContain(`viewBox="0 0 ${m.length + 8} ${m.length + 8}"`);
  expect(svg).toContain('<title>a&#60;b</title>');
});

test('a link too long for its level drops to one it fits at', () => {
  const short = 'https://levuche.com/desi-origins';
  expect(qrLevelFor(short, 'H')).toBe('H');
  expect(qrLevelFor(short)).toBe('M');
  // About 1,700 characters: too long for H and Q, fits at M.
  const long = `https://example.com/?q=${'a'.repeat(1700)}`;
  expect(qrEncode(long, 'H')).toEqual([]);
  expect(qrLevelFor(long, 'H')).toBe('M');
  // Never higher than asked for.
  expect(qrLevelFor(long, 'L')).toBe('L');
  // Fits nowhere, or nothing to draw.
  expect(qrLevelFor('x'.repeat(3000), 'H')).toBeNull();
  expect(qrLevelFor('', 'M')).toBeNull();
  // An unknown level reads as M.
  expect(qrLevelFor(short, 'X' as 'M')).toBe('M');
});

test('the block still draws a long link, at the level it fits', () => {
  const long = `https://example.com/?q=${'a'.repeat(1700)}`;
  const html = renderToStaticMarkup(
    createElement(QrCode, { value: long, level: 'H' })
  );
  expect(html).toContain('src="data:image/svg+xml');
  const none = renderToStaticMarkup(
    createElement(QrCode, { value: 'x'.repeat(3000), level: 'H' })
  );
  expect(none).not.toContain('data:image/svg+xml');
});
