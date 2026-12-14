import { expect, test } from '@playwright/test';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  BuySummary,
  CreatorTheme,
  MOST_BUY_CHOICES,
  cleanBuyChoices,
  cleanBuyQuantity,
} from '../src';
import { noScriptProblems } from '../src/system/no-script';
import { WORDS_DE } from '../src/system/words/de';

/*
 * The buy page's choices (ui#204, ui#206, ui#197): a pick-one list posted as
 * `variant` and a quantity box posted as `quantity`, both with no script.
 * No browser.
 */

const html = (element: ReactElement) =>
  renderToStaticMarkup(element).replace(/<!-- -->/g, '');

/** An example product, as the app would pass it. Example prices only. */
const PRODUCT = {
  title: 'Portrait from your photo',
  seller: 'Mia Lane',
  termsHref: '/terms',
  refundHref: '/refunds',
  action: '/buy/b1',
  backHref: '/',
};

const CHOICES = {
  label: 'Choose a package',
  options: [
    { value: 'small', name: 'Head and shoulders', price: '$[PRICE]' },
    {
      value: 'full',
      name: 'Full figure',
      price: '$[PRICE]',
      detail: 'Only 2 left',
    },
    { value: 'pair', name: 'Two people', price: '$[PRICE]', soldOut: true },
  ],
};

/** The buy form's markup alone. */
const form = (page: string) => /<form[^>]*>.*<\/form>/.exec(page)?.[0] ?? '';

test('choices are radio buttons posted as variant, inside the buy form', () => {
  const page = html(
    createElement(BuySummary, { ...PRODUCT, choices: CHOICES })
  );
  const radios = form(page).match(/<input type="radio"[^>]*>/g) ?? [];
  expect(radios).toHaveLength(3);
  expect(page.match(/type="radio"/g)).toHaveLength(3);
  for (const radio of radios) expect(radio).toContain('name="variant"');
  expect(page).toContain('<legend');
  expect(page).toContain('Choose a package');
  // Nothing picked yet: the browser asks before posting.
  expect(radios.filter((r) => r.includes('required'))).toHaveLength(3);
  expect(noScriptProblems(page)).toEqual([]);
});

test('a sold out choice is turned off and says so in words', () => {
  const page = html(
    createElement(BuySummary, { ...PRODUCT, choices: CHOICES })
  );
  const pair = /<label[^>]*data-option="pair"[^>]*>.*?<\/label>/.exec(
    page
  )?.[0];
  expect(pair).toContain('disabled');
  expect(pair).toContain('Sold out');
  expect(pair).toContain('data-sold-out');
  const full = /<label[^>]*data-option="full"[^>]*>.*?<\/label>/.exec(
    page
  )?.[0];
  expect(full).not.toContain('disabled');
  expect(full).toContain('Only 2 left');
});

test('the picked choice starts checked, and a sold out pick is ignored', () => {
  const picked = html(
    createElement(BuySummary, {
      ...PRODUCT,
      choices: { ...CHOICES, selected: 'full' },
    })
  );
  const full = /<input[^>]*value="full"[^>]*>/.exec(picked)?.[0];
  expect(full).toContain('checked');
  expect(picked).not.toMatch(/<input type="radio"[^>]*required/);
  const soldOut = html(
    createElement(BuySummary, {
      ...PRODUCT,
      choices: { ...CHOICES, selected: 'pair' },
    })
  );
  expect(soldOut).not.toMatch(/<input[^>]*checked/);
  expect(soldOut).toMatch(/<input type="radio"[^>]*required/);
});

test('choices with no value, no name, a repeated value or too many are left out', () => {
  expect(
    cleanBuyChoices([
      { value: 'a', name: 'A' },
      { value: 'a', name: 'Again' },
      { value: '', name: 'No value' },
      { value: 'b c', name: 'Space' },
      { value: 'd', name: '  ' },
      { value: '"><x', name: 'Bad' },
      null,
      'text',
    ]).map((c) => c.value)
  ).toEqual(['a']);
  expect(cleanBuyChoices('nope')).toEqual([]);
  const many = Array.from({ length: 20 }, (_, i) => ({
    value: `v${i}`,
    name: `V ${i}`,
  }));
  expect(cleanBuyChoices(many)).toHaveLength(MOST_BUY_CHOICES);
  // No usable choice: no list at all.
  expect(
    html(
      createElement(BuySummary, {
        ...PRODUCT,
        choices: { options: [{ value: '', name: '' }] },
      })
    )
  ).not.toContain('<fieldset');
});

test('an unpicked choice says what to fix after the app’s check', () => {
  const page = html(
    createElement(BuySummary, {
      ...PRODUCT,
      choices: CHOICES,
      invalid: { variant: true },
    })
  );
  expect(page).toContain('Pick one to continue.');
  const describedBy = /<fieldset[^>]*aria-describedby="([^"]+)"/.exec(
    page
  )?.[1];
  expect(describedBy).toBeTruthy();
  expect(page).toContain(`id="${describedBy}"`);
});

test('the quantity box is a number posted as quantity, from min to max', () => {
  const page = html(
    createElement(BuySummary, {
      ...PRODUCT,
      quantity: { min: 1, max: 8, value: 2 },
    })
  );
  const box = /<input[^>]*name="quantity"[^>]*>/.exec(form(page))?.[0] ?? '';
  expect(box).toContain('type="number"');
  expect(box).toContain('min="1"');
  expect(box).toContain('max="8"');
  expect(box).toContain('step="1"');
  expect(box).toContain('value="2"');
  expect(page).toContain('How many');
  expect(page).toContain('Up to 8');
  expect(noScriptProblems(page)).toEqual([]);
  const refused = html(
    createElement(BuySummary, {
      ...PRODUCT,
      quantity: { label: 'Tickets', max: 8 },
      invalid: { quantity: true },
    })
  );
  expect(refused).toContain('Tickets');
  expect(refused).toContain('Pick a number from 1 to 8.');
  expect(/<input[^>]*name="quantity"[^>]*>/.exec(refused)?.[0]).toContain(
    'aria-invalid="true"'
  );
});

test('a quantity with one number to pick, or a bad one, draws no box', () => {
  expect(cleanBuyQuantity({ max: 1 })).toBeNull();
  expect(cleanBuyQuantity({ min: 3, max: 3 })).toBeNull();
  expect(cleanBuyQuantity({ max: 1000 })).toBeNull();
  expect(cleanBuyQuantity({ max: 2.5 })).toBeNull();
  expect(cleanBuyQuantity({ max: Number.NaN })).toBeNull();
  expect(cleanBuyQuantity(null)).toBeNull();
  expect(cleanBuyQuantity({ min: -4, max: 5, value: 99 })).toEqual({
    min: 1,
    max: 5,
    value: 5,
  });
  expect(cleanBuyQuantity({ min: 2, max: 5, value: 0 })).toEqual({
    min: 2,
    max: 5,
    value: 2,
  });
  expect(
    html(createElement(BuySummary, { ...PRODUCT, quantity: { max: 1 } }))
  ).not.toContain('name="quantity"');
});

test('a closed buy page draws no choices and no quantity', () => {
  const page = html(
    createElement(BuySummary, {
      ...PRODUCT,
      state: 'sold-out',
      choices: CHOICES,
      quantity: { max: 4 },
    })
  );
  expect(page).not.toContain('type="radio"');
  expect(page).not.toContain('name="quantity"');
});

test('the choice words come in the page’s language', () => {
  const page = html(
    createElement(
      CreatorTheme,
      { theme: { language: 'de' }, words: WORDS_DE },
      createElement(BuySummary, {
        ...PRODUCT,
        choices: { options: CHOICES.options },
        quantity: { max: 12 },
      })
    )
  );
  expect(page).toContain('Wähle eine Option');
  expect(page).toContain('Ausverkauft');
  expect(page).toContain('Anzahl');
  expect(page).toContain('Bis zu 12');
});
