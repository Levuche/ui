import type { Meta, StoryObj } from '@storybook/react-vite';
import { useRef, useState, type ReactNode } from 'react';
import { expect, waitFor } from 'storybook/test';
import {
  BookingCard,
  CreditPack,
  CourseCard,
  FeaturedPack,
  PackCheckout,
  PackGrid,
  PackRow,
  PricingTable,
  SlotPicker,
  useBlockActions,
  type BlockAction,
  type ItemSell,
} from '../src';
import { onScreen } from './screens';

/*
 * Selling through BuildBase: a block takes `sell`, one of the creator's own
 * items, and the app gives it `buyHref`, the item's buy page on the
 * creator's own address. The press is a plain link there: a creator's page
 * runs no script and says nothing about what it sells. A sold-out item, or
 * one with no buy page, shows words instead of a link.
 */

const PACK: ItemSell = { itemId: 'pack1', variantId: 'std', priceId: 'inr' };
const SESSION: ItemSell = {
  itemId: 'call1',
  variantId: 'session',
  priceId: 'inr',
};

/** A link's address, as written on the page. */
const hrefOf = (link: HTMLElement) => link.getAttribute('href');

const meta = {
  title: 'Blocks/Selling through BuildBase',
  component: PackRow,
  tags: ['autodocs'],
  args: {
    title: 'Weeknight dinners',
    detail: '24 recipes, PDF',
    price: '₹499',
    sell: PACK,
    buyHref: '/buy/b1',
  },
} satisfies Meta<typeof PackRow>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The press is a link to the buy page, never a button. */
export const Row: Story = {
  globals: onScreen('phone'),
  play: async ({ canvas, canvasElement }) => {
    const buy = canvas.getByRole('link', { name: 'Buy' });
    await expect(hrefOf(buy)).toBe('/buy/b1');
    await expect(buy).not.toHaveAttribute('target');
    await expect(canvas.queryByRole('button')).toBeNull();
    await expect(canvasElement.querySelector('[data-sell]')).toBeNull();
    // The price comes from the product, so the page says nothing more.
    await expect(canvas.getByText('₹499')).toBeVisible();
  },
};

/** Sold out: words, not a link. */
export const SoldOut: Story = {
  args: { sellState: 'sold_out' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Sold out')).toBeVisible();
    await expect(canvas.queryByRole('link')).toBeNull();
  },
};

/** Not on sale right now: words, not a link. */
export const NotOnSale: Story = {
  args: { sellState: 'unavailable' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Not on sale right now')).toBeVisible();
    await expect(canvas.queryByRole('link')).toBeNull();
  },
};

/** The creator isn't taking orders for now. */
export const NotTakingOrders: Story = {
  args: { sellState: 'not_taking_orders' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Not taking orders right now')).toBeVisible();
    await expect(canvas.queryByRole('link')).toBeNull();
  },
};

/** No buy page from the app (or one on another site): never a dead press. */
export const NoBuyPage: Story = {
  args: { buyHref: 'https://example.com/checkout' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Not on sale right now')).toBeVisible();
    await expect(canvas.queryByRole('link')).toBeNull();
  },
};

/** The app's own buy control, drawn in the block's place. */
export const OwnControl: Story = {
  args: {
    renderBuy: ({ label, sell, href }) => (
      <a href={href} data-item={sell.itemId}>
        App: {label}
      </a>
    ),
  },
  play: async ({ canvas }) => {
    const own = canvas.getByRole('link', { name: 'App: Buy' });
    await expect(own).toHaveAttribute('data-item', 'pack1');
    await expect(hrefOf(own)).toBe('/buy/b1');
  },
};

/** The featured pack and a grid, each pack with its own buy page. */
export const Packs: Story = {
  globals: onScreen('tablet'),
  render: () => (
    <div className="flex flex-col gap-4">
      <FeaturedPack
        title="The full kitchen"
        price="₹1,499"
        image={null}
        sell={{ ...PACK, itemId: 'bundle1' }}
        buyHref="/buy/b2"
      />
      <PackGrid
        itemLayout="grid"
        perTablet={3}
        perComputer={3}
        packs={[
          {
            title: 'Breads',
            price: '₹299',
            image: null,
            sell: { ...PACK, itemId: 'bread' },
            buyHref: '/buy/b3',
          },
          {
            title: 'Curries',
            price: '₹299',
            image: null,
            sell: { ...PACK, itemId: 'curry' },
            buyHref: '/buy/b4',
            sellState: 'sold_out',
          },
          {
            title: 'Sweets',
            price: '₹299',
            image: null,
            href: 'https://example.com/sweets',
          },
        ]}
      />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(hrefOf(canvas.getByRole('link', { name: /take it/ }))).toBe(
      '/buy/b2'
    );
    const buys = canvas.getAllByRole('link', { name: 'Buy' });
    await expect(buys.map(hrefOf)).toEqual(['/buy/b3']);
    await expect(canvas.getByText('Sold out')).toBeVisible();
    await expect(canvas.getByRole('link', { name: /Sweets/ })).toBeVisible();
  },
};

/** A course keeps its own words; a call on sale says "See times". */
export const CourseAndCall: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <CourseCard
        title="Spice basics"
        price="₹999"
        lessons={12}
        sell={PACK}
        buyHref="/buy/course"
      />
      <BookingCard
        title="1:1 call"
        duration="30 min"
        price="₹1,200"
        sell={SESSION}
        buyHref="/buy/call"
      />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(hrefOf(canvas.getByRole('link', { name: 'See times' }))).toBe(
      '/buy/call'
    );
  },
};

/**
 * One membership item with a monthly and a yearly price (ui#199): the
 * switch moves the link to the yearly price's buy page, with no script.
 */
export const Plans: Story = {
  globals: onScreen('desktop'),
  render: () => (
    <PricingTable
      plans={[
        {
          name: 'Member',
          price: '₹299',
          yearlyPrice: '₹2,999',
          perks: ['Every recipe', 'Monthly live class'],
          sell: {
            itemId: 'member',
            variantId: 'member',
            priceId: 'month',
            recurring: true,
          },
          yearlySell: {
            itemId: 'member',
            variantId: 'member',
            priceId: 'year',
            recurring: true,
          },
          buyHref: '/buy/plans?plan=0',
          yearlyBuyHref: '/buy/plans?plan=0&year=1',
          amount: 29900,
          yearlyAmount: 299900,
          trialLine: 'Free for 7 days',
          renewsLine: 'Renews every month until you cancel',
          yearlyRenewsLine: 'Renews every year until you cancel',
        },
      ]}
    />
  ),
  play: async ({ canvas, userEvent }) => {
    await expect(hrefOf(canvas.getByRole('link', { name: 'Join' }))).toBe(
      '/buy/plans?plan=0'
    );
    await expect(canvas.getByText('Free for 7 days')).toBeVisible();
    // The saving comes from the amounts: 2,999 against 12 × 299.
    await userEvent.click(
      canvas.getByRole('radio', { name: 'Yearly Save 16%' })
    );
    await expect(hrefOf(canvas.getByRole('link', { name: 'Join' }))).toBe(
      '/buy/plans?plan=0&year=1'
    );
    // The monthly trial goes with the monthly price.
    await expect(canvas.queryByText('Free for 7 days')).not.toBeVisible();
    await expect(
      canvas.getByText('Renews every year until you cancel')
    ).toBeVisible();
    // Back with the keyboard: arrow keys move between the radios.
    await userEvent.keyboard('{ArrowLeft}');
    await expect(canvas.getByRole('radio', { name: 'Monthly' })).toBeChecked();
    await expect(hrefOf(canvas.getByRole('link', { name: 'Join' }))).toBe(
      '/buy/plans?plan=0'
    );
  },
};

/** Yearly shown first, and the yearly price sold out while monthly sells. */
export const PlansYearlyFirstOneClosed: Story = {
  globals: onScreen('tablet'),
  render: () => (
    <PricingTable
      defaultPeriod="yearly"
      plans={[
        {
          name: 'Member',
          price: '₹299',
          yearlyPrice: '₹2,999',
          perks: ['Every recipe'],
          sell: { itemId: 'member', variantId: 'member', priceId: 'month' },
          yearlySell: {
            itemId: 'member',
            variantId: 'member',
            priceId: 'year',
          },
          buyHref: '/buy/plans?plan=0',
          yearlyBuyHref: '/buy/plans?plan=0&year=1',
          yearlySellState: 'sold_out',
        },
      ]}
    />
  ),
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('radio', { name: /^Yearly/ })).toBeChecked();
    await expect(canvas.queryByRole('link', { name: 'Join' })).toBeNull();
    await expect(canvas.getByText('Sold out')).toBeVisible();
    await userEvent.click(canvas.getByRole('radio', { name: 'Monthly' }));
    await expect(hrefOf(canvas.getByRole('link', { name: 'Join' }))).toBe(
      '/buy/plans?plan=0'
    );
    await expect(canvas.queryByText('Sold out')).not.toBeVisible();
  },
};

/** A plan with no yearly item sells nothing yearly, not the monthly one. */
export const PlansWithoutYearlyItem: Story = {
  globals: onScreen('desktop'),
  render: () => (
    <PricingTable
      plans={[
        {
          name: 'Member',
          price: '₹299',
          yearlyPrice: '₹2,999',
          perks: ['Every recipe'],
          sell: { itemId: 'member', variantId: 'month', priceId: 'inr' },
          buyHref: '/buy/plans?plan=0',
        },
      ]}
    />
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('radio', { name: /^Yearly/ }));
    await expect(canvas.queryByRole('link', { name: 'Join' })).toBeNull();
  },
};

function App({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [last, setLast] = useState<BlockAction | null>(null);
  useBlockActions(setLast, root);
  return (
    <div ref={root} className="flex flex-col gap-4">
      {children}
      <output aria-label="Last action" className="font-mono text-xs">
        {last ? JSON.stringify({ action: last.action, sell: last.sell }) : ''}
      </output>
    </div>
  );
}

/** The app's own checkout form, which carries the item as a hidden field. */
export const CheckoutConsent: Story = {
  render: () => (
    <App>
      <PackCheckout
        price="₹499"
        sell={PACK}
        onSubmit={(event) => event.preventDefault()}
      />
    </App>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('checkbox'));
    await new Promise((done) => setTimeout(done, 100));
    await expect(canvas.getByLabelText('Last action')).toHaveTextContent('');
    await userEvent.click(canvas.getByRole('button', { name: /take it/ }));
    let parsed: { action: string; sell?: unknown } | null = null;
    await waitFor(() => {
      const text = canvas.getByLabelText('Last action').textContent ?? '';
      expect(text).not.toBe('');
      parsed = JSON.parse(text);
    });
    await expect(parsed).toEqual({ action: 'buy', sell: PACK });
  },
};

/** A credit pack, sold as one of the creator's items. */
export const Credits: Story = {
  render: () => (
    <CreditPack
      credits={500}
      bonus={50}
      price="₹399"
      expires="Credits last a year"
      locale="en"
      sell={{ itemId: 'credits500', variantId: 'std', priceId: 'inr' }}
      buyHref="/buy/credits"
    />
  ),
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('heading', { name: '500 credits' })
    ).toBeVisible();
    await expect(
      hrefOf(canvas.getByRole('link', { name: 'Buy credits' }))
    ).toBe('/buy/credits');
  },
};

const SLOTS = [
  '2026-12-02T04:30:00.000Z',
  '2026-12-02T06:00:00.000Z',
  '2026-12-03T09:30:00.000Z',
];

/** Free times by day; the chosen time goes on the buy link as `slot`. */
export const Slots: Story = {
  globals: onScreen('phone'),
  render: () => (
    <SlotPicker
      title="Book a 1:1 call"
      data={SLOTS}
      timeZone="Asia/Kolkata"
      locale="en-GB"
      sell={SESSION}
      buyHref="/buy/call"
    />
  ),
  play: async ({ canvas, userEvent }) => {
    // Until a time is picked there's nothing to follow.
    await expect(canvas.getByText('Pick a time')).toBeVisible();
    await expect(canvas.queryByRole('link')).toBeNull();
    await userEvent.click(canvas.getByRole('radio', { name: '11:30' }));
    const book = canvas.getByRole('link', { name: 'Book Wed 2 Dec, 11:30' });
    await expect(hrefOf(book)).toBe(
      `/buy/call?slot=${encodeURIComponent('2026-12-02T06:00:00.000Z')}`
    );
    // Another day clears the time, so nothing is booked by surprise.
    await userEvent.click(canvas.getByRole('radio', { name: 'Thu 3 Dec' }));
    await expect(canvas.getByText('Pick a time')).toBeVisible();
    await expect(canvas.queryByRole('link')).toBeNull();
  },
};

/**
 * Times written with any offset come out in time order, and the one picked
 * goes on the link in UTC.
 */
export const SlotsAnyOffset: Story = {
  render: () => (
    <SlotPicker
      data={[
        '2026-12-02T12:00:00+05:30',
        '2026-12-02T06:00:00Z',
        '2026-12-02T10:00:00+0530',
      ]}
      timeZone="Asia/Kolkata"
      locale="en-GB"
      sell={SESSION}
      buyHref="/buy/call?from=page"
    />
  ),
  play: async ({ canvas, userEvent }) => {
    const times = canvas
      .getAllByRole('radio')
      .slice(1)
      .map((radio) => radio.closest('label')?.textContent);
    await expect(times).toEqual(['10:00', '11:30', '12:00']);
    await userEvent.click(canvas.getByRole('radio', { name: '10:00' }));
    // The arrow keys move between times, as one group.
    await userEvent.keyboard('{ArrowRight}');
    await expect(canvas.getByRole('radio', { name: '11:30' })).toBeChecked();
    await userEvent.keyboard('{ArrowLeft}');
    await expect(hrefOf(canvas.getByRole('link', { name: /^Book/ }))).toBe(
      `/buy/call?from=page&slot=${encodeURIComponent('2026-12-02T04:30:00.000Z')}`
    );
  },
};

/** No free times: the block says so. */
export const NoSlots: Story = {
  render: () => (
    <SlotPicker
      data={[]}
      timeZone="Asia/Kolkata"
      sell={SESSION}
      buyHref="/buy/call"
    />
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/No free times right now/)).toBeVisible();
  },
};
