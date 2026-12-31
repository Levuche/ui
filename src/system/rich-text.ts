/*
 * The little text format a creator writes in a text block. It is read into
 * plain data and drawn as React elements, never as HTML, so nothing a
 * creator types can add tags, scripts or styles to the page. Links go
 * through SiteLink, which drops any address that isn't safe.
 *
 *   **bold**  *italic* or _italic_  ~~struck through~~
 *   [words](https://example.com)
 *   - a bullet (or * or •)          1. a numbered item (or 1))
 *
 * With `headings` on (policy pages), a line starting `## ` or `### ` is a
 * heading; elsewhere it stays a paragraph, so text blocks read as before.
 *
 * A blank line starts a new paragraph and a single line break stays a line
 * break. A link written out in full (https://…) becomes a link by itself.
 * A backslash before * _ ~ [ ] ( ) or \ keeps it as it is. Emoji are just
 * text. Plain functions only, so this runs on a server or in a test.
 *
 * With `lesson` on (a course's lessons), it also reads:
 *
 *   > quoted words                    > [!tip] a boxed remark (note, tip,
 *                                       warning), its lines starting `> `
 *   | a | b |  under a row of |---|   a table
 *   ``` … ```                         code kept as typed, and `code` in a line
 *
 * A rich document (Levuche/app#1150) is the same blocks and runs saved as
 * JSON in the same text field, `{"v":1,"blocks":[…]}`, for what the
 * markdown above can't say: underline, a highlighter, a colour, another
 * font or size for some words, and a named style for a paragraph. It is
 * read back through `readRichDoc`, which keeps only what it knows, so a
 * saved document can never add tags, styles or addresses the page doesn't
 * allow. Text that isn't a document is read as markdown, exactly as before.
 */
import { trimEnd } from './anchor-id';
import {
  ownFontList,
  ownFontRefName,
  parseFontRef,
  resolveFont,
} from './typography';

// Kept here too for code that reads it with the rest of the rich text.
export { anchorId } from './anchor-id';

/** A run of text inside a paragraph or list item. */
export type RichInline =
  | { type: 'text'; text: string }
  | { type: 'strong'; children: RichInline[] }
  | { type: 'em'; children: RichInline[] }
  /** Struck through, as an old price: "instead of ~~$90~~". */
  | { type: 'del'; children: RichInline[] }
  | { type: 'link'; href: string; children: RichInline[] }
  /** Underlined (a rich document only, app#1150). */
  | { type: 'u'; children: RichInline[] }
  /** Behind a highlighter in the page's own colour. */
  | { type: 'hl'; children: RichInline[] }
  /** In a colour of its own: `#rrggbb`. */
  | { type: 'color'; color: string; children: RichInline[] }
  /** In another font: a reference, as `g:inter` or `heading` (typography.ts). */
  | { type: 'font'; font: string; children: RichInline[] }
  /** Smaller or larger than the words around it. */
  | { type: 'size'; size: RichSize; children: RichInline[] }
  /** Code inside a line, kept as typed (lesson text only). */
  | { type: 'code'; children: RichInline[] };

/** The sizes words can take beside the words around them. */
export const RICH_SIZES = ['small', 'large', 'xlarge'] as const;
export type RichSize = (typeof RICH_SIZES)[number];

/** How much bigger each size is than the words around it. */
export const RICH_SIZE_EM: Record<RichSize, number> = {
  small: 0.85,
  large: 1.25,
  xlarge: 1.6,
};

/**
 * The page's named styles a paragraph can take (the type scale's, without
 * the button's): drawn as that style, or the page's own size for it.
 */
export const RICH_LINE_STYLES = ['title', 'subtitle', 'body', 'small'] as const;
export type RichLineStyle = (typeof RICH_LINE_STYLES)[number];

/** The most fonts one field's words can use (app#1150). */
export const MAX_RICH_TEXT_FONTS = 4;

/** One line of runs. */
export type RichLine = RichInline[];

/** A paragraph (its lines), a list (its items) or a heading. */
export type RichBlock =
  | { type: 'paragraph'; lines: RichLine[]; style?: RichLineStyle }
  | { type: 'list'; ordered: boolean; start: number; items: RichLine[] }
  | { type: 'heading'; level: 2 | 3; line: RichLine };

/** What a boxed remark is: a plain note, a tip or a warning. */
export const CALLOUT_TONES = ['note', 'tip', 'warning'] as const;
export type CalloutTone = (typeof CALLOUT_TONES)[number];

/** How a table's column lines up. */
export type TableAlign = 'start' | 'center' | 'end';

/** What a lesson's text holds beside a page's own blocks. */
export type LessonRichBlock =
  | RichBlock
  | { type: 'quote'; lines: RichLine[] }
  | { type: 'code'; code: string; language?: string }
  | { type: 'callout'; tone: CalloutTone; lines: RichLine[] }
  | {
      type: 'table';
      head: RichLine[];
      rows: RichLine[][];
      align: TableAlign[];
    };

/** The most text a lesson reads. */
export const LESSON_TEXT_MAX_LENGTH = 100_000;
/** The most columns a table keeps; more can't be read on any screen. */
export const MAX_TABLE_COLUMNS = 12;

/** The most text read; anything longer is cut, so a page can't stall. */
export const RICH_TEXT_MAX_LENGTH = 20_000;

/** The most text a policy page reads (`maxLength` for one). */
export const POLICY_TEXT_MAX_LENGTH = 100_000;

/** How parseRichText reads text. */
export type RichTextOptions = {
  /** Reads `## ` and `### ` lines as headings. Off for text blocks. */
  headings?: boolean;
  /**
   * The most text read; RICH_TEXT_MAX_LENGTH unless set, or
   * LESSON_TEXT_MAX_LENGTH with `lesson`.
   */
  maxLength?: number;
  /**
   * Reads a lesson's text: tables, quotes, code and boxed remarks too. Off
   * everywhere else, so other text reads as it always has.
   */
  lesson?: boolean;
};

type LessonOptions = RichTextOptions & { lesson: true };

/** The most text read with these options. */
const mostText = ({ maxLength, lesson }: RichTextOptions) =>
  maxLength !== undefined && maxLength > 0
    ? maxLength
    : lesson
      ? LESSON_TEXT_MAX_LENGTH
      : RICH_TEXT_MAX_LENGTH;

const BULLET = /^\s*[-*•]\s+(.*)$/;
const NUMBERED = /^\s*(\d{1,6})[.)]\s+(.*)$/;
const HEADING = /^\s*(#{2,3})\s+(.*\S)\s*$/;
const ESCAPABLE = '*_~[]()\\';
const URL = /^https?:\/\/[^\s<>"]+/i;
const WORD = /[\p{L}\p{N}]/u;
/** How far a mark or link may reach for its closing half. */
const REACH = 2000;
/** How deep marks may sit inside each other; deeper ones stay as typed. */
const MAX_DEPTH = 8;

// Read on a trimmed line, so a long run of spaces can't slow it down.
const FENCE = /^```\s?([\w+#.-]{0,24})$/;
const QUOTED = /^\s{0,3}>\s?(.*)$/;
const CALLOUT = /^\[!(note|tip|warning)\]\s*(.*)$/i;
const TABLE_ROW = /^\s*\|.*\|\s*$/;
const TABLE_RULE = /^:?-{1,}:?$/;

/** A table row's cells: split on each `|` that isn't escaped (`\\|`). */
function tableCells(line: string): string[] {
  const row = line.trim();
  const cells: string[] = [];
  let cell = '';
  // From after the first bar to before the last one.
  for (let i = 1; i < row.length; i++) {
    if (row[i] === '\\' && row[i + 1] === '|') {
      cell += '|';
      i++;
    } else if (row[i] === '|') {
      cells.push(cell.trim());
      cell = '';
    } else cell += row[i];
  }
  return cells;
}

/** The columns' alignment from a table's rule (`|---|:-:|--:|`), or null. */
function tableRule(line: string | undefined): TableAlign[] | null {
  if (!line || !TABLE_ROW.test(line)) return null;
  const cells = tableCells(line);
  if (!cells.length || !cells.every((cell) => TABLE_RULE.test(cell)))
    return null;
  return cells.map((cell) =>
    cell.endsWith(':') ? (cell.startsWith(':') ? 'center' : 'end') : 'start'
  );
}

/** A lesson's own block starting at line `at`, and the line after it. */
function lessonBlock(
  lines: readonly string[],
  at: number
): { block: LessonRichBlock | null; next: number } | null {
  const line = lines[at]!;
  const fence = FENCE.exec(line.trim());
  if (fence) {
    let end = at + 1;
    while (end < lines.length && lines[end]!.trim() !== '```') end += 1;
    const code = lines.slice(at + 1, end).join('\n');
    return {
      block: code.trim()
        ? {
            type: 'code',
            code,
            ...(fence[1] ? { language: fence[1] } : {}),
          }
        : null,
      next: end + 1,
    };
  }
  if (QUOTED.test(line)) {
    const quoted: string[] = [];
    let end = at;
    for (; end < lines.length; end++) {
      const words = QUOTED.exec(lines[end]!);
      if (!words) break;
      quoted.push(words[1]!.trim());
    }
    const callout = CALLOUT.exec(quoted[0]!);
    if (callout) quoted[0] = callout[2]!;
    const rows = quoted
      .filter((words) => words !== '')
      .map((words) => parseInline(words, false, 0, true));
    if (!rows.length) return { block: null, next: end };
    return {
      block: callout
        ? {
            type: 'callout',
            tone: callout[1]!.toLowerCase() as CalloutTone,
            lines: rows,
          }
        : { type: 'quote', lines: rows },
      next: end,
    };
  }
  const align = TABLE_ROW.test(line) ? tableRule(lines[at + 1]) : null;
  if (align) {
    const columns = Math.min(align.length, MAX_TABLE_COLUMNS);
    const row = (text: string): RichLine[] => {
      const cells = tableCells(text);
      return Array.from({ length: columns }, (_, i) =>
        parseInline(cells[i] ?? '', false, 0, true)
      );
    };
    const rows: RichLine[][] = [];
    let end = at + 2;
    for (; end < lines.length && TABLE_ROW.test(lines[end]!); end++)
      rows.push(row(lines[end]!));
    return {
      block: {
        type: 'table',
        head: row(line),
        rows,
        align: align.slice(0, columns),
      },
      next: end,
    };
  }
  return null;
}

/** Reads a creator's text into paragraphs and lists. */
export function parseRichText(
  text: string | null | undefined,
  options: LessonOptions
): LessonRichBlock[];
export function parseRichText(
  text: string | null | undefined,
  options?: RichTextOptions
): RichBlock[];
export function parseRichText(
  text: string | null | undefined,
  options: RichTextOptions = {}
): LessonRichBlock[] {
  if (typeof text !== 'string') return [];
  if (isRichDocText(text))
    return readRichDoc(text, options as LessonOptions) ?? [];
  const lines = text
    .slice(0, mostText(options))
    .replace(/\r\n?/g, '\n')
    .split('\n');
  const lesson = options.lesson === true;
  const read = (words: string) => parseInline(words, false, 0, lesson);
  const blocks: LessonRichBlock[] = [];
  // The block being added to: the last one, unless a blank line ended it.
  let open = false;
  for (let at = 0; at < lines.length; at++) {
    const line = lines[at]!;
    const own = lesson ? lessonBlock(lines, at) : null;
    if (own) {
      if (own.block) blocks.push(own.block);
      open = false;
      at = own.next - 1;
      continue;
    }
    const heading = options.headings ? HEADING.exec(line) : null;
    if (heading) {
      blocks.push({
        type: 'heading',
        level: heading[1]!.length === 2 ? 2 : 3,
        line: read(heading[2]!),
      });
      open = false;
      continue;
    }
    const bullet = BULLET.exec(line);
    const numbered = bullet ? null : NUMBERED.exec(line);
    const last = open ? blocks.at(-1) : undefined;
    if (bullet || numbered) {
      const ordered = Boolean(numbered);
      const words = read((bullet ? bullet[1] : numbered![2])!.trim());
      if (last?.type === 'list' && last.ordered === ordered) {
        last.items.push(words);
      } else {
        blocks.push({
          type: 'list',
          ordered,
          start: numbered ? Number(numbered[1]) : 1,
          items: [words],
        });
      }
      open = true;
    } else if (line.trim() === '') {
      open = false;
    } else {
      const words = read(line.trim());
      if (last?.type === 'paragraph') last.lines.push(words);
      else blocks.push({ type: 'paragraph', lines: [words] });
      open = true;
    }
  }
  return blocks;
}

/** Where `mark` closes after `from`, skipping escaped characters, or -1. */
function findClose(src: string, mark: string, from: number) {
  const last = Math.min(src.length, from + REACH);
  for (let i = from; i < last; i++) {
    if (src[i] === '\\') {
      i++;
      continue;
    }
    if (!src.startsWith(mark, i)) continue;
    // A single * never closes on half of a **.
    if (mark === '*' && src[i + 1] === '*') {
      i++;
      continue;
    }
    // In a run of three (***), ** closes on the last two.
    if (mark === '**' && src[i + 2] === '*') continue;
    return i;
  }
  return -1;
}

/** Where the bracket opened at `open` closes, counting nested ones, or -1. */
function findBracket(src: string, open: number, left: string, right: string) {
  const last = Math.min(src.length, open + REACH);
  let depth = 0;
  for (let i = open; i < last; i++) {
    if (src[i] === '\\') {
      i++;
      continue;
    }
    if (src[i] === left) depth++;
    else if (src[i] === right && --depth === 0) return i;
  }
  return -1;
}

const unescape = (value: string) =>
  value.replace(/\\([*_~[\]()\\])/g, (_, char: string) => char);

/**
 * Reads bold, italic, struck-through words and links in one line of text.
 * With `code`, words between backticks are kept as typed (lesson text).
 */
export function parseInline(
  src: string,
  inLink = false,
  depth = 0,
  code = false
): RichInline[] {
  if (depth > MAX_DEPTH)
    return src ? [{ type: 'text', text: unescape(src) }] : [];
  const out: RichInline[] = [];
  let text = '';
  const push = (node: RichInline) => {
    if (text) out.push({ type: 'text', text });
    text = '';
    out.push(node);
  };
  let i = 0;
  while (i < src.length) {
    const char = src[i]!;
    if (char === '\\' && ESCAPABLE.includes(src[i + 1] ?? '')) {
      text += src[i + 1];
      i += 2;
      continue;
    }
    if (code && char === '`') {
      const end = src.indexOf('`', i + 1);
      if (end > i + 1 && end - i <= REACH) {
        push({
          type: 'code',
          children: [{ type: 'text', text: src.slice(i + 1, end) }],
        });
        i = end + 1;
        continue;
      }
    }
    if (src.startsWith('**', i)) {
      const end = findClose(src, '**', i + 2);
      if (end > i + 2) {
        push({
          type: 'strong',
          children: parseInline(src.slice(i + 2, end), inLink, depth + 1, code),
        });
        i = end + 2;
        continue;
      }
    }
    if (src.startsWith('~~', i)) {
      // Struck through (gap 2 of the reference page rebuild, 6 Dec 2026).
      const end = findClose(src, '~~', i + 2);
      const inner = end > i + 2 ? src.slice(i + 2, end) : '';
      if (inner !== '' && inner.trim() === inner) {
        push({
          type: 'del',
          children: parseInline(inner, inLink, depth + 1, code),
        });
        i = end + 2;
        continue;
      }
    }
    if (char === '*' || char === '_') {
      // _ inside a word (snake_case) stays as it is.
      const before = src[i - 1] ?? '';
      const opens = char === '*' || !WORD.test(before);
      const end = opens ? findClose(src, char, i + 1) : -1;
      const inner = end > i + 1 ? src.slice(i + 1, end) : '';
      const after = src[end + 1] ?? '';
      if (
        inner.trim() === inner &&
        inner !== '' &&
        (char === '*' || !WORD.test(after))
      ) {
        push({
          type: 'em',
          children: parseInline(inner, inLink, depth + 1, code),
        });
        i = end + 1;
        continue;
      }
    }
    if (char === '[' && !inLink) {
      const close = findBracket(src, i, '[', ']');
      if (close > i + 1 && src[close + 1] === '(') {
        const end = findBracket(src, close + 1, '(', ')');
        if (end > close + 2) {
          push({
            type: 'link',
            href: unescape(src.slice(close + 2, end).trim()),
            children: parseInline(
              src.slice(i + 1, close),
              true,
              depth + 1,
              code
            ),
          });
          i = end + 1;
          continue;
        }
      }
    }
    if ((char === 'h' || char === 'H') && !inLink) {
      const before = src[i - 1] ?? '';
      const url = WORD.test(before) ? null : URL.exec(src.slice(i));
      if (url) {
        // Punctuation at the end belongs to the sentence, not the link.
        let href = trimEnd(url[0], ".,;:!?'’");
        // A ) closes the link only if the link opened one.
        while (
          href.endsWith(')') &&
          (href.match(/\(/g)?.length ?? 0) < (href.match(/\)/g)?.length ?? 0)
        ) {
          href = href.slice(0, -1);
        }
        push({ type: 'link', href, children: [{ type: 'text', text: href }] });
        i += href.length;
        continue;
      }
    }
    text += char;
    i++;
  }
  if (text) out.push({ type: 'text', text });
  return out;
}

/** The plain words of a creator's text, without marks, as for a summary. */
export function richTextWords(
  text: string | null | undefined,
  options: RichTextOptions = {}
): string {
  const words = (nodes: RichInline[]): string =>
    nodes
      .map((node) => (node.type === 'text' ? node.text : words(node.children)))
      .join('');
  return parseRichText(text, options as LessonOptions)
    .map((block) => {
      if (block.type === 'heading') return words(block.line);
      if (block.type === 'code') return block.code;
      if (block.type === 'table')
        return [block.head, ...block.rows]
          .map((row) => row.map(words).filter(Boolean).join(', '))
          .join('\n');
      return (block.type === 'list' ? block.items : block.lines)
        .map(words)
        .join('\n');
    })
    .join('\n\n');
}

/** The version of the rich document format this reads and writes. */
export const RICH_DOC_VERSION = 1;

/** A rich document, as it's saved in a text field. */
export type RichDoc = { v: typeof RICH_DOC_VERSION; blocks: RichBlock[] };

/** Whether a field's text is a rich document rather than markdown. */
export function isRichDocText(text: unknown): boolean {
  return typeof text === 'string' && /^\s*\{\s*"v"\s*:/.test(text);
}

/** Blocks saved as a rich document, for a text field. */
export function richDocText(blocks: readonly RichBlock[]): string {
  const doc: RichDoc = { v: RICH_DOC_VERSION, blocks: [...blocks] };
  return JSON.stringify(doc);
}

const HEX = /^#[0-9a-f]{6}$/;
/** How many blocks, items, lines and runs a document reads, so it can't stall a page. */
const MAX_NODES = 5000;
/** The same for a lesson, which holds five times the letters. */
const MAX_LESSON_NODES = 25_000;

/**
 * The font-family list for a font mark: a free font, a device font, the
 * page's heading or words font, or one of the page's own fonts by its
 * name (`u:<name>`). Undefined for anything else, so the words keep the
 * font around them.
 */
export function richFontFamily(font: string): string | undefined {
  const own = ownFontRefName(font);
  if (own) return ownFontList(own);
  return parseFontRef(font) ? resolveFont(font) : undefined;
}

/** A font mark's reference, if it's one a document may use. */
function cleanFont(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 80) return null;
  if (value.startsWith('u:')) return ownFontRefName(value) ? value : null;
  return parseFontRef(value) ? value : null;
}

type Budget = {
  nodes: number;
  chars: number;
  fonts: Set<string>;
  /** Whether `code` runs are kept (lesson text). */
  code: boolean;
};

function cleanRuns(value: unknown, budget: Budget, depth = 0): RichInline[] {
  if (!Array.isArray(value)) return [];
  const out: RichInline[] = [];
  for (const raw of value) {
    if (budget.nodes-- <= 0 || budget.chars <= 0) break;
    if (!raw || typeof raw !== 'object') continue;
    const node = raw as Record<string, unknown>;
    if (node.type === 'text') {
      if (typeof node.text !== 'string' || node.text === '') continue;
      const text = node.text.replace(/[\r\n]+/g, ' ').slice(0, budget.chars);
      budget.chars -= text.length;
      out.push({ type: 'text', text });
      continue;
    }
    // Deeper marks keep their words, without the marks.
    const children =
      depth >= MAX_DEPTH
        ? cleanRuns(node.children, budget, depth + 1).flatMap(unwrap)
        : cleanRuns(node.children, budget, depth + 1);
    if (!children.length) continue;
    if (depth >= MAX_DEPTH) {
      out.push(...children);
      continue;
    }
    switch (node.type) {
      case 'strong':
      case 'em':
      case 'del':
      case 'u':
      case 'hl':
        out.push({ type: node.type, children });
        break;
      case 'code':
        // Code is plain words: a mark inside it would only be drawn over.
        out.push(
          ...(budget.code
            ? [
                {
                  type: 'code' as const,
                  children: children.flatMap(unwrap),
                },
              ]
            : children)
        );
        break;
      case 'link':
        if (typeof node.href === 'string' && node.href.length <= 2000)
          out.push({ type: 'link', href: node.href.trim(), children });
        else out.push(...children);
        break;
      case 'color': {
        const color =
          typeof node.color === 'string' ? node.color.toLowerCase() : '';
        if (HEX.test(color)) out.push({ type: 'color', color, children });
        else out.push(...children);
        break;
      }
      case 'font': {
        const font = cleanFont(node.font);
        // A fifth font in one field draws in the font around it.
        if (
          font &&
          (budget.fonts.has(font) || budget.fonts.size < MAX_RICH_TEXT_FONTS)
        ) {
          budget.fonts.add(font);
          out.push({ type: 'font', font, children });
        } else out.push(...children);
        break;
      }
      case 'size':
        if ((RICH_SIZES as readonly unknown[]).includes(node.size))
          out.push({ type: 'size', size: node.size as RichSize, children });
        else out.push(...children);
        break;
      default:
        out.push(...children);
    }
  }
  return out;
}

/** A run without its own mark: its words, for a mark that can't be kept. */
function unwrap(node: RichInline): RichInline[] {
  return node.type === 'text' ? [node] : node.children.flatMap(unwrap);
}

/**
 * A lesson's own block from a rich document, null for one with nothing to
 * show, or undefined for a block every text has.
 */
function cleanLessonBlock(
  block: Record<string, unknown>,
  budget: Budget,
  lines: (value: unknown) => RichLine[]
): LessonRichBlock | null | undefined {
  if (block.type === 'quote' || block.type === 'callout') {
    const rows = lines(block.lines);
    if (!rows.length) return null;
    if (block.type === 'quote') return { type: 'quote', lines: rows };
    const tone = CALLOUT_TONES.find((one) => one === block.tone) ?? 'note';
    return { type: 'callout', tone, lines: rows };
  }
  if (block.type === 'code') {
    if (typeof block.code !== 'string' || !block.code.trim()) return null;
    const code = block.code.replace(/\r\n?/g, '\n').slice(0, budget.chars);
    budget.chars -= code.length;
    const language =
      typeof block.language === 'string' &&
      /^[\w+#.-]{1,24}$/.test(block.language)
        ? block.language
        : undefined;
    return { type: 'code', code, ...(language ? { language } : {}) };
  }
  if (block.type === 'table') {
    const head = Array.isArray(block.head) ? block.head : [];
    const columns = Math.min(head.length, MAX_TABLE_COLUMNS);
    if (!columns) return null;
    // Empty cells stay: a cell's place says what it's about.
    const row = (cells: unknown) =>
      Array.from({ length: columns }, (_, i) =>
        cleanRuns(Array.isArray(cells) ? cells[i] : [], budget)
      );
    const given: unknown[] = Array.isArray(block.align) ? block.align : [];
    const top = row(head);
    const rows: RichLine[][] = [];
    for (const cells of Array.isArray(block.rows) ? block.rows : []) {
      if (budget.nodes-- <= 0 || budget.chars <= 0) break;
      rows.push(row(cells));
    }
    return {
      type: 'table',
      head: top,
      rows,
      align: Array.from({ length: columns }, (_, i) =>
        given[i] === 'center' || given[i] === 'end' ? given[i] : 'start'
      ),
    };
  }
  return undefined;
}

/**
 * The blocks of a rich document, from its saved text or the object itself,
 * with only what the format allows: known blocks and marks, a hex colour,
 * a font reference (at most MAX_RICH_TEXT_FONTS in the field), a size from
 * RICH_SIZES, a style from RICH_LINE_STYLES. Headings only with `headings`
 * on, as in markdown; otherwise they're paragraphs. Null for text that
 * isn't a document of a version this reads.
 */
export function readRichDoc(
  value: unknown,
  options: LessonOptions
): LessonRichBlock[] | null;
export function readRichDoc(
  value: unknown,
  options?: RichTextOptions
): RichBlock[] | null;
export function readRichDoc(
  value: unknown,
  options: RichTextOptions = {}
): LessonRichBlock[] | null {
  let doc: unknown = value;
  if (typeof value === 'string') {
    const max = mostText(options);
    // The saved JSON can be several times its words; allow room for it.
    if (value.length > Math.max(max, RICH_TEXT_MAX_LENGTH) * 8) return null;
    try {
      doc = JSON.parse(value);
    } catch {
      return null;
    }
  }
  if (!doc || typeof doc !== 'object') return null;
  const { v, blocks } = doc as { v?: unknown; blocks?: unknown };
  if (v !== RICH_DOC_VERSION || !Array.isArray(blocks)) return null;
  const budget: Budget = {
    nodes: options.lesson ? MAX_LESSON_NODES : MAX_NODES,
    chars: options.lesson
      ? mostText(options)
      : (options.maxLength ?? RICH_TEXT_MAX_LENGTH),
    fonts: new Set(),
    code: options.lesson === true,
  };
  const lines = (value: unknown) =>
    (Array.isArray(value) ? value : [])
      .map((line) => cleanRuns(line, budget))
      .filter((line) => line.length > 0);
  const out: LessonRichBlock[] = [];
  for (const raw of blocks) {
    if (budget.nodes-- <= 0 || budget.chars <= 0) break;
    if (!raw || typeof raw !== 'object') continue;
    const block = raw as Record<string, unknown>;
    if (options.lesson) {
      const own = cleanLessonBlock(block, budget, lines);
      if (own !== undefined) {
        if (own) out.push(own);
        continue;
      }
    }
    if (block.type === 'paragraph') {
      const rows = lines(block.lines);
      if (!rows.length) continue;
      const style = (RICH_LINE_STYLES as readonly unknown[]).includes(
        block.style
      )
        ? (block.style as RichLineStyle)
        : undefined;
      out.push({ type: 'paragraph', lines: rows, ...(style ? { style } : {}) });
    } else if (block.type === 'list') {
      const items = lines(block.items);
      if (!items.length) continue;
      const start = Number(block.start);
      out.push({
        type: 'list',
        ordered: block.ordered === true,
        start:
          Number.isInteger(start) && start >= 0 && start <= 999_999 ? start : 1,
        items,
      });
    } else if (block.type === 'heading') {
      const line = cleanRuns(block.line, budget);
      if (!line.length) continue;
      if (options.headings)
        out.push({ type: 'heading', level: block.level === 3 ? 3 : 2, line });
      else out.push({ type: 'paragraph', lines: [line] });
    }
  }
  return out;
}

/** Every font a field's words use (font marks), each once. */
export function richTextFonts(text: unknown): string[] {
  if (!isRichDocText(text)) return [];
  const fonts = new Set<string>();
  const walk = (nodes: RichInline[]) => {
    for (const node of nodes) {
      if (node.type === 'text') continue;
      if (node.type === 'font') fonts.add(node.font);
      walk(node.children);
    }
  };
  for (const block of readRichDoc(text, { headings: true }) ?? [])
    (block.type === 'heading'
      ? [block.line]
      : block.type === 'list'
        ? block.items
        : block.lines
    ).forEach(walk);
  return [...fonts];
}

/**
 * What's wrong with a rich document a creator or an agent sent, in their
 * words, before it's saved: empty when it's fine. Markdown is always fine.
 */
export function richTextProblems(value: unknown): string[] {
  if (typeof value !== 'string' || !isRichDocText(value)) return [];
  let raw: unknown;
  try {
    raw = JSON.parse(value);
  } catch {
    return ['The text isn’t a rich text document: its JSON can’t be read.'];
  }
  const { v } = (raw ?? {}) as { v?: unknown };
  if (v !== RICH_DOC_VERSION)
    return [`A rich text document is version ${RICH_DOC_VERSION}.`];
  const fonts = new Set<string>();
  const walk = (nodes: unknown) => {
    if (!Array.isArray(nodes)) return;
    for (const node of nodes) {
      if (!node || typeof node !== 'object') continue;
      const one = node as Record<string, unknown>;
      if (one.type === 'font' && typeof one.font === 'string')
        fonts.add(one.font);
      walk(one.children);
    }
  };
  for (const block of (raw as { blocks?: unknown[] }).blocks ?? []) {
    const one = (block ?? {}) as Record<string, unknown>;
    for (const lines of [one.lines, one.items])
      if (Array.isArray(lines)) lines.forEach(walk);
    walk(one.line);
  }
  return fonts.size > MAX_RICH_TEXT_FONTS
    ? [
        `This text uses ${fonts.size} fonts. One text can use ${MAX_RICH_TEXT_FONTS} at most, so its words stay easy to read.`,
      ]
    : [];
}

/** A creator's markdown as blocks for a rich document, for an editor to start from. */
export const richDocFromMarkdown = (
  text: string | null | undefined,
  options: RichTextOptions = {}
): RichBlock[] => parseRichText(text, options);
