import { Fragment, type ReactNode } from 'react';
import { cn } from '../system/cn';
import { filled } from '../system/filled';
import {
  highlightRuns,
  isPlainRuns,
  type HighlightRun,
} from '../system/highlight';

/** How words set apart look: italics in the theme's display font. */
export const HIGHLIGHT_CLASS =
  'text-site-text font-[family-name:var(--site-display-font,var(--site-font))] text-[1.15em] italic';

function marked(run: HighlightRun, key: number, inHighlight: boolean) {
  let node: ReactNode = run.text;
  // Words set apart are in italics already.
  if (run.em && !inHighlight) node = <em>{node}</em>;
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
      highlightClassName="text-inherit"
    />
  );
}
