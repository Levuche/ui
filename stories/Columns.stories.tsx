import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { SampleColumnsPage } from './sample-columns';
import { SCREENS, onScreen, type ScreenName } from './screens';

/*
 * The sample creator's page in columns (ui#507): one column on a phone, two
 * on a tablet and three on a computer. The profile, the bands and the
 * newsletter go across; the video, the photos and the testimonials take two
 * columns where there are three; the two buttons stack in one column; every
 * row is full, in page order.
 */
const meta = {
  title: 'Pages/Column page',
  component: SampleColumnsPage,
  parameters: { layout: 'fullscreen', frame: 'wide' },
} satisfies Meta<typeof SampleColumnsPage>;

export default meta;
type Story = StoryObj<typeof meta>;

type Box = { left: number; right: number; top: number; bottom: number };

function boxOf(root: HTMLElement, id: string): Box {
  const element = root.querySelector(`[data-columns-block="${id}"]`);
  if (!element) throw new Error(`No section ${id}`);
  return element.getBoundingClientRect();
}

const near = (a: number, b: number) => Math.abs(a - b) <= 1;

/*
 * On every screen: the window is the screen's width, the page never scrolls
 * sideways, no two sections cover each other, and every row reaches both
 * edges of the page, so no row has a hole.
 */
async function expectColumnsFit(root: HTMLElement, screen: ScreenName) {
  await expect(window.innerWidth).toBe(
    Number.parseInt(SCREENS[screen].styles.width, 10)
  );
  const page = document.documentElement;
  await expect(page.scrollWidth).toBeLessThanOrEqual(page.clientWidth);
  const cells = [
    ...root.querySelectorAll<HTMLElement>('[data-columns-cell]'),
  ].map((cell) => ({
    id: cell.dataset.columnsCell,
    box: cell.getBoundingClientRect(),
  }));
  const covered: string[] = [];
  cells.forEach((a, index) => {
    for (const b of cells.slice(index + 1)) {
      const across =
        Math.min(a.box.right, b.box.right) - Math.max(a.box.left, b.box.left);
      const down =
        Math.min(a.box.bottom, b.box.bottom) - Math.max(a.box.top, b.box.top);
      if (across > 1 && down > 1) covered.push(`${a.id} and ${b.id}`);
    }
  });
  await expect(covered).toEqual([]);
  const grid = root.querySelector('[data-site-columns]')!;
  const edges = grid.getBoundingClientRect();
  const rows = new Map<number, Box[]>();
  for (const { box } of cells) {
    const top = Math.round(box.top);
    rows.set(top, [...(rows.get(top) ?? []), box]);
  }
  for (const row of rows.values()) {
    await expect(near(Math.min(...row.map((b) => b.left)), edges.left)).toBe(
      true
    );
    await expect(near(Math.max(...row.map((b) => b.right)), edges.right)).toBe(
      true
    );
  }
  // Page order is reading order: each cell starts on the row of the one
  // before it, to its right, or on a lower row.
  for (let index = 1; index < cells.length; index += 1) {
    const [before, now] = [cells[index - 1].box, cells[index].box];
    const sameRow = near(before.top, now.top);
    await expect(sameRow ? now.left > before.left : now.top > before.top).toBe(
      true
    );
  }
}

export const OnPhone: Story = {
  globals: { theme: 'light', ...onScreen('phone') },
  play: async ({ canvas, canvasElement }) => {
    await expectColumnsFit(canvasElement, 'phone');
    const profile = boxOf(canvasElement, 'profile');
    const presets = boxOf(canvasElement, 'presets');
    const app = boxOf(canvasElement, 'app');
    // One column: one under the other, all the same width.
    await expect(profile.bottom).toBeLessThanOrEqual(presets.top);
    await expect(presets.bottom).toBeLessThanOrEqual(app.top);
    await expect(near(app.left, profile.left)).toBe(true);
    await expect(near(app.right, profile.right)).toBe(true);
    await expect(canvas.getByRole('main')).toBeVisible();
  },
};

/** The narrowest phone still gets one column, with nothing cut off. */
export const OnSmallPhone: Story = {
  globals: { theme: 'dark', ...onScreen('small') },
  play: async ({ canvasElement }) => {
    await expectColumnsFit(canvasElement, 'small');
  },
};

export const OnTablet: Story = {
  globals: { theme: 'light', ...onScreen('tablet') },
  play: async ({ canvasElement }) => {
    await expectColumnsFit(canvasElement, 'tablet');
    const profile = boxOf(canvasElement, 'profile');
    const presets = boxOf(canvasElement, 'presets');
    const app = boxOf(canvasElement, 'app');
    const video = boxOf(canvasElement, 'video');
    const featured = boxOf(canvasElement, 'featured');
    // Two columns. The two buttons stack in one, under the profile, and the
    // featured card is beside them, as wide.
    await expect(profile.bottom).toBeLessThanOrEqual(presets.top);
    await expect(presets.bottom).toBeLessThanOrEqual(app.top);
    await expect(near(presets.left, app.left)).toBe(true);
    await expect(near(presets.top, featured.top)).toBe(true);
    await expect(presets.right).toBeLessThan(featured.left);
    await expect(
      near(presets.right - presets.left, featured.right - featured.left)
    ).toBe(true);
    // A button keeps its own height: not stretched to the card beside it.
    await expect(presets.bottom - presets.top).toBeLessThan(80);
    // A video goes across both columns.
    await expect(near(video.left, presets.left)).toBe(true);
    await expect(near(video.right, featured.right)).toBe(true);
  },
};

async function expectThreeColumns(root: HTMLElement) {
  const presets = boxOf(root, 'presets');
  const app = boxOf(root, 'app');
  const featured = boxOf(root, 'featured');
  const pack = boxOf(root, 'pack');
  const video = boxOf(root, 'video');
  const booking = boxOf(root, 'booking');
  // Three in a row, all as wide: the two buttons stacked, then two cards.
  await expect(near(presets.top, featured.top)).toBe(true);
  await expect(near(featured.top, pack.top)).toBe(true);
  await expect(presets.bottom).toBeLessThanOrEqual(app.top);
  await expect(presets.right).toBeLessThan(featured.left);
  await expect(featured.right).toBeLessThan(pack.left);
  const one = presets.right - presets.left;
  await expect(near(featured.right - featured.left, one)).toBe(true);
  await expect(near(pack.right - pack.left, one)).toBe(true);
  // The video takes two columns beside a card.
  await expect(near(video.top, booking.top)).toBe(true);
  await expect(video.right - video.left).toBeGreaterThan(one * 2);
  // No column is squeezed under about 20rem.
  await expect(one).toBeGreaterThanOrEqual(300);
}

/** A tablet on its side is wide enough for three columns. */
export const OnTabletSideways: Story = {
  globals: { theme: 'dark', ...onScreen('tabletSideways') },
  play: async ({ canvasElement }) => {
    await expectColumnsFit(canvasElement, 'tabletSideways');
    await expectThreeColumns(canvasElement);
  },
};

export const OnDesktop: Story = {
  globals: { theme: 'custom', ...onScreen('desktop') },
  play: async ({ canvasElement }) => {
    await expectColumnsFit(canvasElement, 'desktop');
    await expectThreeColumns(canvasElement);
    // The testimonials can't share their row with the newsletter, so they
    // take the whole row: no hole beside them.
    const reviews = boxOf(canvasElement, 'reviews');
    const presets = boxOf(canvasElement, 'presets');
    const pack = boxOf(canvasElement, 'pack');
    await expect(near(reviews.left, presets.left)).toBe(true);
    await expect(near(reviews.right, pack.right)).toBe(true);
  },
};

/* In a right-to-left script the rows run from the right. */
export const OnDesktopRightToLeft: Story = {
  globals: { theme: 'light', direction: 'rtl', ...onScreen('desktop') },
  play: async ({ canvasElement }) => {
    const presets = boxOf(canvasElement, 'presets');
    const featured = boxOf(canvasElement, 'featured');
    await expect(featured.right).toBeLessThan(presets.left);
  },
};
