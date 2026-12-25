import { expect, test } from '@playwright/test';
import { expectNoA11yViolations } from './a11y';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ActionCard, SectionHeading, TextBlock } from '../src';
import { settingsToJsonSchema } from '../src/system/json-schema';
import { lookProps, withSectionDefaults } from '../src/system/look';
import {
  BADGE_LOOK_KEYS,
  hasSectionDefaults,
  withBadgeLook,
} from '../src/system/section-defaults';
import { PAGE_SECTION_DEFAULT_SETTINGS } from '../src/system/settings';
import { CreatorTheme, type SiteTheme } from '../src/system/theme';
import { SitePage } from '../src/templates/page';

/*
 * What every section takes from the page unless it sets its own (ui#323).
 * Plain checks, no browser.
 */

const sections = (): ReactNode[] => [
  createElement(SectionHeading, { key: 'h', title: 'Hello' }),
  createElement(TextBlock, {
    key: 't',
    text: 'Plain words',
    tag: { text: 'New' },
  }),
  createElement(ActionCard, {
    key: 'a',
    title: 'Book a call',
    buttonLabel: 'Book',
    href: '#book',
  }),
];

const page = (theme?: SiteTheme, children: ReactNode[] = sections()) =>
  renderToStaticMarkup(
    createElement(
      CreatorTheme,
      { theme },
      createElement(SitePage, null, ...children)
    )
  );

/** The opening tag of the first element with this data-block. */
const block = (html: string, name: string) =>
  html.match(new RegExp(`<[a-z]+[^>]*data-block="${name}"[^>]*>`))?.[0] ?? '';

test('a page without section defaults draws exactly as before', () => {
  const before = page({ hover: 'tint' });
  expect(page({ hover: 'tint', sectionDefaults: {} })).toBe(before);
  expect(
    page({
      hover: 'tint',
      sectionDefaults: { shadow: undefined } as SiteTheme['sectionDefaults'],
    })
  ).toBe(before);
  expect(hasSectionDefaults(undefined)).toBe(false);
  expect(hasSectionDefaults({})).toBe(false);
  expect(hasSectionDefaults([])).toBe(false);
  expect(hasSectionDefaults({ shadow: 'md' })).toBe(true);
});

test('the page’s shadow reaches every card, and a section’s own wins', () => {
  const html = page({ sectionDefaults: { shadow: 'md' } });
  expect(block(html, 'text-block')).toContain('data-shadow="md"');
  expect(block(html, 'action-card')).toContain('data-shadow="md"');
  // A plain section isn't a card, so it takes no shadow.
  expect(block(html, 'section-heading')).not.toContain('data-shadow');

  const own = page({ sectionDefaults: { shadow: 'md' } }, [
    createElement(TextBlock, { key: 't', text: 'Mine', shadow: 'none' }),
  ]);
  expect(block(own, 'text-block')).toContain('data-shadow="none"');
});

test('the page’s card style reaches sections in the usual card colour', () => {
  const surface = { fill: 'soft', color: '#2563eb' } as const;
  const html = page({ sectionDefaults: { surface } });
  expect(block(html, 'text-block')).toContain('data-surface="soft"');
  // A coloured tone keeps its own colour, and a plain section stays plain.
  expect(block(html, 'action-card')).not.toContain('data-surface');
  expect(block(html, 'section-heading')).not.toContain('data-surface');

  const own = page({ sectionDefaults: { surface } }, [
    createElement(TextBlock, {
      key: 't',
      text: 'Mine',
      surface: { fill: 'outline' },
    }),
  ]);
  expect(block(own, 'text-block')).toContain('data-surface="outline"');
});

test('the page’s button style reaches every section, field by field', () => {
  const html = page({ sectionDefaults: { buttonStyle: { fill: '#111111' } } });
  const card = block(html, 'action-card');
  expect(card).toContain('data-button-style="fill"');
  expect(card).toContain('--button-fill:#111111');

  // A section that changes only its corners keeps the page's fill.
  const own = page({ sectionDefaults: { buttonStyle: { fill: '#111111' } } }, [
    createElement(ActionCard, {
      key: 'a',
      title: 'Book a call',
      buttonLabel: 'Book',
      href: '#book',
      buttonStyle: { radius: 4, fill: undefined },
    }),
  ]);
  const mine = block(own, 'action-card');
  expect(mine).toContain('data-button-style="fill radius"');
  expect(mine).toContain('--button-fill:#111111');
});

test('the page’s badge look reaches every badge, which keeps its own words', () => {
  const html = page({
    sectionDefaults: { badge: { style: 'outline', caps: true, place: 'edge' } },
  });
  expect(html).toContain('data-badge="outline"');
  expect(html).toContain('data-badge-caps=""');
  expect(block(html, 'text-block')).toContain('data-badge-place="edge"');
  expect(html).toContain('>New</span>');

  // A badge's own style wins, and a page look alone draws no badge.
  expect(
    withBadgeLook({ text: 'Hot', style: 'soft' }, { badge: { style: 'solid' } })
  ).toEqual({ style: 'soft', text: 'Hot' });
  expect(withBadgeLook(undefined, { badge: { style: 'solid' } })).toBe(
    undefined
  );
  // Words and dates are never the page's.
  expect(BADGE_LOOK_KEYS).not.toContain('text');
  expect(BADGE_LOOK_KEYS).not.toContain('until');
});

test('values a saved page holds are checked like a section’s own', () => {
  const html = page({
    sectionDefaults: {
      shadow: 'huge',
      surface: { fill: 'neon' },
      buttonStyle: { fill: 'url(x)' },
    } as unknown as SiteTheme['sectionDefaults'],
  });
  expect(html).not.toContain('huge');
  expect(html).not.toContain('neon');
  expect(html).not.toContain('url(x)');
});

test('a section’s look is laid over the page’s, which is laid over the block’s', () => {
  const { look, defaults } = withSectionDefaults(
    { shadow: 'sm' },
    { tone: 'surface', shadow: 'lg' },
    { shadow: 'md' }
  );
  expect(lookProps('x', look, defaults)['data-shadow']).toBe('sm');
  const fromPage = withSectionDefaults({}, { shadow: 'lg' }, { shadow: 'md' });
  expect(lookProps('x', fromPage.look, fromPage.defaults)['data-shadow']).toBe(
    'md'
  );
  const same = withSectionDefaults({ tone: 'muted' }, undefined, undefined);
  expect(same.look).toEqual({ tone: 'muted' });
});

test('the settings name the four defaults, each set as a section sets its own', () => {
  expect(PAGE_SECTION_DEFAULT_SETTINGS.map((field) => field.name)).toEqual([
    'shadow',
    'surface',
    'buttonStyle',
    'badge',
  ]);
  const badge = PAGE_SECTION_DEFAULT_SETTINGS.find(
    (field) => field.name === 'badge'
  )!;
  const names = (badge as { fields: readonly { name: string }[] }).fields.map(
    (field) => field.name
  );
  expect(names).not.toContain('text');
  expect(names).not.toContain('until');
  expect(names).toContain('style');
  for (const field of PAGE_SECTION_DEFAULT_SETTINGS) {
    expect('default' in field, field.name).toBe(false);
  }
  const schema = settingsToJsonSchema(PAGE_SECTION_DEFAULT_SETTINGS);
  expect(Object.keys(schema.properties ?? {})).toEqual([
    'shadow',
    'surface',
    'buttonStyle',
    'badge',
  ]);
});

/* In a real browser, through the gallery's demo, light and dark. */

test.describe('in a browser', () => {
  for (const panel of ['panel-light', 'panel-dark']) {
    test(`every section takes the page’s look (${panel})`, async ({ page }) => {
      await page.goto('/');
      const demo = page
        .getByTestId(panel)
        .getByTestId('section-defaults')
        .getByTestId('section-defaults-page');
      const text = demo.locator('[data-block="text-block"]');
      const card = demo.locator('[data-block="action-card"]');
      const heading = demo.locator('[data-block="section-heading"]');
      const shadow = (el: typeof text) =>
        el.evaluate((node) => getComputedStyle(node).boxShadow);
      expect(await shadow(text)).not.toBe('none');
      expect(await shadow(card)).not.toBe('none');
      expect(await shadow(heading)).toBe('none');
      await expect(text).toHaveAttribute('data-surface', 'soft');
      const button = card.locator('a.rounded-site-button');
      const look = await button.evaluate((node) => {
        const style = getComputedStyle(node);
        return { fill: style.backgroundColor, radius: style.borderRadius };
      });
      expect(look.fill).toBe('rgb(17, 24, 39)');
      expect(look.radius).toBe('4px');
      const badge = text.locator('[data-badge]');
      await expect(badge).toHaveAttribute('data-badge', 'outline');
      expect(
        await badge.evaluate((node) => getComputedStyle(node).textTransform)
      ).toBe('uppercase');
      // Still reachable with a keyboard.
      await button.focus();
      await expect(button).toBeFocused();
    });
  }

  test('has no serious accessibility problems', async ({ page }) => {
    await page.goto('/');
    await expectNoA11yViolations(page, '[data-testid="section-defaults-page"]');
  });
});
