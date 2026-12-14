import { expect, test } from '@playwright/test';
import { createElement, type ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import {
  CreatorTheme,
  MOST_ORDER_ANSWERS,
  MOST_ORDER_ITEMS,
  MOST_SHIPMENTS,
  ORDER_SUMMARY_STATES,
  OrderShipping,
  OrderSummary,
  SHIPMENT_STATUSES,
  cleanOrderAnswers,
  cleanOrderItems,
  cleanShipments,
  type OrderShipment,
} from '../src';
import { noScriptProblems } from '../src/system/no-script';
import { WORDS_DE } from '../src/system/words/de';

/*
 * The order page for a service (ui#204) and a shipped order (ui#206):
 * each state, the buyer's answers, the seller's note, the rest to pay,
 * the items with their options, where it ships and each parcel. All of
 * it as plain markup with no script.
 */

const html = (element: ReactElement) =>
  renderToString(element).replace(/<!-- -->/g, '');

const SERVICE = {
  title: 'Logo review',
  seller: 'Desi Origins',
  price: '$[PRICE]',
  answers: [
    { label: 'Your brand name', value: 'Northwind\nCoffee' },
    { label: 'A link to your logo', value: 'https://example.com/logo.png' },
    { label: '', value: 'no question' },
    { label: 'Empty answer', value: '  ' },
  ],
  note: 'Thanks! I start on Monday.',
  backHref: '/',
};

const GOODS = {
  title: 'Linen tote',
  seller: 'Desi Origins',
  price: '$[PRICE]',
  items: [
    {
      name: 'Linen tote',
      options: ['Size: M', 'Navy'],
      quantity: 2,
      price: '$[PRICE]',
    },
    { name: 'Gift card', quantity: 1.5 },
    { name: '' },
  ],
  shippingMethod: 'Standard',
  shipsTo: { city: 'Lisbon', country: 'Portugal' },
  backHref: '/',
};

const parcel = (status: OrderShipment['status']): OrderShipment => ({
  status,
  carrier: 'Post',
  trackingHref: 'https://tracking.example/abc',
});

test('the order page knows every state, in the order a buyer meets them', () => {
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
  expect(SHIPMENT_STATUSES).toEqual([
    'preparing',
    'shipped',
    'delivered',
    'refunded',
  ]);
});

test('a service says where it stands, with the seller named and no script', () => {
  const said = {
    requested: [
      'Request sent',
      'Desi Origins has your request. You’ll get an email when they start.',
    ],
    'in-progress': [
      'Desi Origins is working on it',
      'You’ll get an email when it’s ready.',
    ],
    late: [
      'This is taking longer than planned',
      'Desi Origins knows. You’ll get an email when it’s ready.',
    ],
    delivered: ['It’s ready', 'Desi Origins delivered your order.'],
  } as const;
  for (const [state, [heading, hint]] of Object.entries(said)) {
    const page = html(
      createElement(OrderSummary, {
        ...SERVICE,
        state: state as keyof typeof said,
      })
    );
    expect(page).toMatch(new RegExp(`<h1[^>]*>${heading}</h1>`));
    expect(page).toContain(hint);
    expect(page).toContain('data-order-hint');
    expect(noScriptProblems(page)).toEqual([]);
    expect(page).not.toMatch(/\son[a-z]+=/i);
    // No payment company and no reason is named.
    expect(page).not.toMatch(/stripe|review pending|because/i);
  }
});

test('the buyer’s answers show as plain text, and only the real ones', () => {
  expect(cleanOrderAnswers(SERVICE.answers)).toHaveLength(2);
  expect(cleanOrderAnswers('nope')).toEqual([]);
  const many = Array.from({ length: 9 }, (_, i) => ({
    label: `Q${i}`,
    value: 'A',
  }));
  expect(cleanOrderAnswers(many)).toHaveLength(5);
  const page = html(
    createElement(OrderSummary, { ...SERVICE, state: 'requested' })
  );
  expect(page).toContain('data-order-answers="2"');
  expect(page).toMatch(/<h2[^>]*>Your answers<\/h2>/);
  expect(page).toContain('<dt class="text-site-text-2">Your brand name</dt>');
  // A new line stays a new line; a link stays plain text.
  expect(page).toContain('Northwind\nCoffee');
  expect(page).toContain('whitespace-pre-line');
  expect(page).not.toContain('href="https://example.com/logo.png"');
  expect(page).not.toContain('no question');
  expect(page).not.toContain('Empty answer');
  // Answers and the note stay off a page still confirming or refunded.
  for (const state of ['confirming', 'refunded'] as const) {
    const other = html(createElement(OrderSummary, { ...SERVICE, state }));
    expect(other).not.toContain('data-order-answers');
    expect(other).not.toContain('data-order-note');
  }
});

test('the seller’s note shows under their name, as plain text', () => {
  const page = html(
    createElement(OrderSummary, {
      ...SERVICE,
      note: '<b>Hi</b>\nSee you soon',
      state: 'in-progress',
    })
  );
  expect(page).toContain('data-order-note');
  expect(page).toMatch(/<h2[^>]*>Note from Desi Origins<\/h2>/);
  expect(page).toContain('&lt;b&gt;Hi&lt;/b&gt;\nSee you soon');
  expect(page).not.toContain('<b>Hi</b>');
});

test('the rest of a deposit is a plain form that posts to this site', () => {
  const page = html(
    createElement(OrderSummary, {
      ...SERVICE,
      state: 'delivered',
      balance: {
        amount: '$[REST]',
        action: '/order/pay-rest',
        fields: { order: 'o_1', 'bad name': 'x', token: 't1' },
      },
    })
  );
  expect(page).toContain('$[REST] left to pay');
  const form = page.match(/<form[^>]*data-order-balance[^>]*>/)?.[0] ?? '';
  expect(form).toContain('method="post"');
  expect(form).toContain('action="/order/pay-rest"');
  expect(page).toContain('<input type="hidden" name="order" value="o_1"/>');
  expect(page).toContain('<input type="hidden" name="token" value="t1"/>');
  expect(page).not.toContain('bad name');
  expect(page).toMatch(/<button type="submit"[^>]*>Pay the rest<\/button>/);
  expect(noScriptProblems(page)).toEqual([]);
  // Another site's address, or no amount, draws no form.
  for (const balance of [
    { amount: '$[REST]', action: 'https://elsewhere.example/pay' },
    { amount: '$[REST]', action: '//elsewhere.example/pay' },
    { amount: '', action: '/order/pay-rest' },
  ]) {
    const other = html(
      createElement(OrderSummary, { ...SERVICE, state: 'delivered', balance })
    );
    expect(other).not.toContain('data-order-balance');
    expect(other).not.toContain('Pay the rest');
  }
  // Nor once it's refunded.
  expect(
    html(
      createElement(OrderSummary, {
        ...SERVICE,
        state: 'refunded',
        balance: { amount: '$[REST]', action: '/order/pay-rest' },
      })
    )
  ).not.toContain('Pay the rest');
});

test('a delivered service gives its file as a download and its link', () => {
  const page = html(
    createElement(OrderSummary, {
      ...SERVICE,
      state: 'delivered',
      deliveries: [
        {
          kind: 'file',
          name: 'Logo notes.pdf',
          action: '/order',
          fields: { file: 'f1' },
        },
        {
          kind: 'link',
          title: 'Your Figma file',
          href: 'https://example.com/f',
        },
      ],
    })
  );
  expect(page).toMatch(/<button type="submit"[^>]*>Download Logo notes.pdf/);
  expect(page).toContain('href="https://example.com/f"');
  expect(page).toContain('Your Figma file');
  // A request not started yet has nothing to download.
  const requested = html(
    createElement(OrderSummary, {
      ...SERVICE,
      state: 'requested',
      deliveries: [
        {
          kind: 'file',
          name: 'Logo notes.pdf',
          action: '/order',
          fields: { file: 'f1' },
        },
      ],
    })
  );
  expect(requested).not.toContain('Logo notes.pdf');
});

test('a shipped order lists each line with its options and quantity', () => {
  const lines = cleanOrderItems(GOODS.items);
  expect(lines.map((l) => l.name)).toEqual(['Linen tote', 'Gift card']);
  expect(lines[1]!.quantity).toBeUndefined();
  expect(cleanOrderItems(null)).toEqual([]);
  const page = html(createElement(OrderSummary, { ...GOODS, state: 'paid' }));
  expect(page).toContain('data-order-lines');
  expect(page).toContain('Size: M · Navy · Qty 2');
  expect(page).toContain(
    '<p class="m-0" data-order-shipping-method="">Shipping: Standard</p>'
  );
  expect(page).toContain('Ships to Lisbon, Portugal');
  expect(noScriptProblems(page)).toEqual([]);
  // A country alone is enough; a city alone isn't shown.
  expect(
    html(createElement(OrderShipping, { shipsTo: { country: 'Portugal' } }))
  ).toContain('Ships to Portugal');
  expect(
    html(
      createElement(OrderShipping, {
        shipsTo: { city: 'Lisbon' } as never,
      })
    )
  ).toBe('');
});

test('each parcel says where it stands, with a safe tracking link', () => {
  const words = {
    preparing: 'Being prepared',
    shipped: 'On its way',
    delivered: 'Delivered',
    refunded: 'Refunded',
  } as const;
  for (const status of SHIPMENT_STATUSES) {
    const page = html(
      createElement(OrderSummary, {
        ...GOODS,
        state: 'paid',
        shipments: [parcel(status)],
      })
    );
    expect(page).toMatch(/<h3[^>]*>Your parcel<\/h3>/);
    expect(page).toContain(`data-shipment="${status}"`);
    expect(page).toContain(words[status]);
    if (status === 'refunded') {
      expect(page).not.toContain('Track with');
    } else {
      expect(page).toContain('href="https://tracking.example/abc"');
      expect(page).toContain('Track with Post');
      expect(page).toContain('target="_blank"');
      expect(page).toContain('rel="noopener noreferrer"');
    }
    expect(noScriptProblems(page)).toEqual([]);
  }
  // An unsafe address draws no link; no carrier says "Track the parcel".
  const kept = cleanShipments([
    { status: 'shipped', trackingHref: 'javascript:alert(1)' },
    { status: 'lost' },
    null,
    { status: 'shipped', trackingHref: 'https://tracking.example/x' },
  ]);
  expect(kept).toHaveLength(2);
  expect(kept[0]!.trackingHref).toBeUndefined();
  const page = html(createElement(OrderShipping, { shipments: kept }));
  expect(page).not.toContain('javascript:');
  expect(page).toContain('Track the parcel');
  expect(page).toMatch(/<h2[^>]*>Your parcels<\/h2>/);
  expect(page).toContain('Parcel 1');
  expect(page).toContain('Parcel 2');
  expect(
    cleanShipments(Array.from({ length: 20 }, () => parcel('shipped')))
  ).toHaveLength(10);
});

test('the app’s return form sits under the parcels', () => {
  const page = html(
    createElement(OrderSummary, {
      ...GOODS,
      state: 'delivered',
      shipments: [parcel('delivered')],
      returnForm: createElement(
        'form',
        { method: 'post', action: '/order/return' },
        createElement('button', { type: 'submit' }, 'Report a problem')
      ),
    })
  );
  expect(page).toContain('data-order-return');
  expect(page.indexOf('data-shipment')).toBeLessThan(
    page.indexOf('data-order-return')
  );
  expect(page).toContain('Report a problem');
  // Shipping stays off a page still confirming.
  const confirming = html(
    createElement(OrderSummary, {
      ...GOODS,
      state: 'confirming',
      shipments: [parcel('shipped')],
    })
  );
  expect(confirming).not.toContain('data-order-shipping');
});

test('the order page speaks German when the page does', () => {
  const page = html(
    createElement(
      CreatorTheme,
      { theme: { language: 'de' }, words: WORDS_DE } as never,
      createElement(OrderSummary, {
        ...GOODS,
        ...SERVICE,
        state: 'in-progress',
        shipments: [parcel('shipped')],
        balance: { amount: '€[REST]', action: '/order/pay-rest' },
      })
    )
  );
  expect(page).toContain(
    WORDS_DE.orderDetails.inProgress.replace('{seller}', 'Desi Origins')
  );
  expect(page).toContain(WORDS_DE.orderDetails.answers);
  expect(page).toContain(WORDS_DE.orderDetails.payRest);
  expect(page).toContain(WORDS_DE.orderDetails.shipped);
  expect(page).not.toContain('Pay the rest');
  expect(page).not.toContain('Your answers');
});

test('empty lists draw nothing, and long ones stop at the most a page shows', () => {
  // Empty: no answers, items or parcels draws none of their sections.
  const empty = html(
    createElement(OrderSummary, {
      ...GOODS,
      state: 'paid',
      answers: [],
      items: [],
      shipments: [],
    })
  );
  expect(empty).not.toContain('data-order-answers');
  expect(empty).not.toContain('data-order-lines');
  expect(empty).not.toContain('data-shipment=');
  // One of each draws one.
  const one = html(
    createElement(OrderSummary, {
      ...GOODS,
      state: 'paid',
      answers: [{ label: 'Name', value: 'Ana' }],
      items: [{ name: 'Linen tote' }],
      shipments: [parcel('shipped')],
    })
  );
  expect(one).toContain('data-order-answers="1"');
  expect(one.match(/data-shipment=/g)).toHaveLength(1);
  // Many: the clean functions keep the first ones up to each limit.
  const answers = Array.from({ length: MOST_ORDER_ANSWERS + 3 }, (_, i) => ({
    label: `Question ${i}`,
    value: `Answer ${i}`,
  }));
  const items = Array.from({ length: MOST_ORDER_ITEMS + 5 }, (_, i) => ({
    name: `Item ${i}`,
  }));
  const parcels = Array.from({ length: MOST_SHIPMENTS + 2 }, () =>
    parcel('preparing')
  );
  expect(cleanOrderAnswers(answers)).toHaveLength(MOST_ORDER_ANSWERS);
  expect(cleanOrderItems(items)).toHaveLength(MOST_ORDER_ITEMS);
  expect(cleanShipments(parcels)).toHaveLength(MOST_SHIPMENTS);
  const many = html(
    createElement(OrderSummary, {
      ...GOODS,
      state: 'paid',
      answers,
      items,
      shipments: parcels,
    })
  );
  expect(many).toContain(`data-order-answers="${MOST_ORDER_ANSWERS}"`);
  expect(many.match(/data-shipment=/g)).toHaveLength(MOST_SHIPMENTS);
  expect(many).toContain(`Item ${MOST_ORDER_ITEMS - 1}`);
  expect(many).not.toContain(`Item ${MOST_ORDER_ITEMS}<`);
  expect(noScriptProblems(many)).toEqual([]);
});

test('an order page saved before the new props draws as it did', () => {
  // No answers, note, balance, items or parcels: none of the new parts.
  for (const state of ['confirming', 'paid', 'refunded'] as const) {
    const page = html(
      createElement(OrderSummary, {
        title: 'Linen tote',
        seller: 'Desi Origins',
        price: '$[PRICE]',
        backHref: '/',
        state,
      })
    );
    for (const part of [
      'data-order-answers',
      'data-order-note',
      'data-order-balance',
      'data-order-shipping',
      'data-order-return',
    ])
      expect(page, `${state} ${part}`).not.toContain(part);
  }
});
