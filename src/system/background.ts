import { cssImageUrl, type ImageSrc } from './image';
import { PLACE_ANCHORS } from './placement';
import { isSafeColor } from './theme';

/*
 * A block's own background, behind its words: a gradient, a faint pattern or
 * a picture. Part of the look every block shares (see look.ts), so any block
 * takes it without code of its own:
 *
 *   <BookingCard background={{ type: 'gradient', stops: ['accent', 'band'] }} />
 *
 * A creator never types CSS. Gradients and patterns are built from the
 * theme's colours by name, so they follow the theme and dark mode, and a
 * picture's address is checked before it reaches the page. Plain data and
 * plain functions only: the background is written as data attributes and CSS
 * variables, and tokens.css draws it.
 */

/** The theme colours a gradient can run through, by name. */
export const BACKGROUND_FILLS = [
  'bg',
  'surface',
  'surface2',
  'border',
  'accent',
  'band',
] as const;
export type BackgroundFill = (typeof BACKGROUND_FILLS)[number];

/** The faint patterns a block can carry. */
export const BACKGROUND_PATTERNS = [
  'lines',
  'rings',
  'dots',
  'grid',
  'waves',
  'stars',
] as const;
export type BackgroundPattern = (typeof BACKGROUND_PATTERNS)[number];

/** The theme colours a pattern can be drawn in, by name. */
export const BACKGROUND_INKS = [
  'text',
  'text2',
  'accent',
  'band',
  'border',
  'link',
] as const;
export type BackgroundInk = (typeof BACKGROUND_INKS)[number];

/** Which part of a picture stays in view when the block crops it. */
export const BACKGROUND_POSITIONS = [
  'center',
  'top',
  'bottom',
  'left',
  'right',
] as const;
export type BackgroundPosition = (typeof BACKGROUND_POSITIONS)[number];

/**
 * A gradient through two or three of the theme's colours. `angle` is in
 * degrees (135, from the top left, if left out). `move` lets it drift across
 * once, in under five seconds, never for visitors who ask their device for less motion.
 * `strength` is how much of each colour shows over the block's fill (the
 * page's colour, for the page), in percent: 100 if left out, and never less
 * than 10. A softer gradient keeps words readable on a strong colour, such
 * as the accent; backgroundIssues suggests one.
 */
export type GradientBackground = {
  type: 'gradient';
  stops: BackgroundFill[];
  angle?: number;
  move?: boolean;
  strength?: number;
};

/**
 * A faint pattern over the block's fill, in one of the theme's colours.
 * `opacity` is how strong the lines are, in percent: 12 if left out, and
 * never more than 30, so words on it stay readable. `stars` is small stars
 * joined by fainter lines, like constellations; with `move` they twinkle a
 * couple of times as the page opens, in under five seconds, never for
 * visitors who ask their device for less motion. `move` does nothing for
 * the other patterns.
 */
export type PatternBackground = {
  type: 'pattern';
  pattern: BackgroundPattern;
  color?: BackgroundInk;
  opacity?: number;
  move?: boolean;
};

/** The sides a picture's cover can fade from. */
export const PICTURE_SIDES = ['top', 'bottom', 'left', 'right'] as const;
export type PictureSide = (typeof PICTURE_SIDES)[number];

/**
 * A picture behind the words, cropped to fill the block, with a layer of the
 * block's own fill colour over it, its cover, so text stays readable.
 *
 * - `dim` is how strong the cover is, in percent: 80 if left out, from 0
 *   (the photo as it is) to 100 (only the fill shows).
 * - `fade` runs the cover as a gradient from one side: `fadeStrength`
 *   percent at that side (100 if left out), easing to `dim` at the other.
 *   Put the words' side under the stronger end.
 * - `blur` softens the picture by that many px, up to 24, drawn with CSS
 *   alone (backdrop-filter). Not in layers.
 *
 * Words have to be readable on any picture, so backgroundIssues measures
 * them against the weakest part of the cover over the darkest and lightest
 * picture there could be, and suggests a stronger cover when they fail; a
 * faint cover needs a dark or light page colour that holds on its own. The
 * picture is decoration only: one that says something belongs in a picture
 * block, with words for screen readers.
 */
export type ImageBackground = {
  type: 'image';
  src: ImageSrc;
  position?: BackgroundPosition;
  dim?: number;
  fade?: PictureSide;
  fadeStrength?: number;
  blur?: number;
};

/**
 * A picture background after cleaning: `dim` and `position` always set;
 * `fade` with its `fadeStrength`, and `blur`, only when they're used, so a
 * picture saved before them cleans to what it always did.
 */
export type CleanImageBackground = Required<
  Pick<ImageBackground, 'type' | 'src' | 'position' | 'dim'>
> & { fade?: PictureSide; fadeStrength?: number; blur?: number };

/**
 * Where a glow layer is brightest: a corner, the middle of an edge (the
 * shared placement names, with start and end so a right-to-left page
 * mirrors them), or the centre.
 */
export const GLOW_PLACES = [...PLACE_ANCHORS, 'center'] as const;
export type GlowPlace = (typeof GLOW_PLACES)[number];

/**
 * A soft glow in a layered background, fading out from where it's brightest.
 * `color` is a theme colour by name (the accent if left out); `ownColor` is
 * a colour of the creator's own in its place, checked like every colour.
 * `size` is how far it reaches, in percent of the width: 90 if left out,
 * 20 to 200. `strength` is in percent: 24 if left out, and never more than
 * 40, so words on it stay readable.
 */
export type GlowLayer = {
  type: 'glow';
  color?: BackgroundInk;
  ownColor?: string;
  corner?: GlowPlace;
  size?: number;
  strength?: number;
};

/** A pattern in a layered background, in a theme colour or its own. */
export type PatternLayer = PatternBackground & { ownColor?: string };

/**
 * A picture in a layered background. It takes no blur: a blur would soften
 * every layer behind the words.
 */
export type PictureLayer = Omit<ImageBackground, 'blur'>;

/** One layer of a layered background. */
export type BackgroundLayer =
  GlowLayer | PatternLayer | GradientBackground | PictureLayer;

/** The kinds of layer, for an editor's picker. */
export const LAYER_TYPES = ['glow', 'pattern', 'gradient', 'image'] as const;
export type LayerType = (typeof LAYER_TYPES)[number];

/**
 * Several backgrounds at once, such as faint dots over a glow from one
 * corner and another from the opposite one. The first layer is drawn at the
 * front, the last at the back, as in a design app's layer list. Up to six
 * layers, with at most one picture and one pattern of stars; a gradient
 * covers whatever is behind it. A gradient in a layer stays still.
 */
export type LayeredBackground = {
  type: 'layers';
  layers: BackgroundLayer[];
};

export type BlockBackground =
  GradientBackground | PatternBackground | ImageBackground | LayeredBackground;

/** The kinds of background, for an editor's picker. */
export const BACKGROUND_TYPES = [
  'gradient',
  'pattern',
  'image',
  'layers',
] as const;
export type BackgroundType = (typeof BACKGROUND_TYPES)[number];

/** A glow layer after cleaning: `ownColor` only when it's a safe colour. */
export type CleanGlowLayer = Required<Omit<GlowLayer, 'ownColor'>> & {
  ownColor?: string;
};
/** A pattern layer after cleaning. */
export type CleanPatternLayer = Required<PatternBackground> & {
  ownColor?: string;
};
/** A layer after cleaning: every field set and in range. */
export type CleanLayer =
  | CleanGlowLayer
  | CleanPatternLayer
  | Required<GradientBackground>
  | CleanImageBackground;

/** A layered background after cleaning: at least one usable layer. */
export type CleanLayeredBackground = { type: 'layers'; layers: CleanLayer[] };

/** A background after cleanBackground: every field set and in range. */
export type CleanBackground =
  | Required<GradientBackground>
  | Required<PatternBackground>
  | CleanImageBackground
  | CleanLayeredBackground;

export const DEFAULT_ANGLE = 135;
export const MIN_GRADIENT_STRENGTH = 10;
export const DEFAULT_PATTERN_OPACITY = 12;
export const MAX_PATTERN_OPACITY = 30;
export const DEFAULT_DIM = 80;
/**
 * The cover the app's lightest picture choice starts from (then made
 * stronger if words need it). Until ui#363 no cover could be fainter; now
 * one can go down to MIN_COVER.
 */
export const MIN_DIM = 50;
/** The faintest cover over a picture: none, the photo as it is. */
export const MIN_COVER = 0;
export const DEFAULT_FADE_STRENGTH = 100;
/** The most a picture can be blurred, in px. */
export const MAX_BLUR = 24;
export const MAX_LAYERS = 6;
export const DEFAULT_GLOW_SIZE = 90;
export const MIN_GLOW_SIZE = 20;
export const MAX_GLOW_SIZE = 200;

/** The --site-* variable behind each colour name. */
const SITE_VARS: Record<BackgroundFill | BackgroundInk, string> = {
  bg: '--site-bg',
  surface: '--site-surface',
  surface2: '--site-surface-2',
  border: '--site-border',
  accent: '--site-accent',
  band: '--site-band',
  text: '--site-text',
  text2: '--site-text-2',
  link: '--site-link',
};

const oneOf = <T extends string>(list: readonly T[], value: unknown) =>
  list.includes(value as T) ? (value as T) : undefined;

/** A whole number between low and high, or the fallback for anything else. */
function within(value: unknown, low: number, high: number, fallback: number) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.round(Math.min(high, Math.max(low, value)));
}

/**
 * A background with every value checked: unknown names dropped, numbers kept
 * in range and defaults filled in. Null when nothing usable is left, such as
 * a gradient with fewer than two known colours or an unsafe picture.
 */
export function cleanBackground(
  background: BlockBackground | null | undefined
): CleanBackground | null {
  if (!background || typeof background !== 'object') return null;
  if (background.type === 'layers') return cleanLayers(background.layers);
  return cleanOne(background);
}

/** One plain background (not layers), cleaned as cleanBackground says. */
function cleanOne(
  background: Exclude<BlockBackground, LayeredBackground>
): Exclude<CleanBackground, CleanLayeredBackground> | null {
  if (background.type === 'gradient') {
    const stops = (Array.isArray(background.stops) ? background.stops : [])
      .map((stop) => oneOf(BACKGROUND_FILLS, stop))
      .filter((stop): stop is BackgroundFill => !!stop)
      .slice(0, 3);
    if (stops.length < 2) return null;
    return {
      type: 'gradient',
      stops,
      angle: within(background.angle, 0, 360, DEFAULT_ANGLE),
      move: background.move === true,
      strength: within(background.strength, MIN_GRADIENT_STRENGTH, 100, 100),
    };
  }
  if (background.type === 'pattern') {
    const pattern = oneOf(BACKGROUND_PATTERNS, background.pattern);
    if (!pattern) return null;
    return {
      type: 'pattern',
      pattern,
      color: oneOf(BACKGROUND_INKS, background.color) ?? 'accent',
      opacity: within(
        background.opacity,
        1,
        MAX_PATTERN_OPACITY,
        DEFAULT_PATTERN_OPACITY
      ),
      move: pattern === 'stars' && background.move === true,
    };
  }
  if (background.type === 'image') {
    if (!cssImageUrl(background.src)) return null;
    const fade = oneOf(PICTURE_SIDES, background.fade);
    const blur = within(background.blur, 0, MAX_BLUR, 0);
    return {
      type: 'image',
      src: background.src,
      position: oneOf(BACKGROUND_POSITIONS, background.position) ?? 'center',
      dim: within(background.dim, MIN_COVER, 100, DEFAULT_DIM),
      ...(fade
        ? {
            fade,
            fadeStrength: within(
              background.fadeStrength,
              MIN_COVER,
              100,
              DEFAULT_FADE_STRENGTH
            ),
          }
        : {}),
      ...(blur > 0 ? { blur } : {}),
    };
  }
  return null;
}

/* ---------- Layers ---------- */

/** A creator's own colour, trimmed, when it's one isSafeColor lets through. */
function ownColor(value: unknown): string | undefined {
  return typeof value === 'string' && isSafeColor(value)
    ? value.trim()
    : undefined;
}

/** One layer with every value checked, or null when nothing usable is left. */
function cleanLayer(layer: BackgroundLayer): CleanLayer | null {
  if (!layer || typeof layer !== 'object') return null;
  if (layer.type === 'glow') {
    const own = ownColor(layer.ownColor);
    return {
      type: 'glow',
      color: oneOf(BACKGROUND_INKS, layer.color) ?? 'accent',
      ...(own ? { ownColor: own } : {}),
      corner: oneOf(GLOW_PLACES, layer.corner) ?? 'top',
      size: within(layer.size, MIN_GLOW_SIZE, MAX_GLOW_SIZE, DEFAULT_GLOW_SIZE),
      strength: within(
        layer.strength,
        1,
        MAX_GLOW_STRENGTH,
        DEFAULT_GLOW_STRENGTH
      ),
    };
  }
  if (layer.type === 'gradient') {
    const clean = cleanOne(layer) as Required<GradientBackground> | null;
    return clean ? { ...clean, move: false } : null;
  }
  if (layer.type === 'pattern') {
    const clean = cleanOne(layer) as Required<PatternBackground> | null;
    const own = ownColor(layer.ownColor);
    return clean ? { ...clean, ...(own ? { ownColor: own } : {}) } : null;
  }
  if (layer.type === 'image') {
    // A blur saved on a layer anyway is left out (see PictureLayer).
    const clean = cleanOne(layer) as CleanImageBackground | null;
    if (!clean) return null;
    const kept = { ...clean };
    delete kept.blur;
    return kept;
  }
  return null;
}

/**
 * A layered background with every layer checked: unknown layers dropped,
 * then at most six kept, with only the first picture and the first pattern
 * of stars. Null when no layer is left.
 */
function cleanLayers(layers: unknown): CleanLayeredBackground | null {
  if (!Array.isArray(layers)) return null;
  const kept: CleanLayer[] = [];
  for (const layer of layers as BackgroundLayer[]) {
    if (kept.length === MAX_LAYERS) break;
    const clean = cleanLayer(layer);
    if (!clean) continue;
    if (clean.type === 'image' && kept.some((one) => one.type === 'image'))
      continue;
    if (
      clean.type === 'pattern' &&
      clean.pattern === 'stars' &&
      kept.some((one) => one.type === 'pattern' && one.pattern === 'stars')
    )
      continue;
    kept.push(clean);
  }
  return kept.length ? { type: 'layers', layers: kept } : null;
}

/** Each glow place as a CSS position; start and end follow the page's direction. */
const GLOW_AT: Record<GlowPlace, string> = {
  'top-start': 'var(--layer-start, 0%) 0%',
  top: '50% 0%',
  'top-end': 'var(--layer-end, 100%) 0%',
  start: 'var(--layer-start, 0%) 50%',
  end: 'var(--layer-end, 100%) 50%',
  'bottom-start': 'var(--layer-start, 0%) 100%',
  bottom: '50% 100%',
  'bottom-end': 'var(--layer-end, 100%) 100%',
  center: '50% 50%',
};

/** One CSS background layer: its image and how it's sized and placed. */
type CssLayer = {
  image: string;
  size: string;
  position: string;
  repeat: string;
  picture?: true;
};

/** Which way the cover's gradient runs, from the side it fades from. */
const FADE_TO: Record<PictureSide, string> = {
  top: 'to bottom',
  bottom: 'to top',
  left: 'to right',
  right: 'to left',
};

/**
 * The cover over a picture, as a CSS image in `fill`: one colour, or a fade
 * from `fadeStrength` at its side to `dim` at the other.
 */
function coverCss(clean: CleanImageBackground, fill: string) {
  const dim = `color-mix(in oklab, var(${fill}) ${clean.dim}%, transparent)`;
  if (!clean.fade) return `linear-gradient(${dim}, ${dim})`;
  const side = `color-mix(in oklab, var(${fill}) ${clean.fadeStrength ?? DEFAULT_FADE_STRENGTH}%, transparent)`;
  return `linear-gradient(${FADE_TO[clean.fade]}, ${side}, ${dim})`;
}

/**
 * The weakest cover anywhere on a picture, in percent: its dim, or the
 * fainter end of its fade. Words may sit anywhere, so contrast is measured
 * there.
 */
export function weakestCover(clean: CleanImageBackground) {
  return clean.fade
    ? Math.min(clean.dim, clean.fadeStrength ?? DEFAULT_FADE_STRENGTH)
    : clean.dim;
}

/** A colour name's theme variable, or the creator's own colour. */
const inkOf = (layer: { color: BackgroundInk; ownColor?: string }) =>
  layer.ownColor ?? `var(${SITE_VARS[layer.color]})`;

/** The CSS layers for a pattern, in `ink`; stars are drawn apart (::before). */
function patternLayers(pattern: BackgroundPattern, ink: string): CssLayer[] {
  const tile = (image: string, size = 'auto', position = '0 0') => ({
    image,
    size,
    position,
    repeat: 'repeat',
  });
  switch (pattern) {
    case 'lines':
      return [
        tile(
          `repeating-linear-gradient(135deg, ${ink} 0 1px, transparent 1px 10px)`
        ),
      ];
    case 'rings':
      return [
        tile(
          `repeating-radial-gradient(circle at 100% 0%, ${ink} 0 1px, transparent 1px 14px)`
        ),
      ];
    case 'dots':
      return [
        tile(`radial-gradient(${ink} 1.5px, transparent 1.75px)`, '16px 16px'),
      ];
    case 'grid':
      return [
        tile(`linear-gradient(${ink} 1px, transparent 1px)`, '20px 20px'),
        tile(
          `linear-gradient(90deg, ${ink} 1px, transparent 1px)`,
          '20px 20px'
        ),
      ];
    case 'waves':
      return [
        tile(
          `radial-gradient(circle at 50% 100%, transparent 7px, ${ink} 7px 8px, transparent 8px)`,
          '24px 12px'
        ),
        tile(
          `radial-gradient(circle at 50% 0%, transparent 7px, ${ink} 7px 8px, transparent 8px)`,
          '24px 12px',
          '12px 12px'
        ),
      ];
    case 'stars':
      return [];
  }
}

/** A layered background drawn as CSS, front first; `fill` is the colour under it. */
function layersCss(clean: CleanLayeredBackground, fill: string) {
  const css: CssLayer[] = [];
  let stars: Required<PatternBackground> | CleanPatternLayer | undefined;
  for (const layer of clean.layers) {
    if (layer.type === 'glow') {
      const height = Math.round((layer.size * 2) / 3);
      css.push({
        image: `radial-gradient(ellipse ${layer.size}% ${height}% at ${GLOW_AT[layer.corner]}, color-mix(in oklab, ${inkOf(layer)} ${layer.strength}%, transparent), transparent 70%)`,
        size: 'auto',
        position: '0 0',
        repeat: 'no-repeat',
      });
    } else if (layer.type === 'pattern') {
      const ink = `color-mix(in oklab, ${inkOf(layer)} ${layer.opacity}%, transparent)`;
      if (layer.pattern === 'stars') stars = layer;
      css.push(...patternLayers(layer.pattern, ink));
    } else if (layer.type === 'gradient') {
      css.push({
        image: gradientCss(layer, fill),
        size: 'auto',
        position: '0 0',
        repeat: 'no-repeat',
      });
    } else {
      css.push(
        {
          image: coverCss(layer, fill),
          size: 'auto',
          position: '0 0',
          repeat: 'no-repeat',
        },
        {
          image: cssImageUrl(layer.src)!,
          size: 'cover',
          position: layer.position,
          repeat: 'no-repeat',
          picture: true,
        }
      );
    }
  }
  const list = (pick: (layer: CssLayer) => string) =>
    css.length ? css.map(pick).join(', ') : 'none';
  return {
    images: list((layer) => layer.image),
    sizes: list((layer) => layer.size),
    positions: list((layer) => layer.position),
    repeats: list((layer) => layer.repeat),
    attachments: list((layer) =>
      layer.picture ? 'var(--page-picture-attach, scroll)' : 'scroll'
    ),
    stars: stars
      ? {
          ink: `color-mix(in oklab, ${inkOf(stars)} ${stars.opacity}%, transparent)`,
          move: stars.move,
        }
      : undefined,
  };
}

/** What a background puts on a block's element. */
export type BackgroundProps = {
  style: Record<`--${string}`, string>;
  'data-background'?: BackgroundType;
  'data-pattern'?: BackgroundPattern;
  'data-background-move'?: 'true';
  /** The side a picture's cover fades from; tokens.css draws --block-cover. */
  'data-picture-fade'?: PictureSide;
  /** A blurred picture: Block adds the layer that blurs it (--block-blur). */
  'data-picture-blur'?: '';
};

/**
 * A clean gradient as CSS: each colour by its theme variable, mixed into
 * `fill` when the gradient is softer than full strength.
 */
function gradientCss(clean: Required<GradientBackground>, fill: string) {
  const stops = clean.stops.map((stop) =>
    clean.strength < 100
      ? `color-mix(in oklab, var(${SITE_VARS[stop]}) ${clean.strength}%, var(${fill}))`
      : `var(${SITE_VARS[stop]})`
  );
  return `linear-gradient(${clean.angle}deg, ${stops.join(', ')})`;
}

/**
 * The data attributes and CSS variables that draw a background (see
 * tokens.css). Every value is a theme variable, a number or a checked
 * address, never text a creator typed.
 */
export function backgroundProps(
  background: BlockBackground | null | undefined
): BackgroundProps {
  const clean = cleanBackground(background);
  if (!clean) return { style: {} };
  if (clean.type === 'layers') {
    const css = layersCss(clean, '--block-fill');
    return {
      style: {
        '--block-layers': css.images,
        '--block-layers-size': css.sizes,
        '--block-layers-position': css.positions,
        '--block-layers-repeat': css.repeats,
        ...(css.stars ? { '--block-ink': css.stars.ink } : {}),
      },
      'data-background': 'layers',
      ...(css.stars ? { 'data-pattern': 'stars' as const } : {}),
      ...(css.stars?.move ? { 'data-background-move': 'true' as const } : {}),
    };
  }
  if (clean.type === 'gradient') {
    return {
      style: {
        '--block-gradient': gradientCss(clean, '--block-fill'),
      },
      'data-background': 'gradient',
      ...(clean.move ? { 'data-background-move': 'true' as const } : {}),
    };
  }
  if (clean.type === 'pattern') {
    return {
      style: {
        '--block-ink': `color-mix(in oklab, var(${SITE_VARS[clean.color]}) ${clean.opacity}%, transparent)`,
      },
      'data-background': 'pattern',
      'data-pattern': clean.pattern,
      ...(clean.move ? { 'data-background-move': 'true' as const } : {}),
    };
  }
  return {
    style: {
      '--block-picture': cssImageUrl(clean.src)!,
      '--block-picture-position': clean.position,
      '--block-dim': `${clean.dim}%`,
      ...(clean.fade
        ? { '--block-cover': coverCss(clean, '--block-fill') }
        : {}),
      ...(clean.blur ? { '--block-blur': `${clean.blur}px` } : {}),
    },
    'data-background': 'image',
    ...(clean.fade ? { 'data-picture-fade': clean.fade } : {}),
    ...(clean.blur ? { 'data-picture-blur': '' as const } : {}),
  };
}

/* ---------- The page's background ---------- */

/** Where a glow comes from. */
export const BACKGROUND_CORNERS = [
  'top-left',
  'top',
  'top-right',
  'bottom-left',
  'bottom-right',
] as const;
export type BackgroundCorner = (typeof BACKGROUND_CORNERS)[number];

/** The theme colours a glow can be, by name. */
export const GLOW_INKS = ['accent', 'band', 'link'] as const;
export type GlowInk = (typeof GLOW_INKS)[number];

/**
 * A soft glow of one of the theme's colours from a corner of the page,
 * fading into the page's own colour. `strength` is in percent: 24 if left
 * out, and never more than 40, so words on it stay readable.
 */
export type GlowBackground = {
  type: 'glow';
  corner?: BackgroundCorner;
  color?: GlowInk;
  strength?: number;
};

/**
 * The page's own background, behind every block (SiteTheme.background):
 * a glow from a corner, or any block background (a gradient, a faint pattern,
 * a dimmed picture, or several of these and glows in layers), laid over the
 * page's colour. Plain is no background.
 */
export type PageBackground = BlockBackground | GlowBackground;

/** The kinds of page background, for an editor's picker. */
export const PAGE_BACKGROUND_TYPES = [
  'glow',
  'gradient',
  'pattern',
  'image',
  'layers',
] as const;
export type PageBackgroundType = (typeof PAGE_BACKGROUND_TYPES)[number];

export type CleanPageBackground = CleanBackground | Required<GlowBackground>;

export const DEFAULT_GLOW_STRENGTH = 24;
export const MAX_GLOW_STRENGTH = 40;

/** Each corner as a CSS position, for the glow's radial gradient. */
const CORNER_AT: Record<BackgroundCorner, string> = {
  'top-left': '0% 0%',
  top: '50% 0%',
  'top-right': '100% 0%',
  'bottom-left': '0% 100%',
  'bottom-right': '100% 100%',
};

/**
 * A page background with every value checked, as cleanBackground does for a
 * block's. Null for plain, or when nothing usable is left.
 */
export function cleanPageBackground(
  background: PageBackground | null | undefined
): CleanPageBackground | null {
  if (!background || typeof background !== 'object') return null;
  if (background.type === 'glow') {
    return {
      type: 'glow',
      corner: oneOf(BACKGROUND_CORNERS, background.corner) ?? 'top',
      color: oneOf(GLOW_INKS, background.color) ?? 'accent',
      strength: within(
        background.strength,
        1,
        MAX_GLOW_STRENGTH,
        DEFAULT_GLOW_STRENGTH
      ),
    };
  }
  return cleanBackground(background);
}

/** What a page background puts on the page's root (CreatorTheme). */
export type PageBackgroundProps = {
  style: Record<`--${string}`, string>;
  'data-page-background'?: PageBackgroundType;
  'data-page-pattern'?: BackgroundPattern;
  'data-page-background-move'?: 'true';
  /** The side the page picture's cover fades from (--page-cover). */
  'data-page-picture-fade'?: PictureSide;
  /** A blurred page picture, drawn by a layer of its own (--page-blur). */
  'data-page-picture-blur'?: '';
};

/**
 * The data attributes and CSS variables that draw the page's background
 * (see tokens.css), on the element that carries data-site. Every value is a
 * theme variable, a number or a checked address, never text a creator typed.
 * Its own --page-* variables, so blocks inside never pick them up.
 */
export function pageBackgroundProps(
  background: PageBackground | null | undefined
): PageBackgroundProps {
  const clean = cleanPageBackground(background);
  if (!clean) return { style: {} };
  if (clean.type === 'layers') {
    const css = layersCss(clean, '--site-bg');
    return {
      style: {
        '--page-layers': css.images,
        '--page-layers-size': css.sizes,
        '--page-layers-position': css.positions,
        '--page-layers-repeat': css.repeats,
        '--page-layers-attachment': css.attachments,
        ...(css.stars ? { '--page-ink': css.stars.ink } : {}),
      },
      'data-page-background': 'layers',
      ...(css.stars ? { 'data-page-pattern': 'stars' as const } : {}),
      ...(css.stars?.move
        ? { 'data-page-background-move': 'true' as const }
        : {}),
    };
  }
  if (clean.type === 'glow') {
    return {
      style: {
        '--page-glow-at': CORNER_AT[clean.corner],
        '--page-glow': `color-mix(in oklab, var(${SITE_VARS[clean.color]}) ${clean.strength}%, transparent)`,
      },
      'data-page-background': 'glow',
    };
  }
  if (clean.type === 'gradient') {
    return {
      style: {
        '--page-gradient': gradientCss(clean, '--site-bg'),
      },
      'data-page-background': 'gradient',
      ...(clean.move ? { 'data-page-background-move': 'true' as const } : {}),
    };
  }
  if (clean.type === 'pattern') {
    return {
      style: {
        '--page-ink': `color-mix(in oklab, var(${SITE_VARS[clean.color]}) ${clean.opacity}%, transparent)`,
      },
      'data-page-background': 'pattern',
      'data-page-pattern': clean.pattern,
      ...(clean.move ? { 'data-page-background-move': 'true' as const } : {}),
    };
  }
  return {
    style: {
      '--page-picture': cssImageUrl(clean.src)!,
      '--page-picture-position': clean.position,
      '--page-dim': `${clean.dim}%`,
      ...(clean.fade ? { '--page-cover': coverCss(clean, '--site-bg') } : {}),
      ...(clean.blur ? { '--page-blur': `${clean.blur}px` } : {}),
    },
    'data-page-background': 'image',
    ...(clean.fade ? { 'data-page-picture-fade': clean.fade } : {}),
    ...(clean.blur ? { 'data-page-picture-blur': '' as const } : {}),
  };
}
