import type { CSSProperties } from 'react';
import {
  CASE_CSS,
  TEXT_STYLE_FIELDS,
  cleanTextStyle,
  LIGATURES_CSS,
  NUMBERS_CSS,
  textStyleFont,
  type TextStyle,
} from './text-style';
import {
  MAX_SCALE_SIZE,
  TYPE_ROLES,
  TYPE_ROLE_LABELS,
  scaleSizeCss,
  type TypeRole,
} from './type-scale';
import {
  TEXT_PARTS,
  TEXT_PART_LABELS,
  TEXT_PART_SELECTORS,
  type TextPart,
} from './text-parts';
import { parseFontRef } from './typography';
import { BLOCK_PARTS } from './block-parts';

/*
 * A section's own text styles (ui#466, Levuche/app#1141): for each kind of
 * words a section draws (its titles, the lines under them, its paragraphs,
 * labels, names and so on, text-parts.ts), one of the page's named styles
 * (type-scale.ts) and any field set over it:
 *
 *   <LinkCard textStyles={{
 *     title: { role: 'body', weight: '800' },
 *     detail: { family: 'g:inter', size: 14, case: 'upper' },
 *   }} />
 *
 * Which wins, from strongest: a card's own style (titleStyle, an inline
 * style), then the section's fields here, then the page style the section
 * picked for those words, then the page's own style for them.
 *
 * Block draws it (look.ts) the way it draws a button style: each field set
 * becomes a CSS variable on the section (`--ts-<part>-<field>`) and a word
 * in its `data-text-style` (`title-size`), and tokens.css applies only the
 * words it finds. A picked page style is the word `title:body`, which the
 * page's type scale sheet reads (typeScaleCss). With nothing set, no
 * attribute and no variable are written, so a section saved before this
 * draws byte for byte as it did (Levuche/app#1140 pins that).
 */

/** One kind of words' style: a page style to start from, then fields. */
export type SectionTextStyle = TextStyle & { role?: TypeRole };

/** A section's text styles, by the words they reach. */
export type SectionTextStyles = Partial<Record<TextPart, SectionTextStyle>>;

/** The fields tokens.css reads, as the words in `data-text-style`. */
export const TEXT_STYLE_PROPS = [
  'font',
  'size',
  'weight',
  'spacing',
  'line',
  'case',
  'italic',
  'color',
  // ui#472
  'width',
  'numbers',
  'caps',
  'ligatures',
] as const;
export type TextStyleProp = (typeof TEXT_STYLE_PROPS)[number];

/** The CSS property each field sets. */
const PROP_CSS: Record<TextStyleProp, string> = {
  font: 'font-family',
  size: 'font-size',
  weight: 'font-weight',
  spacing: 'letter-spacing',
  line: 'line-height',
  case: 'text-transform',
  italic: 'font-style',
  color: 'color',
  width: 'font-stretch',
  numbers: 'font-variant-numeric',
  caps: 'font-variant-caps',
  ligatures: 'font-variant-ligatures',
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

/** The styles with only what a page can use: every part and field checked. */
export function cleanSectionTextStyles(
  styles: unknown
): SectionTextStyles | null {
  if (!isRecord(styles)) return null;
  const clean: SectionTextStyles = {};
  for (const part of TEXT_PARTS) {
    const raw = styles[part];
    if (!isRecord(raw)) continue;
    const style: SectionTextStyle = {
      ...cleanTextStyle(raw, { maxSize: MAX_SCALE_SIZE }),
    };
    if (TYPE_ROLES.includes(raw.role as TypeRole))
      style.role = raw.role as TypeRole;
    if (Object.keys(style).length) clean[part] = style;
  }
  return Object.keys(clean).length ? clean : null;
}

const rem = (px: number) => `${Math.round((px / 16) * 10000) / 10000}rem`;

/** The value each field set draws with, by field. */
function propValues(
  style: SectionTextStyle
): Partial<Record<TextStyleProp, string>> {
  const values: Partial<Record<TextStyleProp, string>> = {};
  const font = textStyleFont(style.family);
  if (font) values.font = font;
  if (style.size !== undefined) values.size = scaleSizeCss(style.size);
  if (style.weight) values.weight = style.weight;
  if (style.spacing !== undefined) values.spacing = rem(style.spacing);
  if (style.lineHeight !== undefined) values.line = String(style.lineHeight);
  if (style.case) values.case = CASE_CSS[style.case];
  if (style.italic !== undefined)
    values.italic = style.italic ? 'italic' : 'normal';
  const ink = style.color ?? 'currentColor';
  if (style.opacity !== undefined)
    values.color = `color-mix(in srgb, ${ink} ${style.opacity}%, transparent)`;
  else if (style.color) values.color = style.color;
  if (style.width !== undefined) values.width = `${style.width}%`;
  if (style.numbers) values.numbers = NUMBERS_CSS[style.numbers];
  if (style.smallCaps !== undefined)
    values.caps = style.smallCaps ? 'small-caps' : 'normal';
  if (style.ligatures) values.ligatures = LIGATURES_CSS[style.ligatures];
  return values;
}

/** The variable a part's field is drawn from. */
export const textStyleVar = (part: TextPart, prop: TextStyleProp) =>
  `--ts-${part}-${prop}`;

/**
 * What Block writes for a section's text styles: the CSS variables and the
 * `data-text-style` words tokens.css and the page's type scale read.
 * Nothing for none.
 */
export function sectionTextStyleProps(styles: unknown): {
  style: CSSProperties;
  'data-text-style'?: string;
} {
  const clean = cleanSectionTextStyles(styles);
  if (!clean) return { style: {} };
  const vars: Record<string, string> = {};
  const words: string[] = [];
  for (const part of TEXT_PARTS) {
    const style = clean[part];
    if (!style) continue;
    if (style.role) words.push(`${part}:${style.role}`);
    const values = propValues(style);
    for (const prop of TEXT_STYLE_PROPS) {
      const value = values[prop];
      if (value === undefined) continue;
      vars[textStyleVar(part, prop)] = value;
      words.push(`${part}-${prop}`);
    }
  }
  if (!words.length) return { style: {} };
  return { style: vars as CSSProperties, 'data-text-style': words.join(' ') };
}

/**
 * The attribute a rule reads, repeated to outrank the page's type scale
 * (its rules for a picked style reach 0,5,0 before the part), so a
 * section's own field always wins over a page style. A card's own inline
 * style still wins.
 */
const OWN = (word: string) => `[data-text-style~='${word}']`.repeat(5);

/**
 * The rules tokens.css holds for section text styles, one per part and
 * field. tokens.css must hold exactly these (e2e/section-text-style.spec
 * checks it); regenerate them with this after changing the parts.
 */
export function sectionTextStyleRules(): string {
  const rules: string[] = [];
  for (const part of TEXT_PARTS)
    for (const prop of TEXT_STYLE_PROPS)
      rules.push(
        `${OWN(`${part}-${prop}`)} ${TEXT_PART_SELECTORS[part]} {\n  ${PROP_CSS[prop]}: var(${textStyleVar(part, prop)});\n}`
      );
  return rules.join('\n');
}

/** The free fonts a section's styles name, by catalogue id, each once. */
export function sectionTextStyleCatalogueFonts(styles: unknown): string[] {
  const clean = cleanSectionTextStyles(styles);
  if (!clean) return [];
  const ids = new Set<string>();
  for (const part of TEXT_PARTS) {
    const ref = parseFontRef(clean[part]?.family);
    if (ref?.kind === 'catalogue') ids.add(ref.id);
  }
  return [...ids];
}

/**
 * The kinds of words a block draws, for the editor to offer only those:
 * every section has a title; the rest from the parts it draws
 * (block-parts.ts). An unknown block offers them all.
 */
export function blockTextParts(blockId: string): TextPart[] {
  const own = BLOCK_PARTS[blockId];
  if (!own) return [...TEXT_PARTS];
  const parts = new Set<string>(own);
  return TEXT_PARTS.filter((part) => part === 'title' || parts.has(part));
}

/** The fields of one kind of words' style, in the order an editor shows them. */
export const SECTION_TEXT_STYLE_FIELDS = [
  {
    name: 'role',
    label: 'Page style',
    type: 'choice',
    options: TYPE_ROLES,
    optionLabels: Object.fromEntries(
      TYPE_ROLES.map((role) => [role, TYPE_ROLE_LABELS[role].label])
    ) as Record<TypeRole, string>,
    // Five styles with longer names than fit a row of buttons on a phone.
    control: 'menu',
    help: 'One of the page’s text styles to start from, as Body for a title that should read like a paragraph. Left unset, the page’s own style for these words. The fields below change it further.',
  },
  ...TEXT_STYLE_FIELDS.map((field) =>
    field.name === 'size' ? { ...field, max: MAX_SCALE_SIZE } : field
  ),
] as const;

/** The setting groups for a section's text styles, one per kind of words. */
export const SECTION_TEXT_STYLE_GROUPS = TEXT_PARTS.map((part) => ({
  name: part,
  label: TEXT_PART_LABELS[part],
  type: 'group' as const,
  fields: SECTION_TEXT_STYLE_FIELDS,
}));
