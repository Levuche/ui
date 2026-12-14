import type { Meta, StoryObj } from '@storybook/react-vite';
import type { FormEvent } from 'react';
import { expect, fn } from 'storybook/test';
import { TipJar, TipJarForm } from '../src';
import { expectTapSize } from './expect-tap-size';
import { onScreen } from './screens';

const meta = {
  title: 'Blocks/Tip jar',
  component: TipJar,
  tags: ['autodocs'],
  args: {
    detail: 'Every tip pays for one more story.',
  },
} satisfies Meta<typeof TipJar>;

export default meta;
type Story = StoryObj<typeof meta>;

const sent = fn((event: FormEvent<HTMLFormElement>) => {
  event.preventDefault();
});

/**
 * TipJarForm, for a page of the app's own that runs a script: pick an
 * amount or type another; the button says what will be sent.
 */
export const Tip: StoryObj<typeof TipJarForm> = {
  render: (args) => <TipJarForm {...args} onSubmit={sent} />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Tip $5' });
    await expectTapSize(button, 'tip button');
    await userEvent.click(canvas.getByRole('radio', { name: '$10' }));
    await expect(canvas.getByRole('radio', { name: '$10' })).toBeChecked();
    await userEvent.type(
      canvas.getByRole('spinbutton', { name: 'Other amount' }),
      '25'
    );
    await expect(canvas.getByRole('radio', { name: '$10' })).not.toBeChecked();
    const form = canvasElement.querySelector('form');
    await expect(form && new FormData(form).getAll('amount')).toEqual(['25']);
    await userEvent.click(canvas.getByRole('button', { name: 'Tip $25' }));
    await expect(sent).toHaveBeenCalledOnce();
  },
};

/** A page saved before the currency came from the product, in the editor. */
export const Euros: Story = {
  args: { currency: '€', amounts: [2, 4, 8], title: 'Buy me a chai' },
};

/*
 * On a creator's page (ui#191): no script and no form. Each amount is a
 * plain link to the item's buy page, where the fan confirms it or types
 * their own. The amounts are in the product's minor units.
 */

const SMALL = onScreen('small');

/** Checks a tip jar drawn as links: where they go, their size, no form. */
async function expectLinks(
  canvasElement: HTMLElement,
  hrefs: string[],
  names: string[]
) {
  const block = canvasElement.querySelector<HTMLElement>(
    '[data-block="tip-jar"]'
  );
  await expect(block).not.toBeNull();
  const links = [...block!.querySelectorAll('a')];
  await expect(links.map((link) => link.getAttribute('href'))).toEqual(hrefs);
  for (const [i, name] of names.entries())
    await expect(links[i].textContent?.replace(/\s+/g, ' ').trim()).toBe(name);
  for (const link of links) await expectTapSize(link, 'tip link');
  await expect(block!.querySelector('form, button, input')).toBeNull();
  // Nothing spills past the screen.
  await expect(block!.scrollWidth).toBeLessThanOrEqual(block!.clientWidth + 1);
}

/** Dollars on a small phone: three amounts and "Other amount". */
export const OnACreatorsPage: Story = {
  globals: SMALL,
  args: { buyHref: '/buy/b4', currencyCode: 'USD' },
  play: async ({ canvasElement }) => {
    await expectLinks(
      canvasElement,
      [
        '/buy/b4?amount=300',
        '/buy/b4?amount=500',
        '/buy/b4?amount=1000',
        '/buy/b4',
      ],
      ['Tip $3', 'Tip $5', 'Tip $10', 'Other amount']
    );
  },
};

/** Euros, written the German way. */
export const EurosOnACreatorsPage: Story = {
  globals: SMALL,
  args: {
    title: 'Kauf mir einen Kaffee',
    buyHref: '/buy/b4',
    currencyCode: 'EUR',
    locale: 'de-DE',
    amounts: [200, 450, 1000],
  },
  play: async ({ canvasElement }) => {
    await expectLinks(
      canvasElement,
      [
        '/buy/b4?amount=200',
        '/buy/b4?amount=450',
        '/buy/b4?amount=1000',
        '/buy/b4',
      ],
      ['Tip 2 €', 'Tip 4,50 €', 'Tip 10 €']
    );
  },
};

/** Rupees, with Indian grouping. */
export const RupeesOnACreatorsPage: Story = {
  globals: SMALL,
  args: {
    title: 'Buy me a chai',
    buyHref: '/buy/b4',
    currencyCode: 'INR',
    locale: 'en-IN',
    amounts: [4900, 9900, 150000],
  },
  play: async ({ canvasElement }) => {
    await expectLinks(
      canvasElement,
      [
        '/buy/b4?amount=4900',
        '/buy/b4?amount=9900',
        '/buy/b4?amount=150000',
        '/buy/b4',
      ],
      ['Tip ₹49', 'Tip ₹99', 'Tip ₹1,500']
    );
  },
};

/** Yen has no minor digits: 500 is ¥500, not ¥5. */
export const YenOnACreatorsPage: Story = {
  globals: SMALL,
  args: {
    buyHref: '/buy/b4',
    currencyCode: 'JPY',
    amounts: [300, 500, 1000],
  },
  play: async ({ canvasElement }) => {
    await expectLinks(
      canvasElement,
      [
        '/buy/b4?amount=300',
        '/buy/b4?amount=500',
        '/buy/b4?amount=1000',
        '/buy/b4',
      ],
      ['Tip ¥300', 'Tip ¥500', 'Tip ¥1,000']
    );
  },
};

/** Sold out: one label in place of the amounts, and no link. */
export const SoldOut: Story = {
  globals: SMALL,
  args: { buyHref: '/buy/b4', currencyCode: 'USD', sellState: 'sold_out' },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('Sold out')).toBeVisible();
    await expect(canvasElement.querySelector('a, form')).toBeNull();
  },
};

/** Not taking orders: the same, in its own words. */
export const NotTakingOrders: Story = {
  globals: SMALL,
  args: {
    buyHref: '/buy/b4',
    currencyCode: 'USD',
    sellState: 'not_taking_orders',
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('Not taking orders right now')).toBeVisible();
    await expect(canvasElement.querySelector('a, form')).toBeNull();
  },
};

/** On a creator's page, in dark mode. */
export const OnACreatorsPageDark: Story = {
  ...OnACreatorsPage,
  globals: { ...SMALL, theme: 'dark' },
};

/** On a creator's page, right to left. */
export const OnACreatorsPageRightToLeft: Story = {
  globals: { ...SMALL, direction: 'rtl' },
  args: { buyHref: '/buy/b4', currencyCode: 'USD' },
  play: async ({ canvasElement }) => {
    const block = canvasElement.querySelector('[data-block="tip-jar"]');
    await expect(getComputedStyle(block!).direction).toBe('rtl');
    await expect(block!.querySelectorAll('a')).toHaveLength(4);
    await expect(block!.querySelector('form')).toBeNull();
  },
};

/** A long title and long amounts wrap on a small phone. */
export const LongWords: Story = {
  globals: SMALL,
  args: {
    title: 'Help keep the weekly origin stories free for everyone who reads',
    detail:
      'Every tip pays for one more story, the photos in it and the trips to find them.',
    buyHref: '/buy/b4',
    currencyCode: 'IDR',
    locale: 'id-ID',
    amounts: [2500000, 5000000, 10000000],
  },
  play: async ({ canvasElement }) => {
    const block = canvasElement.querySelector<HTMLElement>(
      '[data-block="tip-jar"]'
    );
    await expect(block!.querySelectorAll('a')).toHaveLength(4);
    await expect(block!.scrollWidth).toBeLessThanOrEqual(
      block!.clientWidth + 1
    );
  },
};
