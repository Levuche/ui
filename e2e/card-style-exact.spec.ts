import { readFileSync, readdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  Collection,
  CreatorTheme,
  LinkCard,
  SURFACE_LIMITS,
  cleanSurface,
  surfaceIssue,
  surfaceProps,
} from '../src';
import {
  appProps,
  BLOCK_COMPONENT,
  BLOCKS,
  sampleProps,
  withBuyLinks,
} from './setting-samples';

/*
 * The card style's exact colours, top line, own shadow, corners and
 * padding (ui#308), from the customisation test's evidence.
 */

const TEST_CARD = {
  fill: 'gradient',
  color: '#ED793E',
  color2: '#DD6631',
  ink: 'light',
  exact: true,
  line: '#F29F74',
  lineWidth: 1,
  shadowColor: '#AA4619',
  shadowOpacity: 18,
  shadowBlur: 18,
  shadowX: 0,
  shadowY: 8,
  radius: 22,
  padding: 14,
} as const;

const html = (type: unknown, props: Record<string, unknown>) =>
  renderToStaticMarkup(createElement(type as never, props as never));

test('a card style saved before draws exactly as it did', () => {
  // The card style is part of every section's look (LOOK_SETTINGS): each
  // one, with today's fields only, and with the new ones at their defaults
  // or junk.
  const WITH_SURFACE = BLOCKS;
  for (const block of WITH_SURFACE) {
    const Component = BLOCK_COMPONENT(block);
    const props = withBuyLinks(block, {
      ...sampleProps(block.settings, block.id),
      ...appProps(block),
    });
    const today = { fill: 'gradient', color: '#dc6530', shadow: 'lg' };
    const before = html(Component, { ...props, surface: today });
    for (const extra of [
      { exact: false },
      { lineWidth: 2, shadowOpacity: 50, shadowBlur: 4 },
      { line: 'url(x)', shadowColor: 'nope', radius: 'big', exact: 'yes' },
    ])
      expect(
        html(Component, { ...props, surface: { ...today, ...extra } }),
        block.id
      ).toBe(before);
  }
});

test('the test values become exact colours, a line, a shadow, corners and padding', () => {
  const drawn = surfaceProps(TEST_CARD);
  expect(drawn.style).toMatchObject({
    '--surface-color': '#ed793e',
    '--surface-color-2': '#dd6631',
    '--surface-line': '#F29F74',
    '--surface-line-width': '1px',
    '--surface-own-shadow':
      '0px 8px 18px color-mix(in srgb, #AA4619 18%, transparent)',
    '--block-radius': '1.375rem',
    '--block-pad': '0.875rem',
  });
  expect(drawn['data-surface-line']).toBe('');
  expect(drawn['data-surface-own-shadow']).toBe('');
  // Not exact: the same colours are moved for the white words, as today.
  const moved = surfaceProps({ ...TEST_CARD, exact: false }).style;
  expect(moved['--surface-color']).not.toBe('#ed793e');
});

test('each new field is checked and kept in range', () => {
  const clean = cleanSurface({
    fill: 'solid',
    color: '#123456',
    line: '#ffffff',
    lineWidth: 9,
    shadowColor: '#000',
    shadowBlur: 999,
    shadowX: -99,
    shadowY: 99,
    radius: -4,
    padding: 100,
  });
  expect(clean).toMatchObject({
    lineWidth: SURFACE_LIMITS.lineWidth.max,
    shadowBlur: SURFACE_LIMITS.shadowBlur.max,
    shadowX: SURFACE_LIMITS.shadowX.min,
    shadowY: SURFACE_LIMITS.shadowY.max,
    shadowOpacity: 100,
    radius: 0,
    padding: SURFACE_LIMITS.padding.max,
  });
  // Exact needs a colour of its own: on the accent it means nothing.
  expect(cleanSurface({ fill: 'solid', exact: true })?.exact).toBeUndefined();
});

test('exact colours are checked against the words at both ends', () => {
  const issue = surfaceIssue(TEST_CARD);
  expect(issue?.ratio).toBeLessThan(4.5);
  expect(issue?.message).toMatch(/4\.5:1/);
  expect(surfaceIssue({ ...TEST_CARD, exact: false })).toBeNull();
  expect(
    surfaceIssue({
      fill: 'gradient',
      color: '#111111',
      color2: '#222222',
      exact: true,
      ink: 'light',
    })
  ).toBeNull();
  // A dark end can fail on its own.
  expect(
    surfaceIssue({
      fill: 'gradient',
      color: '#111111',
      color2: '#bbbbbb',
      exact: true,
      ink: 'light',
    })
  ).not.toBeNull();
});

const CSS = readdirSync('gallery-dist/assets')
  .filter((file) => file.endsWith('.css'))
  .map((file) => readFileSync(`gallery-dist/assets/${file}`, 'utf8'))
  .join('\n');

async function show(page: Page, element: ReturnType<typeof createElement>) {
  await page.setContent(
    `<!doctype html><html><head><style>${CSS}</style></head><body>${renderToStaticMarkup(
      createElement(CreatorTheme, { theme: { scheme: 'light' } }, element)
    )}</body></html>`
  );
}

test.describe('in a browser', () => {
  test('the test card draws its exact gradient, line, shadow, corners and padding', async ({
    page,
  }) => {
    await show(
      page,
      createElement(LinkCard, {
        href: 'https://example.com',
        title: 'Lightroom presets',
        look: 'text',
        surface: TEST_CARD,
      } as never)
    );
    const card = page.locator('[data-block="link-card"]');
    await expect(card).toHaveCSS(
      'background-image',
      'linear-gradient(rgb(242, 159, 116), rgb(242, 159, 116)), linear-gradient(135deg, rgb(237, 121, 62), rgb(221, 102, 49))'
    );
    await expect(card).toHaveCSS('background-size', '100% 1px, 100% 100%');
    await expect(card).toHaveCSS(
      'box-shadow',
      /0\.666667 0\.27451 0\.0980392 \/ 0\.18\) 0px 8px 18px 0px/
    );
    await expect(card).toHaveCSS('border-top-left-radius', '22px');
    await expect(card).toHaveCSS('padding-top', '14px');
  });

  test('a collection item takes the same card style', async ({ page }) => {
    await show(
      page,
      createElement(Collection, {
        items: [
          {
            title: 'Presets',
            href: 'https://example.com',
            surface: TEST_CARD,
          },
        ],
      } as never)
    );
    const item = page.locator('[data-item-card]').first();
    await expect(item).toHaveCSS('border-top-left-radius', '22px');
    await expect(item).toHaveCSS('box-shadow', /0px 8px 18px/);
  });
});
