import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { createElement, type ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import {
  buyPath,
  BuyLink,
  BuySummary,
  FeaturedPack,
  PackGrid,
  PackRow,
  payWhatYouWantPrice,
  CREATOR_SELLS,
  OrderSummary,
  ORDER_SUMMARY_STATES,
  cleanDeliveries,
  downloadsLeftCount,
  orderFileGroups,
  type OrderDelivery,
  SaleSplit,
  amountStep,
  cleanItemSell,
  cleanSellRef,
  readSell,
  REFERRAL_CODE,
  refundWindow,
  shortRefund,
  referralHref,
  sameSitePath,
  sellJson,
  sellKind,
  type SellState,
} from '../src';
import { BLOCKS, type BlockInfo } from '../src/system/registry';

const ALL: readonly BlockInfo[] = BLOCKS;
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
      const from =
        'fromProduct' in field
          ? (field as { fromProduct?: string }).fromProduct
          : undefined;
      // A fact a product sets names the product field beside it.
      if (from) {
        expect(names.has(from), `${where}.${field.name}`).toBe(true);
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

test('a buy page is one per section, or one per product in a grid', () => {
  expect(buyPath('b1')).toBe('/buy/b1');
  expect(buyPath('b1', 'kit_2')).toBe('/buy/b1/kit_2');
  for (const [section, product] of [
    ['', undefined],
    ['b 1', undefined],
    ['b1', ''],
    ['b1', '../order'],
    ['b1', 'a/b'],
    ['b1', 'x'.repeat(65)],
  ] as const) {
    expect(buyPath(section, product), `${section} ${product}`).toBeUndefined();
  }
  const grid = ALL.find((block) => block.id === 'pack-grid');
  expect(grid?.buyPages).toBe('each');
  // Every section that sells from a list says so, so the app gives each
  // product its own buy page; every other one has a single page.
  for (const block of ALL) {
    const listSells = block.settings.some(
      (field) =>
        field.type === 'list' &&
        'fields' in field &&
        (field.fields ?? []).some(
          (inner: SettingField) => inner.type === 'product'
        )
    );
    expect(Boolean(block.buyPages), block.id).toBe(listSells);
  }
});

test('the checkout form is for the app’s own pages, never a creator’s', () => {
  const checkout = ALL.find((block) => block.id === 'pack-checkout');
  expect(checkout?.appPagesOnly).toMatch(/buy page/);
  for (const block of ALL.filter((b) => b.appPagesOnly)) {
    expect(block.id).toBe('pack-checkout');
  }
});

test('the product sections’ words never name the selling service', () => {
  for (const id of ['featured-pack', 'pack-row', 'pack-grid']) {
    const block = ALL.find((b) => b.id === id);
    expect(block, id).toBeTruthy();
    expect(JSON.stringify(block?.settings), id).not.toMatch(/buildbase/i);
  }
});

test('a pay what you want price reads "or more" or "From"', () => {
  expect(payWhatYouWantPrice({ suggested: '$12', minimum: '$5' })).toBe(
    '$12 or more'
  );
  expect(payWhatYouWantPrice({ minimum: '₹499' })).toBe('From ₹499');
  expect(payWhatYouWantPrice({ minimum: ' ', suggested: '' })).toBeUndefined();
  expect(payWhatYouWantPrice({})).toBeUndefined();
  // The page's own words, in its language.
  expect(
    payWhatYouWantPrice(
      { minimum: '5 €' },
      { fromMinimum: 'Ab {minimum}', orMore: '{suggested} oder mehr' }
    )
  ).toBe('Ab 5 €');
});

test('product sections sell with links: no form, no submit, no sell data', () => {
  const states: SellState[] = [
    'idle',
    'sold_out',
    'unavailable',
    'not_taking_orders',
  ];
  for (const state of states) {
    const pages = [
      html(
        createElement(FeaturedPack, {
          title: 'Reel pack',
          price: '$12',
          sell: ITEM,
          sellState: state,
          buyHref: '/buy/b1',
        })
      ),
      html(
        createElement(PackRow, {
          title: 'Starter kit',
          price: '$7',
          sell: ITEM,
          sellState: state,
          buyHref: '/buy/b2',
        })
      ),
      html(
        createElement(PackGrid, {
          packs: [
            {
              title: 'Starter kit',
              price: '$7',
              sell: ITEM,
              sellState: state,
              buyHref: '/buy/b3/kit',
            },
          ],
        })
      ),
    ];
    for (const page of pages) {
      expect(page, state).not.toContain('<form');
      expect(page, state).not.toContain('type="submit"');
      expect(page, state).not.toContain('data-sell=');
      expect(page, state).not.toContain('<button');
    }
  }
});

test('each product in a grid links to its own buy page, or says why not', () => {
  const page = html(
    createElement(PackGrid, {
      buttonLabel: 'Buy',
      packs: [
        { title: 'Kit', price: '$7', sell: ITEM, buyHref: '/buy/b3/kit' },
        {
          title: 'Playbook',
          price: '$5',
          sell: { ...ITEM, itemId: 'play' },
          buyHref: '/buy/b3/play',
        },
        {
          title: 'Presets',
          price: '$9',
          sell: { ...ITEM, itemId: 'pre' },
          sellState: 'sold_out',
          buyHref: '/buy/b3/pre',
        },
        {
          title: 'Guide',
          price: '$3',
          sell: { ...ITEM, itemId: 'gui' },
          sellState: 'unavailable',
          buyHref: '/buy/b3/gui',
        },
      ],
    })
  );
  const hrefs = [...page.matchAll(/<a [^>]*href="([^"]+)"/g)].map((m) => m[1]);
  expect(hrefs).toEqual(['/buy/b3/kit', '/buy/b3/play']);
  expect(page).toContain('Sold out');
  expect(page).toContain('Not on sale right now');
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
    'not-sold-here': 'Not sold where you are.',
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

/** Every inline handler a server render could write: onclick=, onsubmit=… */
const INLINE_HANDLER = /\son[a-z]+=/i;

test('no state of the buy page writes a script or an inline handler', () => {
  for (const state of [
    'open',
    'sold-out',
    'not-on-sale',
    'not-taking-orders',
    'busy',
    'not-sold-here',
  ] as const) {
    const page = html(
      createElement(BuySummary, {
        ...PRODUCT,
        state,
        tax: 'added',
        refundWindowDays: 14,
        policies: [{ label: 'Levuche Privacy notice', href: '/legal/privacy' }],
        euConsent: 'Start it now.',
        invalid: { name: true, email: true, euConsent: true },
      })
    );
    expect(page, state).not.toContain('<script');
    expect(page, state).not.toMatch(INLINE_HANDLER);
    expect(page, state).not.toContain('javascript:');
  }
});

test('the buy page says whether tax is in the price', () => {
  const included = html(
    createElement(BuySummary, { ...PRODUCT, tax: 'included' })
  );
  expect(included).toMatch(/data-tax-note=""[^>]*>Tax included\./);
  expect(
    html(createElement(BuySummary, { ...PRODUCT, tax: 'added' }))
  ).toContain('Any tax is added before you pay.');
  // The app's own line wins over the page's words.
  const own = html(
    createElement(BuySummary, {
      ...PRODUCT,
      tax: 'included',
      taxNote: 'Includes $1.20 GST',
    })
  );
  expect(own).toContain('Includes $1.20 GST');
  expect(own).not.toContain('Tax included.');
  // No line without a word from the app, or with no price to go with it.
  expect(html(createElement(BuySummary, PRODUCT))).not.toContain(
    'data-tax-note'
  );
  expect(
    html(
      createElement(BuySummary, { ...PRODUCT, price: undefined, tax: 'added' })
    )
  ).not.toContain('data-tax-note');
  // Beside the buyer's own amount too.
  expect(
    html(
      createElement(BuySummary, {
        ...PRODUCT,
        price: undefined,
        amount: {
          currencyLabel: 'USD',
          decimals: 2,
          minimumText: '$5.00',
        },
        tax: 'added',
      })
    )
  ).toContain('data-tax-note');
  // A closed buy page has no price, so no tax line.
  expect(
    html(
      createElement(BuySummary, { ...PRODUCT, state: 'sold-out', tax: 'added' })
    )
  ).not.toContain('data-tax-note');
});

test('the refund window is a whole number of days, 1 to 3650', () => {
  expect(refundWindow(14)).toBe(14);
  expect(refundWindow(1)).toBe(1);
  expect(refundWindow(3650)).toBe(3650);
  for (const odd of [0, -3, 2.5, 3651, Number.NaN, '14', null, undefined]) {
    expect(refundWindow(odd), String(odd)).toBeUndefined();
  }
  const page = (days: number) =>
    html(createElement(BuySummary, { ...PRODUCT, refundWindowDays: days }));
  expect(page(14)).toContain(
    'You can ask for a refund up to 14 days after buying.'
  );
  expect(page(1)).toContain(
    'You can ask for a refund up to 1 day after buying.'
  );
  expect(page(0)).not.toContain('data-refund-window');
  // A window with no refund text still has its heading.
  const alone = html(
    createElement(BuySummary, {
      ...PRODUCT,
      refundText: undefined,
      refundWindowDays: 30,
    })
  );
  expect(alone).toMatch(/<h2[^>]*>Refunds<\/h2>/);
  expect(alone).toContain('up to 30 days');
  // Neither: no refund part at all.
  expect(
    html(createElement(BuySummary, { ...PRODUCT, refundText: undefined }))
  ).not.toContain('data-refund=');
});

test('long refund text shows its first paragraph and links to the whole policy', () => {
  expect(shortRefund('One.\n\nTwo.\n  \nThree.')).toEqual({
    short: 'One.',
    cut: true,
  });
  expect(shortRefund('  Only one line.\nStill the same paragraph.  ')).toEqual({
    short: 'Only one line.\nStill the same paragraph.',
    cut: false,
  });
  expect(shortRefund('\n\n')).toEqual({ short: '', cut: false });
  const text =
    'Ask within **14 days** if a file doesn’t open.\n\nRefunds go back to the card you paid with. Allow up to 10 days.';
  const cut = html(createElement(BuySummary, { ...PRODUCT, refundText: text }));
  expect(cut).toContain('<strong>14 days</strong>');
  expect(cut).not.toContain('Allow up to 10 days');
  expect(cut).toMatch(
    /data-refund-more="">Read the whole <a[^>]*href="\/refunds"[^>]*>Refund policy<\/a>\./
  );
  // With no page to read the rest on, nothing is cut.
  const whole = html(
    createElement(BuySummary, {
      ...PRODUCT,
      refundHref: undefined,
      refundText: text,
    })
  );
  expect(whole).toContain('Allow up to 10 days');
  expect(whole).not.toContain('data-refund-more');
  // One paragraph: no link to read more.
  expect(html(createElement(BuySummary, PRODUCT))).not.toContain(
    'data-refund-more'
  );
});

test('more policies are links in one named list, unsafe ones left out', () => {
  const page = html(
    createElement(BuySummary, {
      ...PRODUCT,
      policies: [
        {
          label: 'Levuche Privacy notice',
          href: 'https://levuche.com/privacy',
        },
        { label: 'Shipping', href: '/shipping' },
        { label: 'Bad', href: 'javascript:alert(1)' },
        { label: ' ', href: '/blank' },
      ],
    })
  );
  expect(page).toMatch(/<nav aria-label="Policies" data-policies="">/);
  expect(page).toContain('href="https://levuche.com/privacy"');
  expect(page).toContain('>Shipping</a>');
  expect(page).not.toContain('Bad');
  expect(page).not.toContain('/blank');
  // None worth showing: no list.
  for (const policies of [[], [{ label: 'Bad', href: 'javascript:x' }]]) {
    expect(
      html(createElement(BuySummary, { ...PRODUCT, policies }))
    ).not.toContain('<nav');
  }
  // Not an array (a bad save): no list, no crash.
  expect(
    html(
      createElement(BuySummary, {
        ...PRODUCT,
        policies: 'x' as unknown as [],
      })
    )
  ).not.toContain('<nav');
});

test('a closed buy page says it without the terms, refund or form', () => {
  const page = html(
    createElement(BuySummary, {
      ...PRODUCT,
      state: 'not-sold-here',
      refundWindowDays: 14,
      policies: [{ label: 'Shipping', href: '/shipping' }],
    })
  );
  expect(page).toContain('data-buy-state="not-sold-here"');
  expect(page).toContain('Not sold where you are.');
  for (const gone of ['<form', 'data-refund', '<nav', 'By buying']) {
    expect(page).not.toContain(gone);
  }
  // A state the page doesn't know never reads as open.
  const unknown = html(
    createElement(BuySummary, {
      ...PRODUCT,
      state: 'paused' as 'open',
    })
  );
  expect(unknown).toContain('Not on sale right now.');
  expect(unknown).not.toContain('<form');
});

// Example amounts only: the app writes them from the price it confirmed.
const AMOUNT = {
  currencyLabel: 'USD',
  decimals: 2,
  minimumText: '$5.00',
  maximumText: '$50.00',
  suggested: '10.00',
};

test('a pay what you want buy page takes the buyer’s amount, with no script', () => {
  const page = html(createElement(BuySummary, { ...PRODUCT, amount: AMOUNT }));
  expect(page).not.toContain('<script');
  // The box takes the price line's place, and posts with the form.
  expect(page).not.toContain('data-price');
  expect(page).toContain('data-buy-amount');
  const box = /<input[^>]*name="amount"[^>]*>/.exec(page)?.[0] ?? '';
  expect(box).toContain('type="number"');
  expect(box).toContain('inputMode="decimal"');
  expect(box).toContain('step="0.01"');
  expect(box).toContain('value="10.00"');
  expect(box).toContain('required');
  const form = /<form[^>]*id="([^"]+)"/.exec(page)?.[1];
  expect(form).toBeTruthy();
  expect(box).toContain(`form="${form}"`);
  expect(page).toContain('Your price (USD)');
  expect(page).toContain('At least $5.00');
  expect(page).toContain('Up to $50.00');
  expect(page).toContain('Continue to payment');
  // No most: no "Up to".
  expect(
    html(
      createElement(BuySummary, {
        ...PRODUCT,
        amount: { ...AMOUNT, maximumText: undefined },
      })
    )
  ).not.toContain('Up to');
  // What the buyer typed comes back over the suggested amount.
  expect(
    html(
      createElement(BuySummary, {
        ...PRODUCT,
        amount: { ...AMOUNT, value: '3' },
      })
    )
  ).toContain('value="3"');
});

test('a refused amount says what to pay', () => {
  const refused = {
    'too-low': 'Pay at least $5.00.',
    'too-high': 'Pay at most $50.00.',
    'not-an-amount': 'Enter an amount in numbers.',
  } as const;
  for (const [problem, words] of Object.entries(refused)) {
    const page = html(
      createElement(BuySummary, {
        ...PRODUCT,
        amount: AMOUNT,
        invalid: { amount: problem as keyof typeof refused },
      })
    );
    expect(page, problem).toContain(words);
    expect(page, problem).toMatch(
      /name="amount"[^>]*aria-invalid="true"|aria-invalid="true"[^>]*name="amount"/
    );
  }
  // Too high with no most can't say a most.
  expect(
    html(
      createElement(BuySummary, {
        ...PRODUCT,
        amount: { ...AMOUNT, maximumText: undefined },
        invalid: { amount: 'too-high' },
      })
    )
  ).toContain('Enter an amount in numbers.');
});

test('the amount box steps by the currency’s smallest unit', () => {
  expect(amountStep(2)).toBe('0.01');
  expect(amountStep(3)).toBe('0.001');
  expect(amountStep(0)).toBe('1');
  // Anything odd reads as two decimals, or stays in range.
  expect(amountStep(Number.NaN)).toBe('0.01');
  expect(amountStep(-1)).toBe('1');
  expect(amountStep(9)).toBe('0.0001');
  const yen = html(
    createElement(BuySummary, {
      ...PRODUCT,
      amount: {
        ...AMOUNT,
        currencyLabel: 'JPY',
        decimals: 0,
        minimumText: '¥500',
        maximumText: undefined,
        suggested: '1000',
      },
    })
  );
  const box = /<input[^>]*name="amount"[^>]*>/.exec(yen)?.[0] ?? '';
  expect(box).toContain('step="1"');
  expect(box).toContain('inputMode="numeric"');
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

test('the buy and order pages wrap a word with no place to break', () => {
  // They aren't blocks, so tokens.css gives them a rule of their own; a
  // title or a policy that's one long word stays inside a 320px phone.
  // Blocks keep words whole instead (break-word, #1180).
  const css = readFileSync(
    new URL('../src/tokens.css', import.meta.url),
    'utf8'
  );
  expect(css).toMatch(/\[data-checkout\]\s*\{\s*overflow-wrap: anywhere;/);
});

/** What an order gives, in each kind: two versions of a file, a link, a key and a message. */
const DELIVERIES: OrderDelivery[] = [
  {
    kind: 'file',
    name: 'Dinners v1.pdf',
    size: '10 MB',
    version: '1.0',
    versionDate: '2026-03-01',
    action: '/order',
    fields: { file: 'f1', 'bad name': 'x', token: 't1' },
  },
  {
    kind: 'file',
    name: 'Dinners v2.pdf',
    size: '12 MB',
    version: '2.0',
    versionDate: '2026-11-20',
    notes: 'Twenty new recipes and **a planner**.',
    action: '/order',
    fields: { file: 'f2' },
  },
  {
    kind: 'file',
    name: 'Elsewhere.pdf',
    action: 'https://example.com/steal',
  },
  {
    kind: 'link',
    title: 'Members’ kitchen',
    href: 'https://club.example/join',
  },
  { kind: 'link', title: 'Bad', href: 'javascript:alert(1)' },
  {
    kind: 'key',
    title: 'Planner app',
    key: 'ABCD-1234-EFGH',
    activations: 'Works on 3 devices',
  },
  { kind: 'key', key: 'ZZZZ-9999' },
  {
    kind: 'message',
    title: 'From the seller',
    text: 'Start with the *soups*.',
  },
  { kind: 'message', text: '  ' },
];

const ORDER = {
  title: 'Weeknight dinners',
  seller: 'Desi Origins',
  price: '$9',
  deliveries: DELIVERIES,
  invoiceHref: '/order/invoice',
  consentLine: 'You asked for the download to start now.',
  backHref: '/',
};

test('an order keeps only the deliveries a buyer can use', () => {
  const kept = cleanDeliveries(DELIVERIES);
  expect(kept.map((d) => d.kind)).toEqual([
    'file',
    'file',
    'link',
    'key',
    'key',
    'message',
  ]);
  expect(cleanDeliveries('nope')).toEqual([]);
  expect(cleanDeliveries([null, 3, { kind: 'zip' }, { kind: 'file' }])).toEqual(
    []
  );
});

test('files group by version, the newest first', () => {
  const file = (version: string | undefined, versionDate?: string) => ({
    kind: 'file' as const,
    name: `${version ?? 'none'}.zip`,
    action: '/order',
    version,
    versionDate,
  });
  const groups = orderFileGroups([
    file('1.0', '2026-01-01'),
    file(undefined),
    file('2.0', '2026-06-01'),
    file('1.0', '2026-02-01'),
    file('beta'),
    file('1.5', 'not a date'),
  ]);
  expect(groups.map((g) => g.version)).toEqual([
    '2.0',
    '1.0',
    undefined,
    'beta',
    '1.5',
  ]);
  // A version's date is its newest file's.
  expect(groups[1]!.versionDate).toBe('2026-02-01');
  expect(groups[1]!.files).toHaveLength(2);
  expect(downloadsLeftCount(3)).toBe(3);
  expect(downloadsLeftCount(0)).toBe(0);
  for (const bad of [-1, 1.5, '3', NaN, null, undefined])
    expect(downloadsLeftCount(bad)).toBeUndefined();
  expect(ORDER_SUMMARY_STATES).toEqual([
    'confirming',
    'paid',
    'requested',
    'in-progress',
    'late',
    'delivered',
    'refunded',
    'check-email',
    'cancelled',
  ]);
});

test('the order page gives each file as a form, and every link, key and message, with no script', () => {
  const page = html(createElement(OrderSummary, ORDER));
  expect(page).not.toContain('<script');
  expect(page).not.toMatch(/\son[a-z]+=/i);
  expect(page).not.toContain('javascript:');
  expect(page).toContain('<h2');
  expect(page).toContain('What you bought');
  // Each file is a form that posts to the page, with its hidden fields.
  const forms = page.match(/<form[^>]*>/g) ?? [];
  expect(forms).toHaveLength(2);
  for (const form of forms) {
    expect(form).toContain('method="post"');
    expect(form).toContain('action="/order"');
  }
  expect(page).toContain('<input type="hidden" name="file" value="f2"/>');
  expect(page).toContain('<input type="hidden" name="token" value="t1"/>');
  expect(page).not.toContain('bad name');
  expect(page).toMatch(/<button type="submit"[^>]*>Download Dinners v2.pdf/);
  expect(page).not.toContain('Elsewhere.pdf');
  expect(page).not.toContain('example.com/steal');
  // The newest version first, marked Latest, with its date and notes.
  expect(page.indexOf('Version 2.0')).toBeLessThan(page.indexOf('Version 1.0'));
  expect(page).toMatch(/Version 2.0.*data-order-latest=""[^>]*>Latest/);
  expect(page.match(/data-order-latest/g)).toHaveLength(1);
  expect(page).toContain(
    'Released <time dateTime="2026-11-20">November 20, 2026</time>'
  );
  expect(page).toContain('12 MB');
  expect(page).toContain('<strong>a planner</strong>');
  // A link, keys and a message.
  expect(page).toContain('href="https://club.example/join"');
  expect(page).toContain('Open Members’ kitchen');
  expect(page).not.toContain('>Bad<');
  expect(page).toMatch(/<code[^>]*select-all[^>]*>ABCD-1234-EFGH<\/code>/);
  expect(page).toContain('Works on 3 devices');
  expect(page).toContain('Your key');
  expect(page).toContain('<em>soups</em>');
  // The receipt, the invoice and the consent line.
  expect(page).toContain('Your receipt is on its way to your email.');
  expect(page).toMatch(/href="\/order\/invoice"[^>]*>Download the invoice/);
  expect(page).toContain('You asked for the download to start now.');
});

test('a file can be served by link with get, and a single version has no Latest', () => {
  const page = html(
    createElement(OrderSummary, {
      ...ORDER,
      deliveries: [
        {
          kind: 'file',
          name: 'Guide.pdf',
          version: '1.0',
          action: '/order/file',
          method: 'get',
        },
      ],
    })
  );
  expect(page).toContain('method="get"');
  expect(page).toContain('action="/order/file"');
  expect(page).toContain('Version 1.0');
  expect(page).not.toContain('data-order-latest');
  expect(page).not.toContain('Released');
});

test('downloads left are counted, and at none the files are hidden', () => {
  const three = html(
    createElement(OrderSummary, { ...ORDER, downloadsLeft: 3 })
  );
  expect(three).toContain('Downloads left: 3');
  expect(three).toContain('data-downloads-left="3"');
  const none = html(
    createElement(OrderSummary, { ...ORDER, downloadsLeft: 0 })
  );
  expect(none).toContain(
    'You’ve used every download. Ask the seller if you need it again.'
  );
  expect(none).not.toContain('<form');
  expect(none).not.toContain('Version 2.0');
  // What isn't a download stays.
  expect(none).toContain('ABCD-1234-EFGH');
  expect(none).toContain('Open Members’ kitchen');
  // The old download links count too.
  const links = html(
    createElement(OrderSummary, {
      ...ORDER,
      deliveries: [],
      downloads: [{ name: 'dinners.pdf', href: '/files/d1' }],
      downloadsLeft: 0,
    })
  );
  expect(links).not.toContain('/files/d1');
  expect(links).toContain('You’ve used every download.');
  // No line with nothing to download.
  const keyOnly = html(
    createElement(OrderSummary, {
      ...ORDER,
      deliveries: [{ kind: 'key', key: 'K-1' }],
      downloadsLeft: 2,
    })
  );
  expect(keyOnly).not.toContain('Downloads left');
  // A bad count draws nothing.
  expect(
    html(createElement(OrderSummary, { ...ORDER, downloadsLeft: -2 }))
  ).not.toContain('data-downloads-left');
});

test('a refunded order says so and gives nothing, but keeps the invoice', () => {
  const page = html(
    createElement(OrderSummary, {
      ...ORDER,
      state: 'refunded',
      downloads: [{ name: 'dinners.pdf', href: '/files/d1' }],
    })
  );
  expect(page).toContain('data-order-state="refunded"');
  expect(page).toContain('This order was refunded');
  expect(page).toContain('The money went back to how you paid.');
  expect(page).not.toContain('What you bought');
  expect(page).not.toContain('<form');
  expect(page).not.toContain('/files/d1');
  expect(page).not.toContain('ABCD-1234-EFGH');
  expect(page).not.toContain('Your receipt');
  expect(page).not.toContain('You asked for the download');
  expect(page).toContain('href="/order/invoice"');
  // While confirming, nothing to download and no invoice yet.
  const confirming = html(
    createElement(OrderSummary, { ...ORDER, state: 'confirming' })
  );
  expect(confirming).not.toContain('<form');
  expect(confirming).not.toContain('/order/invoice');
  expect(confirming).not.toContain('ABCD-1234-EFGH');
  // A state it doesn't know reads as paid.
  const unknown = html(
    createElement(OrderSummary, {
      ...ORDER,
      state: 'shipped' as unknown as 'paid',
    })
  );
  expect(unknown).toContain('data-order-state="paid"');
  expect(unknown).toContain('Thanks for your order');
});

test('the order page dates a version in the page’s language', () => {
  const page = html(
    createElement(OrderSummary, { ...ORDER, locale: 'de', headingAs: 'h2' })
  );
  expect(page).toContain('20. November 2026');
  expect(page).toContain('<h3');
});
