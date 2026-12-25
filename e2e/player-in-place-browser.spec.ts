import { readFileSync, readdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CreatorTheme, SitePage, SpotifyEmbed, YouTubeVideo } from '../src';
import { expectNoA11yViolations } from './a11y';

/*
 * A player placed straight on a live page, in a real browser (ui#495). The
 * page is drawn as a live levuche.page is: plain HTML with the stylesheet
 * and no script. Nothing loads from the other site until the visitor
 * presses the cover; then the player takes the cover's place. The player's
 * site is answered by the test, so nothing leaves the machine.
 * player-sheet.spec.ts and no-script.spec.ts check the HTML itself.
 */

const CSS = readdirSync('gallery-dist/assets')
  .filter((file) => file.endsWith('.css'))
  .map((file) => readFileSync(`gallery-dist/assets/${file}`, 'utf8'))
  .join('\n');

const YOUTUBE = 'https://www.youtube-nocookie.com/';
const SPOTIFY = 'https://open.spotify.com/';

const livePage = () =>
  `<!doctype html><html lang="en"><head><title>A live page</title><style>${CSS}</style></head><body style="margin:0"><main>${renderToStaticMarkup(
    h(
      CreatorTheme,
      { theme: { scheme: 'light' } },
      h(
        SitePage,
        null,
        h(YouTubeVideo, {
          video: 'https://www.youtube.com/watch?v=M7lc1UVf-VE',
          title: 'How tea came to India',
          poster: null,
        }),
        h(SpotifyEmbed, {
          url: 'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC',
          title: 'Chai at dawn',
        })
      )
    )
  )}</main></body></html>`;

/** Answers the players' sites, and keeps what was asked of them. */
async function answerPlayers(page: Page) {
  const asked: string[] = [];
  for (const site of [YOUTUBE, SPOTIFY]) {
    await page.route(`${site}**`, (route) => {
      asked.push(route.request().url());
      return route.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><title>Player</title><p>Playing</p>',
      });
    });
  }
  return asked;
}

test.describe('with no script, as on a live page', () => {
  test.use({ javaScriptEnabled: false });

  test('a press on the cover plays the video in place, and nothing loads before it', async ({
    page,
  }) => {
    const asked = await answerPlayers(page);
    await page.setContent(livePage());
    // The page wrote no script of its own either.
    expect(await page.locator('script').count()).toBe(0);

    const video = page.locator('details[data-player="in-place"]').first();
    const cover = video.locator('summary');
    const player = video.locator('object');
    await expect(cover).toBeVisible();
    await expect(cover).toHaveAccessibleName(
      'Play: How tea came to India, YouTube'
    );
    await expect(player).toBeHidden();
    const before = await video.boundingBox();
    await page.waitForLoadState('networkidle');
    expect(asked).toEqual([]);
    expect(page.frames()).toHaveLength(1);

    await cover.click();
    await expect(video).toHaveAttribute('open', '');
    await expect(player).toBeVisible();
    await expect(cover).toBeHidden();
    await expect.poll(() => asked.length).toBe(1);
    expect(asked[0]).toContain(`${YOUTUBE}embed/M7lc1UVf-VE`);
    await expect
      .poll(
        () =>
          page.frames().filter((frame) => frame.url().startsWith(YOUTUBE))
            .length
      )
      .toBe(1);

    // The player fills the place the cover had: same box, the video's shape.
    const box = await player.boundingBox();
    expect(box?.width ?? 0).toBeGreaterThan(200);
    expect((box?.width ?? 0) / (box?.height ?? 1)).toBeCloseTo(16 / 9, 1);
    expect(box?.width).toBeCloseTo(before?.width ?? 0, 0);
    expect(box?.height).toBeCloseTo(before?.height ?? 0, 0);
    // The other player on the page is still waiting for its own press.
    expect(asked.some((url) => url.startsWith(SPOTIFY))).toBe(false);
  });

  test('the keyboard opens a music player in place too', async ({ page }) => {
    const asked = await answerPlayers(page);
    await page.setContent(livePage());
    const music = page.locator('details[data-player="in-place"]').nth(1);
    const before = await music.boundingBox();
    await music.locator('summary').focus();
    await page.keyboard.press('Enter');
    await expect(music.locator('object')).toBeVisible();
    await expect.poll(() => asked.length).toBe(1);
    expect(asked[0]).toContain(`${SPOTIFY}embed/track/4uLU6hMCjMI75M1A2tKUQC`);
    // A music player keeps its own height: opening it moves nothing below.
    const after = await music.boundingBox();
    expect(after?.height).toBeCloseTo(before?.height ?? 0, 0);
  });
});

test('the waiting cover and the open player have no serious accessibility problems', async ({
  page,
}) => {
  // Script is on here only for the check itself; the page still has none.
  await answerPlayers(page);
  await page.setContent(livePage());
  await expectNoA11yViolations(page, 'main');
  await page.locator('summary').first().click();
  await expect(page.locator('object').first()).toBeVisible();
  await expectNoA11yViolations(page, 'main');
});
