import {
  cleanBackground,
  cleanPageBackground,
  MIN_GRADIENT_STRENGTH,
  weakestCover,
  type BackgroundFill,
  type BackgroundPattern,
  type BackgroundInk,
  type BlockBackground,
  type CleanImageBackground,
  type CleanVideoBackground,
  type CleanLayer,
  type CleanLayeredBackground,
  type PageBackground,
} from './background';
import type { BlockLook } from './look';
import { nameTint, type NameLook } from './name-style';
import { isSafeColor } from './safe-color';
import { schemeTheme } from './scheme-theme';
import type { SiteColors, SiteTheme } from './theme';

/*
 * Contrast checks for a creator's own colours. isSafeColor only says a colour
 * is a plain value; these say whether text on it can be read, by WCAG 2.2 AA:
 * 4.5:1 for text, 3:1 for buttons and other controls against the page.
 *
 * A theme with scheme 'auto' has a light and a dark version, and each check
 * looks at both: an issue in the dark version says "in dark mode" and has
 * `inDark: true`.
 */

/**
 * Runs a check on each version of a theme: once for light or dark, twice
 * for 'auto', with the dark version's issues marked.
 */
function inBoth<T extends { label: string }>(
  theme: SiteTheme,
  check: (version: SiteTheme) => T[]
): (T & { inDark?: true })[] {
  if (theme.scheme !== 'auto') return check(theme);
  return [
    ...check(schemeTheme(theme, 'light')),
    ...check(schemeTheme(theme, 'dark')).map((issue) => ({
      ...issue,
      label: `${issue.label} in dark mode`,
      inDark: true as const,
    })),
  ];
}

type ColorKey = keyof SiteColors;
type Rgba = { r: number; g: number; b: number; a: number };

/**
 * The colours each scheme starts from, as in tokens.css. A creator's colours
 * are laid over these, as CreatorTheme does. A test keeps the two in step.
 */
export const SCHEME_COLORS: Record<'light' | 'dark', Required<SiteColors>> = {
  light: {
    bg: '#ffffff',
    surface: '#fff4ec',
    surface2: '#ffe6d4',
    border: '#f1dfd2',
    text: '#1a1325',
    text2: '#4b4458',
    link: '#9a3412',
    accent: '#c2410c',
    onAccent: '#ffffff',
    band: '#c2410c',
    onBand: '#ffffff',
  },
  dark: {
    bg: '#0f1020',
    surface: '#1b1c33',
    surface2: '#2a2b4a',
    border: '#23244a',
    text: '#f4f4f8',
    text2: '#c2c3d8',
    link: '#ffb27a',
    accent: '#ff8a3d',
    onAccent: '#0f1020',
    band: '#ff8a3d',
    onBand: '#0f1020',
  },
};

/** Text needs 4.5:1; buttons and other controls need 3:1 against the page. */
export const TEXT_CONTRAST = 4.5;
export const CONTROL_CONTRAST = 3;
/** Large words, such as a section's title, need 3:1 (WCAG 1.4.3). */
export const LARGE_TEXT_CONTRAST = 3;

/** The pairs the blocks draw, foreground on background. */
const PAIRS: readonly {
  fg: ColorKey;
  bg: ColorKey;
  needed: number;
  label: string;
}[] = [
  { fg: 'text', bg: 'bg', needed: TEXT_CONTRAST, label: 'Text on the page' },
  { fg: 'text', bg: 'surface', needed: TEXT_CONTRAST, label: 'Text on cards' },
  {
    fg: 'text',
    bg: 'surface2',
    needed: TEXT_CONTRAST,
    label: 'Text on chips and inner panels',
  },
  {
    fg: 'text2',
    bg: 'bg',
    needed: TEXT_CONTRAST,
    label: 'Softer text on the page',
  },
  {
    fg: 'text2',
    bg: 'surface',
    needed: TEXT_CONTRAST,
    label: 'Softer text on cards',
  },
  { fg: 'link', bg: 'bg', needed: TEXT_CONTRAST, label: 'Links on the page' },
  { fg: 'link', bg: 'surface', needed: TEXT_CONTRAST, label: 'Links on cards' },
  {
    fg: 'onAccent',
    bg: 'accent',
    needed: TEXT_CONTRAST,
    label: 'Button text on the accent colour',
  },
  {
    fg: 'onBand',
    bg: 'band',
    needed: TEXT_CONTRAST,
    label: 'Text on the band colour',
  },
  {
    fg: 'accent',
    bg: 'bg',
    needed: CONTROL_CONTRAST,
    label: 'Buttons against the page',
  },
  {
    fg: 'accent',
    bg: 'surface',
    needed: CONTROL_CONTRAST,
    label: 'Buttons against cards',
  },
];

/** One pair of a theme's colours that's too faint to read. */
export type ContrastIssue = {
  /** What the pair is, in words a creator understands. */
  label: string;
  foreground: ColorKey;
  background: ColorKey;
  /** The pair's contrast now, to two decimals, such as 2.81. */
  ratio: number;
  /** What it needs: 4.5 for text, 3 for buttons. */
  needed: number;
  /** The colour to change: the one the creator chose, foreground first. */
  change: ColorKey;
  /** A nearby colour for `change`, same hue, that passes (#rrggbb). */
  suggestion: string;
  /**
   * For scheme 'auto': the issue is in the dark version, so `change` is a
   * key of darkColors.
   */
  inDark?: true;
};

/**
 * The pairs in a creator's theme that fail WCAG 2.2 AA, each with a nearby
 * colour that passes, for the theme editor to suggest. Empty when every pair
 * can be read. Colours that aren't plain values are ignored, as in
 * CreatorTheme, so the scheme's own colour is checked in their place.
 */
export function contrastIssues(theme: SiteTheme = {}): ContrastIssue[] {
  return inBoth(theme, oneContrastIssues);
}

function oneContrastIssues(
  theme: SiteTheme,
  /** The keys a fix may change; left out, every colour the theme sets. */
  changeable?: ReadonlySet<ColorKey>
): ContrastIssue[] {
  const scheme = theme.scheme === 'dark' ? 'dark' : 'light';
  const chosen = new Set<ColorKey>();
  const colors: Record<ColorKey, Rgba> = {} as Record<ColorKey, Rgba>;
  for (const key of Object.keys(SCHEME_COLORS[scheme]) as ColorKey[]) {
    const own = theme.colors?.[key];
    const parsed =
      typeof own === 'string' && isSafeColor(own) ? parseColor(own) : null;
    if (parsed && (!changeable || changeable.has(key))) chosen.add(key);
    colors[key] = parsed ?? (parseColor(SCHEME_COLORS[scheme][key]) as Rgba);
  }
  // A see-through colour is seen over the page, and the page over white or
  // near-black, as the browser draws it.
  const base = scheme === 'dark' ? { r: 0, g: 0, b: 0, a: 1 } : WHITE;
  const page = over(colors.bg, base);

  const issues: ContrastIssue[] = [];
  for (const { fg, bg, needed, label } of PAIRS) {
    const back = bg === 'bg' ? page : over(colors[bg], page);
    const front = over(colors[fg], back);
    const ratio = contrast(front, back);
    if (ratio >= needed) continue;
    const change = chosen.has(fg) || !chosen.has(bg) ? fg : bg;
    const suggestion =
      change === fg
        ? nearestPassing(front, back, needed)
        : nearestPassing(back, front, needed);
    issues.push({
      label,
      foreground: fg,
      background: bg,
      ratio: Math.floor(ratio * 100) / 100,
      needed,
      change,
      suggestion,
    });
  }
  return issues;
}

/**
 * The pairs a section's own colours (BlockLook.colors and darkColors,
 * ui#324) make too faint to read on this page, each with a nearby colour
 * that passes. A section's colours are laid over the page's, as on the page,
 * and only pairs with at least one of the section's own colours are kept:
 * the page's own pairs are contrastIssues'. On an Auto page the dark version
 * is checked too: there the section's light colours stay unless it has dark
 * ones, which is just the case this catches, and an issue there has
 * `inDark: true` and a key of darkColors to change. A section with no
 * colours of its own has no issues.
 */
export function sectionContrastIssues(
  theme: SiteTheme = {},
  look: Pick<BlockLook, 'colors' | 'darkColors'> = {}
): ContrastIssue[] {
  const check = (version: SiteTheme, own: SiteColors) => {
    const keys = new Set(
      (Object.keys(own) as ColorKey[]).filter((key) => {
        const value = own[key];
        return typeof value === 'string' && isSafeColor(value);
      })
    );
    if (!keys.size) return [];
    const colors: SiteColors = { ...version.colors };
    for (const key of keys) colors[key] = own[key];
    return oneContrastIssues({ ...version, colors }, keys).filter(
      (issue) => keys.has(issue.foreground) || keys.has(issue.background)
    );
  };
  const light = look.colors ?? {};
  if (theme.scheme !== 'auto') return check(theme, light);
  return [
    ...check(schemeTheme(theme, 'light'), light),
    ...check(schemeTheme(theme, 'dark'), {
      ...light,
      ...look.darkColors,
    }).map((issue) => ({
      ...issue,
      label: `${issue.label} in dark mode`,
      inDark: true as const,
    })),
  ];
}

/**
 * The theme with each faint pair changed to its suggestion, one at a time,
 * until every pair can be read: what an editor's "Fix all" would save. A
 * colour the creator chose changes only as far as it must.
 */
export function fixContrast(theme: SiteTheme = {}): SiteTheme {
  if (theme.scheme === 'auto') {
    // Each version on its own, then back together.
    const light = fixContrast(schemeTheme(theme, 'light'));
    const dark = fixContrast(schemeTheme(theme, 'dark'));
    return { ...theme, colors: light.colors, darkColors: dark.colors };
  }
  let fixed: SiteTheme = { ...theme, colors: { ...theme.colors } };
  // Each step fixes one pair; a change can't undo an earlier one more than a
  // few times, so this always ends.
  for (let step = 0; step < 20; step++) {
    const [issue] = contrastIssues(fixed);
    if (!issue) break;
    fixed = {
      ...fixed,
      colors: { ...fixed.colors, [issue.change]: issue.suggestion },
    };
  }
  return fixed;
}

/**
 * The WCAG contrast ratio of two plain colours, from 1 to 21, or null when
 * either isn't one. A see-through foreground is laid over the background.
 */
export function contrastRatio(foreground: string, background: string) {
  const fg = isSafeColor(foreground) ? parseColor(foreground) : null;
  const bg = isSafeColor(background) ? parseColor(background) : null;
  if (!fg || !bg) return null;
  const back = over(bg, WHITE);
  return contrast(over(fg, back), back);
}

/**
 * `color` as #rrggbb, moved in lightness (same hue) only as far as it must
 * to reach `needed` against `against`: an icon in its own colour on its
 * tile, say. Null when either isn't a plain colour.
 */
export function readableOn(
  color: string,
  against: string,
  needed: number
): string | null {
  const fg = isSafeColor(color) ? parseColor(color) : null;
  const bg = isSafeColor(against) ? parseColor(against) : null;
  if (!fg || !bg) return null;
  const back = over(bg, WHITE);
  const front = over(fg, back);
  return contrast(front, back) >= needed
    ? toHex(front)
    : nearestPassing(front, back, needed);
}

/**
 * A plain colour as #rrggbb, for a player that takes its colour as hex, or
 * null when it isn't one. A see-through colour is read as if over white.
 */
export function colorHex(value: string): string | null {
  const color = isSafeColor(value) ? parseColor(value) : null;
  return color ? toHex(over(color, WHITE)) : null;
}

/* ---------- A block's own background ---------- */

/** One way a block's background makes its words hard to read. */
export type BackgroundIssue = {
  /** What can't be read, in words a creator understands. */
  label: string;
  /** The contrast at its worst, to two decimals. */
  ratio: number;
  /** What it needs: 4.5, as for any text. */
  needed: number;
  /**
   * The background changed only as far as it must to pass, where a change
   * can: a stronger layer over a picture, or a fainter pattern. A gradient's
   * colours are the creator's to pick again.
   */
  suggestion?: BlockBackground;
  /** For scheme 'auto': the issue is in the dark version. */
  inDark?: true;
};

const FILL_NAMES: Record<BackgroundFill, string> = {
  bg: 'page',
  surface: 'card',
  surface2: 'panel',
  border: 'line',
  accent: 'accent',
  band: 'band',
};

/** The notice tone's colours, as in tokens.css. A theme doesn't change them. */
const NOTICE = { fill: '#fff4dc', text: '#3d2a00' };

type BlockPalette = {
  /** The tone's fill: the colour behind the words, and over a picture. */
  fill: Rgba;
  /** The block's text colours, each with a name for the creator. */
  texts: [string, Rgba][];
  /** A theme colour as it reads inside the block's tone. */
  color: (key: BackgroundFill | BackgroundInk | 'onAccent') => Rgba;
};

/** `share` of `top` laid over `under`. */
const mix = (top: Rgba, share: number, under: Rgba) =>
  over({ ...top, a: share }, under);

/**
 * The colours inside a block: the scheme's, the creator's theme over them,
 * the block's own colours over those, then swapped by the tone as tokens.css
 * swaps them. Every colour is opaque, laid over the page.
 */
function blockPalette(
  theme: SiteTheme,
  look: Pick<BlockLook, 'tone' | 'colors'>
): BlockPalette {
  const scheme = theme.scheme === 'dark' ? 'dark' : 'light';
  const base = scheme === 'dark' ? { r: 0, g: 0, b: 0, a: 1 } : WHITE;
  const read = (value: unknown) =>
    typeof value === 'string' && isSafeColor(value) ? parseColor(value) : null;
  const raw = {} as Record<ColorKey, Rgba>;
  for (const key of Object.keys(SCHEME_COLORS[scheme]) as ColorKey[]) {
    raw[key] =
      read(look.colors?.[key]) ??
      read(theme.colors?.[key]) ??
      (parseColor(SCHEME_COLORS[scheme][key]) as Rgba);
  }
  const page = over(raw.bg, base);
  const c = {} as Record<ColorKey, Rgba>;
  for (const key of Object.keys(raw) as ColorKey[]) {
    c[key] = key === 'bg' ? page : over(raw[key], page);
  }
  const plain = (fill: Rgba): BlockPalette => ({
    fill,
    texts: [
      ['Text', c.text],
      ['Softer text', c.text2],
    ],
    color: (key) => c[key],
  });
  const strong = (fill: Rgba, on: Rgba, line: number, panel: number) => ({
    fill,
    texts: [['Text', on]] as [string, Rgba][],
    color: (key: BackgroundFill | BackgroundInk | 'onAccent') =>
      key === 'surface'
        ? fill
        : key === 'text' || key === 'text2' || key === 'link'
          ? on
          : key === 'border'
            ? mix(on, line, fill)
            : key === 'surface2'
              ? mix(on, panel, fill)
              : c[key],
  });
  switch (look.tone) {
    case 'muted':
      return plain(mix(c.text, 0.06, c.bg));
    case 'inset':
      return plain(mix(c.text, 0.08, c.bg));
    case 'outline':
    case 'plain':
      return plain(c.bg);
    case 'accent':
      return strong(c.accent, c.onAccent, 0.35, 0.16);
    case 'band':
      return strong(c.band, c.onBand, 0.35, 0.16);
    case 'notice':
      return strong(
        parseColor(NOTICE.fill) as Rgba,
        parseColor(NOTICE.text) as Rgba,
        0.3,
        0.12
      );
    default:
      return plain(c.surface);
  }
}

/**
 * `share` (0 to 1) of colour `top` over `under`, as #rrggbb: tokens.css's
 * color-mix, worked out in sRGB, which is near enough for a contrast check.
 * Null when either isn't a plain colour.
 */
export function mixHex(top: string, share: number, under: string) {
  const a = isSafeColor(top) ? parseColor(top) : null;
  const b = isSafeColor(under) ? parseColor(under) : null;
  if (!a || !b) return null;
  return toHex(mix(over(a, WHITE), share, over(b, WHITE)));
}

/** A tone's colours, as #rrggbb: what `blockPaint` (surface.ts) starts from. */
export type TonePaint = {
  /** The colour behind the words. */
  fill: string;
  /** The words. */
  text: string;
  /** The softer words: the same as `text` on a strong tone. */
  text2: string;
  /** The page's accent and the words on it, inside this block. */
  accent: string;
  onAccent: string;
};

/**
 * The colours a block's tone draws it in, for one version of the theme
 * (see schemeTheme): as tokens.css swaps them, with the block's own colours
 * over the theme's. For the editor's checks; see blockPaint.
 */
export function tonePaint(
  theme: SiteTheme,
  look: Pick<BlockLook, 'tone' | 'colors'> = {}
): TonePaint {
  const block = blockPalette(theme, look);
  const [text, text2] = block.texts;
  return {
    fill: toHex(block.fill),
    text: toHex(text[1]),
    text2: toHex((text2 ?? text)[1]),
    accent: toHex(block.color('accent')),
    onAccent: toHex(block.color('onAccent')),
  };
}

/**
 * Text on a picture under a layer of `fill` at `dim` percent, against the
 * worst picture there could be. Any pixel lands between the layer over black
 * and the layer over white; if the text's own lightness is in that range,
 * some picture hides it.
 */
function pictureRatio(text: Rgba, fill: Rgba, dim: number) {
  const dark = mix(fill, dim / 100, { r: 0, g: 0, b: 0, a: 1 });
  const light = mix(fill, dim / 100, WHITE);
  const lum = luminance(text);
  if (lum >= luminance(dark) && lum <= luminance(light)) return 1;
  return Math.min(contrast(text, dark), contrast(text, light));
}

/**
 * A picture's cover raised so its faintest part is at least `value`
 * percent: the dim, and the fade's strength when it has one.
 */
function strongerCover<T extends CleanImageBackground | CleanVideoBackground>(
  clean: T,
  value: number
): T {
  return {
    ...clean,
    dim: Math.max(clean.dim, value),
    ...(clean.fade
      ? { fadeStrength: Math.max(clean.fadeStrength ?? 100, value) }
      : {}),
  };
}

const BLACK: Rgba = { r: 0, g: 0, b: 0, a: 1 };

/**
 * The colours a pattern's ink can make over `under`: its ink at `share`,
 * or for grain, which has dark and light specks (ui#368), both.
 */
function inksOver(
  pattern: BackgroundPattern,
  ink: Rgba | null,
  share: number,
  under: Rgba
): Rgba[] {
  if (pattern === 'grain')
    return [mix(BLACK, share, under), mix(WHITE, share, under)];
  return ink ? [mix(ink, share, under)] : [];
}

/** Text on a pattern's lines: the ink at `opacity` percent over the fill. */
function patternRatio(
  text: Rgba,
  block: BlockPalette,
  pattern: BackgroundPattern,
  ink: Rgba,
  opacity: number
) {
  return Math.min(
    contrast(text, block.fill),
    ...inksOver(pattern, ink, opacity / 100, block.fill).map((color) =>
      contrast(text, color)
    )
  );
}

/**
 * The worst contrast for `text` anywhere on a layered background: every
 * colour the layers can make, worked out from the back layer to the front.
 * A glow or pattern may lie over any colour behind it, at its full
 * strength, so overlapping glows are counted; a gradient covers what's
 * behind it; a picture could be any colour under its dim layer. A layer in
 * a colour of the creator's own that can't be measured is left out.
 */
function layersRatio(text: Rgba, block: BlockPalette, layers: CleanLayer[]) {
  let colors: Rgba[] = [block.fill];
  for (const layer of [...layers].reverse()) {
    if (layer.type === 'gradient') {
      colors = layer.stops.map((stop) =>
        layer.strength < 100
          ? mix(block.color(stop), layer.strength / 100, block.fill)
          : block.color(stop)
      );
    } else if (layer.type === 'image') {
      const cover = weakestCover(layer) / 100;
      const dark = mix(block.fill, cover, { r: 0, g: 0, b: 0, a: 1 });
      const light = mix(block.fill, cover, WHITE);
      const lum = luminance(text);
      if (lum >= luminance(dark) && lum <= luminance(light)) return 1;
      colors = [dark, light];
    } else {
      const ink = layer.ownColor
        ? parseColor(layer.ownColor)
        : block.color(layer.color);
      const share =
        (layer.type === 'glow' ? layer.strength : layer.opacity) / 100;
      const pattern = layer.type === 'pattern' ? layer.pattern : 'dots';
      colors = [
        ...colors,
        ...colors.flatMap((color) => inksOver(pattern, ink, share, color)),
      ];
    }
  }
  return Math.min(...colors.map((color) => contrast(text, color)));
}

/** Layers made `step` twentieths gentler: fainter glows, patterns, gradients; a stronger dim. */
function gentlerLayers(
  clean: CleanLayeredBackground,
  step: number
): CleanLayeredBackground {
  const less = (value: number, low: number) =>
    Math.max(low, Math.round(value * (1 - step / 20)));
  return {
    type: 'layers',
    layers: clean.layers.map((layer): CleanLayer => {
      if (layer.type === 'glow')
        return { ...layer, strength: less(layer.strength, 1) };
      if (layer.type === 'pattern')
        return { ...layer, opacity: less(layer.opacity, 1) };
      if (layer.type === 'gradient')
        return {
          ...layer,
          strength: less(layer.strength, MIN_GRADIENT_STRENGTH),
        };
      const stronger = (value: number) =>
        Math.round(value + ((100 - value) * step) / 20);
      return {
        ...layer,
        dim: stronger(layer.dim),
        ...(layer.fade
          ? { fadeStrength: stronger(layer.fadeStrength ?? 100) }
          : {}),
      };
    }),
  };
}

/**
 * The issues for a layered background: each text that can't be read
 * somewhere on it, with the least gentle version of every layer that can
 * be read, as the suggestion.
 */
function layersIssues(
  clean: CleanLayeredBackground,
  block: BlockPalette
): BackgroundIssue[] {
  const passes = (layers: CleanLayeredBackground) =>
    block.texts.every(
      ([, text]) => layersRatio(text, block, layers.layers) >= TEXT_CONTRAST
    );
  const step = Array.from({ length: 20 }, (_, i) => i + 1).find((i) =>
    passes(gentlerLayers(clean, i))
  );
  const issues: BackgroundIssue[] = [];
  for (const [label, text] of block.texts) {
    const ratio = layersRatio(text, block, clean.layers);
    if (ratio >= TEXT_CONTRAST) continue;
    issues.push({
      label: `${label} on the layered background`,
      ratio: Math.floor(ratio * 100) / 100,
      needed: TEXT_CONTRAST,
      ...(step === undefined ? {} : { suggestion: gentlerLayers(clean, step) }),
    });
  }
  return issues;
}

/**
 * Whether the words in a block can be read on its background, by WCAG 2.2 AA,
 * in the page's theme: every gradient colour, the lines of a pattern, and
 * any picture under its dim layer. Empty when everything can be read, or the
 * block has no background. Each issue for a picture or pattern carries the
 * smallest change that passes, for the editor to suggest.
 */
export function backgroundIssues(
  look: Pick<BlockLook, 'background' | 'tone' | 'colors'>,
  theme: SiteTheme = {}
): BackgroundIssue[] {
  return inBoth(theme, (version) => oneBackgroundIssues(look, version));
}

function oneBackgroundIssues(
  look: Pick<BlockLook, 'background' | 'tone' | 'colors'>,
  theme: SiteTheme
): BackgroundIssue[] {
  const clean = cleanBackground(look.background);
  if (!clean) return [];
  const block = blockPalette(theme, look);
  const round = (ratio: number) => Math.floor(ratio * 100) / 100;
  const issues: BackgroundIssue[] = [];

  if (clean.type === 'layers') return layersIssues(clean, block);

  if (clean.type === 'gradient') {
    // Each colour as drawn: mixed into the fill when the gradient is softer.
    const colorAt = (stop: BackgroundFill, strength: number) =>
      strength < 100
        ? mix(block.color(stop), strength / 100, block.fill)
        : block.color(stop);
    const stops = [...new Set(clean.stops)];
    const passes = (strength: number) =>
      stops.every((stop) =>
        block.texts.every(
          ([, text]) => contrast(text, colorAt(stop, strength)) >= TEXT_CONTRAST
        )
      );
    // The strongest gradient words can be read on, no stronger than now.
    const value = Array.from(
      { length: clean.strength - MIN_GRADIENT_STRENGTH + 1 },
      (_, i) => clean.strength - i
    ).find(passes);
    for (const stop of stops) {
      for (const [label, text] of block.texts) {
        const ratio = contrast(text, colorAt(stop, clean.strength));
        if (ratio >= TEXT_CONTRAST) continue;
        issues.push({
          label: `${label} on the gradient's ${FILL_NAMES[stop]} colour`,
          ratio: round(ratio),
          needed: TEXT_CONTRAST,
          ...(value === undefined
            ? {}
            : { suggestion: { ...clean, strength: value } }),
        });
      }
    }
    return issues;
  }

  const ratioAt = (text: Rgba, value: number) =>
    clean.type === 'pattern'
      ? patternRatio(
          text,
          block,
          clean.pattern,
          block.color(clean.color),
          value
        )
      : pictureRatio(text, block.fill, value);
  // A picture is measured at the faintest part of its cover.
  const passes = (value: number) =>
    block.texts.every(([, text]) => ratioAt(text, value) >= TEXT_CONTRAST);
  // A picture needs a stronger layer; a pattern, fainter lines.
  const current =
    clean.type === 'pattern' ? clean.opacity : weakestCover(clean);
  const steps =
    clean.type === 'pattern'
      ? Array.from({ length: current }, (_, i) => current - i)
      : Array.from({ length: 101 - current }, (_, i) => current + i);
  const value = steps.find(passes);
  const suggestion: BlockBackground | undefined =
    value === undefined
      ? undefined
      : clean.type === 'pattern'
        ? { ...clean, opacity: value }
        : strongerCover(clean, value);
  const where = clean.type === 'pattern' ? 'the pattern' : 'the picture';
  for (const [label, text] of block.texts) {
    const ratio = ratioAt(text, current);
    if (ratio >= TEXT_CONTRAST) continue;
    issues.push({
      label: `${label} on ${where}`,
      ratio: round(ratio),
      needed: TEXT_CONTRAST,
      ...(suggestion ? { suggestion } : {}),
    });
  }
  return issues;
}

/**
 * The block's background with the change backgroundIssues suggests, so its
 * words can be read: what an editor's "Fix" would save. Unchanged when it
 * already passes or no change to it can help (a gradient's colours, or a
 * tone whose own colours fail; see contrastIssues).
 */
export function fixBackground(
  look: Pick<BlockLook, 'background' | 'tone' | 'colors'>,
  theme: SiteTheme = {}
): BlockBackground | undefined {
  if (theme.scheme === 'auto') {
    // Light first, then dark from there: a fainter pattern or a stronger
    // layer never makes the light version harder to read.
    const light = fixBackground(look, schemeTheme(theme, 'light'));
    return fixBackground(
      { ...look, background: light },
      schemeTheme(theme, 'dark')
    );
  }
  const fix = backgroundIssues(look, theme).find((issue) => issue.suggestion);
  return fix?.suggestion ?? look.background;
}

/** A page background issue: as a block's, with a page background to suggest. */
export type PageBackgroundIssue = Omit<BackgroundIssue, 'suggestion'> & {
  suggestion?: PageBackground;
};

/**
 * Whether words straight on the page (a profile, plain text blocks, the
 * footer) can be read on the page's background (SiteTheme.background), by
 * WCAG 2.2 AA, as backgroundIssues checks a block's: a glow where it's
 * strongest, every gradient colour, a pattern's lines and any picture under
 * its dim layer. Cards keep their own fill, so their words aren't checked
 * here. Each issue for a glow, picture or pattern carries the smallest change
 * that passes.
 */
export function pageBackgroundIssues(
  theme: SiteTheme = {}
): PageBackgroundIssue[] {
  return inBoth(theme, onePageBackgroundIssues);
}

function onePageBackgroundIssues(theme: SiteTheme): PageBackgroundIssue[] {
  const clean = cleanPageBackground(theme.background);
  if (!clean) return [];
  if (clean.type !== 'glow')
    return backgroundIssues({ background: clean, tone: 'plain' }, theme);
  const page = blockPalette(theme, { tone: 'plain' });
  const ink = page.color(clean.color);
  const ratioAt = (text: Rgba, strength: number) =>
    contrast(text, mix(ink, strength / 100, page.fill));
  const passes = (strength: number) =>
    page.texts.every(([, text]) => ratioAt(text, strength) >= TEXT_CONTRAST);
  const value = Array.from(
    { length: clean.strength },
    (_, i) => clean.strength - i
  ).find(passes);
  const round = (ratio: number) => Math.floor(ratio * 100) / 100;
  const issues: PageBackgroundIssue[] = [];
  for (const [label, text] of page.texts) {
    const ratio = ratioAt(text, clean.strength);
    if (ratio >= TEXT_CONTRAST) continue;
    issues.push({
      label: `${label} on the glow`,
      ratio: round(ratio),
      needed: TEXT_CONTRAST,
      ...(value === undefined
        ? {}
        : { suggestion: { ...clean, strength: value } }),
    });
  }
  return issues;
}

/**
 * The page's background with the change pageBackgroundIssues suggests, as
 * fixBackground does for a block's. Unchanged when it passes or no change
 * to it can help.
 */
export function fixPageBackground(
  theme: SiteTheme = {}
): PageBackground | undefined {
  if (theme.scheme === 'auto') {
    // Light first, then dark from there, as fixBackground does.
    const light = fixPageBackground(schemeTheme(theme, 'light'));
    return fixPageBackground({
      ...schemeTheme(theme, 'dark'),
      background: light,
    });
  }
  const fix = pageBackgroundIssues(theme).find((issue) => issue.suggestion);
  return fix?.suggestion ?? theme.background;
}

/* ---------- A name in its own colour ---------- */

/** A name or heading whose own colour is too faint on its block. */
export type NameColorIssue = {
  /** The contrast now, to two decimals. */
  ratio: number;
  /** What it needs: 4.5 as for any text, or 3 for words set apart. */
  needed: number;
  /** The theme's text colour passes there, so the editor can offer it. */
  suggestion?: 'text';
  /** For scheme 'auto': it's the dark version that can't be read. */
  inDark?: true;
};

/**
 * Whether a name in its own colour (CreatorHeader `nameColor` or `nameTint`,
 * SectionHeading `titleColor` or `titleTint`) can be read on its block, in
 * the page's theme and the block's tone and colours, by WCAG 2.2 AA. Null
 * when it can. It asks for 4.5:1 even for a large name, so the name stays
 * readable at every size. The block's background is checked on its own, by
 * backgroundIssues.
 */
export function nameColorIssue(
  name: Pick<NameLook, 'color' | 'tint'>,
  look: Pick<BlockLook, 'tone' | 'colors'> = {},
  theme: SiteTheme = {}
): NameColorIssue | null {
  return wordsColorIssue(name, look, theme, TEXT_CONTRAST);
}

/** nameColorIssue for words that need `needed`: 4.5, or 3 for large ones. */
function wordsColorIssue(
  name: Pick<NameLook, 'color' | 'tint'>,
  look: Pick<BlockLook, 'tone' | 'colors'>,
  theme: SiteTheme,
  needed: number
): NameColorIssue | null {
  if (theme.scheme === 'auto') {
    const version = (scheme: 'light' | 'dark') =>
      wordsColorIssue(name, look, schemeTheme(theme, scheme), needed);
    const dark = version('dark');
    return version('light') ?? (dark ? { ...dark, inDark: true } : null);
  }
  const block = blockPalette(theme, look);
  const tint = nameTint(name.tint);
  const own = tint ? parseColor(tint) : null;
  // A colour isSafeColor lets through but this can't measure: no warning.
  if (tint && !own) return null;
  const key =
    name.color === 'accent' || name.color === 'link' ? name.color : 'text';
  const ink = own ? over(own, block.fill) : block.color(key);
  const ratio = contrast(ink, block.fill);
  if (ratio >= needed) return null;
  const text = contrast(block.color('text'), block.fill) >= needed;
  return {
    ratio: Math.floor(ratio * 100) / 100,
    needed,
    ...(text ? { suggestion: 'text' as const } : {}),
  };
}

/* ---------- Words set apart in their own colour ---------- */

type HighlightLook = Pick<BlockLook, 'tone' | 'colors'>;

/**
 * Where a colour for words set apart shows: a section's own on its own tone,
 * the page's on the page and on a plain or muted card (cards with their own
 * fill or a coloured tone keep their words' colour, tokens.css).
 */
const highlightPlaces = (look?: HighlightLook): HighlightLook[] =>
  look ? [look] : [{ tone: 'plain' }, { tone: 'surface' }, { tone: 'muted' }];

/**
 * Whether a colour for words set apart (SiteTheme or BlockLook
 * `highlightColor`, gap 5 of the reference page rebuild) can be used, by WCAG
 * 2.2 AA. It has to reach 3:1, what large words need: a title shows the
 * colour exactly, and smaller words draw it in a shade that reaches 4.5:1
 * (highlightSmallColor, app#731). Null when it can, or when the colour isn't
 * one isSafeColor lets through. With no `look`, it's the page's colour,
 * checked on the page and on plain cards; with one, the section's own.
 */
export function highlightColorIssue(
  color: unknown,
  theme: SiteTheme = {},
  look?: HighlightLook
): NameColorIssue | null {
  // On a muted card the page's colour is drawn in the shade, titles too.
  const places = highlightPlaces(look).filter(
    (place) => look || place.tone !== 'muted'
  );
  return tintIssue(color, theme, places, LARGE_TEXT_CONTRAST);
}

/** The first place a colour doesn't reach `needed`, or null. */
function tintIssue(
  color: unknown,
  theme: SiteTheme,
  places: HighlightLook[],
  needed: number
): NameColorIssue | null {
  if (typeof color !== 'string' || !isSafeColor(color)) return null;
  for (const place of places) {
    const issue = wordsColorIssue({ tint: color }, place, theme, needed);
    if (issue) return issue;
  }
  return null;
}

/**
 * The shade small words set apart are drawn in (app#731): the colour moved
 * in lightness, same hue, only as far as it must to reach 4.5:1 everywhere it
 * shows, as #rrggbb, or the text colour where no shade can. Null when the
 * colour itself reads there, so it's drawn as it is, or isn't a plain one.
 * For one version of an Auto page, pass schemeTheme's; with scheme `auto` it
 * answers for the light one.
 */
export function highlightSmallColor(
  color: unknown,
  theme: SiteTheme = {},
  look?: HighlightLook
): string | null {
  if (typeof color !== 'string' || !isSafeColor(color)) return null;
  const own = parseColor(color);
  if (!own) return null;
  const version = schemeTheme(theme, 'light');
  const blocks = highlightPlaces(look).map((place) =>
    blockPalette(version, place)
  );
  const reads = (ink: Rgba) =>
    blocks.every(
      ({ fill }) => contrast(over(ink, fill), fill) >= TEXT_CONTRAST
    );
  if (reads(own)) return null;
  // The nearest shade for each place; one of them usually reads on them all.
  const shades = blocks
    .map(({ fill }) => nearestPassing(over(own, fill), fill, TEXT_CONTRAST))
    .filter((shade) => reads(parseColor(shade) as Rgba));
  const lightness = (value: Rgba) => toOklch(value).L;
  const from = lightness(over(own, blocks[0]!.fill));
  const away = (shade: string) =>
    Math.abs(lightness(parseColor(shade) as Rgba) - from);
  const [nearest] = shades.sort((a, b) => away(a) - away(b));
  return nearest ?? toHex(blocks[0]!.color('text'));
}

/**
 * The CSS variables that draw small words set apart in their shade, for the
 * page (no `look`) or a section with its own `highlightColor`. On an Auto
 * page each version has its own, and tokens.css picks one by the visitor's
 * device. Empty for the page where every shade is the colour itself; a
 * section always says its own, so the page's never lands on its words.
 */
export function highlightSmallStyle(
  color: unknown,
  theme: SiteTheme = {},
  look?: HighlightLook & Pick<BlockLook, 'darkColors'>
): Record<string, string> {
  if (typeof color !== 'string' || !isSafeColor(color)) return {};
  const shade = (version: SiteTheme, colors?: SiteColors) =>
    highlightSmallColor(
      color,
      version,
      look && { tone: look.tone, colors: colors ?? look.colors }
    );
  const own = color.trim();
  if (theme.scheme !== 'auto') {
    const small = shade(theme);
    return small || look ? { '--site-highlight-small': small ?? own } : {};
  }
  const light = shade(schemeTheme(theme, 'light'));
  const dark = shade(schemeTheme(theme, 'dark'), {
    ...look?.colors,
    ...look?.darkColors,
  });
  if (!light && !dark && !look) return {};
  return {
    '--site-light-highlight-small': light ?? own,
    '--site-dark-highlight-small': dark ?? own,
  };
}

/* ---------- The page's heading colours ---------- */

/**
 * Whether the page's colour for headings or subheadings (SiteTheme
 * `headingColor` or `subheadingColor`, app#3) can be read, by WCAG 2.2 AA.
 * It asks for 4.5:1, as for any text, so a small title inside a card reads
 * too. Checked where the colour shows: on the page and on plain, filled and
 * muted cards (a card with its own fill, a coloured tone or a section with
 * its own colours keeps its headings' colour, tokens.css), in both versions
 * of an Auto page. With `version`, an Auto page's colour for that version
 * alone (headingColor for `light`, darkHeadingColor for `dark`) is checked
 * on that version only. Null when it reads, or when the colour isn't one
 * isSafeColor lets through.
 */
export function headingColorIssue(
  color: unknown,
  theme: SiteTheme = {},
  version?: 'light' | 'dark'
): NameColorIssue | null {
  if (version && theme.scheme === 'auto') {
    // One version's own colour (SiteTheme darkHeadingColor): checked only
    // where it shows.
    const issue = headingColorIssue(color, schemeTheme(theme, version));
    return issue && version === 'dark' ? { ...issue, inDark: true } : issue;
  }
  return tintIssue(color, theme, highlightPlaces(), TEXT_CONTRAST);
}

/* ---------- A card's own surface ---------- */

/**
 * The light and dark words a card with its own colour can carry
 * (BlockSurface `ink`): white, or a near-black with a little of the theme's
 * violet so it doesn't look grey.
 */
export const SURFACE_INK_COLORS = {
  light: '#ffffff',
  dark: '#14121c',
} as const;

/** The colours a card with its own fill is drawn in, as #rrggbb. */
export type SurfacePaint = {
  /** The fill, or where a gradient starts. */
  from: string;
  /** Where a gradient ends; the same as `from` for one colour. */
  to: string;
  /** The words on it: one of SURFACE_INK_COLORS. */
  ink: string;
};

/**
 * The colours a card with its own `color` is drawn in, so its words reach
 * 4.5:1 on every part of the fill. The words are light or dark: the one
 * asked for, or with `auto` the one that reads better on the colours as
 * chosen. A colour too close to them keeps its hue and is made darker
 * (under light words) or lighter (under dark ones) only as far as it must.
 * A gradient with no `color2` ends in a deeper shade of the colour, away
 * from the words, so it never makes them harder to read. Null when `color`
 * isn't a plain colour. A see-through colour is read as if over white.
 *
 * `needed` is the ratio to reach, 4.5:1 for words. A mark that holds no
 * words, such as an icon tile or the verified tick, asks for 3:1
 * (CONTROL_CONTRAST), so a brand colour is kept as it is more often.
 */
export function surfacePaint(
  color: string,
  options: {
    gradient?: boolean;
    color2?: string;
    ink?: 'auto' | 'light' | 'dark';
    needed?: number;
    /** The colours as given, not moved for the words (ui#308). */
    exact?: boolean;
  } = {}
): SurfacePaint | null {
  const read = (value: string | undefined) =>
    value && isSafeColor(value) ? parseColor(value) : null;
  const first = read(color);
  if (!first) return null;
  const start = over(first, WHITE);
  const second = read(options.color2);
  const end = second ? over(second, WHITE) : null;
  const inks = {
    light: parseColor(SURFACE_INK_COLORS.light) as Rgba,
    dark: parseColor(SURFACE_INK_COLORS.dark) as Rgba,
  };
  const chosen =
    options.ink === 'light' || options.ink === 'dark'
      ? options.ink
      : (['light', 'dark'] as const).reduce(
          (best, name) => {
            const worst = (ink: Rgba) =>
              Math.min(
                contrast(ink, start),
                end ? contrast(ink, end) : Infinity
              );
            return worst(inks[name]) > worst(inks[best]) ? name : best;
          },
          'light' as 'light' | 'dark'
        );
  const ink = inks[chosen];
  // Light words need a darker fill: lightness towards 0; dark words, towards 1.
  const away = chosen === 'light' ? 0 : 1;
  const needed = (options.needed ?? TEXT_CONTRAST) + 0.05;
  const readable = (fill: Rgba) =>
    options.exact || contrast(ink, fill) >= needed
      ? fill
      : moveLightness(fill, away, (l) => {
          const { C, h } = toOklch(fill);
          return contrast(ink, gamut(l, C, h)) >= needed;
        });
  const from = readable(start);
  const to = options.gradient
    ? readable(end ?? shade(from, away, SURFACE_SHADE))
    : from;
  return { from: toHex(from), to: toHex(to), ink: SURFACE_INK_COLORS[chosen] };
}

/** How far a gradient's own second colour moves from the first, in OKLCH lightness. */
const SURFACE_SHADE = 0.12;

/** `color` with its OKLCH lightness moved `by` towards `end` (0 or 1). */
function shade(color: Rgba, end: 0 | 1, by: number): Rgba {
  const { L, C, h } = toOklch(color);
  return gamut(end === 0 ? Math.max(0, L - by) : Math.min(1, L + by), C, h);
}

/**
 * `color` with its lightness moved towards `end` (0 or 1) only as far as
 * `passes` needs, same hue; `end` itself when nothing nearer passes.
 */
function moveLightness(
  color: Rgba,
  end: 0 | 1,
  passes: (l: number) => boolean
): Rgba {
  const { L, C, h } = toOklch(color);
  let near = L;
  let far: number = end;
  for (let step = 0; step < 30; step++) {
    const mid = (near + far) / 2;
    if (passes(mid)) far = mid;
    else near = mid;
  }
  return gamut(far, C, h);
}

/* ---------- Colour maths ---------- */

const WHITE: Rgba = { r: 1, g: 1, b: 1, a: 1 };

/** Reads hex, rgb(a), hsl(a) and oklch, as isSafeColor lets through. */
function parseColor(value: string): Rgba | null {
  const text = value.trim().toLowerCase();
  const hex = /^#([0-9a-f]{3,8})$/.exec(text)?.[1];
  if (hex) {
    if (![3, 4, 6, 8].includes(hex.length)) return null;
    const full =
      hex.length < 6 ? [...hex].map((digit) => digit + digit).join('') : hex;
    const byte = (at: number) => parseInt(full.slice(at, at + 2), 16) / 255;
    return {
      r: byte(0),
      g: byte(2),
      b: byte(4),
      a: full.length === 8 ? byte(6) : 1,
    };
  }
  const call = /^(rgba?|hsla?|oklch)\(([^)]*)\)$/.exec(text);
  if (!call) return null;
  const [, fn = '', body = ''] = call;
  const [main = '', slashAlpha] = body.split('/');
  const parts = main.split(/[\s,]+/).filter(Boolean);
  if (parts.length === 4 && slashAlpha === undefined) {
    // The old comma form: rgba(r, g, b, a).
    return withAlpha(readCall(fn, parts.slice(0, 3)), parts[3]);
  }
  if (parts.length !== 3) return null;
  return withAlpha(readCall(fn, parts), slashAlpha?.trim());
}

function withAlpha(color: Rgba | null, alpha: string | undefined) {
  if (!color) return null;
  if (alpha === undefined) return color;
  const a = number(alpha, 1);
  return a === null ? null : { ...color, a: clamp(a) };
}

/** A number, or a percentage of `full`. */
function number(part: string | undefined, full: number) {
  if (part === undefined) return null;
  const value = parseFloat(part);
  if (!Number.isFinite(value)) return null;
  return part.endsWith('%') ? (value / 100) * full : value;
}

function readCall(fn: string, parts: string[]): Rgba | null {
  if (fn.startsWith('rgb')) {
    const [r, g, b] = parts.map((part) => number(part, 255));
    if (r == null || g == null || b == null) return null;
    return { r: clamp(r / 255), g: clamp(g / 255), b: clamp(b / 255), a: 1 };
  }
  if (fn.startsWith('hsl')) {
    const h = number(parts[0], 360);
    const s = number(parts[1], 1);
    const l = number(parts[2], 1);
    if (h == null || s == null || l == null) return null;
    return { ...hslToRgb(h, clamp(s), clamp(l)), a: 1 };
  }
  const l = number(parts[0], 1);
  const c = number(parts[1], 0.4);
  const h = number(parts[2], 360);
  if (l == null || c == null || h == null) return null;
  return { ...gamut(clamp(l), Math.max(0, c), h), a: 1 };
}

function clamp(value: number) {
  return Math.min(1, Math.max(0, value));
}

function hslToRgb(h: number, s: number, l: number) {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) =>
    l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return { r: f(0), g: f(8), b: f(4) };
}

/** `top` drawn over an opaque `under`. */
function over(top: Rgba, under: Rgba): Rgba {
  if (top.a >= 1) return top;
  const mix = (a: number, b: number) => a * top.a + b * (1 - top.a);
  return {
    r: mix(top.r, under.r),
    g: mix(top.g, under.g),
    b: mix(top.b, under.b),
    a: 1,
  };
}

function toLinear(channel: number) {
  return channel <= 0.04045
    ? channel / 12.92
    : ((channel + 0.055) / 1.055) ** 2.4;
}

function fromLinear(channel: number) {
  return channel <= 0.0031308
    ? channel * 12.92
    : 1.055 * channel ** (1 / 2.4) - 0.055;
}

function luminance({ r, g, b }: Rgba) {
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrast(a: Rgba, b: Rgba) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [
    number,
    number,
  ];
  return (high + 0.05) / (low + 0.05);
}

/** sRGB to OKLCH: lightness 0 to 1, chroma, hue in degrees. */
function toOklch({ r, g, b }: Rgba) {
  const [lr, lg, lb] = [toLinear(r), toLinear(g), toLinear(b)];
  const l = Math.cbrt(
    0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb
  );
  const m = Math.cbrt(
    0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb
  );
  const s = Math.cbrt(
    0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb
  );
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { L, C: Math.hypot(A, B), h: (Math.atan2(B, A) * 180) / Math.PI };
}

/** OKLCH to linear sRGB, which may fall outside 0 to 1. */
function oklchToLinear(L: number, C: number, h: number) {
  const A = C * Math.cos((h * Math.PI) / 180);
  const B = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ] as const;
}

/** The OKLCH colour, with its chroma lowered until sRGB can show it. */
function gamut(L: number, C: number, h: number): Rgba {
  const fits = (c: number) =>
    oklchToLinear(L, c, h).every((v) => v >= -1e-4 && v <= 1 + 1e-4);
  let chroma = C;
  if (!fits(chroma)) {
    let low = 0;
    let high = chroma;
    for (let step = 0; step < 24; step++) {
      const mid = (low + high) / 2;
      if (fits(mid)) low = mid;
      else high = mid;
    }
    chroma = low;
  }
  const [r, g, b] = oklchToLinear(L, chroma, h).map((v) =>
    clamp(fromLinear(clamp(v)))
  ) as [number, number, number];
  return { r, g, b, a: 1 };
}

function toHex({ r, g, b }: Rgba) {
  return `#${[r, g, b]
    .map((v) =>
      Math.round(clamp(v) * 255)
        .toString(16)
        .padStart(2, '0')
    )
    .join('')}`;
}

/**
 * The colour nearest `color` in lightness, same hue, whose contrast with
 * `against` reaches `needed`. It tries darker and lighter and keeps the
 * smaller change; if neither can pass, the one that comes closest.
 */
function nearestPassing(color: Rgba, against: Rgba, needed: number) {
  const { L, C, h } = toOklch(color);
  // Aim a little past the line, so rounding to #rrggbb can't drop below it.
  const target = needed + 0.05;
  const passes = (l: number) => contrast(gamut(l, C, h), against) >= target;
  const search = (end: number) => {
    if (!passes(end)) return null;
    let near = L;
    let far = end;
    for (let step = 0; step < 30; step++) {
      const mid = (near + far) / 2;
      if (passes(mid)) far = mid;
      else near = mid;
    }
    return far;
  };
  const options = [search(0), search(1)].filter((l): l is number => l !== null);
  if (options.length) {
    const best = options.reduce((a, b) =>
      Math.abs(a - L) <= Math.abs(b - L) ? a : b
    );
    return toHex(gamut(best, C, h));
  }
  const black = gamut(0, C, h);
  const white = gamut(1, C, h);
  return toHex(
    contrast(black, against) >= contrast(white, against) ? black : white
  );
}
