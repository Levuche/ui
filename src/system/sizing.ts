/*
 * Sizing and spacing on a creator's page (C18): how wide its content grows,
 * the space between its sections, and exactly how round its cards' and
 * buttons' corners are, for the whole site.
 *
 *   <CreatorTheme theme={{ width: 488, sectionGap: 16, radius: 22 }}>
 *
 * Each is a number of CSS pixels, so a page can match another one exactly,
 * from a narrow link-in-bio column to a wide portfolio. Every part is
 * optional, and a theme without them draws as before: the column is 576 px
 * on a tablet or desktop (a page beside a profile 1152 px), sections keep the
 * gap the page gives them and corners follow the theme's corner shape.
 *
 * Width and gaps are written in rem (16 px to the rem), so at the usual text
 * size they are exactly the pixels chosen and they still grow with the
 * visitor's own text size and zoom. A phone narrower than the width uses its
 * whole width. Corners are written in px, as the corner shapes are.
 *
 * Plain data and plain functions only.
 */

/** The narrowest content width a creator can pick: a small phone's width. */
export const MIN_PAGE_WIDTH = 320;
/** The widest content width a creator can pick. */
export const MAX_PAGE_WIDTH = 1440;
/** The most space between sections, in px. */
export const MAX_SECTION_GAP = 96;
/** The roundest corners a creator can type, in px (pill buttons have a shape). */
export const MAX_CORNER_RADIUS = 48;

/**
 * Widths an editor can offer as quick picks, in px. `column` and `grid` are
 * the widths pages have without a width of their own: a single column, and a
 * page beside a profile.
 */
export const SITE_WIDTH_PRESETS = {
  narrow: 480,
  column: 576,
  wide: 768,
  grid: 1152,
} as const;
export type SiteWidthPreset = keyof typeof SITE_WIDTH_PRESETS;

/** The sizing parts of a theme (SiteTheme takes them too). */
export type SiteSizing = {
  /**
   * How wide the page's content grows, in px (320 to 1440). Left out, the
   * page keeps its usual column.
   */
  width?: number;
  /**
   * The space between the page's sections, in px (0 to 96). Left out, the
   * page keeps the gap it has.
   */
  sectionGap?: number;
  /**
   * How round cards and tiles are, in px (0 to 48), in place of the corner
   * shape (SiteTheme.corners). A section's own corner choice still wins.
   */
  radius?: number;
  /**
   * How round buttons are, in px (0 to 48), in place of the button shape
   * (SiteTheme.buttonShape).
   */
  buttonRadius?: number;
};

/** A whole number of px in [min, max], or undefined for anything not a number. */
function pixels(value: unknown, min: number, max: number): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
  return Math.min(max, Math.max(min, Math.round(value)));
}

/**
 * The sizing a theme can be drawn with: each part a whole number of px within
 * its range (a number outside it is brought to the nearest end), and anything
 * that isn't a number dropped, so its default applies.
 */
export function cleanSizing(sizing: SiteSizing | undefined): SiteSizing {
  const clean: SiteSizing = {};
  const width = pixels(sizing?.width, MIN_PAGE_WIDTH, MAX_PAGE_WIDTH);
  const sectionGap = pixels(sizing?.sectionGap, 0, MAX_SECTION_GAP);
  const radius = pixels(sizing?.radius, 0, MAX_CORNER_RADIUS);
  const buttonRadius = pixels(sizing?.buttonRadius, 0, MAX_CORNER_RADIUS);
  if (width !== undefined) clean.width = width;
  if (sectionGap !== undefined) clean.sectionGap = sectionGap;
  if (radius !== undefined) clean.radius = radius;
  if (buttonRadius !== undefined) clean.buttonRadius = buttonRadius;
  return clean;
}

/** px as rem, at 16 px to the rem, without trailing zeros: 488 is "30.5rem". */
export function pxToRem(px: number): string {
  return `${Math.round((px / 16) * 10000) / 10000}rem`;
}

/**
 * The CSS variables for a theme's sizing: --site-page-width and
 * --site-section-gap in rem, --site-radius and --site-button-radius in px.
 * Only the parts that are set, after cleanSizing.
 */
export function sizingStyle(sizing: SiteSizing | undefined) {
  const clean = cleanSizing(sizing);
  const style: Record<string, string> = {};
  if (clean.width !== undefined) {
    style['--site-page-width'] = pxToRem(clean.width);
  }
  if (clean.sectionGap !== undefined) {
    style['--site-section-gap'] = pxToRem(clean.sectionGap);
  }
  if (clean.radius !== undefined) style['--site-radius'] = `${clean.radius}px`;
  if (clean.buttonRadius !== undefined) {
    style['--site-button-radius'] = `${clean.buttonRadius}px`;
  }
  return style;
}

/**
 * The data attributes that turn the width and gap on (tokens.css): only
 * when they are set, so a theme without them writes nothing new.
 */
export function sizingAttributes(sizing: SiteSizing | undefined) {
  const clean = cleanSizing(sizing);
  return {
    ...(clean.width !== undefined ? { 'data-page-width': '' } : {}),
    ...(clean.sectionGap !== undefined ? { 'data-section-gap': '' } : {}),
  };
}
