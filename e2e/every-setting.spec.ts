import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { expect, test } from '@playwright/test';
import { LOOK_SETTINGS, type SettingField } from '../src/system/settings';
import {
  APP_DATA,
  BLOCKS,
  BLOCK_COMPONENT,
  PRODUCT_APP_DATA,
  SAMPLE_NOW,
  appProps,
  leastProps,
  sampleProps,
  sampleValue,
  variants,
  withBuyLinks,
} from './setting-samples';

/*
 * Every setting of every block, rendered on the server as a page would be:
 * with only what's required, with everything set, and with each choice,
 * toggle, number, empty list and long line in turn. Each one renders, writes
 * its block's name, and makes React warn about nothing. Then each setting
 * has to change the page, in the sample or in a state where it shows (sold
 * out, waiting for consent, without a picture...). The few that act only
 * in the browser are listed in BROWSER_ONLY, with the story that tests them.
 */

type Props = Record<string, unknown>;

/** Settings that change nothing until the page runs, and where they're tested. */
const BROWSER_ONLY: Record<string, string> = {
  // With no script a carousel is a row to scroll by hand (ui#149).
  'image-carousel.defaultIndex':
    'Scrolled to once the page runs: CarouselIndexPastEnd in Pictures.stories.tsx',
  'image-carousel.autoplay':
    'Moves once the page runs: CarouselAutoplay in Pictures.stories.tsx',
  'image-carousel.loop':
    'The arrows show once the page runs: Carousel in Pictures.stories.tsx',
  'image-carousel.showDots':
    'The dots show once the page runs: Carousel in Pictures.stories.tsx',
  'image-carousel.counter':
    'The counter shows once the page runs: CarouselCounter in Gallery.stories.tsx',
  'before-after.defaultPosition':
    'Side by side until the page runs, then the slider: Compare in Pictures.stories.tsx',
  'ticket-embed.consentLabels':
    'The Load notice waits for the page to run: Privacy.stories.tsx',
  'booking-embed.consentLabels':
    'The Load notice waits for the page to run: Privacy.stories.tsx',
  'ticket-embed.display':
    'Without script it is a plain link either way: LumaTickets and LumaTicketsInThePage in EventEmbeds.stories.tsx',
  'ticket-embed.height':
    'The checkout shows once the page runs: LumaTicketsInThePage in EventEmbeds.stories.tsx',
  'booking-embed.display':
    'Without script it is a plain link either way: Booking and BookingInline in Store.stories.tsx',
  'booking-embed.height':
    'The booking page shows once the page runs: BookingInline in Store.stories.tsx',
  'stats-row.animate':
    'Counts up on screen in the browser: EverySetting.stories.tsx',
  'message-card.editable':
    'The message box waits for the page to run: MessageCard.stories.tsx',
};

/**
 * Settings the app's server reads and the page never draws, and where
 * they're tested: where a form's answers go, and what opens once it's sent.
 * They must change nothing on the page (a webhook address in the HTML
 * would show it to every visitor).
 */
const SERVER_ONLY: Record<string, string> = {
  'form-section.sendTo': 'Read by the app when answers come in: form.spec.ts',
  'form-section.next':
    'Where the app sends the visitor once sent: form.spec.ts',
  'form-section.passAnswers':
    'Whether the app adds answers to the next link: form.spec.ts',
  'form-section.setsState':
    'The page state the app turns on once sent: page-state.spec.ts',
};

/**
 * Settings kept only so saved pages still load: the pause buttons they
 * named are gone (ui#482). They must change nothing on the page.
 */
const RETIRED: Record<string, string> = {
  'creator-header.wordRingLabels': 'The ring has no pause button (ui#482)',
  'logo-strip.labels': 'The strip has no pause button (ui#482)',
  'text-strip.labels': 'The strip has no pause button (ui#482)',
};

/**
 * Blocks that draw nothing at all when they have nothing to show, so they
 * leave no empty strip or card on the page (empty-fields.spec.ts).
 */
const EMPTY_DRAWS_NOTHING = new Set([
  'social-icons',
  'event-list',
  'media-kit',
]);

/** States that show a setting: sold out, waiting for consent, time up... */
const STATES: Props[] = [
  { sell: undefined },
  { sellState: 'sold_out' },
  { sellState: 'unavailable' },
  { sellState: 'not_taking_orders' },
  { buyHref: undefined },
  { sell: undefined, was: '$20' },
  { consent: false },
  { to: new Date(SAMPLE_NOW - 1000).toISOString() },
  { status: 'sent' },
  { status: 'error' },
  { preview: true },
  // A card's media takes the place of a link card's preview picture.
  { media: undefined },
  // A link to a sheet or pop-up on the page, which `opens` opens over it.
  { href: '#more' },
  // A wide social card with no posts read from the platform, which shows
  // the creator's own pictures instead (ui#252).
  { posts: undefined, tile: '2x1' },
];

/** The states of a sale the app can give, beside idle. */
const SELL_STATES = ['sold_out', 'unavailable', 'not_taking_orders'];

/** What React says is wrong while rendering, as its console errors. */
function render(component: ReturnType<typeof BLOCK_COMPONENT>, props: Props) {
  const errors: string[] = [];
  const original = console.error;
  console.error = (...args: unknown[]) => {
    errors.push(args.map(String).join(' ').slice(0, 300));
  };
  try {
    return { html: renderToString(createElement(component, props)), errors };
  } finally {
    console.error = original;
  }
}

for (const block of BLOCKS) {
  const Component = BLOCK_COMPONENT(block);
  const takes = new Set([
    ...block.settings.map((field) => field.name),
    ...block.appOnly,
    ...LOOK_SETTINGS.map((field) => field.name as string),
  ]);
  /** Only the props this block takes, so a test can't pass by luck. */
  const own = (props: Props) =>
    Object.fromEntries(Object.entries(props).filter(([key]) => takes.has(key)));
  const app = appProps(block);
  const html = (props: Props) => {
    try {
      return render(Component, { ...app, ...own(props) }).html;
    } catch (error) {
      return `threw ${(error as Error).message}`;
    }
  };
  const full = withBuyLinks(block, sampleProps(block.settings, block.id));
  const least = leastProps(block.settings, block.id);
  const fields = (block.settings as readonly SettingField[]).filter(
    (field) => !field.forApp
  );
  const ways: { label: string; props: Props }[] = [
    { label: 'only what’s required', props: least },
    { label: 'every setting set', props: full },
    ...fields.flatMap((field) =>
      variants(field).map((variant) => ({
        label: `${field.name} = ${variant.label}`,
        props: { ...full, [field.name]: variant.value },
      }))
    ),
    ...LOOK_SETTINGS.flatMap((field) =>
      variants(field as SettingField).map((variant) => ({
        label: `look ${field.name} = ${variant.label}`,
        props: { ...full, [field.name]: variant.value },
      }))
    ),
  ];

  test(`${block.id} renders with every setting, each way`, () => {
    for (const way of ways) {
      const { html: page, errors } = render(Component, {
        ...app,
        ...own(way.props),
      });
      expect(errors, `${block.id}: ${way.label}`).toEqual([]);
      if (page === '' && EMPTY_DRAWS_NOTHING.has(block.id)) continue;
      expect(page, `${block.id}: ${way.label}`).toContain(
        `data-block="${block.id}"`
      );
      expect(errors, `${block.id}: ${way.label}`).toEqual([]);
    }
  });

  test(`${block.id}: every setting changes the page`, () => {
    // Where a setting shows: the sample, a state, the block as first added,
    // without each other setting, each other choice, and list items
    // without each of their fields.
    // The sample with every toggle and choice back at its default.
    const usual = { ...full };
    for (const field of fields) {
      if (
        (field.type === 'toggle' || field.type === 'choice') &&
        field.default !== undefined
      ) {
        usual[field.name] = field.default;
      }
    }
    const contexts: Props[] = [
      full,
      least,
      usual,
      ...[full, least, usual].flatMap((base) =>
        STATES.map((state) => ({ ...base, ...state }))
      ),
      // A shipped product, with what the app gives it (ui#205).
      ...((block.appOnly as readonly string[]).includes('priceFrom')
        ? [{ ...full, ...PRODUCT_APP_DATA }]
        : []),
    ];
    for (const other of fields) {
      const without = { ...full };
      delete without[other.name];
      contexts.push(without);
      for (const variant of variants(other)) {
        if (other.type === 'choice' || other.type === 'toggle') {
          contexts.push({ ...full, [other.name]: variant.value });
        }
      }
      const items = full[other.name];
      if (other.type !== 'list' || !other.fields || !Array.isArray(items)) {
        continue;
      }
      for (const itemField of other.fields) {
        contexts.push({
          ...full,
          [other.name]: (items as Props[]).map((item) => {
            const copy = { ...item };
            delete copy[itemField.name];
            return copy;
          }),
        });
      }
      contexts.push({
        ...full,
        [other.name]: (items as Props[]).map((item) => ({
          ...item,
          sellState: 'sold_out',
        })),
      });
      if (((other.appOnly ?? []) as readonly string[]).includes('priceFrom')) {
        contexts.push({
          ...full,
          [other.name]: (items as Props[]).map((item) => ({
            ...item,
            ...PRODUCT_APP_DATA,
          })),
        });
      }
      // Each item a link to a sheet or pop-up, for a block-wide `opens`.
      contexts.push({
        ...full,
        [other.name]: (items as Props[]).map((item) => ({
          ...item,
          href: '#more',
          yearlyHref: '#more',
          sell: undefined,
          yearlySell: undefined,
        })),
      });
      contexts.push({
        ...full,
        [other.name]: (items as Props[]).map((item) => ({
          ...item,
          sell: undefined,
          yearlySell: undefined,
          was: '$99',
        })),
      });
    }

    const still: string[] = [];
    for (const field of fields) {
      const values = variants(field).map((variant) => variant.value);
      const pairs: [unknown, unknown][] = [
        [full[field.name], undefined],
        ...values
          .slice(1)
          .map((value) => [values[0], value] as [unknown, unknown]),
      ];
      const changes = contexts.some((context) =>
        pairs.some(
          ([a, b]) =>
            html({ ...context, [field.name]: a }) !==
            html({ ...context, [field.name]: b })
        )
      );
      const key = `${block.id}.${field.name}`;
      if (SERVER_ONLY[key]) {
        expect(changes, `${key} must not reach the page`).toBe(false);
        continue;
      }
      if (RETIRED[key]) {
        expect(changes, `${key} is retired, so it shows nowhere`).toBe(false);
        continue;
      }
      if (!changes && !BROWSER_ONLY[key]) still.push(key);
      // A setting listed as browser-only that shows on the server belongs
      // in this test instead.
      if (changes) expect(BROWSER_ONLY[key], key).toBeUndefined();
    }
    expect(still, 'settings that change nothing on the page').toEqual([]);
  });
  test(`${block.id}: every state shows and looks different`, () => {
    const states: [string, Props][] = [];
    // Fetching again keeps what's there on the page, and when it was fetched
    // stays off it (LiveProps), so these two look the same as idle.
    const unseen = new Set(['loading again', 'updated']);
    // With a product, an event card leaves sold out to the buy page, since a
    // cached page can't know (ui#196, app#345 E-S2): the link stays.
    if (block.id === 'event-card') unseen.add('sellState sold_out');
    if (takes.has('loading')) {
      states.push(
        ['loading', { data: undefined, loading: true }],
        ['loading again', { loading: true }],
        ['failed', { data: undefined, error: true }],
        [
          'failed, saying why',
          { data: undefined, error: 'The service is down' },
        ],
        ['failed with what it had', { error: true }],
        ['updated', { updatedAt: new Date(SAMPLE_NOW - 60_000).toISOString() }]
      );
    }
    // A block that is a link once it sells (a lead magnet with its free
    // product) is a form only without one: its form's states show there.
    const asForm: Props | undefined =
      takes.has('status') && takes.has('buyHref') && full.sell
        ? { sell: undefined }
        : undefined;
    if (takes.has('status')) {
      for (const status of ['sending', 'sent', 'error']) {
        states.push([`status ${status}`, { status, ...asForm }]);
      }
    }
    if (takes.has('sellState')) {
      for (const sellState of SELL_STATES) {
        states.push([`sellState ${sellState}`, { sellState }]);
      }
    }
    for (const field of fields) {
      const items = full[field.name];
      if (field.type !== 'list' || !field.fields || !Array.isArray(items)) {
        continue;
      }
      const sells = field.fields.some((item) => item.name === 'sell');
      if (!sells) continue;
      for (const sellState of SELL_STATES) {
        states.push([
          `${field.name} items ${sellState}`,
          {
            [field.name]: (items as Props[]).map((item) => ({
              ...item,
              sellState,
            })),
          },
        ]);
      }
    }
    const idle = render(Component, { ...app, ...own(full) }).html;
    const idleForm = asForm
      ? render(Component, { ...app, ...own({ ...full, ...asForm }) }).html
      : idle;
    const same: string[] = [];
    for (const [label, state] of states) {
      const { html: shown, errors } = render(Component, {
        ...app,
        ...own({ ...full, ...state }),
      });
      expect(shown, label).toContain(`data-block="${block.id}"`);
      expect(errors, label).toEqual([]);
      const base = label.startsWith('status ') ? idleForm : idle;
      if ((shown === base) !== unseen.has(label)) same.push(label);
    }
    expect(
      same,
      'states that look the same as when nothing is happening'
    ).toEqual([]);
  });
}

test('every look setting changes every block', () => {
  const still: string[] = [];
  for (const block of BLOCKS) {
    const Component = BLOCK_COMPONENT(block);
    const props = {
      ...appProps(block),
      ...withBuyLinks(block, sampleProps(block.settings, block.id)),
    };
    for (const field of LOOK_SETTINGS) {
      const values = [
        undefined,
        sampleValue(field as SettingField, block.id),
        ...variants(field as SettingField).map((v) => v.value),
      ];
      const pages = new Set(
        values.map(
          (value) => render(Component, { ...props, [field.name]: value }).html
        )
      );
      if (pages.size < 2) still.push(`${block.id}.${field.name}`);
    }
  }
  expect(still).toEqual([]);
});

test('the samples hold app data only for blocks that take it', () => {
  for (const [id, data] of Object.entries(APP_DATA)) {
    const block = BLOCKS.find((b) => b.id === id);
    expect(block, id).toBeDefined();
    for (const key of Object.keys(data)) {
      expect(block?.appOnly, `${id}.${key}`).toContain(key);
    }
  }
});
