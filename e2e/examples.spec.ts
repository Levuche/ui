import { readFileSync, readdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  CreatorTheme,
  FONT_CATALOGUE,
  LogoTile,
  socialCardNeedsLink,
} from '../src';
import { EXAMPLES } from '../src/system/examples/catalog';
import {
  EXAMPLE_PICTURE_ALTS,
  SAMPLE_SONG,
  SAMPLE_VIDEO,
  pictureAlt,
} from '../src/system/examples/pictures';
import { SEASONAL_EXAMPLES } from '../src/system/examples/seasonal';
import type { ExampleBlock } from '../src/system/examples/types';

/*
 * The example pages' own data reads true (app#1239, #1240, #1244): each
 * picture's description says what that picture shows, social cards link,
 * players play a file that's there, and a short caption over a picture
 * isn't cut on a phone. No browser, but for the last test.
 */

const ALL = [...EXAMPLES, ...Object.values(SEASONAL_EXAMPLES).flat()];
const blocks = (): [string, ExampleBlock][] =>
  ALL.flatMap((example) =>
    example.blocks.map((block): [string, ExampleBlock] => [
      `${example.slug} ${block.type}`,
      block,
    ])
  );

/** Every object in a block's props, the props themselves first. */
function objects(value: unknown): Record<string, unknown>[] {
  if (Array.isArray(value)) return value.flatMap(objects);
  if (typeof value !== 'object' || value === null) return [];
  const record = value as Record<string, unknown>;
  return [record, ...Object.values(record).flatMap(objects)];
}

const PICTURE = /^\/examples\/([a-z]+-\d)\.jpg$/;
/** The field that describes a picture field, as imageAlt for image. */
const altOf = (field: string) => (field === 'src' ? 'alt' : `${field}Alt`);

test('THIRD_PARTY_NOTICES says where every example picture and font came from', () => {
  const read = (file: string) =>
    readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
  const notices = read('THIRD_PARTY_NOTICES.md');
  // The list of categories the script draws, in the first section.
  const drawn = /for ([a-z,\s]+)\) are flat/.exec(notices)![1]!;
  const categories = drawn.split(/,\s*|\s+and\s+/).sort();
  const shown = Object.keys(EXAMPLE_PICTURE_ALTS).map((name) =>
    name.replace(/-\d$/, '')
  );
  expect([...new Set(shown)].sort()).toEqual(categories);
  for (const file of [SAMPLE_SONG, SAMPLE_VIDEO])
    expect(notices).toContain(file);
  // Each font has a licence, and one that isn't the usual is named.
  expect(notices).toContain(`lists ${FONT_CATALOGUE.length} font families`);
  for (const font of FONT_CATALOGUE) {
    expect(font.licenceFile, font.family).toBeTruthy();
    if (font.licence !== 'OFL-1.1') expect(notices).toContain(font.family);
  }
  // It travels with the package.
  expect(JSON.parse(read('package.json')).files).toContain(
    'THIRD_PARTY_NOTICES.md'
  );
});

test('every example picture has its description, and only it', () => {
  let checked = 0;
  for (const [at, block] of blocks()) {
    for (const props of objects(block.props)) {
      for (const [field, value] of Object.entries(props)) {
        const name = typeof value === 'string' && PICTURE.exec(value)?.[1];
        if (!name) continue;
        expect(EXAMPLE_PICTURE_ALTS[name], `${at}: ${name}`).toBeDefined();
        const alt = props[altOf(field)];
        if (alt === undefined) continue;
        expect(alt, `${at}: ${field} ${name}`).toBe(pictureAlt(name));
        checked += 1;
      }
    }
  }
  // Enough to know the walk found them, as it did when written (over 400).
  expect(checked).toBeGreaterThan(300);
});

test('every social card links, so it draws with its button', () => {
  let cards = 0;
  for (const [at, block] of blocks()) {
    if (block.type !== 'social-card') continue;
    cards += 1;
    expect(socialCardNeedsLink(block.props), at).toBe(false);
  }
  expect(cards).toBeGreaterThan(0);
});

test('players play the sample song and video, not a made-up address', () => {
  let players = 0;
  for (const [at, block] of blocks()) {
    if (block.type === 'audio-player') {
      expect(block.props.src, at).toBe(SAMPLE_SONG);
      players += 1;
    }
    if (block.type === 'video-tile') {
      expect(block.props.src, at).toBe(SAMPLE_VIDEO);
      players += 1;
    }
  }
  expect(players).toBeGreaterThan(0);
});

test('a header badge is a status, not a product, and a message is whole', () => {
  for (const example of ALL) {
    const products = new Set(
      example.blocks.flatMap((block) =>
        typeof block.props.title === 'string' ? [block.props.title] : []
      )
    );
    for (const block of example.blocks) {
      const { badge, message } = block.props;
      if (block.type === 'creator-header' && typeof badge === 'string') {
        expect(products.has(badge), `${example.slug}: ${badge}`).toBe(false);
      }
      if (block.type === 'message-card' && typeof message === 'string') {
        expect(message, example.slug).toMatch(/[.?!]$/);
      }
    }
  }
});

test('no made-up creator shows the tick', () => {
  for (const [at, block] of blocks())
    expect(block.props.verified ?? false, at).toBe(false);
});

test('a shop front has a shop, and each category its own section', () => {
  const holds = (example: (typeof ALL)[number], type: string) =>
    example.blocks.some((block) => block.type === type);
  const prices = (example: (typeof ALL)[number]) =>
    objects(example.blocks.map((block) => block.props)).filter(
      (props) => typeof props.value === 'string'
    ).length;
  for (const [category, type] of [
    ['music', 'audio-player'],
    ['music', 'event-card'],
    ['writers', 'audio-player'],
    ['writers', 'newsletter-band'],
    ['art', 'contact-form'],
  ])
    expect(
      EXAMPLES.filter(
        (example) => example.category === category && holds(example, type!)
      ).length,
      category
    ).toBeGreaterThanOrEqual(3);
  // The Christmas shop fronts are made by hand, around one download each.
  const byHand = new Set(
    Object.values(SEASONAL_EXAMPLES)
      .flat()
      .map((example) => example.slug)
  );
  const shops = EXAMPLES.filter(
    (example) => example.recipe === 'shop' && !byHand.has(example.slug)
  );
  expect(shops.length).toBeGreaterThan(20);
  for (const shop of shops) {
    expect(holds(shop, 'collection'), shop.slug).toBe(true);
    expect(prices(shop), shop.slug).toBeGreaterThanOrEqual(3);
  }
});

test('an event has no date that would pass, and says when in words', () => {
  let events = 0;
  for (const [at, block] of blocks()) {
    if (block.type !== 'event-card') continue;
    events += 1;
    expect(block.props.start, at).toBeUndefined();
    expect(block.props.end, at).toBeUndefined();
    expect(block.props.description, at).toMatch(/every month/);
    // Only the large card shows the description, so when it is.
    expect(block.props.tile, at).toBe('2x2');
  }
  expect(events).toBeGreaterThan(0);
});

test('a renamed brand keeps its address, and names in a category differ', () => {
  const food = EXAMPLES.filter((example) => example.category === 'food');
  for (const slug of ['crumb-and-ember', 'pickle-lantern', 'crumb-theory'])
    expect(food.some((example) => example.slug === slug)).toBe(true);
  // Two names that start alike read as one brand (website#455).
  for (const word of ['Crumb', 'Pickle'])
    expect(
      food.filter((example) => example.name.startsWith(word)).length,
      word
    ).toBe(1);
  expect(
    new Set(EXAMPLES.map(({ category, slug }) => `${category}/${slug}`)).size
  ).toBe(EXAMPLES.length);
});

const CSS = readdirSync('gallery-dist/assets')
  .filter((file) => file.endsWith('.css'))
  .map((file) => readFileSync(`gallery-dist/assets/${file}`, 'utf8'))
  .join('\n');
const PIC = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#0e7490"/></svg>'
)}`;

test('a picture tile’s caption takes two lines on a phone before it’s cut', async ({
  page,
}) => {
  const title = 'Best episodes to start with';
  // Half of a 360 px phone, as two tiles side by side on the grid.
  await page.setContent(
    `<!doctype html><html><head><style>${CSS}</style></head><body style="margin:0;width:170px">${renderToStaticMarkup(
      h(
        CreatorTheme,
        { theme: { scheme: 'light' } },
        h(LogoTile, {
          href: 'https://example.com/best',
          title,
          look: 'preview',
          image: PIC,
          imageAlt: 'A teal square',
        })
      )
    )}</body></html>`
  );
  const chip = page.getByText(title).locator('..');
  const fits = await chip.evaluate((el) => ({
    whole: el.scrollHeight <= el.clientHeight + 1,
    lines: Math.round(
      el.getBoundingClientRect().height /
        parseFloat(getComputedStyle(el).lineHeight)
    ),
  }));
  expect(fits.whole).toBe(true);
  expect(fits.lines).toBeGreaterThanOrEqual(2);
});
