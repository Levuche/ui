import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { CreatorTheme, Testimonials, type ItemLayoutProps } from '../src';

/*
 * How a list section lays out its items (item-layout.ts): one under
 * another, a grid, a row to swipe or masonry, with its own count on a
 * phone, a tablet and a computer. Each frame below is a page as wide as the
 * editor's previews (390, 820 and 1200 px), so the count follows the frame,
 * not the window.
 */

const QUOTES = [
  'The prompts saved me a whole week of planning.',
  'Short, clear and fun. My students love these.',
  'I came for the reel pack and stayed for the weekly notes. Every one of them has given me something to try the same day, and my views have doubled since March.',
  'Worth it.',
  'The templates look like I paid a designer.',
  'Clear answers, fast replies, and the calls are always on time.',
].map((quote, i) => ({
  quote,
  name: ['Meera K.', 'Arjun S.', 'Lena P.', 'Sam O.', 'Ira D.', 'Tom W.'][i],
  detail: i % 2 ? 'Insiders member' : 'Bought the reel pack',
  rating: 5,
}));

const SCREENS = { phone: 390, tablet: 820, computer: 1200 } as const;

function Frames(layout: ItemLayoutProps) {
  return (
    <div className="flex flex-col gap-8 p-4">
      {Object.entries(SCREENS).map(([screen, width]) => (
        <section key={screen} className="flex flex-col gap-2">
          <h2 className="m-0 text-sm font-bold">
            {screen} ({width} px)
          </h2>
          <CreatorTheme
            data-testid={screen}
            style={{ width }}
            className="border-site-border border p-4"
          >
            <Testimonials items={QUOTES} {...layout} />
          </CreatorTheme>
        </section>
      ))}
    </div>
  );
}

const meta = {
  title: 'System/Item layouts',
  component: Frames,
  parameters: { frame: 'wide' },
} satisfies Meta<typeof Frames>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Items in the first row of a list, by where they start. */
const firstRow = (frame: HTMLElement) => {
  const items = [...frame.querySelectorAll<HTMLElement>('[data-items] > li')];
  const top = items[0].getBoundingClientRect().top;
  return items.filter((li) => li.getBoundingClientRect().top === top).length;
};

/** One under another, as sections drew before: one to a row everywhere. */
export const Stack: Story = {
  args: { itemLayout: 'stack' },
  play: async ({ canvas }) => {
    for (const screen of Object.keys(SCREENS))
      await expect(firstRow(canvas.getByTestId(screen))).toBe(1);
  },
};

/** A grid of 1 on a phone, 2 on a tablet and 3 on a computer. */
export const Grid: Story = {
  args: { itemLayout: 'grid', perPhone: 1, perTablet: 2, perComputer: 3 },
  play: async ({ canvas }) => {
    await expect(firstRow(canvas.getByTestId('phone'))).toBe(1);
    await expect(firstRow(canvas.getByTestId('tablet'))).toBe(2);
    await expect(firstRow(canvas.getByTestId('computer'))).toBe(3);
  },
};

/**
 * A count past what fits: each item stays at least 12rem wide, so a phone
 * set to 3 shows 1 and a tablet set to 4 shows 3 (820 px less padding).
 */
export const NeverSquashed: Story = {
  args: { itemLayout: 'grid', perPhone: 3, perTablet: 4, perComputer: 6 },
  play: async ({ canvas }) => {
    for (const screen of Object.keys(SCREENS)) {
      const items = canvas
        .getByTestId(screen)
        .querySelectorAll<HTMLElement>('[data-items] > li');
      for (const li of items)
        await expect(li.getBoundingClientRect().width).toBeGreaterThanOrEqual(
          12 * 16 - 1
        );
    }
  },
};

/**
 * A row to swipe: whole items as the count says, plus part of the next one,
 * in a focusable region that snaps to each item and never moves by itself.
 */
export const Swipe: Story = {
  args: { itemLayout: 'carousel', perPhone: 1, perTablet: 2, perComputer: 3 },
  play: async ({ canvas }) => {
    for (const [screen, n] of [
      ['phone', 1],
      ['tablet', 2],
      ['computer', 3],
    ] as const) {
      const frame = canvas.getByTestId(screen);
      const track = frame.querySelector<HTMLElement>('[data-items-track]')!;
      await expect(track).toHaveAttribute('role', 'region');
      await expect(track).toHaveAttribute('tabindex', '0');
      await expect(track).toHaveAccessibleName('Scroll sideways for more');
      await expect(getComputedStyle(track).scrollSnapType).toContain(
        'mandatory'
      );
      await expect(track.scrollWidth).toBeGreaterThan(track.clientWidth);
      const box = track.getBoundingClientRect();
      const items = [...track.querySelectorAll<HTMLElement>('li')];
      const whole = items.filter(
        (li) => li.getBoundingClientRect().right <= box.right + 1
      );
      await expect(whole).toHaveLength(n);
      // The next one peeks in.
      await expect(items[n].getBoundingClientRect().left).toBeLessThan(
        box.right
      );
    }
  },
};

/** No peek: the count fills the row exactly. */
export const SwipeNoPeek: Story = {
  args: { itemLayout: 'carousel', peek: false, arrows: false, dots: false },
  play: async ({ canvas }) => {
    const track = canvas
      .getByTestId('tablet')
      .querySelector<HTMLElement>('[data-items-track]')!;
    const box = track.getBoundingClientRect();
    const third = track.querySelectorAll<HTMLElement>('li')[2];
    await expect(third.getBoundingClientRect().left).toBeGreaterThanOrEqual(
      box.right - 1
    );
    await expect(track).not.toHaveAttribute('data-dots');
    await expect(track.querySelector('[data-item-label]')).toBeNull();
  },
};

/** Columns of quotes of different lengths, packed with no gaps under the short ones. */
export const Masonry: Story = {
  args: { itemLayout: 'masonry', perPhone: 1, perTablet: 2, perComputer: 3 },
  play: async ({ canvas }) => {
    const lefts = (screen: string) =>
      new Set(
        [
          ...canvas
            .getByTestId(screen)
            .querySelectorAll<HTMLElement>('[data-items] > li'),
        ].map((li) => Math.round(li.getBoundingClientRect().left))
      ).size;
    await expect(lefts('phone')).toBe(1);
    await expect(lefts('tablet')).toBe(2);
    await expect(lefts('computer')).toBe(3);
  },
};
