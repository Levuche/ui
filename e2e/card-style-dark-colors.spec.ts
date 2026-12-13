import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  CreatorTheme,
  LinkCard,
  SURFACE_SETTING,
  contrastRatio,
  surfaceIssue,
  surfaceProps,
  type BlockSurface,
  type SiteScheme,
} from '../src';

/*
 * A card's own colours in dark mode (BlockSurface.darkColor, ui#324): on an
 * Auto page, a device set to dark draws the card in them; everywhere else
 * nothing changes.
 */

const LIGHT: BlockSurface = { fill: 'solid', color: '#f97316' };
const BOTH: BlockSurface = { ...LIGHT, darkColor: '#1e3a8a' };

test('a card with no dark colour draws exactly as before', () => {
  const plain = surfaceProps(LIGHT);
  expect(plain['data-surface-dark']).toBeUndefined();
  expect(JSON.stringify(plain.style)).not.toContain('--surface-dark');
  // An unsafe dark colour, or one with no light colour, is the same as none.
  for (const surface of [
    { ...LIGHT, darkColor: 'url(x)' },
    { ...LIGHT, darkColor: 42 },
    { fill: 'solid', darkColor: '#1e3a8a' },
  ]) {
    const props = surfaceProps(surface);
    expect(props['data-surface-dark']).toBeUndefined();
    expect(JSON.stringify(props.style)).not.toContain('--surface-dark');
  }
  expect(surfaceProps({ fill: 'solid', darkColor: '#1e3a8a' })).toEqual(
    surfaceProps({ fill: 'solid' })
  );
});

test('a dark colour is worked out like the light one, words readable', () => {
  const props = surfaceProps(BOTH);
  expect(props['data-surface-dark']).toBe('');
  const style = props.style as Record<string, string>;
  // The light colours stay as they were.
  expect(style['--surface-color']).toBe(
    (surfaceProps(LIGHT).style as Record<string, string>)['--surface-color']
  );
  expect(
    contrastRatio(style['--surface-dark-ink'], style['--surface-dark-color'])
  ).toBeGreaterThanOrEqual(4.5);
  // A gradient gets its dark end, worked out when it's not given.
  const gradient = surfaceProps({ ...BOTH, fill: 'gradient' }).style as Record<
    string,
    string
  >;
  expect(gradient['--surface-dark-color-2']).toMatch(/^#[0-9a-f]{6}$/);
  // A tint keeps the colour as picked, and a button colour for the card.
  const soft = surfaceProps({ ...BOTH, fill: 'soft' }).style as Record<
    string,
    string
  >;
  expect(soft['--surface-dark-color']).toBe('#1e3a8a');
  expect(soft['--surface-dark-button']).toMatch(/^#[0-9a-f]{6}$/);
});

test('exact colours are checked in dark mode too', () => {
  // Fine in light, white words on near-white in dark.
  const issue = surfaceIssue({
    fill: 'solid',
    exact: true,
    ink: 'light',
    color: '#1e3a8a',
    darkColor: '#f1f5f9',
  });
  expect(issue).toMatchObject({ inDark: true });
  expect(issue!.message).toContain('in dark mode');
  expect(
    surfaceIssue({
      fill: 'solid',
      exact: true,
      ink: 'light',
      color: '#1e3a8a',
      darkColor: '#0f172a',
    })
  ).toBeNull();
});

test('every surface variable has its dark swap in tokens.css', () => {
  const css = readFileSync(
    new URL('../src/tokens.css', import.meta.url),
    'utf8'
  );
  for (const name of ['color', 'color-2', 'ink', 'button']) {
    expect(css).toContain(
      `--surface-${name}: var(--surface-dark-${name}) !important;`
    );
  }
  expect(css).toContain("[data-site='auto'] [data-surface-dark] {");
  expect(css).toContain("[data-site-version='dark'] [data-surface-dark] {");
});

test('the editor and agents get dark colours in the card style', () => {
  const fields = SURFACE_SETTING.fields as readonly { name: string }[];
  const names = fields.map((f) => f.name);
  // Right after the colours they stand in for.
  expect(names.indexOf('darkColor')).toBe(names.indexOf('color2') + 1);
  expect(names.indexOf('darkColor2')).toBe(names.indexOf('darkColor') + 1);
});

async function draw(
  page: Page,
  scheme: SiteScheme,
  surface: BlockSurface,
  preview?: SiteScheme
) {
  const html = renderToStaticMarkup(
    createElement(
      CreatorTheme,
      { theme: { scheme }, ...(preview ? { scheme: preview } : {}) },
      createElement(LinkCard, {
        href: 'https://example.com/presets',
        title: 'Lightroom presets',
        surface,
      })
    )
  );
  await page.goto('/');
  await page.evaluate((html) => {
    document.querySelector('#dark-test')?.remove();
    const box = document.createElement('div');
    box.id = 'dark-test';
    box.innerHTML = html;
    document.body.prepend(box);
  }, html);
  return page.locator('#dark-test [data-surface]').first();
}

/** Its colour now, and the light and dark ones it was given. */
const colours = (card: ReturnType<Page['locator']>) =>
  card.evaluate((el) => {
    const toRgb = (value: string) => {
      const probe = document.createElement('i');
      probe.style.color = value;
      document.body.append(probe);
      const rgb = getComputedStyle(probe).color;
      probe.remove();
      return rgb;
    };
    const own = (el as HTMLElement).style;
    return {
      now: getComputedStyle(el).backgroundColor,
      light: toRgb(own.getPropertyValue('--surface-color')),
      dark: toRgb(
        own.getPropertyValue('--surface-dark-color') || 'transparent'
      ),
    };
  });

test.describe('in a browser', () => {
  test('an Auto page on a dark device draws the card in its dark colour', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    const card = await draw(page, 'auto', BOTH);
    const { now, light, dark } = await colours(card);
    expect(now).toBe(dark);
    expect(now).not.toBe(light);
    // It follows the device as it changes.
    await page.emulateMedia({ colorScheme: 'light' });
    await expect.poll(async () => (await colours(card)).now).toBe(light);
  });

  test('an editor’s preview of the dark version shows it on any device', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    const card = await draw(page, 'auto', BOTH, 'dark');
    const { now, dark } = await colours(card);
    expect(now).toBe(dark);
  });

  test('light and dark pages ignore the dark colour', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    for (const scheme of ['light', 'dark'] as const) {
      const { now, light } = await colours(await draw(page, scheme, BOTH));
      expect(now, scheme).toBe(light);
    }
  });

  test('the card’s words stay readable on its dark colour', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    const card = await draw(page, 'auto', BOTH);
    const { fill, words } = await card.evaluate((el) => ({
      fill: getComputedStyle(el).backgroundColor,
      words: getComputedStyle(el).color,
    }));
    expect(contrastRatio(words, fill)).toBeGreaterThanOrEqual(4.5);
  });
});
