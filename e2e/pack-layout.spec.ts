import { expect, test, type Locator, type Page } from '@playwright/test';
import { createElement, type ReactNode } from 'react';
import { renderToString } from 'react-dom/server';
import {
  ActionCard,
  CreatorTheme,
  FeaturedPack,
  PackRow,
  SiteGrid,
  type ItemSell,
} from '../src';
import type { PageLayouts } from '../src/system/grid';

/*
 * Product in a list and Featured product on narrow and wide screens
 * (ui#514). A long pay-what-you-want price used to hold its whole width
 * beside the title, so the title got a few pixels and broke a letter a
 * line, and the price was cut. A Featured product beside a taller section
 * stretched to its height, with an empty box under its button.
 */

const TITLE = 'Pay what you want test';
const PRICE = 'Pay what you want, from $1';
const SELL: ItemSell = { itemId: 'kit', variantId: 'v1', priceId: 'p1' };

/** Draws `node` in a box `width` px wide in the gallery. */
async function drawAt(page: Page, width: number, node: ReactNode) {
  const html = renderToString(
    createElement(CreatorTheme, { theme: { scheme: 'light' } }, node)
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
  return page.locator('#narrow');
}

/** How many lines an element's text is drawn on. */
const lines = (el: Locator) =>
  el.evaluate((node) => {
    const range = document.createRange();
    range.selectNodeContents(node);
    return new Set([...range.getClientRects()].map((r) => Math.round(r.top)))
      .size;
  });

/** The widest a word of the title is drawn, in letters on one line. */
const wordsWhole = (el: Locator) =>
  el.evaluate((node) => {
    const text = node.textContent ?? '';
    const range = document.createRange();
    const textNode = node.firstChild!;
    // Every word's letters sit on one line.
    let start = 0;
    for (const word of text.split(' ')) {
      range.setStart(textNode, start);
      range.setEnd(textNode, start + word.length);
      const tops = new Set(
        [...range.getClientRects()].map((r) => Math.round(r.top))
      );
      if (tops.size > 1) return false;
      start += word.length + 1;
    }
    return true;
  });

// A 320 and a 390 px phone leave a card about 256 and 326 px; the editor's
// phone preview can be narrower still.
for (const width of [224, 256, 288, 326]) {
  for (const selling of [true, false]) {
    test(`Product in a list ${width} px wide${selling ? ', selling' : ''}: whole words, the whole price`, async ({
      page,
    }) => {
      const box = await drawAt(
        page,
        width,
        createElement(PackRow, {
          title: TITLE,
          detail: 'A download',
          price: PRICE,
          ...(selling
            ? { sell: SELL, buyHref: '/buy/b1' }
            : { href: 'https://example.com/kit' }),
        })
      );
      const block = box.locator('[data-block="pack-row"]');
      const card = (await block.boundingBox())!;
      const title = block.locator('[data-part="title"]');
      const price = block.locator('[data-part="price"]');

      // The title keeps room for whole words: never a letter a line.
      expect((await title.boundingBox())!.width).toBeGreaterThanOrEqual(90);
      expect(await wordsWhole(title)).toBe(true);
      expect(await lines(title)).toBeLessThanOrEqual(3);

      // The price wraps between its words and stays inside the card.
      const priceBox = (await price.boundingBox())!;
      expect(priceBox.x).toBeGreaterThanOrEqual(card.x - 1);
      expect(priceBox.x + priceBox.width).toBeLessThanOrEqual(
        card.x + card.width + 1
      );
      expect(
        await price.evaluate((node) => node.scrollWidth <= node.clientWidth + 1)
      ).toBe(true);
      await expect(price).toHaveText(PRICE);

      if (selling) {
        const buy = block.getByRole('link', { name: 'Buy' });
        const button = (await buy.boundingBox())!;
        expect(button.height).toBeGreaterThanOrEqual(40);
        expect(button.x + button.width).toBeLessThanOrEqual(
          card.x + card.width + 1
        );
      }
    });
  }
}

test('Product in a list on a wide card keeps the price beside the title', async ({
  page,
}) => {
  const box = await drawAt(
    page,
    560,
    createElement(PackRow, { title: TITLE, price: PRICE })
  );
  const block = box.locator('[data-block="pack-row"]');
  const title = (await block.locator('[data-part="title"]').boundingBox())!;
  const price = (await block.locator('[data-part="price"]').boundingBox())!;
  expect(price.x).toBeGreaterThan(title.x + title.width - 1);
  expect(await lines(block.locator('[data-part="title"]'))).toBe(1);
});

test('a short price stays on one line', async ({ page }) => {
  const box = await drawAt(
    page,
    224,
    createElement(PackRow, { title: TITLE, price: '₹1,499', was: '₹2,499' })
  );
  const value = box.locator('[data-part="price"] .font-bold');
  expect(await lines(value)).toBe(1);
  expect(await value.getAttribute('data-price-words')).toBeNull();
});

/** Two sections side by side on a computer, the second much taller. */
const besideTall = (first: ReactNode) => {
  const layouts: PageLayouts = {
    desktop: [
      { i: 'first', x: 0, y: 0, w: 5, h: 7 },
      { i: 'tall', x: 5, y: 0, w: 5, h: 7 },
    ],
  };
  return createElement(SiteGrid, {
    layouts,
    blocks: [
      { id: 'first', kind: 'card', children: first },
      {
        id: 'tall',
        kind: 'card',
        children: createElement('div', {
          'data-tall': '',
          style: { height: 900 },
        }),
      },
    ],
  });
};

test('a Featured product keeps its own height beside a taller section', async ({
  page,
}) => {
  const box = await drawAt(
    page,
    1200,
    besideTall(
      createElement(FeaturedPack, {
        title: 'Origins reel pack',
        price: '$12',
        href: 'https://example.com/checkout',
      })
    )
  );
  const card = (await box
    .locator('[data-block="featured-pack"]')
    .boundingBox())!;
  const tall = (await box.locator('[data-tall]').boundingBox())!;
  expect(Math.abs(card.y - tall.y)).toBeLessThanOrEqual(1);
  expect(card.height).toBeLessThan(tall.height / 2);
  // Nothing under the button: the card ends just below it.
  const button = (await box
    .locator('[data-block="featured-pack"] [data-part="button"]')
    .first()
    .boundingBox())!;
  expect(card.y + card.height - (button.y + button.height)).toBeLessThan(80);
});

test('other cards beside a taller section still line up with it', async ({
  page,
}) => {
  const box = await drawAt(
    page,
    1200,
    besideTall(
      createElement(ActionCard, {
        title: 'Book a call',
        buttonLabel: 'Book',
        href: 'https://example.com/call',
      })
    )
  );
  const card = (await box.locator('[data-block="action-card"]').boundingBox())!;
  const tall = (await box.locator('[data-tall]').boundingBox())!;
  expect(Math.abs(card.height - tall.height)).toBeLessThanOrEqual(1);
});
