import { expect, test, type Page } from '@playwright/test';
import { SITE_LOOKS } from '../src/system/looks';

/*
 * A page with scheme 'auto' in a real browser, through the gallery
 * (gallery/): it shows the light version on a device set to light and the
 * dark version on one set to dark, with no script and no reload.
 */

const { light, dark } = SITE_LOOKS.clean.versions;

const pageColors = (page: Page) =>
  page.getByTestId('panel-auto').evaluate((el) => {
    const style = getComputedStyle(el);
    return {
      bg: style.getPropertyValue('--site-bg').trim(),
      accent: style.getPropertyValue('--site-accent').trim(),
      scheme: style.colorScheme,
      background: style.backgroundColor,
    };
  });

test('a device set to light sees the light version', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await expect(page.getByTestId('panel-auto')).toHaveAttribute(
    'data-site',
    'auto'
  );
  expect(await pageColors(page)).toEqual({
    bg: light.bg,
    accent: light.accent,
    scheme: 'light',
    background: 'rgb(255, 255, 255)',
  });
});

test('a device set to dark sees the dark version', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  expect(await pageColors(page)).toMatchObject({
    bg: dark.bg,
    accent: dark.accent,
    scheme: 'dark',
    background: 'rgb(11, 17, 32)',
  });
  // It follows the device as it changes, with no reload.
  await page.emulateMedia({ colorScheme: 'light' });
  await expect.poll(async () => (await pageColors(page)).bg).toBe(light.bg);
  // The other panels keep their own scheme. (The built CSS may write the
  // colour short, so compare the colour drawn.)
  await page.emulateMedia({ colorScheme: 'dark' });
  const fixed = await page
    .getByTestId('panel-light')
    .evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(fixed).toBe('rgb(255, 255, 255)');
});
