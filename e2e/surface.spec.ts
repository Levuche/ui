import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import {
  SCHEME_COLORS,
  SURFACE_FILLS,
  SURFACE_INK_COLORS,
  blockPaint,
  TEXT_CONTRAST,
  cleanSurface,
  contrastRatio,
  lookProps,
  mixHex,
  surfacePaint,
  surfaceProps,
  type BlockLook,
  type BlockSurface,
} from '../src';
import { LOOK_SETTINGS } from '../src/system/settings';
import {
  BLOCKS,
  BLOCK_COMPONENT,
  appProps,
  sampleProps,
  withBuyLinks,
} from './setting-samples';

/* A card's own surface: fill, colour, words and shadow. No browser. */

/** Anything a saved page could hold, typed or not. */
const loose = (value: unknown) => value as BlockSurface;

test('a page that sets no surface draws exactly as before', () => {
  // The look a block had before surfaces existed is unchanged with none.
  const look: BlockLook = {
    tone: 'accent',
    shadow: 'md',
    radius: 'lg',
    background: { type: 'gradient', stops: ['accent', 'band'] },
  };
  expect(lookProps('link-card', { ...look, surface: undefined })).toEqual(
    lookProps('link-card', look)
  );
  for (const unknown of [null, 'gradient', {}, { fill: 'neon' }, 42]) {
    expect(
      lookProps('link-card', { ...look, surface: loose(unknown) })
    ).toEqual(lookProps('link-card', look));
  }
  // And every section renders with no trace of one.
  for (const block of BLOCKS) {
    const Component = BLOCK_COMPONENT(block);
    const props: Record<string, unknown> = {
      ...appProps(block),
      ...withBuyLinks(block, sampleProps(block.settings, block.id)),
    };
    // A collection's items carry their own card style: take those off too.
    if (block.id === 'collection' && Array.isArray(props.items))
      props.items = props.items.map((item: Record<string, unknown>) => ({
        ...item,
        surface: undefined,
      }));
    const html = renderToString(createElement(Component, props));
    expect(html, block.id).not.toContain('data-surface');
    expect(html, block.id).not.toContain('--surface-');
  }
});

test('every section takes a surface, as part of the shared look', () => {
  expect(LOOK_SETTINGS.map((field) => field.name)).toContain('surface');
  for (const block of BLOCKS) {
    const Component = BLOCK_COMPONENT(block);
    const props = {
      ...appProps(block),
      ...withBuyLinks(block, sampleProps(block.settings, block.id)),
      surface: { fill: 'gradient', color: '#dc6530', shadow: 'lg' },
    };
    const html = renderToString(createElement(Component, props));
    if (html === '') continue; // a block with nothing to show
    expect(html, block.id).toContain('data-surface="gradient"');
    expect(html, block.id).toContain('data-surface-shadow="lg"');
  }
});

test('words on a solid or gradient fill always reach 4.5:1', () => {
  const colors = [
    '#dc6530',
    '#ffffff',
    '#000000',
    '#777777',
    '#ffff00',
    '#00ffff',
    '#ff0000',
    '#e11d48',
    '#22c55e',
    '#2563eb',
    '#a855f7',
    '#f6f0e6',
    'rgb(250 204 21)',
    'hsl(200 90% 45%)',
    'oklch(0.7 0.2 40)',
    '#ff000080',
  ];
  for (let hue = 0; hue < 360; hue += 30) {
    for (const light of [20, 45, 60, 80])
      colors.push(`hsl(${hue} 85% ${light}%)`);
  }
  for (const color of colors) {
    for (const ink of ['auto', 'light', 'dark'] as const) {
      for (const color2 of [undefined, '#ffffff', '#111111', '#7c3aed']) {
        const paint = surfacePaint(color, {
          gradient: true,
          ink,
          ...(color2 ? { color2 } : {}),
        });
        expect(paint, color).not.toBeNull();
        const label = `${color} → ${color2 ?? 'its shade'}, ${ink} words`;
        expect(
          contrastRatio(paint!.ink, paint!.from)!,
          label
        ).toBeGreaterThanOrEqual(TEXT_CONTRAST);
        expect(
          contrastRatio(paint!.ink, paint!.to)!,
          label
        ).toBeGreaterThanOrEqual(TEXT_CONTRAST);
        if (ink !== 'auto') expect(paint!.ink).toBe(SURFACE_INK_COLORS[ink]);
      }
    }
  }
});

test('a colour that already reads is kept as chosen', () => {
  expect(surfacePaint('#14532d', { ink: 'light' })).toEqual({
    from: '#14532d',
    to: '#14532d',
    ink: '#ffffff',
  });
  expect(surfacePaint('#fde68a')).toMatchObject({
    from: '#fde68a',
    ink: SURFACE_INK_COLORS.dark,
  });
  // A gradient of its own shade moves away from the words: darker under
  // light words, lighter under dark ones.
  const dark = surfacePaint('#14532d', { ink: 'light', gradient: true })!;
  expect(dark.to).not.toBe(dark.from);
  expect(contrastRatio('#ffffff', dark.to)!).toBeGreaterThan(
    contrastRatio('#ffffff', dark.from)!
  );
});

test('light words on a bright orange deepen the orange only a little', () => {
  // The reference page: white words on #dc6530, just under 4.5:1.
  expect(contrastRatio('#ffffff', '#dc6530')!).toBeLessThan(TEXT_CONTRAST);
  const paint = surfacePaint('#dc6530', { ink: 'light' })!;
  expect(paint.ink).toBe('#ffffff');
  expect(paint.from).not.toBe('#dc6530');
  expect(contrastRatio('#ffffff', paint.from)!).toBeGreaterThanOrEqual(
    TEXT_CONTRAST
  );
  expect(contrastRatio('#ffffff', paint.from)!).toBeLessThan(5);
  // Same hue family: still mostly red.
  const [r, g, b] = [1, 3, 5].map((at) =>
    parseInt(paint.from.slice(at, at + 2), 16)
  ) as [number, number, number];
  expect(r).toBeGreaterThan(g);
  expect(g).toBeGreaterThan(b);
});

test('a surface writes only checked colours, never typed CSS', () => {
  const typed = surfaceProps(
    loose({
      fill: 'solid',
      color: 'red; background: url(https://evil.example/x)',
      color2: '#00ff00',
      angle: '45deg; color: red',
      ink: 'pink',
      shadow: 'huge',
    })
  );
  expect(typed).toEqual({ style: {}, 'data-surface': 'solid' });
  expect(
    cleanSurface({ fill: 'gradient', color: '#dc6530', angle: 999.4 })
  ).toEqual({ fill: 'gradient', color: '#dc6530', angle: 360, ink: 'auto' });
  // A second colour needs a first one.
  expect(cleanSurface({ fill: 'gradient', color2: '#00ff00' })).toEqual({
    fill: 'gradient',
    angle: 135,
    ink: 'auto',
  });
  for (const value of Object.values(
    surfaceProps({
      fill: 'gradient',
      color: 'oklch(0.7 0.2 40)',
      color2: 'hsl(20 90% 40%)',
    }).style
  )) {
    expect(value).toMatch(/^(#[0-9a-f]{6}|\d+deg)$/);
  }
});

test('each fill writes what tokens.css draws', () => {
  for (const fill of SURFACE_FILLS) {
    expect(surfaceProps({ fill })).toEqual({
      style: fill === 'gradient' ? { '--surface-angle': '135deg' } : {},
      'data-surface': fill,
    });
  }
  // Solid and gradient: the colour as worked out, with its words.
  expect(
    surfaceProps({
      fill: 'gradient',
      color: '#14532d',
      ink: 'light',
      angle: 90,
    })
  ).toMatchObject({
    style: {
      '--surface-angle': '90deg',
      '--surface-color': '#14532d',
      '--surface-ink': '#ffffff',
    },
    'data-surface': 'gradient',
    'data-surface-own': 'true',
  });
  // A tint, a line or glass show the colour as chosen, and a button in it
  // gets words that read.
  const soft = surfaceProps({ fill: 'soft', color: '#dc6530' });
  expect(soft.style['--surface-color']).toBe('#dc6530');
  expect(
    contrastRatio(
      soft.style['--surface-ink']!,
      soft.style['--surface-button']!
    )!
  ).toBeGreaterThanOrEqual(TEXT_CONTRAST);
});

test('a shadow in the card’s colour takes the place of the block’s own', () => {
  const tinted = lookProps('link-card', {
    shadow: 'sm',
    surface: { fill: 'solid', color: '#dc6530', shadow: 'lg' },
  });
  expect(tinted['data-shadow']).toBe('lg');
  expect(tinted['data-surface-shadow']).toBe('lg');
  expect(tinted.className).not.toMatch(/\bshadow-sm\b/);
  // None means none, over the page's card style too.
  const none = lookProps('link-card', {
    shadow: 'md',
    surface: { fill: 'soft', shadow: 'none' },
  });
  expect(none['data-shadow']).toBe('none');
  expect(none['data-surface-shadow']).toBeUndefined();
  expect(none.className).not.toMatch(/\bshadow-md\b/);
  // Left unset, the block keeps its own shadow.
  const own = lookProps('link-card', {
    shadow: 'md',
    surface: { fill: 'outline' },
  });
  expect(own['data-shadow']).toBe('md');
  expect(own.className).toMatch(/\bshadow-md\b/);
  // A plain block with a surface is padded like a card.
  expect(
    lookProps('link-card', { tone: 'plain', surface: { fill: 'glass' } })
      .className
  ).toMatch(/\bp-block\b/);
});

/* blockPaint: the colours a section is drawn in, for the editor's checks (app#748). */

const light = { scheme: 'light' as const };
const dark = { scheme: 'dark' as const };

test('a section with no look is the theme’s card, with its words', () => {
  expect(blockPaint(light)).toEqual({
    fills: [SCHEME_COLORS.light.surface],
    text: SCHEME_COLORS.light.text,
    text2: SCHEME_COLORS.light.text2,
  });
});

test('a tone swaps the colours as tokens.css does', () => {
  expect(blockPaint(dark, { tone: 'accent' })).toEqual({
    fills: [SCHEME_COLORS.dark.accent],
    text: SCHEME_COLORS.dark.onAccent,
    text2: SCHEME_COLORS.dark.onAccent,
  });
  expect(blockPaint(light, { tone: 'plain' }).fills).toEqual([
    SCHEME_COLORS.light.bg,
  ]);
  // A theme's own colours count.
  expect(
    blockPaint(
      { scheme: 'light', colors: { surface: '#102030' } },
      { tone: 'surface' }
    ).fills
  ).toEqual(['#102030']);
});

test('a solid surface with no colour is the page’s accent, with the words on it', () => {
  expect(blockPaint(dark, { surface: { fill: 'solid' } })).toEqual({
    fills: [SCHEME_COLORS.dark.accent],
    text: SCHEME_COLORS.dark.onAccent,
    text2: SCHEME_COLORS.dark.onAccent,
  });
  const gradient = blockPaint(light, { surface: { fill: 'gradient' } });
  expect(gradient.fills).toHaveLength(2);
  expect(gradient.fills[0]).toBe(SCHEME_COLORS.light.accent);
});

test('a surface in its own colour is drawn as surfacePaint draws it', () => {
  const paint = surfacePaint('#1d4ed8', { gradient: true, ink: 'auto' });
  expect(
    blockPaint(light, { surface: { fill: 'gradient', color: '#1d4ed8' } })
  ).toEqual({
    fills: [paint?.from, paint?.to],
    text: paint?.ink,
    text2: paint?.ink,
  });
});

test('soft, outline and glass keep the page’s words, and tokens.css mixes as assumed', () => {
  const soft = blockPaint(light, {
    surface: { fill: 'soft', color: '#000000' },
  });
  expect(soft.text).toBe(SCHEME_COLORS.light.text);
  expect(soft.fills).toEqual([
    mixHex('#000000', 0.14, SCHEME_COLORS.light.surface),
  ]);
  expect(
    blockPaint(light, { surface: { fill: 'outline', color: '#000000' } }).fills
  ).toEqual([SCHEME_COLORS.light.bg]);
  const tokens = readFileSync(
    fileURLToPath(new URL('../src/tokens.css', import.meta.url)),
    'utf8'
  );
  expect(tokens).toContain('var(--surface-color) 14%');
  expect(tokens).toContain('var(--site-accent) 76%');
});
