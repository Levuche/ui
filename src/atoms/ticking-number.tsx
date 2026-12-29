import type { CSSProperties } from 'react';

/*
 * A clock's numbers on a page that runs no script (a live creator page):
 * the style sheet moves them. Each number is a whole-number custom property
 * (`--tick`, tokens.css) that a CSS animation steps through, drawn with a
 * counter. The animation starts part way in, by where the clock was when
 * the page was made (`drawnAt`) and how old the page is by now: the app
 * says that in `--page-age`, in seconds, on any element around it, since a
 * page can be kept for a while and sent to many visitors.
 *
 * Drawn only where a browser moves such a property (`data-css-clock` shows,
 * `data-clock-words` hides; tokens.css): any other keeps the words.
 */

const SECOND = 1000;

/** The most steps a browser is asked to draw: some 270 years of days. */
const MAX_STEPS = 100_000;

/**
 * One number of a clock. It goes from `from` to `to` by one every `every`
 * ms, and again from the start, `times` times (for ever if left out).
 * `into` is how far into that round it was when the page was made.
 */
export function TickingNumber({
  from,
  to,
  every,
  into,
  times,
  pad = true,
}: {
  from: number;
  to: number;
  every: number;
  into: number;
  times?: number;
  /** Two digits, as "05". */
  pad?: boolean;
}) {
  const steps = Math.abs(to - from) + 1;
  // One step is no animation (steps() takes two or more): the number itself.
  const still = steps < 2 || steps > MAX_STEPS;
  return (
    <span
      data-clock-number={pad ? 'padded' : 'plain'}
      style={
        (still
          ? { '--tick': from }
          : {
              '--tick-from': from,
              '--tick-to': to,
              animationName: 'levuche-tick',
              animationDuration: `${(steps * every) / SECOND}s`,
              animationTimingFunction: `steps(${steps}, jump-none)`,
              animationIterationCount: times ?? 'infinite',
              animationFillMode: 'both',
              animationDelay: pageAgeDelay(into),
            }) as unknown as CSSProperties
      }
    />
  );
}

/** An animation that began `into` ms before the page was made. */
export const pageAgeDelay = (into: number) =>
  `calc(var(--page-age, 0) * -1s - ${into / SECOND}s)`;
