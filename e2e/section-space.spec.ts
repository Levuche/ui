import { readFileSync, readdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { createElement as h, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  cleanSpace,
  CreatorTheme,
  LinkCard,
  lookProps,
  MAX_SECTION_SPACE,
  settingsToJsonSchema,
  SiteGrid,
  SitePage,
  spaceProps,
  type BlockSpace,
  type SiteTheme,
} from '../src';
import { LOOK_SETTINGS } from '../src/system/settings';

/*
 * A section's own space above and below it (ui#309): in place of the
 * page's gap on that side, in the one-column page, and nothing at all on a
 * page saved before.
 */

test('a section without its own space writes nothing new', () => {
  expect(spaceProps(undefined)).toEqual({ style: {} });
  expect(spaceProps({})).toEqual({ style: {} });
  const before = lookProps('link-card', { tone: 'surface' });
  expect(Object.keys(before).filter((key) => key.includes('space'))).toEqual(
    []
  );
  expect(JSON.stringify(before.style)).not.toContain('space');
  const html = renderToStaticMarkup(
    h(LinkCard, { href: 'https://example.com', title: 'Plain' } as never)
  );
  expect(html).not.toContain('space');
});

test('space is whole px from 0 to 96, drawn in rem', () => {
  expect(cleanSpace({ top: -4, bottom: 200 })).toEqual({
    top: 0,
    bottom: MAX_SECTION_SPACE,
  });
  expect(cleanSpace({ top: 12.6, bottom: 'big' })).toEqual({ top: 13 });
  expect(cleanSpace('20px')).toEqual({});
  expect(spaceProps({ top: 40 })).toEqual({
    style: { '--block-space-top': '2.5rem' },
    'data-space-top': '',
  });
});

test('the setting is in every section’s look, for the editor and agents', () => {
  const field = LOOK_SETTINGS.find((setting) => setting.name === 'space');
  expect(field).toBeDefined();
  const schema = settingsToJsonSchema([field!] as never) as {
    properties: {
      space: {
        properties: Record<string, { minimum: number; maximum: number }>;
      };
    };
  };
  expect(schema.properties.space.properties.top).toMatchObject({
    minimum: 0,
    maximum: 96,
  });
  expect(schema.properties.space.properties.bottom).toMatchObject({
    minimum: 0,
    maximum: 96,
  });
});

const CSS = readdirSync('gallery-dist/assets')
  .filter((file) => file.endsWith('.css'))
  .map((file) => readFileSync(`gallery-dist/assets/${file}`, 'utf8'))
  .join('\n');

const card = (title: string, space?: BlockSpace) =>
  h(LinkCard, {
    href: `https://example.com/${title}`,
    title,
    look: 'text',
    arrow: false,
    space,
  } as never);

/** Three cards on a one-column page, each in the app's wrapper or not. */
async function show(
  page: Page,
  spaces: (BlockSpace | undefined)[],
  { theme = {}, wrap = false }: { theme?: SiteTheme; wrap?: boolean } = {}
) {
  const children: ReactNode[] = spaces.map((space, i) =>
    wrap
      ? h(
          'div',
          { key: i, 'data-page-block': i, className: 'flex min-w-0 flex-col' },
          card(`Card ${i + 1}`, space)
        )
      : h(LinkCard, {
          key: i,
          href: `https://example.com/${i}`,
          title: `Card ${i + 1}`,
          look: 'text',
          arrow: false,
          space,
        } as never)
  );
  await page.setContent(
    `<!doctype html><html><head><style>${CSS}</style></head><body style="margin:0;width:390px">${renderToStaticMarkup(
      h(
        CreatorTheme,
        { theme: { scheme: 'light', ...theme } },
        h(SitePage, null, ...children)
      )
    )}</body></html>`
  );
}

/** The page's top to the first card, then the space between each pair. */
const spacesOf = (page: Page) =>
  page.evaluate(() => {
    const top = document
      .querySelector('[data-site-page]')!
      .getBoundingClientRect().top;
    const cards = [
      ...document.querySelectorAll('[data-block="link-card"]'),
    ].map((el) => el.getBoundingClientRect());
    return [
      Math.round(cards[0].top - top),
      ...cards.slice(1).map((box, i) => Math.round(box.top - cards[i].bottom)),
    ];
  });

for (const wrap of [false, true]) {
  test.describe(wrap ? 'in the app’s wrapper' : 'straight on the page', () => {
    test('left out, the page’s gap applies', async ({ page }) => {
      await show(page, [undefined, undefined, undefined], { wrap });
      expect(await spacesOf(page)).toEqual([0, 24, 24]);
    });

    test('a side that is set replaces the gap on that side', async ({
      page,
    }) => {
      await show(page, [undefined, { top: 0, bottom: 48 }, undefined], {
        wrap,
      });
      expect(await spacesOf(page)).toEqual([0, 0, 48]);
    });

    test('over the theme’s own gap too', async ({ page }) => {
      await show(page, [{ bottom: 8 }, undefined, { top: 40 }], {
        wrap,
        theme: { sectionGap: 16 },
      });
      expect(await spacesOf(page)).toEqual([0, 8, 40]);
    });

    test('where both neighbours set it, the lower one’s top wins', async ({
      page,
    }) => {
      await show(page, [{ bottom: 40 }, { top: 8 }, undefined], { wrap });
      expect(await spacesOf(page)).toEqual([0, 8, 24]);
    });

    test('the first section’s top is the space at the page’s start', async ({
      page,
    }) => {
      await show(page, [{ top: 20 }, undefined, undefined], { wrap });
      expect(await spacesOf(page)).toEqual([20, 24, 24]);
    });

    test('the space grows with the visitor’s text size', async ({ page }) => {
      await show(page, [undefined, { top: 32 }, undefined], { wrap });
      await page.evaluate(() => {
        document.documentElement.style.fontSize = '32px';
      });
      // 32 px is 2 rem: 64 px at twice the text size; the gap is 1.5 rem.
      expect((await spacesOf(page)).slice(1)).toEqual([64, 48]);
    });
  });
}

test('a page of tiles keeps its gap', async ({ page }) => {
  await page.setContent(
    `<!doctype html><html><head><style>${CSS}</style></head><body style="margin:0;width:390px">${renderToStaticMarkup(
      h(
        CreatorTheme,
        { theme: { scheme: 'light' } },
        h(SiteGrid, {
          blocks: [
            { id: 'a', kind: 'link', children: card('Card 1') },
            {
              id: 'b',
              kind: 'link',
              children: card('Card 2', { top: 0 }),
            },
          ],
        } as never)
      )
    )}</body></html>`
  );
  const margin = await page
    .locator('[data-space-top]')
    .evaluate((el) => getComputedStyle(el).marginTop);
  expect(margin).toBe('0px');
});
