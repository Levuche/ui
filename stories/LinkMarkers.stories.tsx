import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { CreatorHeader, FeaturedLink, LinkCard, LinkList } from '../src';

/*
 * Icons and markers (C16): what a link shows at its far end (a round arrow,
 * ↗ for another site, either by its address, or nothing), small icon tiles
 * in their own colour, and the verified tick in its own colour. Each one is
 * optional; left out, a section draws as it did.
 */

const meta = {
  title: 'System/Link markers',
  component: LinkList,
  args: {
    tileStyle: 'outline',
    tileAlign: 'center',
    marker: 'auto',
    iconColor: '#ffd9c2',
    links: [
      { label: 'Free guides', href: '#guides', emoji: '📘' },
      { label: 'Templates', href: '/templates', emoji: '🧩' },
      { label: 'Portfolio', href: 'https://example.com', emoji: '🎨' },
    ],
  },
} satisfies Meta<typeof LinkList>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The clone test's rows: peach icon tiles, an arrow or ↗ by the address. */
export const Rows: Story = {
  play: async ({ canvasElement }) => {
    const external = canvasElement.querySelectorAll(
      '[data-link-marker="external"]'
    );
    await expect(external).toHaveLength(1);
    const link = external[0]!.closest('a')!;
    await expect(link.getAttribute('href')).toBe('https://example.com');
    // ↗ is read after the link's words, not told by its look alone.
    await expect(link.textContent).toContain('(another site)');
    const tiles =
      canvasElement.querySelectorAll<HTMLElement>('[data-icon-tile]');
    await expect(tiles).toHaveLength(3);
    await expect(getComputedStyle(tiles[0]!).backgroundColor).toBe(
      'rgb(255, 217, 194)'
    );
  },
};

/** "Start with the free stuff": three cards to other sites, each marked ↗. */
export const OtherSites: Story = {
  args: {
    columns: 3,
    marker: 'external',
    iconColor: undefined,
    links: [
      { label: 'Notion template', href: 'https://example.com/notion' },
      { label: 'Prompt pack', href: 'https://example.com/prompts' },
      { label: 'Starter kit', href: 'https://example.com/kit' },
    ],
  },
};

/** A link card and a featured link with ↗, and a card with no marker. */
export const Cards: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <LinkCard
        href="https://example.com"
        title="My YouTube channel"
        look="text"
        marker="auto"
        media={{ type: 'icon', icon: '▶️', color: '#ffd9c2' }}
      />
      <LinkCard href="/about" title="About me" look="text" marker="none" />
      <FeaturedLink
        href="https://example.com/launch"
        title="The new course"
        marker="external"
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expect(
      canvasElement.querySelectorAll('[data-link-marker="external"]')
    ).toHaveLength(2);
    const icon = canvasElement.querySelector<HTMLElement>(
      '[data-card-media-icon]'
    )!;
    await expect(getComputedStyle(icon).backgroundColor).toBe(
      'rgb(255, 217, 194)'
    );
  },
};

/** A blue verified tick, its check kept white. */
export const BlueTick: Story = {
  render: () => (
    <CreatorHeader name="Gui Paulino" verified verifiedColor="#1d9bf0" />
  ),
  play: async ({ canvasElement }) => {
    const tick = canvasElement.querySelector<HTMLElement>('[role="img"]')!;
    await expect(getComputedStyle(tick).color).toBe('rgb(255, 255, 255)');
  },
};
