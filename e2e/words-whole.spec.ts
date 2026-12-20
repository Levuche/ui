import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { Collection, CreatorTheme } from '../src';

/*
 * Words stay whole in a narrow card on a phone (app#1180). Every block's
 * base rule was `overflow-wrap: anywhere`, which split short words such as
 * "Instagra / m" in a two-up card's detail and let a grid squeeze an item
 * below one word's width. Now it's `break-word`: a word only splits when it
 * alone is wider than its line.
 */

test('the base rule keeps words whole unless one is wider than its line', () => {
  const css = readFileSync(
    new URL('../src/tokens.css', import.meta.url),
    'utf8'
  );
  // Every rule that lists [data-block] itself; only one sets overflow-wrap.
  const rules = [...css.matchAll(/([^{}]*)\{([^{}]*)\}/g)]
    .filter(([, selectors]) =>
      selectors
        .split(',')
        .some((selector) => selector.trim() === '[data-block]')
    )
    .map(([, , rule]) => rule)
    .filter((rule) => /overflow-wrap/.test(rule));
  expect(rules).toHaveLength(1);
  expect(rules[0]).toMatch(/overflow-wrap:\s*break-word/);
  expect(rules[0]).not.toMatch(/anywhere/);
});

const DETAILS = [
  'Instagram growth plan',
  'Business profile review',
  'Profile picture and bio',
  'Weekly reels calendar',
];

/** A two-up collection with details, `width` px wide, in the gallery. */
async function drawAt(page: Page, width: number) {
  const html = renderToString(
    createElement(
      CreatorTheme,
      { theme: { scheme: 'light' } },
      createElement(Collection, {
        title: 'Services',
        itemLayout: 'grid',
        perPhone: 2,
        items: DETAILS.map((detail, n) => ({
          title: `Plan ${n + 1}`,
          detail,
          price: { value: '₹500' },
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

/** Each word of each detail, and how many lines it's drawn on. */
const wordLines = (block: ReturnType<Page['locator']>) =>
  block.locator('[data-part="detail"]').evaluateAll((details) =>
    details.flatMap((detail) => {
      const text = detail.firstChild;
      if (!text || text.nodeType !== Node.TEXT_NODE) return [];
      const all = text.textContent ?? '';
      let at = 0;
      return all.split(/\s+/).map((word) => {
        const start = all.indexOf(word, at);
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
  test(`at ${width} px, two cards to a row, no detail word splits`, async ({
    page,
  }) => {
    const block = await drawAt(page, width);
    await expect(block).toBeVisible();
    const lines = await wordLines(block);
    expect(lines.map((l) => l.word)).toEqual(
      expect.arrayContaining(['Instagram', 'Business', 'Profile'])
    );
    for (const { word, lines: count } of lines)
      expect(count, `"${word}" is split`).toBe(1);
    // Nothing runs past the side of the page.
    const box = (await block.boundingBox())!;
    for (const card of await block.locator('[data-item-card]').all()) {
      const edge = (await card.boundingBox())!;
      expect(edge.x + edge.width).toBeLessThanOrEqual(box.x + width + 1);
    }
  });
}
