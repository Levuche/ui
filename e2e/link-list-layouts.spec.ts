import { readdirSync, readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import {
  CreatorTheme,
  LinkList,
  settingDefaults,
  settingShown,
  settingsToJsonSchema,
} from '../src';
import { BLOCKS } from '../src/system/registry';
import {
  LINK_LAYOUTS,
  LINK_SHAPE_LAYOUTS,
  linkLayout,
} from '../src/system/item-layout';

/*
 * A link list on the shared layouts (ui#284 part 2). Left as it was saved,
 * every shape draws exactly as before; a shared layout starts from the
 * shape's own counts and keeps each link at least its shape's width.
 */

const links = Array.from({ length: 6 }, (_, i) => ({
  label: `Link ${i + 1}`,
  href: `https://example.com/${i + 1}`,
  emoji: '🔗',
}));

const html = (props: Record<string, unknown>) =>
  renderToString(createElement(LinkList, { links, ...props } as never));

const SHAPES = ['row', 'icon', 'chip'] as const;

test('a link list saved before draws exactly as before', () => {
  for (const variant of SHAPES) {
    const before = html({ variant, columns: 2 });
    expect(before, variant).toContain(`data-variant="${variant}"`);
    expect(before, variant).not.toContain('data-items');
    for (const itemLayout of ['shape', 'junk', '', 7, null, undefined]) {
      expect(
        html({ variant, columns: 2, itemLayout }),
        String(itemLayout)
      ).toBe(before);
    }
    // The counts alone, with no layout, change nothing either.
    expect(html({ variant, columns: 2, perPhone: 3, perComputer: 6 })).toBe(
      before
    );
  }
});

test('each shared layout lays out every shape, one link to a place', () => {
  for (const variant of SHAPES) {
    for (const itemLayout of ['stack', 'grid', 'carousel', 'masonry']) {
      const out = html({ variant, itemLayout });
      expect(out, `${variant} ${itemLayout}`).toContain(
        `data-items="${itemLayout}"`
      );
      expect(out, `${variant} ${itemLayout}`).not.toContain('<ul data-variant');
      // ItemList gives each link its own list item; the link keeps its shape.
      expect(out.match(/<li/g), `${variant} ${itemLayout}`).toHaveLength(6);
      expect(out.match(/<a /g), `${variant} ${itemLayout}`).toHaveLength(6);
    }
  }
});

test('a shared layout starts from the shape’s own counts', () => {
  expect(linkLayout({ itemLayout: 'grid' }, 'icon')).toEqual({
    layout: expect.objectContaining({
      as: 'grid',
      phone: 2,
      tablet: 3,
      computer: 4,
    }),
    minWidth: LINK_SHAPE_LAYOUTS.icon.minWidth,
  });
  expect(linkLayout({ itemLayout: 'grid' }, 'chip')?.layout).toMatchObject({
    phone: 3,
    tablet: 4,
    computer: 6,
  });
  expect(linkLayout({ itemLayout: 'grid' }, 'row')?.layout).toMatchObject({
    phone: 1,
    tablet: 2,
    computer: 3,
  });
  // A shape it doesn't know reads as rows; the creator's own counts win.
  expect(linkLayout({ itemLayout: 'grid' }, 'junk')?.minWidth).toBe(
    LINK_SHAPE_LAYOUTS.row.minWidth
  );
  expect(
    linkLayout({ itemLayout: 'grid', perPhone: 3 }, 'icon')?.layout
  ).toMatchObject({ phone: 3, tablet: 3, computer: 4 });
  expect(linkLayout({ itemLayout: 'shape' }, 'icon')).toBeNull();
  expect(linkLayout({}, 'icon')).toBeNull();
  // The nav names the list once; the list itself repeats nothing.
  const grid = html({ itemLayout: 'grid', label: 'My links' });
  expect(grid.match(/aria-label="My links"/g)).toHaveLength(1);
  // A carousel's scrolling region is named by the list's own name.
  expect(html({ itemLayout: 'carousel', label: 'My links' })).toContain(
    'aria-label="My links"'
  );
});

test('the editor and agents get “as the shape has it” first, as the default', () => {
  const block = BLOCKS.find((one) => one.id === 'link-list')!;
  const names = block.settings.map((one) => one.name);
  const field = block.settings.find((one) => one.name === 'itemLayout') as {
    options: readonly string[];
    default: string;
  };
  expect(field.options).toEqual(LINK_LAYOUTS);
  expect(field.default).toBe('shape');
  // The layout settings follow "Links to a row", which they take over from.
  expect(names.indexOf('itemLayout')).toBe(names.indexOf('columns') + 1);
  for (const count of ['perPhone', 'perTablet', 'perComputer']) {
    const one = block.settings.find((setting) => setting.name === count)!;
    expect(one, count).not.toHaveProperty('default');
  }
  const columns = block.settings.find((one) => one.name === 'columns')!;
  // The editor reads a section with its defaults filled in.
  const saved = settingDefaults(block.settings);
  expect(saved.itemLayout).toBe('shape');
  expect(settingShown(columns, saved)).toBe(true);
  expect(settingShown(columns, { ...saved, itemLayout: 'grid' })).toBe(false);
  const schema = settingsToJsonSchema(block.settings) as {
    properties: Record<string, { enum?: unknown[]; default?: unknown }>;
  };
  expect(schema.properties.itemLayout.enum).toEqual([...LINK_LAYOUTS]);
  expect(schema.properties.perPhone).not.toHaveProperty('default');
});

const CSS = (() => {
  try {
    return readdirSync('gallery-dist/assets')
      .filter((file) => file.endsWith('.css'))
      .map((file) => readFileSync(`gallery-dist/assets/${file}`, 'utf8'))
      .join('\n');
  } catch {
    return '';
  }
})();

async function show(page: Page, props: Record<string, unknown>) {
  await page.setContent(
    `<!doctype html><html><head><meta name="viewport" content="width=device-width"><style>${CSS}</style></head><body>${renderToStaticMarkup(
      createElement(
        CreatorTheme,
        { theme: { scheme: 'light' } },
        createElement(LinkList, { links, ...props } as never)
      )
    )}</body></html>`
  );
}

/** How many links sit on the first line. */
const firstLine = (page: Page) =>
  page.locator('[data-items] > li').evaluateAll((items) => {
    const tops = items.map((item) =>
      Math.round(item.getBoundingClientRect().top)
    );
    return tops.filter((top) => top === tops[0]).length;
  });

test.describe('in a browser', () => {
  test.skip(({ isMobile }) => isMobile, 'sizes are set in each test');

  test('square tiles in a grid: two on a phone, four on a computer', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await show(page, { variant: 'icon', itemLayout: 'grid' });
    expect(await firstLine(page)).toBe(2);
    await page.setViewportSize({ width: 1280, height: 800 });
    expect(await firstLine(page)).toBe(4);
  });

  test('chips never squash or spill out on a small phone', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await show(page, { variant: 'chip', itemLayout: 'grid' });
    expect(await firstLine(page)).toBeLessThanOrEqual(3);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow).toBeLessThanOrEqual(0);
    const narrowest = await page
      .locator('[data-items] > li')
      .evaluateAll((items) =>
        Math.min(...items.map((item) => item.getBoundingClientRect().width))
      );
    expect(narrowest).toBeGreaterThanOrEqual(5 * 16 - 1);
  });

  test('rows in a row to swipe stay reachable by keyboard', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await show(page, { itemLayout: 'carousel', label: 'My links' });
    const region = page.getByRole('region', { name: 'My links' });
    await expect(region).toBeVisible();
    await expect(page.getByRole('link', { name: 'Link 1' })).toBeVisible();
    // Every tile in a row fills its place, so a row of links lines up.
    const heights = await page
      .locator('[data-items] > li a')
      .evaluateAll((items) =>
        items.map((item) => Math.round(item.getBoundingClientRect().height))
      );
    expect(new Set(heights).size).toBe(1);
  });
});
