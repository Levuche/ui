import { expect, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  ActionCard,
  Collection,
  FeaturedLink,
  LinkCard,
  cleanTextStyle,
  isLargeText,
  textStyleCss,
  textStyleIssue,
} from '../src';

/* A card's title and detail line in their own text style (ui#306). */

const html = (type: unknown, props: Record<string, unknown>) =>
  renderToStaticMarkup(createElement(type as never, props as never));

const CARDS: [string, unknown, Record<string, unknown>][] = [
  [
    'link-card',
    LinkCard,
    {
      href: 'https://a.com',
      title: 'Presets',
      detail: 'Twelve looks',
      look: 'text',
    },
  ],
  [
    'featured-link',
    FeaturedLink,
    { href: 'https://a.com', title: 'Presets', detail: 'Twelve looks' },
  ],
  [
    'action-card',
    ActionCard,
    {
      href: 'https://a.com',
      title: 'Presets',
      detail: 'Twelve looks',
      buttonLabel: 'Get them',
    },
  ],
  [
    'collection',
    Collection,
    {
      items: [
        { title: 'Presets', detail: 'Twelve looks', href: 'https://a.com' },
      ],
    },
  ],
];

test('a card that sets no text style draws exactly as before', () => {
  for (const [id, Card, props] of CARDS) {
    const before = html(Card, props);
    for (const junk of [
      undefined,
      null,
      {},
      'big',
      42,
      { size: 'huge', family: 'comic', color: 'url(x)' },
    ]) {
      expect(
        html(Card, { ...props, titleStyle: junk, detailStyle: junk }),
        id
      ).toBe(before);
    }
    // Title and detail carry no inline style until a creator sets one.
    expect(before, id).not.toMatch(
      /data-edit="[^"]*(title|detail)"[^>]*style="/
    );
  }
});

test('the test page’s title and detail are reachable with settings alone', () => {
  // Evidence from the test: Inter Tight 800 21px white; detail 14px white at 85%.
  const title = {
    family: 'heading',
    size: 21,
    weight: '800',
    color: '#ffffff',
  };
  const detail = { size: 14, color: '#ffffff', opacity: 85 };
  expect(textStyleCss(title)).toEqual({
    fontFamily: 'var(--site-heading-font, var(--site-font))',
    fontSize: '1.3125rem',
    fontWeight: 800,
    color: '#ffffff',
  });
  expect(textStyleCss(detail)).toEqual({
    fontSize: '0.875rem',
    color: 'color-mix(in srgb, #ffffff 85%, transparent)',
  });
  for (const [id, Card, props] of CARDS) {
    const out = html(Card, {
      ...props,
      titleStyle: title,
      detailStyle: detail,
    });
    expect(out, id).toContain(
      'font-size:1.3125rem;font-weight:800;color:#ffffff'
    );
    expect(out, id).toContain(
      'font-size:0.875rem;color:color-mix(in srgb, #ffffff 85%, transparent)'
    );
  }
});

test('each field is checked and kept in range', () => {
  expect(cleanTextStyle({ size: 4, spacing: 40, opacity: 10 })).toEqual({
    size: 10,
    spacing: 6,
    opacity: 40,
  });
  expect(cleanTextStyle({ size: 99, spacing: -9 })).toEqual({
    size: 48,
    spacing: -3,
  });
  // Full strength is the usual: nothing to write.
  expect(cleanTextStyle({ opacity: 100 })).toBeNull();
  expect(textStyleCss({ family: 'code' })?.fontFamily).toContain('monospace');
  expect(textStyleCss({ spacing: -0.5 })).toEqual({
    letterSpacing: '-0.0312rem',
  });
  // Strength alone fades the words the card already has.
  expect(textStyleCss({ opacity: 60 })).toEqual({
    color: 'color-mix(in srgb, currentColor 60%, transparent)',
  });
});

test('words are checked against the card, and large ones only warn', () => {
  // White on the test card's orange: about 3:1.
  const onOrange = textStyleIssue(
    { color: '#ffffff', size: 14 },
    { fill: '#DD6631' }
  );
  expect(onOrange?.warning).toBe(false);
  expect(onOrange?.message).toMatch(/only 3(\.\d)?:1/);
  const big = textStyleIssue(
    { color: '#ffffff', size: 21, weight: '800' },
    { fill: '#DD6631' }
  );
  expect(big?.warning).toBe(true);
  expect(isLargeText({ size: 21, weight: '800' })).toBe(true);
  expect(isLargeText({ size: 21 })).toBe(false);
  // Readable words, or nothing to check, say nothing.
  expect(textStyleIssue({ color: '#111111' }, { fill: '#ffffff' })).toBeNull();
  expect(textStyleIssue({ size: 30 }, { fill: '#ffffff' })).toBeNull();
  // A faded line is checked as drawn: the card shows through it.
  expect(
    textStyleIssue({ opacity: 40 }, { fill: '#ffffff', ink: '#555555' })
  ).not.toBeNull();
});
