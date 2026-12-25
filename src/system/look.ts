import type { CSSProperties } from 'react';
import { buttonStyleProps, type ButtonStyle } from './button-style';
import {
  sectionTextStyleProps,
  type SectionTextStyles,
} from './section-text-style';
import {
  backgroundProps,
  type BackgroundPattern,
  type BackgroundType,
  type BlockBackground,
} from './background';
import type { BlockBadge } from './badge';
import type { BlockStatus } from './status';
import { cn } from './cn';
import { highlightSmallStyle } from './contrast';
import { customStyleAttributes } from './custom-style';
import { overlayName } from './overlay';
import type { PageSettings } from './page-context';
import { showWhenMark, type BlockShowWhen } from './page-state';
import { spaceProps, type BlockSpace } from './space';
import { attentionProps, type BlockAttention } from './attention';
import { given, hasSectionDefaults } from './section-defaults';
import { surfaceProps, type BlockSurface, type SurfaceFill } from './surface';
import { isSafeColor } from './safe-color';
import {
  SITE_HOVERS,
  SITE_TAPS,
  sectionDarkStyle,
  siteThemeStyle,
  type SiteColors,
  type SiteHover,
  type SiteTap,
} from './theme';

/*
 * The look every block shares. A creator picks these per block in the page
 * editor, on top of the page's theme (<CreatorTheme>):
 *
 *   <BookingCard tone="accent" size="lg" radius="full" shadow="md" ... />
 *
 * Plain data and plain functions only, so a block that uses them can still be
 * a React Server Component. Nothing here reads React context: the look is
 * written onto the block's own element as data attributes and CSS variables,
 * and CSS passes it down to everything inside (see tokens.css).
 */

/**
 * The block's colours. Each tone swaps the --site-* colours inside the block,
 * so text, links and buttons inside it stay readable without any change to
 * the block's own code:
 *
 * - surface: the theme's card colour (the default)
 * - muted: a quieter card, a shade off the page colour
 * - inset: pressed into the page, a shade off its colour with a soft inner shadow
 * - accent: the theme's accent colour, with buttons turned inside out
 * - band: the theme's band colour, as the newsletter band uses
 * - notice: the warm notice colour, as for codes and alerts
 * - outline: no fill, a line around it
 * - plain: no fill, no line and no padding, sitting on the page
 */
export const BLOCK_TONES = [
  'surface',
  'muted',
  'inset',
  'accent',
  'band',
  'notice',
  'outline',
  'plain',
] as const;
export type BlockTone = (typeof BLOCK_TONES)[number];

/** How roomy a block is: its padding, gaps and type size. */
export const BLOCK_SCALES = ['sm', 'md', 'lg'] as const;
export type BlockScale = (typeof BLOCK_SCALES)[number];

/** The block's corners. `theme` follows the page theme's corners. */
export const BLOCK_RADII = ['theme', 'none', 'sm', 'md', 'lg', 'full'] as const;
export type BlockRadius = (typeof BLOCK_RADII)[number];

export const BLOCK_ALIGNS = ['start', 'center', 'end'] as const;
export type BlockAlign = (typeof BLOCK_ALIGNS)[number];

export const BLOCK_SHADOWS = ['none', 'sm', 'md', 'lg'] as const;
export type BlockShadow = (typeof BLOCK_SHADOWS)[number];

/**
 * How the block appears when the page loads. `none` leaves it to the page's
 * entrance (SiteTheme.entrance), which is still unless the page picks one;
 * `still` keeps this block still whatever the page picks (ui#317); any
 * other choice replaces the page's for this block. Always off for visitors
 * who ask their device for less motion.
 */
export const BLOCK_MOTIONS = [
  'none',
  'fade',
  'rise',
  'scale',
  'still',
] as const;
export type BlockMotion = (typeof BLOCK_MOTIONS)[number];

/**
 * How the items of a list section (its link rows or cards) appear
 * (ui#317): `together` with the section (the default, as before), or
 * `one-by-one`, a short step apart, so the last is in place within about a
 * second. On a page whose entrances play as sections scroll into view, each
 * item comes in as it does. Always still for visitors who ask their device
 * for less motion.
 */
export const BLOCK_ITEM_ENTRANCES = ['together', 'one-by-one'] as const;
export type BlockItemEntrance = (typeof BLOCK_ITEM_ENTRANCES)[number];

/**
 * A small loop the block keeps doing once it's on the page:
 *
 * - float: drifts gently up and down
 * - pulse: swells a little and settles
 * - shimmer: a soft sheen sweeps across it
 * - tilt: leans a little towards the pointer (needs useBlockEffects)
 *
 * Float, pulse and shimmer play for under five seconds, so they need no pause
 * button (WCAG 2.2.2), and hold still while the block is off screen when the
 * page uses useBlockEffects. None of them flashes, and all of them are off
 * for visitors who ask their device for less motion.
 */
export const BLOCK_EFFECTS = [
  'none',
  'float',
  'pulse',
  'shimmer',
  'tilt',
] as const;
export type BlockEffect = (typeof BLOCK_EFFECTS)[number];

/** The screens a block can be hidden on, when it's not on a grid page. */
export const BLOCK_SCREENS = ['phone', 'tablet', 'desktop'] as const;
export type BlockScreen = (typeof BLOCK_SCREENS)[number];

/** Everything a creator can change about how one block looks. */
export type BlockLook = {
  tone?: BlockTone;
  size?: BlockScale;
  radius?: BlockRadius;
  align?: BlockAlign;
  shadow?: BlockShadow;
  motion?: BlockMotion;
  /** How the items of a list section appear; see BlockItemEntrance. */
  itemEntrance?: BlockItemEntrance;
  /** A small loop the block keeps doing; see BlockEffect. */
  effect?: BlockEffect;
  /**
   * A shine or a short wiggle that plays a few times to catch the eye, on
   * one section per page (ui#319, attention.ts). It takes the place of
   * `effect`. Left out, nothing plays.
   */
  attention?: BlockAttention;
  /** This block's own colours, over the page theme's. Same keys as a theme. */
  colors?: SiteColors;
  /**
   * The colours this block uses on an Auto page when the visitor's device
   * is dark (ui#324), same keys. A key left out keeps its colour from
   * `colors`, or the page's dark version's. Ignored on light and dark pages.
   */
  darkColors?: SiteColors;
  /**
   * This block's own font, as a CSS font-family list. Its headings take it
   * too, unless `headingFont` is set.
   */
  font?: string;
  /** This block's own font for its headings, as a CSS font-family list. */
  headingFont?: string;
  /**
   * The colour of this section's words set apart (its title's or text's
   * `highlight`), over the page's (SiteTheme `highlightColor`). A plain
   * colour only (isSafeColor); highlightColorIssue checks it reads.
   */
  highlightColor?: string;
  /**
   * A gradient, a faint pattern or a picture behind the block's words, drawn
   * from the theme's colours (see background.ts). Over any tone.
   */
  background?: BlockBackground;
  /**
   * The card's own fill, colour and shadow (see surface.ts): solid, gradient,
   * soft, outline or glass, in its own colour over the page's accent, with
   * its words kept readable. Over the tone's colours.
   */
  surface?: BlockSurface;
  /**
   * A short label such as "New" or "Most popular" (see badge.ts): above the
   * content, pinned inside a corner or across an edge, with an optional
   * tilt and a date after which it hides. Drawn by <Block>. Named `tag`
   * because a few blocks already have a `badge` of their own.
   */
  tag?: BlockBadge;
  /**
   * A live status such as "Online" or "Open now" (see status.ts): set by
   * hand or from a week of opening hours, as a dot or a pill, on the
   * section's picture or in a corner of the card. Drawn by <Block>, or by
   * a block on its own picture. Named `presence` because forms and a few
   * other blocks already have a `status` of their own.
   */
  presence?: BlockStatus;
  /**
   * The name of the sheet or pop-up this block shows in (see overlay.ts), as
   * "guides": it then leaves the page and shows only there, opened by a link
   * to #guides. The page that draws the blocks moves it; the block itself
   * only writes `data-overlay`.
   */
  overlay?: string;
  /**
   * Show the block only after a page state is on, or only before (see
   * page-state.ts), as a thank-you once a form is sent. The page that draws
   * the blocks leaves it out; the block itself only writes `data-show-when`.
   */
  showWhen?: BlockShowWhen;
  /**
   * This section's own space above and below it, in px (0 to 96), in place
   * of the page's gap on that side (see space.ts). One-column pages only.
   */
  space?: BlockSpace;
  /** Hide the block on these screens. Grid pages place blocks per screen instead. */
  hideOn?: BlockScreen[];
  /**
   * What this block's links and linked cards do under the pointer, over the
   * page theme's `hover` (see SiteHover).
   */
  hover?: SiteHover;
  /**
   * This section's card, its buttons and its rows under the pointer, each
   * over the section's `hover` and then the page's (ui#318). Buttons only
   * take an effect when `buttonHover` is set.
   */
  cardHover?: SiteHover;
  buttonHover?: SiteHover;
  rowHover?: SiteHover;
  /** What this section's links do on tap and click (see SiteTap). */
  tap?: SiteTap;
  /**
   * This section's own CSS (C19, see custom-style.ts), for the last details
   * no setting covers. Checked and scoped to the section: it can't reach the
   * rest of the page, load files or run anything. The page draws the rules
   * (CreatorTheme sectionCss); the block only writes data-section-style.
   */
  customCss?: string;
  /**
   * The section's buttons: exact fill and words colours, height, corners,
   * font, weight, text size and arrow (ui#307, see button-style.ts). Drawn
   * as CSS variables and data-button-style; nothing when empty.
   */
  buttonStyle?: ButtonStyle;
  /**
   * This section's own text styles, by kind of words (ui#466, see
   * section-text-style.ts): its titles, the lines under them, paragraphs,
   * labels and so on, each one of the page's named styles and any field
   * over it. Drawn as CSS variables and data-text-style; nothing when empty.
   */
  textStyles?: SectionTextStyles;
};

const LOOK_KEYS = [
  'tone',
  'size',
  'radius',
  'align',
  'shadow',
  'motion',
  'itemEntrance',
  'effect',
  'attention',
  'colors',
  'darkColors',
  'font',
  'headingFont',
  'highlightColor',
  'background',
  'surface',
  'tag',
  'presence',
  'overlay',
  'showWhen',
  'hideOn',
  'hover',
  'cardHover',
  'buttonHover',
  'rowHover',
  'tap',
  'space',
  'customCss',
  'buttonStyle',
  'textStyles',
] as const satisfies readonly (keyof BlockLook)[];

/**
 * Splits a block's props into its look and everything else, so a block can
 * pass the rest (id, aria-*, data-*, event handlers) to its element.
 */
export function splitLook<P extends BlockLook>(
  props: P
): [BlockLook, Omit<P, keyof BlockLook>] {
  const look: BlockLook = {};
  const rest = { ...props } as Record<string, unknown>;
  for (const key of LOOK_KEYS) {
    if (key in rest) {
      (look as Record<string, unknown>)[key] = rest[key];
      delete rest[key];
    }
  }
  return [look, rest as Omit<P, keyof BlockLook>];
}

const oneOf = <T extends string>(list: readonly T[], value: unknown) =>
  list.includes(value as T) ? (value as T) : undefined;

const TONE_CLASSES: Record<BlockTone, string> = {
  surface: 'bg-site-surface text-site-text p-block',
  muted:
    'bg-[color-mix(in_oklab,var(--site-text)_6%,var(--site-bg))] text-site-text p-block',
  inset:
    'bg-[color-mix(in_oklab,var(--site-text)_8%,var(--site-bg))] text-site-text p-block',
  accent: 'bg-site-surface text-site-text p-block',
  band: 'bg-site-surface text-site-text p-block',
  notice: 'bg-site-surface text-site-text p-block',
  outline: 'border-site-border text-site-text border-2 bg-transparent p-block',
  plain: 'text-site-text bg-transparent',
};

/**
 * A block with its own surface is always a card, padded like one, whatever
 * its tone; tokens.css draws the fill.
 */
const SURFACE_CLASSES = 'bg-site-surface text-site-text p-block';

const ALIGN_CLASSES: Record<BlockAlign, string> = {
  start: 'items-stretch text-start',
  center: 'items-center text-center',
  end: 'items-end text-end',
};

const SHADOW_CLASSES: Record<BlockShadow, string> = {
  none: '',
  sm: 'shadow-sm',
  md: 'shadow-md',
  lg: 'shadow-lg',
};

/*
 * Hide on follows the page's own width, as the grid and item counts do
 * (GRID_BREAKPOINTS, 48rem and 64rem): the nearest `site-screen` container
 * is the SiteGrid, or the page's frame (`[data-site]`). So a phone preview
 * inside a wide editor hides what a phone hides (app#1189). Outside a page
 * frame nothing is hidden.
 */
const HIDE_CLASSES: Record<BlockScreen, string> = {
  phone: '@max-3xl/site-screen:hidden',
  tablet: '@3xl/site-screen:@max-5xl/site-screen:hidden',
  desktop: '@5xl/site-screen:hidden',
};

/** What the look puts on a block's element. */
export type LookProps = {
  className: string;
  style: CSSProperties;
  'data-block': string;
  'data-tone': BlockTone;
  'data-block-size': BlockScale;
  'data-radius': BlockRadius;
  'data-motion'?: BlockMotion;
  'data-items-entrance'?: 'one-by-one';
  'data-effect'?: BlockEffect;
  /** Set when the block catches the eye once (attention.ts). */
  'data-attention'?: 'shine' | 'wiggle';
  /** The colours this block sets for an Auto page's dark version (ui#324). */
  'data-dark-colors'?: string;
  /**
   * The section sets its own page, card or text colour, so the page's
   * heading colours (SiteTheme headingColor) leave its headings alone.
   */
  'data-own-colors'?: '';
  /** Set when the block picks its own shadow, which wins over the card style. */
  'data-shadow'?: BlockShadow;
  /** Set when the block has its own surface (see surface.ts). */
  'data-surface'?: SurfaceFill;
  'data-surface-own'?: 'true';
  'data-surface-shadow'?: 'sm' | 'md' | 'lg';
  /** Set when the block has its own background (see background.ts). */
  'data-background'?: BackgroundType;
  'data-pattern'?: BackgroundPattern;
  'data-background-move'?: 'true';
  /** Set when the block picks its own hover, which wins over the theme's. */
  'data-hover'?: SiteHover;
  'data-card-hover'?: SiteHover;
  'data-button-hover'?: SiteHover;
  'data-row-hover'?: SiteHover;
  'data-tap'?: SiteTap;
  /** The sheet or pop-up the block shows in (see overlay.ts). */
  'data-overlay'?: string;
  /** When the block shows, as "after answered" (see page-state.ts). */
  'data-show-when'?: string;
  /** The button style's fields set, as words (see button-style.ts). */
  'data-button-style'?: string;
  /** The text styles' fields set, as words (see section-text-style.ts). */
  'data-text-style'?: string;
  /** Set when the block has its own space above or below (see space.ts). */
  'data-space-top'?: '';
  'data-space-bottom'?: '';
  /** Set when the block has its own `highlightColor` (tokens.css). */
  'data-highlight-small'?: '';
  /** The key of the block's own custom style (see custom-style.ts). */
  'data-section-style'?: string;
};

/**
 * The class names, style and data attributes for a block's own element: a
 * "prop getter". Every block spreads these on its outermost element, which is
 * how one creator setting restyles any block the same way.
 *
 * Values a creator typed are checked: an unknown tone or size falls back to
 * the default, colours and fonts go through the theme's safety checks, and a
 * background keeps only known colour names and a checked picture address.
 *
 * @param name The block's id from the registry (see registry.ts), written as
 *   data-block so tests, analytics and the editor can find it.
 * @param defaults The block's own defaults, used where the creator set none.
 * @param page The page's colours (usePage().colors), which the shade of the
 *   block's own `highlightColor` for small words is worked out on.
 */
export function lookProps(
  name: string,
  look: BlockLook = {},
  defaults: BlockLook = {},
  className?: string,
  page?: PageSettings['colors']
): LookProps {
  const tone = oneOf(BLOCK_TONES, look.tone) ?? defaults.tone ?? 'surface';
  const size = oneOf(BLOCK_SCALES, look.size) ?? defaults.size ?? 'md';
  const radius = oneOf(BLOCK_RADII, look.radius) ?? defaults.radius ?? 'theme';
  const align = oneOf(BLOCK_ALIGNS, look.align) ?? defaults.align;
  const shadow = oneOf(BLOCK_SHADOWS, look.shadow) ?? defaults.shadow;
  const motion = oneOf(BLOCK_MOTIONS, look.motion) ?? defaults.motion;
  const items =
    oneOf(BLOCK_ITEM_ENTRANCES, look.itemEntrance) ?? defaults.itemEntrance;
  const effect = oneOf(BLOCK_EFFECTS, look.effect) ?? defaults.effect;
  const hover = oneOf(SITE_HOVERS, look.hover) ?? defaults.hover;
  const cardHover = oneOf(SITE_HOVERS, look.cardHover) ?? defaults.cardHover;
  const buttonHover =
    oneOf(SITE_HOVERS, look.buttonHover) ?? defaults.buttonHover;
  const rowHover = oneOf(SITE_HOVERS, look.rowHover) ?? defaults.rowHover;
  const tap = oneOf(SITE_TAPS, look.tap) ?? defaults.tap;
  const overlay = overlayName(look.overlay ?? defaults.overlay);
  const showWhen = showWhenMark(look.showWhen ?? defaults.showWhen);
  const hideOn = (look.hideOn ?? defaults.hideOn ?? []).filter((screen) =>
    BLOCK_SCREENS.includes(screen)
  );
  const { style: backgroundStyle, ...background } = backgroundProps(
    look.background ?? defaults.background
  );
  const { style: surfaceStyle, ...surface } = surfaceProps(
    look.surface ?? defaults.surface
  );
  const { style: spaceStyle, ...space } = spaceProps(
    look.space ?? defaults.space
  );
  const { style: buttonStyle, ...buttons } = buttonStyleProps(
    look.buttonStyle ?? defaults.buttonStyle
  );
  const { style: textStyle, ...texts } = sectionTextStyleProps(
    look.textStyles ?? defaults.textStyles
  );
  const { style: attentionStyle, ...attention } = attentionProps(
    look.attention ?? defaults.attention
  );
  const { style: darkStyle, keys: darkKeys } = sectionDarkStyle(
    look.colors ?? defaults.colors,
    look.darkColors ?? defaults.darkColors
  );
  const highlightColor = look.highlightColor ?? defaults.highlightColor;
  const highlight =
    typeof highlightColor === 'string' && isSafeColor(highlightColor)
      ? {
          '--site-highlight-color': highlightColor,
          ...highlightSmallStyle(highlightColor, page, {
            tone,
            colors: look.colors ?? defaults.colors,
            darkColors: look.darkColors ?? defaults.darkColors,
          }),
        }
      : undefined;
  // A shadow in the card's colour takes the place of the block's own.
  const ownShadow = surface['data-surface']
    ? (oneOf(BLOCK_SHADOWS, (look.surface ?? defaults.surface)?.shadow) ??
      shadow)
    : shadow;
  return {
    className: cn(
      'rounded-block font-[family-name:var(--site-font)]',
      surface['data-surface'] ? SURFACE_CLASSES : TONE_CLASSES[tone],
      align && ALIGN_CLASSES[align],
      shadow && ownShadow === shadow && SHADOW_CLASSES[shadow],
      hideOn.map((screen) => HIDE_CLASSES[screen]),
      className
    ),
    style: {
      ...siteThemeStyle({
        colors: look.colors ?? defaults.colors,
        font: look.font ?? defaults.font,
        // Headings in a block with its own font keep following it, as they
        // did before pages had a heading font.
        headingFont:
          look.headingFont ??
          defaults.headingFont ??
          look.font ??
          defaults.font,
      }),
      ...highlight,
      ...darkStyle,
      ...backgroundStyle,
      ...surfaceStyle,
      ...buttonStyle,
      ...textStyle,
      ...spaceStyle,
      ...attentionStyle,
    } as CSSProperties,
    'data-block': name,
    'data-tone': tone,
    'data-block-size': size,
    'data-radius': radius,
    ...(motion && motion !== 'none' ? { 'data-motion': motion } : {}),
    ...(items === 'one-by-one' ? { 'data-items-entrance': items } : {}),
    // An attention effect takes the place of the gentle movement.
    ...(effect && effect !== 'none' && !attention['data-attention']
      ? { 'data-effect': effect }
      : {}),
    ...attention,
    ...(ownShadow ? { 'data-shadow': ownShadow } : {}),
    ...surface,
    ...background,
    ...(hover ? { 'data-hover': hover } : {}),
    ...(cardHover ? { 'data-card-hover': cardHover } : {}),
    ...(buttonHover ? { 'data-button-hover': buttonHover } : {}),
    ...(rowHover ? { 'data-row-hover': rowHover } : {}),
    ...(tap && tap !== 'auto' ? { 'data-tap': tap } : {}),
    ...space,
    ...(overlay ? { 'data-overlay': overlay } : {}),
    ...(showWhen ? { 'data-show-when': showWhen } : {}),
    ...(darkKeys ? { 'data-dark-colors': darkKeys } : {}),
    ...(highlight ? { 'data-highlight-small': '' as const } : {}),
    ...(ownsColors(look.colors ?? defaults.colors) ||
    ownsColors(look.darkColors ?? defaults.darkColors)
      ? { 'data-own-colors': '' as const }
      : {}),
    ...customStyleAttributes(look.customCss ?? defaults.customCss, 'section'),
    ...buttons,
    ...texts,
  };
}

/**
 * Whether a section's colours change what its headings sit on or are
 * written in (its page, card or text colour), as a safe colour.
 */
function ownsColors(colors: SiteColors | undefined): boolean {
  return (['bg', 'surface', 'surface2', 'text'] as const).some((key) => {
    const value = colors?.[key];
    return typeof value === 'string' && isSafeColor(value);
  });
}

/**
 * One version of a section's look on an Auto page, for contrast checks and
 * an editor's preview of each (ui#324), as schemeTheme gives the page's:
 * for `dark`, its dark colours over its own; for `light`, its own. Run the
 * checks with the matching schemeTheme. Without dark colours the look comes
 * back as it is.
 */
export function schemeLook<T extends Pick<BlockLook, 'colors' | 'darkColors'>>(
  look: T,
  scheme: 'light' | 'dark'
): T {
  if (!('darkColors' in look)) return look;
  const { darkColors, ...version } = look;
  if (scheme === 'dark' && darkColors && Object.keys(darkColors).length) {
    return { ...version, colors: { ...look.colors, ...darkColors } } as T;
  }
  return version as T;
}

const isLookRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * A section's look and the block's defaults, with the page's section
 * defaults laid in as described above. Returns the same objects when the
 * page sets nothing, so a page without them draws exactly as before.
 */
export function withSectionDefaults(
  look: BlockLook,
  defaults: BlockLook | undefined,
  page: unknown
): { look: BlockLook; defaults: BlockLook | undefined } {
  if (!hasSectionDefaults(page)) return { look, defaults };
  const tone =
    BLOCK_TONES.find((value) => value === look.tone) ??
    defaults?.tone ??
    'surface';
  const fromPage: BlockLook = {};
  const shadow = BLOCK_SHADOWS.find((value) => value === page.shadow);
  if (shadow && tone !== 'plain') fromPage.shadow = shadow;
  if (isLookRecord(page.surface) && tone === 'surface' && !look.surface) {
    fromPage.surface = page.surface as BlockSurface;
  }
  const nextLook: BlockLook = { ...look };
  if (isLookRecord(page.buttonStyle)) {
    const own = look.buttonStyle ?? defaults?.buttonStyle;
    nextLook.buttonStyle = {
      ...(page.buttonStyle as ButtonStyle),
      ...(isLookRecord(own) ? given(own) : {}),
    };
  }
  return {
    look: nextLook,
    defaults: { ...defaults, ...fromPage },
  };
}
