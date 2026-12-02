import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import {
  BuyLink,
  BuySummary,
  OrderSummary,
  SaleSplit,
  type PageLanguage,
  type SellState,
} from '../src';
import { SAMPLE_PICTURE } from './block-samples';
import { LANGUAGES } from './languages';
import { onScreen } from './screens';

/*
 * What a buyer sees around a sale, on the creator's own address: the buy
 * link on the page, the buy page (/buy/<section>) and the order page
 * (/order/<order>). None of them runs a script. Every state, on the
 * narrowest phone, light and dark, and in each page language.
 *
 * The prices and fee numbers here are examples for the stories only: the
 * app passes the real ones (kit's feeSplit for the split).
 */

const SELLER = 'Desi Origins';

/** An example product and its seller, as the app would pass them. */
const PRODUCT = {
  title: 'Weeknight dinners',
  detail: '24 recipes, PDF',
  image: SAMPLE_PICTURE,
  // Example price only.
  price: '$9',
  seller: SELLER,
  termsHref: '/terms',
  refundHref: '/refunds',
  privacyHref: '/privacy',
  refundText:
    'Ask within **14 days** if a file doesn’t open, and you get your money back.',
  smallPrint:
    'Payments are handled on a secure payment page. Levuche runs this page for the seller.',
  action: '/buy/b1',
  backHref: '/',
  retryHref: '/buy/b1',
};

/** No script anywhere in the story. */
async function expectNoScript(root: HTMLElement) {
  await expect(root.querySelector('script')).toBeNull();
  await expect(root.querySelector('[data-sell]')).toBeNull();
}

const SMALL = onScreen('small');
const DARK = { ...SMALL, theme: 'dark' };

const meta = {
  title: 'Selling/Buyer pages',
  component: BuySummary,
  args: PRODUCT,
} satisfies Meta<typeof BuySummary>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The buy page: the product, "Sold by", the terms, name and email. */
export const Buy: Story = {
  globals: SMALL,
  play: async ({ canvas, canvasElement }) => {
    await expectNoScript(canvasElement);
    await expect(
      canvas.getByRole('heading', { level: 1, name: 'Weeknight dinners' })
    ).toBeVisible();
    await expect(canvas.getByText(`Sold by ${SELLER}`)).toBeVisible();
    await expect(canvas.getByRole('link', { name: 'Terms' })).toHaveAttribute(
      'href',
      '/terms'
    );
    await expect(
      canvas.getByRole('link', { name: 'Refund policy' })
    ).toHaveAttribute('href', '/refunds');
    await expect(
      canvas.getByRole('link', { name: 'Privacy policy' })
    ).toHaveAttribute('href', '/privacy');
    await expect(
      canvas.getByRole('heading', { level: 2, name: 'Refunds' })
    ).toBeVisible();
    const name = canvas.getByRole('textbox', { name: 'Your name' });
    await expect(name).toHaveAttribute('autocomplete', 'name');
    await expect(name).toBeRequired();
    const email = canvas.getByRole('textbox', { name: 'Your email' });
    await expect(email).toHaveAttribute('type', 'email');
    await expect(email).toHaveAttribute('autocomplete', 'email');
    await expect(email).toHaveAccessibleDescription('Your receipt goes here.');
    // No EU box unless the app turns it on.
    await expect(canvas.queryByRole('checkbox')).toBeNull();
    const pay = canvas.getByRole('button', { name: 'Continue to payment' });
    await expect(pay).toHaveAttribute('type', 'submit');
    const form = pay.closest('form')!;
    await expect(form).toHaveAttribute('method', 'post');
    await expect(form).toHaveAttribute('action', '/buy/b1');
  },
};

/** The same in the dark. */
export const BuyDark: Story = {
  globals: DARK,
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('button', { name: 'Continue to payment' })
    ).toBeVisible();
  },
};

/** With the EU box on: it must be ticked to continue. */
export const BuyWithEuBox: Story = {
  globals: SMALL,
  args: {
    euConsent:
      'Start my download now. I understand I lose my 14-day right to cancel once it starts.',
  },
  play: async ({ canvas }) => {
    const box = canvas.getByRole('checkbox', { name: /right to cancel/ });
    await expect(box).toBeRequired();
    await expect(box).toHaveAttribute('name', 'euConsent');
    await expect(box).toHaveAttribute('value', 'yes');
  },
};

/** Drawn again after the app's check: what was typed, and what to fix. */
export const BuyChecked: Story = {
  globals: DARK,
  args: {
    euConsent:
      'Start my download now. I understand I lose my 14-day right to cancel once it starts.',
    values: { name: 'Asha', email: 'not-an-email' },
    invalid: { email: true, euConsent: true },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('textbox', { name: 'Your name' })
    ).toHaveValue('Asha');
    const email = canvas.getByRole('textbox', { name: 'Your email' });
    await expect(email).toBeInvalid();
    await expect(email).toHaveAccessibleDescription(
      'Your receipt goes here. Add an email address, like name@example.com.'
    );
    await expect(canvas.getByRole('checkbox')).toHaveAccessibleDescription(
      'Tick the box to continue.'
    );
  },
};

/** Each state where it can't be bought: why, and the way back. */
const closedStory = (
  state: 'sold-out' | 'not-on-sale' | 'not-taking-orders' | 'busy',
  words: string,
  dark = false
): Story => ({
  globals: dark ? DARK : SMALL,
  args: { state },
  play: async ({ canvas, canvasElement }) => {
    await expectNoScript(canvasElement);
    await expect(canvas.getByText(words)).toBeVisible();
    await expect(canvas.queryByRole('textbox')).toBeNull();
    await expect(canvas.queryByRole('button')).toBeNull();
    await expect(
      canvas.getByRole('link', { name: /Back to the page/ })
    ).toHaveAttribute('href', '/');
    const retry = canvas.queryByRole('link', { name: 'Try again' });
    if (state === 'busy') {
      await expect(retry).toHaveAttribute('href', '/buy/b1');
    } else {
      await expect(retry).toBeNull();
    }
  },
});

export const BuySoldOut = closedStory(
  'sold-out',
  `Sold out. ${SELLER} hasn’t added more yet.`
);
export const BuyNotOnSale = closedStory(
  'not-on-sale',
  'Not on sale right now.',
  true
);
export const BuyNotTakingOrders = closedStory(
  'not-taking-orders',
  'Not taking orders right now.'
);
export const BuyBusy = closedStory(
  'busy',
  'Lots of people are buying right now. Try again in a minute.',
  true
);

/** The order page while the payment is confirmed: it refreshes by itself. */
export const OrderConfirming: Story = {
  globals: SMALL,
  render: () => (
    <OrderSummary
      title={PRODUCT.title}
      image={PRODUCT.image}
      seller={SELLER}
      price={PRODUCT.price}
      state="confirming"
      downloads={[{ name: 'Weeknight dinners.pdf', href: '/files/d1' }]}
      backHref="/"
    />
  ),
  play: async ({ canvas, canvasElement }) => {
    await expectNoScript(canvasElement);
    await expect(
      canvas.getByRole('heading', { name: 'Confirming your payment' })
    ).toBeVisible();
    // No download until it's paid.
    await expect(canvas.queryByRole('link', { name: /^Download/ })).toBeNull();
  },
};

/** The order page once paid: the download, "Sold by" and the consent line. */
const orderPaid = (dark: boolean): Story => ({
  globals: dark ? DARK : SMALL,
  render: () => (
    <OrderSummary
      title={PRODUCT.title}
      image={PRODUCT.image}
      seller={SELLER}
      price={PRODUCT.price}
      state="paid"
      downloads={[{ name: 'Weeknight dinners.pdf', href: '/files/d1' }]}
      consentLine="You asked for the download to start now, so the 14-day right to cancel ended when it started."
      backHref="/"
    />
  ),
  play: async ({ canvas, canvasElement }) => {
    await expectNoScript(canvasElement);
    await expect(
      canvas.getByRole('heading', { name: 'Thanks for your order' })
    ).toBeVisible();
    await expect(canvas.getByText(`Sold by ${SELLER}`)).toBeVisible();
    await expect(
      canvas.getByRole('link', { name: 'Download Weeknight dinners.pdf' })
    ).toHaveAttribute('href', '/files/d1');
    await expect(canvas.getByText(/right to cancel ended/)).toBeVisible();
  },
});

export const OrderPaid = orderPaid(false);
export const OrderPaidDark = orderPaid(true);

const BUY_STATES: SellState[] = [
  'idle',
  'sold_out',
  'unavailable',
  'not_taking_orders',
];

/** The buy link on a creator's page, in every state. */
const buyLinks = (dark: boolean): Story => ({
  globals: dark ? DARK : SMALL,
  render: () => (
    <div className="flex flex-col gap-3">
      {BUY_STATES.map((state) => (
        <BuyLink key={state} href="/buy/b1" state={state}>
          Buy
        </BuyLink>
      ))}
      <BuyLink href="/buy/b1" waiting>
        Pick a time
      </BuyLink>
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expectNoScript(canvasElement);
    const links = canvas.getAllByRole('link');
    await expect(links).toHaveLength(1);
    await expect(links[0]).toHaveAttribute('href', '/buy/b1');
    await expect(canvasElement.querySelector('[type="button"]')).toBeNull();
    for (const words of [
      'Sold out',
      'Not on sale right now',
      'Not taking orders right now',
      'Pick a time',
    ]) {
      await expect(canvas.getByText(words)).toBeVisible();
    }
  },
});

export const BuyLinkStates = buyLinks(false);
export const BuyLinkStatesDark = buyLinks(true);

/**
 * What a sale splits into, for the creator. Example numbers only: the app
 * passes kit's feeSplit output, worked out from Levuche's fee rule.
 */
export const Split: Story = {
  globals: SMALL,
  render: () => (
    <div className="flex flex-col gap-6">
      <SaleSplit
        locale="en"
        split={{
          // Example numbers only.
          currency: 'usd',
          free: false,
          buyerPays: 900,
          fee: 45,
          stripeFee: 56,
          creatorGets: 799,
        }}
      />
      <SaleSplit
        locale="en"
        split={{
          currency: 'usd',
          free: true,
          buyerPays: 0,
          fee: 0,
          stripeFee: 0,
          creatorGets: 0,
        }}
      />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const [split] = canvasElement.querySelectorAll('dl[data-sale-split]');
    const lines = [...split.querySelectorAll('[data-line]')].map((line) =>
      line.textContent?.replace(/\s+/g, ' ')
    );
    await expect(lines).toEqual([
      'Buyer pays$9.00',
      'Levuche fee−$0.45',
      'Stripe’s card fee, about−$0.56',
      'You get about$7.99',
    ]);
    await expect(canvas.getByText('Free. No fee.')).toBeVisible();
  },
};

/** The same split in the dark, as the app's own screens show it. */
export const SplitDark: Story = { ...Split, globals: DARK };

/** Both pages in the page's language: every word follows it. */
const languageStory = (language: PageLanguage): Story => ({
  name: `In ${LANGUAGES[language].title}`,
  globals: { ...SMALL, language },
  render: (args) => (
    <div className="flex flex-col gap-10">
      <BuySummary {...args} headingAs="h2" euConsent="Start my download now." />
      <BuySummary {...args} headingAs="h2" state="sold-out" />
      <OrderSummary
        title={PRODUCT.title}
        seller={SELLER}
        headingAs="h2"
        downloads={[{ name: 'Weeknight dinners.pdf', href: '/files/d1' }]}
        backHref="/"
      />
    </div>
  ),
  play: async ({ canvas }) => {
    const buy = LANGUAGES[language].words.buySummary;
    const order = LANGUAGES[language].words.orderSummary;
    const fill = (words: string, values: Record<string, string>) =>
      words.replace(/\{(\w+)\}/g, (all, key: string) => values[key] ?? all);
    await expect(
      canvas.getByRole('button', { name: buy.continue })
    ).toBeVisible();
    await expect(canvas.getByRole('textbox', { name: buy.name })).toBeVisible();
    await expect(
      canvas.getByRole('textbox', { name: buy.email })
    ).toBeVisible();
    await expect(
      canvas.getByRole('link', { name: buy.termsLink })
    ).toBeVisible();
    await expect(
      canvas.getByText(fill(buy.soldOut, { seller: SELLER }))
    ).toBeVisible();
    await expect(
      canvas.getByRole('heading', { name: order.thanks })
    ).toBeVisible();
    await expect(
      canvas.getByRole('link', {
        name: fill(order.download, { name: 'Weeknight dinners.pdf' }),
      })
    ).toBeVisible();
  },
});

export const English = languageStory('en');
export const Hindi = languageStory('hi');
export const Spanish = languageStory('es');
export const German = languageStory('de');
export const French = languageStory('fr');
export const Portuguese = languageStory('pt');
