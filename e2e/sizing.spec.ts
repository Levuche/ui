import { expect, test, type Page } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  cleanSizing,
  CreatorTheme,
  LinkCard,
  MAX_CORNER_RADIUS,
  MAX_PAGE_WIDTH,
  MAX_SECTION_GAP,
  MIN_PAGE_WIDTH,
  pxToRem,
  SITE_LOOK_NAMES,
  SITE_LOOKS,
  SiteGrid,
  SitePage,
  siteThemeAttributes,
  siteThemeStyle,
  type SiteTheme,
} from '../src';
import { settingsToJsonSchema } from '../src/system/json-schema';
import { PAGE_SIZING_SETTINGS } from '../src/system/settings';

/* Width, spacing and corners for a whole site (C18). Plain checks first. */

/** The reference page: a 488 px column, 22 px card corners. */
const REFERENCE: SiteTheme = { width: 488, sectionGap: 12, radius: 22 };

const page = (theme: SiteTheme, grid = false) =>
  renderToStaticMarkup(
    createElement(
      CreatorTheme,
      { theme },
      grid
        ? createElement(SiteGrid, {
            blocks: [
              {
                id: 'one',
                kind: 'card',
                children: createElement(LinkCard, {
                  href: 'https://example.com',
                  title: 'One',
                }),
              },
            ],
          })
        : createElement(
            SitePage,
            null,
            createElement(
              'div',
              null,
              createElement(LinkCard, {
                href: 'https://example.com',
                title: 'Hi',
              })
            )
          )
    )
  );

test('a theme without sizing draws exactly as before', () => {
  for (const name of SITE_LOOK_NAMES) {
    const theme = SITE_LOOKS[name].theme;
    expect(theme.width, name).toBeUndefined();
    expect(theme.sectionGap, name).toBeUndefined();
    expect(theme.radius, name).toBeUndefined();
    expect(theme.buttonRadius, name).toBeUndefined();
    const style = siteThemeStyle(theme) as Record<string, string>;
    expect(style['--site-page-width'], name).toBeUndefined();
    expect(style['--site-section-gap'], name).toBeUndefined();
    const attributes = siteThemeAttributes(theme);
    expect(attributes, name).not.toHaveProperty('data-page-width');
    expect(attributes, name).not.toHaveProperty('data-section-gap');
  }
  const column = page({ corners: 'soft' });
  expect(column).not.toContain('data-page-width');
  expect(column).not.toContain('data-section-gap');
  expect(column).not.toContain('--site-page-width');
  expect(column).toContain('--site-radius:16px');
  // The grid's own width is the same 72rem (max-w-6xl) it always was.
  expect(page({}, true)).toContain('max-w-[var(--site-page-width,72rem)]');
});

test('the reference page’s 488 px column and 22 px corners', () => {
  const style = siteThemeStyle(REFERENCE) as Record<string, string>;
  expect(style['--site-page-width']).toBe('30.5rem');
  expect(style['--site-section-gap']).toBe('0.75rem');
  expect(style['--site-radius']).toBe('22px');
  expect(siteThemeAttributes(REFERENCE)).toMatchObject({
    'data-page-width': '',
    'data-section-gap': '',
  });
  const html = page(REFERENCE);
  expect(html).toContain('data-page-width=""');
  expect(html).toContain('--site-page-width:30.5rem');
  expect(html).toContain('data-site-page=""');
});

test('an exact roundness wins over the corner and button shapes', () => {
  const style = siteThemeStyle({
    corners: 'round',
    buttonShape: 'pill',
    radius: 0,
    buttonRadius: 10,
  }) as Record<string, string>;
  expect(style['--site-radius']).toBe('0px');
  expect(style['--site-button-radius']).toBe('10px');
  // Without one, the shapes still apply.
  const shapes = siteThemeStyle({
    corners: 'round',
    buttonShape: 'pill',
  }) as Record<string, string>;
  expect(shapes['--site-radius']).toBe('28px');
  expect(shapes['--site-button-radius']).toBe('9999px');
});

test('sizing is brought into range, and anything not a number is dropped', () => {
  expect(
    cleanSizing({ width: 100, sectionGap: -4, radius: 400, buttonRadius: 9.6 })
  ).toEqual({
    width: MIN_PAGE_WIDTH,
    sectionGap: 0,
    radius: MAX_CORNER_RADIUS,
    buttonRadius: 10,
  });
  expect(cleanSizing({ width: 99999, sectionGap: 500 })).toEqual({
    width: MAX_PAGE_WIDTH,
    sectionGap: MAX_SECTION_GAP,
  });
  const typed = {
    width: '488px',
    sectionGap: NaN,
    radius: Infinity,
    buttonRadius: 'calc(1px)',
  } as unknown as SiteTheme;
  expect(cleanSizing(typed)).toEqual({});
  const style = siteThemeStyle(typed) as Record<string, string>;
  expect(Object.keys(style).filter((key) => key.includes('width'))).toEqual([]);
  expect(siteThemeAttributes(typed)).not.toHaveProperty('data-page-width');
  expect(cleanSizing(undefined)).toEqual({});
});

test('widths and gaps are rem at 16 px to the rem', () => {
  expect(pxToRem(488)).toBe('30.5rem');
  expect(pxToRem(1152)).toBe('72rem');
  expect(pxToRem(0)).toBe('0rem');
  expect(pxToRem(10)).toBe('0.625rem');
});

test('the sizing settings name SiteTheme keys, with plain words and no defaults', () => {
  expect(PAGE_SIZING_SETTINGS.map((field) => field.name)).toEqual([
    'width',
    'sectionGap',
    'radius',
    'buttonRadius',
  ]);
  for (const field of PAGE_SIZING_SETTINGS) {
    expect(field.type).toBe('number');
    expect(field.unit).toBe('px');
    expect(field).not.toHaveProperty('default');
  }
  const schema = settingsToJsonSchema(PAGE_SIZING_SETTINGS) as {
    properties: Record<
      string,
      { type?: string; minimum?: number; maximum?: number }
    >;
  };
  expect(schema.properties.width).toMatchObject({
    minimum: MIN_PAGE_WIDTH,
    maximum: MAX_PAGE_WIDTH,
  });
  expect(schema.properties.radius).toMatchObject({
    minimum: 0,
    maximum: MAX_CORNER_RADIUS,
  });
});

/* In a real browser, through the gallery's sizing demo. */

const demo = (page: Page, id: string) =>
  page.getByTestId('panel-light').getByTestId('sizing').getByTestId(id);

test.describe('in a browser', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1400, height: 900 });
    const response = await page.goto('/');
    expect(response?.status(), 'the gallery should load').toBe(200);
  });

  test('the column is 488 px wide with 12 px between sections', async ({
    page,
  }) => {
    const column = demo(page, 'sizing-column').locator('[data-site-page]');
    const box = await column.boundingBox();
    // The gallery's panel may be narrower than the page; never wider than 488.
    expect(box!.width).toBeLessThanOrEqual(488.5);
    await expect(column).toHaveCSS('row-gap', '12px');
    const plain = demo(page, 'sizing-plain').locator('[data-site-page]');
    await expect(plain).toHaveCSS('row-gap', '24px');
  });

  test('cards take 22 px corners, buttons 10 px', async ({ page }) => {
    const card = demo(page, 'sizing-column')
      .locator('[data-block] .rounded-block')
      .first();
    await expect(card).toHaveCSS('border-top-left-radius', '22px');
    const style = await demo(page, 'sizing-column').evaluate((el) => {
      const computed = getComputedStyle(el);
      return computed.getPropertyValue('--site-button-radius').trim();
    });
    expect(style).toBe('10px');
  });

  test('a grid page keeps its width and puts the gap between blocks', async ({
    page,
  }) => {
    const grid = demo(page, 'sizing-grid');
    const outer = grid.locator('[class~="@container/site-screen"]').first();
    expect((await outer.boundingBox())!.width).toBeLessThanOrEqual(640.5);
    const blocks = grid.locator('[data-grid-block]');
    await expect(blocks.first()).toHaveCSS('margin-bottom', '32px');
    await expect(grid.locator('[data-site-grid]')).toHaveCSS(
      'column-gap',
      '32px'
    );
  });

  test('width follows the visitor’s text size', async ({ page }) => {
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '8px';
    });
    const column = demo(page, 'sizing-column').locator('[data-site-page]');
    // Half the root size, half the width: 244 px.
    expect((await column.boundingBox())!.width).toBeLessThanOrEqual(244.5);
  });
});
