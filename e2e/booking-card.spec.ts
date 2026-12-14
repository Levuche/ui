import { expect, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  BookingCard,
  CreatorTheme,
  ITEM_KINDS,
  itemKindFits,
  noScriptProblems,
  productFields,
  productKinds,
  settingsToJsonSchema,
  type SellState,
} from '../src';
import { BLOCKS } from '../src/system/registry';
import { WORDS_DE } from '../src/system/words/de';
import { WORDS_ES } from '../src/system/words/es';
import { WORDS_FR } from '../src/system/words/fr';
import { WORDS_HI } from '../src/system/words/hi';
import { WORDS_PT } from '../src/system/words/pt';

/*
 * A booking card that sells (ui#193): the product brings its length and
 * price, the press is a plain link to the buy page where the buyer picks a
 * time, and only booking products fit it. No browser.
 */

type Props = Parameters<typeof BookingCard>[0];

const SESSION = { itemId: 'call1', variantId: 'session', priceId: 'usd' };
const ON_SALE: Props = {
  title: 'Portfolio review',
  duration: '45 min',
  price: '$[PRICE]',
  sell: SESSION,
  buyHref: '/buy/b1',
};

const html = (props: Props) =>
  renderToStaticMarkup(createElement(BookingCard, props));

const info = (id: string) => BLOCKS.find((block) => block.id === id)!;

test('only booking products fit a booking card and the slot picker', () => {
  for (const id of ['booking-card', 'slot-picker']) {
    expect(productKinds(info(id).settings), id).toEqual({ sell: ['booking'] });
  }
  // Every kind the app can map an item type to, and nothing else.
  expect(ITEM_KINDS).toContain('booking');
  expect(itemKindFits('booking', ['booking'])).toBe(true);
  expect(itemKindFits('download', ['booking'])).toBe(false);
  expect(itemKindFits('download', undefined)).toBe(true);
  expect(itemKindFits('download', [])).toBe(true);
  for (const odd of ['call', '', 'Booking', null, 3]) {
    expect(itemKindFits(odd, undefined), String(odd)).toBe(false);
  }
  // An agent reads the kind in the block's schema.
  const schema = settingsToJsonSchema(info('booking-card').settings);
  expect(JSON.stringify(schema.properties?.sell)).toContain(
    'of these kinds only: booking'
  );
  // A block that sells anything says nothing about kinds.
  const any = BLOCKS.find(
    (block) =>
      block.id !== 'booking-card' &&
      block.settings.some((field) => field.type === 'product')
  )!;
  expect(productKinds(any.settings)).toEqual({});
});

test('the length and the price of a booking come from its product', () => {
  expect(productFields(info('booking-card').settings)).toEqual({
    duration: 'sell',
    price: 'sell',
  });
  expect(info('booking-card').appOnly).toContain('policyLine');
});

test('on sale, the press is a plain link to the buy page saying "See times"', () => {
  const page = html(ON_SALE);
  expect(page).toMatch(/<a [^>]*href="\/buy\/b1"[^>]*>.*See times/);
  expect(page).not.toContain('<button');
  expect(page).not.toContain('data-sell=');
  expect(page).not.toContain('target=');
  expect(noScriptProblems(page)).toEqual([]);
  // The creator's own words still win.
  expect(html({ ...ON_SALE, buttonLabel: 'Pick a time' })).toContain(
    'Pick a time'
  );
  // Without a product it is the creator's booking link, as before.
  const own = html({
    title: 'Portfolio review',
    duration: '45 min',
    href: 'https://example.com/book',
  });
  expect(own).toContain('href="https://example.com/book"');
  expect(own).toContain('Book a call');
  expect(own).not.toContain('See times');
});

test('with a product, the length and price are marked as the product’s', () => {
  const page = html(ON_SALE);
  expect(page).not.toContain('data-edit="duration"');
  expect(page).not.toContain('data-edit="price"');
  // Both the length and the price open the product setting in edit mode.
  const marks = page.match(/data-edit="sell" data-edit-kind="setting"/g) ?? [];
  expect(marks.length).toBeGreaterThanOrEqual(3);
  // Typed, they're the creator's words to edit in place.
  const typed = html({
    title: 'Portfolio review',
    duration: '45 min',
    price: '$[PRICE]',
    href: 'https://example.com/book',
  });
  expect(typed).toContain('data-edit="duration"');
  expect(typed).toContain('data-edit="price"');
});

test('the booking’s rule shows under the price, as plain words', () => {
  const rule = 'Free to cancel until 24 hours before';
  const page = html({ ...ON_SALE, policyLine: `  ${rule} ` });
  expect(page).toContain(`>${rule}</p>`);
  expect(page.indexOf('$[PRICE]')).toBeLessThan(page.indexOf(rule));
  expect(page.indexOf(rule)).toBeLessThan(page.indexOf('See times'));
  // Blank or left out: no empty line.
  for (const policyLine of [undefined, '', '   ']) {
    expect(html({ ...ON_SALE, policyLine })).toBe(html(ON_SALE));
  }
  // A rule with no place to break still wraps.
  expect(html({ ...ON_SALE, policyLine: 'x'.repeat(60) })).toContain(
    '[overflow-wrap:anywhere]'
  );
});

test('a booking that can’t be bought says why, with no link', () => {
  const closed: [SellState, string][] = [
    ['sold_out', 'Sold out'],
    ['unavailable', 'Not on sale right now'],
    ['not_taking_orders', 'Not taking orders right now'],
  ];
  for (const [sellState, words] of closed) {
    const page = html({ ...ON_SALE, sellState });
    expect(page, sellState).toContain(words);
    expect(page, sellState).not.toContain('<a ');
    expect(noScriptProblems(page), sellState).toEqual([]);
  }
  // No buy page from the app: never a press that goes nowhere.
  const none = html({ ...ON_SALE, buyHref: undefined });
  expect(none).toContain('Not on sale right now');
  expect(none).not.toContain('<a ');
});

test('a free call and a group session draw as the product says', () => {
  const free = html({ ...ON_SALE, price: 'Free', duration: '15 min' });
  expect(free).toContain('Free');
  expect(free).toContain('15 min');
  const group = html({
    ...ON_SALE,
    title: 'Small group class, 6 seats',
    duration: '90 min',
  });
  expect(group).toContain('90 min');
  expect(noScriptProblems(group)).toEqual([]);
});

test('a booking card says "See times" in the page’s language', () => {
  const sets = {
    de: WORDS_DE,
    es: WORDS_ES,
    fr: WORDS_FR,
    hi: WORDS_HI,
    pt: WORDS_PT,
  };
  for (const [language, words] of Object.entries(sets)) {
    const page = renderToStaticMarkup(
      createElement(
        CreatorTheme,
        { theme: { language }, words },
        createElement(BookingCard, ON_SALE)
      )
    );
    expect(page, language).toContain(words.props.seeTimes);
    expect(words.props.seeTimes, language).not.toBe('See times');
  }
});
