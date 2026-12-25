import { Fragment, type ReactNode } from 'react';
import { cn } from '../system/cn';
import { filled } from '../system/filled';
import {
  highlightRuns,
  isPlainRuns,
  type HighlightRun,
} from '../system/highlight';

/**
 * How words set apart look: italics in the theme's font for them (its
 * `highlightFont`, else its display font) and its colour for them (its
 * `highlightColor`, else the text's). Small words, so where that colour is
 * faint for them, a shade of it that reads (highlightSmallColor, app#731).
 */
export const HIGHLIGHT_CLASS =
  'text-[color:var(--site-highlight-small,var(--site-highlight-color,var(--site-text)))] font-[family-name:var(--site-highlight-font,var(--site-display-font,var(--site-font)))] text-[1.15em] italic';

/**
 * Words set apart inside a title or text: the page's or section's colour for
 * them, else the colour of the words around them (a card's light words on
 * its fill stay light).
 */
export const HIGHLIGHT_IN_TEXT_CLASS =
  'text-[color:var(--site-highlight-small,var(--site-highlight-color,currentColor))]';

/**
 * Words set apart in a section's or a card's title: as in text, but in the
 * exact colour, which large words can carry. In a small section or on a page
 * with compact text a title is small too, and tokens.css sets
 * --site-highlight-title to the shade small words take.
 */
export const HIGHLIGHT_IN_TITLE_CLASS =
  'text-[color:var(--site-highlight-title,var(--site-highlight-color,currentColor))]';

function marked(run: HighlightRun, key: number, inHighlight: boolean) {
  let node: ReactNode = run.text;
  // Words set apart are in italics already.
  if (run.em && !inHighlight) node = <em>{node}</em>;
  if (run.del) node = <s>{node}</s>;
  if (run.strong) node = <strong>{node}</strong>;
  return <Fragment key={key}>{node}</Fragment>;
}

/**
 * Short text, such as a tagline, with its **bold** and *italic* drawn and
 * `highlight` set apart (see highlight.ts). Text with no marks and no words
 * to set apart is returned as it is, so it draws exactly as plain text. Put
 * it inside the element that holds the text and its edit marks.
 */
export function HighlightedText({
  text,
  highlight,
  highlightClassName,
}: {
  text: string;
  /** Words of the text to set apart, with or without their marks. */
  highlight?: string | null;
  /** Added to the look of the words set apart. */
  highlightClassName?: string;
}) {
  const runs = highlightRuns(text, highlight);
  if (isPlainRuns(runs)) return <>{text}</>;
  const out: ReactNode[] = [];
  for (let i = 0; i < runs.length; i++) {
    const run = runs[i]!;
    if (!run.highlight) {
      out.push(marked(run, i, false));
      continue;
    }
    // The words set apart are one element, whatever marks are inside.
    const inside: ReactNode[] = [];
    let j = i;
    while (j < runs.length && runs[j]!.highlight) {
      inside.push(marked(runs[j]!, j, true));
      j++;
    }
    out.push(
      <em
        key={i}
        className={
          highlightClassName
            ? cn(HIGHLIGHT_CLASS, highlightClassName)
            : HIGHLIGHT_CLASS
        }
      >
        {inside}
      </em>
    );
    i = j - 1;
  }
  return <>{out}</>;
}

/**
 * A section's heading or a card's title with its words set apart (C15):
 * with no `highlight` it's the title as typed, so a title's HTML is the
 * same as before and its marks aren't read; with one, it's HighlightedText.
 * The words set apart keep the title's own colour, so a card's light words
 * on its fill stay light. Put it inside the element that holds the title
 * and its edit marks.
 */
export function TitleWords({
  text,
  highlight,
}: {
  /** The title. Anything but words is drawn as it is. */
  text: ReactNode;
  /** Words of the title to set apart (see HIGHLIGHT_SETTING). */
  highlight?: string | null;
}) {
  if (typeof text !== 'string' || !filled(highlight)) return <>{text}</>;
  return (
    <HighlightedText
      text={text}
      highlight={highlight}
      highlightClassName={HIGHLIGHT_IN_TITLE_CLASS}
    />
  );
}

/**
 * A card's detail line with its marks drawn (gap 2 of the reference page
 * rebuild, 6 Dec 2026): **bold**, *italic* and ~~struck through~~, as "instead
 * of ~~$181~~". Links aren't read, so a line inside a card's link never
 * holds a second link. A line with no marks is the string as typed, so its
 * HTML stays the same. Put it inside the element that holds the line and
 * its edit marks.
 */
export function DetailWords({ text }: { text: ReactNode }) {
  if (typeof text !== 'string') return <>{text}</>;
  return <HighlightedText text={text} />;
}
