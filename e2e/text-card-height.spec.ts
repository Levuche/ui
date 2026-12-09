import { readFileSync, readdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ActionCard, CreatorTheme, FeaturedLink, LinkCard } from '../src';

/*
 * Text-only cards (ui#301): a card with no picture is as tall as its
 * words, with no empty band under them, never shorter than a tap target
 * and never clipping letters; a card with a picture keeps its height.
 */

const CSS = readdirSync('gallery-dist/assets')
  .filter((file) => file.endsWith('.css'))
  .map((file) => readFileSync(`gallery-dist/assets/${file}`, 'utf8'))
  .join('\n');

async function show(page: Page, element: ReturnType<typeof createElement>) {
  await page.setContent(
    `<!doctype html><html><head><style>${CSS}</style></head><body style="margin:0;width:390px">${renderToStaticMarkup(
      createElement(CreatorTheme, { theme: { scheme: 'light' } }, element)
    )}</body></html>`
  );
}

/** The space between the words' last line and the link's bottom edge. */
const spaceUnder = (page: Page, words: string) =>
  page.evaluate((text) => {
    const span = [...document.querySelectorAll('[data-edit="title"]')].find(
      (el) => el.textContent === text
    )!;
    const link = span.closest('a')!;
    return (
      link.getBoundingClientRect().bottom - span.getBoundingClientRect().bottom
    );
  }, words);

const PICTURE = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#c2410c"/></svg>'
)}`;

test.describe('in a browser', () => {
  test('a link card with only words has no band under them', async ({
    page,
    isMobile,
  }) => {
    await show(
      page,
      createElement(LinkCard, {
        href: 'https://example.com',
        title: 'My presets',
        look: 'text',
        arrow: false,
      } as never)
    );
    const link = page.locator('[data-block="link-card"] a').first();
    const height = (await link.boundingBox())!.height;
    // One line of words and the 12 px padding, at least a tap target.
    expect(height).toBeGreaterThanOrEqual(isMobile ? 48 : 44);
    expect(height).toBeLessThan(56);
    expect(await spaceUnder(page, 'My presets')).toBeLessThanOrEqual(13);
  });

  test('with its arrow, the words sit in the middle, not over a band', async ({
    page,
  }) => {
    await show(
      page,
      createElement(LinkCard, {
        href: 'https://example.com',
        title: 'My presets',
        look: 'text',
      } as never)
    );
    // The 32 px arrow sets the height here, and the words are centred on it.
    const [above, under] = await page.evaluate(() => {
      const span = document.querySelector('[data-edit="title"]')!;
      const link = span.closest('a')!.getBoundingClientRect();
      const words = span.getBoundingClientRect();
      return [words.top - link.top, link.bottom - words.bottom];
    });
    expect(Math.abs(above - under)).toBeLessThanOrEqual(1);
  });

  test('no letters are clipped, at any text size', async ({ page }) => {
    for (const root of ['16px', '24px', '32px']) {
      await show(
        page,
        createElement(LinkCard, {
          href: 'https://example.com',
          title: 'Gypsy jig, quay',
          look: 'text',
        } as never)
      );
      await page.evaluate((size) => {
        document.documentElement.style.fontSize = size;
      }, root);
      const clipped = await page
        .locator('[data-block="link-card"] [data-edit="title"]')
        .evaluate((el) => {
          const link = el.closest('a')!;
          const words = el.getBoundingClientRect();
          const box = link.getBoundingClientRect();
          return words.top < box.top || words.bottom > box.bottom;
        });
      expect(clipped, root).toBe(false);
    }
  });

  test('a card with a picture keeps today’s height', async ({ page }) => {
    await show(
      page,
      createElement(LinkCard, {
        href: 'https://example.com',
        title: 'My presets',
        image: PICTURE,
      } as never)
    );
    const link = page.locator('[data-block="link-card"] a').first();
    expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(56);
  });

  test('featured links and action cards add no space under their words', async ({
    page,
  }) => {
    await show(
      page,
      createElement(
        'div',
        null,
        createElement(FeaturedLink, {
          href: 'https://example.com',
          title: 'Featured words',
        } as never),
        createElement(ActionCard, {
          href: 'https://example.com',
          title: 'Action words',
          buttonLabel: 'Go',
        } as never)
      )
    );
    for (const name of ['featured-link', 'action-card']) {
      const gap = await page.evaluate((block) => {
        const card = document.querySelector(`[data-block="${block}"]`)!;
        const last = [...card.querySelectorAll('*')].map(
          (el) => el.getBoundingClientRect().bottom
        );
        return card.getBoundingClientRect().bottom - Math.max(...last);
      }, name);
      // Only the card's own padding (at most 1.25 rem) is under the last part.
      expect(gap, name).toBeLessThanOrEqual(21);
    }
  });
});
