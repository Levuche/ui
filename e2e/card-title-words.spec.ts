import { expect, test, type Page } from '@playwright/test';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { Collection, CreatorTheme } from '../src';
import { cardTitleCss } from '../src/organisms/collection';

/*
 * A collection's card titles keep their words whole on a phone, even at a
 * large title size in a two-up grid (ui#361). Before, `overflow-wrap:
 * anywhere` let a title be squeezed until "coordination" or "Nachtblume"
 * split in the middle.
 */

const TITLES = [
  'Nachtblume',
  'Three-video bundle',
  'Pocket to-do',
  'coordination',
];

test('a title at 24 px or less keeps its size as given', () => {
  expect(cardTitleCss({ size: 18 })?.fontSize).toBe('1.125rem');
  expect(cardTitleCss({ size: 21 })?.fontSize).toBe('1.3125rem');
  expect(cardTitleCss({ size: 24 })?.fontSize).toBe('1.5rem');
  expect(cardTitleCss(undefined)).toBeUndefined();
  expect(cardTitleCss({ weight: '700' })?.fontSize).toBeUndefined();
});

test('a larger title shrinks with a narrow card, never below 18 px', () => {
  const size = cardTitleCss({ size: 26 })?.fontSize;
  expect(size).toBe(
    'min(1.625rem, max(1.125rem, calc(100cqi / var(--items-n, 1) / 9)))'
  );
});

/** Draws the collection on its own page, `width` px wide, in the gallery. */
async function drawAt(page: Page, width: number, perComputer?: 2) {
  const html = renderToString(
    createElement(
      CreatorTheme,
      { theme: { scheme: 'light' } },
      createElement(Collection, {
        title: 'Shop',
        itemLayout: 'grid',
        perPhone: 2,
        ...(perComputer ? { perTablet: perComputer, perComputer } : {}),
        titleStyle: { size: 26 },
        items: TITLES.map((title, n) => ({
          title,
          price: { value: '₹500' },
          href: `#item-${n}`,
        })),
      })
    )
  );
  await page.goto('/');
  await page.evaluate(
    ({ html, width }) => {
      const box = document.createElement('div');
      box.id = 'narrow';
      box.style.width = `${width}px`;
      box.innerHTML = html;
      document.body.prepend(box);
    },
    { html, width }
  );
  return page.locator('#narrow [data-block="collection"]');
}

/** Each word of each title, and how many lines it's drawn on. */
const wordLines = (block: ReturnType<Page['locator']>) =>
  block.locator('[data-part="title"]').evaluateAll((titles) =>
    titles.flatMap((title) => {
      const text = title.firstChild;
      if (!text || text.nodeType !== Node.TEXT_NODE) return [];
      const words = (text.textContent ?? '').split(/[\s-]+/);
      let at = 0;
      return words.map((word) => {
        const start = (text.textContent ?? '').indexOf(word, at);
        at = start + word.length;
        const range = document.createRange();
        range.setStart(text, start);
        range.setEnd(text, at);
        const tops = new Set(
          [...range.getClientRects()].map((r) => Math.round(r.top))
        );
        return { word, lines: tops.size };
      });
    })
  );

for (const width of [320, 360, 390]) {
  test(`at ${width} px, two cards to a row, no title word splits`, async ({
    page,
  }) => {
    const block = await drawAt(page, width);
    await expect(block).toBeVisible();
    const lines = await wordLines(block);
    expect(lines.map((l) => l.word)).toEqual(
      expect.arrayContaining(['Nachtblume', 'coordination'])
    );
    for (const { word, lines: count } of lines) {
      expect(count, `"${word}" is split`).toBe(1);
    }
    // The cards still sit two to a row, inside the page.
    const cards = block.locator('[data-item-card]');
    const first = await cards.nth(0).boundingBox();
    const second = await cards.nth(1).boundingBox();
    expect(Math.round(first?.y ?? 0)).toBe(Math.round(second?.y ?? 1));
    expect((second?.x ?? 0) + (second?.width ?? 0)).toBeLessThanOrEqual(
      (await block.boundingBox())!.x + width + 1
    );
  });
}

test('a wide card keeps the title size it was given', async ({ page }) => {
  // Two cards to a row on a computer: each one is over 500 px wide.
  const block = await drawAt(page, 1100, 2);
  const size = await block
    .locator('[data-item-card] [data-part="title"]')
    .first()
    .evaluate((el) => getComputedStyle(el).fontSize);
  expect(size).toBe('26px');
});
