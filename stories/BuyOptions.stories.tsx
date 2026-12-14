import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import { BuySummary } from '../src';
import { SAMPLE_PICTURE } from './block-samples';
import { expectTapSize } from './expect-tap-size';
import { onScreen } from './screens';

/*
 * The buy page's choices (ui#204, ui#206, ui#197): a pick-one list (a
 * package, a ticket tier) posted as `variant`, and a quantity box posted as
 * `quantity`. No script: both sit inside the buy form. The prices here are
 * placeholders; the app writes the real ones.
 */

const PRODUCT = {
  title: 'Portrait from your photo',
  detail: 'Drawn by hand, sent as a file',
  image: SAMPLE_PICTURE,
  seller: 'Mia Lane',
  termsHref: '/terms',
  refundHref: '/refunds',
  privacyHref: '/privacy',
  action: '/buy/b1',
  backHref: '/',
};

const PACKAGES = {
  label: 'Choose a package',
  options: [
    { value: 'head', name: 'Head and shoulders', price: '$[PRICE]' },
    {
      value: 'full',
      name: 'Full figure',
      price: '$[PRICE]',
      detail: 'Only 2 left',
    },
    {
      value: 'pair',
      name: 'Two people',
      price: '$[PRICE]',
      soldOut: true,
    },
  ],
};

const SMALL = onScreen('small');

const meta = {
  title: 'Selling/Buyer pages: choices',
  component: BuySummary,
  args: PRODUCT,
} satisfies Meta<typeof BuySummary>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Packages to pick from: one is nearly gone, one is sold out. */
export const Packages: Story = {
  globals: SMALL,
  args: { choices: PACKAGES },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvasElement.querySelector('script')).toBeNull();
    const group = canvas.getByRole('group', { name: 'Choose a package' });
    await expect(group).toBeVisible();
    const head = canvas.getByRole('radio', { name: /Head and shoulders/ });
    await expect(head).toBeRequired();
    await expect(head).toHaveAttribute('name', 'variant');
    await expect(head.closest('form')).toHaveAttribute('action', '/buy/b1');
    const pair = canvas.getByRole('radio', { name: /Two people.*Sold out/ });
    await expect(pair).toBeDisabled();
    await expect(
      canvas.getByRole('radio', { name: /Full figure.*Only 2 left/ })
    ).toBeEnabled();
    // Each row is one big target: tapping its name picks it.
    const row = canvasElement.querySelector<HTMLElement>(
      '[data-option="full"]'
    )!;
    await expectTapSize(row, 'Full figure');
    await userEvent.click(canvas.getByText('Full figure'));
    await expect(
      canvas.getByRole('radio', { name: /Full figure/ })
    ).toBeChecked();
  },
};

/** The keyboard alone: arrows move between packages, skipping sold out. */
export const PackagesByKeyboard: Story = {
  globals: SMALL,
  args: { choices: { ...PACKAGES, selected: 'head' } },
  play: async ({ canvas }) => {
    const head = canvas.getByRole('radio', { name: /Head and shoulders/ });
    await expect(head).toBeChecked();
    head.focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(
      canvas.getByRole('radio', { name: /Full figure/ })
    ).toBeChecked();
    // The sold out one is skipped: down again goes round to the first.
    await userEvent.keyboard('{ArrowDown}');
    await expect(head).toBeChecked();
  },
};

/** How many, with the most under the box. */
export const Quantity: Story = {
  globals: SMALL,
  args: {
    title: 'Studio tee',
    price: '$[PRICE]',
    quantity: { min: 1, max: 5, value: 1 },
  },
  play: async ({ canvas }) => {
    const box = canvas.getByRole('spinbutton', { name: 'How many' });
    await expect(box).toHaveAttribute('name', 'quantity');
    await expect(box).toHaveAttribute('min', '1');
    await expect(box).toHaveAttribute('max', '5');
    await expect(box).toHaveAccessibleDescription('Up to 5');
    await userEvent.clear(box);
    await userEvent.type(box, '3');
    await expect(box).toHaveValue(3);
  },
};

/** Tiers and how many together, as tickets use them. */
export const TiersAndQuantity: Story = {
  globals: onScreen('tablet'),
  args: {
    title: 'Spring workshop',
    choices: {
      label: 'Pick a ticket',
      options: [
        { value: 'standard', name: 'Standard', price: '$[PRICE]' },
        {
          value: 'pair',
          name: 'Pair',
          price: '$[PRICE]',
          detail: '2 seats',
        },
      ],
    },
    quantity: { label: 'Tickets', max: 6 },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('group', { name: 'Pick a ticket' })
    ).toBeVisible();
    await expect(
      canvas.getByRole('spinbutton', { name: 'Tickets' })
    ).toBeVisible();
  },
};

/** Drawn again after the app's check: nothing picked, a bad number. */
export const Checked: Story = {
  globals: { ...SMALL, theme: 'dark' },
  args: {
    choices: PACKAGES,
    quantity: { max: 4, value: 9 },
    invalid: { variant: true, quantity: true },
  },
  play: async ({ canvas }) => {
    const group = canvas.getByRole('group', { name: 'Choose a package' });
    await expect(group).toHaveAccessibleDescription('Pick one to continue.');
    const box = canvas.getByRole('spinbutton', { name: 'How many' });
    await expect(box).toHaveAttribute('aria-invalid', 'true');
    await expect(box).toHaveAccessibleDescription(
      'Up to 4 Pick a number from 1 to 4.'
    );
    // A typed number over the most starts at the most.
    await expect(box).toHaveValue(4);
  },
};

/** The longest names a seller might write: they wrap, never overflow. */
export const LongNames: Story = {
  globals: SMALL,
  args: {
    choices: {
      options: [
        {
          value: 'long',
          name: 'Full figure with a detailed background of your choosing and two revisions',
          price: '$[PRICE]',
          detail: 'Delivered as a print-ready file and a phone wallpaper',
        },
        {
          value: 'word',
          name: 'Supercalifragilisticexpialidociousportraitpackage',
          price: '$[PRICE]',
        },
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const group =
      canvasElement.querySelector<HTMLElement>('[data-buy-choices]')!;
    await expect(group.scrollWidth).toBeLessThanOrEqual(group.clientWidth + 1);
  },
};

/** Right to left: the radio sits at the right and the price at the left. */
export const RightToLeft: Story = {
  globals: { ...SMALL, direction: 'rtl' },
  args: { choices: PACKAGES, quantity: { max: 3 } },
  play: async ({ canvas, canvasElement }) => {
    const row = canvasElement.querySelector<HTMLElement>(
      '[data-option="head"]'
    )!;
    const radio = canvas.getByRole('radio', { name: /Head and shoulders/ });
    await expect(getComputedStyle(row).direction).toBe('rtl');
    await expect(radio.getBoundingClientRect().right).toBeGreaterThan(
      row.getBoundingClientRect().right - 40
    );
  },
};

/** On a computer, dark. */
export const Desktop: Story = {
  globals: { ...onScreen('desktop'), theme: 'dark' },
  args: { choices: PACKAGES, quantity: { max: 3 } },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('button', { name: 'Continue to payment' })
    ).toBeVisible();
  },
};
