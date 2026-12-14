import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from '@playwright/test';
import { TipJar, minorAmount, minorDigits, tipAmounts } from '../src';
import { blockInfo } from '../src/system/registry';
import { noScriptProblems } from '../src/system/no-script';

/*
 * The tip jar on a creator's page (ui#191): no script and no form, each
 * amount a plain link to the item's buy page.
 */

const html = (props: Parameters<typeof TipJar>[0]) =>
  renderToStaticMarkup(createElement(TipJar, props));

const hrefs = (markup: string) =>
  [...markup.matchAll(/<a [^>]*href="([^"]*)"/g)].map((m) =>
    m[1].replaceAll('&amp;', '&')
  );

test('amounts in minor units are written in their currency', () => {
  expect(minorAmount(500, 'USD')).toBe('$5');
  expect(minorAmount(250, 'usd')).toBe('$2.50');
  expect(minorAmount(200, 'EUR', 'de-DE').replace(/\s/g, ' ')).toBe('2 €');
  expect(minorAmount(49900, 'INR', 'en-IN')).toBe('₹499');
  // A zero-decimal currency: 500 minor units is 500 yen, not 5.
  expect(minorAmount(500, 'JPY')).toBe('¥500');
  expect(minorAmount(1050, 'JPY')).toBe('¥1,050');
  // Read by ISO 4217, where Intl shows some with fewer digits.
  expect(minorAmount(2500000, 'IDR', 'id-ID').replace(/\s/g, ' ')).toBe(
    'Rp 25.000'
  );
  expect(minorAmount(1500, 'KWD')).toMatch(/^KWD\s1\.500$/);
  expect([minorDigits('usd'), minorDigits('JPY'), minorDigits('KWD')]).toEqual([
    2, 0, 3,
  ]);
  // A code Intl doesn't know never throws on the page.
  expect(minorAmount(500, 'XX1')).toBe('500 XX1');
});

test('tip amounts link to the buy page with the amount in minor units', () => {
  expect(
    tipAmounts([300, 500, 0, -1, 2.5, '7'], {
      currency: 'JPY',
      buyHref: '/buy/b4',
    })
  ).toEqual([
    { label: '¥300', buyHref: '/buy/b4?amount=300' },
    { label: '¥500', buyHref: '/buy/b4?amount=500' },
  ]);
  expect(
    tipAmounts([500], { currency: 'USD', buyHref: '/buy/b4?ref=amy' })
  ).toEqual([{ label: '$5', buyHref: '/buy/b4?ref=amy&amount=500' }]);
  // Never a link to another site.
  for (const buyHref of ['https://example.com/buy', '//evil.test/b', null])
    expect(
      tipAmounts([500], { currency: 'USD', buyHref })[0].buyHref
    ).toBeUndefined();
});

test('on a creator’s page each amount is a link, and nothing needs a script', () => {
  for (const [currencyCode, labels] of [
    ['USD', ['$3', '$5', '$10']],
    ['EUR', ['€3', '€5', '€10']],
    ['INR', ['₹3', '₹5', '₹10']],
    ['JPY', ['¥300', '¥500', '¥1,000']],
  ] as const) {
    const markup = html({ buyHref: '/buy/b4', currencyCode });
    expect(noScriptProblems(markup), currencyCode).toEqual([]);
    expect(markup).not.toContain('<form');
    expect(markup).not.toContain('<button');
    expect(markup).not.toContain('<input');
    expect(hrefs(markup)).toEqual([
      '/buy/b4?amount=300',
      '/buy/b4?amount=500',
      '/buy/b4?amount=1000',
      '/buy/b4',
    ]);
    for (const label of labels) expect(markup).toContain(`>${label}<`);
    expect(markup).toContain('Other amount');
  }
});

test('amounts the app drew are used as they are, and Other goes to its own page', () => {
  const markup = html({
    amounts: [
      { label: '$2', buyHref: '/buy/b4?amount=200' },
      { label: '$4', buyHref: 'https://example.com/x' },
    ],
    otherHref: '/buy/b4?other=1',
  });
  expect(hrefs(markup)).toEqual(['/buy/b4?amount=200', '/buy/b4?other=1']);
  expect(markup).not.toContain('$4');
  // A typed sign is ignored once the amounts are links.
  expect(
    html({ buyHref: '/buy/b4', currencyCode: 'EUR', currency: '$' })
  ).not.toContain('>$');
});

test('a closed item says so once, with no links', () => {
  for (const [sellState, words] of [
    ['sold_out', 'Sold out'],
    ['not_taking_orders', 'Not taking orders right now'],
    ['unavailable', 'Not on sale right now'],
  ] as const) {
    const markup = html({ buyHref: '/buy/b4', currencyCode: 'USD', sellState });
    expect(hrefs(markup), sellState).toEqual([]);
    expect(markup.split(words).length - 1, sellState).toBe(1);
    expect(noScriptProblems(markup), sellState).toEqual([]);
  }
  // No currency named: no amount is guessed, only Other.
  expect(hrefs(html({ buyHref: '/buy/b4' }))).toEqual(['/buy/b4']);
  // No buy page that works: it says it isn't on sale.
  const nowhere = html({ buyHref: 'https://example.com', currencyCode: 'USD' });
  expect(hrefs(nowhere)).toEqual([]);
  expect(nowhere).toContain('Not on sale right now');
});

test('with no buy page it is the old form, as the editor’s preview shows it', () => {
  const old = html({ amounts: [3, 5, 10], currency: '€' });
  expect(old).toContain('<form');
  expect(old).toContain('>€</span>5</span></button>');
  // With the product's currency the amounts are minor units, and the
  // product's sign wins over a typed one.
  const preview = html({
    amounts: [300, 500, 1000],
    currencyCode: 'USD',
    currency: '€',
  });
  expect(preview).toContain('>$</span>5</span></button>');
  expect(preview).not.toContain('€');
  expect(html({ amounts: [500], currencyCode: 'JPY' })).toContain(
    '>¥</span>500</span></button>'
  );
});

test('the registry: no script needed, no currency sign setting, minor units', () => {
  const info = blockInfo('tip-jar')!;
  expect(info.client).toBe(false);
  expect(info.needsScript).toBeUndefined();
  const names = info.settings.map((field) => field.name);
  expect(names).not.toContain('currency');
  const amounts = info.settings.find((field) => field.name === 'amounts') as {
    default?: unknown;
    help?: string;
  };
  expect(amounts.default).toEqual([300, 500, 1000]);
  expect(amounts.help).toMatch(/currency comes from the product/);
  for (const name of ['buyHref', 'otherHref', 'currencyCode', 'sellState'])
    expect(info.appOnly).toContain(name);
});
