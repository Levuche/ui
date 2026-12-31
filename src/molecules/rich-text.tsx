import { Fragment, type ReactNode } from 'react';
import { SiteLink } from '../atoms/link';
import { SiteHeading } from '../atoms/text';
import { cn } from '../system/cn';
import type { PartName } from '../system/parts';
import type { EditMarks } from '../system/edit';
import {
  inlineWords,
  markRichBlocks,
  type MarkedBlock,
  type MarkedInline,
  type MarkedLine,
} from '../system/highlight';
import { isSafeHref } from '../system/href';
import { autoDir } from '../system/language';
import { usePageWords } from '../system/page-words';
import {
  anchorId,
  parseRichText,
  RICH_SIZE_EM,
  richFontFamily,
  type CalloutTone,
  type LessonRichBlock,
  type RichLine,
  type RichLineStyle,
  type TableAlign,
} from '../system/rich-text';
import { HIGHLIGHT_CLASS, HIGHLIGHT_IN_TEXT_CLASS } from './highlighted-text';

function inline(nodes: MarkedInline[], inMark = false): ReactNode[] {
  return nodes.map((node, i) => {
    switch (node.type) {
      case 'text':
        return <Fragment key={i}>{node.text}</Fragment>;
      case 'strong':
        return <strong key={i}>{inline(node.children, inMark)}</strong>;
      case 'em':
        // Words set apart are in italics already.
        return inMark ? (
          <Fragment key={i}>{inline(node.children, inMark)}</Fragment>
        ) : (
          <em key={i}>{inline(node.children)}</em>
        );
      case 'del':
        return <s key={i}>{inline(node.children, inMark)}</s>;
      case 'mark':
        // The words set apart (C15), as the tagline's but in the text's colour.
        return (
          <em key={i} className={cn(HIGHLIGHT_CLASS, HIGHLIGHT_IN_TEXT_CLASS)}>
            {inline(node.children, true)}
          </em>
        );
      case 'code':
        return (
          <code
            key={i}
            dir="ltr"
            className="bg-site-surface-2 text-site-text rounded-[0.3em] px-[0.3em] py-[0.1em] font-mono text-[0.9em] [overflow-wrap:anywhere]"
          >
            {inline(node.children, inMark)}
          </code>
        );
      case 'u':
        return (
          <u key={i} className="underline underline-offset-2">
            {inline(node.children, inMark)}
          </u>
        );
      case 'hl':
        // A highlighter in the page's own colour, under the words' colour.
        return (
          <mark
            key={i}
            data-rich-highlight=""
            className="rounded-[0.2em] bg-[color-mix(in_srgb,var(--site-accent)_22%,transparent)] px-[0.1em] text-inherit"
          >
            {inline(node.children, inMark)}
          </mark>
        );
      case 'color':
        return (
          <span key={i} style={{ color: node.color }}>
            {inline(node.children, inMark)}
          </span>
        );
      case 'font': {
        const family = richFontFamily(node.font);
        return family ? (
          <span key={i} style={{ fontFamily: family }}>
            {inline(node.children, inMark)}
          </span>
        ) : (
          <Fragment key={i}>{inline(node.children, inMark)}</Fragment>
        );
      }
      case 'size':
        return (
          <span key={i} style={{ fontSize: `${RICH_SIZE_EM[node.size]}em` }}>
            {inline(node.children, inMark)}
          </span>
        );
      case 'link':
        // An address that isn't safe shows its words, not a link.
        if (!isSafeHref(node.href)) {
          return <Fragment key={i}>{inline(node.children, inMark)}</Fragment>;
        }
        return (
          <SiteLink
            key={i}
            href={node.href}
            className="text-site-link font-semibold underline underline-offset-2"
          >
            {inline(node.children, inMark)}
          </SiteLink>
        );
    }
  });
}

/** A line's plain words, for a heading's id. */
const lineWords = inlineWords;

/**
 * dir="auto" for a block with right-to-left letters (ui#471), so an Arabic
 * or Hebrew paragraph on any page reads right to left and a Latin one on
 * a right-to-left page keeps its own way; nothing for other blocks, which
 * keep the markup they had.
 */
const linesDir = (lines: readonly MarkedLine[]) =>
  autoDir(lines.map(lineWords).join('\n'));

function lines(rows: MarkedLine[]): ReactNode[] {
  return rows.map((row, i) => (
    <Fragment key={i}>
      {i > 0 ? <br /> : null}
      {inline(row)}
    </Fragment>
  ));
}

/**
 * A paragraph in one of the page's named styles (a rich document's, app#1150):
 * marked as the words that style reaches (type-scale.ts), so the page's
 * own style draws it, with tokens.css's sizes when the page has none.
 */
function lineStyle(style: RichLineStyle) {
  return {
    'data-rich-style': style,
    ...(style === 'subtitle'
      ? { 'data-part': 'title' }
      : style === 'small'
        ? { 'data-part': 'caption' }
        : {}),
  };
}

const ALIGN: Record<TableAlign, string> = {
  start: 'text-start',
  center: 'text-center',
  end: 'text-end',
};

/**
 * A lesson's table. A wide one scrolls sideways in its own box, which takes
 * focus so the keyboard can move it; the page itself never scrolls.
 */
function RichTable({
  table,
}: {
  table: Extract<LessonRichBlock, { type: 'table' }>;
}) {
  const words = usePageWords('lessonText');
  const headed = table.head.some((cell) => lineWords(cell).trim() !== '');
  return (
    <div
      role="region"
      aria-label={words.table}
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a box that scrolls must take focus (WCAG 2.1.1)
      tabIndex={0}
      className="border-site-border rounded-block-inner max-w-full overflow-x-auto border"
      data-rich-table=""
    >
      <table className="w-full border-collapse text-sm">
        {headed ? (
          <thead className="bg-site-surface-2">
            <tr>
              {table.head.map((cell, c) => (
                <th
                  key={c}
                  scope="col"
                  className={cn(
                    'min-w-24 px-3 py-2 align-bottom font-bold',
                    ALIGN[table.align[c] ?? 'start']
                  )}
                  {...linesDir([cell])}
                >
                  {inline(cell)}
                </th>
              ))}
            </tr>
          </thead>
        ) : null}
        <tbody>
          {table.rows.map((row, r) => (
            <tr key={r} className="border-site-border border-t">
              {row.map((cell, c) => (
                <td
                  key={c}
                  className={cn(
                    'min-w-24 px-3 py-2 align-top',
                    ALIGN[table.align[c] ?? 'start']
                  )}
                  {...linesDir([cell])}
                >
                  {inline(cell)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A lesson's code, as typed: always left to right, in a box that scrolls. */
function RichCode({ code, language }: { code: string; language?: string }) {
  const words = usePageWords('lessonText');
  return (
    <div
      className="border-site-border bg-site-surface rounded-block-inner overflow-hidden border"
      data-rich-code=""
    >
      {language ? (
        <p className="border-site-border text-site-text-2 m-0 border-b px-3 py-1.5 text-xs font-semibold">
          {language}
        </p>
      ) : null}
      <pre
        dir="ltr"
        role="region"
        aria-label={words.code}
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a box that scrolls must take focus (WCAG 2.1.1)
        tabIndex={0}
        className="m-0 overflow-x-auto p-3 text-start font-mono text-sm leading-relaxed"
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}

/** A boxed remark, with what it is in words, never by its colour alone. */
function RichCallout({ tone, rows }: { tone: CalloutTone; rows: RichLine[] }) {
  const words = usePageWords('lessonText');
  return (
    <div
      role="note"
      aria-label={words[tone]}
      className={cn(
        // A link in it takes the box's own ink: the page's link colour is only
        // checked on the page and its cards.
        'rounded-block-inner flex flex-col gap-1 border-s-4 px-4 py-3 [--site-link:currentColor]',
        tone === 'warning'
          ? 'bg-site-notice text-site-on-notice border-current'
          : 'bg-site-surface-2 text-site-text border-site-button'
      )}
      data-rich-callout={tone}
    >
      <p aria-hidden="true" className="m-0 text-sm font-bold">
        {words[tone]}
      </p>
      <p className="m-0" {...linesDir(rows)}>
        {lines(rows)}
      </p>
    </div>
  );
}

/**
 * A creator's text with bold, italic, links and lists (see rich-text.ts for
 * the format), drawn as React elements. Nothing in it is ever read as HTML,
 * and links that aren't safe show as plain words. A rich document saved in
 * the field (app#1150) adds underline, a highlighter, colours, fonts, sizes
 * and named styles for paragraphs; markdown draws exactly as before.
 */
export function RichText({
  text,
  markers = 'outside',
  className,
  marks,
  part = 'text',
  headings = false,
  maxLength,
  highlight,
  lesson = false,
}: {
  text: string | null | undefined;
  /** `inside` keeps bullets with centred or end-aligned text. */
  markers?: 'inside' | 'outside';
  className?: string;
  /** Marks the text for edit mode, as editable(path, 'longText'). */
  marks?: EditMarks;
  /** The text's part name, for custom styles (see parts.ts). */
  part?: PartName;
  /**
   * Reads `## ` and `### ` lines as headings (h2 and h3, under the page's
   * h1), each with an id to link to. For policy pages; off for text blocks.
   */
  headings?: boolean;
  /** The most text read (see parseRichText). */
  maxLength?: number;
  /**
   * Words to set apart where they first appear on one line (C15, see
   * markRichBlocks). Left out, the text draws exactly as before.
   */
  highlight?: string | null;
  /**
   * Reads a lesson's text: tables, quotes, code and boxed remarks too, up to
   * LESSON_TEXT_MAX_LENGTH letters. `highlight` isn't read with it.
   */
  lesson?: boolean;
}) {
  const blocks: (MarkedBlock | LessonRichBlock)[] = lesson
    ? parseRichText(text, { headings, maxLength, lesson })
    : markRichBlocks(parseRichText(text, { headings, maxLength }), highlight);
  // Two headings with the same words get -2, -3… so each id stays unique.
  const ids = new Map<string, number>();
  const headingId = (line: MarkedLine) => {
    const base = anchorId(lineWords(line));
    if (!base) return undefined;
    const seen = (ids.get(base) ?? 0) + 1;
    ids.set(base, seen);
    return seen === 1 ? base : `${base}-${seen}`;
  };
  if (blocks.length === 0) return null;
  const list = cn(
    'm-0 flex flex-col gap-1',
    markers === 'inside' ? 'list-inside ps-0' : 'list-outside ps-5'
  );
  return (
    <div
      {...marks}
      data-part={part}
      className={cn('flex flex-col gap-[0.75em] leading-relaxed', className)}
    >
      {blocks.map((block, i) => {
        if (block.type === 'heading') {
          return (
            <SiteHeading
              key={i}
              as={block.level === 2 ? 'h2' : 'h3'}
              size={block.level === 2 ? 'md' : 'sm'}
              id={headingId(block.line)}
              className="mt-[0.5em] scroll-mt-4"
              {...linesDir([block.line])}
            >
              {inline(block.line)}
            </SiteHeading>
          );
        }
        if (block.type === 'paragraph') {
          return (
            <p
              key={i}
              className="m-0"
              {...(block.style ? lineStyle(block.style) : {})}
              {...linesDir(block.lines)}
            >
              {lines(block.lines)}
            </p>
          );
        }
        if (block.type === 'table') return <RichTable key={i} table={block} />;
        if (block.type === 'code')
          return (
            <RichCode key={i} code={block.code} language={block.language} />
          );
        if (block.type === 'callout')
          return <RichCallout key={i} tone={block.tone} rows={block.lines} />;
        if (block.type === 'quote')
          return (
            <blockquote
              key={i}
              className="border-site-button text-site-text-2 m-0 border-s-4 ps-4 italic"
              {...linesDir(block.lines)}
            >
              <p className="m-0">{lines(block.lines)}</p>
            </blockquote>
          );
        const items = block.items.map((item, at) => (
          <li key={at} className="m-0" {...linesDir([item])}>
            {inline(item)}
          </li>
        ));
        return block.ordered ? (
          <ol
            key={i}
            start={block.start === 1 ? undefined : block.start}
            className={cn(list, 'list-decimal')}
          >
            {items}
          </ol>
        ) : (
          <ul key={i} className={cn(list, 'list-disc')}>
            {items}
          </ul>
        );
      })}
    </div>
  );
}
