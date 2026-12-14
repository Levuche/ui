import { expect, test } from '@playwright/test';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  BUY_SUMMARY_STATES,
  BuySummary,
  eventSpan,
  leftCount,
  spanInZone,
  type BuyEvent,
} from '../src';
import { noScriptProblems } from '../src/system/no-script';
import { WORDS_DE } from '../src/system/words/de';
import { WORDS_FR } from '../src/system/words/fr';

/*
 * The buy page for tickets (ui#197): the event's date, time and place,
 * "N left", tiers and how many (from the choices and quantity of ui#204),
 * and the sold-out and ended states. No browser.
 */

const html = (element: ReactElement) =>
  renderToStaticMarkup(element).replace(/<!-- -->/g, '');

/** A made-up event and tickets. Example prices only. */
const PRODUCT = {
  title: 'Spring showcase',
  seller: 'Mia Lane',
  termsHref: '/terms',
  refundHref: '/refunds',
  action: '/buy/b1',
  backHref: '/',
};

const IN_PERSON: BuyEvent = {
  start: '2027-03-15T19:00',
  end: '2027-03-15T22:00',
  timeZone: 'Europe/Berlin',
  venue: 'Hall 4',
  city: 'Berlin',
};

const ONLINE: BuyEvent = {
  start: '2027-03-15T19:00',
  end: '2027-03-15T20:30',
  timeZone: 'Europe/Berlin',
  online: true,
  venue: 'Hall 4',
  buyerTimeZone: 'America/New_York',
};

const TIERS = {
  label: 'Pick a ticket',
  options: [
    { value: 'std', name: 'Standard', price: '$[PRICE]', detail: '1 seat' },
    { value: 'pair', name: 'Pair', price: '$[PRICE]', detail: '2 seats' },
    { value: 'vip', name: 'Front row', price: '$[PRICE]', soldOut: true },
  ],
};

const draw = (props: Partial<Parameters<typeof BuySummary>[0]> = {}) =>
  html(createElement(BuySummary, { ...PRODUCT, ...props }));

test('an in-person event shows its date, time and zone, and its place', () => {
  const page = draw({ event: IN_PERSON });
  expect(page).toContain('data-buy-event');
  expect(page).toContain('<time dateTime="2027-03-15T18:00:00.000Z"');
  expect(page).toContain('Mon, Mar 15, 2027');
  expect(page).toContain('UTC+1');
  expect(page).toContain('Hall 4, Berlin');
  expect(page).not.toContain('data-buy-your-time');
  expect(page).not.toContain('Online');
});

test('an online event says Online, not its venue, and the buyer’s time too', () => {
  const page = draw({ event: ONLINE });
  expect(page).toContain('Online');
  expect(page).not.toContain('Hall 4');
  expect(page).toContain('data-buy-your-time');
  expect(page).toMatch(/Your time: Mon, Mar 15, 2027, 2:00\s.*3:30\sPM UTC−4/);
});

test('the buyer’s time is left out when their clock reads the same', () => {
  const same = draw({ event: { ...ONLINE, buyerTimeZone: 'Europe/Paris' } });
  expect(same).not.toContain('data-buy-your-time');
  const unknown = draw({ event: { ...ONLINE, buyerTimeZone: 'Mars/Base' } });
  expect(unknown).not.toContain('data-buy-your-time');
  const none = draw({ event: { ...ONLINE, buyerTimeZone: undefined } });
  expect(none).not.toContain('data-buy-your-time');
});

test('a ticket page is a plain form with tiers and how many', () => {
  const page = draw({
    event: IN_PERSON,
    choices: TIERS,
    quantity: { label: 'Tickets', max: 8 },
    left: 12,
  });
  expect(page).toContain('12 left');
  expect(page).toContain('name="variant"');
  expect(page).toContain('2 seats');
  expect(page).toContain('name="quantity"');
  expect(page).not.toContain('<script');
  expect(noScriptProblems(page)).toEqual([]);
});

test('N left is said only for a whole number from 1 to 99,999', () => {
  expect(leftCount(1)).toBe(1);
  expect(leftCount(99_999)).toBe(99_999);
  for (const bad of [0, -2, 1.5, 100_000, Number.NaN, '3', null, undefined])
    expect(leftCount(bad)).toBeUndefined();
  expect(draw({ left: 0 })).not.toContain('data-buy-left');
  expect(
    draw({ left: 1200, locale: 'de', labels: WORDS_DE.buySummary })
  ).toContain('Noch 1.200 übrig');
});

test('sold out and ended close the form, keep the event, say why', () => {
  expect(BUY_SUMMARY_STATES).toContain('ended');
  const ended = draw({ event: IN_PERSON, state: 'ended', left: 5 });
  expect(ended).toContain('data-buy-state="ended"');
  expect(ended).toContain('This event has ended.');
  expect(ended).toContain('Hall 4, Berlin');
  expect(ended).not.toContain('<form');
  expect(ended).not.toContain('5 left');
  const soldOut = draw({ event: IN_PERSON, state: 'sold-out' });
  expect(soldOut).toContain('Sold out.');
  expect(soldOut).toContain('Mon, Mar 15, 2027');
  expect(soldOut).not.toContain('<form');
  expect(draw({ state: 'ended', labels: WORDS_FR.buySummary })).toContain(
    'Cet événement est terminé.'
  );
});

test('an event with no readable start shows only its place', () => {
  const page = draw({ event: { start: 'soon', venue: 'Hall 4' } });
  expect(page).toContain('Hall 4');
  expect(page).not.toContain('<time');
  expect(draw({ event: { start: '' } })).not.toContain('data-buy-event');
});

test('spanInZone moves the same moments onto another clock', () => {
  const span = eventSpan(ONLINE)!;
  const there = spanInZone(span, 'Asia/Kolkata')!;
  expect(there.start.utc).toBe(span.start.utc);
  expect(there.start.wall).toMatchObject({ day: 15, hour: 23, minute: 30 });
  expect(there.end.wall).toMatchObject({ day: 16, hour: 1, minute: 0 });
  expect(spanInZone(span, 'Nowhere/Here')).toBeNull();
  expect(spanInZone(eventSpan({ start: '2027-03-15' })!, 'UTC')).toBeNull();
  expect(
    spanInZone(eventSpan({ start: '2027-03-15T19:00' })!, 'UTC')
  ).toBeNull();
});
