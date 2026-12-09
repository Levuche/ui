import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import {
  CreatorTheme,
  LinkCard,
  SiteGrid,
  SitePage,
  SITE_WIDTH_PRESETS,
  SectionHeading,
  TextBlock,
  type SiteTheme,
} from '../src';

/*
 * Sizing for a whole site (C18): how wide the page's content grows, the
 * space between its sections and exactly how round cards and buttons are,
 * each in px. Left unset, every page draws as it did.
 */
const meta = {
  title: 'System/Sizing',
  component: CreatorTheme,
  tags: ['autodocs'],
} satisfies Meta<typeof CreatorTheme>;

export default meta;
type Story = StoryObj<typeof meta>;

function Column({ label, theme }: { label: string; theme: SiteTheme }) {
  return (
    <CreatorTheme theme={theme} data-page={label} className="p-6">
      <SitePage>
        <div>
          <LinkCard href="https://example.com" title={label} tone="accent" />
        </div>
        <div>
          <LinkCard href="https://example.com" title="Book a free call" />
        </div>
      </SitePage>
    </CreatorTheme>
  );
}

/** A narrow link column with tight sections and 22 px corners, and the usual page. */
export const NarrowColumn: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <Column
        label="488 px, 12 px apart, 22 px corners"
        theme={{ width: 488, sectionGap: 12, radius: 22 }}
      />
      <Column label="As before" theme={{}} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const [sized, plain] = [
      ...canvasElement.querySelectorAll<HTMLElement>('[data-page]'),
    ];
    const column = (page: HTMLElement) =>
      page.querySelector<HTMLElement>('[data-site-page]')!;
    await expect(column(sized!).getBoundingClientRect().width).toBeLessThan(
      489
    );
    await expect(getComputedStyle(column(sized!)).rowGap).toBe('12px');
    await expect(getComputedStyle(column(plain!)).rowGap).toBe('24px');
    const corner = (page: HTMLElement) =>
      getComputedStyle(page.querySelector('[data-block] .rounded-block')!)
        .borderTopLeftRadius;
    await expect(corner(sized!)).toBe('22px');
  },
};

/**
 * A section's own space (#309): a heading that sits tight on the card under
 * it, and a group set apart below, with settings only.
 */
export const SectionSpace: Story = {
  render: () => (
    <CreatorTheme theme={{}} className="p-6">
      <SitePage>
        <SectionHeading title="My presets" space={{ bottom: 4 }} />
        <LinkCard
          href="https://example.com/a"
          title="Warm film"
          space={{ top: 4 }}
        />
        <LinkCard
          href="https://example.com/b"
          title="Cold film"
          space={{ bottom: 48 }}
        />
        <LinkCard
          href="https://example.com/c"
          title="Book a call"
          tone="accent"
        />
      </SitePage>
    </CreatorTheme>
  ),
  play: async ({ canvasElement }) => {
    const boxes = [
      ...canvasElement.querySelectorAll<HTMLElement>('[data-site-page] > *'),
    ].map((el) => el.getBoundingClientRect());
    const between = (i: number) =>
      Math.round(boxes[i + 1]!.top - boxes[i]!.bottom);
    await expect(between(0)).toBe(4);
    await expect(between(1)).toBe(24);
    await expect(between(2)).toBe(48);
  },
};

/** A wide portfolio: a grid as wide as the screen allows, airy gaps. */
export const WidePortfolio: Story = {
  render: () => (
    <CreatorTheme
      theme={{ width: SITE_WIDTH_PRESETS.grid, sectionGap: 40, radius: 4 }}
      className="p-6"
    >
      <SiteGrid
        blocks={['Brand film', 'Lookbook', 'Packaging', 'Campaign'].map(
          (title) => ({
            id: title,
            kind: 'card' as const,
            children: <TextBlock text={`${title}: 40 px apart.`} />,
          })
        )}
      />
    </CreatorTheme>
  ),
  play: async ({ canvasElement }) => {
    const block = canvasElement.querySelector('[data-grid-block]')!;
    await expect(getComputedStyle(block).marginBottom).toBe('40px');
  },
};
