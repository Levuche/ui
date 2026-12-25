import { expect, test, type Page } from '@playwright/test';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { LinkCard } from '../src';

/*
 * A narrow Link card with a picture beside its words puts the picture above
 * them, so the words keep the card's width instead of a few letters a line
 * (#268). Drawn into the gallery page, which carries ui's styles.
 */

const PICTURE =
  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="16" height="9"/%3E';

const CARD = {
  href: 'https://example.com/cookbook',
  title: 'My new cookbook',
  detail: '60 recipes for slow mornings',
  image: PICTURE,
};

/** Draws `html` in a box `width` px wide on the page, and returns it. */
async function drawAt(page: Page, html: string, width: number) {
  await page.goto('/');
  await page.locator('[data-block="link-card"]').first().waitFor();
  await page.evaluate(
    ({ html, width }) => {
      const site = document.querySelector(
        '[data-block="link-card"]'
      )!.parentElement!;
      const box = document.createElement('div');
      box.id = 'narrow';
      box.style.width = `${width}px`;
      box.innerHTML = html;
      site.prepend(box);
    },
    { html, width }
  );
  return page.locator('#narrow [data-block="link-card"]');
}

/** How wide the words of a card are drawn, in px. */
const wordsWidth = (card: ReturnType<Page['locator']>) =>
  card
    .locator('a')
    .first()
    .evaluate((a) => {
      const words = [...a.children].find((c) =>
        c.textContent?.includes('cookbook')
      );
      return words ? words.getBoundingClientRect().width : 0;
    });

test('a narrow card puts its preview picture above its words', async ({
  page,
}) => {
  const card = await drawAt(
    page,
    renderToString(createElement(LinkCard, CARD)),
    220
  );
  // 10rem is about where a word starts to break.
  expect(await wordsWidth(card)).toBeGreaterThanOrEqual(150);
  const picture = card.locator('img').first();
  const words = card.getByText('My new cookbook');
  const pictureBox = (await picture.boundingBox())!;
  const wordsBox = (await words.boundingBox())!;
  expect(pictureBox.y + pictureBox.height).toBeLessThanOrEqual(wordsBox.y + 1);
});

test('a narrow card puts its own media above its words', async ({ page }) => {
  const html = renderToString(
    createElement(LinkCard, {
      ...CARD,
      image: null,
      media: { type: 'picture', src: PICTURE, place: 'end', size: 'lg' },
    })
  );
  const card = await drawAt(page, html, 220);
  expect(await wordsWidth(card)).toBeGreaterThanOrEqual(150);
});

test('a wide card keeps its picture beside its words', async ({ page }) => {
  const card = await drawAt(
    page,
    renderToString(createElement(LinkCard, CARD)),
    480
  );
  const picture = (await card.locator('img').first().boundingBox())!;
  const words = (await card.getByText('My new cookbook').boundingBox())!;
  expect(picture.x + picture.width).toBeLessThanOrEqual(words.x);
});
