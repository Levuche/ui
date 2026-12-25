import { readFileSync, readdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { createElement as h, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  BLOCKS,
  cleanRowStyle,
  contrastRatio,
  CreatorTheme,
  GlobeIcon,
  LinkCard,
  LinkList,
  rowStyleIssue,
  rowStyleProps,
  type RowStyle,
} from '../src';

/*
 * A link row's style (ui#313): fill, line, corners and height, icon tile
 * size, icon colour and size, and the round arrow's size, fill and line,
 * on link lists and link cards. A section without it draws as before.
 */

/** The test's rows, with settings only. */
const TEST_ROWS: RowStyle = {
  fill: '#FFFCF7',
  line: '#DC6530',
  lineWidth: 1,
  radius: 18,
  height: 67,
  padding: 7,
  tileSize: 50,
  icon: '#DC6530',
  iconSize: 19,
  arrowSize: 40,
  arrowLineWidth: 1.5,
};

const list = (rowStyle?: RowStyle) =>
  h(LinkList, {
    marker: 'arrow',
    iconColor: '#FBE3D3',
    rowStyle,
    links: [
      { label: 'My site', href: 'https://example.com/a', icon: h(GlobeIcon) },
      { label: 'Shop', href: 'https://example.com/b', icon: h(GlobeIcon) },
    ],
  } as never);

test('a section without a row style writes no new attribute or variable', () => {
  expect(rowStyleProps(undefined)).toEqual({ style: {} });
  expect(rowStyleProps({ fill: 'url(x)' })).toEqual({ style: {} });
  for (const element of [
    list(),
    h(LinkCard, { href: 'https://example.com', title: 'Card' } as never),
  ]) {
    const html = renderToStaticMarkup(element);
    expect(html).not.toContain('data-row-style');
    expect(html).not.toContain('--row-');
  }
});

test('a row style is checked and brought within its limits', () => {
  expect(
    cleanRowStyle({
      fill: 'red; x',
      line: '#DC6530',
      lineWidth: 9,
      height: 20,
      radius: 18.3,
      arrowLineWidth: 1.4,
    })
  ).toEqual({
    line: '#DC6530',
    lineWidth: 4,
    height: 44,
    radius: 18.5,
    arrowLineWidth: 1.5,
  });
  expect(rowStyleProps({ line: '#DC6530' })).toMatchObject({
    'data-row-style': 'line',
    style: { '--row-line': '#DC6530', '--row-line-width': '1px' },
  });
});

test('icons need 3:1 on their tile and words 4.5:1 on the fill', () => {
  // The test's own icon colour is 2.9:1 on its tile: the editor says so,
  // and the page draws it a shade deeper (below).
  expect(rowStyleIssue(TEST_ROWS, { tile: '#FBE3D3' })).toMatch(/2.9:1/);
  const drawn = rowStyleProps(TEST_ROWS, { tile: '#FBE3D3' }).style as Record<
    string,
    string
  >;
  expect(contrastRatio(drawn['--row-icon']!, '#FBE3D3')).toBeGreaterThanOrEqual(
    3
  );
  expect(drawn['--row-icon']).not.toBe('#DC6530');
  expect(rowStyleIssue({ fill: '#FFFCF7' })).toBeNull();
  expect(rowStyleIssue({ icon: '#F4B183' }, { tile: '#FBE3D3' })).toMatch(
    /needs 3:1/
  );
  expect(rowStyleIssue({ fill: '#777777' })).toMatch(/need 4.5:1/);
});

test('the setting is on link lists and link cards, on the Style tab', () => {
  for (const id of ['link-list', 'link-card']) {
    const field = BLOCKS.find((block) => block.id === id)!.settings.find(
      (setting) => setting.name === 'rowStyle'
    ) as { panel?: string } | undefined;
    expect(field, id).toBeDefined();
    expect(field!.panel).toBe('style');
  }
});

const CSS = readdirSync('gallery-dist/assets')
  .filter((file) => file.endsWith('.css'))
  .map((file) => readFileSync(`gallery-dist/assets/${file}`, 'utf8'))
  .join('\n');

async function show(page: Page, element: ReactNode) {
  await page.setContent(
    `<!doctype html><html><head><style>${CSS}</style></head><body style="margin:0;width:390px">${renderToStaticMarkup(
      h(CreatorTheme, { theme: { scheme: 'light' } }, element)
    )}</body></html>`
  );
}

const measure = (page: Page) =>
  page.evaluate(() => {
    const row = document.querySelector<HTMLElement>('a[data-variant="row"]')!;
    const tile = row.querySelector<HTMLElement>('[data-row-tile]');
    const icon = tile?.querySelector('svg');
    const iconStyle = icon ? getComputedStyle(icon) : null;
    const arrow = row.querySelector<HTMLElement>(
      ':scope > .rounded-full:last-child'
    )!;
    const s = getComputedStyle(row);
    return {
      fill: s.backgroundColor,
      line: `${s.borderTopWidth} ${s.borderTopColor}`,
      radius: s.borderTopLeftRadius,
      height: row.offsetHeight,
      tile: tile ? tile.offsetWidth : null,
      ink: iconStyle ? iconStyle.color : null,
      icon: icon ? icon.getBoundingClientRect().width : null,
      arrow: arrow.offsetWidth,
      arrowLine: getComputedStyle(arrow).borderTopWidth,
      list: getComputedStyle(
        document.querySelector('ul[data-variant]') ?? document.body
      ).backgroundColor,
    };
  });

test.describe('in a browser', () => {
  test('the test’s rows, with settings only', async ({ page }) => {
    await show(page, list(TEST_ROWS));
    expect(await measure(page)).toEqual({
      fill: 'rgb(255, 252, 247)',
      line: '1px rgb(220, 101, 48)',
      radius: '18px',
      height: 67,
      tile: 50,
      // #DC6530 is 2.9:1 on its tile, so it's drawn a shade deeper: 3:1.
      ink: expect.stringMatching(/^rgb\(/),
      icon: 19,
      arrow: 40,
      // 1.5 px, drawn on whole device pixels.
      arrowLine: expect.stringMatching(/^1(\.5)?px$/),
      // The list around the rows is left alone.
      list: 'rgba(0, 0, 0, 0)',
    });
  });

  test('rows without a style look as they did', async ({ page }) => {
    await show(page, list());
    const before = await measure(page);
    expect(before).toMatchObject({
      height: 64,
      tile: 40,
      arrow: 32,
      arrowLine: '0px',
      line: expect.stringMatching(/^0px /),
    });
  });

  test('a short row is still a tap target on touch', async ({
    page,
    isMobile,
  }) => {
    await show(
      page,
      list({ height: 44, padding: 8, tileSize: 24, arrowSize: 24 })
    );
    const height = (await measure(page)).height;
    expect(height).toBe(isMobile ? 48 : 44);
  });

  test('on a dark page, a light fill keeps its words dark', async ({
    page,
  }) => {
    await page.setContent(
      `<!doctype html><html><head><style>${CSS}</style></head><body style="margin:0;width:390px">${renderToStaticMarkup(
        h(CreatorTheme, { theme: { scheme: 'dark' } }, list(TEST_ROWS))
      )}</body></html>`
    );
    const words = await page
      .locator('a[data-variant="row"] span')
      .filter({ hasText: 'My site' })
      .last()
      .evaluate((el) => getComputedStyle(el).color);
    expect(words).toBe('rgb(20, 18, 28)');
  });

  test('a link card takes the same row style', async ({ page }) => {
    await show(
      page,
      h(LinkCard, {
        href: 'https://example.com',
        title: 'Book a call',
        look: 'text',
        rowStyle: TEST_ROWS,
      } as never)
    );
    const row = await measure(page);
    expect(row).toMatchObject({
      fill: 'rgb(255, 252, 247)',
      radius: '18px',
      height: 67,
      arrow: 40,
    });
  });
});
