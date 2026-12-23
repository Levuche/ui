import type { CSSProperties } from 'react';
import { contrastRatio } from './contrast';
import {
  atStrength,
  cleanFillEffects,
  fillAsSeen,
  fillEffectFields,
  fillEffectVars,
  type FillEffects,
} from './fill-effects';
import { isSafeColor } from './safe-color';
import { SITE_FONTS, siteFont } from './typography';

/*
 * A section's button style (ui#307): one shared group every section with
 * buttons takes as `buttonStyle`, so a creator sets the buttons' exact fill
 * and text colours, height, corners, font, weight, text size and arrow
 * without custom CSS:
 *
 *   <LinkCard buttonStyle={{ fill: '#FFF8F1', ink: '#9A3D1A', height: 44,
 *     radius: 12, family: 'heading', weight: '800', size: 16 }} />
 *
 * Block draws it (look.ts): each field set becomes a CSS variable on the
 * section and a word in its `data-button-style`, and tokens.css applies only
 * the words it finds, to the section's buttons (`a` or `button` with
 * `rounded-site-button`, the class every site button carries). Fill and
 * text colour are used exactly, with no tint, also on a card that turns its
 * buttons inside out. With nothing set, no attribute and no variable are
 * written, so a section saved before this draws byte for byte as it did.
 */

/** Fonts a button can take: the page's two, or a device font. */
export const BUTTON_STYLE_FONTS = [
  'heading',
  'text',
  ...SITE_FONTS.map((font) => font.id),
] as const;
export type ButtonStyleFont = (typeof BUTTON_STYLE_FONTS)[number];

export const BUTTON_STYLE_WEIGHTS = [
  '400',
  '500',
  '600',
  '700',
  '800',
  '900',
] as const;
export type ButtonStyleWeight = (typeof BUTTON_STYLE_WEIGHTS)[number];

/** The arrow a button ends with, where it has one: today's is `arrow`. */
export const BUTTON_ARROWS = ['arrow', 'thin', 'chevron', 'none'] as const;
export type ButtonArrowIcon = (typeof BUTTON_ARROWS)[number];

/**
 * Heights in px. 44 is the least a button may be with a mouse, as every
 * control (--levuche-control); on a touch screen tokens.css keeps it at
 * least 48 px, so a thumb can press it.
 */
export const MIN_BUTTON_HEIGHT = 44;
export const MAX_BUTTON_HEIGHT = 72;
/** Corner radius in px; 32 and up reads as a pill. */
export const MAX_BUTTON_RADIUS = 32;
/** Text size in px. */
export const MIN_BUTTON_TEXT = 12;
export const MAX_BUTTON_TEXT = 22;

export type ButtonStyle = FillEffects & {
  /** A filled button's colour, used exactly. Any plain colour. */
  fill?: string;
  /** A filled button's words and arrow, used exactly. */
  ink?: string;
  /** In px, drawn in rem. */
  height?: number;
  /** In px, drawn in rem. */
  radius?: number;
  family?: ButtonStyleFont;
  weight?: ButtonStyleWeight;
  /** The words' size in px, drawn in rem. */
  size?: number;
  arrow?: ButtonArrowIcon;
};

const FONT_LABELS: Record<string, string> = {
  heading: 'Headings font',
  text: 'Words font',
  ...Object.fromEntries(SITE_FONTS.map((font) => [font.id, font.label])),
};

const [FILL_OPACITY_FIELD, FROST_FIELD, ...LOOK_FIELDS] =
  fillEffectFields('button');

/** The fields of a button style, in the order an editor shows them. */
export const BUTTON_STYLE_FIELDS = [
  {
    name: 'fill',
    label: 'Fill',
    type: 'colour',
    help: 'A filled button’s colour, exactly as picked. An outline button takes it as its line.',
  },
  // A see-through or frosted fill, a shadow and an edge shape (ui#365,
  // ui#366, fill-effects.ts).
  FILL_OPACITY_FIELD,
  FROST_FIELD,
  {
    name: 'ink',
    label: 'Words',
    type: 'colour',
    help: 'The words and arrow on a filled button. Checked against the fill: they need 4.5:1.',
  },
  {
    name: 'height',
    label: 'Height',
    type: 'number',
    min: MIN_BUTTON_HEIGHT,
    max: MAX_BUTTON_HEIGHT,
    step: 2,
    unit: 'px',
    control: 'slider',
    help: 'At least 44 px, and 48 px on touch screens, so a thumb can press it.',
  },
  {
    name: 'radius',
    label: 'Corners',
    type: 'number',
    min: 0,
    max: MAX_BUTTON_RADIUS,
    step: 1,
    unit: 'px',
    control: 'slider',
    help: '0 is square; 32 rounds a button into a pill.',
  },
  {
    name: 'family',
    label: 'Font',
    type: 'choice',
    options: BUTTON_STYLE_FONTS,
    optionLabels: FONT_LABELS,
    control: 'menu',
  },
  {
    name: 'weight',
    label: 'Weight',
    type: 'choice',
    options: BUTTON_STYLE_WEIGHTS,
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
    name: 'size',
    label: 'Text size',
    type: 'number',
    min: MIN_BUTTON_TEXT,
    max: MAX_BUTTON_TEXT,
    step: 1,
    unit: 'px',
    control: 'slider',
  },
  {
    name: 'arrow',
    label: 'Arrow',
    type: 'choice',
    options: BUTTON_ARROWS,
    optionLabels: {
      arrow: 'Arrow',
      thin: 'Thin arrow',
      chevron: 'Chevron',
      none: 'None',
    },
    control: 'tiles',
    help: 'For buttons that end in an arrow. It turns in right-to-left text.',
  },
  ...LOOK_FIELDS,
] as const;

function within(value: unknown, min: number, max: number) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
  return Math.min(max, Math.max(min, value));
}

const rem = (px: number) => `${Math.round((px / 16) * 10000) / 10000}rem`;

/** The style with only what a page can use: every field checked. */
export function cleanButtonStyle(style: unknown): ButtonStyle | null {
  if (!style || typeof style !== 'object' || Array.isArray(style)) return null;
  const raw = style as Record<string, unknown>;
  const clean: ButtonStyle = {};
  for (const key of ['fill', 'ink'] as const)
    if (typeof raw[key] === 'string' && isSafeColor(raw[key] as string))
      clean[key] = (raw[key] as string).trim();
  const height = within(raw.height, MIN_BUTTON_HEIGHT, MAX_BUTTON_HEIGHT);
  if (height !== undefined) clean.height = height;
  const radius = within(raw.radius, 0, MAX_BUTTON_RADIUS);
  if (radius !== undefined) clean.radius = radius;
  if (BUTTON_STYLE_FONTS.includes(raw.family as ButtonStyleFont))
    clean.family = raw.family as ButtonStyleFont;
  if (BUTTON_STYLE_WEIGHTS.includes(raw.weight as ButtonStyleWeight))
    clean.weight = raw.weight as ButtonStyleWeight;
  const size = within(raw.size, MIN_BUTTON_TEXT, MAX_BUTTON_TEXT);
  if (size !== undefined) clean.size = size;
  // Today's arrow is what a button has unset, so it's left out.
  if (
    BUTTON_ARROWS.includes(raw.arrow as ButtonArrowIcon) &&
    raw.arrow !== 'arrow'
  )
    clean.arrow = raw.arrow as ButtonArrowIcon;
  Object.assign(clean, cleanFillEffects(raw, { hasFill: !!clean.fill }));
  return Object.keys(clean).length ? clean : null;
}

/**
 * What Block writes for a button style: the CSS variables and the
 * `data-button-style` words tokens.css reads. Nothing for an empty style.
 */
export function buttonStyleProps(style: unknown): {
  style: CSSProperties;
  'data-button-style'?: string;
} {
  const clean = cleanButtonStyle(style);
  if (!clean) return { style: {} };
  const vars: Record<string, string> = {};
  const words: string[] = [];
  if (clean.fill) {
    vars['--button-fill'] = atStrength(clean.fill, clean.fillOpacity);
    words.push('fill');
  }
  if (clean.ink) {
    vars['--button-ink'] = clean.ink;
    words.push('ink');
  }
  if (clean.height !== undefined) {
    vars['--button-height'] = rem(clean.height);
    words.push('height');
  }
  if (clean.radius !== undefined) {
    vars['--button-radius'] = rem(clean.radius);
    words.push('radius');
  }
  if (clean.family) {
    vars['--button-font'] =
      clean.family === 'heading'
        ? 'var(--site-heading-font, var(--site-font))'
        : clean.family === 'text'
          ? 'var(--site-font)'
          : (siteFont(clean.family)?.stack ?? 'inherit');
    words.push('font');
  }
  if (clean.weight) {
    vars['--button-weight'] = clean.weight;
    words.push('weight');
  }
  if (clean.size !== undefined) {
    vars['--button-text'] = rem(clean.size);
    words.push('size');
  }
  if (clean.arrow) words.push(`arrow-${clean.arrow}`);
  const effects = fillEffectVars(clean, '--button');
  Object.assign(vars, effects.vars);
  words.push(...effects.words);
  return {
    style: vars as CSSProperties,
    'data-button-style': words.join(' '),
  };
}

/**
 * Whether a filled button's words can be read on its fill: null when they
 * can (or either colour isn't set or can't be checked), else what to
 * change. Button words are small, so they need 4.5:1.
 */
export function buttonStyleIssue(
  style: unknown,
  given: { fill?: string; ink?: string; behind?: string } = {}
): { message: string; ratio: number } | null {
  const clean = cleanButtonStyle(style);
  if (!clean || (!clean.fill && !clean.ink)) return null;
  // A see-through fill is read over what's behind it (ui#365).
  const fill = clean.fill
    ? fillAsSeen(clean.fill, clean.fillOpacity, given.behind)
    : given.fill;
  const ink = clean.ink ?? given.ink;
  if (!fill || !ink) return null;
  const ratio = contrastRatio(ink, fill);
  if (ratio === null || ratio >= 4.5) return null;
  return {
    ratio,
    message: `The button’s words reach only ${Math.floor(ratio * 10) / 10}:1 on its fill. Pick colours further apart, to reach 4.5:1.`,
  };
}
