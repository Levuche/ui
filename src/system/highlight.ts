/*
 * Short text with words set apart: a tagline today, and later any heading,
 * card title or text that takes "Highlighted words". The text may carry
 * the inline marks of rich-text.ts (**bold**, *italic*, _italic_,
 * ~~struck through~~); they're read, never shown as typed. Links aren't
 * read here, so an address in a tagline stays words, as it always has. The words to set apart are found
 * in the text's plain words, so they match with or without marks around
 * them, on either side. Plain functions only, so this runs anywhere.
 */
import {
  isRichDocText,
  parseInline,
  richTextWords,
  type RichBlock,
  type RichInline,
  type RichLine,
  type RichLineStyle,
  type RichSize,
} from './rich-text';

/** A run of text with the marks it's drawn with. */
export type HighlightRun = {
  text: string;
  /** Written in **bold**. */
  strong?: boolean;
  /** Written in *italics*. */
  em?: boolean;
  /** Struck through: ~~words~~. */
  del?: boolean;
  /** Part of the words set apart. */
  highlight?: boolean;
};

type Marks = Omit<HighlightRun, 'text'>;

const sameMarks = (a: Marks, b: Marks) =>
  Boolean(a.strong) === Boolean(b.strong) &&
  Boolean(a.em) === Boolean(b.em) &&
  Boolean(a.del) === Boolean(b.del) &&
  Boolean(a.highlight) === Boolean(b.highlight);

/** Adds a run, joined to the one before when their marks are the same. */
function pushRun(runs: HighlightRun[], run: HighlightRun) {
  if (!run.text) return;
  const last = runs[runs.length - 1];
  if (last && sameMarks(last, run)) last.text += run.text;
  else runs.push({ ...run });
}

function flatten(nodes: RichInline[], marks: Marks, runs: HighlightRun[]) {
  for (const node of nodes) {
    if (node.type === 'text') pushRun(runs, { ...marks, text: node.text });
    else if (node.type === 'strong')
      flatten(node.children, { ...marks, strong: true }, runs);
    else if (node.type === 'em')
      flatten(node.children, { ...marks, em: true }, runs);
    else if (node.type === 'del')
      flatten(node.children, { ...marks, del: true }, runs);
    // Links aren't read here (parseInline is called as inside a link).
    else flatten(node.children, marks, runs);
  }
}

/** The text read into runs, line by line, with no words set apart yet. */
function readRuns(text: string): HighlightRun[] {
  const runs: HighlightRun[] = [];
  text.split('\n').forEach((line, i) => {
    if (i > 0) pushRun(runs, { text: '\n' });
    // As if inside a link: marks are read, links and addresses are not.
    flatten(parseInline(line, true), {}, runs);
  });
  return runs;
}

/**
 * The plain words of short text, without its marks: "how to *get paid*"
 * gives "how to get paid". Line breaks stay. For a search result, a shared
 * link's description or anywhere the marks can't be drawn.
 */
export function plainWords(text: string | null | undefined): string {
  if (typeof text !== 'string') return '';
  // A rich document's words (app#1150), never its JSON.
  if (isRichDocText(text)) return richTextWords(text, { headings: true });
  return readRuns(text)
    .map((run) => run.text)
    .join('');
}

/**
 * Short text as runs to draw, with `highlight` set apart where its plain
 * words first appear in the text's plain words. Marks in either one are
 * read, so `*get paid*` in the text and `get paid` as the words match, and
 * so do the other way round or both. Words that aren't in the text set
 * nothing apart, as before.
 */
export function highlightRuns(
  text: string | null | undefined,
  highlight?: string | null
): HighlightRun[] {
  if (typeof text !== 'string') return [];
  const runs = readRuns(text);
  const words = plainWords(highlight).trim();
  if (!words) return runs;
  const plain = runs.map((run) => run.text).join('');
  const start = plain.indexOf(words);
  if (start < 0) return runs;
  const end = start + words.length;
  const out: HighlightRun[] = [];
  let at = 0;
  for (const run of runs) {
    const from = at;
    const to = at + run.text.length;
    at = to;
    // The run's parts before, inside and after the words set apart.
    const cuts = [from, Math.max(from, Math.min(start, to))];
    cuts.push(Math.max(cuts[1]!, Math.min(end, to)), to);
    for (let i = 0; i < 3; i++) {
      const part = run.text.slice(cuts[i]! - from, cuts[i + 1]! - from);
      pushRun(out, { ...run, text: part, highlight: i === 1 });
    }
  }
  return out.map(({ strong, em, highlight: lit, text: words }) => ({
    text: words,
    ...(strong ? { strong } : {}),
    ...(em ? { em } : {}),
    ...(lit ? { highlight: lit } : {}),
  }));
}

/** Whether the runs are just the text as typed, with nothing to draw. */
export function isPlainRuns(runs: HighlightRun[]): boolean {
  return runs.every(
    (run) => !run.strong && !run.em && !run.del && !run.highlight
  );
}

/**
 * A run of rich text (rich-text.ts) where the words set apart are wrapped
 * in a `mark`. Everything else is the RichInline it was.
 */
export type MarkedInline =
  | { type: 'text'; text: string }
  | {
      type: 'strong' | 'em' | 'del' | 'mark' | 'u' | 'hl' | 'code';
      children: MarkedInline[];
    }
  | { type: 'link'; href: string; children: MarkedInline[] }
  | { type: 'color'; color: string; children: MarkedInline[] }
  | { type: 'font'; font: string; children: MarkedInline[] }
  | { type: 'size'; size: RichSize; children: MarkedInline[] };

/** A line of rich text that may hold words set apart. */
export type MarkedLine = MarkedInline[];

/** A text section's block, with its lines marked (see markRichBlocks). */
export type MarkedBlock =
  | { type: 'paragraph'; lines: MarkedLine[]; style?: RichLineStyle }
  | { type: 'list'; ordered: boolean; start: number; items: MarkedLine[] }
  | { type: 'heading'; level: 2 | 3; line: MarkedLine };

/** A line's plain words, links' and marks' words included. */
export function inlineWords(nodes: readonly MarkedInline[]): string {
  return nodes
    .map((node) =>
      node.type === 'text' ? node.text : inlineWords(node.children)
    )
    .join('');
}

/**
 * The nodes with the plain words from `start` to `end` wrapped in marks,
 * `at` being where the first node starts. Nodes wholly inside sit together
 * in one mark; a node only partly inside is cut (text) or opened (bold,
 * italic, a link) so its inside part is marked within it, and a link is
 * never cut in two.
 */
function markRange(
  nodes: readonly RichInline[],
  start: number,
  end: number,
  at: number
): MarkedInline[] {
  const out: MarkedInline[] = [];
  let group: MarkedInline[] | null = null;
  const flush = () => {
    if (group?.length) out.push({ type: 'mark', children: group });
    group = null;
  };
  const place = (node: MarkedInline, inside: boolean) => {
    if (inside) (group ??= []).push(node);
    else {
      flush();
      out.push(node);
    }
  };
  for (const node of nodes) {
    const from = at;
    const to = at + inlineWords([node]).length;
    at = to;
    if (to <= start || from >= end) place(node, false);
    else if (from >= start && to <= end) place(node, true);
    else if (node.type === 'text') {
      const a = Math.max(start, from) - from;
      const b = Math.min(end, to) - from;
      if (a > 0) place({ type: 'text', text: node.text.slice(0, a) }, false);
      place({ type: 'text', text: node.text.slice(a, b) }, true);
      if (b < node.text.length) {
        place({ type: 'text', text: node.text.slice(b) }, false);
      }
    } else {
      flush();
      out.push({
        ...node,
        children: markRange(node.children, start, end, from),
      });
    }
  }
  flush();
  return out;
}

/** The line with `words` marked where they first appear, or null. */
function markLine(line: RichLine, words: string): MarkedLine | null {
  const start = inlineWords(line).indexOf(words);
  if (start < 0) return null;
  return markRange(line, start, start + words.length, 0);
}

/**
 * A text section's blocks with `highlight` set apart where its plain words
 * first appear on one line (a paragraph's line, a list item or a heading).
 * Marks in either one are read, as in highlightRuns. Words that aren't on
 * any one line set nothing apart, and the blocks come back as they were.
 */
export function markRichBlocks(
  blocks: readonly RichBlock[],
  highlight?: string | null
): MarkedBlock[] {
  const words = plainWords(highlight).trim();
  let done = !words;
  const mark = (line: RichLine): MarkedLine => {
    if (done) return line;
    const marked = markLine(line, words);
    if (!marked) return line;
    done = true;
    return marked;
  };
  return blocks.map((block) => {
    if (block.type === 'paragraph') {
      return { ...block, lines: block.lines.map(mark) };
    }
    if (block.type === 'list')
      return { ...block, items: block.items.map(mark) };
    return { ...block, line: mark(block.line) };
  });
}
