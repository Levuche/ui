import { expect, test, type Page } from '@playwright/test';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { CreatorTheme, DiscountCode } from '../src';

/*
 * On a narrow card the Copy button goes under the code, so the words and
 * the code keep the card's whole width (ui#429). Before, the button held
 * its place beside them and the line got about 56 px on a 320 px phone:
 * "10% off the baking course until Sunday" broke into six lines.
 */

const DETAIL = '10% off the baking course until Sunday';

/** Draws the card `width` px wide in the gallery, as a page with a script. */
async function drawAt(
  page: Page,
  width: number,
  props: { code?: string; dir?: 'rtl' } = {}
) {
  const html = renderToString(
    createElement(
      CreatorTheme,
      { theme: { scheme: 'light' } },
      createElement(DiscountCode, {
        code: props.code ?? 'BAKE10',
        detail: DETAIL,
      })
    )
  );
  await page.goto('/');
  await page.evaluate(
    ({ html, width, dir }) => {
      const box = document.createElement('div');
      box.id = 'narrow';
      box.style.width = `${width}px`;
      if (dir) box.dir = dir;
      box.innerHTML = html;
      // The Copy button shows once the page runs a script; drawn here
      // without one, so show it as a live page would.
      box.querySelector('button')?.removeAttribute('hidden');
      document.body.prepend(box);
    },
    { html, width, dir: props.dir }
  );
  return page.locator('#narrow [data-block="discount-code"]');
}

/** How many lines an element's text is drawn on. */
const lines = (el: ReturnType<Page['locator']>) =>
  el.evaluate((node) => {
    const range = document.createRange();
    range.selectNodeContents(node);
    return new Set([...range.getClientRects()].map((r) => Math.round(r.top)))
      .size;
  });

async function boxes(block: ReturnType<Page['locator']>) {
  const card = (await block.boundingBox())!;
  const code = (await block.locator('[data-part="value"]').boundingBox())!;
  const button = (await block.getByRole('button').boundingBox())!;
  return { card, code, button };
}

for (const width of [288, 320]) {
  test(`at ${width} px the button sits under the code and the words keep the width`, async ({
    page,
  }) => {
    const block = await drawAt(page, width);
    await expect(
      block.getByRole('button', { name: 'Copy code' })
    ).toBeVisible();
    const { card, code, button } = await boxes(block);
    expect(button.y).toBeGreaterThanOrEqual(code.y + code.height - 1);
    expect(button.x + button.width).toBeLessThanOrEqual(
      card.x + card.width + 1
    );
    expect(
      await lines(block.locator('[data-part="detail"]'))
    ).toBeLessThanOrEqual(2);
    expect(await lines(block.locator('[data-part="value"]'))).toBe(1);
  });
}

test('a long code breaks only where it must, not letter by letter', async ({
  page,
}) => {
  const block = await drawAt(page, 288, { code: 'SPRINGBAKINGCOURSE2027' });
  expect(await lines(block.locator('[data-part="value"]'))).toBeLessThanOrEqual(
    2
  );
});

test('on a wide card the button stays beside the code', async ({ page }) => {
  const block = await drawAt(page, 560);
  const { code, button } = await boxes(block);
  // Same row: the button's middle is level with the words and code.
  expect(button.x).toBeGreaterThan(code.x + code.width - 1);
  expect(await lines(block.locator('[data-part="detail"]'))).toBe(1);
});

test('right to left, the narrow card starts the button on the right', async ({
  page,
}) => {
  const block = await drawAt(page, 288, { dir: 'rtl' });
  const { card, code, button } = await boxes(block);
  expect(button.y).toBeGreaterThanOrEqual(code.y + code.height - 1);
  expect(Math.round(button.x + button.width)).toBeGreaterThanOrEqual(
    Math.round(card.x + card.width) - 40
  );
});
