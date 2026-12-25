import type { BlockBadge } from './badge';
import type { CardAction } from './card-actions';
import type { CardMedia } from './card-media';
import type { CardPrice } from './card-price';
import { filled } from './filled';
import type { LinkBehavior } from './href';
import type { ImageSrc } from './image';
import type { ItemSell, SellState } from './sell';
import type { BlockSurface } from './surface';

/*
 * A collection (C8 of the reference page rebuild test, 6 Dec 2026): one section
 * that shows many items, each with a picture, a title, a price and a link,
 * as a list, a grid or a row to scroll through, with an optional closing row
 * at the end ("or get all 13 for $49"). For a catalogue, a course list,
 * episodes, a portfolio, a menu or merch.
 *
 * An item is a small card built from the groups every card already shares,
 * so it reads like any other card on the page: its own card style (C1,
 * surface.ts), up to two buttons (C2, card-actions.ts), a badge (C3,
 * badge.ts), something beside its words (C4, card-media.ts), a price (C5,
 * card-price.ts) and a link that can open a sheet or pop-up (C6,
 * overlay.ts). Items are typed by hand, or tied to one of the creator's
 * products (`sell`): then the item sells it, its price comes from the
 * product, and the app counts the page as selling.
 *
 * The row to scroll through runs no script: it's a scrolling list that
 * snaps to each item, reached with Tab and moved with the arrow keys, which
 * a live page (no script) and the editor draw alike. It never moves by
 * itself.
 */

/** How the items are laid out: one under another, in a grid, or in a row to scroll. */
export const COLLECTION_LAYOUTS = ['list', 'grid', 'carousel'] as const;
export type CollectionLayout = (typeof COLLECTION_LAYOUTS)[number];

/** Items to a row from a tablet up, in a grid or a row to scroll. */
export const COLLECTION_COLUMNS = [2, 3, 4] as const;
export type CollectionColumns = (typeof COLLECTION_COLUMNS)[number];

/** The most items a collection shows. */
export const MAX_COLLECTION_ITEMS = 24;

/** One item, as the creator sets it. Only `title` is needed. */
export type CollectionItem = LinkBehavior & {
  title: string;
  /** A line under the title. */
  detail?: string;
  /** The item's own picture: across the top in a grid or row, small at the start in a list. */
  image?: ImageSrc | null;
  /** Leave empty when the picture only repeats the title. */
  imageAlt?: string;
  /** An icon, a round photo, or pictures stacked or fanned, beside the words (C4). */
  media?: CardMedia;
  /** The price, an old price and the saving (C5). Not shown with `sell`. */
  price?: CardPrice;
  /** Where the item goes. Not needed with `sell`. */
  href?: string;
  /** Up to two buttons under the words (C2). */
  actions?: CardAction[];
  /** A short label such as New or Sold out (C3). */
  tag?: BlockBadge;
  /** The item's own fill, colour and shadow (C1). */
  surface?: BlockSurface;
  /** One of the creator's products: the item sells it. */
  sell?: ItemSell;
  /** From the app: where the sale stands. */
  sellState?: SellState;
  /** From the app: the item's buy page. */
  buyHref?: string;
};

/** The row after the items, as a bundle of them all. Only `title` is needed. */
export type CollectionEnd = LinkBehavior & {
  title: string;
  detail?: string;
  media?: CardMedia;
  price?: CardPrice;
  href?: string;
  /** The words on its button. */
  buttonLabel?: string;
  sell?: ItemSell;
  sellState?: SellState;
  buyHref?: string;
};

/** An item to draw, with its place in the saved list for edit marks. */
export type ShownCollectionItem = CollectionItem & { index: number };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * The items to draw: those with a title, at most MAX_COLLECTION_ITEMS, each
 * keeping its place in the saved list (for edit marks). Anything a saved
 * page could hold that isn't an item is skipped.
 */
export function collectionItems(items: unknown): ShownCollectionItem[] {
  if (!Array.isArray(items)) return [];
  const shown: ShownCollectionItem[] = [];
  items.forEach((item: unknown, index) => {
    if (shown.length >= MAX_COLLECTION_ITEMS || !isRecord(item)) return;
    if (typeof item.title !== 'string' || !filled(item.title)) return;
    shown.push({ ...(item as CollectionItem), index });
  });
  return shown;
}

/** The closing row to draw, or null when there's none (no title). */
export function collectionEnd(end: unknown): CollectionEnd | null {
  if (!isRecord(end)) return null;
  if (typeof end.title !== 'string' || !filled(end.title)) return null;
  return end as CollectionEnd;
}

/** The layout to draw: list for anything unknown. */
export const collectionLayout = (layout: unknown): CollectionLayout =>
  COLLECTION_LAYOUTS.includes(layout as CollectionLayout)
    ? (layout as CollectionLayout)
    : 'list';

/** Items to a row: 2 for anything unknown. */
export const collectionColumns = (columns: unknown): CollectionColumns =>
  COLLECTION_COLUMNS.includes(columns as CollectionColumns)
    ? (columns as CollectionColumns)
    : 2;

/** How heavy an item's title is (ui#327); left out, semibold (600) as today. */
export const ITEM_TITLE_WEIGHTS = ['500', '600', '700', '800', '900'] as const;
export type ItemTitleWeight = (typeof ITEM_TITLE_WEIGHTS)[number];
