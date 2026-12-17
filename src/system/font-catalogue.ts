/*
 * The free font catalogue (Levuche/app#1135, phase 1): 61 font families
 * from Google Fonts, each cut into small WOFF2 files per script (Latin,
 * Latin Extended and, where the font has it, Devanagari), and 15 ready-made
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
 * Plain data and plain functions only.
 */
import { CATALOGUE_DATA as catalogue } from './font-catalogue-data';
import type { SiteFontKind } from './typography';

/** Where the catalogue's files are served: an R2 bucket on its own domain. */
export const CATALOGUE_FONT_ORIGIN = 'https://fonts.levuche.page';

/** The scripts a family's files are cut into, as Google Fonts names them. */
export const CATALOGUE_SCRIPTS = ['latin', 'latin-ext', 'devanagari'] as const;
export type CatalogueScript = (typeof CATALOGUE_SCRIPTS)[number];

/** The kinds of font in the catalogue, as Google Fonts groups them. */
export const CATALOGUE_CATEGORIES = [
  'sans-serif',
  'serif',
  'display',
  'handwriting',
  'monospace',
] as const;
export type CatalogueCategory = (typeof CATALOGUE_CATEGORIES)[number];

/** One file of a catalogue family: one style, a weight or range, one script. */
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
  /** Set for a pair made for one script, as "devanagari" for Hindi. */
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

/** The pair with this id, if there is one. */
export function fontPair(id: unknown): FontPair | undefined {
  return FONT_PAIRS.find((pair) => pair.id === id);
}

/** The device fonts a catalogue family falls back to while it loads. */
const KIND_OF: Record<CatalogueCategory, SiteFontKind> = {
  'sans-serif': 'sans',
  serif: 'serif',
  display: 'display',
  handwriting: 'hand',
  monospace: 'mono',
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
      rules.push(
        `@font-face{font-family:"${family.family}";src:url("${origin}/${face.file}") format("woff2");` +
          `font-weight:${light === heavy ? light : `${light} ${heavy}`};font-style:${face.style};` +
          `font-display:swap;unicode-range:${face.unicodeRange}}`
      );
    }
  }
  return rules.join('\n');
}
