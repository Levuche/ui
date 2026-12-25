import type { CSSProperties } from 'react';
import { pxToRem } from './sizing';

/*
 * A section's own space above and below it (ui#309), over the page's
 * space between sections (SiteTheme.sectionGap, or the page's usual gap):
 *
 *   <LinkCard space={{ top: 0, bottom: 40 }} ... />
 *
 * Each side is the whole space on that side, in px (drawn in rem, so it
 * grows with the visitor's text size), from 0 to 96. Left out, the page's
 * gap applies as before. Where two neighbours both set the space between
 * them, the lower one's top wins. The first section's top is the space
 * above it at the page's start, and the last one's bottom the space under it.
 *
 * It works in the one-column page (SitePage). On a page of tiles beside a
 * profile (SiteGrid) the tiles line up in rows, so a tile's own space is
 * left out there and the page's gap applies (tokens.css).
 */

/** The most space a section can have on one side, in px. */
export const MAX_SECTION_SPACE = 96;

export type BlockSpace = {
  /** Space above the section, in px, in place of the page's gap. */
  top?: number;
  /** Space below the section, in px, in place of the page's gap. */
  bottom?: number;
};

function pixels(value: unknown): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
  return Math.min(MAX_SECTION_SPACE, Math.max(0, Math.round(value)));
}

/**
 * The space a section can be drawn with: whole px from 0 to 96 (a number
 * outside is brought to the nearest end), anything else left out.
 */
export function cleanSpace(space: unknown): BlockSpace {
  if (!space || typeof space !== 'object') return {};
  const { top, bottom } = space as Record<string, unknown>;
  const clean: BlockSpace = {};
  const t = pixels(top);
  const b = pixels(bottom);
  if (t !== undefined) clean.top = t;
  if (b !== undefined) clean.bottom = b;
  return clean;
}

/**
 * What a section's own space puts on its element: a data attribute for each
 * side that is set (tokens.css draws it) and its size as a CSS variable.
 * Nothing when neither side is set, so a page saved before draws the same.
 */
export function spaceProps(space: unknown): {
  style: CSSProperties;
  'data-space-top'?: '';
  'data-space-bottom'?: '';
} {
  const clean = cleanSpace(space);
  const style: Record<string, string> = {};
  const marks: { 'data-space-top'?: ''; 'data-space-bottom'?: '' } = {};
  if (clean.top !== undefined) {
    style['--block-space-top'] = pxToRem(clean.top);
    marks['data-space-top'] = '';
  }
  if (clean.bottom !== undefined) {
    style['--block-space-bottom'] = pxToRem(clean.bottom);
    marks['data-space-bottom'] = '';
  }
  return { style: style as CSSProperties, ...marks };
}
