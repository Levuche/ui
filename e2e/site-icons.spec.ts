import { expect, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  CARD_ACTIONS_SETTINGS,
  CreatorTheme,
  FeaturedLink,
  LinkList,
  SITE_ICON_LABELS,
  SITE_ICON_NAMES,
  SiteIcon,
  contrastRatio,
  fitsSetting,
  isSiteIconName,
} from '../src';
import { blockInfo } from '../src/system/registry';

/*
 * The icon set a creator picks from for a link row (ui#325): inline line
 * icons, drawn in the row tile's own colours.
 */

const html = (node: Parameters<typeof renderToStaticMarkup>[0]) =>
  renderToStaticMarkup(node);

const row = (link: Record<string, unknown>) =>
  html(
    createElement(LinkList, {
      links: [
        { label: 'New songs', href: 'https://example.com/music', ...link },
      ],
    })
  );

test('every icon has a name, a label and a drawing', () => {
  expect(new Set(SITE_ICON_NAMES).size).toBe(SITE_ICON_NAMES.length);
  expect(Object.keys(SITE_ICON_LABELS).sort()).toEqual(
    [...SITE_ICON_NAMES].sort()
  );
  for (const name of SITE_ICON_NAMES) {
    const svg = html(createElement(SiteIcon, { name }));
    expect(svg, name).toContain(`data-site-icon="${name}"`);
    // Decorative: the link's words name it.
    expect(svg).toContain('aria-hidden="true"');
    // In the colour of the words around it.
    expect(svg).toContain('currentColor');
    expect(svg).not.toMatch(/<script|href=|url\(/);
  }
});

test('a name not in the set draws nothing', () => {
  for (const name of ['nope', '', 42, null, '<svg>'] as unknown[]) {
    expect(isSiteIconName(name)).toBe(false);
    expect(html(createElement(SiteIcon, { name: name as never }))).toBe('');
  }
});

test('a link row shows the picked icon in its small tile', () => {
  const drawn = row({ iconName: 'music' });
  expect(drawn).toContain('data-site-icon="music"');
  expect(drawn).toMatch(/data-part="icon"[^>]*>\s*<svg/);
});

test('an emoji wins over the icon, and an unknown name changes nothing', () => {
  const emoji = row({ emoji: '🎵', iconName: 'music' });
  expect(emoji).toContain('🎵');
  expect(emoji).not.toContain('data-site-icon');
  expect(row({ iconName: 'nope' })).toBe(row({}));
});

test('the editor and agents get the icon as a choice of the set', () => {
  const links = blockInfo('link-list')?.settings.find(
    (s) => s.name === 'links'
  );
  const fields = links && 'fields' in links ? links.fields : [];
  const field = fields?.find((f) => f.name === 'iconName');
  expect(field).toMatchObject({ type: 'choice', options: SITE_ICON_NAMES });
  expect(fitsSetting(field!, 'music')).toBe(true);
  expect(fitsSetting(field!, 'nope')).toBe(false);
  // Right after the emoji it gives way to.
  const names = fields!.map((f) => f.name);
  expect(names.indexOf('iconName')).toBe(names.indexOf('emoji') + 1);
});

const card = (actions: Record<string, unknown>[]) =>
  html(
    createElement(FeaturedLink, {
      href: 'https://example.com/festival',
      title: 'Chai Festival',
      actions: actions as never,
    })
  );

test('a card button starts with the picked icon, and only that one', () => {
  const drawn = card([
    { label: 'Buy ticket', href: 'https://example.com/t', icon: 'ticket' },
    { label: 'Watch trailer', href: 'https://example.com/v' },
  ]);
  const main = drawn.match(/data-card-action="main"[\s\S]*?<\/a>/)![0];
  const second = drawn.match(/data-card-action="second"[\s\S]*?<\/a>/)![0];
  expect(main).toContain('data-site-icon="ticket"');
  // Before the words.
  expect(main.indexOf('data-site-icon')).toBeLessThan(
    main.indexOf('Buy ticket')
  );
  expect(second).not.toContain('data-site-icon');
});

test('a card button with no icon, or an unknown one, draws as before', () => {
  const plain = [{ label: 'Buy ticket', href: 'https://example.com/t' }];
  expect(card([{ ...plain[0], icon: 'nope' }])).toBe(card(plain));
  expect(card([{ ...plain[0], icon: 42 }])).toBe(card(plain));
});

test('the editor and agents get the card button icon as a choice of the set', () => {
  const list = CARD_ACTIONS_SETTINGS.find((s) => s.name === 'actions')!;
  const fields = list.fields as readonly { name: string }[];
  const field = fields.find((f) => f.name === 'icon')!;
  expect(field).toMatchObject({ type: 'choice', options: SITE_ICON_NAMES });
  expect(fitsSetting(field as never, 'ticket')).toBe(true);
  expect(fitsSetting(field as never, 'nope')).toBe(false);
  // Beside the arrow, the button's other mark.
  const names = fields.map((f) => f.name);
  expect(names.indexOf('arrow')).toBe(names.indexOf('icon') + 1);
});

test.describe('in a browser', () => {
  test('a card button icon takes each button style’s own text colour', async ({
    page,
  }) => {
    await page.goto('/');
    for (const scheme of ['light', 'dark'] as const) {
      const markup = html(
        createElement(
          CreatorTheme,
          { theme: { scheme } },
          createElement(
            'div',
            null,
            ...[
              ['solid', 'outline'],
              ['soft', 'text'],
            ].map((styles, key) =>
              createElement(FeaturedLink, {
                key,
                href: 'https://example.com/festival',
                title: 'Chai Festival',
                actions: styles.map((style) => ({
                  label: 'Buy ticket',
                  href: 'https://example.com/t',
                  icon: 'ticket',
                  style,
                })) as never,
              })
            )
          )
        )
      );
      const pairs = await page.evaluate((markup) => {
        document.querySelector('#icon-test')?.remove();
        const box = document.createElement('div');
        box.id = 'icon-test';
        box.innerHTML = markup;
        document.body.prepend(box);
        return [...box.querySelectorAll('[data-card-actions] a')].map((a) => ({
          button: getComputedStyle(a).color,
          icon: getComputedStyle(a.querySelector('[data-site-icon]')!).color,
          height: a.querySelector('svg')!.getBoundingClientRect().height,
        }));
      }, markup);
      // Every style, two cards of two.
      expect(pairs).toHaveLength(4);
      for (const pair of pairs) {
        expect(pair.icon, scheme).toBe(pair.button);
        expect(pair.height).toBe(16);
      }
    }
  });

  test('the icon reads at 3:1 on a tile in its own colour', async ({
    page,
  }) => {
    await page.goto('/');
    for (const iconColor of ['#facc15', '#1d4ed8', '#16a34a']) {
      const markup = html(
        createElement(
          CreatorTheme,
          { theme: { scheme: 'light' } },
          createElement(LinkList, {
            links: [
              {
                label: 'New songs',
                href: 'https://example.com/music',
                iconName: 'music',
                iconColor,
              },
            ],
          })
        )
      );
      const { ink, fill } = await page.evaluate((markup) => {
        document.querySelector('#icon-test')?.remove();
        const box = document.createElement('div');
        box.id = 'icon-test';
        box.innerHTML = markup;
        document.body.prepend(box);
        const svg = box.querySelector('[data-site-icon]')!;
        // The nearest box behind the icon with a colour of its own.
        let tile: Element | null = svg.parentElement;
        while (
          tile &&
          getComputedStyle(tile).backgroundColor === 'rgba(0, 0, 0, 0)'
        ) {
          tile = tile.parentElement;
        }
        return {
          ink: getComputedStyle(svg).color,
          fill: getComputedStyle(tile!).backgroundColor,
        };
      }, markup);
      expect(contrastRatio(ink, fill), iconColor).toBeGreaterThanOrEqual(3);
    }
  });
});
