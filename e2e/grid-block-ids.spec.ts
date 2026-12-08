import { expect, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PageLayouts } from '../src/system/grid';
import { SiteGrid, type SiteGridBlock } from '../src/templates/site-grid';

/*
 * The sites Worker in Levuche/app reads `data-grid-block` to tell which
 * section a pressed link is in (link clicks, app#457). It's a contract with
 * the app: renaming the attribute or dropping a block's wrapper silently
 * stops click counting (ui#233). Plain checks, no browser.
 */

const link = (href: string, label: string) =>
  createElement('a', { href }, label);

const BLOCKS: SiteGridBlock[] = [
  {
    id: 'profile',
    kind: 'profile',
    children: createElement('h1', null, 'Maya'),
  },
  {
    id: 'b_7Kq2',
    kind: 'links',
    children: createElement(
      'nav',
      null,
      link('https://shop.example/hat', 'Shop'),
      link('https://blog.example/', 'Blog')
    ),
  },
  {
    id: 'b_side',
    kind: 'card',
    side: true,
    children: link('/shop', 'Shop page'),
  },
  {
    id: 'b_sticky',
    kind: 'link',
    sticky: true,
    children: link('mailto:hi@example.com', 'Email'),
  },
];

function drawn(blocks: SiteGridBlock[], layouts?: PageLayouts) {
  const html = renderToStaticMarkup(
    createElement(SiteGrid, { blocks, layouts })
  );
  return [...html.matchAll(/data-grid-block="([^"]*)"/g)].map((m) => m[1]);
}

test('each block gets exactly one wrapper carrying its id, in reading order', () => {
  expect(drawn(BLOCKS)).toEqual(['profile', 'b_7Kq2', 'b_side', 'b_sticky']);
});

test('a block left out of a screen’s saved layout still has its wrapper', () => {
  // A saved desktop layout that only places the profile: the others are
  // added by fitLayout, and every block keeps its data-grid-block.
  const layouts: PageLayouts = {
    desktop: [{ i: 'profile', x: 0, y: 0, w: 4, h: 4 }],
    phone: [],
  };
  expect(drawn(BLOCKS, layouts)).toEqual([
    'profile',
    'b_7Kq2',
    'b_side',
    'b_sticky',
  ]);
});

test('a block id is written as given, escaped, never changed', () => {
  const ids = drawn([
    { id: 'b_a-1.x', kind: 'link', children: link('/', 'Home') },
    { id: 'say "hi"', kind: 'link', children: link('/', 'Hi') },
  ]);
  expect(ids).toEqual(['b_a-1.x', 'say &quot;hi&quot;']);
});

test('a block’s links sit inside its own wrapper, so the app can number them', () => {
  const html = renderToStaticMarkup(
    createElement(SiteGrid, { blocks: BLOCKS })
  );
  const wrapper =
    html.match(/data-grid-block="b_7Kq2"[^>]*>(.*?)<\/nav>/)?.[1] ?? '';
  expect([...wrapper.matchAll(/<a href="([^"]+)"/g)].map((m) => m[1])).toEqual([
    'https://shop.example/hat',
    'https://blog.example/',
  ]);
});

test('even rows are a choice: a page that doesn’t make it draws as before (ui#251)', () => {
  const draw = (rows?: 'auto' | 'even') =>
    renderToStaticMarkup(createElement(SiteGrid, { blocks: BLOCKS, rows }));
  const before = draw();
  // The grid's classes as every page had them before even rows, with the
  // reading order every grid follows (#278).
  expect(before).toContain(
    '<div data-site-grid="" class="-mb-4 grid auto-rows-auto grid-cols-10 gap-x-4 [reading-flow:grid-rows]">'
  );
  expect(before).not.toContain('data-rows');
  expect(draw('auto')).toBe(before);
  const even = draw('even');
  expect(even).toContain('data-rows="even"');
  expect(even).toContain('grid-auto-rows:minmax(');
  expect(even).not.toContain('auto-rows-auto');
  // Only the grid's own tag differs: every block is drawn the same.
  const blocksOf = (html: string) =>
    html.slice(html.indexOf('data-grid-block'));
  expect(blocksOf(even)).toBe(blocksOf(before));
});

test('blocks are written in the order a phone shows them (#278)', () => {
  // The phone's arrangement puts the email first and the links last; the
  // computer's own arrangement doesn't change what a screen reader reads.
  const layouts: PageLayouts = {
    phone: [
      { i: 'b_sticky', x: 0, y: 0, w: 10, h: 1 },
      { i: 'profile', x: 0, y: 1, w: 10, h: 2 },
      { i: 'b_side', x: 5, y: 3, w: 5, h: 2 },
      { i: 'b_7Kq2', x: 0, y: 3, w: 5, h: 2 },
    ],
    desktop: [
      { i: 'b_7Kq2', x: 0, y: 0, w: 10, h: 2 },
      { i: 'profile', x: 0, y: 2, w: 10, h: 2 },
    ],
  };
  expect(drawn(BLOCKS, layouts)).toEqual([
    'b_sticky',
    'profile',
    'b_7Kq2',
    'b_side',
  ]);
  const html = renderToStaticMarkup(
    createElement(SiteGrid, { blocks: BLOCKS, layouts })
  );
  expect(html).toContain('[reading-flow:grid-rows]');
});

test('with even rows a card saved one row tall on a tablet is drawn one row tall (#281)', () => {
  const blocks: SiteGridBlock[] = [
    { id: 'call', kind: 'card', children: link('/book', 'Book a call') },
  ];
  const layouts: PageLayouts = {
    tablet: [{ i: 'call', x: 0, y: 0, w: 5, h: 1 }],
  };
  const draw = (rows: 'auto' | 'even') =>
    renderToStaticMarkup(createElement(SiteGrid, { blocks, layouts, rows }));
  expect(draw('even')).toContain('--grid-t-row:1 / span 1');
  // Rows as tall as their content keep a card's two rows.
  expect(draw('auto')).toContain('--grid-t-row:1 / span 2');
});
