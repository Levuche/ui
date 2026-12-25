import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from '@playwright/test';
import {
  BLOCKS,
  COLLECTION_LABELS,
  Collection,
  MAX_COLLECTION_ITEMS,
  collectionColumns,
  collectionEnd,
  collectionItems,
  collectionLayout,
  itemLayoutFromCollection,
  settingsToJsonSchema,
  withItemLayout,
  type CollectionItem,
} from '../src';
import { LinkCard } from '../src';

/*
 * The collection section (C8 of the reference page rebuild test): many items as a
 * list, a grid or a row to scroll, each a small card built from the shared
 * card groups (C1 to C6), with an optional closing row. No browser.
 */

const SELL = { itemId: 'item_1', variantId: 'var_1', priceId: 'price_1' };

const ITEMS: CollectionItem[] = [
  {
    title: 'Lightroom presets',
    detail: 'Twelve looks for travel photos.',
    image: 'https://example.com/presets.jpg',
    price: { value: '$19', was: '$29' },
    href: '/presets',
  },
  {
    title: 'Editing course',
    href: '/course',
    tag: { text: 'New' },
    surface: { fill: 'solid', color: '#336699' },
    media: { type: 'icon', icon: '🎓' },
    actions: [
      { label: 'Watch the trailer', href: '#trailer', opens: { as: 'sheet' } },
      { label: 'Read more', href: '/course' },
    ],
  },
  {
    title: 'Camera bag',
    price: { value: '$99' },
    sell: SELL,
    buyHref: '/buy/camera-bag',
  },
];

const html = (props: Record<string, unknown>) =>
  renderToStaticMarkup(
    createElement(Collection, {
      items: ITEMS,
      ...props,
    } as Parameters<typeof Collection>[0])
  );

/** The HTML of each item card, in order. */
const cards = (page: string) => page.split(/(?=<li class="m-0)/).slice(1);

test('items are cleaned: blank titles and anything else are skipped', () => {
  expect(collectionItems(undefined)).toEqual([]);
  expect(collectionItems('three items')).toEqual([]);
  const shown = collectionItems([
    null,
    { title: '   ' },
    42,
    { title: 'Kept' },
    ['not', 'an', 'item'],
    { title: 'Also kept' },
  ]);
  expect(shown.map((item) => [item.title, item.index])).toEqual([
    ['Kept', 3],
    ['Also kept', 5],
  ]);
  const many = Array.from({ length: 30 }, (_, i) => ({ title: `Item ${i}` }));
  expect(collectionItems(many)).toHaveLength(MAX_COLLECTION_ITEMS);
  expect(collectionEnd({ title: '' })).toBeNull();
  expect(collectionEnd('Get all')).toBeNull();
  expect(collectionEnd({ title: 'Get all' })?.title).toBe('Get all');
  expect(collectionLayout('masonry')).toBe('list');
  expect(collectionLayout('grid')).toBe('grid');
  expect(collectionColumns(7)).toBe(2);
  expect(collectionColumns(4)).toBe(4);
});

test('a collection with nothing to show takes no space', () => {
  for (const items of [[], [{ title: '' }], undefined, null, 'items', 42]) {
    expect(html({ items, title: 'Shop' })).toBe('');
  }
  // A closing row alone still shows.
  expect(html({ items: [], end: { title: 'Get them all' } })).toContain(
    'data-collection-end'
  );
});

test('the list is the default; a grid, a row to swipe and masonry take a count per screen', () => {
  const list = html({ itemLayout: 'nonsense' });
  expect(list).toContain('data-layout="stack"');
  expect(list).toContain('data-items="stack"');
  expect(list).toContain('--items-gap:0.5rem');
  expect(list).not.toContain('role="region"');

  const grid = html({ itemLayout: 'grid', perPhone: 2, perComputer: 4 });
  expect(grid).toContain('data-layout="grid"');
  expect(grid).toContain('data-items="grid"');
  expect(grid).toContain('--items-phone:2');
  expect(grid).toContain('--items-computer:4');

  const row = html({ itemLayout: 'carousel', perTablet: 3, title: 'Shop' });
  expect(row).toContain('data-items="carousel"');
  expect(row).toContain('--items-tablet:3');

  expect(html({ itemLayout: 'masonry' })).toContain('data-items="masonry"');
});

test('a page saved with the old layout and columns draws as it did', () => {
  // The old settings: list, grid or carousel, with 2 to 4 from a tablet up.
  expect(itemLayoutFromCollection('list', 3)).toEqual({ itemLayout: 'stack' });
  expect(itemLayoutFromCollection(undefined, 3)).toEqual({});
  expect(itemLayoutFromCollection('grid', 4)).toEqual({
    itemLayout: 'grid',
    perPhone: 2,
    perTablet: 4,
    perComputer: 4,
  });
  expect(itemLayoutFromCollection('carousel', 9)).toEqual({
    itemLayout: 'carousel',
    perPhone: 1,
    perTablet: 2,
    perComputer: 2,
  });
  // The section reads them when the new setting is left out.
  const grid = html({ layout: 'grid', columns: 4 });
  expect(grid).toContain('data-items="grid"');
  expect(grid).toContain('--items-phone:2');
  expect(grid).toContain('--items-tablet:4');
  const row = html({ layout: 'carousel', columns: 3 });
  expect(row).toContain('data-items="carousel"');
  expect(row).toContain('--items-phone:1');
  expect(row).toContain('--items-computer:3');
  expect(html({ layout: 'list' })).toContain('data-items="stack"');
  // The new setting wins over the old ones.
  expect(html({ layout: 'grid', itemLayout: 'masonry' })).toContain(
    'data-items="masonry"'
  );
  // The app upgrades the saved settings the same way, and drops the old.
  expect(
    withItemLayout('collection', { layout: 'grid', columns: 3, title: 'Shop' })
  ).toEqual({
    itemLayout: 'grid',
    perPhone: 2,
    perTablet: 3,
    perComputer: 3,
    title: 'Shop',
  });
  expect(
    withItemLayout('collection', { layout: 'grid', itemLayout: 'stack' })
  ).toEqual({ itemLayout: 'stack' });
  const untouched = { title: 'Shop' };
  expect(withItemLayout('collection', untouched)).toBe(untouched);
});

test('the row to swipe is reached with Tab, named, and never moves by itself', () => {
  const row = html({ itemLayout: 'carousel', title: 'Presets and courses' });
  // A scrolling area must be reachable with the keyboard, and named.
  expect(row).toMatch(
    /<div role="region" aria-label="Presets and courses" tabindex="0" data-items-track=""/
  );
  // No script and no timer: nothing moves on its own.
  expect(row).not.toContain('<script');
  expect(row).not.toMatch(/autoplay|data-auto/i);
  // With no title, the region and the list take the section's name.
  const untitled = html({ itemLayout: 'carousel' });
  expect(untitled).toContain(`aria-label="${COLLECTION_LABELS.name}"`);
  expect(html({ itemLayout: 'grid' })).toContain(
    `aria-label="${COLLECTION_LABELS.name}"`
  );
  expect(html({ itemLayout: 'grid', title: 'Shop' })).not.toContain(
    `aria-label="${COLLECTION_LABELS.name}"`
  );
});

test('each item draws the shared card groups, with their own edit paths', () => {
  const [first, second, third] = cards(html({ layout: 'grid' }));
  // C5: the price, old price and saving.
  expect(first).toContain('data-edit="items.0.price');
  expect(first).toContain('$19');
  expect(first).toContain('$29');
  // A picture across the top in a grid.
  expect(first).toContain('data-edit="items.0.image"');
  expect(first).toContain('aspect-square');
  // C1: the item's own card style.
  expect(second).toContain('data-item-card=""');
  expect(second).toContain('data-surface="solid"');
  expect(second).toContain('--surface-color:#336699');
  // C3: a badge whose words edit as the item's tag.
  expect(second).toContain('data-badge=');
  expect(second).toContain('data-edit="items.1.tag.text"');
  // C4: something beside the words.
  expect(second).toContain('data-card-media-icon');
  expect(second).toContain('data-edit="items.1.media');
  // C2 and C6: two buttons, the first opening a sheet.
  expect(second).toContain('data-edit="items.1.actions.0.label"');
  expect(second).toContain('data-edit="items.1.actions.1.label"');
  expect(second).toContain('data-opens="sheet"');
  // Titles and details edit in place.
  expect(first).toContain('data-edit="items.0.title"');
  expect(first).toContain('data-edit="items.0.detail"');
  expect(third).toContain('data-edit="items.2.title"');
});

test('a list puts a small picture at the start of each item', () => {
  const [first] = cards(html({ layout: 'list' }));
  expect(first).toContain('size-14');
});

test('an item never puts a link inside a link', () => {
  for (const layout of ['list', 'grid', 'carousel']) {
    const page = html({ layout, end: { title: 'All', href: '/all' } });
    let depth = 0;
    for (const tag of page.match(/<\/?(a|button)\b/g) ?? []) {
      depth += tag.startsWith('</') ? -1 : 1;
      expect(depth, layout).toBeLessThanOrEqual(1);
    }
  }
  const [first, second] = cards(html({}));
  // With a link and no buttons, the whole card is the link.
  expect(first.startsWith('<li class="m-0 min-w-0"><a')).toBe(true);
  // With buttons, the card is not a link; its title is.
  expect(second).toMatch(/<li class="m-0 min-w-0"><div data-item-card/);
  expect(second).toMatch(
    /<a[^>]*href="\/course"[^>]*data-edit="items.1.title"|data-edit="items.1.title"[^>]*>/
  );
});

test('an item tied to a product sells it, with no typed price', () => {
  const [, , third] = cards(html({ buttonLabel: 'Buy' }));
  expect(third).toContain('href="/buy/camera-bag"');
  expect(third).toContain('data-action="buy"');
  expect(third).toContain('data-edit="items.2.sell"');
  // The product brings its own price; the typed one is not drawn.
  expect(third).not.toContain('$99');
  // Without a buy page from the app, it says it isn't on sale.
  const [, , unsold] = cards(
    html({
      items: ITEMS.map((item) => ({ ...item, buyHref: undefined })),
    })
  );
  expect(unsold).toContain('data-sell-state="unavailable"');
});

test('the closing row is a link, or sells a bundle with its own button', () => {
  const linked = html({
    end: {
      title: 'Or get all 13 for $49',
      price: { value: '$49', was: '$120' },
      href: '/bundle',
    },
  });
  expect(linked).toMatch(
    /<a[^>]*href="\/bundle"[^>]*data-collection-end=""|<a[^>]*data-collection-end=""[^>]*href="\/bundle"/
  );
  expect(linked).toContain('data-edit="end.title"');
  expect(linked).toContain('data-edit="end.price');

  const selling = html({
    end: {
      title: 'Or get all 13 for $49',
      sell: SELL,
      buyHref: '/buy/bundle',
      buttonLabel: 'Get the bundle',
    },
  });
  expect(selling).toContain('href="/buy/bundle"');
  expect(selling).toContain('data-edit="end.buttonLabel"');
  expect(selling).toContain('Get the bundle');
  expect(html({ end: { title: '' } })).not.toContain('data-collection-end');
});

test('agents and the editor are told the same, in plain words', () => {
  const block = BLOCKS.find((entry) => entry.id === 'collection');
  expect(block?.group).toBe('offers');
  expect(block?.client).toBe(false);
  const schema = settingsToJsonSchema(block!.settings) as {
    properties: Record<string, Record<string, unknown>>;
    required?: string[];
  };
  expect(schema.required).toContain('items');
  expect(schema.properties.items.maxItems).toBe(MAX_COLLECTION_ITEMS);
  expect(schema.properties.itemLayout.enum).toEqual([
    'stack',
    'grid',
    'carousel',
    'masonry',
  ]);
  expect(schema.properties).not.toHaveProperty('layout');
  expect(schema.properties).not.toHaveProperty('columns');
  const item = (
    schema.properties.items.items as {
      properties: Record<string, unknown>;
      required?: string[];
    }
  ).properties;
  // An item takes every shared card group, and can sell a product.
  for (const key of [
    'surface',
    'actions',
    'tag',
    'media',
    'price',
    'opens',
    'sell',
  ]) {
    expect(item, key).toHaveProperty(key);
  }
  // What only the app fills in is not offered.
  expect(item).not.toHaveProperty('buyHref');
  expect(item).not.toHaveProperty('sellState');
  expect(schema.properties).not.toHaveProperty('renderBuy');
});

test('a badge elsewhere still edits as the section’s own tag', () => {
  // The badge learnt an edit path for items; a section's badge is unchanged.
  const card = renderToStaticMarkup(
    createElement(LinkCard, {
      title: 'Shop',
      href: '/shop',
      tag: { text: 'New' },
    } as Parameters<typeof LinkCard>[0])
  );
  expect(card).toContain('data-edit="tag.text"');
});
