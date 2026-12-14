import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { BuySummary, BuyTimes, type BuySlot } from '../src';
import { expectTapSize } from './expect-tap-size';
import { onScreen } from './screens';

/*
 * Picking a time on the buy page (ui#194). The buy page runs no script:
 * days and times are links the app builds (`?day=`, `?slot=`), the zone is
 * a plain GET form (`?tz=`), and Earlier and Later dates move `?from=`.
 * The slots here are examples; the app reads real ones from BuildBase.
 */

const MIN = 60_000;
const DAY = 24 * 60 * MIN;
// Fixed dates so every run draws the same days.
const FIRST = Date.UTC(2026, 2, 10, 4, 30);

const slot = (at: number, minutes = 30): BuySlot => ({
  start: new Date(at).toISOString(),
  end: new Date(at + minutes * MIN).toISOString(),
  remaining: 1,
});

/** Three days, three times a day, starting at 04:30 UTC. */
const SLOTS: BuySlot[] = [0, 1, 2].flatMap((d) =>
  [0, 5, 10].map((h) => slot(FIRST + d * DAY + h * 60 * MIN))
);

const LINKS = {
  dayHref: (day: string) => `/buy/b1?day=${day}`,
  slotHref: (start: string) => `/buy/b1?slot=${encodeURIComponent(start)}`,
  zoneAction: '/buy/b1',
  earlierHref: '/buy/b1?from=2026-03-03',
  laterHref: '/buy/b1?from=2026-03-17',
  zones: [
    'Asia/Kolkata',
    'Europe/London',
    'America/Los_Angeles',
    'America/Argentina/Buenos_Aires',
    'Pacific/Port_Moresby',
  ],
};

const SMALL = onScreen('small');

const meta = {
  title: 'Selling/Buy page times',
  component: BuyTimes,
  args: {
    slots: SLOTS,
    zone: 'Asia/Kolkata',
    creatorZone: 'Europe/London',
    locale: 'en-US',
    ...LINKS,
  },
} satisfies Meta<typeof BuyTimes>;

export default meta;
type Story = StoryObj<typeof meta>;

/** No script, nothing off the side, every choice big enough to tap. */
async function expectPlainAndFits(root: HTMLElement) {
  await expect(root.querySelector('script')).toBeNull();
  for (const link of root.querySelectorAll('a'))
    await expectTapSize(link, link.textContent ?? 'link');
  await expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth);
}

/** The buyer in India, the creator in London: both times on each. */
export const Pick: Story = {
  globals: SMALL,
  play: async ({ canvas, canvasElement }) => {
    await expectPlainAndFits(canvasElement);
    await expect(
      canvas.getByRole('heading', { name: 'Pick a time' })
    ).toBeVisible();
    const days = canvas.getByRole('navigation', { name: 'Days' });
    await expect(days.querySelectorAll('a')).toHaveLength(3);
    await expect(days.querySelector('[aria-current="date"]')).toHaveAttribute(
      'href',
      '/buy/b1?day=2026-03-10'
    );
    const first = canvas.getByRole('link', { name: /10:00 AM/ });
    await expect(first).toHaveAttribute(
      'href',
      `/buy/b1?slot=${encodeURIComponent(new Date(FIRST).toISOString())}`
    );
    await expect(first).toHaveTextContent('4:30 AM in London');
    await expect(canvas.getByText('Times are in Kolkata time.')).toBeVisible();
    const zone = canvas.getByRole('combobox', { name: 'Time zone' });
    await expect(zone).toHaveValue('Asia/Kolkata');
    await expect(zone.closest('form')).toHaveAttribute('method', 'get');
    await expect(
      canvas.getByRole('button', { name: 'Show times' })
    ).toBeVisible();
    await expect(
      canvas.getByRole('link', { name: /Later dates/ })
    ).toHaveAttribute('href', '/buy/b1?from=2026-03-17');
  },
};

/** A day and a time picked, on a tablet. */
export const Chosen: Story = {
  globals: onScreen('tablet'),
  args: {
    day: '2026-03-11',
    slot: new Date(FIRST + DAY + 5 * 60 * MIN).toISOString(),
  },
  play: async ({ canvasElement }) => {
    await expectPlainAndFits(canvasElement);
    await expect(
      canvasElement.querySelector('[aria-current="date"]')
    ).toHaveTextContent('Wed, Mar 11');
    await expect(
      canvasElement.querySelectorAll('[aria-current="true"]')
    ).toHaveLength(1);
  },
};

/** The buyer in the creator's own zone: one time each, on a computer. */
export const SameZoneDesktop: Story = {
  globals: { ...onScreen('desktop'), theme: 'dark' },
  args: { zone: 'Europe/London' },
  play: async ({ canvas, canvasElement }) => {
    await expectPlainAndFits(canvasElement);
    await expect(canvas.queryByText(/in London$/)).toBeNull();
  },
};

/** No free times on these dates: words, and Later dates still there. */
export const NoneOnTheseDates: Story = {
  globals: SMALL,
  args: { slots: [] },
  play: async ({ canvas, canvasElement }) => {
    await expectPlainAndFits(canvasElement);
    await expect(
      canvas.getByText('No free times on these dates.')
    ).toBeVisible();
    await expect(
      canvas.getByRole('link', { name: /Later dates/ })
    ).toBeVisible();
  },
};

/** Long zone names in the list and beside each time, on the narrowest phone. */
export const LongZoneNames: Story = {
  globals: SMALL,
  args: {
    zone: 'America/Argentina/Buenos_Aires',
    creatorZone: 'Pacific/Port_Moresby',
  },
  play: async ({ canvas, canvasElement }) => {
    await expectPlainAndFits(canvasElement);
    await expect(
      canvas.getByText('Times are in Buenos Aires time.')
    ).toBeVisible();
    await expect(
      canvas.getAllByText(/in Port Moresby$/).length
    ).toBeGreaterThan(0);
  },
};

/** Right to left on a phone: the same links, mirrored. */
export const RightToLeft: Story = {
  globals: { ...SMALL, direction: 'rtl' },
  play: async ({ canvasElement }) => {
    await expectPlainAndFits(canvasElement);
    const section = canvasElement.querySelector('[data-buy-times]')!;
    await expect(getComputedStyle(section).direction).toBe('rtl');
  },
};

/**
 * The buy page after a time is picked: the time in both zones, its length
 * and Change time, with the time sent along as `slot`.
 */
export const BookedOnBuyPage: Story = {
  globals: SMALL,
  render: () => (
    <BuySummary
      title="Strategy call"
      // Example price only.
      price="$[PRICE]"
      seller="Desi Origins"
      termsHref="/terms"
      refundHref="/refunds"
      action="/buy/b1"
      backHref="/"
      locale="en-US"
      booking={{
        start: new Date(FIRST).toISOString(),
        end: new Date(FIRST + 30 * MIN).toISOString(),
        zone: 'Asia/Kolkata',
        creatorZone: 'Europe/London',
        changeHref: '/buy/b1?day=2026-03-10',
      }}
    />
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(canvasElement.querySelector('script')).toBeNull();
    await expect(
      canvas.getByRole('heading', { name: 'Your time' })
    ).toBeVisible();
    await expect(canvas.getByText(/Tuesday, March 10/)).toBeVisible();
    await expect(canvas.getByText(/in London$/)).toBeVisible();
    await expect(canvas.getByText('30 min')).toBeVisible();
    const change = canvas.getByRole('link', { name: 'Change time' });
    await expect(change).toHaveAttribute('href', '/buy/b1?day=2026-03-10');
    await expectTapSize(change, 'Change time');
    await expect(
      canvasElement.querySelector('input[type="hidden"][name="slot"]')
    ).toHaveValue(new Date(FIRST).toISOString());
    await expect(canvasElement.scrollWidth).toBeLessThanOrEqual(
      canvasElement.clientWidth
    );
  },
};
