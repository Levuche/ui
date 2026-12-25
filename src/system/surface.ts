import {
  colorHex,
  contrastRatio,
  mixHex,
  surfacePaint,
  tonePaint,
} from './contrast';
import type { BlockLook } from './look';
import { isSafeColor } from './safe-color';
import type { SiteTheme } from './theme';

/*
 * A card's own surface: how it's filled, in which colour, with a shadow in
 * that colour. Part of the look every block shares (see look.ts), so any
 * section drawn as a card takes it without code of its own:
 *
 *   <LinkCard surface={{ fill: 'gradient', color: '#dc6530', shadow: 'lg' }} />
 *
 * One offer can stand out among plain links, each product can wear its
 * brand's colour, a sale card can go red. The colour takes the place of the
 * page's accent inside the card, so its buttons, badges and anything else
 * drawn in the accent follow it.
 *
 * Words stay readable without the creator doing anything: on a solid or
 * gradient fill they're light or dark, whichever reads best (or the one the
 * creator picks), and a colour that's too close to them is moved just far
 * enough that they reach 4.5:1 on every part of the fill (surfacePaint). A
 * soft tint, an outline and glass keep the page's own text colours.
 *
 * Plain data and plain functions only: the surface is written as data
 * attributes and CSS variables, and tokens.css draws it. Left out, a block
 * looks exactly as it did before.
 */

/**
 * How the card is filled:
 *
 * - solid: the colour, with light or dark words on it
 * - gradient: the colour into a second one (or a deeper shade of it)
 * - soft: a light tint of the colour, with the page's own text
 * - outline: no fill, a line in the colour
 * - glass: a see-through tint of the colour, blurring what's behind it
 */
export const SURFACE_FILLS = [
  'solid',
  'gradient',
  'soft',
  'outline',
  'glass',
] as const;
export type SurfaceFill = (typeof SURFACE_FILLS)[number];

/** The words on a solid or gradient fill: light, dark, or whichever reads best. */
export const SURFACE_INKS = ['auto', 'light', 'dark'] as const;
export type SurfaceInk = (typeof SURFACE_INKS)[number];

/** A shadow in the card's colour, from none to large. */
export const SURFACE_SHADOWS = ['none', 'sm', 'md', 'lg'] as const;
export type SurfaceShadow = (typeof SURFACE_SHADOWS)[number];

/**
 * A card's own surface. Only `fill` is needed; everything else has a
 * default:
 *
 * - color: the card's colour; the page's accent if left out
 * - color2: where a gradient ends; a deeper shade of `color` if left out
 *   (it needs `color`: on the page's accent the shade is worked out by CSS)
 * - angle: a gradient's direction in degrees, 135 (from the top left) if
 *   left out
 * - ink: the words on a solid or gradient fill, `auto` if left out
 * - shadow: a shadow in the card's colour; left out, the block's own
 *   `shadow` or the page's card style, as before
 */
export type BlockSurface = {
  fill: SurfaceFill;
  color?: string;
  color2?: string;
  /**
   * The card's colour on an Auto page when the visitor's device is dark
   * (ui#324), and in an editor's preview of the dark version. Needs
   * `color`; left out, `color` is used in both.
   */
  darkColor?: string;
  /** Where a gradient ends in dark mode; a deeper shade of `darkColor`. */
  darkColor2?: string;
  angle?: number;
  ink?: SurfaceInk;
  shadow?: SurfaceShadow;
  /**
   * The colours exactly as picked (ui#308): no deeper or lighter shade for
   * the words. surfaceIssue says when the words don't reach 4.5:1.
   */
  exact?: boolean;
  /** A thin line along the top edge, as a highlight: its colour. */
  line?: string;
  /** The line's width in px, 1 to 3; 1 if left out. */
  lineWidth?: number;
  /**
   * The card's own shadow, over the sizes above: its colour (with
   * `shadowOpacity` in percent), blur and x and y offsets in px. Only with
   * a colour.
   */
  shadowColor?: string;
  shadowOpacity?: number;
  shadowBlur?: number;
  shadowX?: number;
  shadowY?: number;
  /** Corner radius in px, over the section's corners; drawn in rem. */
  radius?: number;
  /** Space inside the card in px, over its size; drawn in rem. */
  padding?: number;
};

export const DEFAULT_SURFACE_ANGLE = 135;

/** A surface after cleanSurface: only known values, colours checked. */
export type CleanSurface = {
  fill: SurfaceFill;
  color?: string;
  color2?: string;
  darkColor?: string;
  darkColor2?: string;
  angle: number;
  ink: SurfaceInk;
  shadow?: SurfaceShadow;
  exact?: true;
  line?: string;
  lineWidth?: number;
  shadowColor?: string;
  shadowOpacity?: number;
  shadowBlur?: number;
  shadowX?: number;
  shadowY?: number;
  radius?: number;
  padding?: number;
};

/** The limits of a card's own line, shadow, corners and padding, in px. */
export const SURFACE_LIMITS = {
  lineWidth: { min: 1, max: 3 },
  shadowOpacity: { min: 0, max: 100 },
  shadowBlur: { min: 0, max: 64 },
  shadowX: { min: -32, max: 32 },
  shadowY: { min: -32, max: 64 },
  radius: { min: 0, max: 48 },
  padding: { min: 0, max: 48 },
} as const;

/** A number in range, or undefined for anything else. */
function within(value: unknown, { min, max }: { min: number; max: number }) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
  return Math.min(max, Math.max(min, value));
}

const rem = (px: number) => `${Math.round((px / 16) * 10000) / 10000}rem`;

const oneOf = <T extends string>(list: readonly T[], value: unknown) =>
  list.includes(value as T) ? (value as T) : undefined;

const safeColor = (value: unknown) =>
  typeof value === 'string' && isSafeColor(value) ? value.trim() : undefined;

/**
 * The surface with anything unknown dropped: an unknown fill is no surface
 * at all, a colour that isn't a plain value is left out (so the page's
 * accent is used), and the angle is a whole number from 0 to 360.
 */
export function cleanSurface(surface: unknown): CleanSurface | undefined {
  if (typeof surface !== 'object' || surface === null) return undefined;
  const raw = surface as Record<string, unknown>;
  const fill = oneOf(SURFACE_FILLS, raw.fill);
  if (!fill) return undefined;
  const color = safeColor(raw.color);
  const color2 = color ? safeColor(raw.color2) : undefined;
  const darkColor = color ? safeColor(raw.darkColor) : undefined;
  const darkColor2 = darkColor ? safeColor(raw.darkColor2) : undefined;
  const angle =
    typeof raw.angle === 'number' && Number.isFinite(raw.angle)
      ? Math.min(360, Math.max(0, Math.round(raw.angle)))
      : DEFAULT_SURFACE_ANGLE;
  const shadow = oneOf(SURFACE_SHADOWS, raw.shadow);
  // ui#308's own line, shadow, corners and padding: each only when set.
  const extra: Partial<CleanSurface> = {};
  if (raw.exact === true && color) extra.exact = true;
  const line = safeColor(raw.line);
  if (line) {
    extra.line = line;
    extra.lineWidth = within(raw.lineWidth, SURFACE_LIMITS.lineWidth) ?? 1;
  }
  const shadowColor = safeColor(raw.shadowColor);
  if (shadowColor) {
    extra.shadowColor = shadowColor;
    extra.shadowOpacity =
      within(raw.shadowOpacity, SURFACE_LIMITS.shadowOpacity) ?? 100;
    extra.shadowBlur = within(raw.shadowBlur, SURFACE_LIMITS.shadowBlur) ?? 0;
    extra.shadowX = within(raw.shadowX, SURFACE_LIMITS.shadowX) ?? 0;
    extra.shadowY = within(raw.shadowY, SURFACE_LIMITS.shadowY) ?? 0;
  }
  const radius = within(raw.radius, SURFACE_LIMITS.radius);
  if (radius !== undefined) extra.radius = radius;
  const padding = within(raw.padding, SURFACE_LIMITS.padding);
  if (padding !== undefined) extra.padding = padding;
  return {
    fill,
    ...(color ? { color } : {}),
    ...(color2 ? { color2 } : {}),
    ...(darkColor ? { darkColor } : {}),
    ...(darkColor2 ? { darkColor2 } : {}),
    angle,
    ink: oneOf(SURFACE_INKS, raw.ink) ?? 'auto',
    ...(shadow ? { shadow } : {}),
    ...extra,
  };
}

/** What a surface puts on a block's element. */
export type SurfaceProps = {
  style: Record<`--${string}`, string>;
  'data-surface'?: SurfaceFill;
  /** Set when the card has its own colour, which takes the accent's place. */
  'data-surface-own'?: 'true';
  /** A shadow in the card's colour. */
  'data-surface-shadow'?: Exclude<SurfaceShadow, 'none'>;
  /** The card's own top line (ui#308). */
  'data-surface-line'?: '';
  /** Its colours in dark mode on an Auto page (ui#324), as --surface-dark-*. */
  'data-surface-dark'?: '';
  /** The card's own shadow (ui#308), over data-surface-shadow. */
  'data-surface-own-shadow'?: '';
};

/** True when the fill puts its own words on the colour. */
export const isStrongFill = (fill: SurfaceFill) =>
  fill === 'solid' || fill === 'gradient';

/**
 * The data attributes and CSS variables for a block's surface, or only an
 * empty style when there's none. Every colour that reaches the page was
 * worked out here from a checked one, so nothing a creator typed becomes CSS:
 *
 * - --surface-color, --surface-color-2: the fill (and a gradient's end)
 * - --surface-ink: the words on a solid or gradient fill, and the text on a
 *   button in the card's colour on the others
 * - --surface-angle: a gradient's direction
 *
 * With no colour of its own, tokens.css builds the same variables from the
 * page's accent and the words on it (--site-on-accent), which the theme's
 * own contrast checks already cover.
 */
export function surfaceProps(surface: unknown): SurfaceProps {
  const clean = cleanSurface(surface);
  if (!clean) return { style: {} };
  const style: SurfaceProps['style'] = {};
  if (clean.fill === 'gradient') {
    style['--surface-angle'] = `${clean.angle}deg`;
  }
  let own = false;
  let dark = false;
  const strong = isStrongFill(clean.fill);
  // The variables for one colour: the light version as --surface-*, the
  // dark one as --surface-dark-*, which tokens.css swaps in.
  const paintFor = (
    color: string,
    color2: string | undefined,
    prefix: '' | 'dark-'
  ) => {
    const paint = surfacePaint(color, {
      ...(clean.fill === 'gradient' ? { gradient: true } : {}),
      ...(color2 ? { color2 } : {}),
      ...(clean.exact ? { exact: true } : {}),
      // A tint, a line or glass keep the page's text: the ink is only for
      // a button drawn in the card's colour, whichever reads best on it.
      ink: strong ? clean.ink : 'auto',
    });
    if (!paint) return false;
    // A tint or a line shows the colour as the creator chose it; only a
    // fill under words (or a button) is moved so the words can be read.
    style[`--surface-${prefix}color`] = strong
      ? paint.from
      : (colorHex(color) ?? paint.from);
    if (clean.fill === 'gradient')
      style[`--surface-${prefix}color-2`] = paint.to;
    style[`--surface-${prefix}ink`] = paint.ink;
    if (!strong) style[`--surface-${prefix}button`] = paint.from;
    return true;
  };
  if (clean.color) {
    own = paintFor(clean.color, clean.color2, '');
    if (own && clean.darkColor) {
      dark = paintFor(clean.darkColor, clean.darkColor2, 'dark-');
    }
  }
  const shadow = clean.shadow;
  if (clean.line) {
    style['--surface-line'] = clean.line;
    style['--surface-line-width'] = `${clean.lineWidth ?? 1}px`;
  }
  if (clean.shadowColor) {
    const color =
      clean.shadowOpacity === 100
        ? clean.shadowColor
        : `color-mix(in srgb, ${clean.shadowColor} ${clean.shadowOpacity}%, transparent)`;
    style['--surface-own-shadow'] =
      `${clean.shadowX}px ${clean.shadowY}px ${clean.shadowBlur}px ${color}`;
  }
  // The section's own corner and padding variables, so what's inside the
  // card (a picture's corners, a badge's margin) follows them too.
  if (clean.radius !== undefined) style['--block-radius'] = rem(clean.radius);
  if (clean.padding !== undefined) style['--block-pad'] = rem(clean.padding);
  return {
    style,
    'data-surface': clean.fill,
    ...(own ? { 'data-surface-own': 'true' as const } : {}),
    ...(shadow && shadow !== 'none' ? { 'data-surface-shadow': shadow } : {}),
    ...(clean.line ? { 'data-surface-line': '' as const } : {}),
    ...(dark ? { 'data-surface-dark': '' as const } : {}),
    ...(clean.shadowColor ? { 'data-surface-own-shadow': '' as const } : {}),
  };
}

/**
 * Whether the words on a card in its exact colours (`exact`) can be read:
 * null when they can, or the colours were moved for them as usual, else
 * the worst contrast and what to change. A gradient is checked at both
 * ends. For the editor to show; the page draws the colours as picked.
 */
export function surfaceIssue(
  surface: unknown
): { ratio: number; message: string; inDark?: true } | null {
  const clean = cleanSurface(surface);
  if (!clean?.exact || !clean.color || !isStrongFill(clean.fill)) return null;
  const worstFor = (color: string, color2: string | undefined) => {
    const paint = surfacePaint(color, {
      ...(clean.fill === 'gradient' ? { gradient: true } : {}),
      ...(color2 ? { color2 } : {}),
      exact: true,
      ink: clean.ink,
    });
    if (!paint) return Infinity;
    const ratios = [contrastRatio(paint.ink, paint.from)];
    if (clean.fill === 'gradient')
      ratios.push(contrastRatio(paint.ink, paint.to));
    return Math.min(...ratios.map((ratio) => ratio ?? Infinity));
  };
  const message = (worst: number, where: string) =>
    `The words reach only ${Math.floor(worst * 10) / 10}:1 on this card${where}. Large titles can stay at 3:1, but smaller words need 4.5:1: pick deeper or lighter colours, or let Levuche adjust them.`;
  const light = worstFor(clean.color, clean.color2);
  if (Number.isFinite(light) && light < 4.5) {
    return { ratio: light, message: message(light, '') };
  }
  // Its dark mode colours (ui#324), drawn as exactly.
  if (clean.darkColor) {
    const dark = worstFor(clean.darkColor, clean.darkColor2);
    if (Number.isFinite(dark) && dark < 4.5) {
      return {
        ratio: dark,
        message: message(dark, ' in dark mode'),
        inDark: true,
      };
    }
  }
  return null;
}

/** The colours a block is drawn in: see blockPaint. */
export type BlockPaint = {
  /** The colour behind the words: two for a gradient, its ends. */
  fills: string[];
  /** The words, and the softer words, on it. */
  text: string;
  text2: string;
};

/** Black or white, away from `ink`: where the accent's gradient heads. */
const awayFrom = (ink: string) =>
  (contrastRatio(ink, '#000000') ?? 0) > (contrastRatio(ink, '#ffffff') ?? 0)
    ? '#ffffff'
    : '#000000';

/**
 * The colours a block is drawn in, for one version of the theme (see
 * schemeTheme), as tokens.css draws them: its tone, then its own surface
 * over that. All #rrggbb, laid over the page. For the editor to check a
 * part's own colours against (a title's colour, a button's), not for
 * drawing: color-mix is worked out in sRGB, near enough for a check. A
 * background picture or pattern isn't counted; their own checks are.
 */
export function blockPaint(
  theme: SiteTheme,
  look: Pick<BlockLook, 'tone' | 'colors' | 'surface'> = {}
): BlockPaint {
  const tone = tonePaint(theme, look);
  const plain = {
    fills: [tone.fill],
    text: tone.text,
    text2: tone.text2,
  };
  const surface = cleanSurface(look.surface);
  if (!surface) return plain;
  // Soft, outline and glass keep the page's own words (tokens.css).
  const page = tonePaint(theme, { colors: look.colors });
  const pageWords = { text: page.text, text2: page.text2 };
  const color = surface.color ?? page.accent;
  if (isStrongFill(surface.fill)) {
    const gradient = surface.fill === 'gradient';
    if (surface.color) {
      const paint = surfacePaint(surface.color, {
        gradient,
        ...(surface.color2 ? { color2: surface.color2 } : {}),
        ink: surface.ink,
        ...(surface.exact ? { exact: true } : {}),
      });
      if (!paint) return plain;
      return {
        fills: gradient ? [paint.from, paint.to] : [paint.from],
        text: paint.ink,
        text2: paint.ink,
      };
    }
    // No colour of its own: the page's accent, and the words on it.
    const end = mixHex(page.accent, 0.76, awayFrom(page.onAccent));
    return {
      fills: gradient && end ? [page.accent, end] : [page.accent],
      text: page.onAccent,
      text2: page.onAccent,
    };
  }
  const bg = tonePaint(theme, { tone: 'plain', colors: look.colors }).fill;
  const fill =
    surface.fill === 'soft'
      ? mixHex(color, 0.14, page.fill)
      : surface.fill === 'glass'
        ? mixHex(color, 0.14, mixHex(page.fill, 0.68, bg) ?? page.fill)
        : bg;
  return { fills: [fill ?? page.fill], ...pageWords };
}
