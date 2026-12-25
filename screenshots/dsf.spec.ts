import { expect, test } from '@playwright/test';

/* Temporary (#560): the shaped rows as drawn on denser screens. */
for (const scale of [1, 2, 2.625, 3])
  for (const mobile of [false, true])
    test(`dense ${scale} ${mobile}`, async ({ browser }) => {
      const context = await browser.newContext({
        deviceScaleFactor: scale,
        isMobile: mobile,
        hasTouch: mobile,
        viewport: { width: 390, height: 800 },
      });
      const page = await context.newPage();
      for (const id of ['edges', 'hard-shadow']) {
        await page.goto(
          `http://localhost:6007/iframe.html?id=system-row-and-button-looks--${id}&viewMode=story`
        );
        const row = page.locator('a[data-variant="row"]').first();
        await expect(row).toBeVisible();
        await page.waitForTimeout(800);
        console.log(
          scale,
          mobile,
          id,
          await row.evaluate((el) => getComputedStyle(el).filter)
        );
        await page.screenshot({
          path: `screenshots/__screenshots__/dense-${id}-${scale}-${mobile}.png`,
          clip: { x: 0, y: 0, width: 390, height: 260 },
          scale: 'device',
        });
      }
      await context.close();
    });
