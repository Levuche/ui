import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { ShareAndEarn } from '../src';
import { expectTapSize } from './expect-tap-size';
import { onScreen } from './screens';

/*
 * The creator's own affiliate program on their page (ui#430): what a fan
 * earns and a link to the program's join page in the app. The app gives
 * the program; the creator only types the words.
 */

const JOIN = 'https://app.levuche.com/affiliates/join/p_1';

const meta = {
  title: 'Selling/Share and earn',
  component: ShareAndEarn,
  tags: ['autodocs'],
  args: {
    detail: 'Love the presets? Share them with friends and earn on each sale.',
    program: { joinHref: JOIN, rate: 20 },
  },
} satisfies Meta<typeof ShareAndEarn>;

export default meta;
type Story = StoryObj<typeof meta>;

/** An open program: fans join at once. */
export const Open: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('heading', { name: 'Share and earn' })
    ).toBeVisible();
    await expect(
      canvas.getByText('Earn 20% on every sale you bring')
    ).toBeVisible();
    const link = canvas.getByRole('link', { name: 'Join the program' });
    await expect(link).toHaveAttribute('href', JOIN);
    await expectTapSize(link, 'join link');
  },
};

/** The creator approves each fan: the link says "Apply to join". */
export const ByApproval: Story = {
  args: { program: { joinHref: JOIN, rate: 12.5, joining: 'approval' } },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText('Earn 12.5% on every sale you bring')
    ).toBeVisible();
    await expect(
      canvas.getByRole('link', { name: 'Apply to join' })
    ).toHaveAttribute('href', JOIN);
  },
};

/** The creator's own title, highlighted word and button words. */
export const OwnWords: Story = {
  args: {
    title: 'Earn with my presets',
    highlight: 'presets',
    buttonLabel: 'Become a partner',
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('heading', { name: 'Earn with my presets' })
    ).toBeVisible();
    await expect(
      canvas.getByRole('link', { name: 'Become a partner' })
    ).toBeVisible();
    await expect(canvas.queryByText('Share and earn')).toBeNull();
  },
};

/** No rate from the app: the card still invites, without the line. */
export const NoRate: Story = {
  args: { detail: undefined, program: { joinHref: JOIN } },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText(/Earn .*%/)).toBeNull();
    await expect(
      canvas.getByRole('link', { name: 'Join the program' })
    ).toBeVisible();
  },
};

/** No program, or one by invitation only: nothing on the page. */
export const NoProgram: Story = {
  args: { program: null },
  play: async ({ canvasElement }) => {
    await expect(
      canvasElement.querySelector('[data-block="share-and-earn"]')
    ).toBeNull();
  },
};

/** In German, with the rate written the German way. */
export const German: Story = {
  args: {
    detail: undefined,
    locale: 'de',
    labels: {
      title: 'Teilen und verdienen',
      rate: 'Verdiene {percent} an jedem Verkauf, den du bringst',
      join: 'Am Programm teilnehmen',
    },
    program: { joinHref: JOIN, rate: 12.5 },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText(/^Verdiene 12,5\s%\san jedem Verkauf, den du bringst$/)
    ).toBeVisible();
  },
};

/** Right to left. */
export const RightToLeft: Story = {
  globals: { direction: 'rtl' },
};

/** On a 320 px phone, long words wrap and nothing spills out of the card. */
export const OnASmallPhone: Story = {
  args: {
    title: 'Share my sourdough course and earn on every single sale',
    buttonLabel: 'Apply to join the affiliate program',
  },
  globals: onScreen('small'),
  play: async ({ canvas, canvasElement }) => {
    const card = canvasElement.querySelector<HTMLElement>(
      '[data-block="share-and-earn"]'
    );
    await expect(card).not.toBeNull();
    await expect(card!.scrollWidth).toBeLessThanOrEqual(card!.clientWidth + 1);
    await expectTapSize(
      canvas.getByRole('link', { name: /Apply to join/ }),
      'join link'
    );
  },
};

/** Dark, on a desktop. */
export const Desktop: Story = {
  globals: { ...onScreen('desktop'), theme: 'dark' },
};
