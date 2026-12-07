import { isEventTime } from './calendar';
import { colorHex, surfacePaint } from './contrast';
import { filled } from './filled';
import { placementProps, type PlaceAnchor, PLACE_ANCHORS } from './placement';
import { isSafeColor } from './theme';

/*
 * A badge on any section (C3 of the Gui Paulino clone test, 5 Dec 2026): a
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
 * A badge as the creator sets it. Only `text` is needed:
 *
 * - color: its colour; the page's button colour if left out
 * - style: solid if left out
 * - place: above if left out
 * - corner: where an inside or edge badge is pinned; the top end corner if
 *   left out (see PLACE_ANCHORS)
 * - tilt: degrees, -10 to 10; leans the other way in right-to-left text
 * - until: an ISO date or date and time after which it hides itself. A
 *   date alone keeps it up all that day; a time with no offset is in UTC.
 */
export type BlockBadge = {
  text: string;
  color?: string;
  style?: BadgeStyle;
  place?: BadgePlace;
  corner?: PlaceAnchor;
  tilt?: number;
  until?: string;
};

/** A badge after cleanBadge: only known values, colour checked. */
export type CleanBadge = {
  text: string;
  color?: string;
  style: BadgeStyle;
  place: BadgePlace;
  corner: PlaceAnchor;
  tilt: number;
  /** When it hides itself, in ms since 1970, if it does. */
  endsAt?: number;
};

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
  const tilt =
    typeof raw.tilt === 'number' && Number.isFinite(raw.tilt)
      ? Math.min(
          MAX_BADGE_TILT,
          Math.max(-MAX_BADGE_TILT, Math.round(raw.tilt))
        )
      : 0;
  const endsAt = badgeEndsAt(raw.until);
  return {
    text: raw.text.trim(),
    ...(color ? { color } : {}),
    style: oneOf(BADGE_STYLES, raw.style) ?? 'solid',
    place: oneOf(BADGE_PLACES, raw.place) ?? 'above',
    corner: oneOf(PLACE_ANCHORS, raw.corner) ?? 'top-end',
    tilt,
    ...(endsAt !== null ? { endsAt } : {}),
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
  'data-place'?: PlaceAnchor;
  'data-place-overlap'?: 'inside' | 'edge';
};

/**
 * The data attributes and CSS variables for a badge's element. Every colour
 * that reaches the page was worked out here from a checked one:
 *
 * - --badge-color: the fill (solid), the tint (soft) or the line (outline)
 * - --badge-ink: the words on a solid badge
 * - --badge-tilt: its lean
 */
export function badgeProps(badge: CleanBadge): BadgeProps {
  const style: BadgeProps['style'] = {};
  let own = false;
  if (badge.color) {
    if (badge.style === 'solid') {
      const paint = surfacePaint(badge.color, { ink: 'auto' });
      if (paint) {
        style['--badge-color'] = paint.from;
        style['--badge-ink'] = paint.ink;
        own = true;
      }
    } else {
      // A tint or a line keeps the section's own words, so the colour shows
      // as chosen.
      const hex = colorHex(badge.color);
      if (hex) {
        style['--badge-color'] = hex;
        own = true;
      }
    }
  }
  if (badge.tilt) style['--badge-tilt'] = `${badge.tilt}deg`;
  return {
    style,
    'data-badge': badge.style,
    ...(own ? { 'data-badge-own': 'true' as const } : {}),
    ...(badge.place === 'above'
      ? {}
      : placementProps({ anchor: badge.corner, overlap: badge.place })),
  };
}
