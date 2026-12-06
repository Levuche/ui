import { expect, test, type Locator, type Page } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SITE_LOOK_NAMES, SITE_LOOKS } from '../src/system/looks';
import { settingsToJsonSchema } from '../src/system/json-schema';
import { PAGE_MOTION_SETTINGS } from '../src/system/settings';
import {
  CreatorTheme,
  SITE_ENTRANCES,
  SITE_HOVERS,
  siteThemeAttributes,
  type SiteTheme,
} from '../src/system/theme';
import { SitePage } from '../src/templates/page';

/* How a page's sections appear (C12). Plain checks first, no browser. */

test('the page’s entrance is written on it, and none or an unknown one is not', () => {
  for (const entrance of SITE_ENTRANCES) {
    expect(siteThemeAttributes({ entrance })['data-entrance']).toBe(
      entrance === 'none' ? undefined : entrance
    );
  }
  const typed = { entrance: 'spin' } as unknown as SiteTheme;
  expect(siteThemeAttributes(typed)['data-entrance']).toBeUndefined();
  expect(siteThemeAttributes({})['data-entrance']).toBeUndefined();
});

test('no ready-made look moves its sections in, so pages stay as they were', () => {
  for (const name of SITE_LOOK_NAMES) {
    expect(SITE_LOOKS[name].theme.entrance, name).toBeUndefined();
  }
});

test('a page drawn without an entrance has no entrance on it', () => {
  const html = renderToStaticMarkup(
    createElement(
      CreatorTheme,
      { theme: { hover: 'tint' } },
      createElement(SitePage, null, createElement('div', null, 'One'))
    )
  );
  expect(html).not.toContain('data-entrance');
  expect(html).toContain('data-hover="tint"');
  // SitePage marks where the page's sections are.
  expect(html).toContain('data-site-page=""');
});

test('the page’s motion settings name SiteTheme keys, with plain words', () => {
  const [entrance, hover] = PAGE_MOTION_SETTINGS;
  expect(entrance.name).toBe('entrance');
  expect(entrance.options).toEqual(SITE_ENTRANCES);
  expect(entrance.default).toBe('none');
  expect(Object.keys(entrance.optionLabels)).toEqual([...SITE_ENTRANCES]);
  expect(hover.name).toBe('hover');
  expect(hover.options).toEqual(SITE_HOVERS);
  expect(hover.default).toBe('lift');
  const schema = settingsToJsonSchema(PAGE_MOTION_SETTINGS) as {
    properties: Record<string, { enum?: readonly string[] }>;
  };
  expect(schema.properties.entrance?.enum).toEqual([...SITE_ENTRANCES]);
  expect(schema.properties.hover?.enum).toEqual([...SITE_HOVERS]);
});

/* In a real browser, through the gallery's entrance demo. */

const demo = (page: Page, id: string) =>
  page.getByTestId('panel-light').getByTestId('entrance').getByTestId(id);

const columnSections = (page: Page) =>
  demo(page, 'entrance-column').locator('[data-site-page] > *');

const animation = (section: Locator) =>
  section.evaluate((el) => {
    const style = getComputedStyle(el);
    return {
      name: style.animationName,
      delay: parseFloat(style.animationDelay),
      fill: style.animationFillMode,
      duration: parseFloat(style.animationDuration),
    };
  });

test.describe('in a browser', () => {
  test('sections rise in one after another, and one with its own entrance keeps it', async ({
    page,
  }) => {
    await page.goto('/');
    const sections = columnSections(page);
    await expect(sections).toHaveCount(4);
    const runs = [];
    for (let i = 0; i < 3; i++) runs.push(await animation(sections.nth(i)));
    expect(runs.map((run) => run.name)).toEqual(
      Array(3).fill('levuche-page-stagger')
    );
    expect(runs.map((run) => run.fill)).toEqual(Array(3).fill('backwards'));
    expect(runs[0]!.delay).toBe(0);
    expect(runs[1]!.delay).toBeGreaterThan(runs[0]!.delay);
    expect(runs[2]!.delay).toBeGreaterThan(runs[1]!.delay);
    // The last section's block grows in by itself; the section doesn't.
    expect((await animation(sections.nth(3))).name).toBe('none');
    await expect(sections.nth(3).locator('[data-block]')).toHaveAttribute(
      'data-motion',
      'scale'
    );
    // Once in, nothing stays moved or see-through.
    await expect
      .poll(() =>
        sections
          .nth(2)
          .evaluate((el) => [
            getComputedStyle(el).opacity,
            getComputedStyle(el).translate,
          ])
      )
      .toEqual(['1', 'none']);
  });

  test('a grid page’s blocks fade in together', async ({ page }) => {
    await page.goto('/');
    const blocks = demo(page, 'entrance-grid').locator('[data-grid-block]');
    await expect(blocks).toHaveCount(3);
    for (let i = 0; i < 3; i++) {
      const run = await animation(blocks.nth(i));
      expect(run.name).toBe('levuche-page-fade');
      expect(run.delay).toBe(0);
      // Built through the minifier, it still takes time and fills backwards.
      expect(run.duration).toBe(0.6);
      expect(run.fill).toBe('backwards');
    }
  });

  test('nothing moves in for a visitor who asks for less motion', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const sections = columnSections(page);
    for (let i = 0; i < 4; i++) {
      expect((await animation(sections.nth(i))).name).toBe('none');
    }
    const blocks = demo(page, 'entrance-grid').locator('[data-grid-block]');
    expect((await animation(blocks.first())).name).toBe('none');
  });

  test('the panel’s own sections, with no entrance, don’t move in', async ({
    page,
  }) => {
    await page.goto('/');
    const groups = page.getByTestId('panel-light').getByTestId('type');
    expect(
      await groups.evaluate((el) => getComputedStyle(el).animationName)
    ).toBe('none');
  });
});
