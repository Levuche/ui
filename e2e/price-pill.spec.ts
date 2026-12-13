import { readFileSync, readdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { createElement as h, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  BLOCKS,
  cleanPriceStyle,
  Collection,
  CreatorTheme,
  linkOverlay,
  LinkList,
  priceStyleIssue,
  priceStyleProps,
  SiteOverlay,
  type PriceStyle,
} from '../src';

/*
 * Prices as pills, item title weight, and a sheet's heading weight, grab
 * handle and divider (ui#327). A list or sheet without them draws as before.
 */

const ITEMS = [
  { title: 'Brand guide', price: { value: '$12' }, href: '/brand' },
  { title: 'Ads guide', price: { value: '$12' }, href: '/ads' },
];

const collection = (extra: object = {}) =>
  h(Collection, { itemLayout: 'stack', items: ITEMS, ...extra } as never);

const links = (priceStyle?: PriceStyle) =>
  h(LinkList, {
    priceStyle,
    links: [
      { label: 'Course', href: 'https://a.com', trailing: '$49' },
      { label: 'Blog', href: 'https://b.com' },
    ],
  } as never);

const html = (element: ReactNode) => renderToStaticMarkup(element);

test('lists and sheets without the new settings draw exactly as before', () => {
  expect(html(collection())).toBe(
    html(collection({ priceStyle: { shape: 'line', fill: '#000' } }))
  );
  expect(html(links())).toBe(html(links({ shape: 'line' })));
  for (const out of [html(collection()), html(links())]) {
    expect(out).not.toContain('data-price-pill');
    expect(out).not.toContain('data-row-price');
    expect(out).not.toContain('font-weight');
  }
  // A sheet saved before keeps its id and its HTML.
  const before = linkOverlay('#guides', { as: 'sheet', title: 'Pick' })!;
  const same = linkOverlay('#guides', {
    as: 'sheet',
    title: 'Pick',
    titleWeight: '700',
    handle: false,
    divider: 'yes',
  })!;
  expect(same).toEqual(before);
  const sheet = html(h(SiteOverlay, { overlay: before, children: 'x' }));
  expect(sheet).not.toContain('data-overlay-handle');
  expect(sheet).not.toContain('data-overlay-divider');
});

test('a price style is checked, and its words read on its fill', () => {
  expect(
    cleanPriceStyle({ shape: 'pill', fill: 'url(x)', radius: 99 })
  ).toEqual({ shape: 'pill', radius: 24 });
  expect(
    priceStyleProps({ shape: 'pill', fill: '#14532d' }).style
  ).toMatchObject({
    '--pill-ink': '#ffffff',
  });
  expect(
    priceStyleProps({ shape: 'pill', fill: '#FBE3D3' }).style
  ).toMatchObject({
    '--pill-ink': '#14121c',
  });
  expect(
    priceStyleIssue({ shape: 'pill', fill: '#FBE3D3', ink: '#F4B183' })
  ).toMatch(/4.5:1/);
  expect(
    priceStyleIssue({ shape: 'pill', fill: '#FBE3D3', ink: '#7c2d12' })
  ).toBeNull();
});

test('the settings reach the editor and agents', () => {
  const setting = (id: string, name: string) =>
    BLOCKS.find((b) => b.id === id)!.settings.find((s) => s.name === name);
  expect(setting('collection', 'priceStyle')).toBeDefined();
  expect(setting('collection', 'itemTitleWeight')).toBeDefined();
  expect(setting('link-list', 'priceStyle')).toBeDefined();
  // The sheet's look is in the link's "Open over the page" group.
  const opens = BLOCKS.find((b) => b.id === 'link-card')!.settings.find(
    (s) => s.name === 'opens'
  ) as unknown as { fields: { name: string }[] };
  expect(opens.fields.map((f) => f.name)).toEqual(
    expect.arrayContaining(['titleWeight', 'handle', 'divider'])
  );
});

const CSS = readdirSync('gallery-dist/assets')
  .filter((file) => file.endsWith('.css'))
  .map((file) => readFileSync(`gallery-dist/assets/${file}`, 'utf8'))
  .join('\n');

async function show(page: Page, element: ReactNode, dir = 'ltr') {
  await page.setContent(
    `<!doctype html><html dir="${dir}"><head><style>${CSS}</style></head><body style="margin:0;width:390px">${renderToStaticMarkup(
      h(CreatorTheme, { theme: { scheme: 'light' } }, element)
    )}</body></html>`
  );
}

test.describe('in a browser', () => {
  for (const dir of ['ltr', 'rtl']) {
    test(`a collection list puts each price in a pill at the row’s end (${dir})`, async ({
      page,
    }) => {
      await show(
        page,
        collection({
          priceStyle: { shape: 'pill', fill: '#FBE3D3', radius: 8 },
          itemTitleWeight: '800',
        }),
        dir
      );
      const got = await page.evaluate(() => {
        const card = document.querySelector('[data-item-card]')!;
        const price = card.querySelector<HTMLElement>('[data-card-price]')!;
        const title = [
          ...card.querySelectorAll<HTMLElement>('[data-edit]'),
        ].find((el) => el.textContent === 'Brand guide')!;
        const c = card.getBoundingClientRect();
        const p = price.getBoundingClientRect();
        const s = getComputedStyle(price);
        return {
          atEnd:
            document.dir === 'rtl'
              ? p.left - c.left < 24
              : c.right - p.right < 24,
          fill: s.backgroundColor,
          radius: s.borderTopLeftRadius,
          weight: getComputedStyle(title).fontWeight,
        };
      });
      expect(got).toEqual({
        atEnd: true,
        fill: 'rgb(251, 227, 211)',
        radius: '8px',
        weight: '800',
      });
    });
  }

  test('the "Save" words show on a pill filled with the link colour (ui#360)', async ({
    page,
  }) => {
    const sale = [
      { title: 'Course', price: { value: '₹999', was: '₹1499' }, href: '/c' },
    ];
    // The page's own link colour, as a creator would pick it for the pill.
    await show(page, collection({ items: sale }));
    const link = await page.evaluate(() =>
      getComputedStyle(document.querySelector('[data-site]')!)
        .getPropertyValue('--site-link')
        .trim()
    );
    expect(link).not.toBe('');
    await show(
      page,
      collection({ items: sale, priceStyle: { shape: 'pill', fill: link } })
    );
    const save = page.locator('[data-price-save]');
    await expect(save).toHaveText('Save ₹500');
    const ratio = await save.evaluate((el) => {
      const rgb = (css: string) =>
        (css.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
      const lum = ([r, g, b]: number[]) =>
        [r, g, b]
          .map((c) => c / 255)
          .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
          .reduce((sum, c, n) => sum + c * [0.2126, 0.7152, 0.0722][n], 0);
      const pill = el.closest('[data-card-price]')!;
      const a = lum(rgb(getComputedStyle(el).color));
      const b = lum(rgb(getComputedStyle(pill).backgroundColor));
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    });
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  });

  test('a pill with no colours of its own keeps "Save" in the link colour', async ({
    page,
  }) => {
    const sale = [
      { title: 'Course', price: { value: '$9', was: '$19' }, href: '/c' },
    ];
    await show(
      page,
      collection({ items: sale, priceStyle: { shape: 'pill' } })
    );
    const got = await page.locator('[data-price-save]').evaluate((el) => {
      const probe = document.createElement('span');
      probe.style.color = 'var(--site-link)';
      el.parentElement!.append(probe);
      return [getComputedStyle(el).color, getComputedStyle(probe).color];
    });
    expect(got[0]).toBe(got[1]);
  });

  test('a link list draws a row’s own end words as a pill', async ({
    page,
  }) => {
    await show(page, links({ shape: 'pill' }));
    const pill = page.locator('[data-row-price]');
    await expect(pill).toHaveCount(1);
    expect(
      await pill.evaluate((el) => getComputedStyle(el).borderTopLeftRadius)
    ).toBe('9999px');
  });

  test('a sheet with a heavier heading, a grab handle and a divider', async ({
    page,
  }) => {
    const overlay = linkOverlay('#guides', {
      as: 'sheet',
      title: 'Pick your guide',
      titleWeight: '900',
      handle: true,
      divider: true,
    })!;
    await show(
      page,
      h(SiteOverlay, { overlay, children: h('p', null, 'Inside') })
    );
    await page.evaluate((id) => {
      (document.getElementById(id) as HTMLDialogElement).showModal();
    }, overlay.id);
    const sheet = page.getByRole('dialog', { name: 'Pick your guide' });
    await expect(sheet).toBeVisible();
    expect(
      await sheet
        .getByRole('heading')
        .evaluate((el) => getComputedStyle(el).fontWeight)
    ).toBe('900');
    const handle = sheet.locator('[data-overlay-handle]');
    await expect(handle).toHaveAttribute('aria-hidden', 'true');
    expect(
      await handle.evaluate((el) => el.getBoundingClientRect().height)
    ).toBeGreaterThan(0);
    expect(
      await sheet
        .locator('[data-overlay-divider]')
        .evaluate((el) => getComputedStyle(el).borderBottomWidth)
    ).toBe('1px');
    // A pop-up never gets a handle.
    expect(
      linkOverlay('#guides', { as: 'popup', handle: true })!.handle
    ).toBeUndefined();
  });
});
