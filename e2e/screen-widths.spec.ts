import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  COLUMN_BREAKPOINTS,
  GRID_BREAKPOINTS,
  ITEM_SCREENS,
  lookProps,
  SiteColumns,
  SiteGrid,
} from '../src';

/*
 * One set of screen widths for a creator's page (app#1189): the grid, how a
 * section lays out its items and Hide on all switch at 48rem (768 px, a
 * tablet) and 64rem (1024 px, a computer), measured on the page's
 * `site-screen` container, never the window.
 */

// Tailwind's container sizes: @3xl is 48rem, @5xl is 64rem.
const TAILWIND = { '3xl': 48, '5xl': 64 } as const;

test('the grid and item counts switch at the same widths', () => {
  expect(GRID_BREAKPOINTS).toEqual({ phone: 0, tablet: 48, desktop: 64 });
  expect(ITEM_SCREENS).toEqual({
    tablet: GRID_BREAKPOINTS.tablet,
    computer: GRID_BREAKPOINTS.desktop,
  });
  const css = readFileSync(
    new URL('../src/tokens.css', import.meta.url),
    'utf8'
  );
  const widths = [
    ...css.matchAll(/@container site-screen \(min-width: (\d+)rem\)/g),
  ].map((match) => Number(match[1]));
  expect(widths).toEqual([ITEM_SCREENS.tablet, ITEM_SCREENS.computer]);
});

test('Hide on follows the page, at the grid’s widths', () => {
  const classes = (screen: 'phone' | 'tablet' | 'desktop') =>
    lookProps('link-card', { hideOn: [screen] }).className.split(/\s+/);
  const phone = classes('phone');
  const tablet = classes('tablet');
  const desktop = classes('desktop');
  expect(phone).toContain('@max-3xl/site-screen:hidden');
  expect(tablet).toContain('@3xl/site-screen:@max-5xl/site-screen:hidden');
  expect(desktop).toContain('@5xl/site-screen:hidden');
  expect(TAILWIND['3xl']).toBe(GRID_BREAKPOINTS.tablet);
  expect(TAILWIND['5xl']).toBe(GRID_BREAKPOINTS.desktop);
  // Never the window's width, which an editor's preview doesn't change.
  for (const name of [...phone, ...tablet, ...desktop])
    expect(name).not.toMatch(/^(max-)?(md|lg):/);
});

test('the grid is the page’s site-screen container and switches at 48 and 64rem', () => {
  const html = renderToStaticMarkup(
    h(SiteGrid, {
      blocks: [{ id: 'a', kind: 'card', children: h('p', null, 'A') }],
    })
  );
  expect(html).toContain('@container/site-screen');
  expect(html).toContain('@3xl:[grid-column:var(--grid-t-col)]');
  expect(html).toContain('@5xl:[grid-column:var(--grid-d-col)]');
  expect(html).not.toMatch(/@(2xl|4xl):/);
});

test('a column page switches at the same widths, on its site-screen container (ui#507)', () => {
  expect(COLUMN_BREAKPOINTS).toEqual(GRID_BREAKPOINTS);
  const html = renderToStaticMarkup(
    h(SiteColumns, {
      blocks: [{ id: 'a', kind: 'card', children: h('p', null, 'A') }],
    })
  );
  expect(html).toContain('@container/site-screen');
  expect(html).toContain('@3xl:[grid-column:span_var(--cols-t)]');
  expect(html).toContain('@5xl:[grid-column:span_var(--cols-d)]');
  expect(html).not.toMatch(/@(2xl|4xl):/);
});
