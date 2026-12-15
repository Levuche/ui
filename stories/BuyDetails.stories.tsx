import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import { BuySummary, type BuyQuestion } from '../src';
import { SAMPLE_PICTURE } from './block-samples';
import { expectTapSize } from './expect-tap-size';
import { onScreen } from './screens';

/*
 * What the buy page asks before paying (ui#204, ui#206): a service's
 * questions, deposit and delivery line, and a product's size, colour,
 * country and shipping, with an Update button that asks the app again.
 * No script: everything is inside the buy form. Prices are placeholders.
 */

const SERVICE = {
  title: 'Portfolio review',
  detail: 'A recorded walkthrough of your work',
  image: SAMPLE_PICTURE,
  seller: 'Mia Lane',
  termsHref: '/terms',
  refundHref: '/refunds',
  privacyHref: '/privacy',
  action: '/buy/b1',
  backHref: '/',
  price: '$[PRICE]',
};

const QUESTIONS: BuyQuestion[] = [
  { key: 'name', label: 'Name to put on it', kind: 'text', required: true },
  {
    key: 'brief',
    label: 'What should I look at?',
    help: 'A sentence or two is enough.',
    kind: 'longText',
    required: true,
    maxLength: 800,
  },
  {
    key: 'style',
    label: 'Which style of notes?',
    kind: 'choice',
    options: ['Short and direct', 'Long and detailed'],
    required: true,
  },
  { key: 'portfolio', label: 'Link to your portfolio', kind: 'link' },
  { key: 'notes', label: 'Anything else?', kind: 'text' },
];

const TEE = {
  ...SERVICE,
  title: 'Studio tee',
  detail: 'Heavy cotton, printed in small batches',
};

const AXES = [
  {
    name: 'size',
    label: 'Size',
    values: [
      { value: 'S', label: 'Small' },
      { value: 'M', label: 'Medium' },
      { value: 'L', label: 'Large', soldOut: true },
    ],
  },
  {
    name: 'colour',
    label: 'Colour',
    values: [
      { value: 'navy', label: 'Navy' },
      { value: 'sand', label: 'Sand' },
    ],
  },
];

const COUNTRIES = [
  { code: 'DE', name: 'Germany' },
  { code: 'FR', name: 'France' },
  { code: 'US', name: 'United States' },
];

const SHIPPING = {
  options: [
    {
      value: 'standard',
      name: 'Standard',
      amount: '$[PRICE]',
      days: '3 to 5 days',
    },
    { value: 'express', name: 'Express', amount: '$[PRICE]', days: '1 day' },
  ],
};

const meta = {
  title: 'Selling/Buyer pages: questions and shipping',
  component: BuySummary,
  args: SERVICE,
} satisfies Meta<typeof BuySummary>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Five questions and a deposit: every field can be reached by keyboard. */
export const Questions: Story = {
  globals: onScreen('small'),
  args: {
    questions: QUESTIONS,
    deposit: { now: '$[NOW]', later: '$[LATER]' },
    deliveryLine: 'Delivered within 5 days',
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvasElement.querySelector('script')).toBeNull();
    await expect(
      canvas.getByText('Pay $[NOW] now and $[LATER] when it’s delivered.')
    ).toBeVisible();
    await expect(canvas.getByText('Delivered within 5 days')).toBeVisible();
    const group = canvas.getByRole('group', {
      name: 'Questions from Mia Lane',
    });
    await expect(group).toBeVisible();
    const name = canvas.getByRole('textbox', { name: 'Name to put on it' });
    await expect(name).toBeRequired();
    await expect(name).toHaveAttribute('name', 'q.name');
    await expect(
      canvas.getByRole('textbox', { name: 'Link to your portfolio (optional)' })
    ).not.toBeRequired();
    // Tab from the name field through each question in order.
    canvas.getByRole('textbox', { name: 'Your email' }).focus();
    await userEvent.tab();
    await expect(name).toHaveFocus();
    await userEvent.tab();
    await expect(
      canvas.getByRole('textbox', { name: 'What should I look at?' })
    ).toHaveFocus();
    await userEvent.tab();
    await expect(
      canvas.getByRole('radio', { name: 'Short and direct' })
    ).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(
      canvas.getByRole('radio', { name: 'Long and detailed' })
    ).toBeChecked();
    await userEvent.tab();
    await expect(
      canvas.getByRole('textbox', { name: 'Link to your portfolio (optional)' })
    ).toHaveFocus();
    await expectTapSize(
      canvas.getByRole('button', { name: 'Continue to payment' }),
      'Continue'
    );
  },
};

/** Sent back empty: each refused answer says what to fix beside it. */
export const QuestionsWithErrors: Story = {
  globals: onScreen('small'),
  args: {
    questions: QUESTIONS,
    values: { answers: { portfolio: 'http://old.example' } },
    invalid: {
      answers: { name: true, brief: true, style: true, portfolio: true },
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText('Answer this to continue.')).toHaveLength(
      3
    );
    await expect(
      canvas.getByText('Add a link that starts with https://.')
    ).toBeVisible();
    await expect(
      canvas.getByRole('textbox', { name: 'Name to put on it' })
    ).toHaveAccessibleDescription('Answer this to continue.');
  },
};

/** Size, colour, how many, country and shipping, all by keyboard. */
export const SizesAndShipping: Story = {
  globals: onScreen('small'),
  args: {
    ...TEE,
    axes: AXES,
    quantity: { max: 5 },
    country: { options: COUNTRIES, selected: 'DE' },
    shipping: SHIPPING,
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('radio', { name: /Large.*Sold out/ })
    ).toBeDisabled();
    canvas.getByRole('radio', { name: 'Small' }).focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(canvas.getByRole('radio', { name: 'Medium' })).toBeChecked();
    const quantity = canvas.getByRole('spinbutton', { name: 'How many' });
    await userEvent.clear(quantity);
    await userEvent.type(quantity, '2');
    await expect(quantity).toHaveValue(2);
    const country = canvas.getByRole('combobox', { name: 'Country' });
    await userEvent.selectOptions(country, 'FR');
    await expect(country).toHaveValue('FR');
    const update = canvas.getByRole('button', { name: 'Update' });
    await expect(update).toHaveAttribute('name', 'refresh');
    await expect(update).toHaveAttribute('formnovalidate');
    await expectTapSize(update, 'Update');
    await expect(
      canvas.getByText('Shipping is added on the next page.')
    ).toBeVisible();
  },
};

/** The seller doesn't ship to the picked country: no Continue. */
export const DoesNotShip: Story = {
  globals: onScreen('small'),
  args: {
    ...TEE,
    axes: AXES,
    country: { options: COUNTRIES, selected: 'US' },
    shipping: { none: true },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText('Mia Lane doesn’t ship to United States.')
    ).toBeVisible();
    await expect(
      canvas.queryByRole('button', { name: 'Continue to payment' })
    ).toBeNull();
    await expect(canvas.getByRole('button', { name: 'Update' })).toBeVisible();
  },
};

/** At 360 px, the country list and Update wrap, nothing spills. */
export const Narrow: Story = {
  args: {
    ...TEE,
    axes: AXES,
    questions: QUESTIONS.slice(0, 2),
    country: { options: COUNTRIES },
    shipping: SHIPPING,
  },
  decorators: [
    (Story) => (
      <div style={{ width: 360 }}>
        <Story />
      </div>
    ),
  ],
  globals: onScreen('phone'),
  play: async ({ canvasElement }) => {
    const page = canvasElement.querySelector<HTMLElement>(
      '[data-checkout="buy"]'
    )!;
    await expect(page.scrollWidth).toBeLessThanOrEqual(page.clientWidth + 1);
  },
};

/** Right to left. */
export const RightToLeft: Story = {
  args: {
    ...TEE,
    axes: AXES,
    country: { options: COUNTRIES, selected: 'DE' },
    shipping: SHIPPING,
  },
  globals: { direction: 'rtl' },
};
