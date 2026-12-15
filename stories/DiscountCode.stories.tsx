import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { DiscountCode } from '../src';
import { expectTapSize } from './expect-tap-size';

const meta = {
  title: 'Blocks/Discount code',
  component: DiscountCode,
  tags: ['autodocs'],
  args: {
    code: 'ORIGINS10',
    detail: '10% off the reel pack',
    copy: fn(() => Promise.resolve()),
  },
} satisfies Meta<typeof DiscountCode>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One tap copies the code and says so. */
export const Copy: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const button = canvas.getByRole('button', { name: 'Copy code' });
    await expectTapSize(button, 'copy button');
    await userEvent.click(button);
    await expect(args.copy).toHaveBeenCalledWith('ORIGINS10');
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'Copied ORIGINS10'
    );
    await expect(canvas.getByRole('button', { name: 'Copied' })).toBeVisible();
  },
};

/** If the browser won't copy, the code is read out instead. */
export const CopyFails: Story = {
  args: { copy: fn(() => Promise.reject(new Error('blocked'))) },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Copy code' }));
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'The code is ORIGINS10'
    );
  },
};

/** A copy that throws, as with no clipboard on an http page, fails the same way. */
export const CopyThrows: Story = {
  args: {
    copy: fn((): Promise<void> => {
      throw new Error('No clipboard here');
    }),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Copy code' }));
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'The code is ORIGINS10'
    );
  },
};

/**
 * On a small phone the button goes under the code, so the words keep the
 * card's width and a long code breaks only where it must (ui#429).
 */
export const OnASmallPhone: Story = {
  args: {
    code: 'SPRINGBAKINGCOURSE2027',
    detail: '10% off the baking course until Sunday',
  },
  decorators: [
    (Story) => (
      <div style={{ width: 288 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas }) => {
    const button = canvas.getByRole('button', { name: 'Copy code' });
    const code = canvas.getByText('SPRINGBAKINGCOURSE2027');
    const detail = canvas.getByText('10% off the baking course until Sunday');
    const codeBox = code.getBoundingClientRect();
    await expect(button.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      codeBox.bottom - 1
    );
    // The words take the card's width: no more than two lines.
    const lineHeight = parseFloat(getComputedStyle(detail).lineHeight);
    await expect(detail.getBoundingClientRect().height).toBeLessThanOrEqual(
      lineHeight * 2 + 1
    );
    await expectTapSize(button, 'copy button');
  },
};

/** On a wide card the button stays beside the code. */
export const OnAWideCard: Story = {
  decorators: [
    (Story) => (
      <div style={{ width: 560 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas }) => {
    const button = canvas.getByRole('button', { name: 'Copy code' });
    const code = canvas.getByText('ORIGINS10');
    await expect(button.getBoundingClientRect().left).toBeGreaterThanOrEqual(
      code.getBoundingClientRect().right - 1
    );
  },
};
