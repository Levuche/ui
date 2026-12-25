import { Fragment, type ReactNode } from 'react';
import { SiteLink } from '../atoms/link';
import { SiteHeading } from '../atoms/text';
import { cn } from '../system/cn';
import type { PartName } from '../system/parts';
import type { EditMarks } from '../system/edit';
import {
  inlineWords,
  markRichBlocks,
  type MarkedInline,
  type MarkedLine,
} from '../system/highlight';
import { isSafeHref } from '../system/href';
import { hasRightToLeftLetters } from '../system/language';
import {
  anchorId,
  parseRichText,
  RICH_SIZE_EM,
  richFontFamily,
  type RichLineStyle,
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
const autoDir = (lines: readonly MarkedLine[]) =>
  lines.some((line) => hasRightToLeftLetters(lineWords(line)))
    ? { dir: 'auto' as const }
    : {};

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
}) {
  const blocks = markRichBlocks(
    parseRichText(text, { headings, maxLength }),
    highlight
  );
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
              {...autoDir([block.line])}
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
              {...autoDir(block.lines)}
            >
              {lines(block.lines)}
            </p>
          );
        }
        const items = block.items.map((item, at) => (
          <li key={at} className="m-0" {...autoDir([item])}>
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
