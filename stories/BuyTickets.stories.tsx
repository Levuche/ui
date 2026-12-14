import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { BuySummary, type BuyEvent } from '../src';
import { SAMPLE_PICTURE } from './block-samples';
import { expectTapSize } from './expect-tap-size';
import { onScreen } from './screens';

/*
 * The buy page for tickets (ui#197): the event's date, time and place, a
 * tier and how many (choices and quantity), "N left", and the sold-out and
 * closed states. No script. Made-up event; placeholder prices.
 */

const PRODUCT = {
  title: 'Spring showcase',
  detail: 'An evening of new work, with drinks after',
  image: SAMPLE_PICTURE,
  seller: 'Mia Lane',
  termsHref: '/terms',
  refundHref: '/refunds',
  privacyHref: '/privacy',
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

const TICKETS = { label: 'Tickets', max: 8 };

const SMALL = onScreen('small');

const meta = {
  title: 'Selling/Buyer pages: tickets',
  component: BuySummary,
  args: PRODUCT,
} satisfies Meta<typeof BuySummary>;

export default meta;
type Story = StoryObj<typeof meta>;

/** On sale in person: date, time, place, tiers, how many and what's left. */
export const OnSale: Story = {
  globals: onScreen('desktop'),
  args: { event: IN_PERSON, choices: TIERS, quantity: TICKETS, left: 12 },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvasElement.querySelector('script')).toBeNull();
    await expect(canvas.getByText(/Mon, Mar 15, 2027/)).toBeVisible();
    await expect(canvas.getByText('UTC+1')).toBeVisible();
    await expect(canvas.getByText('Hall 4, Berlin')).toBeVisible();
    await expect(canvas.getByText('12 left')).toBeVisible();
    await expect(
      canvas.getByRole('radio', { name: /Pair.*2 seats/ })
    ).toBeEnabled();
    await expect(
      canvas.getByRole('radio', { name: /Front row/ })
    ).toBeDisabled();
    await expect(
      canvas.getByRole('spinbutton', { name: 'Tickets' })
    ).toBeVisible();
    await expectTapSize(
      canvas.getByRole('button', { name: 'Continue to payment' }),
      'Continue to payment'
    );
  },
};

/** Online: "Online" in place of a venue, and the time where the buyer is. */
export const Online: Story = {
  globals: SMALL,
  args: { event: ONLINE, choices: TIERS, quantity: TICKETS },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('Online')).toBeVisible();
    await expect(canvas.getByText(/^Your time: .*UTC−4$/)).toBeVisible();
    await expect(
      canvasElement.scrollWidth <= canvasElement.clientWidth + 1
    ).toBe(true);
  },
};

/** Free tickets: one tier, no price to pay. */
export const Free: Story = {
  globals: SMALL,
  args: { event: IN_PERSON, price: 'Free', quantity: { max: 4 } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Free')).toBeVisible();
    await expect(canvas.queryByRole('radio')).toBeNull();
  },
};

/** Every ticket gone: the event stays, the form goes. */
export const SoldOut: Story = {
  globals: SMALL,
  args: { event: IN_PERSON, state: 'sold-out' },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText(/^Sold out\./)).toBeVisible();
    await expect(canvas.getByText('Hall 4, Berlin')).toBeVisible();
    await expect(canvasElement.querySelector('form')).toBeNull();
  },
};

/** The event is over: its date and place stay, and nothing can be bought. */
export const Ended: Story = {
  globals: SMALL,
  args: { event: IN_PERSON, state: 'ended' },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('This has already happened.')).toBeVisible();
    await expect(canvas.getByText('Hall 4, Berlin')).toBeVisible();
    await expect(canvasElement.querySelector('form')).toBeNull();
  },
};

/** Long names on a phone wrap without scrolling sideways. */
export const OnAPhone: Story = {
  globals: SMALL,
  args: {
    title: 'An unusually long evening of readings, songs and conversation',
    event: {
      ...IN_PERSON,
      venue: 'The Old Grain Exchange and Community Workshop Building',
      city: 'Kaiserslautern-Hohenecken',
    },
    choices: TIERS,
    quantity: TICKETS,
    left: 3,
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('3 left')).toBeVisible();
    await expect(
      canvasElement.scrollWidth <= canvasElement.clientWidth + 1
    ).toBe(true);
  },
};
