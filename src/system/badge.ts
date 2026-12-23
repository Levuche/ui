import { isEventTime } from './calendar';
import { colorHex, surfacePaint } from './contrast';
import { filled } from './filled';
import { placementProps, type PlaceAnchor, PLACE_ANCHORS } from './placement';
import { isSafeColor } from './safe-color';

/*
 * A badge on any section (C3 of the reference page rebuild test, 5 Dec 2026): a
 * short label such as "New", "Most popular" or "Sold out", in a colour,
 * above the section's content, pinned inside one of its corners or edges,
 * or across its edge like a sticker, with an optional slight tilt and an
 * optional date after which it hides itself.
 *
 *   <LinkCard tag={{ text: '★ Most popular', place: 'edge', tilt: -4 }} />
 *
 * Part of the look every block shares (look.ts, as `tag`, since a few
 * blocks have a `badge` of their own), drawn by <Block> itself,
 * so every section takes it with no code of its own. Pinning uses the
 * shared placement (placement.ts). Left out, a block draws exactly as
 * before.
 *
 * Its colour never reaches CSS as typed: a solid badge in the creator's
 * colour is moved just far enough that its words reach 4.5:1
 * (surfacePaint); with no colour it takes the page's button colours, which
 * the theme's checks already cover. The words are real text, read by
 * screen readers before the section's own content.
 */

/**
 * Where the badge sits:
 *
 * - above: on its own line above the section's content, following its
 *   alignment (the default)
 * - inside: pinned inside a corner or edge, over the content
 * - edge: across a corner or edge, partly outside the section
 */
export const BADGE_PLACES = ['above', 'inside', 'edge'] as const;
export type BadgePlace = (typeof BADGE_PLACES)[number];

/** How it's drawn: filled, a light tint, or a line. */
export const BADGE_STYLES = ['solid', 'soft', 'outline'] as const;
export type BadgeStyle = (typeof BADGE_STYLES)[number];

/** The most a badge leans, either way, in degrees. */
export const MAX_BADGE_TILT = 10;

/**
 * The limits of a badge's own details (ui#310), each in px: its line, its
 * words' size and letter spacing, and how far it's moved from its place.
 */
export const BADGE_LIMITS = {
  lineWidth: { min: 0, max: 4 },
  size: { min: 10, max: 16 },
  spacing: { min: -1, max: 4 },
  offset: { min: -24, max: 24 },
} as const;

/**
 * A badge as the creator sets it. Only `text` is needed:
 *
 * - color: its colour; the page's button colour if left out
 * - darkColor: its colour in dark mode, on a page that follows the
 *   visitor's device or in the editor's dark preview (ui#324); kept only
 *   with a colour, and checked the same way
 * - style: solid if left out
 * - place: above if left out
 * - corner: where an inside or edge badge is pinned; the top end corner if
 *   left out (see PLACE_ANCHORS)
 * - tilt: degrees, -10 to 10; leans the other way in right-to-left text
 * - until: an ISO date or date and time after which it hides itself. A
 *   date alone keeps it up all that day; a time with no offset is in UTC.
 *
 * Its own details (ui#310), each left out to keep today's look:
 *
 * - line, lineWidth: a line around it, in its own colour (the badge's
 *   colour if left out), 0 to 4 px
 * - size: its words' size, 10 to 16 px (12 if left out)
 * - spacing: its words' letter spacing, -1 to 4 px
 * - caps: its words in capitals
 * - x, y: how far it's moved from its place, -24 to 24 px; x is towards
 *   the end side (mirrored in right-to-left text), y is down
 */
export type BlockBadge = {
  text: string;
  color?: string;
  darkColor?: string;
  style?: BadgeStyle;
  place?: BadgePlace;
  corner?: PlaceAnchor;
  tilt?: number;
  until?: string;
  line?: string;
  lineWidth?: number;
  size?: number;
  spacing?: number;
  caps?: boolean;
  x?: number;
  y?: number;
};

/** A badge after cleanBadge: only known values, colour checked. */
export type CleanBadge = {
  text: string;
  color?: string;
  darkColor?: string;
  style: BadgeStyle;
  place: BadgePlace;
  corner: PlaceAnchor;
  tilt: number;
  /** When it hides itself, in ms since 1970, if it does. */
  endsAt?: number;
  line?: string;
  lineWidth?: number;
  size?: number;
  spacing?: number;
  caps?: true;
  x?: number;
  y?: number;
};

/** A number brought into [min, max], to `step`, or undefined. */
function within(
  value: unknown,
  { min, max }: { min: number; max: number },
  step = 1
): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
  const stepped = Math.round(value / step) * step;
  return Math.min(max, Math.max(min, Number(stepped.toFixed(2))));
}

const oneOf = <T extends string>(list: readonly T[], value: unknown) =>
  list.includes(value as T) ? (value as T) : undefined;

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;
const HAS_ZONE = /(?:Z|[+-]\d{2}:?\d{2})$/i;

/**
 * When a badge set to show until `until` hides, in ms, or null when it
 * never does (nothing set, or not a date that exists). A date alone hides
 * it when that day ends in UTC; a time with no offset is read as UTC.
 */
export function badgeEndsAt(until: unknown): number | null {
  if (!isEventTime(until)) return null;
  const value = until.trim();
  const day = DATE_ONLY.exec(value);
  if (day) {
    return Date.UTC(Number(day[1]), Number(day[2]) - 1, Number(day[3]) + 1);
  }
  const at = Date.parse(HAS_ZONE.test(value) ? value : `${value}Z`);
  return Number.isFinite(at) ? at : null;
}

/**
 * The badge with anything unknown dropped: no words is no badge at all, a
 * colour that isn't a plain value is left out (so the page's button colour
 * is used), and the tilt is a whole number from -10 to 10.
 */
export function cleanBadge(badge: unknown): CleanBadge | undefined {
  if (typeof badge !== 'object' || badge === null) return undefined;
  const raw = badge as Record<string, unknown>;
  if (typeof raw.text !== 'string' || !filled(raw.text)) return undefined;
  const color =
    typeof raw.color === 'string' && isSafeColor(raw.color)
      ? raw.color.trim()
      : undefined;
  // Its dark colour only means something next to a colour of its own: with
  // none, the page's button colour already follows the page into dark.
  const darkColor =
    color && typeof raw.darkColor === 'string' && isSafeColor(raw.darkColor)
      ? raw.darkColor.trim()
      : undefined;
  const tilt =
    typeof raw.tilt === 'number' && Number.isFinite(raw.tilt)
      ? Math.min(
          MAX_BADGE_TILT,
          Math.max(-MAX_BADGE_TILT, Math.round(raw.tilt))
        )
      : 0;
  const endsAt = badgeEndsAt(raw.until);
  const line =
    typeof raw.line === 'string' && isSafeColor(raw.line)
      ? raw.line.trim()
      : undefined;
  const lineWidth = within(raw.lineWidth, BADGE_LIMITS.lineWidth, 0.5);
  const size = within(raw.size, BADGE_LIMITS.size);
  const spacing = within(raw.spacing, BADGE_LIMITS.spacing, 0.1);
  const x = within(raw.x, BADGE_LIMITS.offset);
  const y = within(raw.y, BADGE_LIMITS.offset);
  const details = {
    ...(line ? { line } : {}),
    ...(lineWidth !== undefined ? { lineWidth } : {}),
    ...(size !== undefined ? { size } : {}),
    ...(spacing !== undefined ? { spacing } : {}),
    ...(raw.caps === true ? { caps: true as const } : {}),
    ...(x ? { x } : {}),
    ...(y ? { y } : {}),
  };
  return {
    text: raw.text.trim(),
    ...(color ? { color } : {}),
    ...(darkColor ? { darkColor } : {}),
    style: oneOf(BADGE_STYLES, raw.style) ?? 'solid',
    place: oneOf(BADGE_PLACES, raw.place) ?? 'above',
    corner: oneOf(PLACE_ANCHORS, raw.corner) ?? 'top-end',
    tilt,
    ...(endsAt !== null ? { endsAt } : {}),
    ...details,
  };
}

/** True once a badge's date has passed, at `now` (ms). */
export function badgeEnded(badge: CleanBadge, now: number): boolean {
  return badge.endsAt !== undefined && now >= badge.endsAt;
}

/** What a badge puts on its own element. */
export type BadgeProps = {
  style: Record<`--${string}`, string>;
  'data-badge': BadgeStyle;
  'data-badge-own'?: 'true';
  /** Set when it has its own colour in dark mode (ui#324). */
  'data-badge-dark'?: '';
  'data-place'?: PlaceAnchor;
  'data-place-overlap'?: 'inside' | 'edge';
  /** Set for each of its own details (ui#310) that is set. */
  'data-badge-line'?: '';
  'data-badge-size'?: '';
  'data-badge-spacing'?: '';
  'data-badge-caps'?: '';
  'data-badge-offset'?: '';
};

/**
 * Writes one version of a badge's own colour: --badge-color and, on a
 * filled badge, --badge-ink worked out to reach 4.5:1 on it; or the same
 * under --badge-dark-. True if anything was written.
 */
function paintBadge(
  style: BadgeProps['style'],
  look: BadgeStyle,
  color: string,
  prefix: '' | 'dark-'
): boolean {
  if (look === 'solid') {
    const paint = surfacePaint(color, { ink: 'auto' });
    if (!paint) return false;
    style[`--badge-${prefix}color`] = paint.from;
    style[`--badge-${prefix}ink`] = paint.ink;
    return true;
  }
  // A tint or a line keeps the section's own words, so the colour shows
  // as chosen.
  const hex = colorHex(color);
  if (!hex) return false;
  style[`--badge-${prefix}color`] = hex;
  return true;
}

const rem = (px: number) => `${Math.round((px / 16) * 10000) / 10000}rem`;

/**
 * The data attributes and CSS variables for a badge's element. Every colour
 * that reaches the page was worked out here from a checked one:
 *
 * - --badge-color: the fill (solid), the tint (soft) or the line (outline)
 * - --badge-ink: the words on a solid badge
 * - --badge-dark-color, --badge-dark-ink: the same in dark mode, which the
 *   page's CSS swaps in on a dark device or in the dark preview
 * - --badge-tilt: its lean
 * - --badge-line, --badge-line-width: its own line (ui#310)
 * - --badge-size, --badge-spacing: its words' size and letter spacing, in rem
 * - --badge-x, --badge-y: how far it's moved, in rem
 *
 * A badge without its own details writes none of these, so it draws as before.
 */
export function badgeProps(badge: CleanBadge): BadgeProps {
  const style: BadgeProps['style'] = {};
  let own = false;
  let dark = false;
  if (badge.color) {
    own = paintBadge(style, badge.style, badge.color, '');
    if (own && badge.darkColor) {
      dark = paintBadge(style, badge.style, badge.darkColor, 'dark-');
    }
  }
  if (badge.tilt) style['--badge-tilt'] = `${badge.tilt}deg`;
  const details: Partial<BadgeProps> = {};
  const lineHex = badge.line ? colorHex(badge.line) : undefined;
  if (lineHex || badge.lineWidth) {
    if (lineHex) style['--badge-line'] = lineHex;
    style['--badge-line-width'] = `${badge.lineWidth ?? 1}px`;
    details['data-badge-line'] = '';
  }
  if (badge.size !== undefined) {
    style['--badge-size'] = rem(badge.size);
    details['data-badge-size'] = '';
  }
  if (badge.spacing !== undefined) {
    style['--badge-spacing'] = rem(badge.spacing);
    details['data-badge-spacing'] = '';
  }
  if (badge.caps) details['data-badge-caps'] = '';
  if (badge.x || badge.y) {
    style['--badge-x'] = rem(badge.x ?? 0);
    style['--badge-y'] = rem(badge.y ?? 0);
    details['data-badge-offset'] = '';
  }
  return {
    style,
    'data-badge': badge.style,
    ...(own ? { 'data-badge-own': 'true' as const } : {}),
    ...(dark ? { 'data-badge-dark': '' as const } : {}),
    ...details,
    ...(badge.place === 'above'
      ? {}
      : placementProps({ anchor: badge.corner, overlap: badge.place })),
  };
}
