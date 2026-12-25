import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  badgeProps,
  cleanBadge,
  contrastRatio,
  CreatorTheme,
  LinkCard,
  type BlockBadge,
  type SiteScheme,
} from '../src';
import { BADGE_LOOK_KEYS } from '../src/system/section-defaults';
import { TAG_SETTING } from '../src/system/settings';

/*
 * A badge's own colour in dark mode (BlockBadge.darkColor, ui#324): on an
 * Auto page, a device set to dark draws the badge in it; everywhere else
 * nothing changes.
 */

const LIGHT: BlockBadge = { text: 'New', color: '#2E8B4E' };
const BOTH: BlockBadge = { ...LIGHT, darkColor: '#9be7b4' };

const props = (badge: BlockBadge) => badgeProps(cleanBadge(badge)!);

test('a badge without a dark colour writes exactly what it did', () => {
  const plain = props(LIGHT);
  expect(plain['data-badge-dark']).toBeUndefined();
  expect(JSON.stringify(plain.style)).not.toContain('--badge-dark');
  // An unsafe dark colour is the same as none.
  expect(props({ ...LIGHT, darkColor: 'url(x)' })).toEqual(plain);
});

test('a dark colour needs a colour of its own', () => {
  // With none, the page's button colour already follows the page into dark.
  const badge = cleanBadge({ text: 'New', darkColor: '#9be7b4' });
  expect(badge?.darkColor).toBeUndefined();
  expect(badgeProps(badge!)['data-badge-dark']).toBeUndefined();
});

test('a filled badge gets dark words worked out to read on its dark colour', () => {
  const style = props(BOTH).style;
  expect(props(BOTH)['data-badge-dark']).toBe('');
  const fill = style['--badge-dark-color']!;
  const ink = style['--badge-dark-ink']!;
  expect(fill).toBeTruthy();
  expect(contrastRatio(ink, fill)).toBeGreaterThanOrEqual(4.5);
  // Its light paint is as before.
  expect(style['--badge-color']).toBe(props(LIGHT).style['--badge-color']);
});

test('a tint or a line keeps its dark colour as picked, with no ink', () => {
  for (const look of ['soft', 'outline'] as const) {
    const style = props({ ...BOTH, style: look }).style;
    expect(style['--badge-dark-color'], look).toBe('#9be7b4');
    expect(style['--badge-dark-ink'], look).toBeUndefined();
  }
});

test('the page swaps the dark colour in on a dark device and in the dark preview', () => {
  const css = readFileSync('src/tokens.css', 'utf8');
  expect(css).toContain(
    "[data-site='auto'] [data-badge-dark] {\n    --badge-color: var(--badge-dark-color) !important;"
  );
  expect(css).toContain(
    "[data-site-version='dark'] [data-badge-dark] {\n  --badge-color: var(--badge-dark-color) !important;"
  );
});

test('the editor and agents get it just after the colour, and the page-wide badge look keeps it', () => {
  const fields =
    'fields' in TAG_SETTING ? TAG_SETTING.fields.map((f) => f.name) : [];
  expect(fields.indexOf('darkColor')).toBe(fields.indexOf('color') + 1);
  expect(BADGE_LOOK_KEYS).toContain('darkColor');
});

async function draw(
  page: Page,
  scheme: SiteScheme,
  badge: BlockBadge,
  preview?: SiteScheme
) {
  const html = renderToStaticMarkup(
    createElement(
      CreatorTheme,
      { theme: { scheme }, ...(preview ? { scheme: preview } : {}) },
      createElement(LinkCard, {
        href: 'https://example.com/presets',
        title: 'Lightroom presets',
        tag: badge,
      } as never)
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
  return page.locator('#dark-test [data-badge]').first();
}

/** Its fill now, its words now, and the light and dark fills it was given. */
const colours = (badge: ReturnType<Page['locator']>) =>
  badge.evaluate((el) => {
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
      words: getComputedStyle(el).color,
      light: toRgb(own.getPropertyValue('--badge-color')),
      dark: toRgb(own.getPropertyValue('--badge-dark-color') || 'transparent'),
    };
  });

test.describe('in a browser', () => {
  test('an Auto page on a dark device draws the badge in its dark colour', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    const badge = await draw(page, 'auto', BOTH);
    const { now, light, dark, words } = await colours(badge);
    expect(now).toBe(dark);
    expect(now).not.toBe(light);
    expect(contrastRatio(words, now)).toBeGreaterThanOrEqual(4.5);
    // It follows the device as it changes.
    await page.emulateMedia({ colorScheme: 'light' });
    await expect.poll(async () => (await colours(badge)).now).toBe(light);
  });

  test('an editor’s preview of the dark version shows it on any device', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    const { now, dark } = await colours(await draw(page, 'auto', BOTH, 'dark'));
    expect(now).toBe(dark);
  });

  test('light and dark pages ignore the dark colour', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    for (const scheme of ['light', 'dark'] as const) {
      const { now, light } = await colours(await draw(page, scheme, BOTH));
      expect(now, scheme).toBe(light);
    }
  });

  test('a soft badge in dark mode keeps the page’s words', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    const badge = await draw(page, 'auto', { ...BOTH, style: 'soft' });
    // A soft badge is a tint (color-mix) over what's behind it: paint the
    // nearest solid background, then the tint, and read the pixel back.
    const { words, painted } = await badge.evaluate((el) => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const pen = canvas.getContext('2d')!;
      let under: Element | null = el.parentElement;
      let behind = 'rgb(255, 255, 255)';
      while (under) {
        const fill = getComputedStyle(under).backgroundColor;
        if (
          fill &&
          fill !== 'transparent' &&
          !/,\s*0\)$|\/\s*0\)$/.test(fill)
        ) {
          behind = fill;
          break;
        }
        under = under.parentElement;
      }
      pen.fillStyle = behind;
      pen.fillRect(0, 0, 1, 1);
      pen.fillStyle = getComputedStyle(el).backgroundColor;
      pen.fillRect(0, 0, 1, 1);
      const [r, g, b] = pen.getImageData(0, 0, 1, 1).data;
      return {
        words: getComputedStyle(el).color,
        painted: `rgb(${r}, ${g}, ${b})`,
      };
    });
    expect(
      contrastRatio(words, painted),
      `${words} on ${painted}`
    ).not.toBeNull();
    expect(contrastRatio(words, painted)!).toBeGreaterThanOrEqual(4.5);
  });
});
