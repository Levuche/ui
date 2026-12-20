import type { CSSProperties } from 'react';
import { CONTROL_CONTRAST, contrastRatio, surfacePaint } from './contrast';
import { isExternalHref, safeHref } from './href';

/*
 * Icons and markers (C16 of the reference page rebuild test, 6 Dec 2026): what a
 * link shows at its far end, the colour of the small tile its icon sits in,
 * and the colour of the verified tick. Each one is optional, and left out a
 * block draws exactly as it did.
 */

/**
 * What a link shows at its far end:
 *
 * - arrow: a round arrow that says the link goes somewhere
 * - external: ↗, which says it goes to another site (read out as such)
 * - auto: ↗ for another site, the round arrow for the creator's own pages
 * - none: nothing
 */
export const LINK_MARKERS = ['arrow', 'external', 'auto', 'none'] as const;
export type LinkMarker = (typeof LINK_MARKERS)[number];

/** The marker a link draws: the round arrow, ↗, or none. */
export type ShownLinkMarker = 'arrow' | 'external';

/**
 * The marker a link with `marker` draws, for its address. `auto` reads the
 * address: an http(s) page is another site, a path or #part the creator's
 * own. Unset or not one of LINK_MARKERS, `fallback` (what the block drew
 * before markers could be chosen).
 */
export function linkMarker(
  marker: unknown,
  href: string | null | undefined,
  fallback: ShownLinkMarker | null = null
): ShownLinkMarker | null {
  if (!LINK_MARKERS.includes(marker as LinkMarker)) return fallback;
  if (marker === 'none') return null;
  if (marker === 'auto') {
    const safe = safeHref(href);
    return safe && isExternalHref(safe) ? 'external' : 'arrow';
  }
  return marker as ShownLinkMarker;
}

/** A tile in its own colour: its background and the colour of what sits on it. */
function paintStyle(
  paint: { from: string; ink: string } | null
): CSSProperties | undefined {
  if (!paint) return undefined;
  return {
    backgroundColor: paint.from,
    color: paint.ink,
  };
}

/**
 * The background and ink of an icon tile in its own colour, as a light
 * peach: the colour kept wherever a dark or white icon reads on it at 3:1,
 * since an icon holds no words. Undefined when the colour isn't a plain one,
 * so the tile keeps its usual colours.
 */
export function iconTileStyle(color: unknown): CSSProperties | undefined {
  if (typeof color !== 'string' || !color.trim()) return undefined;
  return paintStyle(surfacePaint(color, { needed: CONTROL_CONTRAST }));
}

/**
 * How readable white must be on a tick's own colour for the tick to stay
 * white, the colour darkened just enough to reach 3:1. Most blues are near
 * 3:1 already; a light colour such as yellow gets a dark tick instead.
 */
const WHITE_TICK_FROM = 2.5;

/**
 * The background and ink of the verified tick in its own colour, as a blue
 * tick: white on most colours, dark on a light one (see WHITE_TICK_FROM).
 * Undefined when the colour isn't a plain one, so it keeps the button colour.
 */
export function verifiedTickStyle(color: unknown): CSSProperties | undefined {
  if (typeof color !== 'string' || !color.trim()) return undefined;
  const white = contrastRatio('#ffffff', color);
  if (white === null) return undefined;
  return paintStyle(
    surfacePaint(color, {
      needed: CONTROL_CONTRAST,
      ink: white >= WHITE_TICK_FROM ? 'light' : 'dark',
    })
  );
}
