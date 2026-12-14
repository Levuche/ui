import { expect, test, type Page } from '@playwright/test';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import {
  CreatorTheme,
  LINK_BEHAVIOR_SETTINGS,
  LinkCard,
  linkOverlay,
  OVERLAY_MOTIONS,
  PAGE_MOTION_SETTINGS,
  pageOverlays,
  siteThemeAttributes,
  SiteOverlay,
  type OverlayMotion,
} from '../src';

/*
 * How a sheet or pop-up moves (ui#320): it can slide out as it closes, or
 * stay still, for the whole page or one sheet, with no script. A page that
 * sets neither draws exactly as before.
 */

test('a sheet keeps its id and HTML until a motion is set', () => {
  const before = linkOverlay('#guides', { as: 'sheet', title: 'Guides' });
  expect(before).not.toHaveProperty('motion');
  for (const motion of [undefined, '', 'slide', 7, null]) {
    expect(
      linkOverlay('#guides', { as: 'sheet', title: 'Guides', motion }),
      String(motion)
    ).toEqual(before);
  }
  for (const motion of OVERLAY_MOTIONS) {
    const set = linkOverlay('#guides', {
      as: 'sheet',
      title: 'Guides',
      motion,
    });
    expect(set?.motion).toBe(motion);
    expect(set?.id).not.toBe(before?.id);
  }
  const plain = renderToString(
    createElement(SiteOverlay, { overlay: before!, children: 'Hi' })
  );
  expect(plain).not.toContain('data-overlay-motion');
  const own = linkOverlay('#guides', { as: 'popup', motion: 'in-out' })!;
  expect(
    renderToString(createElement(SiteOverlay, { overlay: own, children: 'Hi' }))
  ).toContain('data-overlay-motion="in-out"');
});

test('the page writes its motion only when it isn’t the old one', () => {
  expect(siteThemeAttributes({})).not.toHaveProperty('data-overlay-motion');
  expect(siteThemeAttributes({ sheetMotion: 'in' })).not.toHaveProperty(
    'data-overlay-motion'
  );
  expect(
    siteThemeAttributes({ sheetMotion: 'junk' as OverlayMotion })
  ).not.toHaveProperty('data-overlay-motion');
  expect(siteThemeAttributes({ sheetMotion: 'in-out' })).toHaveProperty(
    'data-overlay-motion',
    'in-out'
  );
  expect(siteThemeAttributes({ sheetMotion: 'none' })).toHaveProperty(
    'data-overlay-motion',
    'none'
  );
});

test('the settings reach the editor and agents, for the page and each sheet', () => {
  const page = PAGE_MOTION_SETTINGS.find((one) => one.name === 'sheetMotion');
  expect(page?.options).toEqual(OVERLAY_MOTIONS);
  expect(page?.default).toBe('in');
  const opens = LINK_BEHAVIOR_SETTINGS.find((one) => one.name === 'opens') as
    | { fields: readonly { name: string; options?: readonly string[] }[] }
    | undefined;
  const motion = opens?.fields.find((one) => one.name === 'motion');
  expect(motion?.options).toEqual(OVERLAY_MOTIONS);
  // Left out, a sheet follows the page, so it has no default of its own.
  expect(motion).not.toHaveProperty('default');
});

/** A card that opens a sheet, on a page of its own, drawn in the gallery. */
async function draw(
  page: Page,
  { pageMotion, own }: { pageMotion?: OverlayMotion; own?: OverlayMotion }
) {
  const card = {
    href: '#motion-guides',
    title: 'Guides',
    opens: { as: 'sheet' as const, title: 'Pick a guide', motion: own },
  };
  const [sheet] = pageOverlays([{ props: card }]);
  const html = renderToString(
    createElement(
      CreatorTheme,
      { theme: { scheme: 'light', sheetMotion: pageMotion } },
      createElement(LinkCard, card),
      createElement(SiteOverlay, {
        overlay: sheet!,
        children: 'Thirteen guides.',
      })
    )
  );
  await page.goto('/');
  await page.evaluate((html) => {
    const box = document.createElement('div');
    box.id = 'motion';
    box.innerHTML = html;
    document.body.prepend(box);
  }, html);
  const opener = page
    .locator('#motion')
    .getByRole('button', { name: /Guides/ });
  const dialog = page.locator('#motion dialog');
  await opener.click();
  await expect(dialog).toBeVisible();
  // Let it finish coming in.
  await page.waitForTimeout(400);
  return { opener, dialog };
}

/** Closes with Escape and reads the dialog right after. */
async function closeAndLook(page: Page, dialog: ReturnType<Page['locator']>) {
  await page.keyboard.press('Escape');
  return dialog.evaluate((el) => ({
    shown: getComputedStyle(el).display !== 'none',
    open: el.matches('[open], :popover-open'),
    translate: getComputedStyle(el).translate,
  }));
}

test.describe('in a browser', () => {
  test('a page that sets nothing closes its sheet at once, as before', async ({
    page,
  }) => {
    const { opener, dialog } = await draw(page, {});
    const after = await closeAndLook(page, dialog);
    expect(after).toMatchObject({ shown: false, open: false });
    await expect(opener).toBeFocused();
  });

  for (const where of ['page', 'sheet'] as const) {
    test(`slide in and out, set on the ${where}, slides the sheet down as it closes`, async ({
      page,
    }) => {
      const { opener, dialog } = await draw(
        page,
        where === 'page' ? { pageMotion: 'in-out' } : { own: 'in-out' }
      );
      const after = await closeAndLook(page, dialog);
      // Closed, but still drawn while it slides away.
      expect(after.open).toBe(false);
      expect(after.shown).toBe(true);
      await expect(dialog).toBeHidden();
      await expect(opener).toBeFocused();
      // It opens again, at rest.
      await opener.click();
      await expect(dialog).toBeVisible();
      await page.waitForTimeout(400);
      expect(
        await dialog.evaluate((el) => getComputedStyle(el).translate)
      ).toMatch(/^(none|0px)$/);
    });
  }

  test('a sheet’s own motion wins over the page’s', async ({ page }) => {
    const { dialog } = await draw(page, { pageMotion: 'in-out', own: 'in' });
    expect(await closeAndLook(page, dialog)).toMatchObject({ shown: false });
  });

  test('stay still: no animation in, none out', async ({ page }) => {
    const { dialog } = await draw(page, { pageMotion: 'none' });
    expect(
      await dialog.evaluate((el) => getComputedStyle(el).animationName)
    ).toBe('none');
    expect(await closeAndLook(page, dialog)).toMatchObject({ shown: false });
  });

  test('still for visitors who ask for less motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const { dialog } = await draw(page, { pageMotion: 'in-out' });
    expect(await closeAndLook(page, dialog)).toMatchObject({ shown: false });
  });
});
