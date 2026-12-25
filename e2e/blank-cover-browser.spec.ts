import { readFileSync, readdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  CreatorTheme,
  FaqList,
  InstagramPost,
  LinkEmbed,
  SectionHeading,
  SitePage,
  SpotifyEmbed,
  TikTokVideo,
  YouTubeVideo,
} from '../src';
import { expectNoA11yViolations } from './a11y';

/*
 * What a player with no cover says (app#1501), and Arabic words on a page
 * that reads left to right (app#1505), as drawn: in a real browser, on the
 * page a visitor gets (HTML and the stylesheet, no script).
 */

const CSS = readdirSync('gallery-dist/assets')
  .filter((file) => file.endsWith('.css'))
  .map((file) => readFileSync(`gallery-dist/assets/${file}`, 'utf8'))
  .join('\n');

const livePage = (
  scheme: 'light' | 'dark',
  ...blocks: ReturnType<typeof h>[]
) =>
  `<!doctype html><html lang="en"><head><title>A live page</title><style>${CSS}</style></head><body style="margin:0"><main>${renderToStaticMarkup(
    h(CreatorTheme, { theme: { scheme } }, h(SitePage, null, ...blocks))
  )}</main></body></html>`;

const TITLE =
  'The long way round and back, a song about the first rain of the year';

const PLAYERS = [
  h(SpotifyEmbed, {
    key: 'song',
    url: 'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC',
    title: TITLE,
  }),
  h(YouTubeVideo, {
    key: 'video',
    video: 'dQw4w9WgXcQ',
    title: TITLE,
    poster: null,
  }),
  h(TikTokVideo, {
    key: 'tiktok',
    url: 'https://www.tiktok.com/@chef/video/7212345678901234567',
    title: 'Donaudampfschifffahrtsgesellschaftskapitän',
  }),
  h(InstagramPost, {
    key: 'post',
    url: 'https://www.instagram.com/p/C1a2B3c4D5e/',
    title: TITLE,
  }),
  h(LinkEmbed, {
    key: 'twitch',
    url: 'https://www.twitch.tv/videos/2245678901',
    title: TITLE,
  }),
];

for (const scheme of ['light', 'dark'] as const)
  test(`${scheme}: a player with no cover says what it is, at every width`, async ({
    page,
  }) => {
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.setContent(livePage(scheme, ...PLAYERS));
      const blanks = page.locator('[data-blank-cover]:visible');
      await expect(blanks).toHaveCount(PLAYERS.length);
      const problems = await blanks.evaluateAll((all) =>
        all.flatMap((blank) => {
          const box = blank.getBoundingClientRect();
          const [button, words] = [...blank.firstElementChild!.children].map(
            (part) => part.getBoundingClientRect()
          );
          const found: string[] = [];
          if (!words || words.width < 40 || words.height < 16)
            found.push('no words');
          for (const part of [button, words])
            if (
              part &&
              (part.left < box.left - 1 ||
                part.right > box.right + 1 ||
                part.top < box.top - 1 ||
                part.bottom > box.bottom + 1)
            )
              found.push('outside the cover');
          if (
            button &&
            words &&
            words.left < button.right &&
            words.top < button.bottom
          )
            found.push('words under the button');
          return found.map((one) => `${blank.textContent}: ${one}`);
        })
      );
      expect(problems, `${width}`).toEqual([]);
    }
    await expectNoA11yViolations(page, 'main');
  });

test('a player too narrow for words keeps its button, whole', async ({
  page,
}) => {
  await page.setContent(
    `<!doctype html><html lang="en"><head><title>A tile</title><style>${CSS}</style></head><body><main style="width:140px">${renderToStaticMarkup(
      h(CreatorTheme, { theme: { scheme: 'light' } }, PLAYERS[1])
    )}</main></body></html>`
  );
  const parts = page.locator('[data-blank-cover]:visible > span > span');
  await expect(parts.nth(0)).toBeVisible();
  await expect(parts.nth(1)).toBeHidden();
  expect(await parts.nth(0).evaluate((el) => el.clientWidth)).toBe(64);
});

test('an Arabic heading, question and answer start from the same side on an English page (app#1505)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.setContent(
    livePage(
      'light',
      h(SectionHeading, { key: 'title', title: 'أسئلة', detail: 'قبل الطلب' }),
      h(FaqList, {
        key: 'faq',
        items: [
          { question: 'كيف أطلب؟', answer: 'اكتب لي.', open: true },
          { question: 'How?', answer: 'Write.', open: true },
        ],
      })
    )
  );
  /** The gap from the words to each side of the box they're in. */
  const gaps = (selector: string, box: string) =>
    page.locator(selector).evaluateAll((all, box) => {
      return all.map((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const words = range.getBoundingClientRect();
        const around = el.closest(box)!.getBoundingClientRect();
        return words.left - around.left > around.right - words.right
          ? 'right'
          : 'left';
      });
    }, box);
  const heading = '[data-block="section-heading"]';
  expect(await gaps(`${heading} [data-part="title"]`, heading)).toEqual([
    'right',
  ]);
  expect(await gaps(`${heading} [data-part="detail"]`, heading)).toEqual([
    'right',
  ]);
  expect(await gaps('details [data-part="title"]', 'details')).toEqual([
    'right',
    'left',
  ]);
  expect(await gaps('details [data-part="text"] p', 'details')).toEqual([
    'right',
    'left',
  ]);
});
