import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from '@playwright/test';
import { SiteColumns } from '../src/templates/site-columns';
import {
  COLUMN_TRACKS,
  KIND_COLUMN_SPANS,
  columnCells,
  columnLayouts,
  columnPlaces,
  type ColumnBlockSpec,
} from '../src/system/columns';
import { BLOCKS, blockColumnSpan } from '../src/system/registry';

/* Plain checks of the column layout (ui#507). No browser. */

const PAGE: ColumnBlockSpec[] = [
  { i: 'profile', kind: 'profile' },
  { i: 'shop', kind: 'link' },
  { i: 'app', kind: 'link' },
  { i: 'pack', kind: 'card' },
  { i: 'book', kind: 'card' },
  { i: 'video', kind: 'media' },
  { i: 'links', kind: 'links' },
  { i: 'reviews', kind: 'text', span: 'two' },
  { i: 'footer', kind: 'band' },
];

const tracksOf = (
  blocks: ColumnBlockSpec[],
  screen: 'phone' | 'tablet' | 'desktop'
) =>
  Object.fromEntries(columnPlaces(blocks, screen).map((p) => [p.i, p.tracks]));

/* The tracks of each row, in order, rows split where a row fills up. */
function rows(
  blocks: ColumnBlockSpec[],
  screen: 'phone' | 'tablet' | 'desktop'
) {
  const out: number[][] = [];
  let row: number[] = [];
  for (const { tracks } of columnPlaces(blocks, screen)) {
    row.push(tracks);
    if (row.reduce((a, b) => a + b, 0) === COLUMN_TRACKS) {
      out.push(row);
      row = [];
    }
  }
  if (row.length) out.push(row);
  return out;
}

test('a phone has one column: every section across', () => {
  for (const place of columnPlaces(PAGE, 'phone')) {
    expect(place.tracks).toBe(COLUMN_TRACKS);
  }
});

test('a tablet has two columns, and a computer three', () => {
  expect(tracksOf(PAGE, 'tablet')).toMatchObject({
    profile: 6,
    shop: 3,
    app: 3,
    pack: 3,
    book: 3,
    video: 6,
  });
  expect(tracksOf(PAGE, 'desktop')).toMatchObject({
    profile: 6,
    shop: 2,
    app: 2,
    pack: 2,
    video: 4,
  });
});

test('every row is full, on every screen, and nothing changes order', () => {
  for (const screen of ['phone', 'tablet', 'desktop'] as const) {
    for (const row of rows(PAGE, screen)) {
      expect(row.reduce((a, b) => a + b, 0)).toBe(COLUMN_TRACKS);
    }
    expect(columnPlaces(PAGE, screen).map((p) => p.i)).toEqual(
      PAGE.map((b) => b.i)
    );
  }
});

test('a row a wider section leaves is filled by what is in it', () => {
  // Two cards then a band on a computer: the cards share the row.
  const two = tracksOf(
    [
      { i: 'a', kind: 'card' },
      { i: 'b', kind: 'card' },
      { i: 'band', kind: 'band' },
    ],
    'desktop'
  );
  expect(two).toEqual({ a: 3, b: 3, band: 6 });
  // One card then a video on a tablet: the card takes the row.
  const one = tracksOf(
    [
      { i: 'a', kind: 'card' },
      { i: 'video', kind: 'media' },
    ],
    'tablet'
  );
  expect(one).toEqual({ a: 6, video: 6 });
  // Testimonials (two) beside a link list, then the footer across.
  expect(tracksOf(PAGE, 'desktop')).toMatchObject({
    links: 2,
    reviews: 4,
    footer: 6,
  });
  // Testimonials alone before a footer take the row.
  expect(
    tracksOf(
      [
        { i: 'reviews', kind: 'text', span: 'two' },
        { i: 'footer', kind: 'band' },
      ],
      'desktop'
    )
  ).toEqual({ reviews: 6, footer: 6 });
  // A card left alone at the end takes the row.
  expect(
    tracksOf(
      [
        { i: 'a', kind: 'card' },
        { i: 'b', kind: 'card' },
        { i: 'c', kind: 'card' },
        { i: 'd', kind: 'card' },
      ],
      'desktop'
    )
  ).toEqual({ a: 2, b: 2, c: 2, d: 6 });
});

test('columnLayouts gives each section its tracks on every screen', () => {
  const places = columnLayouts(PAGE);
  const tracks = (id: string) => {
    const place = places.get(id)!;
    return {
      phone: place.phone.tracks,
      tablet: place.tablet.tracks,
      desktop: place.desktop.tracks,
    };
  };
  expect(tracks('shop')).toEqual({ phone: 6, tablet: 3, desktop: 2 });
  expect(tracks('video')).toEqual({ phone: 6, tablet: 6, desktop: 4 });
  expect(columnLayouts([]).size).toBe(0);
});

test('sections stretch only beside sections as wide as they are', () => {
  const stretch = (screen: 'phone' | 'tablet' | 'desktop') =>
    Object.fromEntries(
      columnPlaces(PAGE, screen).map((place) => [place.i, place.stretch])
    );
  // A computer: three cards line up; a card by a video keeps its height.
  expect(stretch('desktop')).toMatchObject({
    shop: true,
    app: true,
    pack: true,
    book: false,
    video: false,
    profile: false,
  });
  // A phone: one to a row, nothing to line up with.
  expect(Object.values(stretch('phone')).every((on) => !on)).toBe(true);
});

test('every block has a column width, and the wide ones go across', () => {
  for (const block of BLOCKS) {
    expect(['one', 'two', 'all']).toContain(blockColumnSpan(block.id));
  }
  expect(blockColumnSpan('creator-header')).toBe('all');
  expect(blockColumnSpan('section-heading')).toBe('all');
  expect(blockColumnSpan('social-icons')).toBe('all');
  expect(blockColumnSpan('youtube-video')).toBe('two');
  expect(blockColumnSpan('spotify-embed')).toBe('one');
  expect(blockColumnSpan('action-card')).toBe(KIND_COLUMN_SPANS.card);
  // Something unknown never squeezes into one column.
  expect(blockColumnSpan('not-a-block')).toBe('all');
});

test('a column page is drawn with no script: each section carries its tracks', () => {
  const html = renderToStaticMarkup(
    createElement(SiteColumns, {
      blocks: PAGE.map(({ i, kind, span }) => ({
        id: i,
        kind,
        span,
        children: createElement('p', null, i),
      })),
    })
  );
  expect(html).toContain('data-site-columns=""');
  expect(html).not.toContain('<script');
  // Two buttons, stacked in one cell: across on a phone, half a tablet, a
  // third of a computer.
  expect(html).toMatch(
    /data-columns-cell="shop"[^>]*style="--cols-p:6;[^"]*--cols-t:3;[^"]*--cols-d:2;--align-d:start;--grow-d:0"/
  );
  // Written in page order.
  const order = [...html.matchAll(/data-columns-block="([^"]+)"/g)].map(
    (match) => match[1]
  );
  expect(order).toEqual(PAGE.map((block) => block.i));
});

test('buttons next to each other stack in one cell, in order', () => {
  const cells = columnCells(PAGE);
  expect(cells.map((cell) => cell.members.map((m) => m.i))).toEqual([
    ['profile'],
    ['shop', 'app'],
    ['pack'],
    ['book'],
    ['video'],
    ['links'],
    ['reviews'],
    ['footer'],
  ]);
  // A button set across the page isn't stacked with its neighbours.
  expect(
    columnCells([
      { i: 'a', kind: 'link' },
      { i: 'b', kind: 'link', span: 'all' },
      { i: 'c', kind: 'chip' },
      { i: 'd', kind: 'link' },
    ]).map((cell) => cell.members.map((m) => m.i))
  ).toEqual([['a'], ['b'], ['c', 'd']]);
});
