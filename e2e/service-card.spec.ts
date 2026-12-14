import { expect, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  CreatorTheme,
  SERVICE_SELL_LABELS,
  ServiceCard,
  cleanServiceTiers,
  type ItemSell,
} from '../src';
import { BLOCKS } from '../src/system/registry';
import { noScriptProblems } from '../src/system/no-script';
import { WORDS_DE } from '../src/system/words/de';

/*
 * The service card (ui#203): work done for one buyer, with one link to the
 * app's buy page. Drawn to a string, as a live page is.
 */

const ITEM: ItemSell = {
  itemId: 'review',
  variantId: 'review_1',
  priceId: 'price_1',
};

const card = (props: Record<string, unknown> = {}) =>
  renderToStaticMarkup(
    createElement(ServiceCard, {
      title: 'Script review',
      detail: 'I read your script and send notes.',
      includes: ['Line-by-line notes', 'A voice memo'],
      price: '$[PRICE]',
      sell: ITEM,
      buyHref: '/buy/service',
      ...props,
    })
  );

const links = (html: string) =>
  [...html.matchAll(/<a [^>]*href="([^"]*)"/g)].map((match) => match[1]);

test('it is in the registry as a free offer drawn on the server', () => {
  const block = BLOCKS.find((entry) => entry.id === 'service-card');
  expect(block?.group).toBe('offers');
  expect(block?.pack).toBe('core');
  expect(block?.client).toBe(false);
  const fields = block!.settings.map((field) => field.name);
  expect(fields).toEqual(
    expect.arrayContaining([
      'title',
      'detail',
      'image',
      'imageAlt',
      'includes',
      'price',
      'was',
      'buttonLabel',
      'sell',
      'sellLabels',
      'labels',
    ])
  );
  expect(block!.appOnly).toEqual(
    expect.arrayContaining([
      'tiers',
      'deliveryDays',
      'slotsLeft',
      'lowSlotsAt',
      'deposit',
      'sellState',
      'buyHref',
    ])
  );
});

test('the press is one link to the buy page, with no form and no script', () => {
  const html = card();
  expect(html).toContain('data-block="service-card"');
  expect(links(html)).toEqual(['/buy/service']);
  expect(html).not.toContain('<form');
  expect(html).not.toContain('<button');
  expect(html).toContain('>Request<');
  expect(noScriptProblems(html)).toEqual([]);
});

test('"What you get" lists its lines, up to six', () => {
  const html = card({
    includes: Array.from({ length: 8 }, (_, i) => `Line ${i + 1}`),
  });
  expect(html).toContain('What you get');
  expect(html.match(/<li /g)).toHaveLength(6);
  expect(card({ includes: [] })).not.toContain('What you get');
});

test('the price is locked to the product when it sells', () => {
  const html = card();
  expect(html).toContain('data-edit="sell"');
});

test('"From {price}" when the packages differ, the one price when they don’t', () => {
  const differ = card({
    tiers: [
      { name: 'Short script', price: '$[LOW]' },
      { name: 'Feature script', price: '$[HIGH]' },
    ],
    price: '$[LOW]',
  });
  expect(differ).toContain('data-price-from');
  expect(differ).toContain('Feature script');
  expect(differ).toContain('data-service-tiers');
  const same = card({
    tiers: [
      { name: 'A', price: '$[PRICE]' },
      { name: 'B', price: '$[PRICE]' },
    ],
  });
  expect(same).not.toContain('data-price-from');
  expect(card()).not.toContain('data-price-from');
});

test('packages are capped at three and empty ones dropped', () => {
  expect(
    cleanServiceTiers([
      { name: '', price: '$1' },
      { name: 'A', price: '' },
      { name: 'B', price: '$2' },
      { name: 'C', price: '$3' },
      { name: 'D', price: '$4' },
      { name: 'E', price: '$5' },
    ])
  ).toEqual([
    { name: 'B', price: '$2' },
    { name: 'C', price: '$3' },
    { name: 'D', price: '$4' },
  ]);
  expect(
    card({ tiers: [{ name: 'Only', price: '$[ONE]' }], price: undefined })
  ).toContain('$[ONE]');
});

test('delivery time, few spots and the deposit line come from the app', () => {
  expect(card({ deliveryDays: 7 })).toContain('Delivered within 7 days');
  expect(card({ deliveryDays: 1 })).toContain('Delivered within 1 day');
  expect(card({ deliveryDays: 0 })).not.toContain('Delivered');
  expect(card({ deliveryDays: 2.5 })).not.toContain('Delivered');
  expect(card({ slotsLeft: 2, lowSlotsAt: 3 })).toContain('Only 2 left');
  expect(card({ slotsLeft: 4, lowSlotsAt: 3 })).not.toContain('data-few-left');
  expect(card({ slotsLeft: 2 })).not.toContain('data-few-left');
  const deposit = card({ deposit: '$[NOW] now, the rest on delivery' });
  expect(deposit).toContain('$[NOW] now, the rest on delivery');
});

test('closed states use service words and aren’t links', () => {
  const words = {
    sold_out: 'No spots left right now',
    unavailable: 'Not available right now',
    not_taking_orders: 'Not taking requests right now',
  };
  for (const [state, text] of Object.entries(words)) {
    const html = card({ sellState: state });
    expect(html, state).toContain(text);
    expect(links(html), state).toEqual([]);
    expect(noScriptProblems(html), state).toEqual([]);
  }
  expect(SERVICE_SELL_LABELS.notTakingOrders).toBe(
    'Not taking requests right now'
  );
  // The creator's own words still win.
  expect(
    card({
      sellState: 'not_taking_orders',
      sellLabels: { notTakingOrders: 'Back in March' },
    })
  ).toContain('Back in March');
});

test('no picture draws no empty tile', () => {
  expect(card()).not.toContain('data-part="picture"');
  const pictured = card({
    image: 'https://example.com/review.jpg',
    imageAlt: 'A marked-up script',
  });
  expect(pictured).toContain('alt="A marked-up script"');
});

test('with no product the card shows no dead button', () => {
  const html = card({ sell: undefined, buyHref: undefined });
  expect(html).not.toContain('Request');
  expect(links(html)).toEqual([]);
});

test('the words follow the page language', () => {
  const html = renderToStaticMarkup(
    createElement(
      CreatorTheme,
      { theme: { language: 'de' }, words: WORDS_DE },
      createElement(ServiceCard, {
        title: 'Drehbuch-Feedback',
        includes: ['Notizen'],
        price: '$[PRICE]',
        deliveryDays: 1200,
        slotsLeft: 2,
        lowSlotsAt: 3,
        sell: ITEM,
        buyHref: '/buy/service',
      })
    )
  );
  expect(html).toContain('Das bekommst du');
  expect(html).toContain('Lieferung innerhalb von 1.200 Tagen');
  expect(html).toContain('Nur noch 2 Plätze frei');
  expect(html).toContain('>Anfragen<');
});
