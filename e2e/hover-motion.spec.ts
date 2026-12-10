import { expect, test, type Page } from '@playwright/test';

/*
 * Hover in a real browser, through the gallery (gallery/): a link rises under
 * the pointer, and stays still for a visitor who asks for less motion. Only
 * where a pointer can hover, so not on the touch screens.
 */

test.skip(({ hasTouch }) => hasTouch, 'touch screens have no hover');

const tile = (page: Page) =>
  page
    .getByTestId('panel-light')
    .getByRole('navigation', { name: 'Desi Origins links' })
    .getByRole('link', { name: 'Instagram' });

test('a link rises a little under the pointer', async ({ page }) => {
  await page.goto('/');
  const link = tile(page);
  await link.hover();
  await expect
    .poll(() => link.evaluate((el) => getComputedStyle(el).translate))
    .toBe('0px -2px');
});

test('nothing moves for a visitor who asks for less motion', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const link = tile(page);
  await link.hover();
  // The hover state still applies; only the movement goes.
  await expect
    .poll(() => link.evaluate((el) => getComputedStyle(el, '::after').opacity))
    .toBe('1');
  expect(await link.evaluate((el) => getComputedStyle(el).translate)).toBe(
    'none'
  );
  await page.mouse.down();
  expect(await link.evaluate((el) => getComputedStyle(el).scale)).toBe('none');
  // Let go away from the link, so it isn't followed.
  await page.mouse.move(0, 0);
  await page.mouse.up();
});

/* Tap and per-part hovers (ui#318), shown with the editor's preview marks. */

const parts = (page: Page, id: string) =>
  page.getByTestId('panel-light').getByTestId('hover-parts').getByTestId(id);

const vars = (el: import('@playwright/test').Locator) =>
  el.evaluate((node) => {
    const style = getComputedStyle(node);
    return {
      tint: style.getPropertyValue('--block-hover-tint').trim(),
      y: style.getPropertyValue('--block-hover-y').trim(),
      line: style.getPropertyValue('--block-hover-line').trim(),
    };
  });

test('rows take their own hover, and a button its own (ui#318)', async ({
  page,
}) => {
  await page.goto('/');
  const row = parts(page, 'hover-rows').getByRole('link', {
    name: 'Portfolio',
  });
  expect((await vars(row)).tint).toBe('8%');
  expect((await vars(row)).y).toBe('0px');
  const button = parts(page, 'hover-button').locator('[data-part="button"]');
  expect((await vars(button)).line).toBe('2px');
  // A button with no choice of its own keeps its look: no line, as the
  // page's own 0px reaches it.
  const plain = page
    .locator(
      '[data-block="action-card"]:not([data-button-hover]) [data-part="button"]'
    )
    .first();
  expect((await vars(plain)).line).toBe('0px');
});

test('a tap presses down, and a still section stays still (ui#318)', async ({
  page,
}) => {
  await page.goto('/');
  const row = parts(page, 'hover-rows').getByRole('link', { name: 'Shop' });
  await row.evaluate((el) => el.setAttribute('data-hover-preview', 'press'));
  await expect
    .poll(() => row.evaluate((el) => getComputedStyle(el).scale))
    .toBe('0.96');
  const still = parts(page, 'hover-still').getByRole('link', {
    name: 'Newsletter',
  });
  await still.evaluate((el) => el.setAttribute('data-hover-preview', 'press'));
  await expect
    .poll(() => still.evaluate((el) => getComputedStyle(el).scale))
    .toBe('1');
  // The keyboard ring still shows with every effect.
  await row.evaluate((el) => el.removeAttribute('data-hover-preview'));
  await row.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  expect(await row.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe(
    'solid'
  );
});
