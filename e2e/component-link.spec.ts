import { expect, test } from '@playwright/test';
import {
  COMPONENT_LINK_PATH,
  MAX_COMPONENT_LINK_LENGTH,
  componentLink,
  readComponentLink,
} from '../src';

/*
 * Component links (component-link.ts): a block and its settings as an
 * address, written by the public gallery and read by the page editor when
 * it's pasted. No browser.
 */

const ORIGIN = 'https://levuche.com';
const ORIGINS = [ORIGIN, 'https://dev.levuche.com'];
const encoded = (text: string) => Buffer.from(text).toString('base64url');

test('a link reads back as the block and its settings', () => {
  const settings = {
    name: 'Asha Rao',
    tagline: 'Recipes from my grandmother’s kitchen, café notes ✨',
    layout: 'row',
    verified: true,
    avatarSize: 96,
    tone: 'accent',
  };
  const link = componentLink(ORIGIN, 'creator-header', settings);
  const page = `${ORIGIN}${COMPONENT_LINK_PATH}creator-header?`;
  expect(link.startsWith(page)).toBe(true);
  expect(link).not.toMatch(/\s/);
  expect(readComponentLink(link, ORIGINS)).toEqual({
    id: 'creator-header',
    settings,
  });
});

test('a block with no settings links to its plain page', () => {
  const link = componentLink(`${ORIGIN}/`, 'spacer');
  expect(link).toBe(`${ORIGIN}/components/spacer`);
  expect(readComponentLink(link, ORIGINS)).toEqual({
    id: 'spacer',
    settings: {},
  });
});

test('settings that do not fit, and pictures, are left out', () => {
  const link = componentLink(ORIGIN, 'creator-header', {
    name: 'Asha',
    avatar: 'https://example.com/me.jpg',
    layout: 'sideways',
    avatarSize: 9000,
    madeUp: 'x',
  });
  expect(readComponentLink(link, ORIGINS)).toEqual({
    id: 'creator-header',
    settings: { name: 'Asha' },
  });
});

test('pictures inside list items are left out, their words kept', () => {
  const link = componentLink(ORIGIN, 'testimonials', {
    items: [
      {
        quote: 'Lovely.',
        name: 'Meera',
        avatar: 'https://example.com/a.jpg',
      },
    ],
  });
  const read = readComponentLink(link, ORIGINS);
  expect(read?.id).toBe('testimonials');
  const items = (read?.settings.items ?? []) as Record<string, unknown>[];
  expect(items).toHaveLength(1);
  expect(items[0].avatar).toBeUndefined();
  expect(items[0].quote).toBe('Lovely.');
});

test('a hand-made link is checked as strictly as one the gallery wrote', () => {
  const settings = JSON.stringify({
    name: 'Asha',
    layout: 'row',
    nameTint: 'url(javascript:alert(1))',
  });
  const page = `${ORIGIN}/components/creator-header?settings=`;
  expect(readComponentLink(page + encoded(settings), ORIGINS)).toEqual({
    id: 'creator-header',
    settings: { name: 'Asha', layout: 'row' },
  });
});

test('anything else is not a component link', () => {
  const good = componentLink(ORIGIN, 'spacer', { rows: 2 });
  const spacer = `${ORIGIN}/components/spacer?settings=`;
  for (const text of [
    '',
    'hello',
    good.replace(ORIGIN, 'https://evil.example'),
    good.replace(ORIGIN, 'http://levuche.com'),
    `${ORIGIN}/pricing`,
    `${ORIGIN}/components/not-a-block`,
    `${ORIGIN}/components/%E0%A4`,
    `${spacer}%%%`,
    `${spacer}${encoded('[1,2]')}`,
    `${spacer}${encoded('not json')}`,
    `${good} and more words`,
    `${spacer}${'a'.repeat(MAX_COMPONENT_LINK_LENGTH)}`,
  ])
    expect(readComponentLink(text, ORIGINS), text).toBeNull();
});

test('a link that could run code or hide where it goes is left out', () => {
  for (const href of [
    'javascript:alert(1)',
    'https://good.example@evil.example',
  ]) {
    const link = componentLink(ORIGIN, 'link-card', { href, title: 'Shop' });
    expect(readComponentLink(link, ORIGINS), href).toEqual({
      id: 'link-card',
      settings: { title: 'Shop' },
    });
  }
});
