import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from '@playwright/test';
import { CreatorHeader } from '../src/organisms/profile';

/* The profile's heading, as screen readers and search results read it. */

const heading = (props: Record<string, unknown>) => {
  const html = renderToStaticMarkup(
    createElement(CreatorHeader, { name: 'Ananya Rao', ...props })
  );
  let text = /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html)?.[1] ?? '';
  // Its words without tags, read until no tag is left.
  for (let before = ''; before !== text;) {
    before = text;
    text = text.replace(/<[^>]*>/g, '');
  }
  return text;
};

test('the name and the badge are two words, not one', () => {
  expect(heading({ badge: 'RYT-500' })).toBe('Ananya Rao RYT-500');
  expect(heading({ badge: 'RYT-500', verified: true })).toBe(
    'Ananya Rao RYT-500'
  );
  expect(heading({})).toBe('Ananya Rao');
  expect(heading({ badge: '  ' })).toBe('Ananya Rao');
});
