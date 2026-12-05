import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import {
  BookingCard,
  LinkCard,
  SURFACE_FILLS,
  type BlockSurface,
} from '../src';

/*
 * A card's own surface (BlockLook.surface): solid, gradient, soft, outline
 * or glass, in its own colour over the page's accent, with a shadow in that
 * colour. The words stay readable on their own: light or dark, and a colour
 * too close to them is deepened or lightened just enough. Any section that
 * sits in a card takes it.
 */
const meta = {
  title: 'System/Card surfaces',
  component: BookingCard,
  args: {
    title: 'Book a free call',
    detail: '15 minutes to see where AI fits your work.',
    duration: '15 min',
    price: 'Free',
    href: 'https://example.com/book',
  },
} satisfies Meta<typeof BookingCard>;

export default meta;
type Story = StoryObj<typeof meta>;

const ORANGE = '#dc6530';

/** Each fill in the page's accent, then in the creator's own orange. */
export const EveryFill: Story = {
  render: (args) => (
    <div className="flex flex-col gap-4">
      {SURFACE_FILLS.map((fill) => (
        <BookingCard
          key={fill}
          {...args}
          title={`${fill} in the accent`}
          surface={{ fill }}
        />
      ))}
      {SURFACE_FILLS.map((fill) => (
        <BookingCard
          key={`own-${fill}`}
          {...args}
          title={`${fill} in its own orange`}
          surface={{ fill, color: ORANGE, shadow: 'md' }}
        />
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const card = (fill: string, own: boolean) =>
      canvasElement.querySelector<HTMLElement>(
        `[data-surface="${fill}"]${own ? '[data-surface-own]' : ':not([data-surface-own])'}`
      )!;
    const style = (fill: string, own = true) =>
      getComputedStyle(card(fill, own));
    await expect(style('gradient').backgroundImage).toMatch(/linear-gradient/);
    await expect(style('gradient', false).backgroundImage).toMatch(
      /linear-gradient/
    );
    // Left to choose, the words go dark: they read better on this orange.
    await expect(style('solid').color).toBe('rgb(20, 18, 28)');
    await expect(style('solid').backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
    await expect(style('outline').borderTopWidth).toBe('2px');
    await expect(style('outline').backgroundColor).toBe('rgba(0, 0, 0, 0)');
    await expect(style('glass').backdropFilter).toMatch(/blur/);
    // A shadow in the card's colour, not grey.
    await expect(style('soft').boxShadow).not.toBe('none');
    await expect(style('soft').boxShadow).not.toMatch(/rgba\(0, 0, 0/);
  },
};

/**
 * The reference page: one orange gradient offer among cream outlined links.
 * Nothing in the plain links changes.
 */
export const OneOfferStandsOut: Story = {
  render: () => {
    const offer: BlockSurface = {
      fill: 'gradient',
      color: ORANGE,
      color2: '#f08a4b',
      ink: 'light',
      shadow: 'lg',
    };
    return (
      <div className="flex flex-col gap-4">
        <LinkCard
          href="https://example.com/portfolio"
          title="See my portfolio"
        />
        <LinkCard
          href="https://example.com/guides"
          title="Guides from $12"
          detail="Thirteen short guides, or all of them for $49."
          surface={offer}
        />
        <LinkCard
          href="https://example.com/newsletter"
          title="Newsletter"
          surface={{ fill: 'outline', color: '#e8dcc8' }}
        />
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const plain = canvasElement.querySelector(
      '[data-block]:not([data-surface])'
    );
    await expect(plain).not.toBeNull();
    const offer = canvasElement.querySelector<HTMLElement>(
      '[data-surface="gradient"]'
    )!;
    await expect(getComputedStyle(offer).boxShadow).not.toBe('none');
  },
};

/** A sale card in red, with dark words asked for: the red lightens to fit. */
export const DarkWordsOnRed: Story = {
  args: { surface: { fill: 'solid', color: '#b91c1c', ink: 'dark' } },
  play: async ({ canvasElement }) => {
    const card = canvasElement.querySelector<HTMLElement>('[data-surface]')!;
    await expect(getComputedStyle(card).color).toBe('rgb(20, 18, 28)');
  },
};
