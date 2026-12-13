import { expect, test, type Page } from '@playwright/test';
import { expectNoA11yViolations } from './a11y';

/*
 * A player in a sheet in a real browser (ui#364): nothing loads from the
 * other site until the visitor opens the sheet, the player shows inside it,
 * and closing the sheet unloads the player, which stops it. The player's
 * site is answered by the test, so nothing leaves the machine.
 */

const PLAYER = 'https://www.youtube-nocookie.com/';

const playerFrames = (page: Page) =>
  page.frames().filter((frame) => frame.url().startsWith(PLAYER));

test('the player loads only when the sheet opens and unloads when it closes', async ({
  page,
}) => {
  const asked: string[] = [];
  await page.route(`${PLAYER}**`, (route) => {
    asked.push(route.request().url());
    return route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><title>Player</title><p>Playing</p>',
    });
  });
  await page.route('https://i.ytimg.com/**', (route) => route.abort());
  const response = await page.goto('/');
  expect(response?.status(), 'the gallery should load').toBe(200);

  const demo = page.getByTestId('panel-light').getByTestId('player-sheet');
  const sheet = page.getByRole('dialog', { name: 'The trailer' }).first();
  await expect(sheet).toBeHidden();
  // Every theme's panel has the demo; none of them loads the player yet.
  await page.waitForLoadState('networkidle');
  expect(asked).toEqual([]);
  expect(playerFrames(page)).toHaveLength(0);

  await demo.getByRole('button', { name: /Watch the trailer/ }).click();
  const open = page.locator('dialog[open]');
  await expect(open).toBeVisible();
  await expect.poll(() => asked.length).toBe(1);
  expect(asked[0]).toContain('/embed/M7lc1UVf-VE');
  await expect.poll(() => playerFrames(page).length).toBe(1);

  // The player fills the sheet's width at the video's shape.
  const player = open.locator('object');
  const box = await player.boundingBox();
  expect(box?.width ?? 0).toBeGreaterThan(200);
  expect((box?.width ?? 0) / (box?.height ?? 1)).toBeCloseTo(16 / 9, 1);
  await expectNoA11yViolations(page, 'dialog[open]');

  await page.keyboard.press('Escape');
  await expect(open).toHaveCount(0);
  // Closed, the player is gone: nothing keeps playing behind the page.
  await expect.poll(() => playerFrames(page).length).toBe(0);

  // Opening again starts it afresh.
  await demo.getByRole('button', { name: /Watch the trailer/ }).click();
  await expect.poll(() => playerFrames(page).length).toBe(1);
});
