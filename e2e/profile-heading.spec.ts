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

test('the tick is a plain mark unless the creator names it (#295)', () => {
  const tick = (props: Record<string, unknown>) =>
    /<span[^>]*data-tick=""[^>]*>/.exec(
      renderToStaticMarkup(
        createElement(CreatorHeader, { name: 'Ananya Rao', ...props })
      )
    )?.[0] ?? '';
  // Levuche checks nothing, so nobody hears "Verified".
  expect(tick({ verified: true })).toContain('aria-hidden="true"');
  expect(tick({ verified: true })).not.toContain('role="img"');
  expect(tick({ verified: true, verifiedLabel: '  ' })).toContain(
    'aria-hidden="true"'
  );
  // The creator's own words, when they typed some.
  const named = tick({ verified: true, verifiedLabel: 'Home cook' });
  expect(named).toContain('role="img"');
  expect(named).toContain('aria-label="Home cook"');
  expect(named).not.toContain('aria-hidden');
});

test('a screen reader hears whose photo it is (#501)', () => {
  const photo = (props: Record<string, unknown>) =>
    /<(?:img|span)[^>]*data-avatar=""[^>]*>/.exec(
      renderToStaticMarkup(
        createElement(CreatorHeader, { name: 'Ananya Rao', ...props })
      )
    )?.[0] ?? '';
  const avatar = 'https://example.com/ananya.jpg';
  for (const layout of ['stack', 'row'])
    expect(photo({ avatar, layout })).toContain('alt="Ananya Rao"');
  expect(photo({ avatar, name: ' Ananya Rao ' })).toContain('alt="Ananya Rao"');
  // Initials only repeat the name beside them, so they stay silent.
  expect(photo({})).toContain('aria-hidden="true"');
  expect(photo({})).not.toContain('Ananya');
  expect(photo({ avatar: '' })).toContain('aria-hidden="true"');
});
