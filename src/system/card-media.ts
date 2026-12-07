import { filled } from './filled';
import { safeImageSource, type ImageSrc } from './image';

/*
 * Something to look at beside a card's words (C4 of the Gui Paulino clone
 * test, 5 Dec 2026): a thumbnail, an icon, a round photo, or up to three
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
};

const oneOf = <T extends string>(options: readonly T[], value: unknown) =>
  options.includes(value as T) ? (value as T) : undefined;

const text = (value: unknown) => (typeof value === 'string' ? value : '');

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
  if ((type === 'stack' || type === 'covers') && covers.length === 0) {
    return null;
  }
  if (type === 'icon' && !shown.src && !filled(shown.icon)) return null;
  if (type === 'photo' && !shown.src && !filled(shown.name)) return null;
  return shown;
}
