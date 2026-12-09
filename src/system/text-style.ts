import type { CSSProperties } from 'react';
import { contrastRatio, colorHex } from './contrast';
import { isSafeColor } from './theme';
import { SITE_FONTS, siteFont } from './typography';

/*
 * A text style (ui#306): one shared group a card's title and its detail
 * line each take, so a creator sets the font, size, weight, letter spacing,
 * colour and opacity of those words without custom CSS:
 *
 *   <LinkCard titleStyle={{ family: 'heading', size: 21, weight: '800' }}
 *     detailStyle={{ size: 14, color: '#ffffff', opacity: 85 }} />
 *
 * Every field is optional. A style with nothing usable writes no `style`
 * attribute at all, so a card saved before this draws byte for byte as it
 * did. Sizes are typed in px and drawn in rem (16 px to the rem), so they
 * follow the visitor's own text size. TEXT_STYLE_FIELDS is the group's
 * fields; textStyleSetting names it for a block. Plain data and functions.
 */

/** Fonts a text style can pick: the page's two, or a device font. */
export const TEXT_STYLE_FONTS = [
  'heading',
  'text',
  ...SITE_FONTS.map((font) => font.id),
] as const;
export type TextStyleFont = (typeof TEXT_STYLE_FONTS)[number];

/** Weights, as CSS numbers. */
export const TEXT_STYLE_WEIGHTS = [
  '400',
  '500',
  '600',
  '700',
  '800',
  '900',
] as const;
export type TextStyleWeight = (typeof TEXT_STYLE_WEIGHTS)[number];

/** The smallest and largest size, in px. */
export const MIN_TEXT_SIZE = 10;
export const MAX_TEXT_SIZE = 48;
/** Letter spacing from tighter to wider, in px. */
export const MIN_LETTER_SPACING = -3;
export const MAX_LETTER_SPACING = 6;
/** The faintest words can be, in percent: fainter can't be read. */
export const MIN_TEXT_OPACITY = 40;

export type TextStyle = {
  /** The font: the page's heading or words font, or a device font. */
  family?: TextStyleFont;
  /** In px, drawn in rem. */
  size?: number;
  weight?: TextStyleWeight;
  /** Letter spacing in px, drawn in rem; negative is tighter. */
  spacing?: number;
  /** Any plain colour (isSafeColor). */
  color?: string;
  /** How solid the words are, 40 to 100 percent. */
  opacity?: number;
};

const FONT_LABELS: Record<string, string> = {
  heading: 'Headings font',
  text: 'Words font',
  ...Object.fromEntries(SITE_FONTS.map((font) => [font.id, font.label])),
};

/** The fields of a text style, in the order an editor shows them. */
export const TEXT_STYLE_FIELDS = [
  {
    name: 'family',
    label: 'Font',
    type: 'choice',
    options: TEXT_STYLE_FONTS,
    optionLabels: FONT_LABELS,
    control: 'menu',
    help: 'The page’s heading or words font (with your uploaded fonts), or a font every device has. Left unset, as the card has it.',
  },
  {
    name: 'size',
    label: 'Size',
    type: 'number',
    min: MIN_TEXT_SIZE,
    max: MAX_TEXT_SIZE,
    step: 1,
    unit: 'px',
    control: 'slider',
    help: 'In px at the usual text size; it grows with the visitor’s own.',
  },
  {
    name: 'weight',
    label: 'Weight',
    type: 'choice',
    options: TEXT_STYLE_WEIGHTS,
    optionLabels: {
      '400': 'Regular',
      '500': 'Medium',
      '600': 'Semibold',
      '700': 'Bold',
      '800': 'Extra bold',
      '900': 'Black',
    },
    control: 'menu',
  },
  {
    name: 'spacing',
    label: 'Letter spacing',
    type: 'number',
    min: MIN_LETTER_SPACING,
    max: MAX_LETTER_SPACING,
    step: 0.5,
    unit: 'px',
    control: 'slider',
    help: 'Below 0 draws the letters closer, as large titles often are.',
  },
  {
    name: 'color',
    label: 'Colour',
    type: 'colour',
    help: 'Checked against the card: words must stay readable.',
  },
  {
    name: 'opacity',
    label: 'Strength',
    type: 'number',
    min: MIN_TEXT_OPACITY,
    max: 100,
    step: 5,
    unit: '%',
    control: 'slider',
    help: 'Below 100 lets the card show through the words, as for a quieter line.',
  },
] as const;

/** A number in range, or undefined for anything else. */
function within(value: unknown, min: number, max: number) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
  return Math.min(max, Math.max(min, value));
}

const rem = (px: number) => `${Math.round((px / 16) * 10000) / 10000}rem`;

/** The style with only what a page can use: every field checked. */
export function cleanTextStyle(style: unknown): TextStyle | null {
  if (!style || typeof style !== 'object' || Array.isArray(style)) return null;
  const raw = style as Record<string, unknown>;
  const clean: TextStyle = {};
  if (TEXT_STYLE_FONTS.includes(raw.family as TextStyleFont))
    clean.family = raw.family as TextStyleFont;
  const size = within(raw.size, MIN_TEXT_SIZE, MAX_TEXT_SIZE);
  if (size !== undefined) clean.size = size;
  if (TEXT_STYLE_WEIGHTS.includes(raw.weight as TextStyleWeight))
    clean.weight = raw.weight as TextStyleWeight;
  const spacing = within(raw.spacing, MIN_LETTER_SPACING, MAX_LETTER_SPACING);
  if (spacing !== undefined) clean.spacing = spacing;
  if (typeof raw.color === 'string' && isSafeColor(raw.color))
    clean.color = raw.color.trim();
  const opacity = within(raw.opacity, MIN_TEXT_OPACITY, 100);
  if (opacity !== undefined && opacity < 100) clean.opacity = opacity;
  return Object.keys(clean).length ? clean : null;
}

/**
 * The inline style for words with this text style, or undefined when it
 * sets nothing usable, so the element keeps exactly the markup it had.
 */
export function textStyleCss(style: unknown): CSSProperties | undefined {
  const clean = cleanTextStyle(style);
  if (!clean) return undefined;
  const css: CSSProperties = {};
  if (clean.family === 'heading')
    css.fontFamily = 'var(--site-heading-font, var(--site-font))';
  else if (clean.family === 'text') css.fontFamily = 'var(--site-font)';
  else if (clean.family) css.fontFamily = siteFont(clean.family)?.stack;
  if (clean.size !== undefined) css.fontSize = rem(clean.size);
  if (clean.weight) css.fontWeight = Number(clean.weight);
  if (clean.spacing !== undefined) css.letterSpacing = rem(clean.spacing);
  const ink = clean.color ?? 'currentColor';
  if (clean.opacity !== undefined)
    css.color = `color-mix(in srgb, ${ink} ${clean.opacity}%, transparent)`;
  else if (clean.color) css.color = clean.color;
  return css;
}

/** Words large enough for 3:1 (WCAG): 24 px, or 18.66 px when bold. */
export function isLargeText(style: TextStyle | null, usualSize = 16) {
  const size = style?.size ?? usualSize;
  const bold = Number(style?.weight ?? 400) >= 700;
  return size >= 24 || (bold && size >= 18.66);
}

/**
 * Whether words in this style can be read on a card of colour `fill`,
 * where they'd otherwise be `ink`: null when they can (or can't be
 * checked), else what to change. Large words only warn, as the issue asks:
 * a creator may keep a decorative title that reaches 3:1.
 */
export function textStyleIssue(
  style: unknown,
  { fill, ink, usualSize }: { fill: string; ink?: string; usualSize?: number }
): { message: string; ratio: number; warning: boolean } | null {
  const clean = cleanTextStyle(style);
  if (!clean || (!clean.color && clean.opacity === undefined)) return null;
  const base = colorHex(clean.color ?? ink ?? '');
  if (!base) return null;
  const alpha = Math.round(((clean.opacity ?? 100) / 100) * 255)
    .toString(16)
    .padStart(2, '0');
  const ratio = contrastRatio(`${base}${alpha}`, fill);
  if (ratio === null) return null;
  const large = isLargeText(clean, usualSize);
  const needed = large ? 3 : 4.5;
  if (ratio >= 4.5) return null;
  const shown = Math.floor(ratio * 10) / 10;
  if (ratio >= needed)
    return {
      ratio,
      warning: true,
      message: `These words reach ${shown}:1 on the card: fine for large words, but smaller ones need 4.5:1.`,
    };
  return {
    ratio,
    warning: false,
    message: `These words reach only ${shown}:1 on the card. Pick a colour further from the card’s, or raise the strength, to reach ${needed}:1.`,
  };
}
