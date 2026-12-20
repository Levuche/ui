import { expect, test, type Locator, type Page } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SITE_LOOK_NAMES, SITE_LOOKS } from '../src/system/looks';
import { settingsToJsonSchema } from '../src/system/json-schema';
import { PAGE_MOTION_SETTINGS } from '../src/system/settings';
import {
  CreatorTheme,
  SITE_ENTRANCE_TRIGGERS,
  SITE_ENTRANCES,
  SITE_HOVERS,
  siteThemeAttributes,
  type SiteTheme,
} from '../src/system/theme';
import { SitePage } from '../src/templates/page';
import {
  BLOCK_ITEM_ENTRANCES,
  BLOCK_MOTIONS,
  lookProps,
} from '../src/system/look';
import { LOOK_SETTINGS } from '../src/system/settings';
import { LinkList, TextBlock } from '../src';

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

test('scrolling into view is written on the page only when picked (ui#317)', () => {
  expect(
    siteThemeAttributes({ entranceWhen: 'scroll' })['data-entrance-when']
  ).toBe('scroll');
  for (const entranceWhen of [undefined, 'open', 'later'] as const) {
    const theme = { entrance: 'rise', entranceWhen } as unknown as SiteTheme;
    expect(siteThemeAttributes(theme)['data-entrance-when']).toBeUndefined();
  }
  const when = PAGE_MOTION_SETTINGS.find(
    (field) => field.name === 'entranceWhen'
  );
  expect(when?.options).toEqual(SITE_ENTRANCE_TRIGGERS);
  expect(when?.default).toBe('open');
  expect(Object.keys(when?.optionLabels ?? {})).toEqual([
    ...SITE_ENTRANCE_TRIGGERS,
  ]);
});

test('a section can stay still and bring its items in one by one (ui#317)', () => {
  expect(lookProps('x', { motion: 'still' })['data-motion']).toBe('still');
  expect(
    lookProps('x', { itemEntrance: 'one-by-one' })['data-items-entrance']
  ).toBe('one-by-one');
  expect(
    lookProps('x', { itemEntrance: 'together' })['data-items-entrance']
  ).toBeUndefined();
  expect(lookProps('x', {})['data-items-entrance']).toBeUndefined();
  const motion = LOOK_SETTINGS.find((field) => field.name === 'motion');
  expect(motion?.options).toEqual(BLOCK_MOTIONS);
  expect(Object.keys(motion?.optionLabels ?? {})).toEqual([...BLOCK_MOTIONS]);
  const items = LOOK_SETTINGS.find((field) => field.name === 'itemEntrance');
  expect(items?.options).toEqual(BLOCK_ITEM_ENTRANCES);
  expect(items?.default).toBe('together');
});

test('a page and its lists saved before ui#317 draw exactly as they did', () => {
  const page = (theme: SiteTheme, look = {}) =>
    renderToStaticMarkup(
      createElement(
        CreatorTheme,
        { theme },
        createElement(
          SitePage,
          null,
          createElement(
            'div',
            null,
            createElement(TextBlock, { text: 'One', ...look })
          ),
          createElement(LinkList, {
            links: [{ label: 'A', href: '/a' }],
            ...look,
          })
        )
      )
    );
  const before = page({ entrance: 'stagger' });
  expect(before).not.toMatch(/data-entrance-when|data-items-entrance/);
  expect(
    page(
      { entrance: 'stagger', entranceWhen: 'open' },
      { itemEntrance: 'together' }
    )
  ).toBe(before);
});

test('the page’s motion settings name SiteTheme keys, with plain words', () => {
  const [entrance, hover] = PAGE_MOTION_SETTINGS.filter(
    (field) => field.name !== 'entranceWhen'
  );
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

  test('a column page’s sections fade in too (ui#507)', async ({ page }) => {
    await page.goto('/');
    const blocks = demo(page, 'entrance-columns').locator(
      '[data-columns-block]'
    );
    await expect(blocks).toHaveCount(3);
    for (let i = 0; i < 3; i++) {
      const run = await animation(blocks.nth(i));
      expect(run.name).toBe('levuche-page-fade');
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

  test('as sections scroll into view, they play on the view timeline (ui#317)', async ({
    page,
  }) => {
    await page.goto('/');
    const sections = demo(page, 'entrance-scroll').locator(
      '[data-site-page] > *'
    );
    await expect(sections).toHaveCount(3);
    const timeline = (el: Locator) =>
      el.evaluate((node) => {
        const style = getComputedStyle(node);
        return {
          name: style.animationName,
          timeline: style.getPropertyValue('animation-timeline'),
          delay: parseFloat(style.animationDelay),
        };
      });
    const first = await timeline(sections.nth(0));
    expect(first.name).toBe('levuche-page-rise');
    expect(first.timeline).toMatch(/view/);
    expect(first.delay).toBe(0);
    // The still section stays still, block and wrapper.
    expect((await timeline(sections.nth(1))).name).toBe('none');
    expect((await timeline(sections.nth(1).locator('[data-block]'))).name).toBe(
      'none'
    );
    // The list's links each come in on their own view timeline.
    const rows = sections.nth(2).locator('li');
    await expect(rows).toHaveCount(3);
    const row = await timeline(rows.nth(1));
    expect(row.name).toBe('levuche-item-rise');
    expect(row.timeline).toMatch(/view/);
    // Scrolled to, everything ends up in place.
    await rows.last().scrollIntoViewIfNeeded();
    await expect
      .poll(() => rows.last().evaluate((el) => getComputedStyle(el).opacity))
      .toBe('1');
  });

  test('a list’s links come in one after another, all within a second (ui#317)', async ({
    page,
  }) => {
    await page.goto('/');
    const rows = demo(page, 'entrance-items').locator('li');
    await expect(rows).toHaveCount(10);
    const runs = [];
    for (let i = 0; i < 10; i++) runs.push(await animation(rows.nth(i)));
    expect(runs.map((run) => run.name)).toEqual(
      Array(10).fill('levuche-item-rise')
    );
    expect(runs[0]!.delay).toBe(0);
    for (let i = 1; i < 8; i++) {
      expect(runs[i]!.delay).toBeGreaterThan(runs[i - 1]!.delay);
    }
    // The ninth and later come with the eighth's step, capped.
    expect(runs[9]!.delay).toBe(runs[8]!.delay);
    for (const run of runs) {
      expect(run.delay + run.duration).toBeLessThanOrEqual(1);
      expect(run.fill).toBe('backwards');
    }
  });

  test('nothing in a list moves for a visitor who asks for less motion (ui#317)', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    for (const id of ['entrance-items', 'entrance-scroll']) {
      const rows = demo(page, id).locator('li');
      expect((await animation(rows.first())).name).toBe('none');
    }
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
