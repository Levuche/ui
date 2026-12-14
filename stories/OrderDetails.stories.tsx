import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import {
  OrderSummary,
  type OrderShipment,
  type OrderSummaryState,
  type ShipmentStatus,
} from '../src';
import { SAMPLE_PICTURE } from './block-samples';
import { onScreen, type ScreenName } from './screens';
import { wholeText } from './whole-text';

/*
 * The order page for a service (ui#204) and a shipped order (ui#206): each
 * state, the buyer's answers, the seller's note, the rest to pay, the items
 * with their options, where it ships and each parcel. None of it runs a
 * script. Prices are placeholders: the app writes the real ones.
 */

const SELLER = 'Desi Origins';

const SERVICE = {
  title: 'Logo review',
  image: SAMPLE_PICTURE,
  price: '$[PRICE]',
  seller: SELLER,
  answers: [
    { label: 'Your brand name', value: 'Northwind Coffee' },
    {
      label: 'What should the logo say about you?',
      value: 'Warm, local, a little playful.\nWe roast in small batches.',
    },
    { label: 'A link to your logo', value: 'https://example.com/logo.png' },
  ],
  note: 'Thanks for the details! I start on Monday and send notes by Friday.',
  invoiceHref: '/order/invoice',
  backHref: '/',
};

const GOODS = {
  title: 'Linen tote',
  image: SAMPLE_PICTURE,
  price: '$[PRICE]',
  seller: SELLER,
  items: [
    {
      name: 'Linen tote',
      options: ['Size: M', 'Navy'],
      quantity: 2,
      price: '$[PRICE]',
    },
    { name: 'Tea towel', options: ['Sage'], quantity: 1, price: '$[PRICE]' },
  ],
  shippingMethod: 'Standard',
  shipsTo: { city: 'Lisbon', country: 'Portugal' },
  invoiceHref: '/order/invoice',
  backHref: '/',
};

const parcel = (status: ShipmentStatus): OrderShipment => ({
  status,
  carrier: 'Post',
  trackingHref: 'https://tracking.example/abc',
});

const SMALL = onScreen('small');

const meta = {
  title: 'Selling/Order details',
  component: OrderSummary,
  args: SERVICE,
} satisfies Meta<typeof OrderSummary>;

export default meta;
type Story = StoryObj<typeof meta>;

/** No script, nothing off the side and every button big enough to tap. */
async function expectFits(root: HTMLElement) {
  await expect(root.querySelector('script')).toBeNull();
  await expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth);
  for (const press of root.querySelectorAll<HTMLElement>(
    '[data-part="button"], [data-order-tracking]'
  ))
    await expect(press.getBoundingClientRect().height).toBeGreaterThanOrEqual(
      44
    );
}

/** A service in one state, with its heading and the line under it. */
const serviceStory = (
  state: OrderSummaryState,
  heading: string,
  extra: Partial<Story['args']> = {}
): Story => ({
  globals: SMALL,
  args: { ...SERVICE, state, ...extra },
  play: async ({ canvas, canvasElement }) => {
    await expectFits(canvasElement);
    await expect(
      canvas.getByRole('heading', { level: 1, name: heading })
    ).toBeVisible();
    await expect(
      canvas.getByRole('heading', { name: 'Your answers' })
    ).toBeVisible();
    await expect(
      canvas.getByRole('heading', { name: `Note from ${SELLER}` })
    ).toBeVisible();
    // An answer that looks like a link stays plain text.
    await expect(
      canvas.queryByRole('link', { name: /example\.com\/logo/ })
    ).toBeNull();
  },
});

export const ServiceRequested = serviceStory('requested', 'Request sent');
export const ServiceInProgress = serviceStory(
  'in-progress',
  `${SELLER} is working on it`
);
export const ServiceLate = serviceStory(
  'late',
  'This is taking longer than planned'
);

/** Delivered: the file to download, its link, and the rest to pay. */
export const ServiceDelivered: Story = {
  globals: SMALL,
  args: {
    ...SERVICE,
    state: 'delivered',
    deliveries: [
      {
        kind: 'file',
        name: 'Logo notes.pdf',
        size: '2 MB',
        action: '/order',
        fields: { file: 'f1' },
      },
      {
        kind: 'link',
        title: 'Your Figma file',
        href: 'https://example.com/figma',
      },
    ],
    balance: {
      amount: '$[REST]',
      action: '/order/pay-rest',
      fields: { order: 'o_1' },
    },
  },
  play: async ({ canvas, canvasElement }) => {
    await expectFits(canvasElement);
    await expect(
      canvas.getByRole('heading', { level: 1, name: 'It’s ready' })
    ).toBeVisible();
    await expect(canvas.getByText('$[REST] left to pay')).toBeVisible();
    const pay = canvas.getByRole('button', { name: 'Pay the rest' });
    await expect(pay).toHaveAttribute('type', 'submit');
    await expect(pay.closest('form')).toHaveAttribute(
      'action',
      '/order/pay-rest'
    );
    await expect(
      canvas.getByRole('button', { name: /Download Logo notes\.pdf/ })
    ).toBeVisible();
    await expect(
      canvas.getByRole('link', { name: /Your Figma file/ })
    ).toHaveAttribute('href', 'https://example.com/figma');
  },
};

/** Refunded: no answers, note or rest to pay. */
export const ServiceRefunded: Story = {
  globals: SMALL,
  args: {
    ...SERVICE,
    state: 'refunded',
    balance: { amount: '$[REST]', action: '/order/pay-rest' },
  },
  play: async ({ canvas, canvasElement }) => {
    await expectFits(canvasElement);
    await expect(
      canvas.getByRole('heading', { level: 1, name: 'This order was refunded' })
    ).toBeVisible();
    await expect(canvas.queryByText('Your answers')).toBeNull();
    await expect(canvas.queryByText('Pay the rest')).toBeNull();
  },
};

/** A shipped order with one parcel in a status. */
const shippedStory = (
  status: ShipmentStatus,
  word: string,
  screen: ScreenName = 'small',
  theme?: string
): Story => ({
  globals: { ...onScreen(screen), ...(theme ? { theme } : {}) },
  args: {
    ...GOODS,
    state: status === 'delivered' ? 'delivered' : 'paid',
    shipments: [parcel(status)],
  },
  play: async ({ canvas, canvasElement }) => {
    await expectFits(canvasElement);
    await expect(canvas.getByText('Size: M · Navy · Qty 2')).toBeVisible();
    await expect(canvas.getByText('Shipping: Standard')).toBeVisible();
    await expect(canvas.getByText('Ships to Lisbon, Portugal')).toBeVisible();
    await expect(canvas.getByText(word)).toBeVisible();
    const track = canvas.queryByRole('link', { name: /Track with Post/ });
    if (status === 'refunded') await expect(track).toBeNull();
    else {
      await expect(track).toHaveAttribute(
        'href',
        'https://tracking.example/abc'
      );
      await expect(track).toHaveAttribute('target', '_blank');
    }
  },
});

export const ShippedPreparing = shippedStory('preparing', 'Being prepared');
export const ShippedOnItsWay = shippedStory('shipped', 'On its way');
export const ShippedDelivered = shippedStory('delivered', 'Delivered');
export const ShippedRefunded = shippedStory('refunded', 'Refunded');
export const ShippedTablet = shippedStory('shipped', 'On its way', 'tablet');
export const ShippedDesktopDark = shippedStory(
  'shipped',
  'On its way',
  'desktop',
  'dark'
);

/** Two parcels, each with what's in it, and the app's return form. */
export const TwoParcelsAndReturn: Story = {
  globals: SMALL,
  args: {
    ...GOODS,
    state: 'delivered',
    shipments: [
      { ...parcel('delivered'), items: ['Linen tote × 2'] },
      { status: 'shipped', carrier: 'Courier', items: ['Tea towel'] },
    ],
    returnForm: (
      <form method="post" action="/order/return">
        <button type="submit" className="underline">
          Report a problem
        </button>
      </form>
    ),
  },
  play: async ({ canvas, canvasElement }) => {
    await expectFits(canvasElement);
    await expect(
      canvas.getByRole('heading', { name: 'Your parcels' })
    ).toBeVisible();
    await expect(canvas.getByText('Parcel 1')).toBeVisible();
    await expect(canvas.getByText('Parcel 2')).toBeVisible();
    // No tracking link, so the carrier is named instead.
    await expect(canvas.getByText('Courier')).toBeVisible();
    await expect(
      canvas.getByRole('button', { name: 'Report a problem' })
    ).toBeVisible();
  },
};

/** Right to left: the order page starts from the right. */
export const RightToLeft: Story = {
  globals: { ...SMALL, direction: 'rtl' },
  args: {
    ...GOODS,
    ...SERVICE,
    state: 'in-progress',
    shipments: [parcel('shipped')],
  },
  play: async ({ canvasElement }) => {
    await expectFits(canvasElement);
    const section = canvasElement.querySelector<HTMLElement>(
      '[data-checkout="order"]'
    )!;
    await expect(getComputedStyle(section).direction).toBe('rtl');
  },
};

/** In German: every word follows the page. */
export const German: Story = {
  globals: { ...SMALL, language: 'de' },
  args: {
    ...GOODS,
    ...SERVICE,
    state: 'in-progress',
    shipments: [parcel('shipped')],
    balance: { amount: '€[REST]', action: '/order/pay-rest' },
  },
  play: async ({ canvas, canvasElement }) => {
    await expectFits(canvasElement);
    await expect(canvas.queryByText('Pay the rest')).toBeNull();
    await expect(canvas.queryByText('Your answers')).toBeNull();
  },
};

const LONG_WORD = 'Pneumonoultramicroscopicsilicovolcanoconiosis'.slice(0, 40);

/** Long words, a 40-letter word and an email on the narrowest phone. */
export const LongWords: Story = {
  globals: SMALL,
  args: {
    ...GOODS,
    ...SERVICE,
    state: 'in-progress',
    answers: [
      {
        label:
          'Where should the finished files go if the first address bounces?',
        value: `northwind.coffee.roasters.studio@example.com ${LONG_WORD}`,
      },
    ],
    note: `A long note from the seller with ${LONG_WORD} in it, so the words have to wrap on a small phone.`,
    items: [
      {
        name: `Hand-stitched linen tote with ${LONG_WORD}`,
        options: ['Size: Extra large', 'Deep navy with cream stitching'],
        quantity: 12,
        price: '$[PRICE]',
      },
    ],
    shippingMethod: 'Express with a signature at the door',
    shipsTo: { city: 'Vila Nova de Gaia', country: 'Portugal' },
    shipments: [{ status: 'shipped', carrier: `Courier ${LONG_WORD}` }],
  },
  play: async ({ canvas, canvasElement }) => {
    await expectFits(canvasElement);
    await expect(
      canvas.getByText(wholeText('Ships to Vila Nova de Gaia, Portugal'))
    ).toBeVisible();
    await expect(canvas.getByText(`Courier ${LONG_WORD}`)).toBeVisible();
  },
};
