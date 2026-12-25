import { createElement, type ComponentType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from '@playwright/test';
import * as ui from '../src';
import type { SettingField } from '../src';
import {
  BLOCKS,
  COLUMNS_TO_LAYOUT,
  CreatorTheme,
  ITEM_LAYOUT_NAMES,
  Testimonials,
  itemLayout,
  itemLayoutFromColumns,
  settingsToJsonSchema,
  withItemLayout,
} from '../src';
import { WORDS_DE } from '../src/system/words/de';

/*
 * Item layouts (item-layout.ts, ItemList): one shared set of settings that
 * list sections take, drawn with no script. No browser: the browser side
 * (counts per screen, peek, masonry) is the System/Item layouts story.
 */

const QUOTES = [
  { quote: 'Lovely.', name: 'Meera' },
  { quote: 'Clear and fun.', name: 'Arjun' },
  { quote: 'Worth it.', name: 'Sam' },
];

const html = (props: Record<string, unknown>) =>
  renderToStaticMarkup(
    createElement(Testimonials, { items: QUOTES, ...props })
  );

/** Sections that take the layout settings. */
const TAKERS = BLOCKS.filter((block) =>
  block.settings.some((field) => field.name === 'itemLayout')
);

test('every section that takes them has all seven, under the same names and options', () => {
  expect(TAKERS.map((b) => b.id).sort()).toEqual(
    [
      'collection',
      'event-list',
      'faq-list',
      'image-grid',
      'link-list',
      'pack-grid',
      'pricing-table',
      'reel-grid',
      'tech-stack',
      'testimonials',
      'top-picks',
    ].sort()
  );
  const first = TAKERS.find((b) => b.id === 'testimonials')!.settings.filter(
    (f) => (ITEM_LAYOUT_NAMES as readonly string[]).includes(f.name)
  );
  for (const block of TAKERS) {
    const own = block.settings.filter((f) =>
      (ITEM_LAYOUT_NAMES as readonly string[]).includes(f.name)
    );
    expect(
      own.map((f) => f.name),
      block.id
    ).toEqual([...ITEM_LAYOUT_NAMES]);
    // Only the defaults may differ, a section of chips adds `wrap`
    // (ui#284, e2e/chip-layouts.spec.ts) to the layouts, and a link list
    // adds `shape`, its counts saying what they are when left unset
    // (e2e/link-list-layouts.spec.ts).
    const links = block.id === 'link-list';
    const strip = (fields: readonly SettingField[]): unknown[] =>
      fields.map((field: SettingField): unknown =>
        field.name === 'itemLayout'
          ? { name: field.name, label: field.label, type: field.type }
          : {
              ...field,
              default: undefined,
              ...(links && field.name.startsWith('per')
                ? { help: undefined }
                : {}),
            }
      );
    expect(strip(own), block.id).toEqual(strip(first));
    // A link list keeps "Links to a row" for its shapes as they were.
    expect(
      block.settings.some((f) => f.name === 'columns'),
      block.id
    ).toBe(links);
  }
});

test('an agent is told the layouts and counts as plain choices', () => {
  const block = TAKERS.find((b) => b.id === 'testimonials')!;
  const schema = settingsToJsonSchema(block.settings) as {
    properties: Record<string, { enum?: unknown[] }>;
  };
  expect(schema.properties.itemLayout.enum).toEqual([
    'stack',
    'grid',
    'carousel',
    'masonry',
  ]);
  expect(schema.properties.perPhone.enum).toEqual([1, 2, 3]);
  expect(schema.properties.perTablet.enum).toEqual([1, 2, 3, 4]);
  expect(schema.properties.perComputer.enum).toEqual([1, 2, 3, 4, 5, 6]);
});

test('a layout is read with the section’s defaults for anything unset or unknown', () => {
  expect(itemLayout({})).toEqual({
    as: 'stack',
    phone: 1,
    tablet: 2,
    computer: 3,
    peek: true,
    arrows: true,
    dots: true,
  });
  expect(
    itemLayout(
      {
        itemLayout: 'sideways' as never,
        perPhone: 9 as never,
        peek: false,
      },
      { as: 'grid', phone: 3 }
    )
  ).toMatchObject({ as: 'grid', phone: 3, peek: false });
});

test('an old “to a row” count becomes the same grid, so no page changes', () => {
  expect(itemLayoutFromColumns(1)).toEqual({ itemLayout: 'stack' });
  expect(itemLayoutFromColumns(3)).toEqual({
    itemLayout: 'grid',
    perPhone: 1,
    perTablet: 3,
    perComputer: 3,
  });
  // Picture grids showed up to three on a phone.
  expect(itemLayoutFromColumns(4, 3)).toEqual({
    itemLayout: 'grid',
    perPhone: 3,
    perTablet: 4,
    perComputer: 4,
  });
  expect(itemLayoutFromColumns(2, 3).perPhone).toBe(2);
  expect(itemLayoutFromColumns('3')).toEqual({});
});

test('the app turns a saved `columns` into the settings once, and only where it was retired', () => {
  expect(withItemLayout('testimonials', { items: [], columns: 2 })).toEqual({
    items: [],
    itemLayout: 'grid',
    perPhone: 1,
    perTablet: 2,
    perComputer: 2,
  });
  // Set since: the new settings win and the old count goes.
  expect(
    withItemLayout('image-grid', { columns: 4, itemLayout: 'masonry' })
  ).toEqual({ itemLayout: 'masonry' });
  // A section that still has its own `columns` keeps it.
  expect(withItemLayout('stats-row', { columns: 4 })).toEqual({ columns: 4 });
  for (const type of Object.keys(COLUMNS_TO_LAYOUT))
    expect(
      TAKERS.some((b) => b.id === type),
      type
    ).toBe(true);
});

test('one under another is a plain list; side by side writes each screen’s count', () => {
  expect(html({})).toContain('data-items="stack"');
  const grid = html({
    itemLayout: 'grid',
    perPhone: 2,
    perTablet: 3,
    perComputer: 6,
  });
  expect(grid).toContain('data-items="grid"');
  expect(grid).toContain('--items-phone:2;--items-tablet:3;--items-computer:6');
  expect(grid.match(/<li /g)).toHaveLength(3);
  expect(html({ itemLayout: 'masonry' })).toContain('data-items="masonry"');
});

test('a row to swipe is a named, focusable region with words for its arrows and dots', () => {
  const row = html({ itemLayout: 'carousel' });
  expect(row).toContain('role="region"');
  expect(row).toContain('tabindex="0"');
  expect(row).toContain('aria-label="Scroll sideways for more"');
  expect(row).toContain('data-peek=""');
  expect(row).toContain('data-previous="Previous"');
  expect(row).toContain('data-next="Next"');
  expect(row).toContain('data-item-label="2 of 3"');
  const bare = html({
    itemLayout: 'carousel',
    peek: false,
    arrows: false,
    dots: false,
  });
  expect(bare).not.toContain('data-peek');
  expect(bare).not.toContain('data-previous');
  expect(bare).not.toContain('data-item-label');
  // Nothing in it runs or moves by itself.
  expect(row).not.toContain('<script');
  expect(row).not.toContain('autoplay');
});

test('its words follow the page’s language', () => {
  const page = renderToStaticMarkup(
    createElement(
      CreatorTheme,
      { theme: { language: 'de' }, words: WORDS_DE },
      createElement(Testimonials, { items: QUOTES, itemLayout: 'carousel' })
    )
  );
  expect(page).toContain(`data-previous="${WORDS_DE.itemList.previous}"`);
  expect(page).toContain(
    `data-item-label="${WORDS_DE.itemList.item.replace('{n}', '1').replace('{total}', '3')}"`
  );
});

test('every section that takes them draws its items with ItemList in each layout', () => {
  const samples: Record<string, Record<string, unknown>> = {
    testimonials: { items: QUOTES },
    'faq-list': {
      items: [
        { question: 'Q1', answer: 'A1' },
        { question: 'Q2', answer: 'A2' },
      ],
    },
    'image-grid': { images: [{ alt: 'One' }, { alt: 'Two' }] },
    'reel-grid': { reels: [{ label: 'One' }, { label: 'Two' }] },
    'pack-grid': {
      packs: [
        { title: 'One', price: '$5' },
        { title: 'Two', price: '$6' },
      ],
    },
    collection: { items: [{ title: 'One' }, { title: 'Two' }] },
    'event-list': {
      data: [
        { title: 'One', date: '1 May' },
        { title: 'Two', date: '2 May' },
      ],
    },
    'pricing-table': {
      plans: [
        { name: 'One', price: '$5', perks: ['A'] },
        { name: 'Two', price: '$9', perks: ['B'] },
      ],
    },
    'tech-stack': { items: [{ name: 'One' }, { name: 'Two' }] },
    'link-list': {
      links: [
        { label: 'One', href: 'https://example.com/1' },
        { label: 'Two', href: 'https://example.com/2' },
      ],
    },
    'top-picks': {
      picks: [
        { name: 'One', href: 'https://example.com/1' },
        { name: 'Two', href: 'https://example.com/2' },
      ],
    },
  };
  for (const block of TAKERS) {
    const Component = (
      ui as unknown as Record<string, ComponentType<Record<string, unknown>>>
    )[block.component];
    for (const as of ['grid', 'carousel', 'masonry']) {
      const page = renderToStaticMarkup(
        createElement(Component, { ...samples[block.id], itemLayout: as })
      );
      expect(page, `${block.id} ${as}`).toContain(`data-items="${as}"`);
      // The settings never reach the page as attributes.
      expect(page, block.id).not.toMatch(/ (peek|arrows|dots|perPhone)=/);
    }
  }
});
