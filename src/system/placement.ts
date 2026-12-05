/*
 * Pinning something small to a corner or an edge of a box: a badge on a
 * card (badge.ts), and later things such as a status dot on a round profile
 * picture. Plain data only: placementProps writes data attributes, and
 * tokens.css places the element on its nearest positioned ancestor (give
 * the box `relative`, or `data-place-host`).
 *
 *   <span {...placementProps({ anchor: 'top-end', overlap: 'edge' })}>New</span>
 *
 * Anchors use start and end, not left and right, so a page in a
 * right-to-left language mirrors them.
 */

/**
 * Where on the box: a corner, the middle of an edge, written as
 * top / bottom and start / end. `top` is the middle of the top edge, `start`
 * the middle of the start edge.
 */
export const PLACE_ANCHORS = [
  'top-start',
  'top',
  'top-end',
  'start',
  'end',
  'bottom-start',
  'bottom',
  'bottom-end',
] as const;
export type PlaceAnchor = (typeof PLACE_ANCHORS)[number];

/**
 * How it meets the box:
 *
 * - inside: just inside the corner or edge, over the box's content
 * - edge: across the edge, partly outside the box, as a sticker
 */
export const PLACE_OVERLAPS = ['inside', 'edge'] as const;
export type PlaceOverlap = (typeof PLACE_OVERLAPS)[number];

export type Placement = {
  anchor?: PlaceAnchor;
  overlap?: PlaceOverlap;
  /**
   * The box is round (a profile picture): corners sit on the circle, not on
   * the square around it, and the element is centred on that point.
   */
  round?: boolean;
};

/** Where a placement goes when it says nothing: the top end corner. */
export const DEFAULT_PLACE_ANCHOR: PlaceAnchor = 'top-end';

/** What a placement puts on the placed element. */
export type PlacementProps = {
  'data-place': PlaceAnchor;
  'data-place-overlap': PlaceOverlap;
  'data-place-round'?: '';
};

const oneOf = <T extends string>(list: readonly T[], value: unknown) =>
  list.includes(value as T) ? (value as T) : undefined;

/**
 * The data attributes that pin an element where `placement` says, with
 * anything unknown taken as the default (top end, inside).
 */
export function placementProps(placement: Placement = {}): PlacementProps {
  return {
    'data-place':
      oneOf(PLACE_ANCHORS, placement.anchor) ?? DEFAULT_PLACE_ANCHOR,
    'data-place-overlap': oneOf(PLACE_OVERLAPS, placement.overlap) ?? 'inside',
    ...(placement.round ? { 'data-place-round': '' as const } : {}),
  };
}
