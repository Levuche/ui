import { expect, test } from '@playwright/test';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  BuySummary,
  CreatorTheme,
  MOST_BUY_QUESTIONS,
  cleanBuyAxes,
  cleanBuyCountries,
  cleanBuyQuestions,
  cleanBuyShipping,
  type BuyQuestion,
} from '../src';
import { noScriptProblems } from '../src/system/no-script';
import { WORDS_DE } from '../src/system/words/de';

/*
 * What the buy page asks before paying, with no script: a service's
 * questions, deposit and delivery line (ui#204), a product's options,
 * country, shipping and Update button (ui#206). No browser.
 */

const html = (element: ReactElement) =>
  renderToStaticMarkup(element).replace(/<!-- -->/g, '');

/** An example product, as the app would pass it. Example prices only. */
const PRODUCT = {
  title: 'Portfolio review',
  seller: 'Mia Lane',
  termsHref: '/terms',
  refundHref: '/refunds',
  action: '/buy/b1',
  backHref: '/',
};

const QUESTIONS: BuyQuestion[] = [
  {
    key: 'name_on_it',
    label: 'Name to put on it',
    kind: 'text',
    required: true,
  },
  {
    key: 'brief',
    label: 'What should I look at?',
    help: 'A sentence or two is enough.',
    kind: 'longText',
    required: true,
    maxLength: 800,
  },
  {
    key: 'style',
    label: 'Which style?',
    kind: 'choice',
    options: ['Bold', 'Soft', 'Surprise me'],
    required: true,
  },
  { key: 'portfolio', label: 'Link to your portfolio', kind: 'link' },
  { key: 'notes', label: 'Anything else?', kind: 'text' },
];

const AXES = [
  {
    name: 'size',
    label: 'Size',
    values: [
      { value: 'S', label: 'Small' },
      { value: 'M', label: 'Medium' },
      { value: 'L', label: 'Large', soldOut: true },
    ],
  },
  {
    name: 'colour',
    label: 'Colour',
    values: [
      { value: 'navy', label: 'Navy' },
      { value: 'sand', label: 'Sand' },
    ],
    selected: 'sand',
  },
];

const COUNTRY = {
  options: [
    { code: 'DE', name: 'Germany' },
    { code: 'FR', name: 'France' },
    { code: 'US', name: 'United States' },
  ],
  selected: 'DE',
};

const SHIPPING = {
  options: [
    {
      value: 'standard',
      name: 'Standard',
      amount: '$[PRICE]',
      days: '3 to 5 days',
    },
    { value: 'express', name: 'Express', amount: '$[PRICE]', days: '1 day' },
  ],
};

/** The buy form's markup alone. */
const form = (page: string) => /<form[^>]*>.*<\/form>/.exec(page)?.[0] ?? '';

/** Every opening tag that posts as `name`, whatever its attributes' order. */
const named = (page: string, name: string) =>
  page.match(
    new RegExp(
      `<(?:input|textarea|select|button)[^>]*name="${name.replace('.', '\\.')}"[^>]*>`,
      'g'
    )
  ) ?? [];

test('each question is a plain field named q.<key> inside the buy form', () => {
  const page = html(
    createElement(BuySummary, { ...PRODUCT, questions: QUESTIONS })
  );
  const inside = form(page);
  expect(inside).toContain('Questions from Mia Lane');
  expect(named(inside, 'q.name_on_it')[0]).toContain('required');
  const brief = named(inside, 'q.brief')[0]!;
  expect(brief).toMatch(/^<textarea/);
  expect(brief).toContain('maxLength="800"');
  expect(brief).not.toContain('type=');
  expect(named(inside, 'q.style')).toHaveLength(3);
  expect(named(inside, 'q.portfolio')[0]).toContain('type="url"');
  expect(inside).toContain('placeholder="https://"');
  expect(inside).toContain('A sentence or two is enough.');
  expect(inside).toContain('Up to 800 characters.');
  // A question that can be skipped says so, and isn't required.
  expect(inside).toContain('Anything else? (optional)');
  expect(named(inside, 'q.notes')[0]).not.toContain('required');
  expect(named(inside, 'q.portfolio')[0]).not.toContain('required');
  expect(named(inside, 'q.style')[0]).toContain('required');
  expect(noScriptProblems(page)).toEqual([]);
});

test('answers come back as typed and refused ones say what to fix', () => {
  const page = html(
    createElement(BuySummary, {
      ...PRODUCT,
      questions: QUESTIONS,
      values: {
        answers: { name_on_it: 'Ana', style: 'Soft', portfolio: 'http://x' },
      },
      invalid: { answers: { brief: true, portfolio: true } },
    })
  );
  expect(named(page, 'q.name_on_it')[0]).toContain('value="Ana"');
  expect(
    named(page, 'q.style').find((r) => r.includes('value="Soft"'))
  ).toContain('checked');
  expect(page).toContain('Answer this to continue.');
  expect(page).toContain('Add a link that starts with https://.');
  expect(named(page, 'q.brief')[0]).toContain('aria-invalid="true"');
});

test('questions are cleaned: bad keys, kinds and short choices go', () => {
  const kept = cleanBuyQuestions([
    ...QUESTIONS,
    { key: 'extra', label: 'Sixth', kind: 'text' },
    { key: 'Bad Key', label: 'x', kind: 'text' },
    { key: 'one', label: 'One answer', kind: 'choice', options: ['Only'] },
    { key: 'what', label: 'Kind?', kind: 'file' },
    { key: 'name_on_it', label: 'Again', kind: 'text' },
    null,
  ]);
  expect(kept.map((q) => q.key)).toEqual(QUESTIONS.map((q) => q.key));
  expect(kept).toHaveLength(MOST_BUY_QUESTIONS);
  expect(cleanBuyQuestions('nope')).toEqual([]);
  const [short] = cleanBuyQuestions([
    { key: 'a', label: 'A', kind: 'text', maxLength: 99999 },
  ]);
  expect(short!.maxLength).toBe(200);
});

test('a deposit and a delivery line sit with the price', () => {
  const page = html(
    createElement(BuySummary, {
      ...PRODUCT,
      price: '$[PRICE]',
      deposit: { now: '$[NOW]', later: '$[LATER]' },
      deliveryLine: 'Delivered within 5 days',
    })
  );
  expect(page).toContain('Pay $[NOW] now and $[LATER] when it’s delivered.');
  expect(page).toContain('Delivered within 5 days');
  expect(form(page)).not.toContain('data-buy-deposit');
  expect(
    html(
      createElement(BuySummary, {
        ...PRODUCT,
        deposit: { now: '$[NOW]', later: '' },
      })
    )
  ).not.toContain('data-buy-deposit');
});

test('options are radio groups posted as option.<name>', () => {
  const page = html(createElement(BuySummary, { ...PRODUCT, axes: AXES }));
  const inside = form(page);
  expect(named(inside, 'option.size')).toHaveLength(3);
  expect(named(inside, 'option.colour')).toHaveLength(2);
  const large = /<label[^>]*data-option="L"[^>]*>.*?<\/label>/.exec(page)?.[0];
  expect(large).toContain('disabled');
  expect(large).toContain('Sold out');
  expect(
    named(page, 'option.colour').find((r) => r.includes('value="sand"'))
  ).toContain('checked');
  expect(noScriptProblems(page)).toEqual([]);
  const refused = html(
    createElement(BuySummary, {
      ...PRODUCT,
      axes: AXES,
      invalid: { options: { size: true } },
    })
  );
  expect(refused).toContain('Pick one to continue.');
});

test('options are cleaned to what a sell reference keeps', () => {
  const kept = cleanBuyAxes([
    ...AXES,
    { name: 'fit', label: 'Fit', values: [{ value: 'slim', label: 'Slim' }] },
    { name: 'extra', label: 'Fourth', values: [{ value: 'x', label: 'X' }] },
    { name: 'bad name', label: 'x', values: [{ value: 'a', label: 'A' }] },
    { name: 'empty', label: 'Empty', values: [{ value: '', label: 'No' }] },
  ]);
  expect(kept.map((a) => a.name)).toEqual(['size', 'colour', 'fit']);
  expect(cleanBuyAxes(undefined)).toEqual([]);
});

test('country, shipping and Update post with the form, no script', () => {
  const page = html(
    createElement(BuySummary, {
      ...PRODUCT,
      country: COUNTRY,
      shipping: SHIPPING,
    })
  );
  const inside = form(page);
  const select = named(inside, 'country')[0]!;
  expect(select).toMatch(/^<select/);
  expect(select).toContain('autoComplete="country"');
  expect(inside).toMatch(/<option value="DE" selected="">Germany<\/option>/);
  expect(inside.match(/name="shipping"/g)).toHaveLength(2);
  expect(inside).toContain('3 to 5 days');
  const update = named(inside, 'refresh')[0]!;
  expect(update).toMatch(/^<button type="submit"/);
  expect(update).toContain('value="1"');
  expect(update).toContain('formNoValidate');
  expect(inside).toContain('Shipping is added on the next page.');
  expect(inside).toContain('Continue to payment');
  expect(noScriptProblems(page)).toEqual([]);
});

test('no country picked yet: a placeholder, no shipping, no Continue loss', () => {
  const page = html(
    createElement(BuySummary, {
      ...PRODUCT,
      country: { options: COUNTRY.options },
    })
  );
  expect(page).toContain('<option value="" disabled="" selected="">');
  expect(page).toContain('Pick a country');
  expect(page).not.toContain('Shipping is added on the next page.');
  expect(page).toContain('Continue to payment');
});

test('a country the seller does not ship to says so and drops Continue', () => {
  const page = html(
    createElement(BuySummary, {
      ...PRODUCT,
      country: { ...COUNTRY, selected: 'US' },
      shipping: { none: true },
    })
  );
  expect(page).toContain('Mia Lane doesn’t ship to United States.');
  expect(page).not.toContain('Continue to payment');
  expect(page).toContain('name="refresh"');
  expect(page).not.toContain('Shipping is added on the next page.');
});

test('countries and shipping options are cleaned', () => {
  expect(
    cleanBuyCountries([
      ...COUNTRY.options,
      { code: 'de', name: 'lower' },
      { code: 'DE', name: 'Again' },
      { code: 'XY' },
    ]).map((c) => c.code)
  ).toEqual(['DE', 'FR', 'US']);
  expect(
    cleanBuyShipping([
      ...SHIPPING.options,
      { value: 'has space', name: 'Bad' },
      { value: 'standard', name: 'Again' },
    ]).map((o) => [o.value, o.price, o.detail])
  ).toEqual([
    ['standard', '$[PRICE]', '3 to 5 days'],
    ['express', '$[PRICE]', '1 day'],
  ]);
});

test('the new words follow the page language', () => {
  const page = html(
    createElement(
      CreatorTheme,
      { theme: { language: 'de' }, words: WORDS_DE },
      createElement(BuySummary, {
        ...PRODUCT,
        questions: QUESTIONS,
        deposit: { now: '$[NOW]', later: '$[LATER]' },
        country: { ...COUNTRY, selected: 'US' },
        shipping: { none: true },
      })
    )
  );
  expect(page).toContain('Fragen von Mia Lane');
  expect(page).toContain(WORDS_DE.buyDetails.update);
  expect(page).toContain('Mia Lane liefert nicht nach United States.');
  expect(page).toContain('Zahle $[NOW] jetzt und $[LATER] bei Lieferung.');
});

test('a closed buy page shows none of it', () => {
  const page = html(
    createElement(BuySummary, {
      ...PRODUCT,
      state: 'sold-out',
      questions: QUESTIONS,
      axes: AXES,
      country: COUNTRY,
      shipping: SHIPPING,
    })
  );
  expect(page).not.toContain('<form');
  expect(page).not.toContain('q.');
  expect(page).not.toContain('name="country"');
});
