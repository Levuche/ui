/*
 * The free font catalogue (Levuche/app#1135, phase 1; languages in
 * Levuche/app#1153): 75 font families from Google Fonts, each cut into
 * small WOFF2 files per script (Latin, Latin Extended and, where the font
 * has it, Devanagari, Gujarati, Bengali, Tamil or Arabic; Japanese comes in
 * about 120 slices by how often each letter is used), and 23 ready-made
 * pairs of a heading font and a words font.
 *
 * The files are built by the app's font build job (Levuche/app
 * scripts/fonts/build.py, docs/FONTS.md) and served from
 * CATALOGUE_FONT_ORIGIN. font-catalogue-data.ts here is a copy of the
 * catalogue that job writes: copy it again with `npm run fonts:catalogue`
 * (scripts/font-catalogue.mjs, the app cloned beside this repo) whenever the
 * job changes the list, so the editor, blocks and pages name the same files.
 *
 * A page names a catalogue family by its id ("g:inter", see
 * typography.ts), and catalogueFontFaceCss draws the @font-face rules for
 * the families a page uses. Each rule carries its script's unicode-range, so
 * a browser downloads only the files whose letters appear on the page, and
 * only for the weights and styles words use.
 *
 * While a family loads, words show in a font every device has, sized by the
 * measurements the build job takes (CatalogueFallback), so they take the
 * same room and nothing on the page jumps when the family arrives
 * (Levuche/app#1139). catalogueFontPreloads names the one file of a page's
 * words font and heading font worth starting at once.
 *
 * Plain data and plain functions only.
 */
import { CATALOGUE_DATA as catalogue } from './font-catalogue-data';
import type { SiteFontKind } from './typography';

/** Where the catalogue's files are served: an R2 bucket on its own domain. */
export const CATALOGUE_FONT_ORIGIN = 'https://fonts.levuche.page';

/** The scripts a family's files are cut into, as Google Fonts names them. */
export const CATALOGUE_SCRIPTS = [
  'latin',
  'latin-ext',
  'devanagari',
  'gujarati',
  'bengali',
  'tamil',
  'arabic',
  'japanese',
] as const;
export type CatalogueScript = (typeof CATALOGUE_SCRIPTS)[number];

/** The kinds of font in the catalogue, as Google Fonts groups them. */
export const CATALOGUE_CATEGORIES = [
  'sans',
  'serif',
  'display',
  'handwriting',
  'mono',
] as const;
export type CatalogueCategory = (typeof CATALOGUE_CATEGORIES)[number];

/**
 * One file of a catalogue family: one style, a weight or range, one script,
 * or one slice of a script cut into many files (Japanese).
 */
export type CatalogueFace = {
  style: 'normal' | 'italic';
  /** The lightest and heaviest weight the file holds (the same for one weight). */
  weight: readonly [number, number];
  script: CatalogueScript;
  /** The letters the file holds, as a CSS unicode-range. */
  unicodeRange: string;
  /** Its path under CATALOGUE_FONT_ORIGIN, named by its content. */
  file: string;
  bytes: number;
  /**
   * The widths the file draws, in percent, when it keeps its width axis
   * (Levuche/app#1155, ui#472): written as font-stretch in its rule.
   */
  stretch?: readonly [number, number];
};

/** An axis a variable family keeps beyond weight (ui#472). */
export type CatalogueAxis = {
  /** Width (`font-stretch`, in percent) or optical size (set by the browser). */
  tag: 'wdth' | 'opsz';
  min: number;
  default: number;
  max: number;
};

/**
 * The OpenType features a text style can turn on (ui#472): tabular and
 * old-style numbers, small caps, and common and fancy ligatures.
 */
export const CATALOGUE_FEATURES = [
  'tnum',
  'onum',
  'smcp',
  'liga',
  'dlig',
] as const;
export type CatalogueFeature = (typeof CATALOGUE_FEATURES)[number];

/**
 * How to size a font every device has so its words take the same room as
 * the family's, while the family loads: CSS size-adjust and the ascent,
 * descent and line gap overrides, in percent, measured by the build job
 * from the family's regular face.
 */
export type CatalogueFallback = {
  local: 'Arial' | 'Times New Roman' | 'Courier New';
  sizeAdjust: number;
  ascent: number;
  descent: number;
  lineGap: number;
};

export type CatalogueFamily = {
  /** The id a page names it by, as "playfair-display". */
  id: string;
  /** Its name, as "Playfair Display". */
  family: string;
  category: CatalogueCategory;
  scripts: readonly CatalogueScript[];
  /** Every weight it can draw, lightest first. */
  weights: readonly number[];
  italic: boolean;
  /** One file holds every weight. */
  variable: boolean;
  licence: string;
  licenceFile: string;
  faces: readonly CatalogueFace[];
  /** Missing when the build job couldn't measure it. */
  fallback?: CatalogueFallback;
  /** The axes it keeps beyond weight; missing when none (ui#472). */
  axes?: readonly CatalogueAxis[];
  /** The OpenType features it has of CATALOGUE_FEATURES (ui#472). */
  features?: readonly CatalogueFeature[];
};

/** A ready-made pair: a font for headings and one for everything else. */
export type FontPair = {
  id: string;
  /** Its name in English; editors show WORDS for other languages. */
  name: string;
  /** A catalogue family id. */
  heading: string;
  /** A catalogue family id. */
  text: string;
  /** Set for a pair made for one script, as "devanagari" for Hindi or "japanese". */
  script?: CatalogueScript;
};

/** Every family in the catalogue, in the order an editor lists them. */
export const FONT_CATALOGUE =
  catalogue.families as unknown as readonly CatalogueFamily[];

/** The ready-made pairs, general ones first, then those for a script. */
export const FONT_PAIRS = catalogue.pairs as unknown as readonly FontPair[];

const BY_ID = new Map(FONT_CATALOGUE.map((family) => [family.id, family]));

/** The catalogue family with this id, if there is one. */
export function catalogueFamily(id: unknown): CatalogueFamily | undefined {
  return typeof id === 'string' ? BY_ID.get(id) : undefined;
}

/**
 * The text style choices ("g:<id>") of the families with a width axis, or
 * with one of `features`: what a text style's width and feature fields
 * are shown for (ui#472).
 */
export function catalogueChoicesWith(
  wanted:
    { axis: CatalogueAxis['tag'] } | { features: readonly CatalogueFeature[] }
): `g:${string}`[] {
  return FONT_CATALOGUE.filter((family) =>
    'axis' in wanted
      ? family.axes?.some(
          (axis) => axis.tag === wanted.axis && axis.min < axis.max
        )
      : family.features?.some((feature) => wanted.features.includes(feature))
  ).map((family) => `g:${family.id}` as const);
}

/** The pair with this id, if there is one. */
export function fontPair(id: unknown): FontPair | undefined {
  return FONT_PAIRS.find((pair) => pair.id === id);
}

/** The device fonts a catalogue family falls back to while it loads. */
const KIND_OF: Record<CatalogueCategory, SiteFontKind> = {
  sans: 'sans',
  serif: 'serif',
  display: 'display',
  handwriting: 'hand',
  mono: 'mono',
};

/** The kind of device font a catalogue family falls back to. */
export function catalogueFontKind(family: CatalogueFamily): SiteFontKind {
  return KIND_OF[family.category] ?? 'sans';
}

/**
 * The weight a catalogue family draws for `wanted`: itself when the family
 * has it (any weight in a variable font's range), else the nearest one it
 * has, the heavier on a tie, so bold never draws lighter than asked.
 */
export function catalogueWeight(
  family: CatalogueFamily,
  wanted: number
): number {
  const { weights } = family;
  if (weights.length === 0) return wanted;
  const lightest = weights[0]!;
  const heaviest = weights[weights.length - 1]!;
  if (family.variable && wanted >= lightest && wanted <= heaviest)
    return wanted;
  let best = lightest;
  for (const weight of weights) {
    const gap = Math.abs(weight - wanted);
    const bestGap = Math.abs(best - wanted);
    if (gap < bestGap || (gap === bestGap && weight > best)) best = weight;
  }
  return best;
}

/** The most catalogue families a page loads, as for uploaded fonts. */
export const MAX_CATALOGUE_FONTS = 20;

/**
 * The catalogue families in `ids` that exist, each once, in the order
 * given, and at most MAX_CATALOGUE_FONTS.
 */
export function cleanCatalogueIds(ids: unknown): string[] {
  if (!Array.isArray(ids)) return [];
  const kept: string[] = [];
  for (const id of ids) {
    if (kept.length >= MAX_CATALOGUE_FONTS) break;
    if (catalogueFamily(id) && !kept.includes(id)) kept.push(id);
  }
  return kept;
}

/** The device fonts a fallback may be drawn from. */
const LOCAL_FONTS = new Set(['Arial', 'Times New Roman', 'Courier New']);

/** A percentage the build job wrote: a plain number in a sane range. */
function percent(value: unknown, min: number, max: number): string | null {
  return typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= min &&
    value <= max
    ? `${Math.round(value * 100) / 100}%`
    : null;
}

/**
 * The name of the sized device font a catalogue family waits on, as
 * "Inter Fallback", or undefined when the family has no measurements.
 */
export function catalogueFallbackFamily(
  family: CatalogueFamily
): string | undefined {
  return fallbackRule(family) ? `${family.family} Fallback` : undefined;
}

/** The @font-face rule for a family's sized device font, or null. */
function fallbackRule(family: CatalogueFamily): string | null {
  const fallback = family.fallback;
  if (!fallback || !LOCAL_FONTS.has(fallback.local)) return null;
  const size = percent(fallback.sizeAdjust, 10, 400);
  const ascent = percent(fallback.ascent, 0, 400);
  const descent = percent(fallback.descent, 0, 400);
  const gap = percent(fallback.lineGap, 0, 400);
  if (!size || !ascent || !descent || !gap) return null;
  return (
    `@font-face{font-family:"${family.family} Fallback";src:local("${fallback.local}");` +
    `size-adjust:${size};ascent-override:${ascent};descent-override:${descent};line-gap-override:${gap}}`
  );
}

/** A plain https origin with nothing after the host but a port. */
const ORIGIN = /^https:\/\/[a-z0-9.-]+(?::\d{1,5})?$/i;
/** A catalogue file's path, as the build job names it. */
const FILE = /^[a-z0-9-]+\/[a-z0-9.-]+\.woff2$/;
/** A CSS unicode-range: U+ ranges joined by commas, nothing else. */
const RANGE =
  /^U\+[0-9A-F?]{1,6}(?:-[0-9A-F]{1,6})?(?:, ?U\+[0-9A-F?]{1,6}(?:-[0-9A-F]{1,6})?)*$/i;

/**
 * The @font-face rules for the catalogue families in `ids`: one per file,
 * with its weight range, style and unicode-range, and font-display: swap so
 * words show at once in the fallback. Families that don't exist are left
 * out; empty when none do. Built only from the catalogue, so nothing a
 * creator types reaches the CSS. `origin` is for tests and local copies.
 *
 * Each family also gets its sized device font ("Inter Fallback", see
 * CatalogueFallback), which loads nothing.
 */
export function catalogueFontFaceCss(
  ids: unknown,
  origin: string = CATALOGUE_FONT_ORIGIN
): string {
  if (!ORIGIN.test(origin)) return '';
  const rules: string[] = [];
  for (const id of cleanCatalogueIds(ids)) {
    const family = catalogueFamily(id)!;
    for (const face of family.faces) {
      if (
        !FILE.test(face.file) ||
        face.file.includes('..') ||
        !RANGE.test(face.unicodeRange)
      )
        continue;
      const [light, heavy] = face.weight;
      // A file that keeps its width axis draws any width in its range
      // (ui#472); others say nothing, as before.
      const [narrow, wide] = face.stretch ?? [];
      const stretch =
        typeof narrow === 'number' &&
        typeof wide === 'number' &&
        narrow >= 25 &&
        wide <= 200 &&
        narrow < wide
          ? `font-stretch:${narrow}% ${wide}%;`
          : '';
      rules.push(
        `@font-face{font-family:"${family.family}";src:url("${origin}/${face.file}") format("woff2");` +
          `font-weight:${light === heavy ? light : `${light} ${heavy}`};font-style:${face.style};${stretch}` +
          `font-display:swap;unicode-range:${face.unicodeRange}}`
      );
    }
    const fallback = fallbackRule(family);
    if (fallback) rules.push(fallback);
  }
  return rules.join('\n');
}

/**
 * The catalogue files worth starting with a page's first answer: for each
 * catalogue font in `fonts` (the page's words font and heading font), the
 * upright Latin file nearest regular weight, so the first paint swaps once.
 * At most two; none for fonts that aren't catalogue references.
 */
export function catalogueFontPreloads(
  fonts: readonly unknown[],
  origin: string = CATALOGUE_FONT_ORIGIN
): { href: string; type: string }[] {
  if (!ORIGIN.test(origin)) return [];
  const found: { href: string; type: string }[] = [];
  for (const value of fonts) {
    const id =
      typeof value === 'string' && value.startsWith('g:')
        ? value.slice(2)
        : undefined;
    const family = catalogueFamily(id);
    if (!family) continue;
    const near = (face: CatalogueFace) =>
      Math.abs(Math.min(Math.max(400, face.weight[0]), face.weight[1]) - 400);
    const face = family.faces
      .filter(
        (one) =>
          one.style === 'normal' &&
          one.script === 'latin' &&
          FILE.test(one.file) &&
          !one.file.includes('..')
      )
      .sort((a, b) => near(a) - near(b))[0];
    if (!face) continue;
    const href = `${origin}/${face.file}`;
    if (!found.some((one) => one.href === href))
      found.push({ href, type: 'font/woff2' });
  }
  return found.slice(0, 2);
}
