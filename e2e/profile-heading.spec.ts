import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from '@playwright/test';
import { CreatorHeader } from '../src/organisms/profile';

/* The profile's heading, as screen readers and search results read it. */

const heading = (props: Record<string, unknown>) => {
  const html = renderToStaticMarkup(
    createElement(CreatorHeader, { name: 'Ananya Rao', ...props })
  );
  const inner = /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html)?.[1] ?? '';
  return inner.replace(/<[^>]+>/g, '');
};

test('the name and the badge are two words, not one', () => {
  expect(heading({ badge: 'RYT-500' })).toBe('Ananya Rao RYT-500');
  expect(heading({ badge: 'RYT-500', verified: true })).toBe(
    'Ananya Rao RYT-500'
  );
  expect(heading({})).toBe('Ananya Rao');
  expect(heading({ badge: '  ' })).toBe('Ananya Rao');
});
