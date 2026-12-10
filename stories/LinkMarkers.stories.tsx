import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import {
  CreatorHeader,
  FeaturedLink,
  GlobeIcon,
  LinkCard,
  LinkList,
} from '../src';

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

/**
 * The rows' own style (#313), the test's rows with settings only: a cream
 * fill, a 1 px orange line, 18 px corners, 67 px tall, 50 px tiles, orange
 * icons at 19 px (a shade deeper, so they reach 3:1 on the tile) and a
 * 40 px arrow circle with a line.
 */
export const RowStyle: Story = {
  args: {
    tileStyle: 'filled',
    tileAlign: 'start',
    marker: 'arrow',
    iconColor: '#FBE3D3',
    links: [
      { label: 'My site', href: '/site', icon: <GlobeIcon /> },
      { label: 'Book a call', href: '/call', icon: <GlobeIcon /> },
    ],
    rowStyle: {
      fill: '#FFFCF7',
      line: '#DC6530',
      lineWidth: 1,
      radius: 18,
      height: 67,
      padding: 7,
      tileSize: 50,
      icon: '#DC6530',
      iconSize: 19,
      arrowSize: 40,
      arrowLineWidth: 1.5,
    },
  },
  play: async ({ canvasElement }) => {
    const row = canvasElement.querySelector<HTMLElement>(
      'a[data-variant="row"]'
    )!;
    await expect(row.offsetHeight).toBeGreaterThanOrEqual(67);
    await expect(getComputedStyle(row).borderTopLeftRadius).toBe('18px');
    const tile = row.querySelector<HTMLElement>('[data-row-tile]')!;
    await expect(tile.offsetWidth).toBe(50);
    const arrow = row.querySelector<HTMLElement>(
      ':scope > .rounded-full:last-child'
    )!;
    await expect(arrow.offsetWidth).toBe(40);
  },
};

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
