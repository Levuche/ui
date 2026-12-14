import { Fragment, type ReactNode } from 'react';
import { SiteButton } from '../atoms/button';
import { SiteLink } from '../atoms/link';
import { SiteHeading, SiteText } from '../atoms/text';
import { isTimeZone } from '../system/calendar';
import { cn } from '../system/cn';
import { sameSitePath } from '../system/href';
import { usePageLocale, usePageWords } from '../system/page-words';
import { WORDS_EN } from '../system/words/en';

/*
 * Picking a time on the buy page (ui#194). The buy page runs no script and
 * is never cached, so every choice is a link the server draws again: a day
 * is `?day=`, a time is `?slot=`, a zone is a plain GET form, and the app
 * builds every address. Live pages never pick times; a booking card links
 * here (ui#193).
 *
 * It isn't a block a creator adds: no data-block, settings or edit marks.
 */

/** The words of the time picker on the buy page. */
export type BuyTimesLabels = typeof WORDS_EN.buyTimes;

export const BUY_TIMES_LABELS: BuyTimesLabels = WORDS_EN.buyTimes;

/**
 * One free time, as the app reads it from BuildBase: start and end in UTC
 * (ISO), and how many places are left. A slot with none left, or with an
 * end that isn't after its start, is left out.
 */
export interface BuySlot {
  start: string;
  end: string;
  remaining?: number;
}

/** One time on a day, ready to draw. */
export interface BuyTime {
  /** The start in UTC, as the slot gave it after a check: what `?slot=` takes. */
  start: string;
  end: string;
  /** The start in the shown zone, as "10:30 AM". */
  label: string;
  /**
   * The start in the creator's zone, as "Fri 5:00 AM", only when their
   * clock reads differently at that moment.
   */
  creatorLabel?: string;
  remaining?: number;
}

/** One day in the shown zone, with its times in order. */
export interface BuyDay {
  /** The date in the shown zone, as "2026-03-10": what `?day=` takes. */
  key: string;
  /** As "Tue, Mar 10" in the page's language. */
  label: string;
  times: BuyTime[];
}

/** The zone to show: `zone` when it is one, else UTC. Never throws. */
export function buyZone(zone: unknown): string {
  return isTimeZone(zone) ? zone : 'UTC';
}

/** A zone's place name: "America/Los_Angeles" is "Los Angeles". */
export function zoneCity(zone: string): string {
  const last = zone.split('/').pop() ?? zone;
  return last.replace(/_/g, ' ');
}

/** The zone's offset at a moment, as "GMT+5:30" ("GMT" for UTC). */
export function zoneOffsetName(zone: string, at: number): string {
  const part = new Intl.DateTimeFormat('en-US', {
    timeZone: zone,
    timeZoneName: 'shortOffset',
  })
    .formatToParts(at)
    .find((p) => p.type === 'timeZoneName');
  return part?.value ?? 'GMT';
}

/**
 * "Kolkata (GMT+5:30)", for the zone list: the offset at `at`, or the place
 * alone without a moment.
 */
export function zoneLabel(zone: string, at?: number): string {
  if (zone === 'UTC') return 'UTC';
  return at === undefined || !Number.isFinite(at)
    ? zoneCity(zone)
    : `${zoneCity(zone)} (${zoneOffsetName(zone, at)})`;
}

const dayKeyFormat = (zone: string) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

/** The date of a moment in a zone, as "2026-03-10". */
export function zoneDay(at: number, zone: string): string {
  return dayKeyFormat(zone).format(at);
}

/** Whether two zones' clocks read differently at a moment. */
function clocksDiffer(at: number, a: string, b: string): boolean {
  const wall = (zone: string) =>
    new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
    }).format(at);
  return wall(a) !== wall(b);
}

/**
 * The free times as days in the shown zone, each with its times in order:
 * a slot belongs to the day its start falls on there, so a slot at 04:30
 * UTC is on the day before in Los Angeles. Bad slots are left out.
 */
export function buyDays(
  slots: readonly BuySlot[] | undefined,
  zone: string,
  creatorZone?: string,
  locale?: string
): BuyDay[] {
  const shown = buyZone(zone);
  const creator = isTimeZone(creatorZone) ? creatorZone : undefined;
  const dayName = new Intl.DateTimeFormat(locale, {
    timeZone: shown,
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const timeName = new Intl.DateTimeFormat(locale, {
    timeZone: shown,
    hour: 'numeric',
    minute: '2-digit',
  });
  const creatorName = creator
    ? new Intl.DateTimeFormat(locale, {
        timeZone: creator,
        weekday: 'short',
        hour: 'numeric',
        minute: '2-digit',
      })
    : undefined;
  const keyOf = dayKeyFormat(shown);
  const clean = (Array.isArray(slots) ? slots : [])
    .map((slot) => ({
      slot,
      at: Date.parse(slot?.start),
      until: Date.parse(slot?.end),
    }))
    .filter(
      ({ slot, at, until }) =>
        Number.isFinite(at) &&
        Number.isFinite(until) &&
        until > at &&
        (slot.remaining === undefined ||
          (Number.isFinite(slot.remaining) && slot.remaining > 0))
    )
    .sort((a, b) => a.at - b.at);
  const days = new Map<string, BuyDay>();
  const seen = new Set<number>();
  for (const { slot, at, until } of clean) {
    if (seen.has(at)) continue;
    seen.add(at);
    const key = keyOf.format(at);
    const day = days.get(key) ?? {
      key,
      label: dayName.format(at),
      times: [],
    };
    day.times.push({
      start: new Date(at).toISOString(),
      end: new Date(until).toISOString(),
      label: timeName.format(at),
      creatorLabel:
        creator && creatorName && clocksDiffer(at, shown, creator)
          ? creatorName.format(at)
          : undefined,
      remaining: slot.remaining,
    });
    days.set(key, day);
  }
  return [...days.values()];
}

/** The day to show: the one asked for, else the chosen time's, else the first. */
export function chosenDay(
  days: readonly BuyDay[],
  day?: string,
  slot?: string
): BuyDay | undefined {
  const at = slot ? Date.parse(slot) : NaN;
  return (
    days.find((d) => d.key === day) ??
    days.find((d) => d.times.some((t) => Date.parse(t.start) === at)) ??
    days[0]
  );
}

/** Every zone the browser engine knows, with UTC, sorted by name. */
function allZones(): string[] {
  const supported = (
    Intl as { supportedValuesOf?: (key: string) => string[] }
  ).supportedValuesOf?.('timeZone');
  return Array.isArray(supported) ? supported : [];
}

/** A few words with {braces} filled in. */
function fill(words: string, values: Record<string, ReactNode>): ReactNode {
  return words.split(/(\{\w+\})/).map((part, i) => {
    const key = /^\{(\w+)\}$/.exec(part)?.[1];
    return (
      <Fragment key={i}>
        {key && Object.hasOwn(values, key) ? values[key] : part}
      </Fragment>
    );
  });
}

const CHOICE =
  'rounded-block-inner min-h-control inline-flex items-center justify-center px-4 font-semibold tabular-nums no-underline focus-visible:outline-site-button focus-visible:outline-2 focus-visible:outline-offset-2';
const CHOICE_OFF = 'bg-site-surface-2 text-site-text';
const CHOICE_ON = 'bg-site-button text-site-on-button';

/** Field names kept on the zone form: letters, digits, - and _. */
const FIELD_NAME = /^[A-Za-z][\w-]{0,39}$/;

/**
 * The buy page's time picker: the days that have free times, then the
 * chosen day's times, each a link; the creator's time beside each when
 * their clock reads differently; a GET form to show the times in another
 * zone; and Earlier and Later dates.
 *
 * Every address comes from the app: `dayHref(key)` and `slotHref(start)`
 * build the links (`?day=`, `?slot=`), `zoneAction` is where the zone form
 * goes (it sends `tz` and the `zoneFields` given), and `earlierHref` and
 * `laterHref` move the dates (`?from=`). Each must be a path on this site,
 * or it isn't drawn. The app decides everything: which dates it read,
 * whether a time is still free, the zone to show (`?tz=`, else the buyer's
 * from the request, else the creator's).
 */
export function BuyTimes({
  slots,
  zone,
  creatorZone,
  day,
  slot,
  dayHref,
  slotHref,
  zoneAction,
  zoneFields,
  zones,
  earlierHref,
  laterHref,
  locale,
  now,
  headingAs = 'h2',
  labels,
  className,
}: {
  /** The free times the app read, in UTC. */
  slots: readonly BuySlot[];
  /** The zone to show times in, an IANA name such as "Asia/Kolkata". */
  zone: string;
  /** The creator's zone; their time shows beside each when clocks differ. */
  creatorZone?: string;
  /** The day asked for (`?day=`), as "2026-03-10" in the shown zone. */
  day?: string;
  /** The chosen start (`?slot=`), in UTC. */
  slot?: string;
  dayHref: (day: string) => string | undefined;
  slotHref: (start: string) => string | undefined;
  /** Where the zone form goes; this page (`?`) when left out. */
  zoneAction?: string;
  /** More fields the zone form keeps, such as `{ from: '2026-03-10' }`. */
  zoneFields?: Readonly<Record<string, string>>;
  /** The zones to offer; every zone the server knows when left out. */
  zones?: readonly string[];
  earlierHref?: string;
  laterHref?: string;
  locale?: string;
  /**
   * The moment to give each zone's offset at when there are no times, in
   * ms; the zone list names places alone without it.
   */
  now?: number;
  /** The "Pick a time" heading's level. */
  headingAs?: 'h2' | 'h3';
  labels?: Partial<BuyTimesLabels>;
  className?: string;
}) {
  const words = usePageWords('buyTimes', labels);
  const shownLocale = usePageLocale(locale);
  const shown = buyZone(zone);
  const creator = isTimeZone(creatorZone) ? creatorZone : undefined;
  const days = buyDays(slots, shown, creator, shownLocale);
  const current = chosenDay(days, day, slot);
  const chosenAt = slot ? Date.parse(slot) : NaN;
  const subHeading = headingAs === 'h2' ? 'h3' : 'h4';
  // Offsets as at the first time shown, or the moment the app gives.
  const at = days[0] ? Date.parse(days[0].times[0]!.start) : now;
  const offered = [
    ...new Set(
      [shown, creator, ...(zones ?? allZones()), 'UTC'].filter(
        (z): z is string => isTimeZone(z)
      )
    ),
  ]
    .map((z) => ({ zone: z, label: zoneLabel(z, at) }))
    .sort((a, b) => a.label.localeCompare(b.label));
  const earlier = sameSitePath(earlierHref);
  const later = sameSitePath(laterHref);
  const fields = Object.entries(zoneFields ?? {}).filter(
    ([name, value]) =>
      FIELD_NAME.test(name) && name !== 'tz' && typeof value === 'string'
  );
  const zoneName = zoneCity(shown);

  return (
    <section
      data-buy-times=""
      className={cn('text-site-text flex flex-col gap-4', className)}
    >
      <SiteHeading as={headingAs} size="sm">
        {words.title}
      </SiteHeading>
      {days.length === 0 ? (
        <SiteText className="text-sm" data-buy-times-none="">
          {words.none}
        </SiteText>
      ) : (
        <>
          <nav aria-label={words.days}>
            <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
              {days.map((d) => {
                const href = sameSitePath(dayHref(d.key));
                const on = d.key === current?.key;
                return (
                  <li key={d.key}>
                    {href ? (
                      <SiteLink
                        href={href}
                        newTab={false}
                        aria-current={on ? 'date' : undefined}
                        className={cn(CHOICE, on ? CHOICE_ON : CHOICE_OFF)}
                      >
                        {d.label}
                      </SiteLink>
                    ) : (
                      <span className={cn(CHOICE, CHOICE_OFF)}>{d.label}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>
          {current ? (
            <div className="flex flex-col gap-2">
              <SiteHeading as={subHeading} size="sm">
                {fill(words.times, { day: current.label })}
              </SiteHeading>
              <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                {current.times.map((t) => {
                  const href = sameSitePath(slotHref(t.start));
                  const on = Date.parse(t.start) === chosenAt;
                  const inner = (
                    <span className="flex flex-col items-center leading-tight">
                      <span>{t.label}</span>
                      {t.creatorLabel ? (
                        <span className="text-xs font-normal opacity-80">
                          {fill(words.creatorTime, {
                            time: t.creatorLabel,
                            zone: zoneCity(creator!),
                          })}
                        </span>
                      ) : null}
                    </span>
                  );
                  return (
                    <li key={t.start}>
                      {href ? (
                        <SiteLink
                          href={href}
                          newTab={false}
                          aria-current={on ? 'true' : undefined}
                          data-slot={t.start}
                          className={cn(
                            CHOICE,
                            'py-1.5',
                            on ? CHOICE_ON : CHOICE_OFF
                          )}
                        >
                          {inner}
                        </SiteLink>
                      ) : (
                        <span className={cn(CHOICE, 'py-1.5', CHOICE_OFF)}>
                          {inner}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
        </>
      )}
      {earlier || later ? (
        <div className="flex flex-wrap justify-between gap-x-4 gap-y-2 text-sm font-semibold">
          {earlier ? (
            <SiteLink
              href={earlier}
              newTab={false}
              className="text-site-link inline-flex min-h-11 items-center"
            >
              <span aria-hidden="true">← </span>
              {words.earlier}
            </SiteLink>
          ) : (
            <span />
          )}
          {later ? (
            <SiteLink
              href={later}
              newTab={false}
              className="text-site-link inline-flex min-h-11 items-center"
            >
              {words.later}
              <span aria-hidden="true"> →</span>
            </SiteLink>
          ) : null}
        </div>
      ) : null}
      <form
        method="get"
        action={sameSitePath(zoneAction) ?? '?'}
        className="flex flex-col gap-2"
        data-buy-zone=""
      >
        <SiteText muted className="m-0 text-sm" data-zone-line="">
          {fill(words.zone, { zone: zoneName })}
        </SiteText>
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm font-semibold">
            {words.changeZone}
            <select
              name="tz"
              defaultValue={shown}
              className="bg-site-surface-2 text-site-text rounded-block-inner min-h-control w-full min-w-0 px-3 font-normal"
            >
              {offered.map((o) => (
                <option key={o.zone} value={o.zone}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          {fields.map(([name, value]) => (
            <input key={name} type="hidden" name={name} value={value} />
          ))}
          <SiteButton type="submit" variant="outline">
            {words.go}
          </SiteButton>
        </div>
      </form>
    </section>
  );
}
