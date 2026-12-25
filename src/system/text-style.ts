import type { CSSProperties } from 'react';
import { contrastRatio, colorHex } from './contrast';
import { isSafeColor } from './safe-color';
import { catalogueChoicesWith, FONT_CATALOGUE } from './font-catalogue';
import {
  SITE_FONTS,
  ownFontList,
  ownFontRefName,
  resolveFont,
  type SiteFontId,
} from './typography';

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

/**
 * A font a text style can pick: the page's heading or words font, a device
 * font, a free font from the catalogue as "g:<id>" (ui#465), or one of the
 * page's own uploaded fonts by its family name as "u:<name>", the way rich
 * text names one.
 */
export type TextStyleFont =
  'heading' | 'text' | SiteFontId | `g:${string}` | `u:${string}`;

/** Fonts a text style can pick, in the order an editor lists them. */
export const TEXT_STYLE_FONTS: readonly TextStyleFont[] = [
  'heading',
  'text',
  ...SITE_FONTS.map((font) => font.id),
  ...FONT_CATALOGUE.map((family) => `g:${family.id}` as const),
];

/** Weights, as CSS numbers. */
export const TEXT_STYLE_WEIGHTS = [
  '100',
  '200',
  '300',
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
/** Line height as a multiple of the size, from tight to airy (ui#465). */
export const MIN_LINE_HEIGHT = 0.8;
export const MAX_LINE_HEIGHT = 2.5;
/** How the words are cased: as typed, capitals, small letters, or Title Case. */
export const TEXT_CASES = ['none', 'upper', 'lower', 'title'] as const;
export type TextCase = (typeof TEXT_CASES)[number];
/** The narrowest and widest a font with a width axis draws, in percent (ui#472). */
export const MIN_TEXT_WIDTH = 50;
export const MAX_TEXT_WIDTH = 150;
/** How numbers are drawn (ui#472): as the font has them, all one width, or old style. */
export const TEXT_NUMBERS = ['normal', 'tabular', 'oldstyle'] as const;
export type TextNumbers = (typeof TEXT_NUMBERS)[number];
/** Ligatures (ui#472): as the font has them, none, or fancy ones too. */
export const TEXT_LIGATURES = ['normal', 'none', 'fancy'] as const;
export type TextLigatures = (typeof TEXT_LIGATURES)[number];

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
  /** Line height as a multiple of the size, as 1.2 (ui#465). */
  lineHeight?: number;
  /** Capitals, small letters or Title Case; `none` keeps them as typed. */
  case?: TextCase;
  /** Slanted (italic) or upright; left out, as the words are. */
  italic?: boolean;
  /**
   * Narrower or wider letters, in percent of the usual (ui#472): only a free
   * font with a width axis draws it; others keep their width.
   */
  width?: number;
  /** Numbers all one width (for prices and tables) or old style (ui#472). */
  numbers?: TextNumbers;
  /** Small capitals, from a font that has them (ui#472). */
  smallCaps?: boolean;
  /** Ligatures off, or fancy ones on, from a font that has them (ui#472). */
  ligatures?: TextLigatures;
};

const FONT_LABELS: Record<string, string> = {
  heading: 'Headings font',
  text: 'Words font',
  ...Object.fromEntries(SITE_FONTS.map((font) => [font.id, font.label])),
  ...Object.fromEntries(
    FONT_CATALOGUE.map((family) => [`g:${family.id}`, family.family])
  ),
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
    help: 'The page’s heading or words font, one of your uploaded fonts, a font every device has, or a free font. Left unset, as the words have it.',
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
      '100': 'Thin',
      '200': 'Extra light',
      '300': 'Light',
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
  {
    name: 'lineHeight',
    label: 'Line height',
    type: 'number',
    min: MIN_LINE_HEIGHT,
    max: MAX_LINE_HEIGHT,
    step: 0.05,
    unit: '×',
    control: 'slider',
    help: 'The space each line takes, as a multiple of the size: about 1.1 for titles, 1.5 for paragraphs.',
  },
  {
    name: 'case',
    label: 'Case',
    type: 'choice',
    options: TEXT_CASES,
    optionLabels: {
      none: 'As typed',
      upper: 'CAPITALS',
      lower: 'small letters',
      title: 'Title Case',
    },
    control: 'segments',
  },
  {
    name: 'italic',
    label: 'Italic',
    type: 'toggle',
    help: 'Slanted words. A free font without an italic is slanted by the browser.',
  },
  // ui#472: each shown only for a free font that has it.
  {
    name: 'width',
    label: 'Width',
    type: 'number',
    min: 60,
    max: 125,
    step: 5,
    unit: '%',
    control: 'slider',
    help: 'Narrower or wider letters, for a font made to change its width. 100 is its usual width.',
    when: { field: 'family', is: catalogueChoicesWith({ axis: 'wdth' }) },
  },
  {
    name: 'numbers',
    label: 'Numbers',
    type: 'choice',
    options: TEXT_NUMBERS,
    optionLabels: {
      normal: 'As the font has them',
      tabular: 'All one width',
      oldstyle: 'Old style',
    },
    control: 'menu',
    help: 'All one width keeps prices and times in a column lined up.',
    when: {
      field: 'family',
      is: catalogueChoicesWith({ features: ['tnum', 'onum'] }),
    },
  },
  {
    name: 'smallCaps',
    label: 'Small capitals',
    type: 'toggle',
    help: 'Small letters drawn as capitals the height of small ones.',
    when: { field: 'family', is: catalogueChoicesWith({ features: ['smcp'] }) },
  },
  {
    name: 'ligatures',
    label: 'Ligatures',
    type: 'choice',
    options: TEXT_LIGATURES,
    optionLabels: {
      normal: 'As the font has them',
      none: 'Off',
      fancy: 'Fancy ones too',
    },
    control: 'segments',
    help: 'Letters the font joins, like fi. Fancy ones suit a title more than a paragraph.',
    when: {
      field: 'family',
      is: catalogueChoicesWith({ features: ['liga', 'dlig'] }),
    },
  },
] as const;

/** A number in range, or undefined for anything else. */
function within(value: unknown, min: number, max: number) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
  return Math.min(max, Math.max(min, value));
}

const rem = (px: number) => `${Math.round((px / 16) * 10000) / 10000}rem`;

const FONT_SET = new Set<string>(TEXT_STYLE_FONTS);

/**
 * The style with only what a page can use: every field checked. `maxSize`
 * is the largest size kept (MAX_TEXT_SIZE for a card's words; a page's
 * titles go larger, see type-scale.ts).
 */
export function cleanTextStyle(
  style: unknown,
  { maxSize = MAX_TEXT_SIZE }: { maxSize?: number } = {}
): TextStyle | null {
  if (!style || typeof style !== 'object' || Array.isArray(style)) return null;
  const raw = style as Record<string, unknown>;
  const clean: TextStyle = {};
  if (
    typeof raw.family === 'string' &&
    (FONT_SET.has(raw.family) || ownFontRefName(raw.family))
  )
    clean.family = raw.family as TextStyleFont;
  const size = within(raw.size, MIN_TEXT_SIZE, maxSize);
  if (size !== undefined) clean.size = size;
  if (TEXT_STYLE_WEIGHTS.includes(raw.weight as TextStyleWeight))
    clean.weight = raw.weight as TextStyleWeight;
  const spacing = within(raw.spacing, MIN_LETTER_SPACING, MAX_LETTER_SPACING);
  if (spacing !== undefined) clean.spacing = spacing;
  if (typeof raw.color === 'string' && isSafeColor(raw.color))
    clean.color = raw.color.trim();
  const opacity = within(raw.opacity, MIN_TEXT_OPACITY, 100);
  if (opacity !== undefined && opacity < 100) clean.opacity = opacity;
  const lineHeight = within(raw.lineHeight, MIN_LINE_HEIGHT, MAX_LINE_HEIGHT);
  if (lineHeight !== undefined)
    clean.lineHeight = Math.round(lineHeight * 100) / 100;
  if (TEXT_CASES.includes(raw.case as TextCase))
    clean.case = raw.case as TextCase;
  if (typeof raw.italic === 'boolean') clean.italic = raw.italic;
  const width = within(raw.width, MIN_TEXT_WIDTH, MAX_TEXT_WIDTH);
  if (width !== undefined) clean.width = Math.round(width * 10) / 10;
  if (TEXT_NUMBERS.includes(raw.numbers as TextNumbers))
    clean.numbers = raw.numbers as TextNumbers;
  if (typeof raw.smallCaps === 'boolean') clean.smallCaps = raw.smallCaps;
  if (TEXT_LIGATURES.includes(raw.ligatures as TextLigatures))
    clean.ligatures = raw.ligatures as TextLigatures;
  return Object.keys(clean).length ? clean : null;
}

/** CSS font-variant-numeric for each way of drawing numbers (ui#472). */
export const NUMBERS_CSS: Record<TextNumbers, string> = {
  normal: 'normal',
  tabular: 'tabular-nums',
  oldstyle: 'oldstyle-nums',
};

/** CSS font-variant-ligatures for each choice (ui#472). */
export const LIGATURES_CSS: Record<TextLigatures, string> = {
  normal: 'normal',
  none: 'none',
  fancy: 'common-ligatures discretionary-ligatures',
};

/**
 * The CSS a style's width and features draw (ui#472), as property and
 * value, in the order they're written; empty when it sets none of them.
 */
export function textFeatureCss(
  style: TextStyle | null
): [property: string, value: string][] {
  if (!style) return [];
  const out: [string, string][] = [];
  if (style.width !== undefined) out.push(['font-stretch', `${style.width}%`]);
  if (style.numbers)
    out.push(['font-variant-numeric', NUMBERS_CSS[style.numbers]]);
  if (style.smallCaps !== undefined)
    out.push(['font-variant-caps', style.smallCaps ? 'small-caps' : 'normal']);
  if (style.ligatures)
    out.push(['font-variant-ligatures', LIGATURES_CSS[style.ligatures]]);
  return out;
}

/** CSS text-transform for each case. */
export const CASE_CSS: Record<TextCase, string> = {
  none: 'none',
  upper: 'uppercase',
  lower: 'lowercase',
  title: 'capitalize',
};

/** The font-family list a style's font draws with, or undefined. */
export function textStyleFont(family: TextStyleFont | undefined) {
  if (!family) return undefined;
  // One of the page's own fonts, by name: its @font-face rules are the
  // page's (fontFaceCss), so the name alone finds it.
  const own = ownFontRefName(family);
  return own ? ownFontList(own) : resolveFont(family);
}

/**
 * The inline style for words with this text style, or undefined when it
 * sets nothing usable, so the element keeps exactly the markup it had.
 */
export function textStyleCss(style: unknown): CSSProperties | undefined {
  const clean = cleanTextStyle(style);
  if (!clean) return undefined;
  const css: CSSProperties = {};
  const font = textStyleFont(clean.family);
  if (font) css.fontFamily = font;
  if (clean.size !== undefined) css.fontSize = rem(clean.size);
  if (clean.weight) css.fontWeight = Number(clean.weight);
  if (clean.spacing !== undefined) css.letterSpacing = rem(clean.spacing);
  if (clean.lineHeight !== undefined) css.lineHeight = clean.lineHeight;
  if (clean.case) css.textTransform = CASE_CSS[clean.case] as 'none';
  if (clean.italic !== undefined)
    css.fontStyle = clean.italic ? 'italic' : 'normal';
  if (clean.width !== undefined) css.fontStretch = `${clean.width}%`;
  if (clean.numbers)
    css.fontVariantNumeric = NUMBERS_CSS[clean.numbers] as 'normal';
  if (clean.smallCaps !== undefined)
    css.fontVariantCaps = clean.smallCaps ? 'small-caps' : 'normal';
  if (clean.ligatures)
    css.fontVariantLigatures = LIGATURES_CSS[clean.ligatures] as 'normal';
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
