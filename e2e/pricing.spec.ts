import { expect, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MembershipCard, PricingTable, yearlySavingFromAmounts } from '../src';
import { blockInfo } from '../src/system/registry';

/*
 * PricingTable's monthly and yearly switch with no script, and the trial
 * and renewal lines under a tier's price (ui#199). No browser: the CSS that
 * hides the other period is checked in the stories.
 */

const plans = [
  {
    name: 'Fan',
    price: '$[PRICE]',
    yearlyPrice: '$[YEAR PRICE]',
    perks: ['Early posts'],
    sell: { itemId: 'i1', variantId: 'v1', priceId: 'month', recurring: true },
    yearlySell: {
      itemId: 'i1',
      variantId: 'v1',
      priceId: 'year',
      recurring: true,
    },
    buyHref: '/buy/fan-month',
    yearlyBuyHref: '/buy/fan-year',
    amount: 500,
    yearlyAmount: 5000,
    trialLine: 'Free for 7 days',
    renewsLine: 'Renews every month until you cancel',
    yearlyRenewsLine: 'Renews every year until you cancel',
  },
  {
    name: 'Studio',
    price: '$[PRICE]',
    perks: ['Everything'],
    href: '/join',
  },
];

const html = (props: Record<string, unknown> = {}) =>
  renderToStaticMarkup(
    createElement(PricingTable, { plans, ...props })
  ).replaceAll('<!-- -->', '');

test('both periods are in the page, each with its own buy link', () => {
  const page = html();
  expect(page).toContain('data-period-switch=""');
  expect(page).toContain('data-period="monthly"');
  expect(page).toContain('data-period="yearly"');
  expect(page).toContain('href="/buy/fan-month"');
  expect(page).toContain('href="/buy/fan-year"');
  // A plain link, so it works on a live page with no script.
  expect(page).not.toContain('<button');
});

test('the switch is radios the browser keeps, picked from defaultPeriod', () => {
  const monthly = html();
  expect(monthly).toMatch(/checked=""[^>]*value="monthly"/);
  expect(monthly).not.toMatch(/checked=""[^>]*value="yearly"/);
  const yearly = html({ defaultPeriod: 'yearly' });
  expect(yearly).toMatch(/checked=""[^>]*value="yearly"/);
  expect(yearly).not.toMatch(/checked=""[^>]*value="monthly"/);
});

test('the app can still own the switch', () => {
  const owned = html({ period: 'yearly' });
  expect(owned).toMatch(/checked=""[^>]*value="yearly"/);
  // Kept by the app, so not marked as a switch CSS alone reads.
  expect(owned).not.toContain('data-css-switch');
  expect(html()).toContain('data-css-switch');
});

test('a plan with no yearly price draws one period, as before', () => {
  const studio = html().split('Studio')[1]!;
  expect(studio).not.toContain('data-period=');
  expect(studio).toContain('href="/join"');
});

test('with no yearly price anywhere there is no switch', () => {
  const page = renderToStaticMarkup(
    createElement(PricingTable, { plans: [plans[1]!] })
  );
  expect(page).not.toContain('data-period');
  expect(page).not.toContain('type="radio"');
});

test('trial and renewal lines sit under the price of their period', () => {
  const page = html();
  const monthly = page.split('data-period="monthly"')[1]!.split('</div>')[0]!;
  expect(monthly).toContain('Free for 7 days');
  expect(monthly).toContain('Renews every month until you cancel');
  const yearly = page.split('data-period="yearly"')[1]!.split('</div>')[0]!;
  expect(yearly).toContain('Renews every year until you cancel');
  expect(yearly).not.toContain('Free for 7 days');
});

test('the saving note is worked out from the amounts when the app gives them', () => {
  expect(yearlySavingFromAmounts(500, 5000)).toBe(16);
  expect(yearlySavingFromAmounts(500, 6000)).toBeNull();
  for (const bad of [0, -5, 1.5, '500', null, undefined, Number.NaN]) {
    expect(yearlySavingFromAmounts(bad, 5000), String(bad)).toBeNull();
  }
  // The price text here can't be read, so only the amounts give "16%".
  expect(html()).toContain('16%');
});

test('each period marks its own settings for the editor', () => {
  const typed = renderToStaticMarkup(
    createElement(PricingTable, {
      plans: [
        {
          name: 'Fan',
          price: '$[PRICE]',
          yearlyPrice: '$[YEAR PRICE]',
          perks: [],
          href: '/a',
          yearlyHref: '/b',
        },
      ],
    })
  );
  expect(typed).toContain('data-edit="plans.0.price"');
  expect(typed).toContain('data-edit="plans.0.yearlyPrice"');
  expect(typed).toContain('data-edit="plans.0.href"');
  expect(typed).toContain('data-edit="plans.0.yearlyHref"');
  expect(typed).toContain('data-edit="labels.month"');
  expect(typed).toContain('data-edit="labels.year"');
  // A sold plan's price is locked to the product of its period.
  const sold = html();
  expect(sold).toContain('data-edit="plans.0.sell"');
  expect(sold).toContain('data-edit="plans.0.yearlySell"');
});

test('a membership card shows its trial and renewal lines only when filled', () => {
  const card = (extra: Record<string, unknown>) =>
    renderToStaticMarkup(
      createElement(MembershipCard, {
        title: 'Fan',
        price: '$[PRICE]',
        perks: ['Early posts'],
        href: '/join',
        ...extra,
      })
    );
  const lined = card({
    trialLine: 'Free for 7 days',
    renewsLine: 'Renews monthly',
  });
  expect(lined).toContain('Free for 7 days');
  expect(lined).toContain('Renews monthly');
  expect(card({ trialLine: '  ', renewsLine: '' })).not.toContain(
    'data-part="meta"'
  );
});

test('the pricing table needs no script now, and its app data is listed', () => {
  const info = blockInfo('pricing-table')!;
  expect(info.client).toBe(false);
  expect(info.needsScript).toBeUndefined();
  const list = info.settings.find((s) => s.name === 'plans') as {
    appOnly?: readonly string[];
  };
  for (const name of [
    'amount',
    'yearlyAmount',
    'trialLine',
    'yearlySellState',
  ]) {
    expect(list.appOnly, name).toContain(name);
  }
  expect(blockInfo('membership-card')!.appOnly).toContain('trialLine');
});
