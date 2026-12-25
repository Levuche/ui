import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from '@playwright/test';
import * as ui from '../src';
import { filled } from '../src/system/filled';
import type { SettingField } from '../src/system/settings';
import {
  BLOCKS,
  BLOCK_COMPONENT,
  appProps,
  leastProps,
  sampleProps,
} from './setting-samples';

/*
 * A field a creator left blank takes no space on the page: no empty line,
 * heading, caption, tile or card, with its gap and margin. Every block is
 * rendered with only what it needs, then with each optional field blank (an
 * empty string, only spaces, only a line break, an empty list, no
 * picture), and it may not draw a single element more.
 */

type Props = Record<string, unknown>;

const BLANKS = ['', '   ', '\n'];

/**
 * Blocks that show something on purpose when there's no picture: initials
 * or an icon in the picture's place, so the block still reads as itself.
 */
const PICTURE_STAND_INS: Record<string, string> = {
  'logo-tile': 'the tile shows the name’s first letter',
  'link-chip': 'the chip shows a link icon',
  'message-card': 'the person’s initials',
  'now-playing': 'a music note on the cover',
  'audio-player': 'a music note on the cover',
  'social-card': 'the person’s initials',
  'youtube-video': 'the title and YouTube’s name beside the play button',
};

const elements = (html: string) => (html.match(/<[a-zA-Z]/g) ?? []).length;

function blanksOf(field: SettingField): unknown[] {
  switch (field.type) {
    case 'text':
    case 'longText':
      return BLANKS;
    case 'link':
    case 'dateTime':
      return [''];
    case 'list':
      return [[]];
    case 'picture':
      return [null, ''];
    default:
      return [];
  }
}

for (const block of BLOCKS) {
  test(`${block.id}: a blank field takes no space`, () => {
    const Component = BLOCK_COMPONENT(block);
    const app = appProps(block);
    const render = (props: Props) =>
      renderToStaticMarkup(createElement(Component, { ...app, ...props }));
    const least = leastProps(block.settings, block.id);
    const base = elements(render(least));
    const extra: string[] = [];
    for (const field of block.settings as readonly SettingField[]) {
      if (field.forApp || field.required) continue;
      for (const blank of blanksOf(field)) {
        if (field.type === 'picture' && block.id in PICTURE_STAND_INS) break;
        const count = elements(render({ ...least, [field.name]: blank }));
        if (count > base) extra.push(`${field.name}=${JSON.stringify(blank)}`);
      }
      // An item in a list with one of its own optional fields blank.
      if (field.type !== 'list' || !field.fields) continue;
      const item = (sampleProps([field], block.id)[field.name] as Props[])?.[0];
      if (!item || typeof item !== 'object') continue;
      for (const sub of field.fields) {
        if (sub.forApp || sub.required) continue;
        const without: Props = { ...item };
        delete without[sub.name];
        const plain = elements(render({ ...least, [field.name]: [without] }));
        for (const blank of blanksOf(sub)) {
          const count = elements(
            render({ ...least, [field.name]: [{ ...item, [sub.name]: blank }] })
          );
          if (count > plain)
            extra.push(`${field.name}[].${sub.name}=${JSON.stringify(blank)}`);
        }
      }
    }
    expect(extra, 'blank fields that still draw something').toEqual([]);
  });
}

test('filled: nothing, empty strings and spaces are blank', () => {
  for (const blank of [undefined, null, false, '', '  ', '\n\t'])
    expect(filled(blank)).toBe(false);
  for (const value of ['a', ' a ', 0, true, createElement('b')])
    expect(filled(value)).toBe(true);
});

test('social icons with no links and an event list with nothing draw nothing', () => {
  expect(
    renderToStaticMarkup(createElement(ui.SocialIcons, { links: [] }))
  ).toBe('');
  expect(renderToStaticMarkup(createElement(ui.EventList, { data: [] }))).toBe(
    ''
  );
  expect(renderToStaticMarkup(createElement(ui.EventList, {}))).toBe('');
  // Still there while it loads, and with a title the creator typed.
  expect(
    renderToStaticMarkup(createElement(ui.EventList, { loading: true }))
  ).toContain('data-block="event-list"');
  expect(
    renderToStaticMarkup(
      createElement(ui.EventList, { data: [], title: 'Shows' })
    )
  ).not.toContain('<ul');
});

test('the grid sets no row height of its own, so a short block stays short', () => {
  const html = renderToStaticMarkup(
    createElement(ui.SiteGrid, {
      blocks: [
        {
          id: 'profile',
          kind: 'profile',
          children: createElement(ui.CreatorHeader, { name: 'Test' }),
        },
      ],
    })
  );
  expect(html).toContain('auto-rows-auto');
  expect(html).not.toMatch(/auto-rows-\[minmax/);
  // No row gap, which would add space for every row a block spans.
  expect(html).toContain('gap-x-4');
  expect(html).not.toMatch(/[" ]gap-4[" ]/);
});
