import type { CSSProperties } from 'react';
import { colorHex } from './contrast';
import { filled } from './filled';
import { safeImageSource, type ImageSrc } from './image';
import { isSafeColor } from './safe-color';

/*
 * Something to look at beside a card's words (C4 of the reference page
 * rebuild test, 5 Dec 2026): a thumbnail, an icon, a round photo, or up to three
 * pictures stacked or fanned out, before the words, after them or on top.
 * One shared group (CARD_MEDIA_SETTING in settings.ts) on every card that
 * takes it, drawn by the CardMedia molecule and placed by MediaBeside.
 *
 * It grew out of the action card's own "Beside the title" group, so it keeps
 * that group's names and values (picture, covers, photo, src, covers, name,
 * live): action cards saved before keep their look. With nothing to show, a
 * card draws exactly as it did.
 */

/**
 * What a card shows beside its words:
 *
 * - picture: one picture, as a thumbnail or cover
 * - icon: an emoji or a small logo in a tinted tile
 * - photo: a round photo, as an avatar; the name's initials when there's none
 * - stack: up to three pictures overlapping in a row
 * - covers: up to three pictures fanned out, as a bundle of guides
 */
export const CARD_MEDIA_TYPES = [
  'picture',
  'icon',
  'photo',
  'stack',
  'covers',
] as const;
export type CardMediaType = (typeof CARD_MEDIA_TYPES)[number];

/**
 * Where it sits: before the words (the left on an English page), after them,
 * or on top. Written with start and end so a right-to-left page mirrors it.
 */
export const CARD_MEDIA_PLACES = ['start', 'end', 'top'] as const;
export type CardMediaPlace = (typeof CARD_MEDIA_PLACES)[number];

/** How big it is. Left out, medium. */
export const CARD_MEDIA_SIZES = ['sm', 'md', 'lg'] as const;
export type CardMediaSize = (typeof CARD_MEDIA_SIZES)[number];

/** The most pictures a stack or a fan takes. */
export const MAX_CARD_MEDIA_PICTURES = 3;

/**
 * The limits of the media's own details (ui#311), each in px: its exact
 * width (each picture's, in a stack or fan), the width of a line around it,
 * its corners and how far the pictures of a stack or fan spread.
 */
export const CARD_MEDIA_LIMITS = {
  width: { min: 24, max: 160 },
  lineWidth: { min: 0, max: 6 },
  radius: { min: 0, max: 80 },
  spread: { min: 0, max: 64 },
} as const;

/** One picture in a stack or fan. */
export type CardMediaPicture = {
  src: ImageSrc | null;
  /** Leave empty when the picture only repeats the words beside it. */
  alt?: string;
};

/** What a card shows beside its words, as the creator sets it. */
export type CardMedia = {
  /** Left out, a round photo, as the action card has always drawn it. */
  type?: CardMediaType;
  /** The picture, photo or icon's logo. */
  src?: ImageSrc | null;
  /** Leave empty when the picture only repeats the words beside it. */
  alt?: string;
  /** An emoji or mark, as "📦", for an icon with no logo picture. */
  icon?: string;
  /** The icon's tile in its own colour, as "#ffd9c2" (see iconTileStyle). */
  color?: string;
  /** Up to three pictures, for a stack or fan. */
  covers?: CardMediaPicture[];
  /** Whose photo: their initials show when there's no picture. */
  name?: string;
  /** A dot on the photo that says they're live now. */
  live?: boolean;
  /** What screen readers say for the dot. */
  liveLabel?: string;
  /** Left out, the card's usual side (see MediaBeside). */
  place?: CardMediaPlace;
  /** Left out, medium. */
  size?: CardMediaSize;
  /**
   * Its own details (ui#311), each left out to keep the size's look: an
   * exact width in px (24 to 160; each picture's in a stack or fan), a
   * line around it in its own colour (the card's colour if left out) and
   * width (0 to 6 px), its corners (0 to 80 px) and how far a stack's or
   * fan's pictures spread (0 to 64 px). Drawn in rem.
   */
  width?: number;
  line?: string;
  lineWidth?: number;
  radius?: number;
  spread?: number;
};

/** The media's own details after cleanCardMedia: only those set. */
export type CardMediaLook = {
  width?: number;
  line?: string;
  lineWidth?: number;
  radius?: number;
  spread?: number;
};

/** What a card draws, worked out from the creator's setting. */
export type ShownCardMedia = {
  type: CardMediaType;
  src: ImageSrc | null;
  alt: string;
  icon: string;
  /** The icon tile's own colour, when one is set. */
  color?: string;
  /** At most three, each with its place in the creator's list. */
  covers: (CardMediaPicture & { index: number })[];
  name: string;
  live: boolean;
  liveLabel?: string;
  place?: CardMediaPlace;
  size: CardMediaSize;
  /** Its own details, when any is set. */
  look?: CardMediaLook;
};

const oneOf = <T extends string>(options: readonly T[], value: unknown) =>
  options.includes(value as T) ? (value as T) : undefined;

const text = (value: unknown) => (typeof value === 'string' ? value : '');

/** A whole number of px in [min, max], or undefined. */
const pixels = (value: unknown, { min, max }: { min: number; max: number }) =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(min, Math.round(value)))
    : undefined;

/** The media's own details, checked, or undefined when none is set. */
function mediaLook(set: Record<string, unknown>): CardMediaLook | undefined {
  const line =
    typeof set.line === 'string' && isSafeColor(set.line)
      ? (colorHex(set.line) ?? undefined)
      : undefined;
  const look: CardMediaLook = {};
  const width = pixels(set.width, CARD_MEDIA_LIMITS.width);
  const lineWidth = pixels(set.lineWidth, CARD_MEDIA_LIMITS.lineWidth);
  const radius = pixels(set.radius, CARD_MEDIA_LIMITS.radius);
  const spread = pixels(set.spread, CARD_MEDIA_LIMITS.spread);
  if (width !== undefined) look.width = width;
  if (line) look.line = line;
  if (lineWidth !== undefined) look.lineWidth = lineWidth;
  if (radius !== undefined) look.radius = radius;
  if (spread !== undefined) look.spread = spread;
  return Object.keys(look).length ? look : undefined;
}

const rem = (px: number) => `${Math.round((px / 16) * 10000) / 10000}rem`;

/**
 * The style for one picture or tile of the media, from its own details:
 * its width (and height, when it's square), its line and its corners.
 * Empty with no details, so a card saved before draws the same.
 */
export function mediaPictureStyle(
  look: CardMediaLook | undefined,
  { square = true }: { square?: boolean } = {}
): CSSProperties | undefined {
  if (!look) return undefined;
  const style: CSSProperties = {};
  if (look.width !== undefined) {
    style.width = rem(look.width);
    if (square) style.height = rem(look.width);
  }
  if (look.line || look.lineWidth) {
    style.border = `${look.lineWidth ?? 2}px solid ${look.line ?? 'var(--site-surface)'}`;
    style.boxSizing = 'border-box';
  }
  if (look.radius !== undefined) style.borderRadius = rem(look.radius);
  return Object.keys(style).length ? style : undefined;
}

/**
 * A picture as saved, when it's one a page may load: https or http, a path
 * on the same site, or the editor's own previews (safeImageSource).
 * Anything else, a javascript: address included, is no picture.
 */
const picture = (value: unknown): ImageSrc | null =>
  (typeof value === 'string' ||
    (value !== null && typeof value === 'object')) &&
  safeImageSource(value as ImageSrc)
    ? (value as ImageSrc)
    : null;

/**
 * The media a card draws, or null when there's nothing to show: no setting,
 * a stack or fan with no pictures, an icon with neither an emoji nor a
 * logo, a photo with neither a picture nor a name. Anything a saved page
 * could hold that isn't a media setting shows nothing. A picture with no
 * address keeps a plain tile and a photo with none shows initials, as the
 * action card always has.
 */
export function cleanCardMedia(media: unknown): ShownCardMedia | null {
  if (!media || typeof media !== 'object' || Array.isArray(media)) return null;
  const set = media as Record<string, unknown>;
  // An unknown type shows nothing. One left out is a photo: the action
  // card drew every media setting that wasn't a picture or covers so.
  const type =
    set.type === undefined ? 'photo' : oneOf(CARD_MEDIA_TYPES, set.type);
  if (!type) return null;
  const covers = (Array.isArray(set.covers) ? set.covers : [])
    .map((item: unknown, index) =>
      item && typeof item === 'object'
        ? {
            src: picture((item as Record<string, unknown>).src),
            alt: text((item as Record<string, unknown>).alt),
            index,
          }
        : null
    )
    .filter((item) => item !== null)
    .slice(0, MAX_CARD_MEDIA_PICTURES);
  const shown: ShownCardMedia = {
    type,
    src: picture(set.src),
    alt: text(set.alt),
    icon: text(set.icon).trim(),
    ...(typeof set.color === 'string' && filled(set.color)
      ? { color: set.color }
      : {}),
    covers,
    name: text(set.name),
    live: set.live === true,
    ...(typeof set.liveLabel === 'string' && filled(set.liveLabel)
      ? { liveLabel: set.liveLabel }
      : {}),
    place: oneOf(CARD_MEDIA_PLACES, set.place),
    size: oneOf(CARD_MEDIA_SIZES, set.size) ?? 'md',
  };
  const look = mediaLook(set);
  if (look) shown.look = look;
  if ((type === 'stack' || type === 'covers') && covers.length === 0) {
    return null;
  }
  if (type === 'icon' && !shown.src && !filled(shown.icon)) return null;
  if (type === 'photo' && !shown.src && !filled(shown.name)) return null;
  return shown;
}
