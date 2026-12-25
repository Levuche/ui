import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import { Collection, type CollectionItem } from '../src';
import { expectTapSize } from './expect-tap-size';
import { onScreen } from './screens';

/*
 * The collection section (C8 of the reference page rebuild test): many items as
 * a list, a grid or a row to scroll, each a small card with the shared card
 * groups, and an optional closing row such as a bundle of them all.
 */

/** A plain picture in one colour, so stories need no network. */
const picture = (fill: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 4"><rect width="4" height="4" fill="${fill}"/></svg>`
  )}`;

const ITEMS: CollectionItem[] = [
  {
    title: 'Travel presets',
    detail: 'Twelve looks for sunny days.',
    image: picture('#c2410c'),
    price: { value: '$19', was: '$29' },
    href: '#presets',
    tag: { text: 'Best seller' },
  },
  {
    title: 'Editing course',
    detail: 'Six lessons, at your own pace.',
    image: picture('#0f766e'),
    price: { value: '$49', note: 'one-time' },
    href: '#course',
  },
  {
    title: 'Night sky presets',
    image: picture('#4338ca'),
    price: { value: '$15' },
    href: '#night',
    surface: { fill: 'solid', color: '#1f2a44' },
  },
  {
    title: 'Monthly critique',
    detail: 'Send three photos, get notes back.',
    image: picture('#be123c'),
    price: { value: '$9', period: 'month' },
    actions: [
      { label: 'Join', href: '#join' },
      { label: 'Sample notes', href: '#notes' },
    ],
  },
];

const meta = {
  title: 'Blocks/Collection',
  component: Collection,
  tags: ['autodocs'],
  args: {
    title: 'Presets and courses',
    detail: 'Everything I use to edit my photos.',
    items: ITEMS,
    end: {
      title: 'Or get all four for $69',
      detail: 'Save $33 on the bundle.',
      href: '#bundle',
    },
  },
} satisfies Meta<typeof Collection>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One under another, with a small picture at the start. */
export const List: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('listitem')).toHaveLength(4);
    const course = canvas.getByRole('link', { name: /Editing course/ });
    await expect(course).toHaveAttribute('href', '#course');
    await expectTapSize(course, 'item');
    await expect(
      canvas.getByRole('link', { name: /get all four/ })
    ).toHaveAttribute('href', '#bundle');
  },
};

/** Two to a row on a phone, three from a tablet up. */
export const Grid: Story = {
  args: { itemLayout: 'grid', perPhone: 2, perTablet: 3, perComputer: 3 },
  play: async ({ canvasElement }) => {
    await expect(
      canvasElement.querySelector('[data-items="grid"]')
    ).not.toBeNull();
  },
};

/**
 * A sale price in a pill filled with the page's link colour: the "Save"
 * words take the pill's own words colour, so they still show (ui#360).
 */
export const SaleOnALinkColouredPill: Story = {
  args: {
    priceStyle: { shape: 'pill', fill: '#2563eb' },
    items: [
      {
        title: 'Editing course',
        price: { value: '₹999', was: '₹1499' },
        href: '#sale',
      },
    ],
    end: undefined,
  },
  play: async ({ canvasElement }) => {
    const save = canvasElement.querySelector<HTMLElement>('[data-price-save]');
    await expect(save).not.toBeNull();
    const pill = save!.closest<HTMLElement>('[data-card-price]')!;
    await expect(getComputedStyle(save!).color).not.toBe(
      getComputedStyle(pill).backgroundColor
    );
  },
};

/**
 * Big titles in a two-up grid on a phone keep their words whole: the title
 * shrinks with the card, never below 18 px, and breaks only a word longer
 * than the whole line (ui#361).
 */
export const BigTitlesOnAPhone: Story = {
  args: {
    itemLayout: 'grid',
    perPhone: 2,
    titleStyle: { size: 26 },
    items: [
      'Nachtblume',
      'Three-video bundle',
      'Pocket to-do',
      'coordination',
    ].map((title, n) => ({
      title,
      price: { value: '$19', was: '$29' },
      href: `#big-${n}`,
    })),
    end: undefined,
  },
  globals: onScreen('phone'),
  play: async ({ canvasElement }) => {
    const title = canvasElement.querySelector<HTMLElement>(
      '[data-item-card] [data-part="title"]'
    );
    await expect(title).not.toBeNull();
    await expect(getComputedStyle(title!).overflowWrap).toBe('break-word');
  },
};

/** Treats with an emoji icon beside their names, as a bakery's page has. */
const TREATS: CollectionItem[] = (
  [
    ['🍿', 'White chocolate peppermint popcorn'],
    ['🍪', 'Snickerdoodles'],
    ['🧁', 'Vanilla, peppermint and hot cocoa macarons'],
    ['❤️', 'Meringue cookies'],
    ['💚', 'Gingerbread cookie cups'],
  ] as const
).map(([icon, title]) => ({
  title,
  media: { type: 'icon' as const, icon },
}));

/** Each title word drawn on how many lines: more than one is a split. */
function splitWords(root: HTMLElement) {
  return [...root.querySelectorAll('[data-item-card] [data-part="title"]')]
    .flatMap((title) => {
      const text = title.firstChild;
      if (!text || text.nodeType !== Node.TEXT_NODE) return [];
      const all = text.textContent ?? '';
      let at = 0;
      return all.split(/[\s-]+/).map((word) => {
        const start = all.indexOf(word, at);
        at = start + word.length;
        const range = document.createRange();
        range.setStart(text, start);
        range.setEnd(text, at);
        const tops = new Set(
          [...range.getClientRects()].map((r) => Math.round(r.top))
        );
        return { word, lines: tops.size };
      });
    })
    .filter((w) => w.lines > 1)
    .map((w) => w.word);
}

/**
 * An icon beside each item's words, two to a row on a phone and three from a
 * tablet up. Where a card is too narrow for the words beside the icon, the
 * icon goes on top and the words under it, so no word splits (app#1180). A
 * wide card keeps the icon beside the words. Pick a screen in the toolbar.
 */
export const IconsBesideTheWords: Story = {
  args: {
    title: 'Inside the box',
    detail: undefined,
    itemLayout: 'grid',
    perPhone: 2,
    perTablet: 3,
    perComputer: 3,
    items: TREATS,
    end: undefined,
  },
  play: async ({ canvasElement }) => {
    await expect(splitWords(canvasElement)).toEqual([]);
  },
};

/** The same on a phone: every icon sits above its words. */
export const IconsOnAPhone: Story = {
  args: IconsBesideTheWords.args,
  globals: onScreen('phone'),
  play: async ({ canvasElement }) => {
    await expect(splitWords(canvasElement)).toEqual([]);
    for (const card of canvasElement.querySelectorAll('[data-item-card]')) {
      const icon = card.querySelector('[data-card-media-icon]')!;
      const title = card.querySelector('[data-part="title"]')!;
      await expect(icon.getBoundingClientRect().bottom).toBeLessThanOrEqual(
        title.getBoundingClientRect().top
      );
    }
  },
};

/** Items of different heights fitted together. */
export const Masonry: Story = {
  args: { itemLayout: 'masonry', perPhone: 2, perTablet: 3, perComputer: 3 },
  play: async ({ canvasElement }) => {
    await expect(
      canvasElement.querySelector('[data-items="masonry"]')
    ).not.toBeNull();
  },
};

/** A page saved with the old settings draws as it did. */
export const SavedWithOldSettings: Story = {
  args: { layout: 'grid', columns: 3 },
  play: async ({ canvasElement }) => {
    const list = canvasElement.querySelector<HTMLElement>(
      '[data-items="grid"]'
    );
    await expect(list).not.toBeNull();
    await expect(list!.style.getPropertyValue('--items-tablet')).toBe('3');
  },
};

/**
 * A row to scroll: Tab reaches it, the arrow keys move it, each item snaps
 * into place, and it never moves by itself.
 */
export const RowToScroll: Story = {
  args: {
    itemLayout: 'carousel',
    perTablet: 3,
    perComputer: 3,
    ratio: 'portrait',
  },
  play: async ({ canvas }) => {
    const row = canvas.getByRole('region', { name: 'Presets and courses' });
    const start = row.scrollLeft;
    // Nothing moves on its own.
    await new Promise((resolve) => setTimeout(resolve, 600));
    await expect(row.scrollLeft).toBe(start);
    // The row itself takes focus, so the keyboard can scroll it.
    row.focus();
    await expect(row).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(getComputedStyle(row).scrollSnapType).toContain('mandatory');
  },
};

/** Nothing to show takes no space. */
export const Empty: Story = {
  args: { items: [], end: undefined },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-block]')).toBeNull();
  },
};
