import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import {
  BookingCard,
  CreatorTheme,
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

/*
 * The card style's own details (ui#308), at the customisation test's
 * values: the gradient #ED793E to #DD6631 drawn exactly, a 1px #F29F74
 * line along the top, a shadow 0 8px 18px in #AA4619 at 18%, 22px corners
 * and 14px inside. The test put white words on it, which reach only about
 * 2.9:1, so surfaceIssue warns; here the words are dark, which read.
 */
export const ExactColoursLineAndShadow: Story = {
  render: () => (
    <LinkCard
      href="https://example.com/presets"
      title="Lightroom presets"
      detail="12 warm film looks for travel photos"
      look="text"
      tileStyle="plain"
      surface={{
        fill: 'gradient',
        color: '#ED793E',
        color2: '#DD6631',
        ink: 'dark',
        exact: true,
        line: '#F29F74',
        shadowColor: '#AA4619',
        shadowOpacity: 18,
        shadowBlur: 18,
        shadowY: 8,
        radius: 22,
        padding: 14,
      }}
    />
  ),
  play: async ({ canvasElement }) => {
    const card = canvasElement.querySelector<HTMLElement>(
      '[data-block="link-card"]'
    )!;
    const css = getComputedStyle(card);
    await expect(css.backgroundImage).toContain('rgb(237, 121, 62)');
    await expect(css.backgroundImage).toContain('rgb(221, 102, 49)');
    await expect(css.backgroundImage).toContain('rgb(242, 159, 116)');
    await expect(css.borderTopLeftRadius).toBe('22px');
    await expect(css.paddingTop).toBe('14px');
    await expect(css.boxShadow).toMatch(/0px 8px 18px/);
  },
};

/**
 * A card's own colour with a dark mode one (ui#324), side by side as an
 * Auto page draws it on a light and a dark device.
 */
export const DarkModeColour: Story = {
  name: 'Its own colour in dark mode',
  render: (args) => (
    <div className="grid gap-4 sm:grid-cols-2">
      {(['light', 'dark'] as const).map((scheme) => (
        <CreatorTheme
          key={scheme}
          theme={{ scheme: 'auto' }}
          scheme={scheme}
          data-version={scheme}
          className="flex flex-col gap-3 p-5"
        >
          <BookingCard
            {...args}
            surface={{
              fill: 'gradient',
              color: ORANGE,
              darkColor: '#1e3a8a',
              shadow: 'md',
            }}
          />
        </CreatorTheme>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const card = (scheme: string) =>
      canvasElement.querySelector<HTMLElement>(
        `[data-version="${scheme}"] [data-surface]`
      )!;
    const colour = (el: HTMLElement) =>
      getComputedStyle(el).getPropertyValue('--surface-color').trim();
    await expect(card('dark')).toHaveAttribute('data-surface-dark', '');
    await expect(colour(card('dark'))).toBe(
      card('dark').style.getPropertyValue('--surface-dark-color')
    );
    await expect(colour(card('light'))).toBe(
      card('light').style.getPropertyValue('--surface-color')
    );
  },
};
