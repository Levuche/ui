import { readFileSync, readdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { createElement as h, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  badgeProps,
  BLOCKS,
  cleanBadge,
  CreatorTheme,
  LinkCard,
  LinkList,
  type BlockBadge,
} from '../src';
import { TAG_SETTING } from '../src/system/settings';

/*
 * A badge's own details (ui#310): a line, its words' size, spacing and
 * capitals, and a move from its place, on sections, collection items and
 * link list rows. A badge without them draws as before.
 */

test('a badge without its own details writes what it did', () => {
  const badge = cleanBadge({ text: 'New', color: '#2E8B4E', tilt: -3 })!;
  expect(Object.keys(badge).sort()).toEqual(
    ['color', 'corner', 'place', 'style', 'text', 'tilt'].sort()
  );
  const props = badgeProps(badge);
  expect(
    Object.keys(props).filter((key) => key.startsWith('data-badge-'))
  ).toEqual(['data-badge-own']);
  expect(Object.keys(props.style).sort()).toEqual(
    ['--badge-color', '--badge-ink', '--badge-tilt'].sort()
  );
});

test('its details are checked and brought within their limits', () => {
  expect(
    cleanBadge({
      text: 'New',
      line: 'url(x)',
      lineWidth: 9,
      size: 4,
      spacing: 1.27,
      caps: 'yes',
      x: -40,
      y: 3.4,
    })
  ).toMatchObject({ lineWidth: 4, size: 10, spacing: 1.3, x: -24, y: 3 });
  const clean = cleanBadge({ text: 'New', line: 'url(x)', caps: 'yes' })!;
  expect(clean.line).toBeUndefined();
  expect(clean.caps).toBeUndefined();
  // No move at all is no offset.
  expect(
    badgeProps(cleanBadge({ text: 'New', x: 0, y: 0 })!)
  ).not.toHaveProperty('data-badge-offset');
});

test('the settings reach sections, collection items and link list rows', () => {
  const names = TAG_SETTING.fields.map((field) => field.name);
  for (const name of [
    'line',
    'lineWidth',
    'size',
    'spacing',
    'caps',
    'x',
    'y',
  ]) {
    expect(names).toContain(name);
  }
  const fieldsOf = (id: string, list: string) => {
    const block = BLOCKS.find((b) => b.id === id)!;
    const setting = block.settings.find((s) => s.name === list) as unknown as {
      fields: { name: string }[];
    };
    return setting.fields.map((field) => field.name);
  };
  expect(fieldsOf('link-list', 'links')).toContain('tag');
  expect(fieldsOf('collection', 'items')).toContain('tag');
});

const CSS = readdirSync('gallery-dist/assets')
  .filter((file) => file.endsWith('.css'))
  .map((file) => readFileSync(`gallery-dist/assets/${file}`, 'utf8'))
  .join('\n');

async function show(page: Page, element: ReactNode, dir = 'ltr') {
  await page.setContent(
    `<!doctype html><html dir="${dir}"><head><style>${CSS}</style></head><body style="margin:0;width:390px;padding:24px">${renderToStaticMarkup(
      h(CreatorTheme, { theme: { scheme: 'light' } }, element)
    )}</body></html>`
  );
}

/** The test's badge, with settings only. */
const TEST_BADGE: BlockBadge = {
  text: 'New',
  color: '#2E8B4E',
  line: '#FFF4E0',
  lineWidth: 2,
  size: 11,
  spacing: 1.3,
  caps: true,
};

const luminance = (rgb: string) => {
  const [r, g, b] = rgb
    .match(/\d+(\.\d+)?/g)!
    .slice(0, 3)
    .map(Number)
    .map((c) => {
      const v = c / 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};

test.describe('in a browser', () => {
  test('the test’s badge: line, 11 px capitals, spacing, words at 4.5:1', async ({
    page,
  }) => {
    await show(
      page,
      h(LinkCard, {
        href: 'https://example.com',
        title: 'Presets',
        tag: TEST_BADGE,
      } as never)
    );
    const style = await page.locator('[data-badge]').evaluate((el) => {
      const s = getComputedStyle(el);
      return {
        border: s.borderTopWidth,
        line: s.borderTopColor,
        size: s.fontSize,
        caps: s.textTransform,
        spacing: s.letterSpacing,
        fill: s.backgroundColor,
        ink: s.color,
      };
    });
    expect(style).toMatchObject({
      border: '2px',
      line: 'rgb(255, 244, 224)',
      size: '11px',
      caps: 'uppercase',
    });
    expect(parseFloat(style.spacing)).toBeCloseTo(1.3, 1);
    const [a, b] = [luminance(style.fill), luminance(style.ink)].sort(
      (x, y) => y - x
    );
    expect((a! + 0.05) / (b! + 0.05)).toBeGreaterThanOrEqual(4.5);
  });

  test('a badge without details looks as it did', async ({ page }) => {
    await show(
      page,
      h(LinkCard, {
        href: 'https://example.com',
        title: 'Presets',
        tag: { text: 'New' },
      } as never)
    );
    const style = await page.locator('[data-badge]').evaluate((el) => {
      const s = getComputedStyle(el);
      return [
        s.borderTopWidth,
        s.fontSize,
        s.textTransform,
        s.letterSpacing,
        s.translate,
      ];
    });
    expect(style).toEqual(['0px', '12px', 'none', 'normal', 'none']);
  });

  for (const dir of ['ltr', 'rtl']) {
    test(`a pinned badge moves by its offset (${dir})`, async ({ page }) => {
      const at = async (tag: BlockBadge) => {
        await show(
          page,
          h(LinkCard, {
            href: 'https://example.com',
            title: 'Presets',
            tag,
          } as never),
          dir
        );
        return (await page.locator('[data-badge]').boundingBox())!;
      };
      const pinned: BlockBadge = {
        text: 'New',
        place: 'inside',
        corner: 'top-end',
      };
      const before = await at(pinned);
      const after = await at({ ...pinned, x: -8, y: 6 });
      // Towards the start side by 8 px: left in English, right in Arabic.
      expect(Math.round(after.x - before.x)).toBe(dir === 'ltr' ? -8 : 8);
      expect(Math.round(after.y - before.y)).toBe(6);
    });
  }

  test('a link list row carries a badge, above it or pinned to it', async ({
    page,
  }) => {
    await show(
      page,
      h(LinkList, {
        links: [
          { label: 'Plain', href: 'https://example.com/a' },
          {
            label: 'With a badge',
            href: 'https://example.com/b',
            tag: TEST_BADGE,
          },
          {
            label: 'Pinned',
            href: 'https://example.com/c',
            tag: { ...TEST_BADGE, place: 'inside', corner: 'top-end' },
          },
        ],
      } as never)
    );
    const rows = page.locator('[data-block="link-list"] li');
    await expect(rows.nth(0).locator('[data-badge]')).toHaveCount(0);
    const above = await rows.nth(1).evaluate((li) => {
      const badge = li.querySelector('[data-badge]')!.getBoundingClientRect();
      const link = li.querySelector('a')!.getBoundingClientRect();
      return badge.bottom <= link.top;
    });
    expect(above).toBe(true);
    const inside = await rows.nth(2).evaluate((li) => {
      const badge = li.querySelector('[data-badge]')!.getBoundingClientRect();
      const row = li.getBoundingClientRect();
      return (
        badge.top >= row.top &&
        badge.right <= row.right &&
        badge.bottom <= row.bottom
      );
    });
    expect(inside).toBe(true);
    // A row without a badge is drawn as it was.
    expect(await rows.nth(0).getAttribute('class')).toBe('m-0 min-w-0');
  });
});
