/*
 * Type on a creator's page (C11): a font for headings and one for everything
 * else, chosen apart from a wider list or the creator's own uploaded font,
 * and a text size for the whole page.
 *
 *   <CreatorTheme theme={{
 *     font: siteFontStack('Inter'),
 *     headingFont: siteFontStack('Inter Tight'),
 *     fonts: [{ family: 'Inter Tight', src: '/fonts/a.woff2', weight: 100, weightTo: 900 }],
 *     textSize: 'compact',
 *   }}>
 *
 * Every part is optional, and a theme without them draws as before: headings
 * keep the page's font and sizes stay where they are.
 *
 * The fonts in SITE_FONTS are lists of fonts the visitor's device already
 * has, so picking one loads nothing. An uploaded font is described by
 * SiteFontFace and drawn with an @font-face rule (fontFaceCss): only from an
 * https address or a path on the page's own site, only as a font file, with
 * font-display: swap so the words show at once in the next font of the list.
 * A browser loads a face only when words on the page use it, so weights and
 * styles that aren't used cost nothing.
 *
 * A font can also be named by a reference (FontRef), as a text style or a
 * section's setting stores it: the page's two fonts, a device font, a family
 * from the free catalogue (font-catalogue.ts) or an uploaded font.
 * resolveFont turns one into a font-family list, and fontRefCss into the CSS
 * for a font with its weight and style. Free-text lists saved before
 * references existed still read as they are.
 *
 * Plain data and plain functions only.
 */
import {
  catalogueFallbackFamily,
  catalogueFamily,
  catalogueFontKind,
  catalogueWeight,
} from './font-catalogue';

/**
 * The page's text size. `normal` is the size every page has today; `compact`
 * makes headings and larger words a little smaller and leaves small print
 * as it is, so nothing gets hard to read; `large` makes every size bigger.
 * Sizes are in rem, so they still follow the visitor's own text size and
 * zoom.
 */
export const SITE_TEXT_SIZES = ['compact', 'normal', 'large'] as const;
export type SiteTextSize = (typeof SITE_TEXT_SIZES)[number];

/** What kind of font a list is, for its fallback and an editor's grouping. */
export const SITE_FONT_KINDS = [
  'sans',
  'serif',
  'mono',
  'display',
  'hand',
] as const;
export type SiteFontKind = (typeof SITE_FONT_KINDS)[number];

export type SiteFont = {
  /** A short id an editor or an agent picks it by, as "humanist". */
  id: string;
  /** Its name in an editor, in a word or two. */
  label: string;
  /** The CSS font-family list. */
  stack: string;
  kind: SiteFontKind;
};

/** The fallback for each kind of font, after the creator's own. */
export const FONT_FALLBACKS: Record<SiteFontKind, string> = {
  sans: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  serif: "Georgia, 'Times New Roman', serif",
  mono: 'ui-monospace, Menlo, Consolas, monospace',
  display: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  hand: 'cursive',
};

/*
 * The first five are the fonts of the ready-made looks (looks.ts), written
 * the same, so a page that picked one finds it here. The rest follow
 * modernfontstacks.com: each starts with a font most devices of one kind
 * have, then near matches, then a generic family.
 */
export const SITE_FONTS = [
  {
    id: 'plain',
    label: 'Plain',
    stack: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
    kind: 'sans',
  },
  {
    id: 'rounded',
    label: 'Rounded',
    stack: "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif",
    kind: 'sans',
  },
  {
    id: 'book',
    label: 'Book',
    stack: "'Iowan Old Style', 'Palatino Linotype', Georgia, serif",
    kind: 'serif',
  },
  {
    id: 'code',
    label: 'Code',
    stack: "ui-monospace, 'SF Mono', 'Cascadia Code', Menlo, monospace",
    kind: 'mono',
  },
  {
    id: 'heavy',
    label: 'Heavy',
    stack: "'Arial Black', 'Helvetica Neue', Impact, sans-serif",
    kind: 'display',
  },
  {
    id: 'grotesque',
    label: 'Swiss',
    stack:
      "Inter, Roboto, 'Helvetica Neue', 'Arial Nova', 'Nimbus Sans', Arial, sans-serif",
    kind: 'sans',
  },
  {
    id: 'humanist',
    label: 'Humanist',
    stack:
      "Seravek, 'Gill Sans Nova', Ubuntu, Calibri, 'DejaVu Sans', source-sans-pro, sans-serif",
    kind: 'sans',
  },
  {
    id: 'geometric',
    label: 'Geometric',
    stack:
      "Avenir, Montserrat, Corbel, 'URW Gothic', source-sans-pro, sans-serif",
    kind: 'sans',
  },
  {
    id: 'elegant',
    label: 'Elegant',
    stack: "Optima, Candara, 'Noto Sans', source-sans-pro, sans-serif",
    kind: 'sans',
  },
  {
    id: 'condensed',
    label: 'Condensed',
    stack:
      "Bahnschrift, 'DIN Alternate', 'Franklin Gothic Medium', 'Nimbus Sans Narrow', sans-serif-condensed, sans-serif",
    kind: 'display',
  },
  {
    id: 'newspaper',
    label: 'Newspaper',
    stack: "Charter, 'Bitstream Charter', 'Sitka Text', Cambria, serif",
    kind: 'serif',
  },
  {
    id: 'fashion',
    label: 'Fashion',
    stack:
      "Didot, 'Bodoni MT', 'Noto Serif Display', 'URW Palladio L', P052, Sylfaen, serif",
    kind: 'serif',
  },
  {
    id: 'slab',
    label: 'Slab',
    stack:
      "Rockwell, 'Rockwell Nova', 'Roboto Slab', 'DejaVu Serif', 'Sitka Small', serif",
    kind: 'serif',
  },
  {
    id: 'antique',
    label: 'Antique',
    stack:
      "Superclarendon, 'Bookman Old Style', 'URW Bookman', 'URW Bookman L', 'Georgia Pro', Georgia, serif",
    kind: 'serif',
  },
  {
    id: 'typewriter',
    label: 'Typewriter',
    stack: "'Nimbus Mono PS', 'Courier New', monospace",
    kind: 'mono',
  },
  {
    id: 'handwritten',
    label: 'Handwritten',
    stack:
      "'Segoe Print', 'Bradley Hand', Chilanka, TSCu_Comic, casual, cursive",
    kind: 'hand',
  },
] as const satisfies readonly SiteFont[];
export type SiteFontId = (typeof SITE_FONTS)[number]['id'];

/** The font of SITE_FONTS with this id, if there is one. */
export function siteFont(id: unknown): SiteFont | undefined {
  return SITE_FONTS.find((font) => font.id === id);
}

/**
 * Only font names made of letters, digits, spaces, quotes, commas and
 * hyphens. Letters, their joining marks and digits of any script count (as
 * isSafeFontFamily takes them), so an uploaded font named "Größe" or "字体"
 * can be a page's font; nothing that could end a name or a rule inside CSS
 * does.
 */
export function isSafeFont(value: string) {
  return (
    typeof value === 'string' &&
    /^[\p{L}\p{M}\p{N}_\s"',-]{1,200}$/u.test(value)
  );
}

/**
 * Whether a name can be an uploaded font's family: 1 to 40 letters, digits,
 * spaces and hyphens, starting with a letter or digit. Letters of any
 * script count, with the marks that join them (the vowel signs of Hindi, an
 * accent typed apart from its letter). No quotes, commas or anything else
 * that could end the name inside CSS.
 */
export function isSafeFontFamily(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^[\p{L}\p{N}][\p{L}\p{M}\p{N} -]{0,39}$/u.test(value) &&
    value.trim() === value
  );
}

/**
 * A font-family list that starts with `family` (an uploaded font's name, as
 * "Inter Tight") and falls back to the device's fonts of `kind`.
 */
export function siteFontStack(
  family: string,
  kind: SiteFontKind = 'sans'
): string {
  return `'${family}', ${FONT_FALLBACKS[kind] ?? FONT_FALLBACKS.sans}`;
}

/**
 * The name in `u:<name>`, a reference to one of the page's own uploaded
 * fonts by its family, if the name is safe (isSafeFontFamily); null for
 * anything else. Rich text's font marks and text styles store an uploaded
 * font this way.
 */
export function ownFontRefName(value: unknown): string | null {
  if (typeof value !== 'string' || !value.startsWith('u:')) return null;
  const name = value.slice(2);
  return isSafeFontFamily(name) ? name : null;
}

/**
 * The font-family list for one of the page's own fonts picked for some
 * words: the font, then the page's font while it loads or if it's gone.
 */
export function ownFontList(name: string): string {
  return `'${name}', var(--site-font)`;
}

/** The first family a font-family list names, without its quotes. */
export function firstFontFamily(stack: unknown): string | undefined {
  if (typeof stack !== 'string') return undefined;
  const first = stack
    .split(',')[0]
    ?.trim()
    .replace(/^['"]|['"]$/g, '');
  return first || undefined;
}

/** The file kinds an uploaded font can be, as CSS names them. */
export const FONT_FORMATS = ['woff2', 'woff', 'truetype', 'opentype'] as const;
export type FontFormat = (typeof FONT_FORMATS)[number];

/** The file endings each kind has. */
const FORMAT_ENDINGS: Record<string, FontFormat> = {
  woff2: 'woff2',
  woff: 'woff',
  ttf: 'truetype',
  otf: 'opentype',
};

/**
 * The most font families a page can upload. A family can have several faces
 * (MAX_FONT_FACES in all), and a browser only fetches a face that words on
 * the page use, so many faces cost the page nothing until they're drawn.
 */
export const MAX_FONT_FAMILIES = 20;

/** The most faces a page can load: MAX_FONT_FAMILIES in four styles each. */
export const MAX_FONT_FACES = MAX_FONT_FAMILIES * 4;

/**
 * One file of a font the creator uploaded. A page loads it only when words
 * on the page use its family, weight and style.
 */
export type SiteFontFace = {
  /** The name the page uses for it, as "Inter Tight" (isSafeFontFamily). */
  family: string;
  /**
   * Where the file is: an https address, or a path on the page's own site
   * starting with "/". Nothing that isn't a plain address is used.
   */
  src: string;
  /** The kind of file; read from the address's ending when left out. */
  format?: FontFormat;
  /** How heavy the face is, 1 to 1000 (400 regular, 700 bold): 400 if left out. */
  weight?: number;
  /**
   * For a variable font, the heaviest weight it holds; `weight` is then the
   * lightest.
   */
  weightTo?: number;
  /** `italic` for the slanted face: `normal` if left out. */
  style?: 'normal' | 'italic';
};

/** A plain https address, or a path on the site, with nothing CSS could read as more. */
const FONT_SRC =
  /^(?:https:\/\/[a-z0-9.-]+(?::\d{1,5})?\/|\/(?!\/))[A-Za-z0-9._~%/-]{0,300}$/i;

const weightOf = (value: unknown): number | undefined =>
  typeof value === 'number' &&
  Number.isInteger(value) &&
  value >= 1 &&
  value <= 1000
    ? value
    : undefined;

/**
 * The faces that can be drawn, cleaned: a safe family name, a plain address
 * whose kind is known, a weight from 1 to 1000 and a style. Anything else is
 * left out, and at most MAX_FONT_FACES are kept, from at most
 * MAX_FONT_FAMILIES families.
 */
export function cleanFontFaces(faces: unknown): Required<SiteFontFace>[] {
  if (!Array.isArray(faces)) return [];
  const kept: Required<SiteFontFace>[] = [];
  const families = new Set<string>();
  for (const face of faces) {
    if (kept.length >= MAX_FONT_FACES) break;
    if (!face || typeof face !== 'object') continue;
    const { family, src, format, weight, weightTo, style } =
      face as SiteFontFace;
    if (!isSafeFontFamily(family)) continue;
    if (typeof src !== 'string' || !FONT_SRC.test(src)) continue;
    const ending = /\.([a-z0-9]+)$/i.exec(src)?.[1]?.toLowerCase();
    const kind =
      FONT_FORMATS.find((one) => one === format) ??
      (ending ? FORMAT_ENDINGS[ending] : undefined);
    if (!kind) continue;
    if (!families.has(family) && families.size >= MAX_FONT_FAMILIES) continue;
    families.add(family);
    const light = weightOf(weight) ?? 400;
    const heavy = weightOf(weightTo);
    kept.push({
      family,
      src,
      format: kind,
      weight: light,
      weightTo: heavy && heavy > light ? heavy : light,
      style: style === 'italic' ? 'italic' : 'normal',
    });
  }
  return kept;
}

/**
 * The @font-face rules for a page's uploaded fonts, with font-display: swap.
 * Empty when there are none. Built only from cleaned faces, so a creator's
 * typing can't add CSS of its own.
 */
export function fontFaceCss(faces: unknown): string {
  return cleanFontFaces(faces)
    .map(
      (face) =>
        `@font-face{font-family:"${face.family}";src:url("${face.src}") format("${face.format}");` +
        `font-weight:${face.weight === face.weightTo ? face.weight : `${face.weight} ${face.weightTo}`};` +
        `font-style:${face.style};font-display:swap}`
    )
    .join('\n');
}

/**
 * The uploaded faces worth preloading: the upright face of the family each
 * of `fonts` starts with (the page's font and heading font), nearest to
 * regular weight, so the first paint swaps once. At most two.
 */
export function fontPreloads(
  faces: unknown,
  fonts: readonly (string | undefined)[]
): { href: string; type: string }[] {
  const clean = cleanFontFaces(faces);
  const wanted = [...new Set(fonts.map(firstFontFamily).filter(Boolean))];
  const found: { href: string; type: string }[] = [];
  for (const family of wanted) {
    const upright = clean
      .filter((face) => face.family === family && face.style === 'normal')
      .sort(
        (a, b) =>
          Math.abs(Math.min(Math.max(400, a.weight), a.weightTo) - 400) -
          Math.abs(Math.min(Math.max(400, b.weight), b.weightTo) - 400)
      )[0];
    if (upright && !found.some((one) => one.href === upright.src)) {
      found.push({
        href: upright.src,
        type: `font/${upright.format === 'truetype' ? 'ttf' : upright.format === 'opentype' ? 'otf' : upright.format}`,
      });
    }
  }
  return found.slice(0, 2);
}

/**
 * A reference to a font, as a setting stores it:
 *
 *   heading       the page's heading font (or its font, when it has none)
 *   text          the page's font
 *   d:<id>        a device font from SITE_FONTS, as "d:humanist"; a bare id,
 *                 as text styles saved before references, means the same
 *   g:<id>        a family from the free catalogue, as "g:playfair-display"
 *   u:<id>        a font the creator uploaded, by its id
 */
export type FontRef =
  'heading' | 'text' | `d:${string}` | `g:${string}` | `u:${string}`;

/** What a reference names, once read. */
export type ParsedFontRef =
  | { kind: 'heading' }
  | { kind: 'text' }
  | { kind: 'device'; id: string }
  | { kind: 'catalogue'; id: string }
  | { kind: 'upload'; id: string };

/** An id after a reference's prefix: lowercase letters, digits and hyphens. */
const REF_ID = /^[a-z0-9][a-z0-9-]{0,63}$/;

/**
 * What a font reference names, or undefined when it isn't one (a free-text
 * font list, an empty value, anything else). Only checks the shape: whether
 * the font exists is resolveFont's job.
 */
export function parseFontRef(value: unknown): ParsedFontRef | undefined {
  if (typeof value !== 'string') return undefined;
  if (value === 'heading' || value === 'text') return { kind: value };
  if (siteFont(value)) return { kind: 'device', id: value };
  const prefix = value.slice(0, 2);
  const id = value.slice(2);
  if (!REF_ID.test(id)) return undefined;
  if (prefix === 'd:') return { kind: 'device', id };
  if (prefix === 'g:') return { kind: 'catalogue', id };
  if (prefix === 'u:') return { kind: 'upload', id };
  return undefined;
}

/** A font the creator uploaded, as a reference finds it. */
export type UploadedFont = {
  /** The id `u:<id>` names it by. */
  id: string;
  /** Its family, as its SiteFontFace rules name it (isSafeFontFamily). */
  family: string;
  /** The device fonts it falls back to: sans if left out. */
  kind?: SiteFontKind;
};

/** What resolving a reference can use beyond the built-in lists. */
export type FontContext = {
  /** The page's uploaded fonts, for `u:` references. */
  uploads?: readonly UploadedFont[];
};

/** The page's heading font, falling back to its font, as CSS. */
export const HEADING_FONT_VAR = 'var(--site-heading-font, var(--site-font))';
/** The page's font, as CSS. */
export const TEXT_FONT_VAR = 'var(--site-font)';

/**
 * The font-family list for a font reference, or for a free-text list saved
 * before references (kept as it is when it's safe). Undefined for a
 * reference to a font that doesn't exist and for anything unsafe, so the
 * words keep the font around them.
 */
export function resolveFont(
  value: unknown,
  context: FontContext = {}
): string | undefined {
  const ref = parseFontRef(value);
  if (!ref) {
    return typeof value === 'string' && value.trim() && isSafeFont(value)
      ? value
      : undefined;
  }
  switch (ref.kind) {
    case 'heading':
      return HEADING_FONT_VAR;
    case 'text':
      return TEXT_FONT_VAR;
    case 'device':
      return siteFont(ref.id)?.stack;
    case 'catalogue': {
      const family = catalogueFamily(ref.id);
      if (!family) return undefined;
      const kind = catalogueFontKind(family);
      // The sized device font comes first while the family loads, so words
      // take the same room before and after (font-catalogue.ts).
      const fallback = catalogueFallbackFamily(family);
      return fallback
        ? `'${family.family}', '${fallback}', ${FONT_FALLBACKS[kind]}`
        : siteFontStack(family.family, kind);
    }
    case 'upload': {
      const font = context.uploads?.find((one) => one.id === ref.id);
      return font && isSafeFontFamily(font.family)
        ? siteFontStack(font.family, font.kind)
        : undefined;
    }
  }
}

/** A font with its weight and style, as a setting stores them. */
export type FontChoice = {
  font?: unknown;
  /** 1 to 1000; for a catalogue family, the nearest weight it has. */
  weight?: unknown;
  italic?: unknown;
};

/**
 * The CSS for a font choice: its font-family list, weight and style, each
 * only when it's set and safe. A catalogue family's weight snaps to one it
 * has, so the browser never draws a fake bold; a family with no italic gets
 * no font-style, so the browser never slants it.
 */
export function fontRefCss(
  choice: FontChoice,
  context: FontContext = {}
): { fontFamily?: string; fontWeight?: number; fontStyle?: 'italic' } {
  const css: {
    fontFamily?: string;
    fontWeight?: number;
    fontStyle?: 'italic';
  } = {};
  const family = resolveFont(choice.font, context);
  if (family) css.fontFamily = family;
  const ref = parseFontRef(choice.font);
  const catalogued =
    ref?.kind === 'catalogue' ? catalogueFamily(ref.id) : undefined;
  const weight = weightOf(choice.weight);
  if (weight)
    css.fontWeight = catalogued ? catalogueWeight(catalogued, weight) : weight;
  if (choice.italic === true && (!catalogued || catalogued.italic))
    css.fontStyle = 'italic';
  return css;
}

/**
 * The catalogue families a page's font values name, each once, in order:
 * what a page loads @font-face rules for (catalogueFontFaceCss). Values
 * that aren't `g:` references to a family that exists are skipped.
 */
export function catalogueFontsIn(values: Iterable<unknown>): string[] {
  const found: string[] = [];
  for (const value of values) {
    const ref = parseFontRef(value);
    if (
      ref?.kind === 'catalogue' &&
      catalogueFamily(ref.id) &&
      !found.includes(ref.id)
    )
      found.push(ref.id);
  }
  return found;
}
