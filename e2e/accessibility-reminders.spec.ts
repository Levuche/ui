import { expect, test } from '@playwright/test';
import {
  BLOCKS,
  customStyleIssues,
  customStyleWarnings,
  pictureDescriptionIssues,
} from '../src';
import type { SettingField } from '../src/system/settings';

/* What an editor reminds a creator of: never a reason to refuse (app#734). */

const pic = 'https://cdn.example.com/a.jpg';

test('a picture with no words beside it and no description is listed', () => {
  const props = {
    platform: 'instagram',
    tile: '2x2',
    name: 'Mia',
    pictures: [{ src: pic }, { src: pic, alt: 'A blue mug' }, { src: '' }],
  };
  expect(pictureDescriptionIssues('social-card', props)).toEqual([
    { path: ['pictures', 0, 'alt'], label: 'What it shows' },
  ]);
  // A small card draws none of them, so nothing is asked.
  expect(
    pictureDescriptionIssues('social-card', { ...props, tile: '1x1' })
  ).toEqual([]);
  expect(
    pictureDescriptionIssues('social-card', {
      ...props,
      pictures: [{ src: { src: pic }, alt: '  ' }],
    })
  ).toHaveLength(1);
});

test('a picture beside its own title, or fanned out in a card, is not', () => {
  expect(
    pictureDescriptionIssues('link-card', { title: 'Shop', image: pic })
  ).toEqual([]);
  const covers = {
    media: { type: 'covers', covers: [{ src: pic }, { src: pic }] },
  };
  expect(
    pictureDescriptionIssues('link-card', { title: 'Shop', ...covers })
  ).toEqual([]);
  // With no title, nothing names them.
  expect(pictureDescriptionIssues('link-card', covers)).toEqual([
    { path: ['media', 'covers', 0, 'alt'], label: 'What it shows' },
    { path: ['media', 'covers', 1, 'alt'], label: 'What it shows' },
  ]);
  // An emoji isn't words.
  expect(
    pictureDescriptionIssues('link-card', {
      media: { type: 'icon', src: pic, icon: '📦' },
    })
  ).toHaveLength(1);
});

test('unknown sections and bad values are left alone', () => {
  expect(pictureDescriptionIssues('nope', { image: pic })).toEqual([]);
  for (const bad of [undefined, null, 'x', [], { pictures: 'x' }]) {
    expect(pictureDescriptionIssues('social-card', bad)).toEqual([]);
  }
});

test('every optional description sits beside a picture, so none is missed', () => {
  const walk = (fields: readonly SettingField[], at: string) => {
    for (const field of fields) {
      if (['alt', 'imageAlt'].includes(field.name)) {
        expect(
          fields.some((each) => each.type === 'picture'),
          at
        ).toBe(true);
      }
      if ('fields' in field && field.fields) {
        walk(field.fields as readonly SettingField[], `${at}.${field.name}`);
      }
    }
  };
  for (const block of BLOCKS) walk(block.settings, block.id);
});

test('a style that hides the focus outline is let through with a reminder', () => {
  for (const css of [
    'a { outline: none }',
    'a {\n  color: red;\n  outline: 0;\n}',
    ':focus-visible { outline: none }',
    'button:focus { outline-style: none }',
    'a { outline-width: 0px }',
    '@media (min-width: 600px) { a { outline: none } }',
  ]) {
    expect(customStyleIssues(css), css).toEqual([]);
    expect(customStyleWarnings(css), css).toHaveLength(1);
  }
  expect(
    customStyleWarnings('a {\n  color: red;\n  outline: 0;\n}')[0]!.line
  ).toBe(3);
});

test('no reminder when the style gives focus a mark of its own', () => {
  for (const css of [
    'a { outline: none } a:focus-visible { outline: 2px solid #000 }',
    'a:focus-visible { outline: none; box-shadow: 0 0 0 3px #000 }',
    'a:focus:not(:focus-visible) { outline: none }',
    'a:focus-visible { outline: 2px solid; outline-offset: 0 }',
    'a { color: red }',
    '',
  ]) {
    expect(customStyleWarnings(css), css).toEqual([]);
  }
  // A colour change with no outline taken away says nothing either.
  expect(customStyleWarnings(undefined)).toEqual([]);
  // One that can't be read is customStyleIssues' to say.
  expect(customStyleWarnings('a { outline: none')).toEqual([]);
});
