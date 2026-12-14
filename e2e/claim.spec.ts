import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from '@playwright/test';
import { BuySummary, LeadMagnet, OrderSummary } from '../src';
import { blockInfo } from '../src/system/registry';
import { noScriptProblems } from '../src/system/no-script';

/*
 * Free products (ui#192): the lead magnet is a plain link on a creator's
 * page, the product's page takes the email in claim mode, and the fan is
 * told to check their email.
 */

const GUIDE = { itemId: 'guide', variantId: 'v1', priceId: 'p1' };

const magnet = (props: Partial<Parameters<typeof LeadMagnet>[0]>) =>
  renderToStaticMarkup(
    createElement(LeadMagnet, {
      title: 'The origin story checklist',
      ...props,
    })
  );

const claim = (props: Partial<Parameters<typeof BuySummary>[0]> = {}) =>
  renderToStaticMarkup(
    createElement(BuySummary, {
      title: 'The origin story checklist',
      seller: 'Desi Origins',
      termsHref: '/terms',
      mode: 'claim',
      action: '/claim',
      ...props,
    })
  );

test('a lead magnet with a free product is one link, with no form', () => {
  const html = magnet({ sell: GUIDE, buyHref: '/buy/guide' });
  expect(html).not.toMatch(/<form|<input|<button/);
  expect(html.match(/<a /g)).toHaveLength(1);
  expect(html).toContain('href="/buy/guide"');
  expect(html).toContain('Get it free');
  expect(noScriptProblems(html)).toEqual([]);
  // The creator's own words win.
  expect(
    magnet({ sell: GUIDE, buyHref: '/buy/guide', buttonLabel: 'Grab it' })
  ).toContain('Grab it');
});

test('a closed free product says so, with no link', () => {
  for (const sellState of ['sold_out', 'unavailable', 'not_taking_orders']) {
    const html = magnet({
      sell: GUIDE,
      buyHref: '/buy/guide',
      sellState: sellState as never,
    });
    expect(html, sellState).not.toMatch(/<a |<form/);
  }
});

test('a lead magnet without a product is still the email form', () => {
  const html = magnet({});
  expect(html).toContain('<form');
  expect(html).toContain('type="email"');
  // A plan or anything unusable is not a free product.
  expect(magnet({ sell: { planId: 'pro' } as never })).toContain('<form');
});

test('the claim page says free, with no price, tax or refunds', () => {
  const html = claim({ refundText: 'Refunds within 14 days.' });
  expect(html).toContain('data-buy-mode="claim"');
  expect(html).toMatch(/data-price[^>]*>Free</);
  expect(html).toContain('By getting it, you agree to');
  expect(html).toContain('We’ll send it here.');
  expect(html).toContain('Get it free');
  // Nothing about paying: no amount, tax or refunds.
  expect(html).not.toContain('name="amount"');
  expect(html).not.toContain('Refunds within 14 days.');
  expect(html).not.toMatch(/refund/i);
  // The pay page is unchanged.
  expect(claim({ mode: 'pay', price: '$9' })).not.toContain(
    'data-buy-mode="claim"'
  );
});

test('the honeypot is hidden from people and skipped by the keyboard', () => {
  const html = claim({ honeypot: 'website' });
  const trap = html.match(/<div[^>]*data-honeypot[^>]*>.*?<\/div>/)?.[0] ?? '';
  expect(trap).toContain('aria-hidden="true"');
  expect(trap).toContain('name="website"');
  expect(trap).toContain('tabindex="-1"');
  expect(trap.toLowerCase()).toContain('autocomplete="off"');
  // A name the form uses, or a bad one, draws no trap.
  for (const name of [
    'email',
    'name',
    'amount',
    'euConsent',
    'newsConsent',
    'a b',
  ])
    expect(claim({ honeypot: name }), name).not.toContain('data-honeypot');
});

test('news from the creator is a box left unticked and not required', () => {
  const html = claim({ newsConsent: true });
  const box = html.match(/<input[^>]*name="newsConsent"[^>]*>/)?.[0] ?? '';
  expect(box).toContain('type="checkbox"');
  expect(box).not.toContain('checked');
  expect(box).not.toContain('required');
  expect(html).toContain('Send me news from Desi Origins.');
  expect(claim()).not.toContain('newsConsent');
});

test('check your email shows no files and no invoice', () => {
  const html = renderToStaticMarkup(
    createElement(OrderSummary, {
      title: 'The origin story checklist',
      seller: 'Desi Origins',
      state: 'check-email',
      downloads: [{ name: 'checklist.pdf', href: '/d/1' }],
      invoiceHref: '/invoice/1',
    })
  );
  expect(html).toContain('Check your email');
  expect(html).toContain('We sent you a link to The origin story checklist.');
  expect(html).not.toContain('checklist.pdf');
  expect(html).not.toContain('/invoice/1');
});

test('the registry lists the lead magnet as needing no script', () => {
  const block = blockInfo('lead-magnet')!;
  expect(block.needsScript).toBeFalsy();
  expect(block.settings.map((s) => s.name)).toContain('sellLabels');
});
