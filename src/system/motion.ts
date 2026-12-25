/*
 * Plain maths for the blocks that keep moving: the scrolling text strip and
 * the ring of words around the profile picture. No React, so it runs on a
 * server, in a browser or in a test, and the server and the browser draw the
 * same thing.
 */

/** The fewest seconds a pass or a turn may take, so nothing races past. */
export const MIN_MOTION_SECONDS = 5;

/**
 * Seconds for one pass or turn: `value` when it's a number of seconds, kept
 * to at least MIN_MOTION_SECONDS, otherwise `fallback`.
 */
export function motionSeconds(value: unknown, fallback: number): number {
  const seconds = Number(value);
  if (value === undefined || value === null || !Number.isFinite(seconds)) {
    return fallback;
  }
  return Math.max(MIN_MOTION_SECONDS, seconds);
}

/**
 * Seconds of motion a page that runs no script may show. Nothing there can
 * pause it, so it has to stop by itself in under five seconds (WCAG 2.2.2).
 */
export const NO_SCRIPT_MOTION_SECONDS = 4.5;

/**
 * Seconds for the one turn a ring of words makes on a page that runs no
 * script: the ring's own speed, cut to NO_SCRIPT_MOTION_SECONDS. A whole
 * turn ends where it began, so the ring stops on its first word.
 */
export function noScriptTurnSeconds(value: unknown, fallback: number): number {
  return Math.min(NO_SCRIPT_MOTION_SECONDS, motionSeconds(value, fallback));
}

/** The most times a strip draws its words in each half. */
export const MAX_STRIP_REPEATS = 20;

/**
 * How many times a scrolling strip draws its words in each half of its row,
 * so one half is at least as wide as the strip and the loop shows no gap.
 * Both widths are in px.
 */
export function stripRepeats(setWidth: number, viewWidth: number): number {
  if (!(setWidth > 0) || !(viewWidth > 0)) return 1;
  return Math.min(
    MAX_STRIP_REPEATS,
    Math.max(1, Math.ceil(viewWidth / setWidth))
  );
}

/** How a ring of words around a picture is drawn. All sizes in px. */
export type WordRingShape = {
  /** Width and height of the whole ring, picture included. */
  size: number;
  /** The circle the words sit on, from the middle. */
  radius: number;
  fontSize: number;
  /**
   * The words, repeated to go round once, each time followed by the
   * separator and a space, so the separator where the circle closes has a
   * space on both sides like every other one.
   */
  text: string;
  /** Length of the circle, which the words are spread to fill. */
  length: number;
  /** An SVG path for the circle, clockwise from the left, in a box of `size`. */
  path: string;
};

/** About how wide a letter is, for its font size, with the ring's spacing. */
const LETTER_WIDTH = 0.72;

const round = (n: number) => Math.round(n * 100) / 100;

/**
 * Px between the edge of the photo's ring (or the photo, with no ring)
 * and the line the ring's words sit on. Small on purpose: enough for the
 * letters' tails to clear the ring, no more.
 */
export const WORD_RING_GAP = 6;

/** Marks creators type between a ring's words, besides the ring's own. */
const RING_MARKS = ['•', '·', '∙', '|'];

/**
 * A ring's words with single spaces, no separator at the start or the end,
 * and never two in a row. The ring adds its own where the words meet, so one
 * the creator typed there showed twice (#502). Separators typed between
 * words stay as typed.
 */
function ringWords(words: string, separator: string): string {
  const own = separator.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const mark = `(?:[${RING_MARKS.join('')}]${own ? `|${own}` : ''})`;
  const run = `${mark}(?:\\s*${mark})*`;
  return words
    .replace(/\s+/g, ' ')
    .trim()
    .replace(new RegExp(`^${run}\\s*|\\s*${run}$`, 'g'), '')
    .replace(new RegExp(`(${mark})(?:\\s*${mark})+`, 'g'), '$1');
}

/**
 * Lays out a ring of words around a picture `pictureSize` px wide: the font
 * size, how often the words go round, and the circle they sit on. The words
 * repeat to fill the circle, and very long words get smaller to fit once.
 * `reach` is how far the photo's own ring reaches past its edge, in px.
 */
export function wordRingShape(
  pictureSize: number,
  words: string,
  separator = '•',
  reach = 0
): WordRingShape {
  const picture = Math.min(400, Math.max(32, Number(pictureSize) || 76));
  // The words' line sits a small gap past the photo's ring (ui#482), so
  // the letters' tails clear it and the ring and the words never touch.
  const out = Math.min(40, Math.max(0, Number(reach) || 0));
  const radius = picture / 2 + out + WORD_RING_GAP;
  const length = 2 * Math.PI * radius;
  // Words that are only separators leave a ring of the separator alone.
  const once =
    `${ringWords(words, separator)} ${separator.trim()} `.trimStart();
  const wanted = Math.min(16, Math.max(10, picture * 0.14));
  // Shrink (down to 7 px) only when the words don't fit round once.
  const fontSize = round(
    Math.max(7, Math.min(wanted, length / (once.length * LETTER_WIDTH)))
  );
  const repeats = Math.max(
    1,
    Math.floor(length / (once.length * fontSize * LETTER_WIDTH))
  );
  // Capitals reach about 0.75 of the font size above the line.
  const size = 2 * Math.ceil(radius + fontSize * 0.8 + 2);
  const middle = size / 2;
  const r = round(radius);
  return {
    size,
    radius: r,
    fontSize,
    // SVG drops a trailing space, so the last one is a no-break space:
    // without it the last separator touches the first word where the
    // circle closes (ui#490).
    text: `${once.repeat(repeats).trimEnd()}\u00a0`,
    length: round(length),
    path: `M ${round(middle - radius)} ${middle} a ${r} ${r} 0 1 1 ${round(
      2 * radius
    )} 0 a ${r} ${r} 0 1 1 ${round(-2 * radius)} 0`,
  };
}
