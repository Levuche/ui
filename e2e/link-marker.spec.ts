import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from '@playwright/test';
import { CardMediaView } from '../src/molecules/card-media';
import { FeaturedLink, LinkList } from '../src/organisms/links';
import { LinkCard } from '../src/organisms/link-tiles';
import { CreatorHeader } from '../src/organisms/profile';
import { cleanCardMedia } from '../src/system/card-media';
import { contrastRatio } from '../src/system/contrast';
import {
  iconTileStyle,
  linkMarker,
  verifiedTickStyle,
} from '../src/system/link-marker';
import { WORDS_DE } from '../src/system/words/de';
import { WORDS_EN } from '../src/system/words/en';
import { WORDS_ES } from '../src/system/words/es';
import { WORDS_FR } from '../src/system/words/fr';
import { WORDS_HI } from '../src/system/words/hi';
import { WORDS_PT } from '../src/system/words/pt';

/* Icons and markers (C16): the end of a link, icon tiles, the tick. No browser. */

const html = (type: unknown, props: object) =>
  renderToStaticMarkup(createElement(type as never, props));

/** The round arrow as rows drew it before markers (ui 0.15.0), with its part name (ui#305). */
const OLD_ARROW =
  '<span aria-hidden="true" data-part="arrow-circle" class="bg-site-surface-2 flex size-8 flex-none items-center justify-center rounded-full"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" class="rtl:-scale-x-100"><path d="M5 12h14M13 6l6 6-6 6"></path></svg></span>';

test('the marker follows the setting, and the address for auto', () => {
  expect(linkMarker(undefined, 'https://a.com')).toBeNull();
  expect(linkMarker(undefined, 'https://a.com', 'arrow')).toBe('arrow');
  expect(linkMarker('sideways', '/x', 'arrow')).toBe('arrow');
  expect(linkMarker('none', '/x', 'arrow')).toBeNull();
  expect(linkMarker('arrow', 'https://a.com')).toBe('arrow');
  expect(linkMarker('external', '/guides')).toBe('external');
  expect(linkMarker('auto', 'https://youtube.com/@gui')).toBe('external');
  expect(linkMarker('auto', 'HTTP://a.com')).toBe('external');
  expect(linkMarker('auto', '/guides')).toBe('arrow');
  expect(linkMarker('auto', '#guides')).toBe('arrow');
  expect(linkMarker('auto', 'mailto:a@b.com')).toBe('arrow');
  expect(linkMarker('auto', 'javascript:alert(1)')).toBe('arrow');
});

test('a list with no marker draws its rows as before', () => {
  const links = [
    { label: 'Guides', href: '/guides', trailing: 'arrow' },
    { label: 'Course', href: 'https://a.com', trailing: '$49' },
    { label: 'Blog', href: 'https://b.com' },
  ];
  const out = html(LinkList, { links });
  expect(out).toContain(OLD_ARROW);
  expect(out).toContain('$49');
  expect(out).not.toContain('data-link-marker');
  expect(out.match(/rounded-full/g)).toHaveLength(1);
});

test('a list marks each row by its address, and a row’s own end wins', () => {
  const out = html(LinkList, {
    marker: 'auto',
    links: [
      { label: 'Guides', href: '/guides' },
      { label: 'Portfolio', href: 'https://example.com' },
      { label: 'Course', href: 'https://a.com', trailing: '$49' },
      { label: 'Shop', href: '/shop', trailing: 'external' },
    ],
  });
  const rows = out.split('<li').slice(1);
  expect(rows[0]).toContain(OLD_ARROW);
  expect(rows[1]).toContain('data-link-marker="external"');
  expect(rows[1]).toContain('<span class="sr-only">(another site)</span>');
  expect(rows[2]).toContain('$49');
  expect(rows[2]).not.toContain('data-link-marker');
  expect(rows[3]).toContain('data-link-marker="external"');
  // A marker keyword isn't shown as words.
  expect(rows[3]).not.toContain('>external<');
});

test('↗ is read in the page’s language', () => {
  for (const words of [
    WORDS_DE,
    WORDS_EN,
    WORDS_ES,
    WORDS_FR,
    WORDS_HI,
    WORDS_PT,
  ]) {
    expect(words.linkMarker.otherSite.trim()).not.toBe('');
  }
});

test('a link card keeps its arrow unless a marker says otherwise', () => {
  const base = { href: 'https://a.com', title: 'My site', look: 'text' };
  expect(html(LinkCard, base)).toContain(OLD_ARROW);
  expect(html(LinkCard, { ...base, arrow: false })).not.toContain(
    'rounded-full'
  );
  const none = html(LinkCard, { ...base, marker: 'none' });
  expect(none).not.toContain('rounded-full');
  expect(none).not.toContain('data-link-marker');
  const auto = html(LinkCard, { ...base, arrow: false, marker: 'auto' });
  expect(auto).toContain('data-link-marker="external"');
});

test('a featured link shows a marker only when one is chosen', () => {
  const base = { href: 'https://a.com', title: 'Launch' };
  expect(html(FeaturedLink, base)).not.toContain('data-link-marker');
  const out = html(FeaturedLink, { ...base, marker: 'external' });
  expect(out).toContain('data-link-marker="external"');
  expect(out).toContain('(another site)');
});

test('an icon tile takes its own colour and keeps its icon readable', () => {
  const peach = iconTileStyle('#ffd9c2');
  expect(peach?.backgroundColor).toBe('#ffd9c2');
  expect(
    contrastRatio(String(peach?.color), String(peach?.backgroundColor))
  ).toBeGreaterThanOrEqual(3);
  for (const color of ['#000000', '#ffff00', '#7f7f7f', '#1d9bf0']) {
    const style = iconTileStyle(color);
    expect(
      contrastRatio(String(style?.color), String(style?.backgroundColor))
    ).toBeGreaterThanOrEqual(3);
  }
  expect(iconTileStyle(undefined)).toBeUndefined();
  expect(iconTileStyle('')).toBeUndefined();
  expect(iconTileStyle('red; background: url(x)')).toBeUndefined();
});

test('a list row shows an emoji in a tile of the list’s or its own colour', () => {
  const out = html(LinkList, {
    iconColor: '#ffd9c2',
    links: [
      { label: 'Guides', href: '/guides', emoji: '📘' },
      { label: 'Course', href: '/course', emoji: '🎓', iconColor: '#c2e0ff' },
      { label: 'Blog', href: '/blog' },
    ],
  });
  const rows = out.split('<li').slice(1);
  expect(rows[0]).toContain('data-icon-tile=""');
  expect(rows[0]).toContain('background-color:#ffd9c2');
  expect(rows[0]).toContain('📘');
  expect(rows[1]).toContain('background-color:#c2e0ff');
  // No icon, so no tile to colour.
  expect(rows[2]).not.toContain('data-icon-tile');
  // The creator's emoji is drawn over the icon the app gives every row.
  const overApp = html(LinkList, {
    links: [
      {
        label: 'Guides',
        href: '/guides',
        emoji: '📘',
        icon: createElement('svg', { 'data-app-icon': '' }),
      },
    ],
  });
  expect(overApp).toContain('📘');
  expect(overApp).not.toContain('data-app-icon');
  // Without a colour, the tile is drawn as before.
  const plain = html(LinkList, {
    links: [{ label: 'Guides', href: '/guides', emoji: '📘' }],
  });
  expect(plain).not.toContain('data-icon-tile');
  expect(plain).toContain('bg-site-surface-2 rounded-block-inner');
});

test('a card’s icon tile takes its own colour', () => {
  const media = cleanCardMedia({ type: 'icon', icon: '📦', color: '#ffd9c2' });
  expect(media?.color).toBe('#ffd9c2');
  expect(html(CardMediaView, { media })).toContain('background-color:#ffd9c2');
  const plain = cleanCardMedia({ type: 'icon', icon: '📦' });
  expect(plain).not.toHaveProperty('color');
  expect(html(CardMediaView, { media: plain })).not.toContain('style=');
});

test('the verified tick takes its own colour and stays readable', () => {
  const blue = verifiedTickStyle('#1d9bf0');
  expect(blue?.color).toBe('#ffffff');
  expect(
    contrastRatio('#ffffff', String(blue?.backgroundColor))
  ).toBeGreaterThanOrEqual(3);
  const yellow = verifiedTickStyle('#ffd400');
  expect(yellow?.backgroundColor).toBe('#ffd400');
  expect(yellow?.color).not.toBe('#ffffff');
  expect(verifiedTickStyle('nope')).toBeUndefined();

  const tick = (props: object) =>
    /<span[^>]*data-tick=""[^>]*>/.exec(
      html(CreatorHeader, { name: 'Gui', verified: true, ...props })
    )?.[0];
  expect(tick({})).not.toContain('style=');
  expect(tick({ verifiedColor: '#1d9bf0' })).toContain('color:#ffffff');
});
