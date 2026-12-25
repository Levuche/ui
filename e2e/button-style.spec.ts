import { readFileSync, readdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  ActionCard,
  BUTTON_STYLE_SETTING,
  buttonStyleIssue,
  buttonStyleProps,
  cleanButtonStyle,
  CreatorTheme,
  LinkCard,
  MAX_BUTTON_HEIGHT,
  MIN_BUTTON_HEIGHT,
} from '../src';
import {
  appProps,
  BLOCK_COMPONENT,
  BLOCKS,
  sampleProps,
  withBuyLinks,
} from './setting-samples';

/* A section's own button style (ui#307): exact colours, size, font, arrow. */

const html = (type: unknown, props: Record<string, unknown>) =>
  renderToStaticMarkup(createElement(type as never, props as never));

const WITH_STYLE = BLOCKS.filter((block) =>
  block.settings.some((field) => field.name === BUTTON_STYLE_SETTING.name)
);

/** The test page's button: reference page rebuild, ui#307's evidence. */
const TEST_VALUES = {
  fill: '#FFF8F1',
  ink: '#9A3D1A',
  height: 44,
  radius: 12,
  family: 'heading',
  weight: '800',
  size: 16,
};

test('sections with buttons offer the style, and the editor groups it', () => {
  expect(WITH_STYLE.map((block) => block.id).sort()).toEqual(
    [
      'action-card',
      'booking-card',
      'collection',
      'featured-link',
      'form-section',
      'link-card',
      'site-image',
      'text-block',
      'video-tile',
      'youtube-video',
    ].sort()
  );
  expect(BUTTON_STYLE_SETTING.panel).toBe('style');
});

test('a section that sets no button style draws exactly as before', () => {
  for (const block of WITH_STYLE) {
    const Component = BLOCK_COMPONENT(block);
    const props = withBuyLinks(block, {
      ...sampleProps(
        block.settings.filter((f) => f.name !== 'buttonStyle'),
        block.id
      ),
      ...appProps(block),
    });
    const before = html(Component, props);
    for (const junk of [
      undefined,
      null,
      {},
      'big',
      { fill: 'url(x)', height: 'tall', arrow: 'arrow', family: 'comic' },
    ])
      expect(html(Component, { ...props, buttonStyle: junk }), block.id).toBe(
        before
      );
    expect(before, block.id).not.toContain('data-button-style');
    expect(before, block.id).not.toContain('--button-');
  }
});

test('each field is checked and kept in range', () => {
  expect(cleanButtonStyle({ height: 2, radius: 99, size: 100 })).toEqual({
    height: MIN_BUTTON_HEIGHT,
    radius: 32,
    size: 22,
  });
  expect(cleanButtonStyle({ height: 500 })?.height).toBe(MAX_BUTTON_HEIGHT);
  // Today's arrow is the arrow a button has unset.
  expect(cleanButtonStyle({ arrow: 'arrow' })).toBeNull();
  expect(cleanButtonStyle({ arrow: 'chevron' })).toEqual({ arrow: 'chevron' });
  const drawn = buttonStyleProps(TEST_VALUES);
  expect(drawn['data-button-style']).toBe(
    'fill ink height radius font weight size'
  );
  expect(drawn.style).toMatchObject({
    '--button-fill': '#FFF8F1',
    '--button-ink': '#9A3D1A',
    '--button-height': '2.75rem',
    '--button-radius': '0.75rem',
    '--button-font': 'var(--site-heading-font, var(--site-font))',
    '--button-weight': '800',
    '--button-text': '1rem',
  });
});

test('the words are checked against the fill at 4.5:1', () => {
  expect(buttonStyleIssue(TEST_VALUES)).toBeNull();
  const issue = buttonStyleIssue({ fill: '#FFF8F1', ink: '#F0B27A' });
  expect(issue?.ratio).toBeLessThan(4.5);
  expect(issue?.message).toMatch(/4\.5:1/);
  // One colour checked against the card's own other one.
  expect(buttonStyleIssue({ fill: '#ffffff' }, { ink: '#000000' })).toBeNull();
  expect(buttonStyleIssue({ radius: 4 })).toBeNull();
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

const card = (buttonStyle?: object, dir?: 'rtl') =>
  createElement(
    'div',
    { dir },
    createElement(LinkCard, {
      href: 'https://example.com/presets',
      title: 'Lightroom presets',
      look: 'text',
      tone: 'accent',
      actions: [
        { label: 'Get it', href: 'https://example.com/buy', arrow: true },
      ],
      buttonStyle,
    } as never)
  );

test.describe('in a browser', () => {
  test.skip(
    ({ isMobile }) => isMobile,
    'pointer heights are checked on desktop'
  );

  test('the test page’s button is reachable with settings alone', async ({
    page,
  }) => {
    await show(page, card(TEST_VALUES));
    const button = page.locator('[data-card-action="main"]');
    await expect(button).toHaveCSS('background-color', 'rgb(255, 248, 241)');
    await expect(button).toHaveCSS('color', 'rgb(154, 61, 26)');
    await expect(button).toHaveCSS('min-height', '44px');
    await expect(button).toHaveCSS('border-top-left-radius', '12px');
    await expect(button).toHaveCSS('font-weight', '800');
    await expect(button).toHaveCSS('font-size', '16px');
  });

  test('without a style the button keeps the card’s colours', async ({
    page,
  }) => {
    await show(page, card());
    const button = page.locator('[data-card-action="main"]');
    const before = await button.evaluate((el) => {
      const css = getComputedStyle(el);
      return [css.backgroundColor, css.color, css.minHeight, css.fontWeight];
    });
    await show(page, card({ arrow: 'arrow' }));
    expect(
      await button.evaluate((el) => {
        const css = getComputedStyle(el);
        return [css.backgroundColor, css.color, css.minHeight, css.fontWeight];
      })
    ).toEqual(before);
  });

  test('the arrow can be thin, a chevron or none, and turns in RTL', async ({
    page,
  }) => {
    const arrow = page.locator('[data-button-arrow]');
    await show(page, card({ arrow: 'thin' }));
    await expect(arrow).toHaveCSS('stroke-width', '1.25px');
    await show(page, card({ arrow: 'chevron' }));
    await expect(arrow.locator('path')).toHaveCSS('visibility', 'hidden');
    await expect(arrow).toHaveCSS('mask-image', /svg/);
    await show(page, card({ arrow: 'none' }));
    await expect(arrow).toBeHidden();
    await show(page, card({ arrow: 'thin' }, 'rtl'));
    await expect(arrow).toHaveCSS('scale', /^-1/);
  });

  test('the action card’s round arrow swaps the two colours', async ({
    page,
  }) => {
    await show(
      page,
      createElement(ActionCard, {
        title: 'Book a call',
        buttonLabel: 'Pick a time',
        href: 'https://example.com/book',
        buttonStyle: { fill: '#FFF8F1', ink: '#9A3D1A' },
      } as never)
    );
    const box = page.locator('[data-button-arrow-box]');
    await expect(box).toHaveCSS('background-color', 'rgb(154, 61, 26)');
    await expect(box).toHaveCSS('color', 'rgb(255, 248, 241)');
  });
});
