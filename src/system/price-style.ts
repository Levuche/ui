import type { CSSProperties } from 'react';
import { contrastRatio, SURFACE_INK_COLORS } from './contrast';
import { isSafeColor } from './safe-color';

/*
 * How a list shows its prices (ui#327): on a line under the words, as
 * today, or as a pill at the end of each row, in its own fill, words and
 * corners. A collection and a link list take it as `priceStyle`:
 *
 *   <Collection priceStyle={{ shape: 'pill', fill: '#FBE3D3' }} ... />
 *
 * On a collection drawn as a list, the pill goes to the end of each row
 * (the left in right-to-left text); in a grid it stays under the words,
 * as a pill. On a link list, a row's own end words (a price) are drawn as
 * the pill. With no fill, the pill takes the page's second surface. With
 * a fill and no words colour, the words are light or dark, whichever reads
 * better. Left out, or `line`, nothing changes.
 */

export const PRICE_SHAPES = ['line', 'pill'] as const;
export type PriceShape = (typeof PRICE_SHAPES)[number];

/** A pill's corners, in px; 999 for fully round is the default. */
export const MAX_PRICE_RADIUS = 24;

export type PriceStyle = {
  shape?: PriceShape;
  /** The pill's fill. */
  fill?: string;
  /** The pill's words. */
  ink?: string;
  /** The pill's corners, in px. Left out, fully round. */
  radius?: number;
};

/** The fields of a price style, in the order an editor shows them. */
export const PRICE_STYLE_FIELDS = [
  {
    name: 'shape',
    label: 'Show prices',
    type: 'choice',
    options: PRICE_SHAPES,
    optionLabels: { line: 'Under the words', pill: 'As a pill at the end' },
    default: 'line',
    control: 'segments',
  },
  {
    name: 'fill',
    label: 'Pill fill',
    type: 'colour',
    when: { field: 'shape', is: ['pill'] },
  },
  {
    name: 'ink',
    label: 'Pill words',
    type: 'colour',
    help: 'Left empty, light or dark, whichever reads on the fill.',
    when: { field: 'shape', is: ['pill'] },
  },
  {
    name: 'radius',
    label: 'Pill corners',
    type: 'number',
    min: 0,
    max: MAX_PRICE_RADIUS,
    step: 1,
    unit: 'px',
    help: 'Left empty, fully round.',
    when: { field: 'shape', is: ['pill'] },
  },
] as const;

/** A price style that draws pills, checked, or null for the usual line. */
export function cleanPriceStyle(style: unknown): PriceStyle | null {
  if (!style || typeof style !== 'object' || Array.isArray(style)) return null;
  const raw = style as Record<string, unknown>;
  if (raw.shape !== 'pill') return null;
  const clean: PriceStyle = { shape: 'pill' };
  for (const key of ['fill', 'ink'] as const) {
    const value = raw[key];
    if (typeof value === 'string' && isSafeColor(value))
      clean[key] = value.trim();
  }
  if (typeof raw.radius === 'number' && Number.isFinite(raw.radius))
    clean.radius = Math.min(
      MAX_PRICE_RADIUS,
      Math.max(0, Math.round(raw.radius))
    );
  return clean;
}

const rem = (px: number) => `${Math.round((px / 16) * 10000) / 10000}rem`;

/** What a list writes for pills: the mark and the pill's colours. */
export function priceStyleProps(style: unknown): {
  style: CSSProperties;
  'data-price-pill'?: '';
} {
  const clean = cleanPriceStyle(style);
  if (!clean) return { style: {} };
  const vars: Record<string, string> = {};
  if (clean.fill) {
    vars['--pill-fill'] = clean.fill;
    const light = contrastRatio(SURFACE_INK_COLORS.light, clean.fill) ?? 0;
    const dark = contrastRatio(SURFACE_INK_COLORS.dark, clean.fill) ?? 0;
    vars['--pill-ink'] =
      clean.ink ??
      (light >= dark ? SURFACE_INK_COLORS.light : SURFACE_INK_COLORS.dark);
  } else if (clean.ink) {
    vars['--pill-ink'] = clean.ink;
  }
  if (clean.radius !== undefined) vars['--pill-radius'] = rem(clean.radius);
  return { style: vars as CSSProperties, 'data-price-pill': '' };
}

/**
 * Why a pill's words can't be read, for the editor to show beside it: its
 * own words colour under 4.5:1 on its own fill. Null when they read, or
 * when only one of them is set (the other follows the page or the fill).
 */
export function priceStyleIssue(style: unknown): string | null {
  const clean = cleanPriceStyle(style);
  if (!clean?.fill || !clean.ink) return null;
  const ratio = contrastRatio(clean.ink, clean.fill);
  return ratio !== null && ratio < 4.5
    ? `The price is ${ratio.toFixed(1)}:1 on its pill; it needs 4.5:1.`
    : null;
}
