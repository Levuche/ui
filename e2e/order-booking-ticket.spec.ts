import { expect, test } from '@playwright/test';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  ORDER_SUMMARY_STATES,
  OrderCancel,
  OrderMove,
  OrderSummary,
  ticketCode,
  type OrderBooking,
  type OrderTicket,
} from '../src';
import { noScriptProblems } from '../src/system/no-script';
import { WORDS_DE } from '../src/system/words/de';

/*
 * The order page for a booking (ui#195) and an event ticket (ui#198), and
 * the pages that cancel or move a booking. No script. No browser.
 */

const html = (element: ReactElement) =>
  renderToStaticMarkup(element).replace(/<!-- -->/g, '');

const ORDER = { title: 'Portfolio review', seller: 'Mia Lane', backHref: '/' };

const BOOKING: OrderBooking = {
  start: '2027-03-15T15:00',
  end: '2027-03-15T15:45',
  timeZone: 'Europe/London',
  buyerTimeZone: 'America/New_York',
  online: true,
  joinHref: 'https://meet.example.com/abc',
  length: '45 minutes',
  moveHref: '/order/o1/move',
  cancelHref: '/order/o1/cancel',
  rule: 'Free to move or cancel until 24 hours before.',
};

const TICKET: OrderTicket = {
  start: '2027-03-15T19:00',
  end: '2027-03-15T22:00',
  timeZone: 'Europe/Berlin',
  venue: 'Hall 4',
  city: 'Berlin',
  tier: 'Standard',
  quantity: 2,
  code: 'TK-2027-0042',
};

const order = (props: Record<string, unknown>) =>
  html(createElement(OrderSummary, { ...ORDER, ...props }));

test('a booking shows the buyer’s time first, then the creator’s', () => {
  const page = order({ booking: BOOKING });
  expect(page).toContain('data-order-plan="booking"');
  expect(page).toContain('Your booking');
  // 15:00 in London is 11:00 in New York on 15 March 2027.
  expect(page).toMatch(/Mon, Mar 15, 2027, 11:00\s.*11:45\sAM/);
  expect(page).toContain('UTC−4');
  expect(page).toMatch(
    /Mia Lane’s time: Mon, Mar 15, 2027, 3:00\s.*3:45\sPM UTC/
  );
  expect(page).toContain('45 minutes');
  expect(page).toContain('Online');
});

test('a paid booking has join, calendar, the rule, Move and Cancel as links', () => {
  const page = order({ booking: BOOKING });
  expect(page).toContain('href="https://meet.example.com/abc"');
  expect(page).toContain('Join online');
  expect(page).toContain('data-calendar');
  expect(page).toContain('Free to move or cancel until 24 hours before.');
  expect(page).toContain('href="/order/o1/move"');
  expect(page).toContain('href="/order/o1/cancel"');
  expect(page).not.toContain('<script');
  expect(noScriptProblems(page)).toEqual([]);
});

test('moved says so; a move or cancel link off this site is dropped', () => {
  expect(order({ booking: { ...BOOKING, moved: true } })).toContain(
    'Moved to a new time.'
  );
  const page = order({
    booking: {
      ...BOOKING,
      moveHref: 'https://evil.example/x',
      cancelHref: '//x.y',
    },
  });
  expect(page).not.toContain('Move booking');
  expect(page).not.toContain('Cancel booking');
});

test('over, cancelled, refunded and confirming show only when and where', () => {
  for (const props of [
    { booking: { ...BOOKING, over: true } },
    { booking: BOOKING, state: 'cancelled' },
    { booking: BOOKING, state: 'refunded' },
    { booking: BOOKING, state: 'confirming' },
  ]) {
    const page = order(props);
    expect(page).toContain('45 minutes');
    expect(page).not.toContain('Join online');
    expect(page).not.toContain('data-calendar');
    expect(page).not.toContain('Move booking');
  }
  expect(order({ booking: { ...BOOKING, over: true } })).toContain(
    'This has already happened.'
  );
  expect(ORDER_SUMMARY_STATES).toContain('cancelled');
  const cancelled = order({ booking: BOOKING, state: 'cancelled' });
  expect(cancelled).toContain('This order was cancelled');
  expect(cancelled).not.toContain('Your receipt is on its way');
});

test('a ticket shows the event, tier and how many, and its code as a QR', () => {
  const page = order({ title: 'Spring showcase', ticket: TICKET });
  expect(page).toContain('Your tickets');
  expect(page).toContain('Hall 4, Berlin');
  expect(page).toContain('UTC+1');
  expect(page).toMatch(/Standard.*·.*2 tickets/);
  expect(page).toContain('data-order-code');
  expect(page).toContain('src="data:image/svg+xml');
  expect(page).toContain('width="224"');
  expect(page).toContain('alt="QR code for ticket TK-2027-0042"');
  expect(page).toContain('>TK-2027-0042</code>');
  expect(page).not.toContain('data-buy-your-time');
  expect(noScriptProblems(page)).toEqual([]);
});

test('an online ticket shows both zones and a join link, never a QR once over', () => {
  const online = order({
    ticket: {
      ...TICKET,
      quantity: 1,
      online: true,
      buyerTimeZone: 'Asia/Kolkata',
      joinHref: 'https://stream.example.com/s',
      code: undefined,
    },
  });
  expect(online).toContain('Your ticket<');
  expect(online).toContain('1 ticket');
  expect(online).toContain('Your time:');
  expect(online).toContain('Join online');
  expect(online).not.toContain('Hall 4');
  const over = order({ ticket: { ...TICKET, over: true } });
  expect(over).not.toContain('data-order-code');
  const refunded = order({ ticket: TICKET, state: 'refunded' });
  expect(refunded).not.toContain('data-order-code');
});

test('a ticket code is drawn only when it is plain and short', () => {
  expect(ticketCode(' AB-12 ')).toBe('AB-12');
  for (const bad of ['', 'a b', '<x>', 'x'.repeat(201), 42, null])
    expect(ticketCode(bad)).toBeUndefined();
  expect(order({ ticket: { ...TICKET, code: '<b>' } })).not.toContain(
    'data-order-code'
  );
  expect(order({ ticket: { ...TICKET, quantity: 2.5 } })).not.toContain(
    'tickets'
  );
});

test('the cancel page asks, says what comes back and posts a plain form', () => {
  const page = html(
    createElement(OrderCancel, {
      ...ORDER,
      booking: BOOKING,
      refund: 'You get $[PRICE] back to how you paid.',
      action: '/order/o1/cancel',
      fields: { token: 't1', 'bad name': 'x' },
      backHref: '/order/o1',
    })
  );
  expect(page).toContain('Cancel this booking?');
  expect(page).toContain('You get $[PRICE] back to how you paid.');
  expect(page).toContain('method="post"');
  expect(page).toContain('action="/order/o1/cancel"');
  expect(page).toContain('name="token"');
  expect(page).not.toContain('bad name');
  expect(page).toContain('Keep my booking');
  expect(noScriptProblems(page)).toEqual([]);
});

test('the move page shows the times, then asks to confirm the new one', () => {
  const pick = html(
    createElement(OrderMove, {
      ...ORDER,
      booking: BOOKING,
      times: createElement('a', { href: '/order/o1/move?slot=s2' }, '4:00 PM'),
      backHref: '/order/o1',
    })
  );
  expect(pick).toContain('data-move-step="pick"');
  expect(pick).toContain('Pick a new time');
  expect(pick).toContain('href="/order/o1/move?slot=s2"');
  expect(pick).not.toContain('<form');
  const confirm = html(
    createElement(OrderMove, {
      ...ORDER,
      booking: BOOKING,
      to: { start: '2027-03-16T16:00', end: '2027-03-16T16:45' },
      action: '/order/o1/move',
      fields: { slot: 's2' },
      pickAgainHref: '/order/o1/move',
    })
  );
  expect(confirm).toContain('data-move-step="confirm"');
  expect(confirm).toContain('New time');
  expect(confirm).toMatch(/Tue, Mar 16, 2027, 12:00\s.*12:45\sPM/);
  expect(confirm).toContain('name="slot"');
  expect(confirm).toContain('Pick another time');
  expect(noScriptProblems(confirm)).toEqual([]);
  const none = html(createElement(OrderMove, { ...ORDER, booking: BOOKING }));
  expect(none).toContain('No other times are open right now.');
});

test('German words', () => {
  const page = order({ booking: BOOKING, labels: WORDS_DE.orderSummary });
  expect(page).toContain('Deine Buchung');
  expect(page).toContain('Bei Mia Lane:');
});

test('given both a booking and a ticket, the booking wins and no ticket code shows', () => {
  const page = renderToStaticMarkup(
    createElement(OrderSummary, {
      title: 'Portfolio review',
      seller: 'Mia Lane',
      booking: { start: '2027-03-15T10:00:00Z', timeZone: 'Europe/Berlin' },
      ticket: { start: '2027-03-15T19:00', code: 'TK-1', quantity: 2 },
    })
  );
  expect(page).toContain('data-order-plan="booking"');
  expect(page).not.toContain('TK-1');
  expect(page).not.toContain('2 tickets');
});
