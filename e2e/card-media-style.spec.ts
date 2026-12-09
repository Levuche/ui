import { readFileSync, readdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  cleanCardMedia,
  CreatorTheme,
  FeaturedLink,
  LinkCard,
  type CardMedia,
} from '../src';
import { CARD_MEDIA_SETTING } from '../src/system/settings';

/*
 * A card picture's own details (ui#311): exact size, line, corners and how
 * far a stack or fan spreads. A card without them draws as before.
 */

const PIC = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#c2410c"/></svg>'
)}`;
const COVERS = [{ src: PIC }, { src: PIC }, { src: PIC }];

const EVERY_KIND: CardMedia[] = [
  { type: 'picture', src: PIC, alt: 'A warm film look' },
  { type: 'icon', icon: '📦' },
  { type: 'photo', src: PIC, name: 'Ana' },
  { type: 'stack', covers: COVERS },
  { type: 'covers', covers: COVERS },
];

test('a card without the details writes no new style or mark', () => {
  for (const media of EVERY_KIND) {
    expect(cleanCardMedia(media)!.look).toBeUndefined();
    const html = renderToStaticMarkup(
      h(LinkCard, { href: 'https://example.com', title: 'T', media } as never)
    );
    // Only the round photo has a style of its own, its size, as before.
    const styles = html.match(/style="[^"]*"/g) ?? [];
    expect(styles, media.type).toEqual(
      media.type === 'photo'
        ? ['style="width:64px;height:64px;font-size:21px;--avatar-size:64px"']
        : []
    );
    expect(html).not.toContain('data-card-media-photo');
  }
});

test('details are checked and brought within their limits', () => {
  expect(
    cleanCardMedia({
      type: 'picture',
      src: PIC,
      width: 400,
      line: 'url(x)',
      lineWidth: 2.6,
      radius: -3,
      spread: 'far',
    })!.look
  ).toEqual({ width: 160, lineWidth: 3, radius: 0 });
  expect(
    cleanCardMedia({ type: 'picture', src: PIC, line: '#fff4e0' })!.look
  ).toEqual({ line: '#fff4e0' });
});

test('the settings reach every card that takes media', () => {
  const names = CARD_MEDIA_SETTING.fields.map((field) => field.name);
  for (const name of ['width', 'line', 'lineWidth', 'radius', 'spread']) {
    expect(names).toContain(name);
  }
});

const CSS = readdirSync('gallery-dist/assets')
  .filter((file) => file.endsWith('.css'))
  .map((file) => readFileSync(`gallery-dist/assets/${file}`, 'utf8'))
  .join('\n');

async function show(page: Page, media: CardMedia, root = '16px') {
  await page.setContent(
    `<!doctype html><html style="font-size:${root}"><head><style>${CSS}</style></head><body style="margin:0;width:390px">${renderToStaticMarkup(
      h(
        CreatorTheme,
        { theme: { scheme: 'light' } },
        h(FeaturedLink, {
          href: 'https://example.com',
          title: 'Presets',
          media,
        } as never)
      )
    )}</body></html>`
  );
}

test.describe('in a browser', () => {
  test('the test’s picture: 64 px, 3 px cream line, 14 px corners', async ({
    page,
  }) => {
    await show(page, {
      type: 'picture',
      src: PIC,
      alt: 'A warm film look',
      width: 64,
      line: '#FFF4E0',
      lineWidth: 3,
      radius: 14,
    });
    const img = page.getByRole('img', { name: 'A warm film look' });
    const style = await img.evaluate((el) => {
      const s = getComputedStyle(el);
      const box = el.getBoundingClientRect();
      return [
        box.width,
        box.height,
        s.borderTopWidth,
        s.borderTopColor,
        s.borderTopLeftRadius,
      ];
    });
    expect(style).toEqual([64, 64, '3px', 'rgb(255, 244, 224)', '14px']);
  });

  for (const media of EVERY_KIND) {
    test(`an exact size on ${media.type}`, async ({ page }) => {
      await show(page, { ...media, width: 80 });
      const widths = await page.evaluate(() => {
        const card = document.querySelector('[data-block="featured-link"]')!;
        const parts = card.querySelectorAll<HTMLElement>(
          'img, [data-card-media-icon]'
        );
        return [...parts].map((el) => el.offsetWidth);
      });
      expect(widths.length).toBeGreaterThan(0);
      for (const width of widths) expect(width).toBe(80);
    });
  }

  test('it grows with the visitor’s text size', async ({ page }) => {
    await show(page, { type: 'picture', src: PIC, width: 64 }, '24px');
    const width = await page
      .locator('[data-block="featured-link"] img')
      .evaluate((el) => (el as HTMLElement).offsetWidth);
    expect(width).toBe(96);
  });

  test('a photo takes its line and corners', async ({ page }) => {
    await show(page, {
      type: 'photo',
      src: PIC,
      name: 'Ana',
      line: '#FFF4E0',
      lineWidth: 3,
      radius: 8,
    });
    const style = await page.locator('[data-avatar]').evaluate((el) => {
      const s = getComputedStyle(el);
      return [s.borderTopWidth, s.borderTopLeftRadius];
    });
    expect(style).toEqual(['3px', '8px']);
  });

  test('a stack with no spread sits side by side', async ({ page }) => {
    await show(page, { type: 'stack', covers: COVERS, spread: 0 });
    const lefts = await page
      .locator('[data-card-media-stack] img')
      .evaluateAll((imgs) =>
        imgs.map((img) => [
          img.getBoundingClientRect().left,
          img.getBoundingClientRect().right,
        ])
      );
    expect(Math.round(lefts[1]![0]!)).toBe(Math.round(lefts[0]![1]!));
  });

  test('a fan spreads its covers by its spread', async ({ page }) => {
    await show(page, { type: 'covers', covers: COVERS, width: 40, spread: 30 });
    const starts = await page
      .locator('[data-block="featured-link"] img')
      .evaluateAll((imgs) =>
        imgs.map((img) => (img as HTMLElement).offsetLeft)
      );
    expect(starts).toEqual([0, 30, 60]);
    const box = await page
      .locator('[data-block="featured-link"] img')
      .first()
      .evaluate((img) => (img.parentElement as HTMLElement).offsetWidth);
    expect(box).toBe(100);
  });
});
