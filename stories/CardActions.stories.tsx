import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import {
  cleanOwnIcon,
  FeaturedLink,
  LinkCard,
  SiteImage,
  TextBlock,
  type CardAction,
} from '../src';
import { SAMPLE_PICTURE } from './block-samples';
import { expectTapSize } from './expect-tap-size';

/*
 * Buttons inside a card (C2): up to two under a card's words, each with its
 * own words, link and style. The first is the main one, filled unless a
 * style is picked, and the second an outline. Link, featured, picture,
 * video and text cards take them. A card's own link and its buttons sit
 * side by side, never one inside the other.
 */
const meta = {
  title: 'System/Card buttons',
  component: FeaturedLink,
  args: {
    href: 'https://example.com/festival',
    title: 'Chai Festival, 14 March',
    detail: 'A day of tea, music and food in Pune.',
    actions: [
      { label: 'Watch trailer', href: 'https://example.com/trailer' },
      { label: 'Buy ticket', href: 'https://example.com/tickets' },
    ],
  },
} satisfies Meta<typeof FeaturedLink>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Checks every button: a link of its own, tall enough to tap. */
async function checkButtons(root: HTMLElement, count: number) {
  const buttons = [
    ...root.querySelectorAll<HTMLAnchorElement>('[data-card-actions] a'),
  ];
  await expect(buttons).toHaveLength(count);
  for (const button of buttons) {
    // A link never sits inside another link.
    await expect(button.parentElement?.closest('a')).toBeNull();
    await expectTapSize(button, button.textContent ?? 'button');
  }
  return buttons;
}

/** An event: the main button filled, the second an outline. */
export const EventCard: Story = {
  play: async ({ canvasElement }) => {
    const [main, second] = await checkButtons(canvasElement, 2);
    await expect(main.dataset.cardAction).toBe('main');
    await expect(second.dataset.cardAction).toBe('second');
    await expect(getComputedStyle(main).backgroundColor).not.toBe(
      'rgba(0, 0, 0, 0)'
    );
    await expect(getComputedStyle(second).backgroundColor).toBe(
      'rgba(0, 0, 0, 0)'
    );
    await expect(getComputedStyle(second).borderTopWidth).toBe('2px');
  },
};

const PODCAST: CardAction[] = [
  { label: 'Listen', href: 'https://example.com/listen' },
  { label: 'Download', href: 'https://example.com/episode.mp3', style: 'soft' },
];

/** Each card that takes buttons, with the styles a creator can pick. */
export const EveryCard: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <LinkCard
        href="https://example.com/podcast"
        title="Steeped, episode 12"
        detail="How tea came to India."
        actions={PODCAST}
      />
      <LinkCard
        href="https://example.com/podcast"
        title="Outlined, with one button"
        tileStyle="outline"
        actions={[{ label: 'Listen', href: 'https://example.com/listen' }]}
      />
      <SiteImage
        src={SAMPLE_PICTURE}
        alt="A cup of masala chai"
        caption="Our winter blend"
        actions={[
          { label: 'Shop the blend', href: 'https://example.com/shop' },
        ]}
      />
      <TextBlock
        text="We started with one stall in Pune in 2019. Today we roast and blend everything ourselves."
        actions={[
          {
            label: 'Read more',
            href: 'https://example.com/about',
            style: 'text',
          },
        ]}
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await checkButtons(canvasElement, 5);
  },
};

/**
 * The reference page: an orange gradient card with its button row. The
 * buttons take the card's own colour, turned inside out so they still
 * stand out on it.
 */
export const OnAGradientCard: Story = {
  render: () => (
    <LinkCard
      href="https://example.com/portfolio"
      title="See my portfolio"
      detail="Brands I’ve built with AI."
      tileStyle="plain"
      arrow={false}
      surface={{
        fill: 'gradient',
        color: '#dc6530',
        ink: 'light',
        shadow: 'lg',
      }}
      actions={[{ label: 'See the work', href: 'https://example.com/work' }]}
    />
  ),
  play: async ({ canvasElement }) => {
    const [button] = await checkButtons(canvasElement, 1);
    const card = canvasElement.querySelector<HTMLElement>('[data-surface]')!;
    // The filled button isn't drawn in the card's own colour.
    await expect(getComputedStyle(button).backgroundColor).not.toBe(
      getComputedStyle(card).backgroundColor
    );
  },
};

/** No buttons set: the card is drawn exactly as before. */
export const NoButtons: Story = {
  args: { actions: [] },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-card-actions]')).toBeNull();
  },
};

/**
 * A button across the card ending in an arrow (from the reference page
 * rebuild): the words at the start, the arrow at the end, and a price
 * struck through in the detail line.
 */
export const AcrossWithArrow: Story = {
  args: {
    href: 'https://example.com/bundle',
    title: 'Every guide, one payment',
    detail: 'instead of ~~$90~~ · save $30',
    actions: [
      {
        label: 'Get the bundle',
        href: 'https://example.com/bundle',
        width: 'full',
        arrow: true,
      },
    ],
  },
  play: async ({ canvasElement }) => {
    const [main] = await checkButtons(canvasElement, 1);
    await expect(main.querySelector('[data-button-arrow]')).not.toBeNull();
    const card = main.closest('[data-block]')!;
    // Across the card: as wide as the card's own content.
    await expect(main.getBoundingClientRect().width).toBeGreaterThan(
      card.getBoundingClientRect().width * 0.6
    );
    await expect(canvasElement.querySelector('s')?.textContent).toBe('$90');
  },
};

/**
 * The card's own button style (ui#307), set to the customisation test's
 * values with settings only: a pale fill and dark orange words used
 * exactly, 44 px tall (the test's 40 px is under the least a button may be), 12 px corners, the heading font at 800 and 16 px,
 * and a chevron for the arrow.
 */
export const WithItsOwnButtonStyle: Story = {
  render: () => (
    <LinkCard
      href="https://example.com/presets"
      title="Lightroom presets"
      detail="12 warm film looks for travel photos"
      tileStyle="plain"
      arrow={false}
      surface={{ fill: 'gradient', color: '#dc6530', ink: 'light' }}
      buttonStyle={{
        fill: '#FFF8F1',
        ink: '#9A3D1A',
        height: 44,
        radius: 12,
        family: 'heading',
        weight: '800',
        size: 16,
        arrow: 'chevron',
      }}
      actions={[
        {
          label: 'Get the presets',
          href: 'https://example.com/buy',
          width: 'full',
          arrow: true,
        },
      ]}
    />
  ),
  play: async ({ canvasElement }) => {
    const [button] = await checkButtons(canvasElement, 1);
    const css = getComputedStyle(button);
    await expect(css.backgroundColor).toBe('rgb(255, 248, 241)');
    await expect(css.color).toBe('rgb(154, 61, 26)');
    await expect(css.borderTopLeftRadius).toBe('12px');
    await expect(css.fontWeight).toBe('800');
    await expect(css.fontSize).toBe('16px');
  },
};

/**
 * Buttons that start with an icon from the set (ui#325), in each button
 * style's own text colour. The second button has none.
 */
export const WithIcons: Story = {
  args: {
    actions: [
      {
        label: 'Buy ticket',
        href: 'https://example.com/tickets',
        icon: 'ticket',
      },
      {
        label: 'Watch trailer',
        href: 'https://example.com/trailer',
        icon: 'play',
        style: 'soft',
      },
    ],
  },
  play: async ({ canvasElement }) => {
    const buttons = await checkButtons(canvasElement, 2);
    for (const button of buttons) {
      const icon = button.querySelector<SVGElement>('[data-site-icon]');
      await expect(icon).not.toBeNull();
      await expect(getComputedStyle(icon!).color).toBe(
        getComputedStyle(button).color
      );
    }
  },
};

/**
 * A button that starts with the creator's own icon (ui#325), cleaned and
 * drawn in the button's own text colour, over the icon from the set.
 */
export const WithOwnIcon: Story = {
  args: {
    actions: [
      {
        label: 'Visit the garden',
        href: 'https://example.com/garden',
        icon: 'ticket',
        iconSvg: cleanOwnIcon(
          '<svg viewBox="0 0 24 24"><path fill="#15803d" d="M20 4c-9 0-15 5-15 12 0 2 1 4 2 4 6 0 13-6 13-16z"/></svg>'
        ).svg,
      },
    ],
  },
  play: async ({ canvasElement }) => {
    const [button] = await checkButtons(canvasElement, 1);
    await expect(button.querySelector('[data-site-icon]')).toBeNull();
    const icon = button.querySelector<SVGElement>('[data-own-icon]');
    await expect(icon).not.toBeNull();
    await expect(getComputedStyle(icon!.querySelector('path')!).fill).toBe(
      getComputedStyle(button).color
    );
  },
};
