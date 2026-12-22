import { catalogueFamily, type CatalogueScript } from './font-catalogue';
import {
  cleanSectionTextStyles,
  type SectionTextStyles,
} from './section-text-style';
import { TEXT_PARTS, type TextPart } from './text-parts';
import { cleanTextStyle, textStyleIssue, type TextStyle } from './text-style';
import {
  MAX_SCALE_SIZE,
  TYPE_ROLES,
  cleanTypeScale,
  type TypeRole,
} from './type-scale';
import { parseFontRef } from './typography';
import { contrastRatio } from './contrast';
import { isRichDocText, parseRichText, type RichInline } from './rich-text';

/*
 * Warnings for text that's hard to read (ui#467, Levuche/app#1141): words
 * too faint for their card, paragraphs too small for a phone, thin letters
 * at a small size, and a free font without the letters the words are
 * written in. The editor shows each beside the setting it comes from, with
 * a way to fix it. None of them stops a page from being saved: a creator
 * may keep a choice on purpose.
 *
 *   textReadabilityIssues({ size: 12, weight: '200', color: '#bbbbbb' },
 *     { kind: 'body', fill: '#ffffff' })
 *   // → contrast, small and thin, each with a message and a fix
 *
 * typeScaleIssues checks the page's named styles, sectionTextStyleIssues a
 * section's own. Plain functions.
 */

/** What a warning is about. */
export const READABILITY_KINDS = [
  'contrast',
  'small',
  'thin',
  'script',
] as const;
export type ReadabilityKind = (typeof READABILITY_KINDS)[number];

export type ReadabilityIssue = {
  kind: ReadabilityKind;
  /** What's wrong, in creators' words. */
  message: string;
  /** What to change, in creators' words. */
  fix: string;
  /** For contrast: the ratio the words reach. */
  ratio?: number;
};

/** What the words are, which sets how small they may be. */
export type WordsKind = 'title' | 'body' | 'small';

/** The smallest a paragraph reads well on a phone, in px. */
export const MIN_BODY_SIZE = 14;
/** The smallest small print reads at all, in px. */
export const MIN_SMALL_SIZE = 12;
/** Weights this light or lighter (Light, Extra light, Thin)… */
export const THIN_WEIGHT = 300;
/** …fade on many screens below this size, in px. */
export const THIN_UNDER = 20;

/** The kind of words each page style reaches. */
export const TYPE_ROLE_KINDS: Record<TypeRole, WordsKind> = {
  title: 'title',
  subtitle: 'title',
  body: 'body',
  small: 'small',
  button: 'small',
};

/** The kind of each sort of words a section can style. */
export const TEXT_PART_KINDS: Record<TextPart, WordsKind> = {
  title: 'title',
  value: 'title',
  detail: 'body',
  text: 'body',
  quote: 'body',
  label: 'small',
  name: 'small',
  meta: 'small',
  caption: 'small',
  message: 'small',
  price: 'small',
};

/** The scripts words can be written in, as far as these checks tell. */
export type TextScript =
  | CatalogueScript
  | 'cyrillic'
  | 'greek'
  | 'hebrew'
  | 'telugu'
  | 'gurmukhi'
  | 'thai'
  | 'han'
  | 'korean';

/** Each script's name in creators' words. */
export const TEXT_SCRIPT_LABELS: Record<TextScript, string> = {
  latin: 'Latin',
  'latin-ext': 'accented Latin',
  devanagari: 'Devanagari (Hindi)',
  gujarati: 'Gujarati',
  bengali: 'Bengali',
  tamil: 'Tamil',
  arabic: 'Arabic',
  japanese: 'Japanese',
  cyrillic: 'Cyrillic',
  greek: 'Greek',
  hebrew: 'Hebrew',
  telugu: 'Telugu',
  gurmukhi: 'Gurmukhi',
  thai: 'Thai',
  han: 'Chinese characters',
  korean: 'Korean',
};

/** Unicode blocks for each script, as [first, last] code points. */
const SCRIPT_RANGES: readonly [TextScript, number, number][] = [
  ['latin', 0x41, 0x5a],
  ['latin', 0x61, 0x7a],
  ['latin', 0xc0, 0xff],
  ['latin-ext', 0x100, 0x24f],
  ['latin-ext', 0x1e00, 0x1eff],
  ['greek', 0x370, 0x3ff],
  ['cyrillic', 0x400, 0x52f],
  ['hebrew', 0x590, 0x5ff],
  ['arabic', 0x600, 0x6ff],
  ['arabic', 0x750, 0x77f],
  ['arabic', 0xfb50, 0xfdff],
  ['arabic', 0xfe70, 0xfeff],
  ['devanagari', 0x900, 0x97f],
  ['devanagari', 0xa8e0, 0xa8ff],
  ['bengali', 0x980, 0x9ff],
  ['gurmukhi', 0xa00, 0xa7f],
  ['gujarati', 0xa80, 0xaff],
  ['tamil', 0xb80, 0xbff],
  ['telugu', 0xc00, 0xc7f],
  ['thai', 0xe00, 0xe7f],
  // Kana are Japanese alone; Chinese characters are shared by Chinese and
  // Japanese (kanji), so a Japanese font covers them too (see missingScripts).
  ['japanese', 0x3040, 0x30ff],
  ['japanese', 0x31f0, 0x31ff],
  ['han', 0x3400, 0x4dbf],
  ['han', 0x4e00, 0x9fff],
  ['korean', 0x1100, 0x11ff],
  ['korean', 0x3130, 0x318f],
  ['korean', 0xac00, 0xd7af],
];

/** The scripts a page language is written in. */
const LANGUAGE_SCRIPTS: Record<string, TextScript> = {
  hi: 'devanagari',
  mr: 'devanagari',
  ne: 'devanagari',
  ru: 'cyrillic',
  uk: 'cyrillic',
  el: 'greek',
  ar: 'arabic',
  ur: 'arabic',
  fa: 'arabic',
  he: 'hebrew',
  bn: 'bengali',
  ta: 'tamil',
  te: 'telugu',
  gu: 'gujarati',
  pa: 'gurmukhi',
  th: 'thai',
  zh: 'han',
  ja: 'japanese',
  ko: 'korean',
};

/** The script a page language is written in, if it's one this knows. */
export function languageScript(language: unknown): TextScript | undefined {
  if (typeof language !== 'string') return undefined;
  const base = language.split('-')[0]!.toLowerCase();
  return Object.hasOwn(LANGUAGE_SCRIPTS, base)
    ? LANGUAGE_SCRIPTS[base]
    : undefined;
}

/** The scripts the letters of some words are written in, each once. */
export function textScripts(text: unknown): TextScript[] {
  if (typeof text !== 'string') return [];
  const found = new Set<TextScript>();
  for (const char of text) {
    const code = char.codePointAt(0)!;
    for (const [script, first, last] of SCRIPT_RANGES)
      if (code >= first && code <= last) found.add(script);
  }
  return [...found];
}

/**
 * The scripts a font lacks of those given, for a free font from the
 * catalogue; [] for any other font, which can't be checked here.
 */
export function missingScripts(
  family: unknown,
  scripts: readonly TextScript[]
): TextScript[] {
  const ref = parseFontRef(family);
  if (ref?.kind !== 'catalogue') return [];
  const font = catalogueFamily(ref.id);
  if (!font) return [];
  const has = new Set<string>(font.scripts);
  // A Japanese font draws the Chinese characters Japanese is written with.
  if (has.has('japanese')) has.add('han');
  return scripts.filter((script) => !has.has(script));
}

const SIZE_LIMIT: Record<WordsKind, number> = {
  title: 0,
  body: MIN_BODY_SIZE,
  small: MIN_SMALL_SIZE,
};

/** What a page or a card draws words at when a style sets no size, in px. */
const USUAL_SIZE: Record<WordsKind, number> = {
  title: 24,
  body: 16,
  small: 13,
};

export type ReadabilityContext = {
  /** What the words are. */
  kind: WordsKind;
  /** The colour the words sit on, for contrast. Left out, not checked. */
  fill?: string;
  /** The words' colour where the style sets none. */
  ink?: string;
  /** Some of the words, for the script check. */
  text?: string;
  /** The page's language, as "hi", for the script check. */
  language?: string;
};

/** Every warning for one text style, in the order an editor lists them. */
export function textReadabilityIssues(
  style: unknown,
  context: ReadabilityContext
): ReadabilityIssue[] {
  const clean: TextStyle | null = cleanTextStyle(style, {
    maxSize: MAX_SCALE_SIZE,
  });
  if (!clean) return [];
  const issues: ReadabilityIssue[] = [];
  const size = clean.size ?? USUAL_SIZE[context.kind];
  if (context.fill) {
    const contrast = textStyleIssue(clean, {
      fill: context.fill,
      ink: context.ink,
      usualSize: USUAL_SIZE[context.kind],
    });
    if (contrast)
      issues.push({
        kind: 'contrast',
        ratio: contrast.ratio,
        message: contrast.message,
        fix: 'Pick a colour further from the card’s, or raise the strength.',
      });
  }
  const least = SIZE_LIMIT[context.kind];
  if (clean.size !== undefined && clean.size < least)
    issues.push({
      kind: 'small',
      message:
        context.kind === 'body'
          ? `Paragraphs under ${least} px are hard to read on a phone.`
          : `Words under ${least} px are hard to read at all.`,
      fix:
        context.kind === 'body'
          ? 'Try 15 or 16 px.'
          : `Try ${least} px or more.`,
    });
  const weight = Number(clean.weight ?? 400);
  if (weight <= THIN_WEIGHT && size < THIN_UNDER && context.kind !== 'title')
    issues.push({
      kind: 'thin',
      message: 'Letters this thin fade on many screens at this size.',
      fix: `Try Regular, or ${THIN_UNDER} px and larger.`,
    });
  const scripts = new Set(textScripts(context.text));
  const base = context.language?.toLowerCase().split('-')[0];
  if (base && LANGUAGE_SCRIPTS[base]) scripts.add(LANGUAGE_SCRIPTS[base]);
  const missing = missingScripts(clean.family, [...scripts]);
  if (missing.length) {
    const names = missing.map((script) => TEXT_SCRIPT_LABELS[script]);
    issues.push({
      kind: 'script',
      message: `This font has no ${names.join(' or ')} letters, so those words show in another font.`,
      fix: 'Pick a font that has them: the font list can show only those.',
    });
  }
  return issues;
}

type ScaleContext = Omit<ReadabilityContext, 'kind'>;

/** Warnings for each of the page's named styles that has any. */
export function typeScaleIssues(
  scale: unknown,
  context: ScaleContext = {}
): Partial<Record<TypeRole, ReadabilityIssue[]>> {
  const clean = cleanTypeScale(scale);
  const out: Partial<Record<TypeRole, ReadabilityIssue[]>> = {};
  if (!clean) return out;
  for (const role of TYPE_ROLES) {
    const issues = textReadabilityIssues(clean[role], {
      ...context,
      kind: TYPE_ROLE_KINDS[role],
    });
    if (issues.length) out[role] = issues;
  }
  return out;
}

/**
 * Warnings for each kind of words a section styles on its own. The page
 * style a section picks is checked as the page's (typeScaleIssues); here
 * only the section's own fields, as the kind of words they reach.
 */
export function sectionTextStyleIssues(
  styles: unknown,
  context: ScaleContext = {}
): Partial<Record<TextPart, ReadabilityIssue[]>> {
  const clean: SectionTextStyles | null = cleanSectionTextStyles(styles);
  const out: Partial<Record<TextPart, ReadabilityIssue[]>> = {};
  if (!clean) return out;
  for (const part of TEXT_PARTS) {
    const style = clean[part];
    if (!style) continue;
    const issues = textReadabilityIssues(style, {
      ...context,
      kind: TEXT_PART_KINDS[part],
    });
    if (issues.length) out[part] = issues;
  }
  return out;
}

/** The least contrast words in a colour of their own need (WCAG AA). */
export const MIN_MARK_CONTRAST = 4.5;

/**
 * Warnings for a rich document's own marks (app#1150): words in a colour
 * too faint for the card they sit on, and words in a font without the
 * letters they're written in. Markdown has no such marks, so gives none.
 */
export function richTextIssues(
  text: unknown,
  context: { fill?: string; language?: string }
): ReadabilityIssue[] {
  if (typeof text !== 'string' || !isRichDocText(text)) return [];
  const issues: ReadabilityIssue[] = [];
  const seen = new Set<string>();
  const walk = (nodes: RichInline[], color?: string, font?: string) => {
    for (const node of nodes) {
      if (node.type === 'text') {
        if (color && context.fill && !seen.has(`c${color}`)) {
          const ratio = contrastRatio(color, context.fill);
          if (ratio !== null && ratio < MIN_MARK_CONTRAST) {
            seen.add(`c${color}`);
            issues.push({
              kind: 'contrast',
              ratio: Math.round(ratio * 100) / 100,
              message: `Words in ${color} are hard to read on this card (${ratio.toFixed(1)}:1).`,
              fix: 'Pick a colour further from the card’s.',
            });
          }
        }
        if (font && !seen.has(`f${font}${node.text}`)) {
          const scripts = new Set(textScripts(node.text));
          const base = context.language?.toLowerCase().split('-')[0];
          if (base && LANGUAGE_SCRIPTS[base])
            scripts.add(LANGUAGE_SCRIPTS[base]);
          const missing = missingScripts(font, [...scripts]);
          if (missing.length && !seen.has(`f${font}`)) {
            seen.add(`f${font}`);
            const names = missing.map((script) => TEXT_SCRIPT_LABELS[script]);
            issues.push({
              kind: 'script',
              message: `A font in this text has no ${names.join(' or ')} letters, so those words show in another font.`,
              fix: 'Pick a font that has them for those words.',
            });
          }
        }
        continue;
      }
      walk(
        node.children,
        node.type === 'color' ? node.color : color,
        node.type === 'font' ? node.font : font
      );
    }
  };
  for (const block of parseRichText(text, { headings: true }))
    (block.type === 'heading'
      ? [block.line]
      : block.type === 'list'
        ? block.items
        : block.lines
    ).forEach((line) => walk(line));
  return issues;
}
