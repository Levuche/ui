import { expect, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CreatorFooter } from '../src/organisms/footer';
import {
  FOOTER_LAYOUTS,
  MAX_FOOTER_LINKS,
  cleanFooter,
  footerCopyright,
  hasFooterContent,
} from '../src/system/footer';
import { settingsToJsonSchema } from '../src/system/json-schema';
import { BLOCKS } from '../src/system/registry';
import { FOOTER_LAYOUT_SETTING, FOOTER_SETTINGS } from '../src/system/settings';
import { WORDS_DE } from '../src/system/words/de';
import { WORDS_EN } from '../src/system/words/en';
import { WORDS_ES } from '../src/system/words/es';
import { WORDS_FR } from '../src/system/words/fr';
import { WORDS_HI } from '../src/system/words/hi';
import { WORDS_PT } from '../src/system/words/pt';

/* A footer's own small links, copyright and credits (C13). Plain checks
   first, no browser. */

const POLICIES = [
  { label: 'Privacy', href: '/privacy' },
  { label: 'Refunds', href: '/refunds' },
];

const draw = (props: Partial<Parameters<typeof CreatorFooter>[0]> = {}) =>
  renderToStaticMarkup(
    createElement(CreatorFooter, { links: POLICIES, ...props })
  );

test('a footer keeps only links, words and a layout it can draw', () => {
  expect(cleanFooter(null)).toEqual({});
  expect(cleanFooter('footer')).toEqual({});
  expect(cleanFooter([])).toEqual({});
  expect(
    cleanFooter({
      menu: [
        { label: ' All   guides ', href: ' /guides ' },
        { label: 'Prefer email?', href: 'mailto:hi@example.com' },
        { label: 'Bad', href: 'javascript:alert(1)' },
        { label: '', href: '/empty' },
        { label: 'No address' },
        'not a link',
        { label: 'x'.repeat(41), href: '/long' },
      ],
      copyright: '  © {year}   Ana ',
      credits: 'Photos by Ana',
      layout: 'center',
      extra: 'dropped',
    })
  ).toEqual({
    menu: [
      { label: 'All guides', href: '/guides' },
      { label: 'Prefer email?', href: 'mailto:hi@example.com' },
    ],
    copyright: '© {year} Ana',
    credits: 'Photos by Ana',
    layout: 'center',
  });
  expect(
    cleanFooter({ copyright: 'x'.repeat(161), layout: 'diagonal' })
  ).toEqual({});
  const many = Array.from({ length: 12 }, (_, i) => ({
    label: `Link ${i}`,
    href: `/page-${i}`,
  }));
  expect(cleanFooter({ menu: many }).menu).toHaveLength(MAX_FOOTER_LINKS);
});

test('hasFooterContent is true only for something to draw', () => {
  expect(hasFooterContent({})).toBe(false);
  expect(hasFooterContent({ layout: 'center' })).toBe(false);
  expect(hasFooterContent({ menu: [] })).toBe(false);
  expect(hasFooterContent({ copyright: '© Ana' })).toBe(true);
  expect(hasFooterContent({ credits: 'Photos by Ana' })).toBe(true);
});

test('{year} in the copyright line becomes the year, every time it appears', () => {
  expect(footerCopyright('© {year} Ana', 2026)).toBe('© 2026 Ana');
  expect(footerCopyright('{year}–{year}', 2031)).toBe('2031–2031');
  expect(footerCopyright('© Ana', 2026)).toBe('© Ana');
});

test('a footer with none of its own words draws exactly as before', () => {
  const before = draw();
  // The old one-row footer.
  expect(before).toContain('flex-row flex-wrap justify-between');
  expect(before).not.toContain('data-footer-menu');
  // Empty or unusable parts change nothing.
  expect(draw({ menu: [] })).toBe(before);
  expect(draw({ copyright: '   ', credits: '' })).toBe(before);
  expect(draw({ menu: [{ label: 'Bad', href: 'javascript:alert(1)' }] })).toBe(
    before
  );
  expect(draw({ year: 2026 })).toBe(before);
});

test('small links, the copyright and credits draw in a column', () => {
  const html = draw({
    menu: [
      { label: 'All guides', href: '/guides' },
      { label: 'Portfolio', href: 'https://example.com/work' },
      { label: 'Prefer email?', href: 'mailto:hi@example.com' },
    ],
    copyright: '© {year} Ana',
    credits: 'Photos by Ana',
    year: 2026,
  });
  expect(html).not.toContain('flex-row flex-wrap');
  expect(html).toContain('<nav aria-label="Site links" data-footer-menu=""');
  expect(html).toContain('href="/guides"');
  expect(html).toContain('href="https://example.com/work"');
  expect(html).toContain('href="mailto:hi@example.com"');
  // A dot between each two links, hidden from screen readers.
  expect(html.match(/<span aria-hidden="true">·<\/span>/g)).toHaveLength(3);
  expect(html).toContain('© 2026 Ana');
  expect(html).not.toContain('© {year} Ana<');
  expect(html).toContain('Photos by Ana');
  // The policy links and the credit are still there, after the small links.
  expect(html.indexOf('Site links')).toBeLessThan(
    html.indexOf('Site policies')
  );
  expect(html).toContain('Made with Levuche');
});

test('in place, the copyright starts from the saved words, {year} and all', () => {
  const html = draw({ copyright: '© {year} Ana', year: 2026 });
  expect(html).toContain('data-edit="copyright"');
  expect(html).toContain('data-edit-start="© {year} Ana"');
  const linked = draw({ menu: [{ label: 'Shop', href: '/shop' }] });
  expect(linked).toContain('data-edit="menu.0.href"');
  expect(linked).toContain('data-edit="menu.0.label"');
});

test('a centred footer centres every row', () => {
  const html = draw({
    align: 'center',
    menu: [{ label: 'Shop', href: '/shop' }],
    copyright: '© Ana',
  });
  expect(html).toContain('items-center text-center');
  expect(html.match(/justify-center/g)?.length).toBe(3);
  expect(html).not.toContain('justify-between');
  expect(html).not.toContain('ms-auto');
});

test('the small links can be named for screen readers, and the name is in every language', () => {
  expect(
    draw({ menuLabel: 'More', menu: [{ label: 'Shop', href: '/shop' }] })
  ).toContain('aria-label="More"');
  const WORDS = {
    en: WORDS_EN,
    de: WORDS_DE,
    es: WORDS_ES,
    fr: WORDS_FR,
    hi: WORDS_HI,
    pt: WORDS_PT,
  };
  for (const [language, words] of Object.entries(WORDS)) {
    expect(words.props.siteLinks, language).toBeTruthy();
  }
});

test('the footer’s settings are plain, optional and described for agents', () => {
  expect(FOOTER_SETTINGS.map((field) => field.name)).toEqual([
    'menu',
    'copyright',
    'credits',
    'divider',
  ]);
  for (const field of FOOTER_SETTINGS) {
    expect('required' in field && field.required, field.name).toBeFalsy();
  }
  expect(FOOTER_LAYOUT_SETTING.options).toEqual(FOOTER_LAYOUTS);
  expect(FOOTER_LAYOUT_SETTING.default).toBe('spread');
  const schema = settingsToJsonSchema([
    ...FOOTER_SETTINGS,
    FOOTER_LAYOUT_SETTING,
  ]) as {
    required?: string[];
    properties: Record<
      string,
      { maxItems?: number; enum?: readonly string[]; title?: string }
    >;
  };
  expect(schema.required ?? []).toEqual([]);
  expect(schema.properties.menu?.maxItems).toBe(MAX_FOOTER_LINKS);
  expect(schema.properties.layout?.enum).toEqual([...FOOTER_LAYOUTS]);
  expect(schema.properties.copyright?.title).toBe('Copyright line');
});

test('the footer section offers the small links, copyright and credits', () => {
  const footer = BLOCKS.find((block) => block.id === 'creator-footer');
  const names = footer?.settings.map((field) => field.name) ?? [];
  for (const name of ['menu', 'copyright', 'credits', 'divider', 'menuLabel']) {
    expect(names, name).toContain(name);
  }
  expect(footer?.appOnly).toContain('year');
});

test('the line above the footer stays unless it is turned off (ui#316)', () => {
  // Saved before, or left on: the line, exactly as before.
  expect(draw()).toContain('border-t');
  expect(draw({ divider: true })).toBe(draw());
  expect(draw()).not.toContain('data-footer-divider');
  // Off: no line, in the one-row footer and the column one, policies kept.
  for (const props of [{}, { copyright: '© {year} Ana' }]) {
    const off = draw({ ...props, divider: false });
    expect(off).not.toContain('border-t');
    expect(off).toContain('data-footer-divider="off"');
    expect(off).toContain('href="/privacy"');
  }
  // Only false is kept from a saved footer.
  expect(cleanFooter({ divider: false })).toEqual({ divider: false });
  expect(cleanFooter({ divider: true })).toEqual({});
  expect(cleanFooter({ divider: 'no' })).toEqual({});
  expect(hasFooterContent(cleanFooter({ divider: false }))).toBe(false);
  const field = FOOTER_SETTINGS.find((one) => one.name === 'divider');
  expect(field?.type).toBe('toggle');
  expect(field && 'default' in field && field.default).toBe(true);
});

/* In a real browser, through the gallery's footer. */

test('the gallery’s footer shows its small links in the middle, with dots between', async ({
  page,
}) => {
  await page.goto('/');
  // The gallery draws its page once per look; the first is enough.
  const footer = page.locator('[data-gallery-footer]').first();
  await footer.scrollIntoViewIfNeeded();
  const menu = footer.getByRole('navigation', { name: 'Site links' });
  await expect(menu.getByRole('link')).toHaveText([
    'All guides',
    'Portfolio',
    '@chaico',
    'Prefer email?',
  ]);
  await expect(menu).toHaveCSS('justify-content', 'center');
  await expect(footer.getByText('© 2026 Chai Co.')).toBeVisible();
  await expect(footer.getByText('Photos by Ana')).toBeVisible();
  // Each small link is at least 24 px tall, so it's easy to tap.
  const box = await menu.getByRole('link').first().boundingBox();
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(24);
});
