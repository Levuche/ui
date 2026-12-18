import type { Meta, StoryObj } from '@storybook/react-vite';
import type { FormEvent } from 'react';
import { expect, fn } from 'storybook/test';
import {
  BuyButton,
  FeaturedPack,
  PackCheckout,
  PackGrid,
  PackRow,
  payWhatYouWantPrice,
  type ItemSell,
} from '../src';
import { expectTapSize } from './expect-tap-size';
import { onScreen } from './screens';

const meta = {
  title: 'Blocks/Selling',
  component: PackCheckout,
  tags: ['autodocs'],
  args: {
    price: '$12',
    onSubmit: fn((event: FormEvent<HTMLFormElement>) => event.preventDefault()),
  },
} satisfies Meta<typeof PackCheckout>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Checkout only goes ahead once the buyer ticks the consent box. */
export const Checkout: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const buy = canvas.getByRole('button', { name: 'I’ll take it, $12' });
    await expectTapSize(buy, 'buy button');
    await userEvent.click(buy);
    await expect(args.onSubmit).not.toHaveBeenCalled();
    await userEvent.click(
      canvas.getByRole('checkbox', { name: /14-day right to cancel/ })
    );
    await userEvent.click(buy);
    await expect(args.onSubmit).toHaveBeenCalledOnce();
  },
};

export const CustomLabel: Story = {
  args: { buttonLabel: 'Get the pack' },
};

export const Featured: StoryObj<typeof FeaturedPack> = {
  render: () => (
    <FeaturedPack
      title="Origins reel pack"
      detail="100 prompts, a guide and 12 templates"
      price="$12"
    />
  ),
};

export const Row: StoryObj<typeof PackRow> = {
  render: () => (
    <PackRow title="Prompt starter kit" detail="50 prompts" price="$7" />
  ),
};

export const Grid: StoryObj<typeof PackGrid> = {
  render: () => (
    <PackGrid
      packs={[
        { title: 'Starter kit', price: '$7' },
        { title: 'Caption playbook', price: '$5' },
      ]}
    />
  ),
};

export const Buy: StoryObj<typeof BuyButton> = {
  render: () => <BuyButton>Buy, $7</BuyButton>,
};

/** An old price shows what the visitor saves, in words a creator can change. */
export const WhatYouSave: StoryObj<typeof FeaturedPack> = {
  render: () => (
    <div className="flex flex-col gap-4">
      <FeaturedPack
        title="Origins reel pack"
        detail="100 prompts, a guide and 12 templates"
        price="$12"
        was="$20"
      />
      <PackRow
        title="Prompt starter kit"
        detail="50 prompts"
        price="₹1,499"
        was="₹2,499"
        saveLabel="{amount} off"
      />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Save $8')).toBeVisible();
    await expect(canvas.getByText('₹1,000 off')).toBeVisible();
  },
};

/**
 * In a narrow card, as half a phone's width, the button goes under the
 * price with its words whole. On one line it was squeezed until "I'll take
 * it" broke one letter a line (app#1039).
 */
export const NarrowCard: StoryObj<typeof FeaturedPack> = {
  render: () => (
    <div style={{ width: 200 }}>
      <FeaturedPack
        title="Origins reel pack"
        price="$12.00"
        was="$20.00"
        href="https://example.com/checkout"
      />
    </div>
  ),
  play: async ({ canvas }) => {
    const words = canvas.getByText('I’ll take it');
    const price = canvas.getByText('$12.00');
    // Under the price, not beside it...
    await expect(words.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      Math.floor(price.getBoundingClientRect().bottom)
    );
    // ...and on one line.
    const lines = Math.round(
      words.getBoundingClientRect().height /
        parseFloat(getComputedStyle(words).lineHeight)
    );
    await expect(lines).toBe(1);
  },
};

/**
 * Sold on another site: the button links to that checkout, and a service
 * shows how long it takes beside a price written as the creator likes.
 */
export const OutsideCheckout: StoryObj<typeof FeaturedPack> = {
  render: () => (
    <div className="flex flex-col gap-4">
      <FeaturedPack
        title="Pottery workshop"
        detail="Throw two bowls and a cup on the wheel"
        duration="4.5 h"
        price="from 159 €"
        href="https://shop.example.com/checkout/pottery"
        buttonLabel="Buy now"
      />
      <PackRow
        title="Portrait session"
        detail="In the studio, with ten edited photos"
        duration="1.5 h"
        price="90 €"
        href="https://shop.example.com/portrait"
      />
    </div>
  ),
  play: async ({ canvas }) => {
    const buy = canvas.getByRole('link', { name: 'Buy now' });
    await expect(buy).toHaveAttribute(
      'href',
      'https://shop.example.com/checkout/pottery'
    );
    // Another site, so it opens in a new tab.
    await expect(buy).toHaveAttribute('target', '_blank');
    await expectTapSize(buy, 'Buy now');
    await expect(canvas.getByText('4.5 h')).toBeVisible();
    await expect(canvas.getByText('from 159 €')).toBeVisible();
    await expect(canvas.getByText('1.5 h')).toBeVisible();
  },
};

/** Without a checkout link or a product, the button stays a plain label. */
export const NoCheckoutYet: StoryObj<typeof FeaturedPack> = {
  render: () => (
    <FeaturedPack
      title="Origins reel pack"
      detail="100 prompts, a guide and 12 templates"
      price="$12"
    />
  ),
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('link')).toBeNull();
    await expect(canvas.queryByRole('button')).toBeNull();
    await expect(canvas.getByText('I’ll take it')).toBeVisible();
  },
};

const item = (itemId: string): ItemSell => ({
  itemId,
  variantId: 'v1',
  priceId: 'p1',
});

/**
 * A grid that sells: each product links to its own buy page, and one sold
 * out and one off sale say so instead of a link. Shown at 320 px.
 */
export const GridThatSells: StoryObj<typeof PackGrid> = {
  globals: onScreen('small'),
  render: () => (
    <PackGrid
      buttonLabel="Buy"
      packs={[
        {
          title: 'Starter kit with every caption template',
          price: '$7',
          sell: item('kit'),
          buyHref: '/buy/b3/kit',
        },
        {
          title: 'Caption playbook',
          price: '$5',
          was: '$9',
          sell: item('play'),
          buyHref: '/buy/b3/play',
        },
        {
          title: 'Presets',
          price: '$9',
          sell: item('pre'),
          sellState: 'sold_out',
          buyHref: '/buy/b3/pre',
        },
        {
          title: 'Lighting guide',
          price: '$3',
          sell: item('gui'),
          sellState: 'unavailable',
          buyHref: '/buy/b3/gui',
        },
      ]}
    />
  ),
  play: async ({ canvas, canvasElement }) => {
    const links = canvas.getAllByRole('link', { name: 'Buy' });
    await expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/buy/b3/kit',
      '/buy/b3/play',
    ]);
    for (const link of links) await expectTapSize(link, 'Buy');
    await expect(canvas.getByText('Sold out')).toBeVisible();
    await expect(canvas.getByText('Not on sale right now')).toBeVisible();
    await expect(canvasElement.querySelector('form')).toBeNull();
    await expect(canvasElement.querySelector('[data-sell]')).toBeNull();
    // Nothing spills past a 320 px screen.
    const grid = canvasElement.querySelector('[data-block="pack-grid"]');
    await expect(grid).not.toBeNull();
    await expect(grid!.scrollWidth).toBeLessThanOrEqual(grid!.clientWidth + 1);
  },
};

/** The same grid in dark mode. */
export const GridThatSellsDark: StoryObj<typeof PackGrid> = {
  ...GridThatSells,
  globals: { ...onScreen('small'), theme: 'dark' },
};

/** The same grid right to left. */
export const GridThatSellsRightToLeft: StoryObj<typeof PackGrid> = {
  ...GridThatSells,
  globals: { ...onScreen('small'), direction: 'rtl' },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getAllByRole('link', { name: 'Buy' })).toHaveLength(2);
    const grid = canvasElement.querySelector('[data-block="pack-grid"]');
    await expect(getComputedStyle(grid!).direction).toBe('rtl');
  },
};

/**
 * Pay what you want: the app writes the price line with the page's words,
 * "{suggested} or more" or "From {minimum}".
 */
export const PayWhatYouWant: StoryObj<typeof FeaturedPack> = {
  render: () => (
    <div className="flex flex-col gap-4">
      <FeaturedPack
        title="Origins reel pack"
        detail="100 prompts, a guide and 12 templates"
        price={payWhatYouWantPrice({ minimum: '$5', suggested: '$12' }) ?? ''}
        sell={item('reel')}
        buyHref="/buy/b1"
      />
      <PackRow
        title="Prompt starter kit"
        detail="50 prompts"
        price={payWhatYouWantPrice({ minimum: '₹499' }) ?? ''}
        sell={item('kit')}
        buyHref="/buy/b2"
      />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('$12 or more')).toBeVisible();
    await expect(canvas.getByText('From ₹499')).toBeVisible();
    await expect(
      canvas.getByRole('link', { name: 'I’ll take it' })
    ).toHaveAttribute('href', '/buy/b1');
    await expect(canvas.getByRole('link', { name: 'Buy' })).toHaveAttribute(
      'href',
      '/buy/b2'
    );
  },
};
