import { expect, test } from '@playwright/test';
import {
  GRID_COLUMNS,
  defaultLayout,
  evenRowsFor,
  fitHeights,
  fitLayout,
  layoutBottom,
  limitsFor,
  pageLayouts,
  rowsFor,
  stackLayout,
  type GridBlockSpec,
  type GridLayout,
} from '../src/system/grid';
import { blockGridSize } from '../src/system/registry';

/* Plain checks of the grid helpers the page editor relies on. No browser. */

const BLOCKS: GridBlockSpec[] = [
  { i: 'profile', kind: 'profile' },
  { i: 'shop', kind: 'link' },
  { i: 'app', kind: 'link' },
  { i: 'video', kind: 'media' },
  { i: 'pack', kind: 'card' },
  { i: 'links', kind: 'links' },
  { i: 'footer', kind: 'band' },
];

const byId = (layout: GridLayout) =>
  Object.fromEntries(layout.map((item) => [item.i, item]));

const overlapping = (layout: GridLayout) =>
  layout.flatMap((a, index) =>
    layout
      .slice(index + 1)
      .filter(
        (b) =>
          a.x < b.x + b.w &&
          b.x < a.x + a.w &&
          a.y < b.y + b.h &&
          b.y < a.y + a.h
      )
      .map((b) => `${a.i}/${b.i}`)
  );

test('every block sits inside the 10 columns on every screen, with none covering another', () => {
  for (const screen of ['phone', 'tablet', 'desktop'] as const) {
    const layout = defaultLayout(BLOCKS, screen);
    expect(layout.map((item) => item.i).sort(), screen).toEqual(
      BLOCKS.map((block) => block.i).sort()
    );
    for (const item of layout) {
      expect(item.x, `${screen} ${item.i}`).toBeGreaterThanOrEqual(0);
      expect(item.x + item.w, `${screen} ${item.i}`).toBeLessThanOrEqual(
        GRID_COLUMNS
      );
      expect(item.h, `${screen} ${item.i}`).toBeGreaterThanOrEqual(1);
    }
    expect(overlapping(layout), screen).toEqual([]);
  }
});

test('a phone stacks every block full width, in reading order', () => {
  const layout = defaultLayout(BLOCKS, 'phone');
  let row = 0;
  for (const item of layout) {
    expect(item).toMatchObject({ x: 0, w: GRID_COLUMNS, y: row });
    row += item.h;
  }
});

test('a tablet puts the profile on the left and the rest on the right', () => {
  const layout = byId(defaultLayout(BLOCKS, 'tablet'));
  expect(layout.profile).toMatchObject({ x: 0, y: 0, w: 4 });
  for (const id of ['shop', 'app', 'video', 'pack', 'links', 'footer']) {
    expect(layout[id], id).toMatchObject({ x: 4, w: 6 });
  }
  expect(layout.app.y).toBe(layout.shop.y + layout.shop.h);
  // The profile's column runs the whole page, so it can stay in view.
  expect(layout.profile.h).toBe(layoutBottom(Object.values(layout)));
});

test('a desktop puts the rest in a grid on the left and the profile on the right', () => {
  const layout = byId(defaultLayout(BLOCKS, 'desktop'));
  expect(layout.profile).toMatchObject({ x: 6, y: 0, w: 4 });
  // Two links side by side, then the video across the whole column.
  expect(layout.shop).toMatchObject({ x: 0, y: 0, w: 3 });
  expect(layout.app).toMatchObject({ x: 3, y: 0, w: 3 });
  expect(layout.video).toMatchObject({ x: 0, y: layout.shop.h, w: 6 });
  // A card with no card next to it takes the whole column, leaving no gap.
  expect(layout.pack).toMatchObject({ x: 0, w: 6 });
  expect(layout.profile.h).toBe(layoutBottom(Object.values(layout)));
});

test('a page with no profile uses the whole width', () => {
  const blocks = BLOCKS.filter((block) => block.kind !== 'profile');
  expect(defaultLayout(blocks, 'tablet').every((item) => item.w === 10)).toBe(
    true
  );
  const desktop = byId(defaultLayout(blocks, 'desktop'));
  expect(desktop.shop).toMatchObject({ x: 0, w: 5 });
  expect(desktop.app).toMatchObject({ x: 5, w: 5 });
});

test('a page with only a profile and a link or two is one centred column (#303)', () => {
  const profile: GridBlockSpec = { i: 'profile', kind: 'profile' };
  const socials: GridBlockSpec = { i: 'socials', kind: 'link' };
  const button: GridBlockSpec = { i: 'button', kind: 'link' };
  for (const screen of ['tablet', 'desktop'] as const) {
    for (const blocks of [
      [profile, socials],
      [profile, socials, button],
    ]) {
      const layout = defaultLayout(blocks, screen);
      const { minW, maxW } = limitsFor('profile', screen);
      let row = 0;
      for (const item of layout) {
        expect(item.w, screen).toBe(layout[0].w);
        // As much room on its left as on its right.
        expect(item.x * 2 + item.w, screen).toBe(GRID_COLUMNS);
        expect(item.y, screen).toBe(row);
        row += item.h;
      }
      expect(layout.map((item) => item.i)).toEqual(blocks.map(({ i }) => i));
      expect(layout[0].w, screen).toBeGreaterThanOrEqual(minW);
      expect(layout[0].w, screen).toBeLessThanOrEqual(maxW);
      // Opened in an editor and saved as it is, it stays where it was.
      expect(fitLayout(layout, blocks, screen)).toEqual(layout);
    }
  }
});

test('a third link, or anything bigger, goes beside the profile again (#303)', () => {
  const links = ['a', 'b', 'c'].map((i) => ({ i, kind: 'link' as const }));
  for (const rest of [
    links,
    [{ i: 'video', kind: 'media' as const }],
    [links[0], { i: 'about', kind: 'text' as const }],
  ]) {
    const blocks: GridBlockSpec[] = [
      { i: 'profile', kind: 'profile' },
      ...rest,
    ];
    expect(byId(defaultLayout(blocks, 'tablet')).profile).toMatchObject({
      x: 0,
      w: 4,
    });
    expect(byId(defaultLayout(blocks, 'desktop')).profile).toMatchObject({
      x: 6,
      w: 4,
    });
  }
});

test('a saved arrangement of a short page stays as the creator put it (#303)', () => {
  const blocks: GridBlockSpec[] = [
    { i: 'profile', kind: 'profile' },
    { i: 'socials', kind: 'link' },
  ];
  const saved: GridLayout = [
    { i: 'profile', x: 0, y: 0, w: 4, h: 3 },
    { i: 'socials', x: 4, y: 0, w: 6, h: 1 },
  ];
  expect(pageLayouts(blocks, { desktop: saved }).desktop).toEqual(saved);
});

test('anything can join the profile in the side column', () => {
  const blocks: GridBlockSpec[] = [
    ...BLOCKS,
    { i: 'newsletter', kind: 'band', side: true },
  ];
  const layout = byId(defaultLayout(blocks, 'desktop'));
  expect(layout.newsletter).toMatchObject({
    x: 6,
    w: 4,
    y: layout.profile.y + layout.profile.h,
  });
});

test('size limits turn rem into columns and rows for each screen', () => {
  // A card needs 15rem: most of a phone, a few columns of a desktop.
  expect(limitsFor('card', 'phone').minW).toBe(7);
  expect(limitsFor('card', 'desktop').minW).toBe(3);
  // A link is one row tall, two at most.
  expect(limitsFor('link', 'desktop')).toMatchObject({ minH: 1, maxH: 2 });
  // A profile is never wider than 32rem, but always fits a phone.
  expect(limitsFor('profile', 'desktop').maxW).toBe(5);
  expect(limitsFor('profile', 'phone').maxW).toBe(10);
  expect(limitsFor('text', 'desktop').maxH).toBe(Number.POSITIVE_INFINITY);
});

test('a saved layout is kept inside the grid and the size limits', () => {
  const fitted = byId(
    fitLayout(
      [
        { i: 'profile', x: 8, y: 0, w: 9, h: 1 },
        { i: 'shop', x: -2, y: -1, w: 1, h: 9 },
        { i: 'app', x: 4.6, y: 0, w: 2, h: 1 },
      ],
      BLOCKS,
      'desktop'
    )
  );
  // Too wide: shrunk to 5 columns and moved in from the right edge.
  expect(fitted.profile).toMatchObject({ x: 5, w: 5, h: 3 });
  // Too narrow and too tall for a link, and off the top left corner.
  expect(fitted.shop).toMatchObject({ x: 0, y: 0, w: 2, h: 2 });
  expect(fitted.app).toMatchObject({ x: 5, w: 2 });
});

test('a block covering another moves down, and new blocks go at the bottom', () => {
  const fitted = fitLayout(
    [
      { i: 'shop', x: 0, y: 0, w: 10, h: 1 },
      { i: 'app', x: 2, y: 0, w: 4, h: 1 },
      { i: 'gone', x: 0, y: 4, w: 10, h: 3 },
    ],
    BLOCKS,
    'tablet'
  );
  const layout = byId(fitted);
  expect(layout.app).toMatchObject({ x: 2, y: 1 });
  expect(layout.gone).toBeUndefined();
  expect(layout.profile).toMatchObject({
    x: 0,
    y: 2,
    w: limitsFor('profile', 'tablet').maxW,
  });
  expect(overlapping(fitted)).toEqual([]);
  expect(fitted.map((item) => item.i).sort()).toEqual(
    BLOCKS.map((block) => block.i).sort()
  );
});

test('a block taken away leaves no hole in a saved layout', () => {
  const card = (i: string): GridBlockSpec => ({ i, kind: 'card' });
  const profile: GridBlockSpec = { i: 'profile', kind: 'profile' };
  const saved = [
    { i: 'profile', x: 0, y: 0, w: 4, h: 9 },
    { i: 'wide', x: 4, y: 0, w: 6, h: 3 },
    { i: 'a', x: 4, y: 3, w: 3, h: 3 },
    { i: 'b', x: 7, y: 3, w: 3, h: 3 },
    { i: 'c', x: 4, y: 6, w: 3, h: 3 },
    { i: 'd', x: 7, y: 6, w: 3, h: 3 },
  ];
  const fit = (...ids: string[]) =>
    byId(fitLayout(saved, [profile, ...ids.map(card)], 'desktop'));

  // A whole row goes: the rows under it move up, side by side as before.
  const up = fit('a', 'b', 'c', 'd');
  expect(up.a).toMatchObject({ x: 4, y: 0, w: 3 });
  expect(up.b).toMatchObject({ x: 7, y: 0, w: 3 });
  expect(up.d).toMatchObject({ x: 7, y: 3, w: 3 });
  expect(up.profile).toMatchObject({ x: 0, y: 0, w: 4 });

  // One of a pair goes: the other takes the row.
  const pair = fit('wide', 'b', 'c', 'd');
  expect(pair.b).toMatchObject({ x: 4, y: 3, w: 6 });
  expect(pair.c).toMatchObject({ x: 4, y: 6, w: 3 });

  // Both of a pair go: the row closes.
  const none = fit('wide', 'c', 'd');
  expect(none.c).toMatchObject({ x: 4, y: 3 });
  expect(none.d).toMatchObject({ x: 7, y: 3 });

  // A hole the creator left stays, and so does the layout given.
  const own = [
    { i: 'wide', x: 0, y: 0, w: 6, h: 3 },
    { i: 'a', x: 0, y: 6, w: 6, h: 3 },
  ];
  expect(fitLayout(own, [card('wide'), card('a')], 'desktop')).toEqual(own);
  expect(saved).toHaveLength(6);
  expect(saved[2]).toEqual({ i: 'a', x: 4, y: 3, w: 3, h: 3 });
});

test('a row whose blocks had to grow wraps, with no zigzag (ui#249)', () => {
  const blocks: GridBlockSpec[] = [
    { i: 'profile', kind: 'profile' },
    { i: 'a', kind: 'card' },
    { i: 'b', kind: 'card' },
    { i: 'c', kind: 'card' },
    { i: 'd', kind: 'card' },
    { i: 'under', kind: 'media' },
  ];
  // Four cards saved 2 columns wide beside the profile; a card needs 3.
  const fitted = fitLayout(
    [
      { i: 'profile', x: 0, y: 0, w: 3, h: 12 },
      { i: 'a', x: 3, y: 0, w: 2, h: 3 },
      { i: 'b', x: 5, y: 0, w: 2, h: 3 },
      { i: 'c', x: 7, y: 0, w: 2, h: 3 },
      { i: 'd', x: 9, y: 0, w: 1, h: 3 },
      { i: 'under', x: 3, y: 3, w: 7, h: 4 },
    ],
    blocks,
    'desktop'
  );
  const layout = byId(fitted);
  // Two rows of two, each from the row's left edge.
  expect(layout.a).toMatchObject({ x: 3, y: 0, w: 3 });
  expect(layout.b).toMatchObject({ x: 6, y: 0, w: 3 });
  expect(layout.c).toMatchObject({ x: 3, y: 3, w: 3 });
  expect(layout.d).toMatchObject({ x: 6, y: 3, w: 3 });
  // What was under the row is under both rows now.
  expect(layout.under).toMatchObject({ x: 3, y: 6 });
  expect(overlapping(fitted)).toEqual([]);

  // On a phone a card needs 7 columns: two saved side by side stack at the
  // left edge, where before the second one was pushed to the right.
  const phone = byId(
    fitLayout(
      [
        { i: 'a', x: 0, y: 0, w: 5, h: 3 },
        { i: 'b', x: 5, y: 0, w: 5, h: 3 },
        { i: 'c', x: 0, y: 3, w: 5, h: 3 },
        { i: 'd', x: 5, y: 3, w: 5, h: 3 },
      ],
      blocks.slice(1, 5),
      'phone'
    )
  );
  expect([phone.a, phone.b, phone.c, phone.d].map((item) => item!.x)).toEqual([
    0, 0, 0, 0,
  ]);
  expect([phone.a, phone.b, phone.c, phone.d].map((item) => item!.y)).toEqual([
    0, 3, 6, 9,
  ]);
});

test('a section is only small in its small form (ui#253)', () => {
  // A map card is a whole card unless it's shown as a tile.
  expect(blockGridSize('map-card')).toBeUndefined();
  expect(blockGridSize('map-card', {})).toBeUndefined();
  expect(blockGridSize('map-card', { form: 'card' })).toBeUndefined();
  const tile = blockGridSize('map-card', { form: 'tile' });
  expect(tile).toMatchObject({ minWidth: 7, minHeight: 7 });
  expect(limitsFor('card', 'desktop', tile).minW).toBe(2);
  expect(limitsFor('card', 'phone', tile).minW).toBeLessThanOrEqual(5);
  // A section with no forms keeps its one size, with or without settings.
  expect(blockGridSize('social-card', { tile: '2x2' })).toEqual(
    blockGridSize('social-card')
  );
  expect(blockGridSize('nothing-here', {})).toBeUndefined();
});

test('a block with its own smallest size can be a small tile (ui#248)', () => {
  expect(limitsFor('card', 'desktop', { minWidth: 9 }).minW).toBe(2);
  expect(limitsFor('card', 'phone', { minWidth: 9 }).minW).toBe(5);
  const blocks: GridBlockSpec[] = [
    { i: 'a', kind: 'card', size: { minWidth: 9 } },
    { i: 'b', kind: 'card', size: { minWidth: 9 } },
    { i: 'c', kind: 'card' },
  ];
  const layout = byId(
    fitLayout(
      [
        { i: 'a', x: 0, y: 0, w: 2, h: 3 },
        { i: 'b', x: 2, y: 0, w: 2, h: 3 },
        { i: 'c', x: 4, y: 0, w: 2, h: 3 },
      ],
      blocks,
      'desktop'
    )
  );
  expect(layout.a).toMatchObject({ x: 0, w: 2 });
  expect(layout.b).toMatchObject({ x: 2, w: 2 });
  // The one without keeps its kind's 3 columns.
  expect(layout.c).toMatchObject({ x: 4, w: 3 });
});

test('a page gets the default arrangement on screens with nothing saved', () => {
  const saved: GridLayout = [{ i: 'profile', x: 0, y: 0, w: 3, h: 5 }];
  const layouts = pageLayouts(BLOCKS, { desktop: saved });
  expect(layouts.phone).toEqual(defaultLayout(BLOCKS, 'phone'));
  expect(layouts.tablet).toEqual(defaultLayout(BLOCKS, 'tablet'));
  expect(byId(layouts.desktop).profile).toMatchObject({ x: 0, w: 3 });
  expect(byId(layouts.desktop).footer.x).toBe(0);
});

test('grows each block to the rows its content needs', () => {
  const blocks: GridBlockSpec[] = [
    { i: 'header', kind: 'profile' },
    { i: 'video', kind: 'media' },
    { i: 'links', kind: 'links' },
  ];
  const layout = stackLayout(blocks);
  // At 16 px to the rem, a row and its gap are 64 px: 4 rows hold 240 px.
  const fitted = byId(fitHeights(layout, { links: 400 }, blocks));
  expect(fitted.links!.h).toBe(rowsFor(400 / 16));
  expect(fitted.links!.h).toBeGreaterThan(byId(layout).links!.h);
  // Unmeasured blocks keep their rows, and the given layout isn't changed.
  expect(fitted.header).toEqual(byId(layout).header);
  expect(byId(layout).links!.h).toBe(limitsFor('links', 'phone').minH);
});

test('only grows, and no further than the kind allows', () => {
  const blocks: GridBlockSpec[] = [
    { i: 'shop', kind: 'link' },
    { i: 'about', kind: 'text' },
  ];
  const layout: GridLayout = [
    { i: 'shop', x: 0, y: 0, w: 10, h: 1 },
    { i: 'about', x: 0, y: 1, w: 10, h: 4 },
  ];
  const fitted = byId(fitHeights(layout, { shop: 2000, about: 10 }, blocks));
  // A link button never takes more than its largest height.
  expect(fitted.shop!.h).toBe(limitsFor('link', 'phone').maxH);
  // A short measure never shrinks a block the creator made taller.
  expect(fitted.about!.h).toBe(4);
});

test('moves blocks down out of the way, and keeps pairs lined up', () => {
  const blocks: GridBlockSpec[] = [
    { i: 'pack', kind: 'card' },
    { i: 'booking', kind: 'card' },
    { i: 'video', kind: 'media' },
    { i: 'aside', kind: 'text' },
  ];
  const layout: GridLayout = [
    { i: 'pack', x: 0, y: 0, w: 5, h: 2 },
    { i: 'booking', x: 5, y: 0, w: 5, h: 2 },
    { i: 'video', x: 0, y: 2, w: 10, h: 3 },
    { i: 'aside', x: 0, y: 8, w: 10, h: 1 },
  ];
  const fitted = fitHeights(layout, { pack: 300 }, blocks);
  const items = byId(fitted);
  // The pack card needs 5 rows; the booking card beside it grows to match.
  expect(items.pack!.h).toBe(5);
  expect(items.booking!.h).toBe(5);
  // The video moves to just under them; the block further down stays put.
  expect(items.video!.y).toBe(5);
  expect(items.aside!.y).toBe(8);
  expect(overlapping(fitted)).toEqual([]);
});

test('fits the default arrangement on every screen without overlaps', () => {
  for (const screen of ['phone', 'tablet', 'desktop'] as const) {
    const layout = defaultLayout(BLOCKS, screen);
    const measured = Object.fromEntries(BLOCKS.map(({ i }) => [i, 600]));
    const fitted = fitHeights(layout, measured, BLOCKS);
    expect(overlapping(fitted), screen).toEqual([]);
    for (const item of fitted) {
      const before = layout.find((other) => other.i === item.i)!;
      expect(item.h, `${screen} ${item.i}`).toBeGreaterThanOrEqual(before.h);
    }
  }
});

test('with even rows a short card is one row on a tablet (ui#281)', () => {
  // Rows that fit their content: a card's 7rem is two 3rem rows everywhere.
  for (const screen of ['phone', 'tablet', 'desktop'] as const)
    expect(limitsFor('card', screen).minH, screen).toBe(2);
  // Even rows: a tablet's row is about 6.5rem, so one is enough there; a
  // phone's and a desktop's rows are near 3rem, so nothing changes.
  expect(limitsFor('card', 'tablet', undefined, 'even').minH).toBe(1);
  expect(limitsFor('card', 'phone', undefined, 'even').minH).toBe(2);
  expect(limitsFor('card', 'desktop', undefined, 'even').minH).toBe(2);
  // A video still needs two rows on a tablet, and never more than before.
  expect(limitsFor('media', 'tablet', undefined, 'even').minH).toBe(2);
  expect(evenRowsFor(7, 'tablet')).toBe(1);
  expect(evenRowsFor(11, 'tablet')).toBe(2);
  for (const kind of ['profile', 'link', 'tile', 'chip', 'text'] as const)
    for (const screen of ['phone', 'tablet', 'desktop'] as const)
      expect(
        limitsFor(kind, screen, undefined, 'even').minH,
        `${kind} ${screen}`
      ).toBeLessThanOrEqual(limitsFor(kind, screen).minH);

  // A saved one-row card keeps its row with even rows, and grows without.
  const blocks: GridBlockSpec[] = [{ i: 'save', kind: 'card' }];
  const saved: GridLayout = [{ i: 'save', x: 0, y: 0, w: 5, h: 1 }];
  expect(fitLayout(saved, blocks, 'tablet', 'even')[0]!.h).toBe(1);
  expect(fitLayout(saved, blocks, 'tablet')[0]!.h).toBe(2);
  expect(pageLayouts(blocks, { tablet: saved }, 'even').tablet[0]!.h).toBe(1);
});
