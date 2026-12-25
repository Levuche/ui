import type { CSSProperties } from 'react';
import {
  contrastRatio,
  readableOn,
  surfacePaint,
  SURFACE_INK_COLORS,
} from './contrast';
import {
  atStrength,
  cleanFillEffects,
  fillAsSeen,
  fillEffectFields,
  fillEffectVars,
  SEE_THROUGH_INK_FROM,
  type FillEffects,
} from './fill-effects';
import { isSafeColor } from './safe-color';

/*
 * A link row's style (ui#313): one group a link list and a link card take
 * as `rowStyle`, so a creator sets the rows' fill, line, corners and
 * height, the icon tile's size, the icon's colour and size, and the round
 * arrow's size, fill and line without custom CSS:
 *
 *   <LinkList rowStyle={{ fill: '#FFFCF7', line: '#DC6530', lineWidth: 1,
 *     radius: 18, height: 67, tileSize: 50, icon: '#DC6530', iconSize: 19,
 *     arrowSize: 40, arrowLineWidth: 1.5 }} />
 *
 * Each field set becomes a CSS variable on the section and a word in its
 * `data-row-style`; tokens.css applies only the words it finds, to the
 * section's rows (`[data-variant='row']`), their icon tile
 * (`[data-row-tile]`) and their round arrow (the row's last, round part).
 * The tile's colour stays `iconColor`, on the list or on one link. With
 * nothing set, no attribute and no variable are written, so a section saved
 * before draws as it did.
 */

/** The limits of each size, in px. A row is never under a tap target. */
export const ROW_STYLE_LIMITS = {
  lineWidth: { min: 0, max: 4 },
  radius: { min: 0, max: 32 },
  height: { min: 44, max: 96 },
  padding: { min: 4, max: 24 },
  tileSize: { min: 24, max: 64 },
  iconSize: { min: 12, max: 32 },
  arrowSize: { min: 24, max: 56 },
  arrowLineWidth: { min: 0, max: 3 },
} as const;

export type RowStyle = FillEffects & {
  /** The row's fill, exactly. */
  fill?: string;
  /** A line around the row, in this colour. */
  line?: string;
  /** In px; 1 if a line colour is set and this isn't. */
  lineWidth?: number;
  /** The row's corners, in px. */
  radius?: number;
  /** The row's least height, in px (44 to 96, 48 or more on touch). */
  height?: number;
  /** The space inside the row, around its icon, words and arrow, in px. */
  padding?: number;
  /** The icon tile's width and height, in px. */
  tileSize?: number;
  /** The icon's colour: drawn icons and emoji outlines, not pictures. */
  icon?: string;
  /** The icon's size, in px. */
  iconSize?: number;
  /** The round arrow's width and height, in px. */
  arrowSize?: number;
  /** The round arrow's fill. */
  arrowFill?: string;
  /** A line around the round arrow, in this colour. */
  arrowLine?: string;
  /** In px; 1 if an arrow line colour is set and this isn't. */
  arrowLineWidth?: number;
};

const COLOURS = ['fill', 'line', 'icon', 'arrowFill', 'arrowLine'] as const;
const SIZES = [
  'lineWidth',
  'radius',
  'height',
  'padding',
  'tileSize',
  'iconSize',
  'arrowSize',
  'arrowLineWidth',
] as const;

const [FILL_OPACITY_FIELD, FROST_FIELD, ...LOOK_FIELDS] =
  fillEffectFields('row');

/** The fields of a row style, in the order an editor shows them. */
export const ROW_STYLE_FIELDS = [
  {
    name: 'fill',
    label: 'Row fill',
    type: 'colour',
    help: 'The rows’ colour, exactly as picked. Check the words still read on it.',
  },
  // A see-through or frosted fill, a shadow and an edge shape (ui#365,
  // ui#366, fill-effects.ts).
  FILL_OPACITY_FIELD,
  FROST_FIELD,
  {
    name: 'line',
    label: 'Row line colour',
    type: 'colour',
  },
  {
    name: 'lineWidth',
    label: 'Row line width',
    type: 'number',
    min: ROW_STYLE_LIMITS.lineWidth.min,
    max: ROW_STYLE_LIMITS.lineWidth.max,
    step: 0.5,
    unit: 'px',
  },
  {
    name: 'radius',
    label: 'Row corners',
    type: 'number',
    min: ROW_STYLE_LIMITS.radius.min,
    max: ROW_STYLE_LIMITS.radius.max,
    step: 1,
    unit: 'px',
    control: 'slider',
  },
  {
    name: 'height',
    label: 'Row height',
    type: 'number',
    min: ROW_STYLE_LIMITS.height.min,
    max: ROW_STYLE_LIMITS.height.max,
    step: 1,
    unit: 'px',
    help: 'The least height; longer words still make a row taller. At least 48 px on touch screens.',
  },
  {
    name: 'padding',
    label: 'Space inside the row',
    type: 'number',
    min: ROW_STYLE_LIMITS.padding.min,
    max: ROW_STYLE_LIMITS.padding.max,
    step: 1,
    unit: 'px',
    help: 'Around the icon, words and arrow. Blank keeps the usual 12.',
  },
  {
    name: 'tileSize',
    label: 'Icon tile size',
    type: 'number',
    min: ROW_STYLE_LIMITS.tileSize.min,
    max: ROW_STYLE_LIMITS.tileSize.max,
    step: 2,
    unit: 'px',
    help: 'The tile’s colour is the Icon tile colour.',
  },
  {
    name: 'icon',
    label: 'Icon colour',
    type: 'colour',
    help: 'For drawn icons, not pictures or emoji. It needs 3:1 on its tile.',
  },
  {
    name: 'iconSize',
    label: 'Icon size',
    type: 'number',
    min: ROW_STYLE_LIMITS.iconSize.min,
    max: ROW_STYLE_LIMITS.iconSize.max,
    step: 1,
    unit: 'px',
  },
  {
    name: 'arrowSize',
    label: 'Arrow circle size',
    type: 'number',
    min: ROW_STYLE_LIMITS.arrowSize.min,
    max: ROW_STYLE_LIMITS.arrowSize.max,
    step: 2,
    unit: 'px',
  },
  {
    name: 'arrowFill',
    label: 'Arrow circle fill',
    type: 'colour',
  },
  {
    name: 'arrowLine',
    label: 'Arrow circle line colour',
    type: 'colour',
  },
  {
    name: 'arrowLineWidth',
    label: 'Arrow circle line width',
    type: 'number',
    min: ROW_STYLE_LIMITS.arrowLineWidth.min,
    max: ROW_STYLE_LIMITS.arrowLineWidth.max,
    step: 0.5,
    unit: 'px',
  },
  ...LOOK_FIELDS,
] as const;

function within(value: unknown, { min, max }: { min: number; max: number }) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
  return Math.min(max, Math.max(min, Math.round(value * 2) / 2));
}

const rem = (px: number) => `${Math.round((px / 16) * 10000) / 10000}rem`;

/** The style with only what a page can use: every field checked. */
export function cleanRowStyle(style: unknown): RowStyle | null {
  if (!style || typeof style !== 'object' || Array.isArray(style)) return null;
  const raw = style as Record<string, unknown>;
  const clean: RowStyle = {};
  for (const key of COLOURS) {
    const value = raw[key];
    if (typeof value === 'string' && isSafeColor(value))
      clean[key] = value.trim();
  }
  for (const key of SIZES) {
    const value = within(raw[key], ROW_STYLE_LIMITS[key]);
    if (value !== undefined) clean[key] = value;
  }
  Object.assign(clean, cleanFillEffects(raw, { hasFill: !!clean.fill }));
  return Object.keys(clean).length ? clean : null;
}

/** Icons are marks, not words: they need 3:1 on their tile (WCAG 1.4.11). */
const ICON_CONTRAST = 3;

/**
 * What a section writes for a row style: the CSS variables and the
 * `data-row-style` words tokens.css reads. Nothing for an empty style.
 *
 * With `tile`, the list's icon tile colour (`iconColor`), an icon colour
 * under 3:1 on the tile as it's drawn is moved just far enough to reach it,
 * keeping its hue, as a badge's colour is.
 */
export function rowStyleProps(
  style: unknown,
  { tile }: { tile?: string } = {}
): {
  style: CSSProperties;
  'data-row-style'?: string;
} {
  const clean = cleanRowStyle(style);
  if (!clean) return { style: {} };
  const vars: Record<string, string> = {};
  const words: string[] = [];
  if (clean.fill) {
    vars['--row-fill'] = atStrength(clean.fill, clean.fillOpacity);
    if ((clean.fillOpacity ?? 100) >= SEE_THROUGH_INK_FROM) {
      // The fill is used exactly, so the words take whichever of the light
      // and dark ink reads better on it, as on a card with its own colour,
      // whatever the page's scheme.
      const light = contrastRatio(SURFACE_INK_COLORS.light, clean.fill) ?? 0;
      const dark = contrastRatio(SURFACE_INK_COLORS.dark, clean.fill) ?? 0;
      vars['--row-ink'] =
        light >= dark ? SURFACE_INK_COLORS.light : SURFACE_INK_COLORS.dark;
      words.push('fill');
    } else {
      // Mostly see-through (ui#365): the words keep the page's own
      // colours, made to read on what shows through.
      words.push('see-through');
    }
  }
  if (clean.line || clean.lineWidth) {
    if (clean.line) vars['--row-line'] = clean.line;
    vars['--row-line-width'] = `${clean.lineWidth ?? 1}px`;
    words.push('line');
  }
  if (clean.radius !== undefined) {
    vars['--row-radius'] = rem(clean.radius);
    words.push('radius');
  }
  if (clean.height !== undefined) {
    vars['--row-height'] = rem(clean.height);
    words.push('height');
  }
  if (clean.padding !== undefined) {
    vars['--row-padding'] = rem(clean.padding);
    words.push('padding');
  }
  if (clean.tileSize !== undefined) {
    vars['--row-tile'] = rem(clean.tileSize);
    words.push('tile');
  }
  if (clean.icon) {
    const drawn =
      typeof tile === 'string' && isSafeColor(tile)
        ? surfacePaint(tile, { needed: ICON_CONTRAST })?.from
        : undefined;
    vars['--row-icon'] =
      (drawn && readableOn(clean.icon, drawn, ICON_CONTRAST)) || clean.icon;
    words.push('icon');
  }
  if (clean.iconSize !== undefined) {
    vars['--row-icon-size'] = rem(clean.iconSize);
    words.push('icon-size');
  }
  if (clean.arrowSize !== undefined) {
    vars['--row-arrow'] = rem(clean.arrowSize);
    words.push('arrow');
  }
  if (clean.arrowFill) {
    vars['--row-arrow-fill'] = clean.arrowFill;
    words.push('arrow-fill');
  }
  if (clean.arrowLine || clean.arrowLineWidth) {
    if (clean.arrowLine) vars['--row-arrow-line'] = clean.arrowLine;
    vars['--row-arrow-line-width'] = `${clean.arrowLineWidth ?? 1}px`;
    words.push('arrow-line');
  }
  const effects = fillEffectVars(clean, '--row');
  Object.assign(vars, effects.vars);
  words.push(...effects.words);
  return {
    style: vars as CSSProperties,
    'data-row-style': words.join(' '),
  };
}

/**
 * Why a row style can't be read, for the editor to show beside it: the
 * icon under 3:1 on its tile (the tile's colour is `iconColor`, given
 * here), or neither light nor dark words reaching 4.5:1 on the row's fill.
 * Null when both read, or can't be checked.
 */
export function rowStyleIssue(
  style: unknown,
  { tile, behind }: { tile?: string; behind?: string } = {}
): string | null {
  const clean = cleanRowStyle(style);
  if (!clean) return null;
  if (clean.icon && tile) {
    const ratio = contrastRatio(clean.icon, tile);
    if (ratio !== null && ratio < ICON_CONTRAST)
      return `The icon is ${ratio.toFixed(1)}:1 on its tile; it needs 3:1, so it’s drawn a shade deeper or lighter.`;
  }
  if (clean.fill) {
    // A see-through fill is read over what's behind it (`behind`, the
    // page's or the section's colour), as a visitor sees it (ui#365).
    const seen = fillAsSeen(clean.fill, clean.fillOpacity, behind);
    const ratio = Math.max(
      contrastRatio(SURFACE_INK_COLORS.light, seen) ?? 21,
      contrastRatio(SURFACE_INK_COLORS.dark, seen) ?? 21
    );
    if (ratio < 4.5)
      return clean.fillOpacity !== undefined && behind
        ? `The words are ${ratio.toFixed(1)}:1 on the see-through fill over the background; they need 4.5:1. Raise the fill’s strength or pick a lighter or darker fill.`
        : `The words are ${ratio.toFixed(1)}:1 on the row’s fill; they need 4.5:1. Pick a lighter or darker fill.`;
  }
  return null;
}
