import { readFileSync, readdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CreatorTheme, ImageCarousel, MapCard, SitePage } from '../src';
import { Countdown } from '../src/organisms/countdown';
import { LocalTime } from '../src/organisms/local-time';

/*
 * What a live page does with no script, in a real browser: plain HTML with
 * the stylesheet, as levuche.page sends it. The style sheet moves a clock's
 * numbers (ticking-number.tsx), from how old the page says it is; a carousel
 * has the browser's own arrows; a map with no picture has a drawn one.
 */

const CSS = readdirSync('gallery-dist/assets')
  .filter((file) => file.endsWith('.css'))
  .map((file) => readFileSync(`gallery-dist/assets/${file}`, 'utf8'))
  .join('\n');

const PICTURE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='9'/%3E";

/** 21:05:30 in Mumbai. */
const DRAWN = Date.UTC(2026, 11, 28, 15, 35, 30);

/** A live page opened `age` seconds after it was made. */
const livePage = (age: number) =>
  `<!doctype html><html lang="en" style="--page-age:${age}"><head><title>A live page</title><style>${CSS}</style></head><body style="margin:0"><main>${renderToStaticMarkup(
    h(
      CreatorTheme,
      { theme: { scheme: 'light' } },
      h(
        SitePage,
        null,
        h(Countdown, {
          title: 'Doors open',
          // Two days, three hours, four minutes and five seconds on.
          to: new Date(
            DRAWN + ((2 * 24 + 3) * 3600 + 4 * 60 + 5) * 1000 + 500
          ).toISOString(),
          drawnAt: DRAWN,
        }),
        h(LocalTime, {
          city: 'mumbai',
          locale: 'en-US',
          drawnAt: DRAWN,
        }),
        h(ImageCarousel, {
          label: 'Our shop',
          slides: ['One', 'Two', 'Three'].map((alt) => ({ src: PICTURE, alt })),
        }),
        h(MapCard, { place: 'Our kitchen', lat: 45.5, lng: -122.6 })
      )
    )
  )}</main></body></html>`;

/** The numbers a clock shows now, as the browser worked them out. */
const numbers = (page: Page, block: string) =>
  page
    .locator(`[data-block="${block}"] [data-clock-number]`)
    .evaluateAll((all) =>
      all.map((one) => Number(getComputedStyle(one).getPropertyValue('--tick')))
    );

test.describe('with no script, as on a live page', () => {
  test.use({ javaScriptEnabled: false });

  test('a countdown counts, from however old the page is', async ({ page }) => {
    await page.setContent(livePage(0));
    const first = await numbers(page, 'countdown');
    expect(first.slice(0, 3)).toEqual([2, 3, 4]);
    // It moves by itself.
    await expect
      .poll(async () => (await numbers(page, 'countdown'))[3])
      .not.toBe(first[3]);
    // Kept for ten minutes, then sent.
    await page.setContent(livePage(600));
    expect((await numbers(page, 'countdown')).slice(0, 3)).toEqual([2, 2, 54]);
    // Long over: nothing left, and it stays there.
    await page.setContent(livePage(10 * 86_400));
    expect(await numbers(page, 'countdown')).toEqual([0, 0, 0, 0]);
  });

  test('local time shows the time there now', async ({ page }) => {
    const half = (word: string) =>
      page
        .locator('[data-block="local-time"] [data-css-clock]')
        .getByText(word, { exact: true });
    await page.setContent(livePage(0));
    expect(await numbers(page, 'local-time')).toEqual([9, 5]);
    await expect(half('PM')).toBeVisible();
    await expect(half('AM')).toBeHidden();
    await page.setContent(livePage(600));
    expect(await numbers(page, 'local-time')).toEqual([9, 15]);
    // Past midnight.
    await page.setContent(livePage(3 * 3600));
    expect(await numbers(page, 'local-time')).toEqual([12, 5]);
    await expect(half('AM')).toBeVisible();
    await expect(half('PM')).toBeHidden();
  });

  test('a carousel steps with the browser’s own arrows', async ({ page }) => {
    await page.setContent(livePage(0));
    const track = page.locator('[data-css-arrows]');
    await track.scrollIntoViewIfNeeded();
    const box = (await track.boundingBox())!;
    // The next arrow: 44 px wide, 8 px in from the end, half way down.
    await page.mouse.click(box.x + box.width - 30, box.y + box.height / 2);
    await expect
      .poll(() => track.evaluate((el) => Math.round(el.scrollLeft)))
      .toBe(Math.round(box.width));
  });

  test('a map with no picture has a drawn one behind its button', async ({
    page,
  }) => {
    await page.setContent(livePage(0));
    await expect(
      page.locator('[data-block="map-card"] [data-map-drawing]')
    ).toBeVisible();
  });
});
