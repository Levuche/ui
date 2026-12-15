import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import {
  OrderCancel,
  OrderMove,
  OrderSummary,
  type OrderBooking,
  type OrderTicket,
} from '../src';
import { SAMPLE_PICTURE } from './block-samples';
import { expectTapSize } from './expect-tap-size';
import { onScreen } from './screens';

/*
 * The order page for a booking (ui#195) and an event ticket (ui#198), and
 * the pages that cancel or move a booking. No script: every action is a
 * link or a plain form. Made-up people, links and codes; placeholder prices.
 */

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

const BOOKED = {
  title: 'Portfolio review',
  image: SAMPLE_PICTURE,
  seller: 'Mia Lane',
  price: '$[PRICE]',
  backHref: '/',
  booking: BOOKING,
};

const TICKETED = {
  title: 'Spring showcase',
  image: SAMPLE_PICTURE,
  seller: 'Mia Lane',
  price: '$[PRICE]',
  backHref: '/',
  // The meta's booking would win over the ticket, so it's cleared here.
  booking: undefined,
  ticket: TICKET,
};

const SMALL = onScreen('small');

const meta = {
  title: 'Selling/Buyer pages: bookings and tickets',
  component: OrderSummary,
  args: BOOKED,
} satisfies Meta<typeof OrderSummary>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A paid call: both zones, length, join, calendar, rule, Move and Cancel. */
export const BookingConfirmed: Story = {
  globals: onScreen('desktop'),
  play: async ({ canvas, canvasElement }) => {
    await expect(canvasElement.querySelector('script')).toBeNull();
    await expect(canvas.getByText(/^Mia Lane’s time:/)).toBeVisible();
    await expect(canvas.getByText('45 minutes')).toBeVisible();
    const join = canvas.getByRole('link', { name: 'Join online' });
    await expect(join).toHaveAttribute('href', 'https://meet.example.com/abc');
    await expectTapSize(join, 'Join online');
    await expect(canvas.getByText('Add to calendar')).toBeVisible();
    await expect(
      canvas.getByRole('link', { name: 'Move booking' })
    ).toHaveAttribute('href', '/order/o1/move');
    await expect(
      canvas.getByRole('link', { name: 'Cancel booking' })
    ).toHaveAttribute('href', '/order/o1/cancel');
  },
};

/** Moved to a new time. */
export const BookingMoved: Story = {
  globals: SMALL,
  args: { booking: { ...BOOKING, moved: true } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Moved to a new time.')).toBeVisible();
  },
};

/**
 * The app took one more booking than seats allowed (overbooked): the buyer
 * sees an ordinary confirmed booking; sorting it out is the creator's.
 */
export const BookingOverbookedHidden: Story = {
  globals: SMALL,
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('Thanks for your order')).toBeVisible();
    await expect(canvasElement.textContent).not.toMatch(/overbook|full/i);
  },
};

/** A free call in person: no price, no join link. */
export const BookingFree: Story = {
  globals: SMALL,
  args: {
    price: undefined,
    booking: {
      ...BOOKING,
      online: false,
      joinHref: undefined,
      venue: 'Studio 2',
      city: 'Leeds',
      buyerTimeZone: 'Europe/London',
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Studio 2, Leeds')).toBeVisible();
    await expect(
      canvas.queryByRole('link', { name: 'Join online' })
    ).toBeNull();
    await expect(canvas.queryByText(/’s time:/)).toBeNull();
  },
};

/** Cancelled with nothing back, refunded, and over: when and where only. */
export const BookingClosed: Story = {
  globals: SMALL,
  render: (args) => (
    <div className="flex flex-col gap-10">
      <OrderSummary {...args} state="cancelled" />
      <OrderSummary {...args} state="refunded" />
      <OrderSummary {...args} booking={{ ...BOOKING, over: true }} />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('This order was cancelled')).toBeVisible();
    await expect(canvas.getByText('This order was refunded')).toBeVisible();
    await expect(canvas.getByText('This has already happened.')).toBeVisible();
    await expect(
      canvas.queryByRole('link', { name: 'Join online' })
    ).toBeNull();
    await expect(
      canvas.queryByRole('link', { name: /Move|Cancel/ })
    ).toBeNull();
  },
};

/** A paid ticket on a phone: the QR code is big enough to scan. */
export const TicketPaid: Story = {
  globals: SMALL,
  args: TICKETED,
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('Your tickets')).toBeVisible();
    await expect(canvas.getByText('Hall 4, Berlin')).toBeVisible();
    const qr = canvas.getByRole('img', {
      name: 'QR code for ticket TK-2027-0042',
    });
    await expect(qr.getBoundingClientRect().width).toBeGreaterThanOrEqual(200);
    await expect(canvas.getByText('TK-2027-0042')).toBeVisible();
    await expect(
      canvasElement.scrollWidth <= canvasElement.clientWidth + 1
    ).toBe(true);
  },
};

/** A free online ticket: both zones and a join link. */
export const TicketFreeOnline: Story = {
  globals: { ...SMALL, theme: 'dark' },
  args: {
    ...TICKETED,
    price: undefined,
    ticket: {
      ...TICKET,
      quantity: 1,
      online: true,
      buyerTimeZone: 'Asia/Kolkata',
      joinHref: 'https://stream.example.com/s',
      code: undefined,
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/^Your time:/)).toBeVisible();
    await expect(
      canvas.getByRole('link', { name: 'Join online' })
    ).toBeVisible();
  },
};

/** Cancelled, refunded and over: no code to show. */
export const TicketClosed: Story = {
  globals: SMALL,
  args: TICKETED,
  render: (args) => (
    <div className="flex flex-col gap-10">
      <OrderSummary {...args} state="cancelled" />
      <OrderSummary {...args} state="refunded" />
      <OrderSummary {...args} ticket={{ ...TICKET, over: true }} />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('img', { name: /QR code/ })).toBeNull();
    await expect(canvas.getByText('This has already happened.')).toBeVisible();
  },
};

/** The page that asks before cancelling. */
export const CancelBooking: Story = {
  globals: SMALL,
  render: () => (
    <OrderCancel
      title="Portfolio review"
      seller="Mia Lane"
      booking={BOOKING}
      refund="You get $[PRICE] back to how you paid."
      action="/order/o1/cancel"
      backHref="/order/o1"
    />
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Cancel this booking?')).toBeVisible();
    const button = canvas.getByRole('button', { name: 'Cancel booking' });
    await expect(button.closest('form')).toHaveAttribute('method', 'post');
    await expectTapSize(button, 'Cancel booking');
    await expect(
      canvas.getByRole('link', { name: /Keep my booking/ })
    ).toBeVisible();
  },
};

/**
 * Moving a booking: the times come from the buy page's time list (ui#194);
 * plain links stand in for it here.
 */
export const MoveBooking: Story = {
  globals: SMALL,
  render: () => (
    <div className="flex flex-col gap-10">
      <OrderMove
        title="Portfolio review"
        seller="Mia Lane"
        booking={BOOKING}
        times={
          <ul className="m-0 flex list-none gap-2 p-0">
            <li>
              <a href="/order/o1/move?slot=s1">Tue 10:00 AM</a>
            </li>
            <li>
              <a href="/order/o1/move?slot=s2">Tue 12:00 PM</a>
            </li>
          </ul>
        }
        backHref="/order/o1"
      />
      <OrderMove
        title="Portfolio review"
        seller="Mia Lane"
        booking={BOOKING}
        to={{ start: '2027-03-16T16:00', end: '2027-03-16T16:45' }}
        action="/order/o1/move"
        fields={{ slot: 's2' }}
        pickAgainHref="/order/o1/move"
        backHref="/order/o1"
      />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Pick a new time')).toBeVisible();
    await expect(canvas.getByText('New time')).toBeVisible();
    await expect(
      canvas.getByRole('button', { name: 'Move booking' }).closest('form')
    ).toHaveAttribute('action', '/order/o1/move');
  },
};
