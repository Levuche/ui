import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { ServiceCard } from '../src';
import { expectTapSize } from './expect-tap-size';
import { onScreen } from './screens';

/*
 * A service sold through BuildBase (ui#203): a coaching call, a design
 * review, a custom piece. The app gives the price, packages, delivery time
 * and spots left; the press is a link to the request page, nothing more.
 */

const picture = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 9"><rect width="16" height="9" fill="#1e3a8a"/></svg>'
)}`;

const SELL = { itemId: 'review', variantId: 'review_1', priceId: 'price_1' };

const meta = {
  title: 'Selling/Service card',
  component: ServiceCard,
  tags: ['autodocs'],
  args: {
    title: 'Portfolio review',
    detail: 'I go through your portfolio and send back a recorded walkthrough.',
    image: picture,
    imageAlt: 'A portfolio open on a desk',
    includes: [
      'A 20 minute recorded walkthrough',
      'Written notes on every project',
      'One round of follow-up questions',
    ],
    price: '$80',
    deliveryDays: 5,
    sell: SELL,
    buyHref: '/buy/services/review',
  },
} satisfies Meta<typeof ServiceCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** On sale: what you get, when it arrives, and a Request link. */
export const OnSale: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('What you get')).toBeVisible();
    await expect(canvas.getByText('Delivered within 5 days')).toBeVisible();
    const link = canvas.getByRole('link', { name: /Request/ });
    await expect(link).toHaveAttribute('href', '/buy/services/review');
    await expectTapSize(link, 'request link');
  },
};

/** Packages at different prices: the card says "From" the first one. */
export const Tiers: Story = {
  args: {
    price: undefined,
    tiers: [
      { name: 'One project', price: '$40' },
      { name: 'Whole portfolio', price: '$80' },
      { name: 'Portfolio and a call', price: '$120' },
    ],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Whole portfolio')).toBeVisible();
    await expect(canvas.getByText('From')).toBeVisible();
  },
};

/** A few spots left, at or under the app's number. */
export const FewSlots: Story = {
  args: { slotsLeft: 2, lowSlotsAt: 3, deposit: 'Half now, half on delivery' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Only 2 left')).toBeVisible();
    await expect(canvas.getByText('Half now, half on delivery')).toBeVisible();
  },
};

/** No spots left: the press says so and isn't a link. */
export const SoldOut: Story = {
  args: { sellState: 'sold_out' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('No spots left right now')).toBeVisible();
    await expect(canvas.queryByRole('link')).toBeNull();
  },
};

/** Paused by the creator: service words, not a shop's. */
export const NotTakingRequests: Story = {
  args: { sellState: 'not_taking_orders' },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText('Not taking requests right now')
    ).toBeVisible();
    await expect(canvas.queryByRole('link')).toBeNull();
  },
};

/** No picture and no list: the card still reads well. */
export const NoPicture: Story = {
  args: { image: undefined, includes: [] },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('img')).toBeNull();
    await expect(canvas.queryByText('What you get')).toBeNull();
  },
};

/** Right to left. */
export const RightToLeft: Story = {
  args: { slotsLeft: 1, lowSlotsAt: 3 },
  globals: { direction: 'rtl' },
};

/** At 360 px, long words wrap and nothing spills out of the card. */
export const Narrow: Story = {
  args: {
    title: 'An in-depth review of your whole design portfolio, with notes',
    tiers: [
      { name: 'One project, with written notes only', price: '$40' },
      { name: 'Whole portfolio and a recorded walkthrough', price: '$80' },
    ],
    slotsLeft: 2,
    lowSlotsAt: 3,
  },
  decorators: [
    (Story) => (
      <div style={{ width: 360 }}>
        <Story />
      </div>
    ),
  ],
  globals: onScreen('phone'),
  play: async ({ canvas, canvasElement }) => {
    const card = canvasElement.querySelector<HTMLElement>(
      '[data-block="service-card"]'
    );
    await expect(card).not.toBeNull();
    await expect(card!.scrollWidth).toBeLessThanOrEqual(card!.clientWidth + 1);
    await expectTapSize(
      canvas.getByRole('link', { name: /Request/ }),
      'request link'
    );
  },
};

/** Dark, on a desktop. */
export const Desktop: Story = {
  globals: { ...onScreen('desktop'), theme: 'dark' },
};
