import { expect, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MembershipCard, PricingTable } from '../src';
import { Price, percentSaving, priceSaving } from '../src/molecules/price';
import { settingToJsonSchema } from '../src/system/json-schema';
import { cleanPeriod } from '../src/system/period';
import { blockInfo } from '../src/system/registry';
import { savingLine } from '../src/system/saving';

/* What a visitor saves, worked out from two prices as a creator wrote them. No browser. */

test('works out the saving in the way the price is written', () => {
  expect(priceSaving('$12', '$20')).toBe('$8');
  expect(priceSaving('$12.50', '$20')).toBe('$7.50');
  expect(priceSaving('₹1,499', '₹2,499')).toBe('₹1,000');
  expect(priceSaving('12,50 €', '20 €')).toBe('7,50 €');
  expect(priceSaving('€9', '€19')).toBe('€10');
  expect(priceSaving('1 299 kr', '1 599 kr')).toBe('300 kr');
});

test('says nothing when the prices can’t be compared', () => {
  expect(priceSaving('Free', '$20')).toBeNull();
  expect(priceSaving('$12', '€20')).toBeNull();
  expect(priceSaving('$20', '$12')).toBeNull();
  expect(priceSaving('$12', '$12')).toBeNull();
  expect(priceSaving('$12–$15', '$20')).toBeNull();
});

test('works out the percent saved on the old price', () => {
  expect(percentSaving('$12', '$20')).toBe(40);
  expect(percentSaving('$132', '$264')).toBe(50);
  expect(percentSaving('₹1,499', '₹2,499')).toBe(40);
  expect(percentSaving('$19.99', '$20')).toBeNull();
  expect(percentSaving('Free', '$20')).toBeNull();
});

/*
 * The saving line (B3, reference page rebuild test): an agent sent "$132" as
 * saveLabel, believing "Save" would be added, and the card showed "$132".
 * The amount is worked out from the two prices; the label is an optional
 * template.
 */

test('the saving line fills in the amount and the percent', () => {
  const prices = { value: '$132', was: '$264' };
  expect(savingLine({ label: 'Save {amount}', ...prices })).toBe('Save $132');
  expect(savingLine({ label: '{percent}% off', ...prices })).toBe('50% off');
  expect(savingLine({ label: 'Save {amount} ({percent}%)', ...prices })).toBe(
    'Save $132 (50%)'
  );
  expect(savingLine({ label: '{amount} + {amount}', ...prices })).toBe(
    '$132 + $132'
  );
  expect(savingLine({ label: 'Best value', ...prices })).toBe('Best value');
});

test('the saving line shows nothing it can’t back up', () => {
  const prices = { value: '$132', was: '$264' };
  expect(savingLine({ label: null, ...prices })).toBeNull();
  expect(savingLine({ label: undefined, ...prices })).toBeNull();
  expect(savingLine({ label: '  ', ...prices })).toBeNull();
  expect(savingLine({ label: 'Save {amount}', value: '$132' })).toBeNull();
  expect(
    savingLine({ label: 'Save {amount}', value: '$132', was: '€264' })
  ).toBeNull();
  expect(
    savingLine({ label: '{percent}% off', value: '$19.99', was: '$20' })
  ).toBeNull();
});

function savingShown(settings: Record<string, unknown>) {
  const html = renderToStaticMarkup(
    createElement(MembershipCard, {
      title: 'Founders',
      price: '$132',
      was: '$264',
      period: 'year',
      perks: [],
      href: 'https://example.com/join',
      ...settings,
    })
  );
  const save = /<span data-edit="saveLabel"[^>]*>([^<]*)<\/span>/.exec(html);
  return { html, line: save ? save[1] : null };
}

test('a membership card shows the worked-out saving by default', () => {
  expect(savingShown({}).line).toBe('Save $132');
  expect(savingShown({ saveLabel: null }).line).toBeNull();
});

test('a card that already sets its saving line looks the same', () => {
  expect(savingShown({ saveLabel: 'save {amount}' }).line).toBe('save $132');
  expect(savingShown({ saveLabel: 'You save {amount}!' }).line).toBe(
    'You save $132!'
  );
  // Words with no {amount} were shown as written, and still are.
  expect(savingShown({ saveLabel: '$132' }).line).toBe('$132');
  expect(savingShown({ saveLabel: 'Best value' }).line).toBe('Best value');
});

test('the saving line’s description says the amount is worked out', () => {
  const field = blockInfo('membership-card')?.settings.find(
    (setting) => setting.name === 'saveLabel'
  );
  const schema = settingToJsonSchema(field!);
  expect(schema.description).toContain('worked out from the two prices');
  expect(schema.description).toContain('{amount}');
  expect(schema.description).toContain('{percent}');
});

test('typing the saving line in place starts from its template', () => {
  const start = (settings: Record<string, unknown>) =>
    /data-edit-start="([^"]*)"/.exec(savingShown(settings).html)?.[1];
  expect(start({})).toBe('Save {amount}');
  expect(start({ saveLabel: '{percent}% off' })).toBe('{percent}% off');
});

/*
 * The period after a price (ui#164): a coach's one-time course showed
 * "297 € / month" because an empty "Per" arrives as undefined and the card
 * filled in "month", and "/month" showed as "/ /month". Now nothing is
 * filled in, and a typed slash isn't doubled.
 */

/** A membership card's HTML without React's marks between text pieces. */
function membership(settings: Record<string, unknown>) {
  return renderToStaticMarkup(
    createElement(MembershipCard, {
      title: 'Course',
      price: '297 €',
      perks: [],
      href: 'https://example.com/join',
      ...settings,
    })
  ).replaceAll('<!-- -->', '');
}

const MONTHLY = /\/ <span data-edit="period"[^>]*>month<\/span>/;

test('a membership period shows once, however it was typed', () => {
  for (const period of ['month', '/month', '/ month', ' / month ', '//month']) {
    const html = membership({ period });
    expect(html, period).toMatch(MONTHLY);
    expect(html, period).not.toContain('/ /');
    expect(html, period).not.toContain('>/month');
  }
});

test('a membership card with no period is paid once', () => {
  const once = membership({});
  expect(once).not.toContain('data-edit="period"');
  expect(once).not.toContain('/ ');
  expect(once).not.toContain('month');
  // Empty, blank or only a slash is no period, exactly as left out.
  for (const period of ['', '   ', '/', ' / ']) {
    expect(membership({ period }), JSON.stringify(period)).toBe(once);
  }
});

test('the price molecule treats a period the same for every block', () => {
  const price = (period?: string) =>
    renderToStaticMarkup(
      createElement(Price, { value: '$5', period, edit: { period: 'p' } })
    ).replaceAll('<!-- -->', '');
  expect(price('/year')).toMatch(/\/ <span data-edit="p"[^>]*>year<\/span>/);
  expect(price('year')).toBe(price('/year'));
  expect(price(undefined)).not.toContain('/ ');
  expect(price('')).toBe(price(undefined));
});

test('cleanPeriod drops a typed leading slash and blank periods', () => {
  expect(cleanPeriod('month')).toBe('month');
  expect(cleanPeriod('/month')).toBe('month');
  expect(cleanPeriod(' / 3 months ')).toBe('3 months');
  expect(cleanPeriod('month/year')).toBe('month/year');
  for (const none of [undefined, null, '', '  ', '/', ' // ', 4]) {
    expect(cleanPeriod(none), JSON.stringify(none)).toBeUndefined();
  }
});

test('a pricing table still shows its monthly and yearly periods', () => {
  const plans = [
    { name: 'Fan', price: '$5', yearlyPrice: '$50', perks: [], href: '/a' },
  ];
  const html = (period: 'monthly' | 'yearly') =>
    renderToStaticMarkup(
      createElement(PricingTable, { plans, period })
    ).replaceAll('<!-- -->', '');
  expect(html('monthly')).toMatch(/\/ <span[^>]*>month<\/span>/);
  expect(html('yearly')).toMatch(/\/ <span[^>]*>year<\/span>/);
});
