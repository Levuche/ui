import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import {
  BADGE_STYLES,
  CreatorTheme,
  FeaturedLink,
  LinkCard,
  LinkList,
  PLACE_ANCHORS,
  PreviewMode,
  SectionBadge,
  TextBlock,
} from '../src';

/*
 * A badge on any section (BlockLook.tag): a short label in a colour, above
 * the content, pinned inside a corner or edge, or across the edge like a
 * sticker, with an optional tilt and a date after which it hides. Every
 * section takes it, drawn by <Block>.
 */
const meta = {
  title: 'System/Badges',
  component: LinkCard,
  args: {
    href: 'https://example.com/guides',
    title: 'Guides from $12',
    detail: 'Thirteen short guides, or all of them for $49.',
  },
} satisfies Meta<typeof LinkCard>;

export default meta;
type Story = StoryObj<typeof meta>;

const GREEN = '#16a34a';

/** A plain picture drawn here, so the story loads nothing from elsewhere. */
const COVER = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><rect width="320" height="180" fill="#7c3aed"/></svg>'
)}`;

/** Above the content, inside a corner, and across the edge. */
export const EveryPlace: Story = {
  render: (args) => (
    <div className="flex flex-col gap-8 p-4">
      <LinkCard {...args} tag={{ text: 'New' }} />
      <LinkCard {...args} tag={{ text: 'Sold out', place: 'inside' }} />
      <LinkCard
        {...args}
        tag={{ text: 'Most popular', place: 'edge', corner: 'top-start' }}
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const badges = [
      ...canvasElement.querySelectorAll<HTMLElement>('[data-badge]'),
    ];
    await expect(badges).toHaveLength(3);
    // Above: in the flow. Pinned: placed on the section.
    await expect(getComputedStyle(badges[0]!).position).toBe('static');
    await expect(getComputedStyle(badges[1]!).position).toBe('absolute');
    const card = badges[2]!.parentElement!;
    // Across the edge: it rises above the section's top.
    await expect(badges[2]!.getBoundingClientRect().top).toBeLessThan(
      card.getBoundingClientRect().top
    );
  },
};

/** Every corner and edge, inside and across it. */
export const EveryCorner: Story = {
  render: (args) => (
    <div className="grid grid-cols-1 gap-10 p-6 sm:grid-cols-2">
      {PLACE_ANCHORS.flatMap((corner) =>
        (['inside', 'edge'] as const).map((place) => (
          <LinkCard
            key={`${corner}-${place}`}
            {...args}
            title={`${corner}, ${place}`}
            tag={{ text: 'Live now', place, corner }}
          />
        ))
      )}
    </div>
  ),
};

/** Each style, in the page's button colour and in a green of its own. */
export const StylesAndColours: Story = {
  render: (args) => (
    <div className="flex flex-col gap-4">
      {BADGE_STYLES.flatMap((style) => [
        <LinkCard
          key={style}
          {...args}
          title={`${style}, page colour`}
          tag={{ text: 'Limited spots', style }}
        />,
        <LinkCard
          key={`${style}-green`}
          {...args}
          title={`${style}, green`}
          tag={{ text: 'Limited spots', style, color: GREEN }}
        />,
      ])}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const solid = canvasElement.querySelector<HTMLElement>(
      '[data-badge="solid"][data-badge-own]'
    )!;
    // Words in the ink worked out for this green, not the page's.
    await expect(solid.style.getPropertyValue('--badge-ink')).not.toBe('');
    await expect(getComputedStyle(solid).color).not.toBe(
      getComputedStyle(solid).backgroundColor
    );
    const outline = canvasElement.querySelector<HTMLElement>(
      '[data-badge="outline"]'
    )!;
    await expect(getComputedStyle(outline).boxShadow).toMatch(/inset/);
  },
};

/**
 * The reference page: a tilted green "★ Most popular" across the top
 * corner of an orange gradient card, and "New" on a card with a picture.
 */
export const OnACard: Story = {
  render: (args) => (
    <div className="flex flex-col gap-10 p-6">
      <LinkCard
        {...args}
        surface={{ fill: 'gradient', color: '#dc6530', ink: 'light' }}
        tag={{
          text: '★ Most popular',
          color: GREEN,
          place: 'edge',
          corner: 'top-start',
          tilt: -4,
        }}
      />
      <FeaturedLink
        href="https://example.com/guide"
        title="The prompt guide"
        detail="Twelve pages, free."
        image={COVER}
        tag={{ text: 'New', place: 'edge', corner: 'top-end', tilt: 3 }}
      />
      <TextBlock
        text="Everything I use to plan a week, in one page."
        tag={{ text: 'Free', style: 'soft' }}
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const tilted = canvasElement.querySelector<HTMLElement>(
      '[data-badge][data-place="top-start"]'
    )!;
    await expect(getComputedStyle(tilted).rotate).toBe('-4deg');
    // A card that clips its picture lets a badge across its edge show.
    const featured = canvasElement.querySelector<HTMLElement>(
      '[data-block="featured-link"]'
    )!;
    await expect(getComputedStyle(featured).overflow).toBe('visible');
  },
};

/** Right to left: corners mirror and the tilt leans the other way. */
export const RightToLeft: Story = {
  render: (args) => (
    <div dir="rtl" className="p-6">
      <LinkCard
        {...args}
        title="الأدلة"
        detail="ثلاثة عشر دليلاً قصيراً."
        tag={{ text: 'جديد', place: 'edge', corner: 'top-start', tilt: -4 }}
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const badge = canvasElement.querySelector<HTMLElement>('[data-badge]')!;
    const card = badge.parentElement!.getBoundingClientRect();
    // Start is the right in Arabic.
    await expect(badge.getBoundingClientRect().right).toBeGreaterThan(
      card.right
    );
    await expect(getComputedStyle(badge).rotate).toBe('4deg');
  },
};

/**
 * Its own details (#310), the test's badge with settings only: a green
 * fill, a 2 px cream line, 11 px capitals with letter spacing, moved a
 * little off its corner; and the same badge on a link list row.
 */
export const ItsOwnDetails: Story = {
  render: (args) => {
    const badge = {
      text: 'New',
      color: '#2E8B4E',
      line: '#FFF4E0',
      lineWidth: 2,
      size: 11,
      spacing: 1.3,
      caps: true,
    };
    return (
      <div className="flex flex-col gap-8 p-6">
        <LinkCard
          {...args}
          tag={{ ...badge, place: 'edge', corner: 'top-end', x: -12, y: 2 }}
        />
        <LinkList
          links={[
            { label: 'Lightroom presets', href: 'https://example.com/a' },
            {
              label: 'Film guide',
              href: 'https://example.com/b',
              tag: { ...badge, place: 'inside', corner: 'end' },
            },
          ]}
        />
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const badges = [
      ...canvasElement.querySelectorAll<HTMLElement>('[data-badge]'),
    ];
    await expect(badges).toHaveLength(2);
    for (const badge of badges) {
      const style = getComputedStyle(badge);
      await expect(style.borderTopWidth).toBe('2px');
      await expect(style.fontSize).toBe('11px');
      await expect(style.textTransform).toBe('uppercase');
    }
  },
};

/**
 * Its own colour in dark mode (ui#324): a deep green on light, a pale green
 * on dark, each with words worked out to read on it. A soft tint and an
 * outline keep the page's words.
 */
export const InDarkMode: Story = {
  name: 'Its own colour in dark mode',
  render: (args) => (
    <div className="grid gap-4 sm:grid-cols-2">
      {(['light', 'dark'] as const).map((scheme) => (
        <CreatorTheme
          key={scheme}
          theme={{ scheme: 'auto' }}
          scheme={scheme}
          data-version={scheme}
          className="flex flex-col gap-6 p-5"
        >
          {BADGE_STYLES.map((style) => (
            <LinkCard
              key={style}
              {...args}
              tag={{
                text: 'New',
                color: '#2E8B4E',
                darkColor: '#9be7b4',
                style,
              }}
            />
          ))}
        </CreatorTheme>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const solid = (scheme: string) =>
      canvasElement.querySelector<HTMLElement>(
        `[data-version="${scheme}"] [data-badge="solid"]`
      )!;
    const colour = (el: HTMLElement) =>
      getComputedStyle(el).getPropertyValue('--badge-color').trim();
    await expect(solid('dark')).toHaveAttribute('data-badge-dark', '');
    await expect(colour(solid('dark'))).toBe(
      solid('dark').style.getPropertyValue('--badge-dark-color')
    );
    await expect(colour(solid('light'))).toBe(
      solid('light').style.getPropertyValue('--badge-color')
    );
  },
};

/** Past its date: gone from the page, struck through in the editor. */
export const PastItsDate: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <div data-testid="live">
        <SectionBadge badge={{ text: 'Last 3 days', until: '2001-01-01' }} />
      </div>
      <PreviewMode>
        <div data-testid="editor">
          <SectionBadge badge={{ text: 'Last 3 days', until: '2001-01-01' }} />
        </div>
      </PreviewMode>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const live = canvasElement.querySelector('[data-testid="live"]')!;
    await expect(live.querySelector('[data-badge]')).toBeNull();
    const editor = canvasElement.querySelector('[data-testid="editor"]')!;
    const ended = editor.querySelector<HTMLElement>('[data-badge-ended]')!;
    await expect(ended).not.toBeNull();
    // Struck through, not faded, so it still reads.
    await expect(getComputedStyle(ended).textDecorationLine).toBe(
      'line-through'
    );
    await expect(getComputedStyle(ended).opacity).toBe('1');
  },
};
