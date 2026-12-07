import { expect, test } from '@playwright/test';
import { createElement, type ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import {
  BuyLink,
  BuySummary,
  CREATOR_SELLS,
  OrderSummary,
  SaleSplit,
  cleanItemSell,
  cleanSellRef,
  readSell,
  REFERRAL_CODE,
  referralHref,
  sameSitePath,
  sellJson,
  sellKind,
  type SellState,
} from '../src';
import { BLOCKS } from '../src/system/registry';
import type { SettingField } from '../src/system/settings';

/*
 * Selling: the references a block writes and the app reads back, the buy
 * link, and the buyer's pages. No browser.
 */

/** The page as text, without the marks React puts between words. */
const html = (element: ReactElement) =>
  renderToString(element).replace(/<!-- -->/g, '');

const ITEM = { itemId: '6a1b2c', variantId: 'session', priceId: 'usd' };

test('a reference keeps only what BuildBase takes, checked', () => {
  expect(
    cleanSellRef({
      ...ITEM,
      quantity: 2,
      slotStart: '2027-06-07T13:00:00.000Z',
      couponCode: 'SPRING-10',
      extra: 'dropped',
    })
  ).toEqual({
    ...ITEM,
    quantity: 2,
    slotStart: '2027-06-07T13:00:00.000Z',
    couponCode: 'SPRING-10',
  });
  expect(cleanSellRef({ ...ITEM, quantity: 0, amount: 1.5 })).toEqual(ITEM);
  expect(cleanSellRef({ ...ITEM, slotStart: 'tomorrow' })).toEqual(ITEM);
  expect(
    cleanSellRef({ itemId: 'a b', variantId: 'v', priceId: 'p' })
  ).toBeNull();
  expect(cleanSellRef('nope')).toBeNull();
});

test('plans and credit packs are told apart', () => {
  const plan = cleanSellRef({ planVersionId: 'p1', billingInterval: 'yearly' });
  expect(plan && sellKind(plan)).toBe('plan');
  expect(
    cleanSellRef({ planVersionId: 'p1', billingInterval: 'often' })
  ).toEqual({
    planVersionId: 'p1',
  });
  const credits = cleanSellRef({ creditPackageId: 'starter' });
  expect(credits && sellKind(credits)).toBe('credits');
  expect(sellKind(ITEM)).toBe('item');
});

test('a reference goes through a form and back', () => {
  const data = new FormData();
  data.set('sell', sellJson({ ...ITEM, free: true }));
  expect(readSell(data)).toEqual({ ...ITEM, free: true });
  expect(readSell('{not json')).toBeNull();
  expect(readSell(new FormData())).toBeNull();
  expect(sellJson({ itemId: '', variantId: '', priceId: '' })).toBe('');
});

test('a referral code goes on a link as ?ref=, last one wins', () => {
  expect(referralHref('https://example.com/a', 'asha')).toBe(
    'https://example.com/a?ref=asha'
  );
  expect(referralHref('https://example.com/a?x=1#top', 'asha')).toBe(
    'https://example.com/a?x=1&ref=asha#top'
  );
  expect(referralHref('https://example.com/a?ref=old&x=1', 'new')).toBe(
    'https://example.com/a?x=1&ref=new'
  );
  expect(referralHref('/a', 'bad code!')).toBe('/a');
  // The same lengths @levuche/kit's isReferralCode takes (3 to 32): a code
  // kit would refuse on the next page never goes on the link (ui#152).
  expect(REFERRAL_CODE.source).toBe('^[A-Za-z0-9_-]{3,32}$');
  expect(referralHref('/buy/x', 'ab')).toBe('/buy/x');
  expect(referralHref('/buy/x', 'abc')).toBe('/buy/x?ref=abc');
  expect(referralHref('/buy/x', 'a'.repeat(32))).toBe(
    `/buy/x?ref=${'a'.repeat(32)}`
  );
  expect(referralHref('/buy/x', 'a'.repeat(33))).toBe('/buy/x');
  expect(referralHref('/buy/x?ref=old', 'a'.repeat(40))).toBe('/buy/x?ref=old');
  // Every older code goes, and an anchor with a # of its own stays whole.
  expect(referralHref('/a?ref=x&y=1&ref=z#p#q', 'new')).toBe(
    '/a?y=1&ref=new#p#q'
  );
});

test('a creator’s page sells items only: plans and credit packs are refused', () => {
  expect(CREATOR_SELLS).toEqual(['item']);
  const plan = { planVersionId: 'p1', billingInterval: 'yearly' };
  const credits = { creditPackageId: 'starter' };
  expect(cleanItemSell(ITEM)).toEqual(ITEM);
  expect(cleanItemSell(plan)).toBeNull();
  expect(cleanItemSell(credits)).toBeNull();
  // Read back from a form, a plan or a credit pack is nothing to sell.
  for (const ref of [plan, credits]) {
    const data = new FormData();
    data.set('sell', JSON.stringify(ref));
    expect(readSell(data)).toBeNull();
    expect(readSell(JSON.stringify(ref))).toBeNull();
    expect(sellJson(ref as never)).toBe('');
  }
});

test('every product setting sells items, and its prices come from it', () => {
  const checkFields = (
    fields: readonly SettingField[],
    where: string
  ): void => {
    const names = new Set(fields.map((field) => field.name));
    const products = fields.filter((field) => field.type === 'product');
    for (const field of products) {
      if (field.type !== 'product') continue;
      expect(field.sells, `${where}.${field.name}`).toEqual(['item']);
    }
    for (const field of fields) {
      if (field.type === 'list' || field.type === 'group') {
        checkFields(field.fields ?? [], `${where}.${field.name}`);
      }
      if (field.type !== 'text') continue;
      // A price beside a product is the product's, never typed.
      if (products.length > 0 && /^(price|was|yearlyPrice)$/.test(field.name)) {
        expect(field.fromProduct, `${where}.${field.name}`).toBeDefined();
      }
      if (field.fromProduct) {
        expect(names.has(field.fromProduct), `${where}.${field.name}`).toBe(
          true
        );
      }
    }
  };
  for (const block of BLOCKS) checkFields(block.settings, block.id);
});

test('a buy link goes only to a path on this site', () => {
  expect(sameSitePath('/buy/b1')).toBe('/buy/b1');
  expect(sameSitePath('/buy/b1?slot=x')).toBe('/buy/b1?slot=x');
  for (const href of [
    'https://example.com/buy',
    '//example.com/buy',
    '/\\example.com/buy',
    'javascript:alert(1)',
    'buy/b1',
    '',
    undefined,
  ]) {
    expect(sameSitePath(href), String(href)).toBeUndefined();
  }
});

test('the buy link is a plain link, never a button', () => {
  const page = html(
    createElement(BuyLink, { href: '/buy/b1', children: 'Buy' })
  );
  expect(page).toMatch(/^<a [^>]*href="\/buy\/b1"/);
  expect(page).not.toContain('type="button"');
  expect(page).not.toContain('<button');
  expect(page).not.toContain('data-sell=');
  expect(page).not.toContain('target=');
});

test('a buy link that can’t be followed is words, not a link', () => {
  const closed: [SellState | undefined, string | undefined, string][] = [
    ['sold_out', '/buy/b1', 'Sold out'],
    ['unavailable', '/buy/b1', 'Not on sale right now'],
    ['not_taking_orders', '/buy/b1', 'Not taking orders right now'],
    // No buy page, or one on another site: never a press that goes nowhere.
    ['idle', undefined, 'Not on sale right now'],
    ['idle', 'https://example.com/pay', 'Not on sale right now'],
    // A state the page doesn't know is never a live press.
    ['error' as SellState, '/buy/b1', 'Not on sale right now'],
  ];
  for (const [state, href, words] of closed) {
    const page = html(createElement(BuyLink, { href, state, children: 'Buy' }));
    expect(page, `${state} ${href}`).toContain(words);
    expect(page, `${state} ${href}`).not.toContain('<a ');
    expect(page, `${state} ${href}`).not.toContain('<button');
  }
});

const PRODUCT = {
  title: 'Weeknight dinners',
  seller: 'Desi Origins',
  price: '$9',
  termsHref: '/terms',
  refundHref: '/refunds',
  privacyHref: '/privacy',
  refundText: 'Ask within 14 days.',
  action: '/buy/b1',
  backHref: '/',
  retryHref: '/buy/b1',
};

test('the buy page is a plain form, with no script', () => {
  const page = html(
    createElement(BuySummary, { ...PRODUCT, euConsent: 'Start it now.' })
  );
  expect(page).not.toContain('<script');
  expect(page).not.toContain('data-sell');
  expect(page).not.toContain('data-block');
  expect(page).toContain('Sold by Desi Origins');
  expect(page).toMatch(/<form[^>]*method="post"/);
  expect(page).toMatch(/<form[^>]*action="\/buy\/b1"/);
  expect(page).toContain('name="name"');
  expect(page).toMatch(/autocomplete="name"/i);
  expect(page).toMatch(
    /type="email"[^>]*name="email"|name="email"[^>]*type="email"/
  );
  expect(page).toMatch(/type="checkbox"[^>]*name="euConsent"/);
  expect(page).toMatch(/<button[^>]*type="submit"/);
  expect(page).toContain('Continue to payment');
  // No EU box unless the app turns it on.
  expect(html(createElement(BuySummary, PRODUCT))).not.toContain('checkbox');
  // A form never posts to another site.
  expect(
    html(
      createElement(BuySummary, {
        ...PRODUCT,
        action: 'https://example.com/pay',
      })
    )
  ).not.toContain('example.com');
});

test('a buy page that can’t sell says why, with no form', () => {
  const states = {
    'sold-out': 'Sold out. Desi Origins hasn’t added more yet.',
    'not-on-sale': 'Not on sale right now.',
    'not-taking-orders': 'Not taking orders right now.',
    busy: 'Lots of people are buying right now.',
  } as const;
  for (const [state, words] of Object.entries(states)) {
    const page = html(
      createElement(BuySummary, {
        ...PRODUCT,
        state: state as keyof typeof states,
      })
    );
    expect(page, state).toContain(words);
    expect(page, state).not.toContain('<form');
    expect(page, state).not.toContain('<script');
    expect(page, state).toContain('Back to the page');
    expect(page.includes('Try again'), state).toBe(state === 'busy');
  }
});

test('the order page shows the download once paid, with no script', () => {
  const props = {
    title: 'Weeknight dinners',
    seller: 'Desi Origins',
    downloads: [
      { name: 'dinners.pdf', href: '/files/d1' },
      { name: 'unsafe.pdf', href: 'javascript:alert(1)' },
    ],
    consentLine: 'You asked for the download to start now.',
  };
  const paid = html(createElement(OrderSummary, props));
  expect(paid).not.toContain('<script');
  expect(paid).not.toContain('data-block');
  expect(paid).toContain('Sold by Desi Origins');
  expect(paid).toContain('href="/files/d1"');
  expect(paid).toContain('Download dinners.pdf');
  expect(paid).not.toContain('unsafe.pdf');
  expect(paid).toContain('You asked for the download to start now.');
  const confirming = html(
    createElement(OrderSummary, { ...props, state: 'confirming' })
  );
  expect(confirming).toContain('Confirming your payment');
  expect(confirming).not.toContain('/files/d1');
});

test('a sale’s split shows the numbers it is given', () => {
  // Example numbers only: the app passes kit's feeSplit output.
  const split = {
    currency: 'usd',
    free: false,
    buyerPays: 900,
    fee: 45,
    stripeFee: 56,
    creatorGets: 799,
  };
  const page = html(createElement(SaleSplit, { split, locale: 'en-US' }));
  for (const words of [
    'Buyer pays',
    '$9.00',
    'Levuche fee',
    '−$0.45',
    '−$0.56',
    'You get about',
    '$7.99',
  ]) {
    expect(page).toContain(words);
  }
  // Its own words, and a currency with no cents.
  const yen = html(
    createElement(SaleSplit, {
      split: { ...split, currency: 'jpy', buyerPays: 500 },
      locale: 'en-US',
      labels: { buyerPays: 'They pay' },
    })
  );
  expect(yen).toContain('They pay');
  expect(yen).toContain('¥500');
  const free = html(
    createElement(SaleSplit, { split: { ...split, free: true } })
  );
  expect(free).toContain('Free. No fee.');
  expect(free).not.toContain('$');
});
