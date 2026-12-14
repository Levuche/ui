import { expect, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  BUY_SUMMARY_STATES,
  BuySummary,
  BuyTimes,
  CreatorTheme,
  buyDays,
  chosenDay,
  noScriptProblems,
  zoneCity,
  zoneLabel,
  type BuySlot,
} from '../src';
import { WORDS_DE } from '../src/system/words/de';
import { WORDS_EN } from '../src/system/words/en';
import { WORDS_ES } from '../src/system/words/es';
import { WORDS_FR } from '../src/system/words/fr';
import { WORDS_HI } from '../src/system/words/hi';
import { WORDS_PT } from '../src/system/words/pt';

/*
 * Picking a time on the buy page (ui#194): days and times are links in the
 * buyer's zone, the zone is a plain GET form, and the buy page shows the
 * picked time in both zones. No browser.
 */

type TimesProps = Parameters<typeof BuyTimes>[0];
type BuyProps = Parameters<typeof BuySummary>[0];

const MIN = 60_000;

/** The UTC moment a zone's wall clock reads y-m-d h:mi. */
function wall(
  zone: string,
  y: number,
  m: number,
  d: number,
  h: number,
  mi = 0
) {
  const guess = Date.UTC(y, m - 1, d, h, mi);
  let at = guess;
  for (let i = 0; i < 3; i++) {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat('en-US', {
        timeZone: zone,
        hourCycle: 'h23',
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
      })
        .formatToParts(at)
        .map((p) => [p.type, p.value])
    );
    const seen = Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      Number(parts.hour) % 24,
      Number(parts.minute)
    );
    at += guess - seen;
  }
  return at;
}

const slotAt = (at: number, minutes = 30, remaining = 1): BuySlot => ({
  start: new Date(at).toISOString(),
  end: new Date(at + minutes * MIN).toISOString(),
  remaining,
});

const EARLY = slotAt(Date.UTC(2026, 2, 10, 4, 30));

const times = (extra: Partial<TimesProps> = {}) =>
  renderToStaticMarkup(
    createElement(BuyTimes, {
      slots: [
        EARLY,
        slotAt(Date.UTC(2026, 2, 10, 15, 0)),
        slotAt(Date.UTC(2026, 2, 11, 15, 0), 30, 3),
      ],
      zone: 'Asia/Kolkata',
      creatorZone: 'Europe/London',
      dayHref: (day) => `/buy/b1?day=${day}`,
      slotHref: (start) => `/buy/b1?slot=${encodeURIComponent(start)}`,
      zoneAction: '/buy/b1',
      zones: ['Asia/Kolkata', 'Europe/London', 'America/Los_Angeles'],
      earlierHref: '/buy/b1?from=2026-03-03',
      laterHref: '/buy/b1?from=2026-03-17',
      locale: 'en-US',
      ...extra,
    })
  );

test('a slot at 04:30 UTC falls on the right day in each zone', () => {
  const day = (zone: string) => {
    const [d] = buyDays([EARLY], zone, undefined, 'en-US');
    return { key: d!.key, time: d!.times[0]!.label };
  };
  expect(day('Asia/Kolkata')).toEqual({ key: '2026-03-10', time: '10:00 AM' });
  expect(day('Europe/London')).toEqual({ key: '2026-03-10', time: '4:30 AM' });
  // Daylight time in Los Angeles began on Mar 8: the evening before.
  expect(day('America/Los_Angeles')).toEqual({
    key: '2026-03-09',
    time: '9:30 PM',
  });
  expect(day('UTC')).toEqual({ key: '2026-03-10', time: '4:30 AM' });
});

for (const [zone, y, m, d] of [
  ['America/Los_Angeles', 2026, 3, 5],
  ['Europe/London', 2026, 3, 26],
  ['Europe/London', 2026, 10, 22],
  ['America/Los_Angeles', 2026, 10, 29],
] as const) {
  test(`a week across the clock change in ${zone} from ${m}/${d} keeps 9:00 each day`, () => {
    const slots = Array.from({ length: 7 }, (_, i) =>
      slotAt(wall(zone, y, m, d + i, 9))
    );
    const days = buyDays(slots, zone, zone, 'en-US');
    expect(days).toHaveLength(7);
    for (const day of days) {
      expect(day.times.map((t) => t.label)).toEqual(['9:00 AM']);
      // The creator's own zone: no second time.
      expect(day.times[0]!.creatorLabel).toBeUndefined();
    }
    const keys = days.map((day) => day.key);
    expect(new Set(keys).size).toBe(7);
    // Seen from the other side of the world the hour moves with the
    // change, but every slot still lands on one day each.
    const other =
      zone === 'Europe/London' ? 'America/Los_Angeles' : 'Europe/London';
    const across = buyDays(slots, other, zone, 'en-US');
    expect(across.flatMap((day) => day.times)).toHaveLength(7);
    for (const t of across.flatMap((day) => day.times))
      expect(t.creatorLabel).toMatch(/9:00 AM$/);
  });
}

test('bad, full and repeated slots are left out, and times come in order', () => {
  const at = Date.UTC(2026, 2, 10, 9);
  const days = buyDays(
    [
      slotAt(at + 60 * MIN),
      slotAt(at),
      slotAt(at),
      slotAt(at + 120 * MIN, 30, 0),
      { start: 'soon', end: 'later' },
      { start: new Date(at).toISOString(), end: new Date(at).toISOString() },
      null as unknown as BuySlot,
    ],
    'UTC',
    undefined,
    'en-US'
  );
  expect(days).toHaveLength(1);
  expect(days[0]!.times.map((t) => t.label)).toEqual(['9:00 AM', '10:00 AM']);
  expect(buyDays(undefined, 'UTC')).toEqual([]);
  expect(buyDays([EARLY], 'Not/AZone', undefined, 'en-US')[0]!.key).toBe(
    '2026-03-10'
  );
});

test('the day shown is the one asked for, else the chosen time’s, else the first', () => {
  const days = buyDays(
    [EARLY, slotAt(Date.UTC(2026, 2, 11, 15))],
    'UTC',
    undefined,
    'en-US'
  );
  expect(chosenDay(days, '2026-03-11')?.key).toBe('2026-03-11');
  expect(
    chosenDay(
      days,
      undefined,
      new Date(Date.UTC(2026, 2, 11, 15)).toISOString()
    )?.key
  ).toBe('2026-03-11');
  expect(chosenDay(days, '2030-01-01')?.key).toBe('2026-03-10');
  expect(chosenDay([], '2026-03-11')).toBeUndefined();
});

test('every choice is a link or a control in a form that sends itself', () => {
  const html = times();
  expect(noScriptProblems(html)).toEqual([]);
  expect(html).not.toContain('<button type="button"');
  expect(html).not.toMatch(/ on[a-z]+=/i);
  expect(html).toContain('href="/buy/b1?day=2026-03-10"');
  expect(html).toContain('href="/buy/b1?day=2026-03-11"');
  expect(html).toContain(
    `href="/buy/b1?slot=${encodeURIComponent(EARLY.start)}"`
  );
  expect(html).toMatch(/<form [^>]*action="\/buy\/b1" method="get"/);
  expect(html).toContain('name="tz"');
  expect(html).toContain('<button type="submit"');
  expect(html).toContain('href="/buy/b1?from=2026-03-03"');
  expect(html).toContain('href="/buy/b1?from=2026-03-17"');
  expect(html).not.toContain('target=');
});

test('times show in the buyer’s zone with the creator’s time beside them', () => {
  const html = times();
  expect(html).toContain('10:00 AM');
  expect(html).toContain('4:30 AM in London');
  expect(html).toContain('Times are in Kolkata time.');
  // The same zone: one time only.
  const same = times({ creatorZone: 'Asia/Kolkata' });
  expect(same).not.toContain(' in Kolkata<');
  expect(same).not.toMatch(/AM in /);
});

test('the chosen day and time are marked for a screen reader', () => {
  const html = times({ day: '2026-03-10', slot: EARLY.start });
  expect(html).toMatch(/aria-current="date"[^>]*>Tue, Mar 10</);
  expect(html.match(/aria-current="true"/g)).toHaveLength(1);
  expect(html).toMatch(
    new RegExp(`aria-current="true"[^>]*data-slot="${EARLY.start}"`)
  );
});

test('the zone list keeps the shown zone picked, and the fields asked for', () => {
  const html = times({
    zoneFields: { from: '2026-03-10', 'bad name': 'x', tz: 'UTC' },
  });
  expect(html).toMatch(
    /<option value="Asia\/Kolkata" selected="">Kolkata \(GMT\+5:30\)</
  );
  expect(html).toContain('<option value="UTC">UTC</option>');
  expect(html).toContain(
    '<input type="hidden" name="from" value="2026-03-10"/>'
  );
  expect(html).not.toContain('bad name');
  expect(html.match(/name="tz"/g)).toHaveLength(1);
  // Every zone the server knows, when the app names none.
  const all = times({ zones: undefined });
  expect((all.match(/<option /g) ?? []).length).toBeGreaterThan(100);
  expect(zoneCity('America/Argentina/Buenos_Aires')).toBe('Buenos Aires');
  expect(zoneLabel('UTC', Date.now())).toBe('UTC');
});

test('an address that isn’t on this site isn’t drawn as a link', () => {
  const html = times({
    dayHref: () => 'https://example.com/day',
    slotHref: () => 'javascript:alert(1)',
    zoneAction: 'https://example.com/zone',
    earlierHref: '//example.com/earlier',
    laterHref: undefined,
  });
  expect(html).not.toContain('example.com');
  expect(html).not.toContain('javascript:');
  expect(html).not.toContain('<a ');
  expect(html).toMatch(/<form [^>]*action="\?" method="get"/);
  expect(noScriptProblems(html)).toEqual([]);
});

test('no times on these dates says so, and keeps Later dates', () => {
  const html = times({ slots: [] });
  expect(html).toContain('No free times on these dates.');
  expect(html).toContain('href="/buy/b1?from=2026-03-17"');
  expect(noScriptProblems(html)).toEqual([]);
});

const BUY: BuyProps = {
  title: 'Strategy call',
  price: '$[PRICE]',
  seller: 'Mia',
  action: '/buy/b1?slot=x',
  booking: {
    start: EARLY.start,
    end: EARLY.end,
    zone: 'Asia/Kolkata',
    creatorZone: 'Europe/London',
    changeHref: '/buy/b1',
  },
  locale: 'en-US',
};
const buy = (extra: Partial<BuyProps> = {}) =>
  renderToStaticMarkup(createElement(BuySummary, { ...BUY, ...extra }));

test('the buy page shows the picked time in both zones, its length and Change time', () => {
  const html = buy();
  expect(html).toContain('Your time');
  expect(html).toMatch(/Tuesday, March 10, 10:00\s–\s10:30\sAM/);
  expect(html).toMatch(
    /data-creator-time="">Tue, Mar 10, 4:30\s–\s5:00\sAM in London/
  );
  expect(html).toContain('30 min');
  expect(html).toMatch(/href="\/buy\/b1"[^>]*>Change time</);
  expect(html).toContain(
    `<input type="hidden" name="slot" value="${EARLY.start}"/>`
  );
  expect(html).toContain(`dateTime="${EARLY.start}"`);
  expect(noScriptProblems(html)).toEqual([]);
  // The creator's own zone: one time.
  const same = buy({ booking: { ...BUY.booking!, zone: 'Europe/London' } });
  expect(same).not.toContain('data-creator-time');
});

test('a time that isn’t one draws no booking, and no booking draws as before', () => {
  const bad = buy({ booking: { ...BUY.booking!, start: 'soon' } });
  expect(bad).not.toContain('data-booking');
  expect(bad).not.toContain('name="slot"');
  const before = buy({ booking: undefined });
  expect(before).not.toContain('data-booking');
  expect(before).not.toContain('Your time');
});

test('no times and ended are states, with words and no form', () => {
  expect(BUY_SUMMARY_STATES).toContain('no-times');
  expect(BUY_SUMMARY_STATES).toContain('ended');
  for (const [state, words] of [
    ['no-times', WORDS_EN.buySummary.noTimes],
    ['ended', WORDS_EN.buySummary.ended],
  ] as const) {
    const html = buy({ state, backHref: '/' });
    expect(html).toContain(`data-buy-state="${state}"`);
    expect(html).toContain(words.replace('’', '’'));
    expect(html).not.toContain('<form');
    expect(html).toContain('Back to the page');
  }
});

for (const [language, words] of [
  ['de', WORDS_DE],
  ['es', WORDS_ES],
  ['fr', WORDS_FR],
  ['hi', WORDS_HI],
  ['pt', WORDS_PT],
] as const) {
  test(`the time picker and booked time speak ${language}`, () => {
    const html = renderToStaticMarkup(
      createElement(
        CreatorTheme,
        { theme: { language }, words } as Parameters<typeof CreatorTheme>[0],
        createElement(BuyTimes, {
          slots: [EARLY],
          zone: 'Asia/Kolkata',
          dayHref: (day: string) => `/buy/b1?day=${day}`,
          slotHref: () => '/buy/b1',
          zones: ['Asia/Kolkata'],
        }),
        createElement(BuySummary, { ...BUY, locale: undefined })
      )
    );
    expect(html).toContain(words.buyTimes.title);
    expect(html).toContain(words.buyTimes.go);
    expect(html).toContain(words.buySummary.time);
    expect(html).toContain(words.buySummary.changeTime);
  });
}
