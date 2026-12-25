import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from '@playwright/test';
import {
  EventCard,
  blockInfo,
  itemKindFits,
  productKinds,
  settingShown,
  settingsToJsonSchema,
  type ItemSell,
} from '../src';
import { BLOCKS } from '../src/system/registry';

/*
 * An event card that sells tickets from its product (ui#196, app#345). The
 * product's event fills the title, times, zone and place, so they're marked
 * as the product in edit mode; sold out is the buy page's to say, since a
 * published page is cached; and the press is a plain link. No browser.
 */

const SELL: ItemSell = { itemId: 'item1', variantId: 'var1', priceId: 'pri1' };
const NOW = Date.UTC(2027, 0, 10, 12);

const base = {
  title: 'Sourdough workshop',
  start: '2027-03-15T19:00',
  end: '2027-03-15T21:00',
  timeZone: 'Europe/London',
  venue: 'The Bakehouse',
  city: 'Leeds',
  now: NOW,
};

const draw = (props: Record<string, unknown>) =>
  renderToStaticMarkup(createElement(EventCard, { ...base, ...props }));

test('with a product, Get tickets is a plain link to the buy page', () => {
  const html = draw({ sell: SELL, buyHref: '/buy/b1', priceLine: 'From $25' });
  const link = html.match(/<a[^>]*href="\/buy\/b1"[^>]*>/)?.[0];
  expect(link, 'a link to the buy page').toBeDefined();
  expect(html).toContain('Get tickets');
  expect(html).not.toContain('data-sell');
  expect(html).not.toMatch(/<button(?![^>]*aria-expanded)[^>]*>Get tickets/);
  expect(html).toContain('data-part="price"');
  expect(html).toContain('From $25');
});

test('with no script the card shows date, time, zone, calendar and the link', () => {
  const html = draw({ sell: SELL, buyHref: '/buy/b1' });
  expect(html).toMatch(/<time[^>]*dateTime="2027-03-15T19:00:00.000Z"/);
  expect(html).toContain('Mon, Mar 15, 2027');
  expect(html).toContain('UTC');
  expect(html).toContain('Add to calendar');
  expect(html).toContain('href="/buy/b1"');
});

test('with a product, Sold out (toggle or published) leaves the link', () => {
  for (const props of [
    { soldOut: true },
    { sellState: 'sold_out' },
    { soldOut: true, sellState: 'sold_out' },
  ]) {
    const html = draw({ sell: SELL, buyHref: '/buy/b1', ...props });
    expect(html, JSON.stringify(props)).toContain('href="/buy/b1"');
    expect(html, JSON.stringify(props)).not.toContain('Sold out');
  }
});

test('with a product, a closed sale still says why and is no link', () => {
  const html = draw({
    sell: SELL,
    buyHref: '/buy/b1',
    sellState: 'not_taking_orders',
  });
  expect(html).not.toContain('href="/buy/b1"');
  expect(html).toContain('Not taking orders right now');
});

test('without a product, the Sold out toggle still closes it', () => {
  const html = draw({ href: 'https://tickets.example.com/e/1', soldOut: true });
  expect(html).toContain('Sold out');
  expect(html).not.toContain('tickets.example.com/e/1"');
});

test('with a product, its facts are marked as the product, not typed', () => {
  const html = draw({ sell: SELL, buyHref: '/buy/b1' });
  for (const path of ['title', 'venue', 'city', 'timeZone', 'start']) {
    expect(html, path).not.toContain(`data-edit="${path}"`);
  }
  expect(html).toMatch(/data-edit="sell"[^>]*data-edit-kind="setting"/);
  const plain = draw({});
  for (const path of ['title', 'venue', 'city', 'timeZone', 'start']) {
    expect(plain, path).toContain(`data-edit="${path}"`);
  }
});

test('an online event says Online in place of the venue', () => {
  const html = draw({ online: true });
  expect(html).toContain('Online');
  expect(html).not.toContain('The Bakehouse');
  expect(html).not.toContain('Leeds');
  // Both calendar links say where it is.
  expect(html).toMatch(/location=Online|LOCATION:Online/);
});

test('the registry locks the event facts to the product', () => {
  const card = blockInfo('event-card')!;
  const field = (name: string) =>
    card.settings.find((setting) => setting.name === name) as
      { fromProduct?: string; when?: unknown } | undefined;
  for (const name of [
    'title',
    'start',
    'end',
    'timeZone',
    'venue',
    'city',
    'online',
  ]) {
    expect(field(name)?.fromProduct, name).toBe('sell');
  }
  const soldOut = card.settings.find((setting) => setting.name === 'soldOut')!;
  expect(settingShown(soldOut, {})).toBe(true);
  expect(settingShown(soldOut, { sell: SELL })).toBe(false);
  expect(card.appOnly).toContain('priceLine');
});

test('only event products fit an event card', () => {
  const card = BLOCKS.find((block) => block.id === 'event-card')!;
  expect(productKinds(card.settings)).toEqual({ sell: ['event'] });
  expect(itemKindFits('event', ['event'])).toBe(true);
  expect(itemKindFits('booking', ['event'])).toBe(false);
  expect(itemKindFits('download', ['event'])).toBe(false);
  const schema = settingsToJsonSchema(card.settings);
  expect(JSON.stringify(schema.properties?.sell)).toContain(
    'of these kinds only: event'
  );
});
