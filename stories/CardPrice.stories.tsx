import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { ActionCard, FeaturedLink, LinkCard, TextBlock } from '../src';

/*
 * A price on any card (C5): the price, an old price struck through with the
 * saving worked out from the two, and whether it repeats ("/ month") or is
 * paid once. Action, featured link, link and text cards take it. With no
 * period nothing like "/ month" is filled in, so a one-time price reads as
 * one.
 */

const meta = {
  title: 'System/Card prices',
  component: LinkCard,
  args: {
    href: 'https://example.com/guides',
    title: 'All 13 guides',
    detail: 'Every guide I’ve written, in one bundle.',
    price: { value: '$49', was: '$181', note: 'bundle' },
  },
} satisfies Meta<typeof LinkCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Each card's price line. */
const prices = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLElement>('[data-card-price]'),
];

/** A bundle on sale: the old price struck through and the saving worked out. */
export const OnSale: Story = {
  play: async ({ canvasElement }) => {
    const [line] = prices(canvasElement);
    await expect(line).toBeTruthy();
    await expect(line.querySelector('s')?.textContent).toBe('Was $181');
    await expect(line.textContent).toContain('$49');
    await expect(line.textContent).toContain('bundle');
    await expect(line.textContent).toContain('Save $132');
    // Still one link: the price sits inside it.
    await expect(canvasElement.querySelectorAll('a')).toHaveLength(1);
  },
};

/** One-time and repeating prices on each card that takes one. */
export const EveryCard: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <LinkCard
        href="https://example.com/course"
        title="Brand course"
        detail="Twelve lessons, yours to keep."
        price={{ value: '$29', was: '$59', note: 'one-time' }}
      />
      <FeaturedLink
        href="https://example.com/deal"
        title="My camera bag, 30% off"
        price={{
          value: '$84',
          was: '$120',
          saveLabel: '{percent}% off',
          size: 'lg',
        }}
      />
      <ActionCard
        href="https://example.com/coaching"
        title="Coaching"
        detail="Two calls a month and a chat in between."
        buttonLabel="Start now"
        price={{ value: '$150', period: 'month' }}
      />
      <TextBlock
        text="**Templates pack.** Every template I use, ready to copy."
        price={{ value: '$12', size: 'sm' }}
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const [course, deal, coaching, pack] = prices(canvasElement);
    await expect(course.textContent).toContain('one-time');
    await expect(course.textContent).toContain('Save $30');
    await expect(deal.textContent).toContain('30% off');
    await expect(coaching.textContent).toContain('/ month');
    // Paid once: no period is filled in.
    await expect(pack.textContent).not.toContain('/');
    await expect(pack.textContent).not.toContain('Save');
  },
};

/** No price set: the card is drawn exactly as before. */
export const NoPrice: Story = {
  args: { price: undefined },
  play: async ({ canvasElement }) => {
    await expect(prices(canvasElement)).toHaveLength(0);
  },
};
