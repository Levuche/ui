import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import {
  Block,
  BookingCard,
  CreatorHeader,
  CreatorTheme,
  LinkCard,
  ActionCard,
  SectionStatus,
  cleanStatus,
  nextStatusChange,
  settingsToJsonSchema,
  statusAt,
  statusIsOn,
  zoneMoment,
  type BlockStatus,
  type CleanStatus,
} from '../src';
import { LOOK_SETTINGS } from '../src/system/settings';
import { WORDS_DE } from '../src/system/words/de';
import {
  BLOCKS,
  BLOCK_COMPONENT,
  appProps,
  sampleProps,
  withBuyLinks,
} from './setting-samples';

/* A live status on a picture or card (C9): by hand or by opening hours. No browser. */

/** Anything a saved page could hold, typed or not. */
const loose = (value: unknown) => value as BlockStatus;

const blockHtml = (
  block: (typeof BLOCKS)[number],
  extra: Record<string, unknown> = {}
) =>
  renderToString(
    createElement(BLOCK_COMPONENT(block), {
      ...appProps(block),
      ...withBuyLinks(block, sampleProps(block.settings, block.id)),
      ...extra,
    })
  );

const html = (element: Parameters<typeof renderToString>[0]) =>
  renderToString(element);

/** A status that's sure to be cleaned, for the schedule tests. */
const clean = (status: BlockStatus): CleanStatus => {
  const out = cleanStatus(status);
  if (!out) throw new Error('not a status');
  return out;
};

/** Ms for a moment in UTC: month is 1 to 12. */
const utc = (y: number, m: number, d: number, h = 0, min = 0) =>
  Date.UTC(y, m - 1, d, h, min);

/* ---------- Existing pages ---------- */

test('a page that sets no status draws exactly as before', () => {
  for (const block of BLOCKS) {
    const before = blockHtml(block);
    expect(before, block.id).not.toContain('data-status');
    // Unset, empty or not a status at all: the same HTML, byte for byte.
    for (const unknown of [
      undefined,
      null,
      'online',
      {},
      { state: 'sleepy' },
      { state: '' },
      { source: 'hours', state: 'open' },
      { source: 'hours', state: 'open', hours: [{ from: 'nine', to: '5' }] },
      [],
      42,
    ]) {
      expect(
        blockHtml(block, { presence: loose(unknown) }),
        `${block.id} ${JSON.stringify(unknown)}`
      ).toBe(before);
    }
  }
});

test('a badge with no status draws as it did before statuses', () => {
  const card = createElement(
    Block,
    { name: 'link-card', tag: { text: 'New', place: 'inside' } },
    createElement('p', null, 'The card')
  );
  const out = html(card);
  expect(out).not.toContain('data-status');
  expect(out).toMatch(
    /^<div[^>]*data-badge-place="inside"[^>]*><span[^>]*data-badge="solid"[^>]*>.*<\/span><p>The card<\/p><\/div>$/
  );
});

/* ---------- On a card ---------- */

test('every section takes a status in a corner of its card', () => {
  expect(LOOK_SETTINGS.map((field) => field.name)).toContain('presence');
  for (const block of BLOCKS) {
    const out = blockHtml(block, {
      presence: { state: 'busy', on: 'card', corner: 'top-start' },
    });
    if (out === '') continue; // a block with nothing to show
    expect(out, block.id).toContain('data-status="busy"');
    expect(out, block.id).toContain('data-place="top-start"');
    expect(out, block.id).toContain('data-status-place="inside"');
    expect(out, block.id).toContain('Busy');
  }
});

test('a dot keeps its words for screen readers; a pill shows them', () => {
  const dot = html(
    createElement(Block, { name: 'link-card', presence: { state: 'online' } })
  );
  expect(dot).toContain('data-status="online"');
  expect(dot).toContain('data-status-style="dot"');
  expect(dot).toContain('title="Online"');
  expect(dot).toContain('<span class="sr-only">Online</span>');
  expect(dot).toContain('<span data-status-dot="" aria-hidden="true">');
  // Placed on the card, which becomes its frame, top end by default.
  expect(dot).toContain('data-place="top-end"');
  expect(dot).toMatch(/class="[^"]*\brelative\b/);

  const pill = html(
    createElement(Block, {
      name: 'link-card',
      presence: {
        state: 'online',
        label: 'Available for calls',
        style: 'pill',
        overlap: 'edge',
      },
    })
  );
  expect(pill).toContain('data-status-style="pill"');
  expect(pill).not.toContain('sr-only');
  expect(pill).toContain(
    '<span data-edit="presence.label" data-edit-kind="text">Available for calls</span>'
  );
  expect(pill).toContain('data-status-place="edge"');
});

test('the badge comes first, then the status, then the content', () => {
  const out = html(
    createElement(
      Block,
      {
        name: 'link-card',
        tag: { text: 'New' },
        presence: { state: 'live', on: 'card' },
      },
      createElement('p', null, 'The card')
    )
  );
  expect(out.indexOf('data-badge=')).toBeLessThan(out.indexOf('data-status='));
  expect(out.indexOf('data-status=')).toBeLessThan(out.indexOf('The card'));
});

test('its words follow the page’s language unless the creator wrote some', () => {
  const out = html(
    createElement(
      CreatorTheme,
      { words: WORDS_DE },
      createElement(Block, {
        name: 'link-card',
        presence: { state: 'closed', style: 'pill' },
      })
    )
  );
  expect(out).toContain('Geschlossen');
});

test('a colour that isn’t a plain colour is left out', () => {
  expect(cleanStatus({ state: 'online', color: '#7c3aed' })?.on.color).toBe(
    '#7c3aed'
  );
  expect(
    cleanStatus({ state: 'online', color: 'red; background:url(x)' })?.on
  ).toEqual({ state: 'online', edit: 'label' });
  const out = html(
    createElement(Block, {
      name: 'link-card',
      presence: { state: 'online', color: 'url(javascript:alert(1))' },
    })
  );
  expect(out).not.toContain('--status-color');
  expect(out).not.toContain('javascript');
});

/* ---------- A dot's ring (ui#312) ---------- */

const dotHtml = (presence: Record<string, unknown>) =>
  html(createElement(Block, { name: 'link-card', presence: loose(presence) }));

test('a dot keeps the card-coloured 2px ring until a creator changes it', () => {
  const before = dotHtml({ state: 'online' });
  expect(before).not.toContain('--status-ring');
  expect(before).not.toContain('data-status-ring');
  // The default, or anything that isn't a ring setting: the same HTML.
  for (const same of [
    { ring: 'card' },
    { ring: 'gold' },
    { ring: 'color' },
    { ring: 'color', ringColor: 'red; background:url(x)' },
    { ringWidth: 'thick' },
    { ringWidth: Number.NaN },
  ])
    expect(dotHtml({ state: 'online', ...same }), JSON.stringify(same)).toBe(
      before
    );
  expect(cleanStatus({ state: 'online' })).not.toHaveProperty('ringWidth');
});

test('a ring in its own colour, a width from 0 to 4, or none', () => {
  const own = dotHtml({ state: 'live', ring: 'color', ringColor: '#EA580C' });
  expect(own).toContain('--status-ring-color:#ea580c');
  expect(own).not.toContain('--status-ring-width');

  const none = dotHtml({ state: 'online', ring: 'none', ringWidth: 3 });
  expect(none).toContain('data-status-ring="none"');
  expect(none).toContain('--status-ring-width:0px');
  expect(none).not.toContain('--status-ring-color');

  for (const [set, width] of [
    [3, 3],
    [9, 4],
    [-1, 0],
    [2.6, 3],
  ] as const)
    expect(cleanStatus({ state: 'online', ringWidth: set })?.ringWidth).toBe(
      width
    );
  // An own colour left empty keeps the card's colour, at its own width.
  expect(
    cleanStatus({ state: 'online', ring: 'color', ringWidth: 1 })
  ).toMatchObject({ ringWidth: 1 });
  expect(
    cleanStatus({ state: 'online', ring: 'color', ringWidth: 1 })
  ).not.toHaveProperty('ringColor');
});

test('without a ring, each state still has its own shape', () => {
  // The shapes are drawn inside the dot, not by its ring.
  const css = readFileSync(
    new URL('../src/tokens.css', import.meta.url),
    'utf8'
  );
  expect(css).toContain(
    'box-shadow: 0 0 0 var(--status-ring-width, 2px)\n    var(--status-ring-color, var(--site-surface));'
  );
  expect(css).toContain(
    'inset 0 0 0 2px var(--status-color, var(--status-default))'
  );
  expect(css).toMatch(/\[data-status='busy'\] \[data-status-dot\]::after/);
  for (const state of ['online', 'busy', 'live', 'away'])
    expect(dotHtml({ state, ring: 'none' })).toContain(
      `data-status="${state}"`
    );
});

test('a pill has its own edge, so it takes no ring', () => {
  const pill = dotHtml({
    state: 'online',
    style: 'pill',
    ring: 'color',
    ringColor: '#ea580c',
    ringWidth: 4,
  });
  expect(pill).not.toContain('--status-ring');
  expect(
    dotHtml({ state: 'online', style: 'pill', ring: 'none' })
  ).not.toContain('data-status-ring');
});

/* ---------- A dot's pulse (ui#322) ---------- */

const tokens = readFileSync(
  new URL('../src/tokens.css', import.meta.url),
  'utf8'
);

test('a dot pulses as its state did until a creator picks a pulse', () => {
  for (const state of ['online', 'live', 'away']) {
    const before = dotHtml({ state });
    expect(before).not.toContain('data-status-pulse');
    for (const same of [{ pulse: 'auto' }, { pulse: 'always' }, { pulse: 3 }])
      expect(dotHtml({ state, ...same }), JSON.stringify(same)).toBe(before);
  }
  expect(cleanStatus({ state: 'live' })).not.toHaveProperty('pulse');
  // Live's own ping is still there, as before.
  expect(tokens).toContain(
    "[data-status='live'] [data-status-dot]::after {\n    animation: levuche-live-ping 1s cubic-bezier(0, 0, 0.2, 1) 4;"
  );
});

test('none or a few times, for any state', () => {
  expect(dotHtml({ state: 'online', pulse: 'few' })).toContain(
    'data-status-pulse="few"'
  );
  expect(dotHtml({ state: 'live', pulse: 'none' })).toContain(
    'data-status-pulse="none"'
  );
  expect(dotHtml({ state: 'open', style: 'pill', pulse: 'few' })).toContain(
    'data-status-pulse="few"'
  );
  expect(cleanStatus({ state: 'busy', pulse: 'few' })?.pulse).toBe('few');
  // Four spreads of a second each: over within five seconds (WCAG 2.2.2).
  expect(tokens).toContain(
    'animation: levuche-status-ring 1s cubic-bezier(0, 0, 0.2, 1) 4;'
  );
});

test('a pulse is still for less motion and on a page with attention off', () => {
  const motion = tokens.indexOf(
    "@media (prefers-reduced-motion: no-preference) {\n  [data-status-pulse='few'] [data-status-dot]::before"
  );
  expect(motion).toBeGreaterThan(0);
  expect(tokens).toMatch(
    /\[data-attention-off\] \[data-status-pulse='few'\] \[data-status-dot\]::before \{\s*content: none;/
  );
  expect(tokens).toMatch(
    /\[data-attention-off\] \[data-status='live'\] \[data-status-dot\]::after \{\s*content: none;/
  );
  const frames = tokens.slice(tokens.indexOf('@keyframes levuche-status-ring'));
  const body = frames.slice(0, frames.indexOf('\n}\n'));
  for (const [, prop] of body.matchAll(/^\s+([a-z-]+):/gm))
    expect(['transform', 'opacity']).toContain(prop);
  const page = html(
    createElement(
      CreatorTheme,
      { theme: { attention: 'off' } } as never,
      createElement(Block, {
        name: 'link-card',
        presence: loose({ state: 'live' }),
      })
    )
  );
  expect(page).toContain('data-attention-off');
});

test('a live dot that stays still keeps a shape of its own', () => {
  // A hole in its middle, so still live isn't online's filled dot.
  const hole = /var\(--site-surface\) 0 22%,\s*transparent 26%/;
  for (const selector of [
    "[data-status='live'][data-status-pulse='none'] [data-status-dot]",
    "[data-attention-off] [data-status='live'] [data-status-dot]",
  ]) {
    const at = tokens.indexOf(selector);
    expect(at, selector).toBeGreaterThan(0);
    expect(tokens.slice(at, at + 400)).toMatch(hole);
  }
  const reduce = tokens.indexOf(
    "@media (prefers-reduced-motion: reduce) {\n  [data-status='live'][data-status-pulse] [data-status-dot]"
  );
  expect(reduce).toBeGreaterThan(0);
  expect(tokens.slice(reduce, reduce + 300)).toMatch(hole);
});

/* ---------- On a picture ---------- */

test('on the profile photo, round, at its bottom end', () => {
  const out = html(
    createElement(CreatorHeader, {
      name: 'Gui Paulino',
      presence: { state: 'online' },
    })
  );
  expect(out).toContain('data-status="online"');
  expect(out).toContain('data-place="bottom-end"');
  expect(out).toContain('data-place-round=""');
  // Drawn once, on the photo, not on the header too.
  expect(out.match(/data-status=/g)).toHaveLength(1);
  expect(out).not.toContain('data-status-place');
  // A square photo isn't round.
  const square = html(
    createElement(CreatorHeader, {
      name: 'Gui Paulino',
      avatarShape: 'square',
      presence: { state: 'online' },
    })
  );
  expect(square).not.toContain('data-place-round');
});

test('on a card’s photo, in place of its live dot', () => {
  const media = { type: 'photo', name: 'Gui Paulino', live: true } as const;
  const props = {
    title: 'Book a free call',
    buttonLabel: 'Pick a time',
    href: '/book',
    media,
  };
  const before = html(createElement(ActionCard, props));
  expect(before).toContain('levuche-live-ping');
  const out = html(
    createElement(ActionCard, { ...props, presence: { state: 'online' } })
  );
  expect(out).toContain('data-status="online"');
  expect(out).toContain('data-place-round=""');
  expect(out).not.toContain('levuche-live-ping');
  expect(out.match(/data-status=/g)).toHaveLength(1);
  expect(out).not.toContain('data-status-place');
});

test('on a booking card’s photo, as on the clone test’s page', () => {
  const out = html(
    createElement(BookingCard, {
      title: 'Book a free call',
      price: 'Free',
      duration: '15 min',
      href: 'https://cal.com/example',
      media: { type: 'photo', name: 'Gui Paulino' },
      presence: { state: 'online' },
    })
  );
  expect(out).toContain('data-status="online"');
  expect(out).toContain('data-place-round=""');
  expect(out).not.toContain('data-status-place');
});

test('a card with no picture, or one set to the card, shows it on the card', () => {
  const plain = html(
    createElement(LinkCard, {
      href: '/guides',
      title: 'Guides',
      presence: { state: 'online' },
    })
  );
  expect(plain).toContain('data-status-place="inside"');
  expect(plain).not.toContain('data-place-round');
  const onCard = html(
    createElement(LinkCard, {
      href: '/guides',
      title: 'Guides',
      media: { type: 'photo', name: 'Gui' },
      presence: { state: 'online', on: 'card' },
    })
  );
  expect(onCard).toContain('data-status-place="inside"');
  expect(onCard).toContain('data-place="top-end"');
  expect(onCard).not.toContain('data-place-round');
  expect(onCard.match(/data-status=/g)).toHaveLength(1);
});

/* ---------- Opening hours ---------- */

const weekdays: BlockStatus = {
  source: 'hours',
  state: 'open',
  zone: 'America/New_York',
  hours: [{ from: '09:00', to: '17:00' }],
};

test('hours are read in their own time zone', () => {
  const status = clean(weekdays);
  // Tue 1 Dec 2026: New York is UTC-5.
  expect(statusIsOn(status, utc(2026, 12, 1, 14, 30))).toBe(true); // 09:30
  expect(statusIsOn(status, utc(2026, 12, 1, 13, 59))).toBe(false); // 08:59
  expect(statusIsOn(status, utc(2026, 12, 1, 21, 59))).toBe(true); // 16:59
  expect(statusIsOn(status, utc(2026, 12, 1, 22, 0))).toBe(false); // 17:00
  // Saturday: days left out are Monday to Friday.
  expect(statusIsOn(status, utc(2026, 12, 5, 15, 0))).toBe(false);
  expect(statusAt(status, utc(2026, 12, 1, 15))?.state).toBe('open');
  expect(statusAt(status, utc(2026, 12, 5, 15))?.state).toBe('closed');
});

test('the same moment is open in one zone and closed in another', () => {
  const at = utc(2026, 12, 1, 4, 0); // 09:30 in India, 23:00 in New York
  expect(statusIsOn(clean(weekdays), at)).toBe(false);
  expect(statusIsOn(clean({ ...weekdays, zone: 'Asia/Kolkata' }), at)).toBe(
    true
  );
  // An unknown zone is UTC, so the page never breaks.
  const mars = clean({ ...weekdays, zone: 'Mars/Olympus' });
  expect(mars.zone).toBe('UTC');
  expect(statusIsOn(mars, utc(2026, 12, 1, 9, 0))).toBe(true);
});

test('hours past midnight count for the day they start', () => {
  const late = clean({
    source: 'hours',
    state: 'live',
    offState: 'away',
    zone: 'Asia/Kolkata',
    hours: [{ from: '22:00', to: '02:00', days: ['fri'] }],
  });
  // India is UTC+5:30.
  expect(statusIsOn(late, utc(2026, 12, 4, 16, 29))).toBe(false); // Fri 21:59
  expect(statusIsOn(late, utc(2026, 12, 4, 16, 30))).toBe(true); // Fri 22:00
  expect(statusIsOn(late, utc(2026, 12, 4, 20, 0))).toBe(true); // Sat 01:30
  expect(statusIsOn(late, utc(2026, 12, 4, 20, 30))).toBe(false); // Sat 02:00
  expect(statusIsOn(late, utc(2026, 12, 5, 17, 0))).toBe(false); // Sat 22:30
  expect(nextStatusChange(late, utc(2026, 12, 4, 17, 0))).toBe(
    utc(2026, 12, 4, 20, 30)
  );
  // From Saturday night, next Friday at 22:00.
  expect(nextStatusChange(late, utc(2026, 12, 5, 17, 0))).toBe(
    utc(2026, 12, 11, 16, 30)
  );
});

test('hours until 24:00 close at midnight', () => {
  const evenings = clean({
    source: 'hours',
    state: 'open',
    zone: 'UTC',
    hours: [
      {
        from: '18:00',
        to: '24:00',
        days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
      },
    ],
  });
  expect(statusIsOn(evenings, utc(2026, 12, 1, 23, 59))).toBe(true);
  expect(statusIsOn(evenings, utc(2026, 12, 2, 0, 0))).toBe(false);
  expect(nextStatusChange(evenings, utc(2026, 12, 1, 23, 0))).toBe(
    utc(2026, 12, 2, 0, 0)
  );
});

test('the next change skips a weekend and joins hours that touch', () => {
  const status = clean(weekdays);
  // Friday 17:30 in New York: next open Monday 09:00.
  expect(nextStatusChange(status, utc(2026, 12, 4, 22, 30))).toBe(
    utc(2026, 12, 7, 14, 0)
  );
  expect(nextStatusChange(status, utc(2026, 12, 1, 14, 30))).toBe(
    utc(2026, 12, 1, 22, 0)
  );
  const split = clean({
    ...weekdays,
    zone: 'UTC',
    hours: [
      { from: '09:00', to: '12:00' },
      { from: '12:00', to: '17:00' },
    ],
  });
  expect(nextStatusChange(split, utc(2026, 12, 1, 11, 0))).toBe(
    utc(2026, 12, 1, 17, 0)
  );
  // Set by hand, or open all week: it never changes.
  expect(nextStatusChange(clean({ state: 'online' }), 0)).toBeNull();
  const always = clean({
    source: 'hours',
    state: 'open',
    hours: [
      {
        from: '00:00',
        to: '24:00',
        days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
      },
    ],
  });
  expect(nextStatusChange(always, utc(2026, 12, 1))).toBeNull();
});

test('hours follow the clocks when they change', () => {
  // London goes from GMT to BST at 01:00 UTC on Sun 29 Mar 2026.
  expect(zoneMoment(2026, 3, 29, 9 * 60, 'Europe/London')).toBe(
    utc(2026, 3, 29, 8, 0)
  );
  expect(zoneMoment(2026, 3, 28, 9 * 60, 'Europe/London')).toBe(
    utc(2026, 3, 28, 9, 0)
  );
  // 01:30 doesn't happen that morning: it's read as 02:30.
  expect(zoneMoment(2026, 3, 29, 90, 'Europe/London')).toBe(
    utc(2026, 3, 29, 1, 30)
  );
  const daily = clean({
    source: 'hours',
    state: 'open',
    zone: 'Europe/London',
    hours: [
      {
        from: '09:00',
        to: '17:00',
        days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
      },
    ],
  });
  expect(nextStatusChange(daily, utc(2026, 3, 28, 18, 0))).toBe(
    utc(2026, 3, 29, 8, 0)
  );
  // Hours from 01:30 open the moment the clocks jump to 02:00.
  const early = clean({
    source: 'hours',
    state: 'open',
    zone: 'Europe/London',
    hours: [{ from: '01:30', to: '05:00', days: ['sun'] }],
  });
  expect(nextStatusChange(early, utc(2026, 3, 28, 23, 0))).toBe(
    utc(2026, 3, 29, 1, 0)
  );
  // New York goes back an hour at 06:00 UTC on Sun 1 Nov 2026.
  const ny = clean({ ...weekdays, hours: [{ from: '09:00', to: '17:00' }] });
  expect(nextStatusChange(ny, utc(2026, 10, 30, 22, 0))).toBe(
    utc(2026, 11, 2, 14, 0)
  );
});

test('outside the hours it shows its own words, or nothing', () => {
  const away = clean({
    ...weekdays,
    offState: 'away',
    offLabel: 'Back Monday',
  });
  expect(statusAt(away, utc(2026, 12, 5, 15))).toEqual({
    state: 'away',
    label: 'Back Monday',
    edit: 'offLabel',
  });
  const hidden = clean({ ...weekdays, offState: 'none' });
  expect(statusAt(hidden, utc(2026, 12, 5, 15))).toBeNull();
  // Frozen at a closed time, nothing is drawn.
  expect(
    html(
      createElement(SectionStatus, {
        status: { ...weekdays, offState: 'none' },
        now: utc(2026, 12, 5, 15),
      })
    )
  ).toBe('');
  expect(
    html(
      createElement(SectionStatus, {
        status: weekdays,
        now: utc(2026, 12, 1, 15),
        onPicture: true,
      })
    )
  ).toContain('data-status="open"');
});

test('hours that can’t be read are dropped, and days default to weekdays', () => {
  const status = cleanStatus({
    source: 'hours',
    state: 'open',
    hours: [
      { from: '9am', to: '5pm' },
      { from: '10:00', to: '10:00' },
      { from: '10:00', to: '16:00', days: ['sat', 'someday'] },
      { from: '08:00', to: '12:00', days: [] },
      'not hours',
    ],
  });
  expect(status?.hours).toEqual([
    { from: '10:00', to: '16:00', days: ['sat'] },
    {
      from: '08:00',
      to: '12:00',
      days: ['mon', 'tue', 'wed', 'thu', 'fri'],
    },
  ]);
  const many = cleanStatus({
    source: 'hours',
    state: 'open',
    hours: Array.from({ length: 20 }, () => ({ from: '09:00', to: '10:00' })),
  });
  expect(many?.hours).toHaveLength(14);
});

/* ---------- For agents ---------- */

test('agents are told the status settings, the same as the editor', () => {
  const schema = settingsToJsonSchema(LOOK_SETTINGS) as {
    properties: Record<
      string,
      {
        title?: string;
        description?: string;
        properties: Record<
          string,
          {
            title?: string;
            enum?: unknown[];
            items?: { properties?: Record<string, unknown> };
          }
        >;
        required?: string[];
      }
    >;
  };
  const presence = schema.properties.presence!;
  expect(presence.title).toBe('Live status');
  expect(presence.required).toEqual(['state']);
  expect(Object.keys(presence.properties)).toEqual([
    'source',
    'state',
    'label',
    'color',
    'hours',
    'zone',
    'offState',
    'offLabel',
    'offColor',
    'style',
    'ring',
    'ringColor',
    'ringWidth',
    'pulse',
    'on',
    'corner',
    'overlap',
  ]);
  expect(presence.properties.ring!.enum).toEqual(['card', 'color', 'none']);
  expect(presence.properties.pulse!.enum).toEqual(['auto', 'none', 'few']);
  expect(presence.properties.state!.enum).toEqual([
    'online',
    'open',
    'busy',
    'live',
    'away',
    'closed',
  ]);
  expect(presence.properties.offState!.enum).toContain('none');
  expect(
    Object.keys(presence.properties.hours!.items?.properties ?? {})
  ).toEqual(['from', 'to', 'days']);
});
