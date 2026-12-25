import { expect, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import {
  Block,
  SURFACE_INK_COLORS,
  SectionBadge,
  TEXT_CONTRAST,
  badgeEndsAt,
  badgeProps,
  cleanBadge,
  contrastRatio,
  lookProps,
  placementProps,
  settingsToJsonSchema,
  type BlockBadge,
} from '../src';
import { PreviewContext } from '../src/system/preview-mode';
import { LOOK_SETTINGS } from '../src/system/settings';
import {
  BLOCKS,
  BLOCK_COMPONENT,
  appProps,
  sampleProps,
  withBuyLinks,
} from './setting-samples';

/* A badge on any section (C3): words, colour, place, tilt, hide-after. No browser. */

/** Anything a saved page could hold, typed or not. */
const loose = (value: unknown) => value as BlockBadge;

/** A collection's items with one of their own settings taken off. */
const withoutItem = (block: (typeof BLOCKS)[number], key: string) => {
  const items = sampleProps(block.settings, block.id).items;
  return block.id === 'collection' && Array.isArray(items)
    ? {
        items: items.map((item: Record<string, unknown>) => ({
          ...item,
          [key]: undefined,
        })),
      }
    : {};
};

const blockHtml = (
  block: (typeof BLOCKS)[number],
  extra: Record<string, unknown> = {}
) => {
  const Component = BLOCK_COMPONENT(block);
  return renderToString(
    createElement(Component, {
      ...appProps(block),
      ...withBuyLinks(block, sampleProps(block.settings, block.id)),
      ...extra,
    })
  );
};

test('a page that sets no badge draws exactly as before', () => {
  const look = { tone: 'accent', shadow: 'md', radius: 'lg' } as const;
  expect(lookProps('link-card', { ...look, tag: undefined })).toEqual(
    lookProps('link-card', look)
  );
  for (const block of BLOCKS) {
    // A collection's items carry their own badge: take those off too.
    const own = withoutItem(block, 'tag');
    const before = blockHtml(block, own);
    expect(before, block.id).not.toContain('data-badge');
    expect(before, block.id).not.toContain('data-place');
    // Unset, empty or not a badge at all: the same HTML, byte for byte.
    for (const unknown of [
      undefined,
      null,
      'New',
      {},
      { text: '' },
      { text: '   ' },
      42,
    ]) {
      expect(blockHtml(block, { ...own, tag: loose(unknown) }), block.id).toBe(
        before
      );
    }
  }
});

test('every section takes a badge, as part of the shared look', () => {
  expect(LOOK_SETTINGS.map((field) => field.name)).toContain('tag');
  for (const block of BLOCKS) {
    const html = blockHtml(block, {
      tag: { text: 'Most popular', place: 'edge', corner: 'top-start' },
    });
    if (html === '') continue; // a block with nothing to show
    expect(html, block.id).toContain('Most popular');
    expect(html, block.id).toContain('data-badge="solid"');
    expect(html, block.id).toContain('data-place="top-start"');
    expect(html, block.id).toContain('data-badge-place="edge"');
  }
});

test('the badge comes first inside the section, so it is read first', () => {
  const html = renderToString(
    createElement(
      Block,
      { name: 'link-card', tag: { text: 'New' } },
      createElement('p', null, 'The card')
    )
  );
  expect(html).toMatch(
    /^<div[^>]*data-block="link-card"[^>]*><span[^>]*data-badge="solid"[^>]*><span data-edit="tag.text"[^>]*>New<\/span><\/span><p>The card<\/p><\/div>$/
  );
  // Above the content it needs no frame; pinned, the section is its frame.
  expect(html).not.toContain('data-badge-place');
  expect(html).not.toMatch(/class="[^"]*\brelative\b/);
  const pinned = renderToString(
    createElement(Block, {
      name: 'link-card',
      tag: { text: 'New', place: 'inside' },
    })
  );
  expect(pinned).toContain('data-badge-place="inside"');
  expect(pinned).toMatch(/class="[^"]*\brelative\b/);
});

test('a badge is cleaned before it is drawn', () => {
  expect(cleanBadge({ text: '  New  ' })).toEqual({
    text: 'New',
    style: 'solid',
    place: 'above',
    corner: 'top-end',
    tilt: 0,
  });
  expect(
    cleanBadge(
      loose({
        text: 'Sale',
        color: 'red; background: url(https://evil.example/x)',
        style: 'neon',
        place: 'floating',
        corner: 'left',
        tilt: 45,
      })
    )
  ).toEqual({
    text: 'Sale',
    style: 'solid',
    place: 'above',
    corner: 'top-end',
    tilt: 10,
  });
  expect(cleanBadge({ text: 'Sale', tilt: -4.4 })?.tilt).toBe(-4);
  expect(cleanBadge({ text: 'Sale', tilt: -99 })?.tilt).toBe(-10);
  for (const none of [undefined, null, '', 'New', {}, { text: 4 }]) {
    expect(cleanBadge(none)).toBeUndefined();
  }
});

test('a filled badge in any colour has words that read', () => {
  const colors = [
    '#16a34a',
    '#dc6530',
    '#ffffff',
    '#000000',
    '#ffff00',
    '#777777',
    'hsl(200 90% 45%)',
    'oklch(0.7 0.2 40)',
  ];
  for (let hue = 0; hue < 360; hue += 30) {
    for (const light of [20, 50, 80]) colors.push(`hsl(${hue} 85% ${light}%)`);
  }
  for (const color of colors) {
    const clean = cleanBadge({ text: 'New', color })!;
    const { style } = badgeProps(clean);
    expect(Object.values(SURFACE_INK_COLORS)).toContain(style['--badge-ink']);
    expect(
      contrastRatio(style['--badge-ink']!, style['--badge-color']!)!,
      color
    ).toBeGreaterThanOrEqual(TEXT_CONTRAST);
    // Only checked colours reach the page.
    expect(style['--badge-color']).toMatch(/^#[0-9a-f]{6}$/);
  }
  // A tint or a line shows the colour as chosen and keeps the section's words.
  expect(
    badgeProps(cleanBadge({ text: 'New', color: '#16a34a', style: 'soft' })!)
  ).toEqual({
    style: { '--badge-color': '#16a34a' },
    'data-badge': 'soft',
    'data-badge-own': 'true',
  });
  // No colour: the page's button colours, from tokens.css.
  expect(badgeProps(cleanBadge({ text: 'New' })!)).toEqual({
    style: {},
    'data-badge': 'solid',
  });
});

test('pinned badges use the shared placement, tilt included', () => {
  expect(
    badgeProps(
      cleanBadge({
        text: '★ Most popular',
        place: 'edge',
        corner: 'top-start',
        tilt: -4,
      })!
    )
  ).toEqual({
    style: { '--badge-tilt': '-4deg' },
    'data-badge': 'solid',
    'data-place': 'top-start',
    'data-place-overlap': 'edge',
  });
  expect(placementProps()).toEqual({
    'data-place': 'top-end',
    'data-place-overlap': 'inside',
  });
  // Ready for a status dot on a round picture.
  expect(
    placementProps({ anchor: 'bottom-end', overlap: 'edge', round: true })
  ).toEqual({
    'data-place': 'bottom-end',
    'data-place-overlap': 'edge',
    'data-place-round': '',
  });
  expect(
    placementProps({
      anchor: 'nowhere' as never,
      overlap: 'outside' as never,
    })
  ).toEqual({ 'data-place': 'top-end', 'data-place-overlap': 'inside' });
});

test('the hide-after date is read the same everywhere', () => {
  // A date alone: up all that day, in UTC.
  expect(badgeEndsAt('2026-12-24')).toBe(Date.UTC(2026, 11, 25));
  // A time with no offset is UTC; with one, that moment.
  expect(badgeEndsAt('2026-12-24T18:30')).toBe(Date.UTC(2026, 11, 24, 18, 30));
  expect(badgeEndsAt('2026-12-24T18:30+05:30')).toBe(
    Date.UTC(2026, 11, 24, 13, 0)
  );
  expect(badgeEndsAt('2026-12-24T18:30Z')).toBe(Date.UTC(2026, 11, 24, 18, 30));
  for (const never of [undefined, '', 'soon', '2026-02-30', 42]) {
    expect(badgeEndsAt(never)).toBeNull();
  }
});

test('a badge hides itself after its date, but the editor still shows it', () => {
  const badge = { text: 'Last 3 days', until: '2026-12-24' };
  const before = Date.UTC(2026, 11, 24, 23, 0);
  const after = Date.UTC(2026, 11, 25, 0, 0);
  const live = (now: number) =>
    renderToString(createElement(SectionBadge, { badge, now }));
  expect(live(before)).toContain('Last 3 days');
  expect(live(before)).not.toContain('data-badge-ended');
  expect(live(after)).toBe('');
  // In the editor's preview it stays, struck through, so the creator can change it.
  const editor = renderToString(
    createElement(
      PreviewContext,
      { value: true },
      createElement(SectionBadge, { badge, now: after })
    )
  );
  expect(editor).toContain('Last 3 days');
  expect(editor).toContain('data-badge-ended');
  // A date long gone hides it on any section; one far off shows it.
  for (const block of BLOCKS.slice(0, 12)) {
    const gone = blockHtml(block, {
      tag: { text: 'Sold out', until: '2001-01-01' },
    });
    expect(gone, block.id).not.toContain('Sold out');
    const later = blockHtml(block, {
      tag: { text: 'Sold out', until: '2099-01-01' },
    });
    if (later) expect(later, block.id).toContain('Sold out');
  }
});

test('agents and the editor are told the same, in plain words', () => {
  const schema = settingsToJsonSchema(LOOK_SETTINGS) as {
    properties: Record<
      string,
      {
        title?: string;
        description?: string;
        properties: Record<string, { title?: string; enum?: unknown[] }>;
        required?: string[];
      }
    >;
  };
  const tag = schema.properties.tag!;
  expect(tag.title).toBe('Badge');
  expect(tag.required).toEqual(['text']);
  expect(Object.keys(tag.properties)).toEqual([
    'text',
    'color',
    // Its colour in dark mode (ui#324, e2e/badge-dark-colors.spec.ts).
    'darkColor',
    'style',
    'place',
    'corner',
    'tilt',
    // Its own details (ui#310, e2e/badge-style.spec.ts).
    'line',
    'lineWidth',
    'size',
    'spacing',
    'caps',
    'x',
    'y',
    'until',
  ]);
  expect(tag.properties.place!.enum).toEqual(['above', 'inside', 'edge']);
  expect(tag.properties.corner!.enum).toHaveLength(8);
  expect(tag.properties.color!.title).toBe('Colour');
});
