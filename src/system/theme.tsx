import type { CSSProperties, HTMLAttributes } from 'react';
import {
  backgroundMotion,
  pageBackgroundProps,
  type PageBackground,
} from './background';
import { BackgroundPause, BackgroundVideo } from './background-motion';
import type { SiteAttention } from './attention';
import { cn } from './cn';
import { OVERLAY_MOTIONS, type OverlayMotion } from './overlay';
import { customStyleAttributes, customStyleSheet } from './custom-style';
import {
  languageDirection,
  safeLanguage,
  type PageWordsInput,
} from './language';
import { PageProvider, type PageSettings } from './page-context';
import { rememberPage } from './page-words';
import { hasSectionDefaults, type SectionDefaults } from './section-defaults';
import { sizingAttributes, sizingStyle, type SiteSizing } from './sizing';
import {
  catalogueFontsIn,
  fontFaceCss,
  isSafeFont,
  parseFontRef,
  resolveFont,
  SITE_TEXT_SIZES,
  type SiteFontFace,
  type SiteTextSize,
} from './typography';
import { catalogueFontFaceCss, cleanCatalogueIds } from './font-catalogue';
import {
  typeScaleCatalogueFonts,
  typeScaleCss,
  type TypeScale,
} from './type-scale';

export { isSafeFont };

/** The colours a creator can set. Each is optional; the scheme fills gaps. */
export type SiteColors = Partial<{
  bg: string;
  surface: string;
  surface2: string;
  border: string;
  text: string;
  text2: string;
  link: string;
  accent: string;
  onAccent: string;
  band: string;
  onBand: string;
}>;

/** Corner shape for cards and tiles. */
export type SiteCorners = 'square' | 'soft' | 'round';
/** Button shape. */
export type SiteButtonShape = 'square' | 'rounded' | 'pill';

/**
 * How cards look on the page: blocks in the surface and muted tones, and the
 * shadow on filled blocks.
 *
 * - flat: filled, no line or shadow (the default)
 * - outline: filled, with a thin line around
 * - raised: a soft shadow tinted with the accent, on every filled block
 * - glass: see-through and blurred over the page's background, with a thin line
 *
 * A block's own `shadow` prop replaces the line or shadow a card style adds.
 */
export const SITE_CARD_STYLES = ['flat', 'outline', 'raised', 'glass'] as const;
export type SiteCardStyle = (typeof SITE_CARD_STYLES)[number];

/**
 * What links and linked cards do under the pointer, on tap and when a
 * keyboard reaches them:
 *
 * - lift: rise a little, and press in on tap (the default)
 * - tint: the fill deepens a little
 * - zoom: the picture inside grows a little, clipped to the card (a link with
 *   no picture deepens its fill, as tint does)
 * - glow: a line and a soft glow in the button colour, inside the edge
 * - none: stay still
 *
 * Nothing moves for visitors who ask for less motion: colour changes stay,
 * lift and the press stop, and zoom deepens the fill instead. A block can
 * pick its own (BlockLook.hover).
 */
export const SITE_HOVERS = ['lift', 'tint', 'zoom', 'glow', 'none'] as const;
export type SiteHover = (typeof SITE_HOVERS)[number];

/**
 * What links, linked cards and chosen buttons do on tap and click (ui#318):
 *
 * - auto: as the hover choice, as before (lift and zoom press a little,
 *   the others stay still)
 * - press: press down, so a tap on a phone shows
 * - none: stay still
 *
 * A block can pick its own (BlockLook.tap). Never for visitors who ask for
 * less motion.
 */
export const SITE_TAPS = ['auto', 'press', 'none'] as const;
export type SiteTap = (typeof SITE_TAPS)[number];

/**
 * How the page's sections appear when it opens (C12):
 *
 * - none: they are simply there (the default)
 * - fade: every section fades in
 * - rise: every section fades in and rises a little
 * - stagger: they rise one after another, top to bottom
 *
 * The page's sections are the children of <SitePage> and the blocks of
 * <SiteGrid>. A section whose block picks its own entrance
 * (BlockLook.motion) keeps that one instead. CSS only, so it needs no
 * script, ends in under a second and a half, and is always off for visitors
 * who ask their device for less motion.
 */
export const SITE_ENTRANCES = ['none', 'fade', 'rise', 'stagger'] as const;
export type SiteEntrance = (typeof SITE_ENTRANCES)[number];

/**
 * When the page's entrance, and each section's own, plays (ui#317):
 *
 * - open: as the page opens (the default, as before)
 * - scroll: as each section scrolls into view, done once it's in. Sections
 *   already in view when the page opens are simply there.
 *
 * CSS scroll-driven animation, so it needs no script. Where the browser
 * can't run it, the sections are simply there. Never for visitors who ask
 * for less motion.
 */
export const SITE_ENTRANCE_TRIGGERS = ['open', 'scroll'] as const;
export type SiteEntranceTrigger = (typeof SITE_ENTRANCE_TRIGGERS)[number];

/**
 * Light, dark, or `auto`: whichever the visitor's device is set to, with a
 * version of the page for each (SiteTheme.darkColors).
 */
export const SITE_SCHEMES = ['light', 'dark', 'auto'] as const;
export type SiteScheme = (typeof SITE_SCHEMES)[number];

/**
 * A creator's theme, as chosen in the page editor: light, dark or the
 * visitor's device, their own colours, corner and button shapes, and font.
 * Saved with the page and passed to <CreatorTheme>.
 *
 * It also takes the page's sizing (C18, SiteSizing in sizing.ts): `width`,
 * `sectionGap`, and `radius` and `buttonRadius`, which replace `corners` and
 * `buttonShape` with an exact roundness when set.
 */
export type SiteTheme = SiteSizing & {
  scheme?: SiteScheme;
  /**
   * The page's colours. With scheme `auto`, these are the light version's,
   * and darkColors the dark version's.
   */
  colors?: SiteColors;
  /**
   * With scheme `auto`, the colours visitors see when their device is set to
   * dark. Ignored for light and dark. Each is optional; the dark scheme
   * fills gaps.
   */
  darkColors?: SiteColors;
  corners?: SiteCorners;
  buttonShape?: SiteButtonShape;
  /**
   * The page's font, for everything but headings unless headingFont is set:
   * a CSS font-family list, such as "'Sora', sans-serif".
   */
  font?: string;
  /**
   * The font for headings and the creator's name, as a CSS font-family
   * list. Left out, headings use `font`, as they always have.
   */
  headingFont?: string;
  /**
   * The creator's own uploaded fonts (see typography.ts), drawn as
   * @font-face rules. `font` and `headingFont` name them by family.
   */
  fonts?: SiteFontFace[];
  /**
   * Families from the free catalogue (font-catalogue.ts) the page uses
   * anywhere, by id, as "playfair-display": drawn as @font-face rules from
   * fonts.levuche.page, at most MAX_CATALOGUE_FONTS. A family that `font`,
   * `headingFont`, `displayFont` or `highlightFont` names as "g:<id>" is
   * drawn without being listed here.
   */
  catalogueFonts?: readonly string[];
  /** The page's text size; see SiteTextSize. Left out, `normal`. */
  textSize?: SiteTextSize;
  /**
   * The page's named text styles: title, subtitle, body, small and button,
   * each a TextStyle every section takes unless it sets its own (ui#465,
   * type-scale.ts). A free font a style names is loaded like `font`'s.
   * Left out, or a style left out, the page draws as before.
   */
  typeScale?: TypeScale;
  /**
   * A second font for a few words set apart, such as the highlighted words of
   * the header's tagline. Left out, they use `font`.
   */
  displayFont?: string;
  /**
   * The font for words set apart (the tagline's and any title's or text's
   * `highlight`) on its own, apart from headings (gap 4 of the reference page
   * rebuild, 6 Dec 2026), as a CSS font-family list. Left out, they use
   * `displayFont`, then `font`, as before.
   */
  highlightFont?: string;
  /**
   * The colour of words set apart, as a plain colour (isSafeColor), on the
   * page and in plain sections (gap 5). Cards with their own fill or a
   * coloured tone keep their own words' colour unless the section sets its
   * own (BlockLook `highlightColor`). highlightColorIssue checks it reads.
   * Left out, words set apart are in the text's colour, as before.
   */
  highlightColor?: string;
  /**
   * The colour of the page's headings (app#3): the creator's name and each
   * section's title (h1 and h2), as a plain colour (isSafeColor). It shows on
   * the page and on plain, filled and muted cards; a card with its own fill,
   * a coloured tone or a section with its own colours keeps its own
   * headings' colour (tokens.css). A heading the creator or the block gave
   * another colour, such as the accent or a name tint, keeps it.
   * headingColorIssue checks it reads. Left out, headings are in the text's
   * colour, as before.
   */
  headingColor?: string;
  /**
   * The colour of the page's subheadings (app#3): the titles inside a
   * section, such as a card's, a link's or a question's (h3 to h6). The same
   * rules as headingColor. Left out, they are in the text's colour.
   */
  subheadingColor?: string;
  /**
   * With scheme `auto`, the headings' colour in the dark version (app#3): one
   * colour rarely reads on both a light and a dark page, so each version can
   * have its own. headingColor is then the light version's. Left out, the
   * dark version uses headingColor, or the text's colour when that's left
   * out too. Ignored for light and dark. headingColorIssue with the version
   * `dark` checks it reads.
   */
  darkHeadingColor?: string;
  /**
   * With scheme `auto`, the subheadings' colour in the dark version. The same
   * rules as darkHeadingColor, with subheadingColor as the light version's.
   */
  darkSubheadingColor?: string;
  /** How cards look; see SiteCardStyle. */
  cards?: SiteCardStyle;
  /**
   * A shadow, card style, button style and badge style every section takes
   * unless it sets its own (ui#323, section-defaults.ts). A page shadow or
   * card style takes the place of `cards`' line or shadow, as a section's
   * own does. Left out, every section draws as before.
   */
  sectionDefaults?: SectionDefaults;
  /** What links do under the pointer; see SiteHover. */
  hover?: SiteHover;
  /** What links do on tap and click; see SiteTap. */
  tap?: SiteTap;
  /** How the page's sections appear when it opens; see SiteEntrance. */
  entrance?: SiteEntrance;
  /**
   * When the entrances play: as the page opens, or as each section scrolls
   * into view; see SiteEntranceTrigger.
   */
  entranceWhen?: SiteEntranceTrigger;
  /**
   * Whether sections may catch the eye with a shine or a wiggle (ui#319,
   * BlockLook `attention`). Off keeps them all still. Left out, on.
   */
  attention?: SiteAttention;
  /**
   * How the page's sheets and pop-ups move (ui#320, OverlayMotion): slide
   * in only, as before, slide in and out, or stay still. A sheet can pick
   * its own (`opens.motion`). Left out, `in`.
   */
  sheetMotion?: OverlayMotion;
  /**
   * The page's own background behind every block: a glow of the accent from
   * a corner, a gradient, a faint pattern or a dimmed picture, over the
   * page's colour (see PageBackground). Left out, the page is plain.
   * pageBackgroundIssues checks that words on it can be read.
   */
  background?: PageBackground;
  /**
   * The page's language, as a tag such as "hi", "es" or "pt-BR". Blocks write
   * numbers and dates in it, and screen readers read the page in it. The
   * words blocks write themselves come from <CreatorTheme words>.
   */
  language?: string;
  /**
   * The creator's own CSS for the whole site (C19, custom-style.ts), for the
   * last details no setting covers. It's checked and scoped to the page by
   * <CreatorTheme>: never scripts, never files, never past the page.
   */
  customCss?: string;
};

const COLOR_VARS: Record<keyof SiteColors, string> = {
  bg: '--site-bg',
  surface: '--site-surface',
  surface2: '--site-surface-2',
  border: '--site-border',
  text: '--site-text',
  text2: '--site-text-2',
  link: '--site-link',
  accent: '--site-accent',
  onAccent: '--site-on-accent',
  band: '--site-band',
  onBand: '--site-on-band',
};

const CORNERS: Record<SiteCorners, string> = {
  square: '4px',
  soft: '16px',
  round: '28px',
};

const BUTTON_SHAPES: Record<SiteButtonShape, string> = {
  square: '4px',
  rounded: '12px',
  pill: '9999px',
};

/** A number as CSS writes one: 12, -4, 0.5, .5 or 1e2. */
const CSS_NUMBER = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i;

/** One part of a colour function: its number, and whether it ended in %. */
function colorPart(
  part: string
): { value: number; percent: boolean; deg: boolean } | null {
  const match = /^(.*?)(%|deg)?$/i.exec(part);
  const number = match?.[1] ?? '';
  if (!CSS_NUMBER.test(number)) return null;
  const value = Number(number);
  if (!Number.isFinite(value)) return null;
  const unit = match?.[2]?.toLowerCase();
  return { value, percent: unit === '%', deg: unit === 'deg' };
}

/** Whether a part sits in [0, max], or [0, 100] as a percentage. */
const within = (part: ReturnType<typeof colorPart>, max: number): boolean =>
  !!part &&
  !part.deg &&
  part.value >= 0 &&
  part.value <= (part.percent ? 100 : max);

/** A hue: any number, with or without deg, never a percentage. */
const isHue = (part: ReturnType<typeof colorPart>) => !!part && !part.percent;

/**
 * The parts of a colour function, in its comma form, `rgb(1, 2, 3, 0.5)`, or
 * its space form, `rgb(1 2 3 / 0.5)`. Null when the parts are empty or mixed.
 */
function colorParts(
  inside: string
): { parts: string[]; alpha?: string } | null {
  const text = inside.trim();
  if (text.includes(',')) {
    if (text.includes('/')) return null;
    const parts = text.split(',').map((part) => part.trim());
    if (parts.some((part) => part === '')) return null;
    if (parts.length === 4)
      return { parts: parts.slice(0, 3), alpha: parts[3] };
    return parts.length === 3 ? { parts } : null;
  }
  const [main, alpha, ...more] = text.split('/').map((part) => part.trim());
  if (more.length || alpha === '') return null;
  const parts = (main ?? '').split(/\s+/).filter(Boolean);
  return parts.length === 3 ? { parts, alpha } : null;
}

/**
 * Whether a colour is safe and usable: hex with 3, 4, 6 or 8 digits, or
 * rgb(), rgba(), hsl(), hsla() or oklch() with three parts in range and an
 * optional alpha from 0 to 1 (or 0% to 100%). Anything else, a CSS keyword
 * or `url(...)` included, is refused, so nothing a creator types reaches a
 * style it shouldn't.
 */
export function isSafeColor(value: string) {
  if (typeof value !== 'string' || value.length > 100) return false;
  const text = value.trim();
  if (/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(text)) return true;
  const call = /^(rgba?|hsla?|oklch)\(([^()]*)\)$/i.exec(text);
  if (!call) return false;
  const name = call[1]!.toLowerCase();
  const read = colorParts(call[2]!);
  if (!read) return false;
  const [a, b, c] = read.parts.map(colorPart);
  if (read.alpha !== undefined && !within(colorPart(read.alpha), 1)) {
    return false;
  }
  if (name === 'rgb' || name === 'rgba') {
    return [a, b, c].every((part) => within(part, 255));
  }
  if (name === 'hsl' || name === 'hsla') {
    // Saturation and lightness are percentages; the space form may drop %.
    return isHue(a) && within(b, 100) && within(c, 100);
  }
  // oklch: lightness 0 to 1 (or %), chroma from 0 (0.4 is about the most
  // a screen shows, but more is allowed and clipped), then a hue.
  return (
    within(a, 1) &&
    !!b &&
    !b.deg &&
    b.value >= 0 &&
    (b.percent ? b.value <= 100 : b.value <= 1) &&
    isHue(c)
  );
}

/**
 * One version of a theme: for scheme `auto`, the light or the dark one, with
 * that version's colours as `colors`. A light or dark theme has only one
 * version, so it comes back as it is. Contrast checks and an editor's
 * preview of each version use it.
 */
export function schemeTheme(
  theme: SiteTheme,
  scheme: 'light' | 'dark'
): SiteTheme {
  if (theme.scheme !== 'auto') return theme;
  const version: SiteTheme = { ...theme, scheme };
  delete version.darkColors;
  delete version.colors;
  delete version.darkHeadingColor;
  delete version.darkSubheadingColor;
  const colors = scheme === 'dark' ? theme.darkColors : theme.colors;
  if (colors) version.colors = colors;
  if (scheme === 'dark') {
    const heading = darkHeadingColors(theme);
    if (heading.heading) version.headingColor = heading.heading;
    if (heading.subheading) version.subheadingColor = heading.subheading;
  }
  return version;
}

/** A plain colour (isSafeColor), trimmed, or nothing. */
function ownColor(value: unknown): string | undefined {
  return typeof value === 'string' && isSafeColor(value)
    ? value.trim()
    : undefined;
}

/**
 * The heading colours of an Auto page's dark version: its own, or the light
 * version's when it has none of its own.
 */
function darkHeadingColors(theme: SiteTheme) {
  return {
    heading: ownColor(theme.darkHeadingColor) ?? ownColor(theme.headingColor),
    subheading:
      ownColor(theme.darkSubheadingColor) ?? ownColor(theme.subheadingColor),
  };
}

/** A theme's colours as CSS variables, `--site-<prefix>bg` and so on. */
function colorVars(
  style: Record<string, string>,
  colors: SiteColors | undefined,
  prefix: '' | 'light-' | 'dark-'
) {
  for (const [key, value] of Object.entries(colors ?? {})) {
    const name = COLOR_VARS[key as keyof SiteColors];
    if (name && typeof value === 'string' && isSafeColor(value)) {
      style[name.replace('--site-', `--site-${prefix}`)] = value.trim();
    }
  }
}

/**
 * A section's dark colours (BlockLook.darkColors, ui#324), for tokens.css to
 * use on an Auto page when the visitor's device is dark. Each colour the
 * section sets, light or dark, gets a `--block-dark-bg` and so on: its dark
 * value, or its light value when it has no dark one, so an empty dark
 * version keeps the section as it is today. `keys` names them ("bg
 * text-2") for the data-dark-colors attribute, so a colour the section
 * doesn't set keeps following the page and the section's tone. Empty when
 * there's no valid dark colour, so nothing changes.
 */
export function sectionDarkStyle(
  colors: SiteColors | undefined,
  darkColors: SiteColors | undefined
): { style: Record<string, string>; keys: string } {
  const dark: Record<string, string> = {};
  colorVars(dark, darkColors, '');
  if (!Object.keys(dark).length) return { style: {}, keys: '' };
  const both: Record<string, string> = {};
  colorVars(both, colors, '');
  Object.assign(both, dark);
  const names = Object.keys(both).map((name) => name.slice('--site-'.length));
  return {
    style: Object.fromEntries(
      names.map((name) => [`--block-dark-${name}`, both[`--site-${name}`]])
    ),
    keys: names.join(' '),
  };
}

/**
 * A theme's font field as CSS: a font-family list as before, or a
 * prefixed reference to a device or catalogue font ("d:humanist",
 * "g:inter", typography.ts FontRef). An uploaded font is named here by its
 * family, as before.
 */
function themeFont(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value) return undefined;
  // No prefix: a font list, read exactly as before references.
  if (!/^[a-z]:/.test(value)) return isSafeFont(value) ? value : undefined;
  const ref = parseFontRef(value);
  if (ref && ref.kind !== 'device' && ref.kind !== 'catalogue')
    return undefined;
  return resolveFont(value);
}

/** The catalogue families a theme draws: those listed, then those its fonts name. */
function themeCatalogueFonts(theme: SiteTheme | undefined): string[] {
  if (!theme) return [];
  return cleanCatalogueIds([
    ...(Array.isArray(theme.catalogueFonts) ? theme.catalogueFonts : []),
    ...catalogueFontsIn([
      theme.font,
      theme.headingFont,
      theme.displayFont,
      theme.highlightFont,
    ]),
    ...typeScaleCatalogueFonts(theme.typeScale),
  ]);
}

/**
 * The CSS variables for a theme, for a style attribute. For scheme `auto`,
 * each version's colours go in --site-light-* and --site-dark-*, and
 * tokens.css picks one by the visitor's device.
 */
export function siteThemeStyle(theme: SiteTheme = {}): CSSProperties {
  const style: Record<string, string> = {};
  if (theme.scheme === 'auto') {
    colorVars(style, theme.colors, 'light-');
    colorVars(style, theme.darkColors, 'dark-');
  } else {
    colorVars(style, theme.colors, '');
  }
  if (theme.corners && CORNERS[theme.corners]) {
    style['--site-radius'] = CORNERS[theme.corners];
  }
  if (theme.buttonShape && BUTTON_SHAPES[theme.buttonShape]) {
    style['--site-button-radius'] = BUTTON_SHAPES[theme.buttonShape];
  }
  // Width, gap, and an exact roundness that wins over the shapes above.
  Object.assign(style, sizingStyle(theme));
  const font = themeFont(theme.font);
  if (font) style['--site-font'] = font;
  const headingFont = themeFont(theme.headingFont);
  if (headingFont) style['--site-heading-font'] = headingFont;
  const displayFont = themeFont(theme.displayFont);
  if (displayFont) style['--site-display-font'] = displayFont;
  const highlightFont = themeFont(theme.highlightFont);
  if (highlightFont) style['--site-highlight-font'] = highlightFont;
  if (theme.highlightColor && isSafeColor(theme.highlightColor)) {
    style['--site-highlight-color'] = theme.highlightColor;
  }
  const heading = ownColor(theme.headingColor);
  const subheading = ownColor(theme.subheadingColor);
  if (theme.scheme === 'auto') {
    // Each version's heading colours; tokens.css picks one by the device.
    const dark = darkHeadingColors(theme);
    if (heading) style['--site-light-heading-color'] = heading;
    if (subheading) style['--site-light-subheading-color'] = subheading;
    if (dark.heading) style['--site-dark-heading-color'] = dark.heading;
    if (dark.subheading) {
      style['--site-dark-subheading-color'] = dark.subheading;
    }
  } else {
    if (heading) style['--site-heading-color'] = heading;
    if (subheading) style['--site-subheading-color'] = subheading;
  }
  Object.assign(style, pageBackgroundProps(theme.background).style);
  return style as CSSProperties;
}

/**
 * data-heading-color and data-subheading-color, which turn on tokens.css's
 * heading colour rules: empty on a light or dark page; on an Auto page, the
 * versions that have a colour ("light dark", "light" or "dark").
 */
function headingColorAttributes(theme: SiteTheme) {
  const attributes: Record<string, string> = {};
  const dark =
    theme.scheme === 'auto'
      ? darkHeadingColors(theme)
      : { heading: undefined, subheading: undefined };
  for (const [name, light, inDark] of [
    ['data-heading-color', theme.headingColor, dark.heading],
    ['data-subheading-color', theme.subheadingColor, dark.subheading],
  ] as const) {
    const versions =
      theme.scheme === 'auto'
        ? [ownColor(light) && 'light', inDark && 'dark'].filter(Boolean)
        : ownColor(light)
          ? ['']
          : [];
    if (versions.length) attributes[name] = versions.join(' ');
  }
  return attributes;
}

/**
 * The data attributes for a theme's card style, hover, entrance, page
 * background, content width, section gap and heading colours, which tokens.css turns into
 * styles. Unknown values are dropped, so the
 * defaults apply.
 */
export function siteThemeAttributes(theme: SiteTheme = {}) {
  const cards = SITE_CARD_STYLES.find((value) => value === theme.cards);
  const hover = SITE_HOVERS.find((value) => value === theme.hover);
  const tap = SITE_TAPS.find((value) => value === theme.tap);
  const entrance = SITE_ENTRANCES.find((value) => value === theme.entrance);
  const sheetMotion = OVERLAY_MOTIONS.find(
    (value) => value === theme.sheetMotion
  );
  const entranceWhen = SITE_ENTRANCE_TRIGGERS.find(
    (value) => value === theme.entranceWhen
  );
  const page = pageBackgroundProps(theme.background);
  const textSize = SITE_TEXT_SIZES.find((value) => value === theme.textSize);
  return {
    ...headingColorAttributes(theme),
    ...(cards && cards !== 'flat' ? { 'data-cards': cards } : {}),
    ...(textSize && textSize !== 'normal'
      ? { 'data-text-size': textSize }
      : {}),
    ...(hover && hover !== 'lift' ? { 'data-hover': hover } : {}),
    ...(tap && tap !== 'auto' ? { 'data-tap': tap } : {}),
    ...(entrance && entrance !== 'none' ? { 'data-entrance': entrance } : {}),
    ...(entranceWhen === 'scroll' ? { 'data-entrance-when': 'scroll' } : {}),
    ...(theme.attention === 'off' ? { 'data-attention-off': '' } : {}),
    ...(sheetMotion && sheetMotion !== 'in'
      ? { 'data-overlay-motion': sheetMotion }
      : {}),
    ...sizingAttributes(theme),
    'data-page-background': page['data-page-background'],
    'data-page-pattern': page['data-page-pattern'],
    'data-page-background-move': page['data-page-background-move'],
    ...(page['data-page-picture-fade']
      ? { 'data-page-picture-fade': page['data-page-picture-fade'] }
      : {}),
    ...(page['data-page-picture-blur'] !== undefined
      ? { 'data-page-picture-blur': '' }
      : {}),
    ...(page['data-page-background-list'] !== undefined
      ? { 'data-page-background-list': '' }
      : {}),
    ...(page['data-page-background-drift'] !== undefined
      ? { 'data-page-background-drift': '' }
      : {}),
    ...(page['data-page-background-video'] !== undefined
      ? { 'data-page-background-video': '' }
      : {}),
  };
}

/**
 * Applies a creator's theme to everything inside: the scheme (light, dark,
 * or the visitor's device for `auto`) and any colours, shapes, card style, hover, entrance, font, sizing and page background they
 * chose. Every page
 * block reads only these --site-* variables and data attributes.
 *
 * With `theme.language` or `words`, it also gives every block inside the
 * page's language and words, so no block needs its own `labels`:
 *
 *   <CreatorTheme theme={theme} words={await loadPageWords(theme.language)}>
 */
export function CreatorTheme({
  theme,
  scheme,
  words,
  sectionCss,
  className,
  style,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement> & {
  theme?: SiteTheme;
  /**
   * Shorthand for theme.scheme. For a theme with scheme `auto`, `light` or
   * `dark` shows that version alone, as an editor's preview does.
   */
  scheme?: SiteScheme;
  /**
   * The words blocks write themselves, from loadPageWords or a WORDS_* set,
   * or only some of them. A block's own `labels` win over these.
   */
  words?: PageWordsInput;
  /**
   * Each section's own custom style (BlockLook.customCss), as the page's
   * blocks have them, so their scoped rules are drawn with the page's. A
   * section's element is put under its rules by lookProps.
   */
  sectionCss?: readonly unknown[];
}) {
  const wanted = scheme ?? theme?.scheme ?? 'light';
  // A version of an auto theme, or the theme as it is.
  const drawn = theme && wanted !== 'auto' ? schemeTheme(theme, wanted) : theme;
  const language = safeLanguage(theme?.language);
  const sectionDefaults = hasSectionDefaults(theme?.sectionDefaults)
    ? theme.sectionDefaults
    : undefined;
  const page: PageSettings | null =
    language || words || sectionDefaults
      ? { language, words, ...(sectionDefaults ? { sectionDefaults } : {}) }
      : null;
  if (page) rememberPage(page);
  // The page's own uploaded fonts come last, so one named like a free font
  // ("Inter") is the one that draws: of two rules for the same family, weight
  // and style a browser takes the later, and the free font's rules would
  // otherwise win for every letter in their unicode-range.
  const faces = [
    catalogueFontFaceCss(themeCatalogueFonts(theme)),
    fontFaceCss(theme?.fonts),
  ]
    .filter(Boolean)
    .join('\n');
  // A page background that keeps moving comes with its pause button.
  const motion = backgroundMotion(drawn?.background);
  const custom = customStyleSheet(theme?.customCss, sectionCss);
  const typeScale = typeScaleCss(theme?.typeScale);
  return (
    <div
      data-site={SITE_SCHEMES.includes(wanted) ? wanted : 'light'}
      // The dark version of an auto theme, shown alone: sections draw their
      // own dark colours in it, as on a dark device (ui#324).
      {...(theme?.scheme === 'auto' && wanted === 'dark'
        ? { 'data-site-version': 'dark' }
        : {})}
      className={cn('bg-site-bg text-site-text', className)}
      style={{ ...siteThemeStyle(drawn), ...style }}
      lang={language}
      // A page in Arabic, Hebrew or another right-to-left language reads
      // right to left (ui#471); others keep the markup they had.
      {...(languageDirection(language) === 'rtl' ? { dir: 'rtl' } : {})}
      {...siteThemeAttributes(drawn)}
      {...customStyleAttributes(theme?.customCss, 'site')}
      {...(typeScale ? { 'data-type-scale': '' } : {})}
      {...props}
    >
      {/* The fonts and the type scale share one place among the children,
          so a page with no type scale keeps the very markup it had before
          (React's ids for the sections after it come from that place). */}
      {faces || typeScale ? (
        <>
          {faces ? (
            <style
              data-site-fonts=""
              dangerouslySetInnerHTML={{ __html: faces }}
            />
          ) : null}
          {typeScale ? (
            // Written from checked fields only (type-scale.ts): no `<`.
            <style
              data-site-type=""
              dangerouslySetInnerHTML={{ __html: typeScale }}
            />
          ) : null}
        </>
      ) : null}
      {custom ? (
        // Checked and re-written by custom-style.ts: it can't hold a `<`.
        <style
          data-site-custom=""
          dangerouslySetInnerHTML={{ __html: custom }}
        />
      ) : null}
      {motion?.video ? <BackgroundVideo video={motion.video} /> : null}
      {page ? (
        <PageProvider value={page}>
          {children}
          {motion ? <BackgroundPause page /> : null}
        </PageProvider>
      ) : (
        <>
          {children}
          {motion ? <BackgroundPause page /> : null}
        </>
      )}
    </div>
  );
}
