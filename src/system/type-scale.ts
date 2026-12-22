import type { SiteLookName } from './looks';
import { firstFontFamily, parseFontRef } from './typography';
import {
  CASE_CSS,
  cleanTextStyle,
  textFeatureCss,
  textStyleFont,
  type TextStyle,
} from './text-style';
import { TEXT_PARTS, TEXT_PART_SELECTORS } from './text-parts';

/*
 * The page's type scale (ui#465, Levuche/app#1141): five named text styles
 * a creator sets once in the Design tab, and every section takes them
 * unless a section sets its own (BlockLook `textStyles`, ui#466) or a card
 * its own (`titleStyle`, ui#306):
 *
 *   <CreatorTheme theme={{ typeScale: {
 *     title: { family: 'g:playfair-display', size: 40, weight: '700' },
 *     body: { lineHeight: 1.6 },
 *   } }}>
 *
 * Each style is a TextStyle (font, size, weight, letter spacing, line
 * height, case, italic, colour, strength), every field optional: a field
 * left out keeps what the page draws today. A page with no scale writes
 * nothing at all, so pages made before this draw byte for byte as they did
 * (Levuche/app#1140 pins that). Resetting a style to the theme is leaving it
 * out.
 *
 * The scale is drawn as one small style sheet under the page's element
 * (`data-type-scale`), not as a style on every element, so it reaches every
 * section without each one knowing. Which words each style reaches:
 *
 * - title: each section's own title (h1 and h2, as headingColor reaches)
 * - subtitle: the titles inside a section, a card's, a link's or an item's
 * - body: paragraphs, details, answers and quotes
 * - small: small print, labels, captions and lines of facts
 * - button: buttons and links drawn as buttons
 *
 * Plain data and functions.
 */

/** The named styles, in the order the Design tab shows them. */
export const TYPE_ROLES = [
  'title',
  'subtitle',
  'body',
  'small',
  'button',
] as const;
export type TypeRole = (typeof TYPE_ROLES)[number];

/** The page's named styles; each left out draws as the page does today. */
export type TypeScale = Partial<Record<TypeRole, TextStyle>>;

/** Each style's name and what it reaches, in creators' words. */
export const TYPE_ROLE_LABELS: Record<
  TypeRole,
  { label: string; help: string }
> = {
  title: { label: 'Title', help: 'Each section’s title.' },
  subtitle: {
    label: 'Subtitle',
    help: 'The titles inside a section: a card’s, a link’s, a question’s.',
  },
  body: {
    label: 'Body',
    help: 'Paragraphs, descriptions, answers and quotes.',
  },
  small: {
    label: 'Small',
    help: 'Small print: labels, captions, dates and prices’ notes.',
  },
  button: { label: 'Button', help: 'Buttons and links drawn as buttons.' },
};

/** The largest size a page's style can take, in px (titles go large). */
export const MAX_SCALE_SIZE = 96;

/**
 * Which words each style reaches, as selectors inside a section. Sections
 * mark their words with `data-part` (parts.ts, checked by e2e/parts.spec);
 * section titles are h1 and h2 (as tokens.css's heading colours).
 */
export const TYPE_ROLE_SELECTORS: Record<TypeRole, string> = {
  title:
    ":is(h1, h2, :where([data-rich-style='title'])):not([data-part='name'])",
  subtitle: "[data-part='title']:not(h1, h2)",
  body: ":is([data-part='text'], [data-part='detail'], [data-part='quote'])",
  small: ":is([data-part='meta'], [data-part='label'], [data-part='caption'])",
  button: "[data-part='button']",
};

/** The variable a section with its own font sets, for each style. */
const OWN_FONT_VAR: Record<TypeRole, string> = {
  title: '--site-heading-font',
  subtitle: '--site-heading-font',
  body: '--site-font:',
  small: '--site-font:',
  button: '--site-font:',
};

/** The scale with only what a page can use: every style checked. */
export function cleanTypeScale(scale: unknown): TypeScale | null {
  if (!scale || typeof scale !== 'object' || Array.isArray(scale)) return null;
  const raw = scale as Record<string, unknown>;
  const clean: TypeScale = {};
  for (const role of TYPE_ROLES) {
    const style = cleanTextStyle(raw[role], { maxSize: MAX_SCALE_SIZE });
    if (style) clean[role] = style;
  }
  return Object.keys(clean).length ? clean : null;
}

const rem = (px: number) => `${Math.round((px / 16) * 10000) / 10000}rem`;

/**
 * A size as CSS. Large sizes (28 px and up) shrink on narrow screens, as
 * the page's own titles do, down to three quarters on a phone; smaller
 * sizes stay as set.
 */
export function scaleSizeCss(px: number): string {
  if (px < 28) return rem(px);
  const least = rem(Math.round(px * 0.75 * 100) / 100);
  return `clamp(${least}, ${rem(px * 0.6)} + 2.5vw, ${rem(px)})`;
}

/**
 * The declarations a text style draws, as CSS text (no braces), without its
 * font, which typeScaleCss writes on its own.
 */
export function textStyleDeclarations(style: TextStyle | null): string[] {
  if (!style) return [];
  const out: string[] = [];
  if (style.size !== undefined)
    out.push(`font-size:${scaleSizeCss(style.size)}`);
  if (style.weight) out.push(`font-weight:${style.weight}`);
  if (style.spacing !== undefined)
    out.push(`letter-spacing:${rem(style.spacing)}`);
  if (style.lineHeight !== undefined)
    out.push(`line-height:${style.lineHeight}`);
  if (style.case) out.push(`text-transform:${CASE_CSS[style.case]}`);
  if (style.italic !== undefined)
    out.push(`font-style:${style.italic ? 'italic' : 'normal'}`);
  for (const [property, value] of textFeatureCss(style))
    out.push(`${property}:${value}`);
  const ink = style.color ?? 'currentColor';
  if (style.opacity !== undefined)
    out.push(`color:color-mix(in srgb, ${ink} ${style.opacity}%, transparent)`);
  else if (style.color) out.push(`color:${style.color}`);
  return out;
}

/**
 * The page's scale as a style sheet under its element (CreatorTheme puts it
 * on the page with `data-type-scale`), or "" for a page with none. Only the
 * fields a style sets are written, so everything else keeps what the page
 * draws. A card's own text style (an inline style) still wins, and so does
 * a section's own (tokens.css, `data-text-style`).
 */
export function typeScaleCss(scale: unknown): string {
  const clean = cleanTypeScale(scale);
  if (!clean) return '';
  const rules: string[] = [];
  for (const role of TYPE_ROLES) {
    const style = clean[role] ?? null;
    const selector = TYPE_ROLE_SELECTORS[role];
    const declarations = textStyleDeclarations(style);
    if (declarations.length)
      rules.push(
        `[data-type-scale] [data-block] ${selector}{${declarations.join(';')}}`
      );
    // A section with its own font keeps it: its element carries the
    // font's variable (lookProps), so the page's font skips it.
    const font = textStyleFont(style?.family);
    if (font)
      rules.push(
        `[data-type-scale] [data-block]:not([style*='${OWN_FONT_VAR[role]}']) ${selector}{font-family:${font}}`
      );
    // Words a section points at this style (its `textStyles`, ui#466, as
    // the word `detail:title` in data-text-style) take all of it, font too:
    // the section picked it. The word is written twice so these outrank
    // every rule above, its font rules included (0,4,1); the section's own
    // fields outrank these in turn (tokens.css).
    const picked = font
      ? [...declarations, `font-family:${font}`]
      : declarations;
    if (picked.length)
      rules.push(
        `${TEXT_PARTS.map(
          (part) =>
            `[data-type-scale] [data-block]${`[data-text-style~='${part}:${role}']`.repeat(2)} ${TEXT_PART_SELECTORS[part]}`
        ).join(',')}{${picked.join(';')}}`
      );
  }
  return rules.join('\n');
}

/** The free fonts a scale's styles name, by catalogue id, each once. */
export function typeScaleCatalogueFonts(scale: unknown): string[] {
  const clean = cleanTypeScale(scale);
  if (!clean) return [];
  const ids = new Set<string>();
  for (const role of TYPE_ROLES) {
    const ref = parseFontRef(clean[role]?.family);
    if (ref?.kind === 'catalogue') ids.add(ref.id);
  }
  return [...ids];
}

/**
 * Styles that suit each ready-made look (looks.ts), which the Design tab
 * offers as a starting scale. None of them is drawn until a creator picks
 * it: a page keeps what it has.
 */
export const LOOK_TYPE_SCALES: Record<SiteLookName, TypeScale> = {
  clean: {
    title: {
      family: 'heading',
      weight: '700',
      spacing: -0.5,
      lineHeight: 1.15,
    },
    subtitle: { weight: '600' },
    body: { lineHeight: 1.6 },
    small: { size: 13 },
  },
  soft: {
    title: { family: 'heading', weight: '800', lineHeight: 1.2 },
    subtitle: { weight: '700' },
    body: { lineHeight: 1.65 },
    small: { size: 13 },
  },
  bold: {
    title: {
      family: 'heading',
      weight: '900',
      case: 'upper',
      spacing: -0.5,
      lineHeight: 1,
    },
    subtitle: { weight: '800' },
    body: { lineHeight: 1.5 },
    button: { weight: '800', case: 'upper', spacing: 0.5 },
  },
  night: {
    title: { family: 'heading', weight: '700', spacing: -0.5 },
    body: { lineHeight: 1.6, opacity: 90 },
    small: { size: 13, opacity: 80 },
  },
  paper: {
    title: { family: 'heading', weight: '600', lineHeight: 1.2 },
    subtitle: { italic: true, weight: '600' },
    body: { lineHeight: 1.7 },
    small: { size: 13, italic: true },
  },
  terminal: {
    title: { family: 'heading', weight: '700', case: 'lower' },
    subtitle: { weight: '700' },
    small: { size: 12, case: 'upper', spacing: 1 },
    button: { case: 'lower' },
  },
};

/** The look's starting scale, or none for a look without one. */
export function lookTypeScale(look: unknown): TypeScale | undefined {
  return typeof look === 'string' && look in LOOK_TYPE_SCALES
    ? LOOK_TYPE_SCALES[look as SiteLookName]
    : undefined;
}

/** The first family a style names, for an editor's preview line. */
export function typeRoleFamily(style: TextStyle | undefined) {
  return firstFontFamily(textStyleFont(style?.family));
}
