import { expect, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import {
  CARD_ACTIONS_SETTINGS,
  MAX_CARD_ACTIONS,
  cardActions,
  settingsToJsonSchema,
  type CardAction,
} from '../src';
import {
  BLOCKS,
  BLOCK_COMPONENT,
  appProps,
  sampleProps,
  withBuyLinks,
} from './setting-samples';

/* Buttons inside a card (C2): up to two, under its words. No browser. */

/** The cards that take buttons, as the clone test asked: link, featured, image, video and text. */
const CARDS = [
  'link-card',
  'featured-link',
  'site-image',
  'video-tile',
  'youtube-video',
  'text-block',
];

const block = (id: string) => {
  const found = BLOCKS.find((b) => b.id === id);
  if (!found) throw new Error(`No block ${id}`);
  return found;
};

/** A card's HTML with its sample settings, and `actions` as given. */
function render(id: string, actions?: unknown) {
  const info = block(id);
  const props: Record<string, unknown> = {
    ...appProps(info),
    ...withBuyLinks(info, sampleProps(info.settings, info.id)),
  };
  delete props.actions;
  if (actions !== undefined) props.actions = actions;
  return renderToString(createElement(BLOCK_COMPONENT(info), props));
}

/** Whether any link holds another link, which HTML doesn't allow. */
function linkInLink(html: string) {
  let depth = 0;
  for (const tag of html.matchAll(/<(\/?)a[\s>]/g)) {
    depth += tag[1] ? -1 : 1;
    if (depth > 1) return true;
  }
  return false;
}

const TWO: CardAction[] = [
  { label: 'Watch trailer', href: 'https://example.com/trailer' },
  { label: 'Buy ticket', href: 'https://example.com/tickets' },
];

test('the cards named take the shared buttons, and only those', () => {
  for (const info of BLOCKS) {
    const takes = info.settings.some(
      (field) => field === CARD_ACTIONS_SETTINGS[0]
    );
    expect(takes, info.id).toBe(CARDS.includes(info.id));
  }
});

test('a card with no buttons draws exactly as before', () => {
  for (const id of CARDS) {
    const before = render(id);
    expect(before, id).not.toContain('data-card-actions');
    // Nothing that isn't a button with words and a link draws anything.
    for (const none of [
      [],
      null,
      'Buy',
      42,
      {},
      [null, 7, 'Buy'],
      [{ label: '', href: 'https://example.com' }],
      [{ label: '  ', href: 'https://example.com' }],
      [{ label: 'Buy', href: '' }],
      [{ href: 'https://example.com' }],
    ]) {
      expect(render(id, none), `${id} ${JSON.stringify(none)}`).toBe(before);
    }
  }
});

test('a link card with no buttons keeps its one link as the whole card', () => {
  const html = render('link-card');
  // The block's first child is still the tile's own link.
  expect(html).toMatch(/^<div[^>]*data-block="link-card"[^>]*><a /);
});

test('every card draws both buttons, main first, beside its own link', () => {
  for (const id of CARDS) {
    const html = render(id, TWO);
    expect(html, id).toContain('data-card-actions=""');
    const main = html.indexOf('Watch trailer');
    const second = html.indexOf('Buy ticket');
    expect(main, id).toBeGreaterThan(-1);
    expect(second, id).toBeGreaterThan(main);
    expect(html, id).toContain('href="https://example.com/trailer"');
    expect(html, id).toContain('href="https://example.com/tickets"');
    expect(html, id).toContain('data-card-action="main"');
    expect(html, id).toContain('data-card-action="second"');
    expect(html, id).toContain('data-action="card_button"');
    expect(html, id).toContain('data-action="card_button_2"');
    // Each part the creator set is marked for editing in place.
    expect(html, id).toContain('data-edit="actions.0.label"');
    expect(html, id).toContain('data-edit="actions.1.href"');
    expect(linkInLink(html), `${id}: a link inside a link`).toBe(false);
  }
});

test('left unset, the main button is filled and the second an outline', () => {
  const shown = cardActions(TWO);
  expect(shown.map((a) => a.style)).toEqual(['solid', 'outline']);
  const html = render('text-block', TWO);
  const [main, second] = [...html.matchAll(/<a [^>]*>/g)].map((m) => m[0]);
  expect(main).toContain('bg-site-button');
  expect(second).toContain('border-site-button');
  expect(second).not.toContain('bg-site-button');
});

test('a style the creator picks is kept, and an unknown one falls back', () => {
  expect(
    cardActions([
      { ...TWO[0], style: 'text' },
      { ...TWO[1], style: 'soft' },
    ]).map((a) => a.style)
  ).toEqual(['text', 'soft']);
  expect(
    cardActions([
      { ...TWO[0], style: 'neon' as never },
      { ...TWO[1], style: 'neon' as never },
    ]).map((a) => a.style)
  ).toEqual(['solid', 'outline']);
});

test('at most two buttons show, and a skipped one keeps its edit path', () => {
  const three = [
    { label: '', href: 'https://example.com/blank' },
    ...TWO,
    { label: 'Third', href: 'https://example.com/third' },
  ];
  const shown = cardActions(three);
  expect(shown).toHaveLength(MAX_CARD_ACTIONS);
  // The blank one is skipped, so the first shown is the main button.
  expect(shown.map((a) => [a.label, a.index, a.style])).toEqual([
    ['Watch trailer', 1, 'solid'],
    ['Buy ticket', 2, 'outline'],
  ]);
  const html = render('link-card', three);
  expect(html).not.toContain('Third');
  expect(html).toContain('data-edit="actions.1.label"');
});

test('an unsafe address shows the words without a link', () => {
  const html = render('featured-link', [
    { label: 'Click me', href: 'javascript:alert(1)' },
  ]);
  expect(html).toContain('Click me');
  expect(html).not.toContain('javascript:');
  expect(html).toContain('data-unsafe-link');
});

test('a button can be a paid link that opens where the creator says', () => {
  const html = render('site-image', [
    {
      label: 'Shop',
      href: 'https://shop.example.com/',
      sponsored: true,
      newTab: false,
    },
  ]);
  const link = html.match(/<a [^>]*Shop|<a [^>]*href="https:\/\/shop[^>]*>/);
  expect(link?.[0]).toContain('sponsored');
  expect(link?.[0]).not.toContain('target="_blank"');
});

test('an agent is told what a button takes, in plain words', () => {
  const schema = settingsToJsonSchema(block('featured-link').settings) as {
    properties: Record<string, Record<string, unknown>>;
  };
  const actions = schema.properties.actions as {
    type: string;
    maxItems: number;
    description: string;
    items: {
      required: string[];
      properties: Record<string, { enum?: unknown[] }>;
      additionalProperties: boolean;
    };
  };
  expect(actions.type).toBe('array');
  expect(actions.maxItems).toBe(2);
  expect(actions.description).toContain('Up to two');
  expect(actions.items.required).toEqual(['label', 'href']);
  expect(actions.items.additionalProperties).toBe(false);
  expect(actions.items.properties.style.enum).toEqual([
    'solid',
    'outline',
    'soft',
    'text',
  ]);
  // Not required: a card added without buttons stays valid.
  expect((schema as unknown as { required: string[] }).required).not.toContain(
    'actions'
  );
});
