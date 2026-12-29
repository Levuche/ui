'use client';

import { Fragment, useEffect, useRef, useState, type RefObject } from 'react';
import { Block, type BlockRootProps } from '../atoms/block';
import { pageAgeDelay, TickingNumber } from '../atoms/ticking-number';
import { cn } from '../system/cn';
import { editable, type EditMarks } from '../system/edit';
import { useHydrated, useVisitorLocale } from '../system/locale';
import { usePageWords } from '../system/page-words';
import { WORDS_EN } from '../system/words/en';
import {
  clockFace,
  describeHours,
  describeOffset,
  formatLocalDate,
  isLocalTimeCity,
  isOpenAt,
  isValidTimeZone,
  localTimeParts,
  localTimeZone,
  msToNextMinute,
  offsetFromVisitor,
  zoneDateTime,
  zoneOffset,
  type ClockFace,
  type LocalTimeCity,
  type LocalTimeClock,
  type LocalTimeHours,
  type OffsetWords,
} from '../system/local-time';

/** The words a visitor reads on the block. */
export type LocalTimeLabels = OffsetWords & {
  /** Above the time. Empty for none. */
  title: string;
  /** The chip while the creator's hours are on. */
  open: string;
  /** The chip outside them. */
  away: string;
};

export const LOCAL_TIME_LABELS: LocalTimeLabels = WORDS_EN.localTime;

/** How much of the grid the block takes, in half-row tiles. */
export const LOCAL_TIME_TILES = ['2x1', '2x2'] as const;
export type LocalTimeTile = (typeof LOCAL_TIME_TILES)[number];

/** The visitor's own time zone, read in the browser. */
function browserTimeZone(): string | undefined {
  try {
    const zone = new Intl.DateTimeFormat().resolvedOptions().timeZone;
    return isValidTimeZone(zone) ? zone : undefined;
  } catch {
    return undefined;
  }
}

/**
 * The live clock: the time `start` until the page runs, then the browser's,
 * moved on at the turn of each minute while the block is on screen and the
 * tab is showing. Never more than once a minute.
 */
function useMinuteClock(
  start: number | undefined,
  live: boolean,
  target: RefObject<HTMLElement | null>
) {
  const [ticked, setTicked] = useState<number | null>(null);
  useEffect(() => {
    if (!live) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let onScreen = true;
    const showing = () =>
      onScreen &&
      (typeof document === 'undefined' ||
        document.visibilityState !== 'hidden');
    const tick = () => {
      clearTimeout(timer);
      timer = undefined;
      if (!showing()) return;
      const now = Date.now();
      setTicked(now);
      timer = setTimeout(tick, msToNextMinute(now) + 50);
    };
    // After the first paint, so the server and the first render agree.
    const first = setTimeout(tick, 0);
    const el = target.current;
    const observer =
      el && typeof IntersectionObserver === 'function'
        ? new IntersectionObserver(([entry]) => {
            const was = onScreen;
            onScreen = Boolean(entry?.isIntersecting);
            if (onScreen && !was) tick();
            if (!onScreen) clearTimeout(timer);
          })
        : null;
    if (el) observer?.observe(el);
    const onVisibility = () => {
      if (showing()) tick();
      else clearTimeout(timer);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearTimeout(first);
      clearTimeout(timer);
      observer?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [live, target]);
  return live ? (ticked ?? start ?? null) : (start ?? null);
}

const DAY = 86_400_000;

/** One half of the day's word, shown while it's that half. */
function HalfDay({
  word,
  name,
  into,
}: {
  word: string;
  name: 'morning' | 'afternoon';
  into: number;
}) {
  return (
    <span
      className="[grid-area:1/1]"
      style={{
        animation: `levuche-${name} ${DAY / 1000}s step-end infinite both`,
        animationDelay: pageAgeDelay(into),
      }}
    >
      {word}
    </span>
  );
}

/** The time on a page that runs no script, moved on by the style sheet. */
function StyledClock({ face, large }: { face: ClockFace; large: boolean }) {
  const { hours, periods } = face;
  const period = periods ? (
    <span
      className={cn(
        'inline-grid font-semibold tracking-normal',
        large ? 'text-2xl' : 'text-lg',
        periods.first ? 'me-1.5' : 'ms-1.5'
      )}
    >
      <HalfDay word={periods.morning} name="morning" into={face.dayInto} />
      <HalfDay word={periods.afternoon} name="afternoon" into={face.dayInto} />
    </span>
  ) : null;
  return (
    <span data-css-clock="">
      {periods?.first ? period : null}
      <TickingNumber
        from={hours.from}
        to={hours.to}
        every={3_600_000}
        into={face.hoursInto}
        pad={hours.pad}
      />
      {face.between}
      <TickingNumber from={0} to={59} every={60_000} into={face.minutesInto} />
      {periods?.first ? null : period}
    </span>
  );
}

/**
 * The creator's local time, so visitors in other countries know whether it's
 * a good moment to message or book: a title, the time large, and the date
 * and city small under it. Optionally how far ahead or behind the visitor
 * that is ("4 h 30 min ahead of you"), worked out in the visitor's browser,
 * and an "Open now" or "Away" chip from the creator's working hours.
 *
 * The server can't know the time a visitor will read the page at, so it
 * writes the time from `now` (the app's clock when it made the page), or a
 * placeholder without it. The browser takes over once the page runs, and
 * moves the time on once a minute, only while the block is on screen and the
 * tab is showing. Screen readers read the time when they reach it, never on
 * each tick, and nothing moves.
 *
 * On a live page that runs no script, `drawnAt` says when the page was made:
 * the style sheet then moves the time on from there (ticking-number.tsx),
 * with the date, and "Open now" or "Away", as they were then. So the app
 * draws such a page again now and then: on each quarter of an hour is
 * enough, since zones and opening hours change on those.
 *
 * `timeZone`, an IANA zone such as "Europe/Lisbon", wins over the city's;
 * one Intl doesn't know falls back to the city's, so a typo can't break the
 * page.
 */
export function LocalTime({
  city,
  cityName,
  timeZone,
  clock = 'auto',
  showDate = true,
  showCity = true,
  showOffset = true,
  hours,
  tile = '2x1',
  labels,
  locale,
  now: start,
  drawnAt,
  live = true,
  visitorTimeZone,
  ...root
}: BlockRootProps & {
  /** The creator's city, from LOCAL_TIME_CITY_IDS. */
  city: LocalTimeCity;
  /** The city's name as shown, over the list's (as "Kochi"). */
  cityName?: string;
  /** An IANA time zone, over the city's. */
  timeZone?: string;
  /** 12-hour, 24-hour, or the visitor's own way. */
  clock?: LocalTimeClock;
  showDate?: boolean;
  showCity?: boolean;
  /** How far ahead or behind the visitor the creator is. */
  showOffset?: boolean;
  /** When the creator is around, for the "Open now" or "Away" chip. */
  hours?: LocalTimeHours;
  tile?: LocalTimeTile;
  labels?: Partial<LocalTimeLabels>;
  /** For the time and date. Left out, the visitor's own once the page runs. */
  locale?: string;
  /**
   * The time (ms) the server and the first render show, such as the app's
   * clock when it made the page. Left out, a placeholder until the page runs.
   */
  now?: number;
  /** When the page was made (ms), on a page that runs no script; see above. */
  drawnAt?: number;
  /** False keeps showing `now`, for previews and tests. */
  live?: boolean;
  /** The visitor's IANA time zone. Left out, the browser's, once it runs. */
  visitorTimeZone?: string;
}) {
  const words = usePageWords('localTime', labels);
  const cities = usePageWords('localTimeCities');
  const zone = localTimeZone(city, timeZone);
  // The creator's own name for the city, else its name in the page's language.
  const place =
    cityName?.trim() || (isLocalTimeCity(city) ? cities[city] : zone);
  const shownLocale = useVisitorLocale(locale);
  const hydrated = useHydrated();
  const timeRef = useRef<HTMLParagraphElement>(null);
  const ticked = useMinuteClock(start, live, timeRef);
  const face =
    ticked === null && !hydrated && drawnAt !== undefined
      ? clockFace(drawnAt, zone, shownLocale, clock)
      : null;
  const at = ticked ?? (face ? drawnAt! : null);
  const large = tile === '2x2';

  const visitorZone = isValidTimeZone(visitorTimeZone)
    ? visitorTimeZone
    : hydrated
      ? browserTimeZone()
      : undefined;
  let offset: string | null = null;
  if (showOffset && at !== null) {
    if (visitorZone) {
      offset = describeOffset(offsetFromVisitor(at, zone, visitorZone), words);
    } else if (hydrated) {
      // No zone name from the browser: its offset still tells.
      offset = describeOffset(
        zoneOffset(at, zone) + new Date(at).getTimezoneOffset(),
        words
      );
    }
  }
  const open = at === null ? null : isOpenAt(at, zone, hours);
  const date =
    showDate && at !== null ? formatLocalDate(at, zone, shownLocale) : null;
  const under: { text: string; marks?: EditMarks }[] = [];
  if (date) under.push({ text: date });
  // Already in the clock's place while there is no clock.
  // With no clock (a page with no script, or one made without a time) the
  // city stands where the time would, and the hours are written out under
  // it: "Open now" can't be known there, but when the creator is around
  // can, so the tile is never just a city's name (#276).
  const noClock = at === null && !hydrated;
  const written = noClock ? describeHours(hours, shownLocale) : null;
  if (written)
    under.push({ text: written, marks: editable('hours', 'setting') });
  if (showCity && place && !noClock) {
    under.push({
      text: place,
      marks: cityName?.trim()
        ? editable('cityName')
        : editable('city', 'setting'),
    });
  }

  return (
    <Block
      name="local-time"
      data-tile={tile}
      data-zone={zone}
      {...root}
      className={cn('@container', root.className)}
    >
      {words.title ? (
        <p
          data-part="title"
          {...editable('labels.title')}
          className="text-site-text-2 m-0 text-sm font-semibold"
        >
          {words.title}
        </p>
      ) : null}
      <p
        {...editable(timeZone ? 'timeZone' : 'city', 'setting')}
        ref={timeRef}
        className={cn(
          'm-0 leading-none font-bold tracking-tight tabular-nums',
          large ? 'text-5xl @md:text-6xl' : 'text-4xl'
        )}
      >
        {face ? (
          <>
            <StyledClock face={face} large={large} />
            {/* What a browser that can't move it shows. */}
            <span
              data-clock-words=""
              className={cn(
                'block leading-tight tracking-normal',
                large ? 'text-3xl' : 'text-2xl'
              )}
            >
              {place}
            </span>
          </>
        ) : at === null ? (
          // No clock yet, and none ever on a page with no script: the
          // place, never dashes (ui#149).
          hydrated || !place ? (
            <span aria-hidden className="text-site-text-2">
              --:--
            </span>
          ) : (
            <span
              data-no-clock=""
              className={cn(
                'block leading-tight tracking-normal',
                large ? 'text-3xl' : 'text-2xl'
              )}
            >
              {place}
            </span>
          )
        ) : (
          <time dateTime={zoneDateTime(at, zone)}>
            {localTimeParts(at, zone, shownLocale, clock).map((part, i) =>
              part.type === 'period' ? (
                <span
                  key={i}
                  className={cn(
                    'font-semibold tracking-normal',
                    large ? 'text-2xl' : 'text-lg',
                    i > 0 ? 'ms-1.5' : 'me-1.5'
                  )}
                >
                  {part.value}
                </span>
              ) : (
                <span key={i}>{part.value}</span>
              )
            )}
          </time>
        )}
      </p>
      {under.length ? (
        <p className="text-site-text-2 m-0 text-sm">
          {under.map((item, i) => (
            <Fragment key={i}>
              {i > 0 ? (
                <>
                  <span aria-hidden> · </span>
                  <span className="sr-only">, </span>
                </>
              ) : null}
              <span {...item.marks}>{item.text}</span>
            </Fragment>
          ))}
        </p>
      ) : null}
      {offset || open !== null ? (
        <div
          className={cn(
            'flex flex-wrap items-center gap-x-3 gap-y-2',
            large ? 'mt-auto' : undefined
          )}
        >
          {open !== null ? (
            <p
              {...editable('hours', 'setting')}
              className="m-0"
              data-open={open}
            >
              <span className="bg-site-surface-2 text-site-text inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold">
                <span
                  aria-hidden
                  className={cn(
                    'size-2 rounded-full',
                    open ? 'bg-site-accent' : 'bg-site-text-2'
                  )}
                />
                <span
                  data-part="status"
                  {...editable(open ? 'labels.open' : 'labels.away')}
                >
                  {open ? words.open : words.away}
                </span>
              </span>
            </p>
          ) : null}
          {offset ? (
            <p className="text-site-text-2 m-0 text-sm" data-offset>
              {offset}
            </p>
          ) : null}
        </div>
      ) : null}
    </Block>
  );
}
