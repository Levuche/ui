import { expect, test, type Locator, type Page } from '@playwright/test';
import { expectNoA11yViolations } from './a11y';

/*
 * Sheets and pop-ups (C6) in a real browser, through the gallery: a card
 * opens a sheet and a card's button a pop-up, with no script of their own.
 * Real key presses, since only those reach the browser's own dialog.
 */

const THEMES = ['light', 'dark', 'custom'] as const;

const demo = (page: Page, id: string) =>
  page.getByTestId(`panel-${id}`).getByTestId('overlays');

/** Whether focus is inside `dialog`, or on nothing (the browser's own bar). */
const focusStaysIn = (dialog: Locator) =>
  dialog.evaluate(
    (el) =>
      el.contains(document.activeElement) ||
      document.activeElement === document.body ||
      document.activeElement === null
  );

test.beforeEach(async ({ page }) => {
  const response = await page.goto('/');
  expect(response?.status(), 'the gallery should load').toBe(200);
});

for (const id of THEMES) {
  test.describe(`${id} theme`, () => {
    test('a card opens a sheet that keeps focus in and closes on Escape', async ({
      page,
    }) => {
      const card = demo(page, id).getByRole('button', {
        name: /Guides from \$12/,
      });
      await expect(card).toHaveAttribute('aria-haspopup', 'dialog');
      const sheet = page.getByRole('dialog', { name: 'Pick your guide' });
      await expect(sheet).toBeHidden();
      await card.click();
      await expect(sheet).toBeVisible();
      await expect(sheet).toHaveAccessibleDescription(
        'Each one is a PDF you keep.'
      );
      expect(await sheet.evaluate((el) => el.matches(':modal'))).toBe(true);
      expect(
        await sheet.evaluate((el) => el.contains(document.activeElement))
      ).toBe(true);
      // The page behind can't scroll, and Tab never leaves the sheet.
      expect(
        await page.evaluate(
          () => getComputedStyle(document.documentElement).overflow
        )
      ).toBe('hidden');
      for (let press = 0; press < 6; press++) {
        await page.keyboard.press('Tab');
        expect(await focusStaysIn(sheet), `Tab ${press + 1}`).toBe(true);
      }
      await expect(sheet.getByRole('link')).toHaveCount(2);
      await expectNoA11yViolations(page, 'dialog[open]');
      await page.keyboard.press('Escape');
      await expect(sheet).toBeHidden();
      await expect(card).toBeFocused();
    });

    test('a card’s button opens a pop-up that its close button closes', async ({
      page,
    }) => {
      const button = demo(page, id).getByRole('button', { name: 'Book now' });
      await button.click();
      // No heading of its own: the button's words name it.
      const popup = page.getByRole('dialog', { name: 'Book now' });
      await expect(popup).toBeVisible();
      await expect(popup).toContainText('Pick a time');
      await popup.getByRole('button', { name: 'Close' }).click();
      await expect(popup).toBeHidden();
      await expect(button).toBeFocused();
      // It opens again, and a press outside it closes it.
      await button.click();
      await expect(popup).toBeVisible();
      await page.mouse.click(4, 4);
      await expect(popup).toBeHidden();
    });

    test('it takes the page’s colours', async ({ page }) => {
      const panel = page.getByTestId(`panel-${id}`);
      await demo(page, id).getByRole('button', { name: 'Book now' }).click();
      const popup = page.getByRole('dialog', { name: 'Book now' });
      await expect(popup).toBeVisible();
      expect(await popup.evaluate((el) => getComputedStyle(el).color)).toBe(
        await panel.evaluate((el) => getComputedStyle(el).color)
      );
    });
  });
}

test('it opens without moving for a visitor who asks for less motion', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await demo(page, 'light')
    .getByRole('button', { name: /Guides from \$12/ })
    .click();
  const sheet = page.getByRole('dialog', { name: 'Pick your guide' });
  await expect(sheet).toBeVisible();
  expect(await sheet.evaluate((el) => getComputedStyle(el).animationName)).toBe(
    'none'
  );
});
