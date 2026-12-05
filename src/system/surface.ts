import { colorHex, surfacePaint } from './contrast';
import { isSafeColor } from './theme';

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
  angle?: number;
  ink?: SurfaceInk;
  shadow?: SurfaceShadow;
};

export const DEFAULT_SURFACE_ANGLE = 135;

/** A surface after cleanSurface: only known values, colours checked. */
export type CleanSurface = {
  fill: SurfaceFill;
  color?: string;
  color2?: string;
  angle: number;
  ink: SurfaceInk;
  shadow?: SurfaceShadow;
};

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
  const angle =
    typeof raw.angle === 'number' && Number.isFinite(raw.angle)
      ? Math.min(360, Math.max(0, Math.round(raw.angle)))
      : DEFAULT_SURFACE_ANGLE;
  const shadow = oneOf(SURFACE_SHADOWS, raw.shadow);
  return {
    fill,
    ...(color ? { color } : {}),
    ...(color2 ? { color2 } : {}),
    angle,
    ink: oneOf(SURFACE_INKS, raw.ink) ?? 'auto',
    ...(shadow ? { shadow } : {}),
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
  if (clean.color) {
    const strong = isStrongFill(clean.fill);
    const paint = surfacePaint(clean.color, {
      ...(clean.fill === 'gradient' ? { gradient: true } : {}),
      ...(clean.color2 ? { color2: clean.color2 } : {}),
      // A tint, a line or glass keep the page's text: the ink is only for
      // a button drawn in the card's colour, whichever reads best on it.
      ink: strong ? clean.ink : 'auto',
    });
    if (paint) {
      own = true;
      // A tint or a line shows the colour as the creator chose it; only a
      // fill under words (or a button) is moved so the words can be read.
      style['--surface-color'] = strong
        ? paint.from
        : (colorHex(clean.color) ?? paint.from);
      if (clean.fill === 'gradient') style['--surface-color-2'] = paint.to;
      style['--surface-ink'] = paint.ink;
      if (!strong) style['--surface-button'] = paint.from;
    }
  }
  const shadow = clean.shadow;
  return {
    style,
    'data-surface': clean.fill,
    ...(own ? { 'data-surface-own': 'true' as const } : {}),
    ...(shadow && shadow !== 'none' ? { 'data-surface-shadow': shadow } : {}),
  };
}
