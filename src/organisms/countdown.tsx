'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Block, type BlockRootProps } from '../atoms/block';
import { TickingNumber } from '../atoms/ticking-number';
import { parseEventTime } from '../system/calendar';
import { editable } from '../system/edit';
import { SERVER_LOCALE } from '../system/locale';
import { WORDS_EN } from '../system/words/en';
import { usePageLocale, usePageWords } from '../system/page-words';
import type { HeadingTag } from '../molecules/item-head';
import { filled } from '../system/filled';

/** The names of the units, as the visitor reads them. */
export type CountdownLabels = {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
};

export const COUNTDOWN_LABELS: CountdownLabels = WORDS_EN.countdown;

const UNITS = [
  { key: 'days', ms: 86_400_000 },
  { key: 'hours', ms: 3_600_000 },
  { key: 'minutes', ms: 60_000 },
  { key: 'seconds', ms: 1_000 },
] as const;

/** Days, hours, minutes and seconds left until `to`. */
export function timeLeft(to: Date | string, now: number) {
  let left = Math.max(0, new Date(to).getTime() - now);
  return UNITS.map((unit) => {
    const value = Math.floor(left / unit.ms);
    left -= value * unit.ms;
    return { label: unit.key as string, value };
  });
}

/**
 * How each number of a countdown moves with no script, from what was left
 * when the page was made: hours, minutes and seconds round and round as
 * often as they still have to, and the days once down to none.
 */
export function countdownTicks(left: number) {
  const day = UNITS[0].ms;
  return UNITS.map((unit, i) => {
    const round = i === 0 ? null : UNITS[i - 1]!.ms;
    // The days: as many steps as there are, the last of them today.
    if (round === null) {
      const days = Math.floor(left / day);
      return {
        label: unit.key as string,
        from: days,
        to: 0,
        every: day,
        into: (days + 1) * day - left,
        times: 1,
      };
    }
    return {
      label: unit.key as string,
      from: round / unit.ms - 1,
      to: 0,
      every: unit.ms,
      into: round - (left % round),
      times: Math.floor(left / round) + 1,
    };
  });
}

const two = (n: number) => String(n).padStart(2, '0');

/**
 * The moment a countdown ends, as words a visitor can read with no clock:
 * what a page that runs no script shows in place of the ticking numbers
 * (ui#149). A time written with an offset is shown in that offset
 * ("GMT+5:30"), one with none as it was written, and a date alone as the
 * day. Null when it can't be read.
 */
export function countdownDate(
  to: Date | string,
  locale?: string
): { iso: string; text: string } | null {
  const time =
    typeof to === 'string'
      ? parseEventTime(to)
      : Number.isFinite(to.getTime())
        ? parseEventTime(to.toISOString())
        : null;
  if (!time) return null;
  const { wall } = time;
  // The written time, laid on UTC so it's formatted as written.
  const written = new Date(
    Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute)
  );
  const day = `${wall.year}-${two(wall.month)}-${two(wall.day)}`;
  const format = (options: Intl.DateTimeFormatOptions, date = written) =>
    new Intl.DateTimeFormat(locale, { timeZone: 'UTC', ...options }).format(
      date
    );
  if (time.allDay) return { iso: day, text: format({ dateStyle: 'long' }) };
  const clock = `${day}T${two(wall.hour)}:${two(wall.minute)}`;
  const dated = { dateStyle: 'long', timeStyle: 'short' } as const;
  if (time.utc === null || time.offset === null)
    return { iso: clock, text: format(dated) };
  const sign = time.offset < 0 ? '-' : '+';
  const away = Math.abs(time.offset);
  const zone = `${sign}${two(Math.floor(away / 60))}:${two(away % 60)}`;
  const named = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  } as const;
  const instant = new Date(time.utc);
  let text: string;
  try {
    // An offset as a time zone ("+05:30") names itself "GMT+5:30".
    text = format({ ...named, timeZone: time.offset ? zone : 'UTC' }, instant);
  } catch {
    // A runtime that takes no offset zones: the same moment in UTC.
    text = format(named, instant);
  }
  return { iso: instant.toISOString(), text };
}

/** One number and its name, and the number itself. */
const UNIT =
  'bg-site-surface-2 rounded-block-inner flex min-w-14 flex-col items-center px-2 py-1.5';
const NUMBER = 'text-2xl font-bold tabular-nums';

/**
 * A countdown to a launch, a live stream or the end of a sale. It ticks once
 * a second in the visitor's browser and shows `doneLabel` once time is up.
 * Screen readers read it when they reach it, not on every tick. Until the
 * first tick it shows the date and time it ends instead of numbers that
 * can't move. With `drawnAt`, on a live page that runs no script, the style
 * sheet moves the numbers (ticking-number.tsx), over that date.
 */
export function Countdown({
  to,
  title,
  headingAs: Heading = 'h3',
  doneLabel: doneLabelProp,
  doneContent,
  labels,
  showSeconds = true,
  now: fixedNow,
  drawnAt,
  onDone,
  ...root
}: BlockRootProps & {
  to: Date | string;
  title?: ReactNode;
  /** The title's level on the page. `p` when it's only for looks. */
  headingAs?: HeadingTag;
  doneLabel?: ReactNode;
  /** Shown under `doneLabel` once time is up, such as a link to the stream. */
  doneContent?: ReactNode;
  labels?: Partial<CountdownLabels>;
  showSeconds?: boolean;
  /** Freeze the clock at this time (ms), for previews and tests. */
  now?: number;
  /**
   * When the page was made (ms), on a page that runs no script: the numbers
   * then count from there, and the app says how old the page is in
   * `--page-age` (ticking-number.tsx).
   */
  drawnAt?: number;
  /** Called once when time runs out in the visitor's browser. */
  onDone?: () => void;
}) {
  const own = usePageWords('props');
  const doneLabel = doneLabelProp === undefined ? own.live : doneLabelProp;
  const words = usePageWords('countdown', labels);
  // The clock starts in the browser, so the server and the first render
  // agree (no time until it has ticked once).
  const [ticked, setTicked] = useState<number | null>(null);
  useEffect(() => {
    if (fixedNow !== undefined) return;
    const tick = () => setTicked(Date.now());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [fixedNow]);
  const now = fixedNow ?? ticked;

  // A date that can't be read shows dashes and never ends.
  const end = new Date(to).getTime();
  const valid = Number.isFinite(end);
  // With no script, whether it was over when the page was made.
  const done = valid && end <= (now ?? drawnAt ?? -Infinity);
  useEffect(() => {
    if (done && fixedNow === undefined) onDone?.();
    // Only when it turns done.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  // No clock yet (or ever, with no script): the end itself, as words.
  const pageLocale = usePageLocale();
  const ends =
    now === null && valid
      ? countdownDate(to, pageLocale ?? SERVER_LOCALE)
      : null;
  const ticks =
    ends && drawnAt !== undefined
      ? countdownTicks(end - drawnAt).filter(
          (part) => showSeconds || part.label !== 'seconds'
        )
      : null;

  const parts = (
    now === null || !valid
      ? UNITS.map((u) => ({ label: u.key as string, value: null }))
      : timeLeft(to, now)
  ).filter((part) => showSeconds || part.label !== 'seconds');

  return (
    <Block name="countdown" defaults={{ align: 'center' }} {...root}>
      {filled(title) ? (
        <Heading
          data-part="title"
          {...editable('title')}
          className="m-0 font-bold"
        >
          {title}
        </Heading>
      ) : null}
      {/* In the page from the start, so the done words are read out when
          they arrive rather than mounting with the region. */}
      <p
        role="status"
        className="text-site-link m-0 text-xl font-bold empty:sr-only"
      >
        {done ? (
          <span data-part="title" {...editable('doneLabel')}>
            {doneLabel}
          </span>
        ) : null}
      </p>
      {done ? (
        doneContent ? (
          <div
            data-part="text"
            {...editable('doneContent', 'longText')}
            className="whitespace-pre-line"
          >
            {doneContent}
          </div>
        ) : null
      ) : ends ? (
        <>
          {ticks ? (
            // Screen readers get the date under it, which holds still.
            <p
              aria-hidden
              data-css-clock=""
              className="m-0 flex justify-center gap-2"
            >
              {ticks.map(({ label, ...tick }) => (
                <span key={label} className={UNIT}>
                  <span className={NUMBER}>
                    <TickingNumber {...tick} />
                  </span>
                  <span data-part="label" className="text-site-text-2 text-xs">
                    {words[label as keyof CountdownLabels]}
                  </span>
                </span>
              ))}
            </p>
          ) : null}
          <p
            {...editable('to', 'setting')}
            className={
              ticks ? 'text-site-text-2 m-0 text-sm' : 'm-0 text-xl font-bold'
            }
          >
            <time dateTime={ends.iso}>{ends.text}</time>
          </p>
        </>
      ) : (
        <p
          {...editable('to', 'setting')}
          role="timer"
          className="m-0 flex justify-center gap-2"
        >
          {parts.map((part) => (
            <span key={part.label} className={UNIT}>
              <span className={NUMBER}>
                {part.value === null
                  ? '–'
                  : String(part.value).padStart(2, '0')}
              </span>
              <span
                data-part="label"
                {...editable(`labels.${part.label}`)}
                className="text-site-text-2 text-xs"
              >
                {words[part.label as keyof CountdownLabels]}
              </span>
            </span>
          ))}
        </p>
      )}
    </Block>
  );
}
