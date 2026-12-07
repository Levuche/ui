import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import {
  CreatorHeader,
  SiteGrid,
  SiteImage,
  SocialCard,
  TextBlock,
  blockGridSize,
  type PageLayouts,
  type SiteGridBlock,
} from '../src';
import { onScreen } from './screens';

/*
 * Small tiles (ui#248): a social card, a picture and a text card say in the
 * registry (`grid`) that they still read 2 of 10 columns wide on a computer
 * and 5 on a phone, so four share a row beside the profile and two share one
 * on a phone. The last story saves the same arrangement for sections that
 * can't be that small: the row wraps from its left edge (ui#249).
 */

const picture = (fill: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="${fill}"/><circle cx="270" cy="130" r="90" fill="#ffffff" fill-opacity="0.35"/></svg>`
  )}`;

const SOCIALS = [
  { id: 'instagram', platform: 'instagram', followers: 552 },
  { id: 'threads', platform: 'threads', followers: 264 },
  { id: 'x', platform: 'x', followers: 240 },
  { id: 'youtube', platform: 'youtube', followers: 12800 },
] as const;

const PICTURES = [
  { id: 'chai', fill: '#9a3412', alt: 'A glass of chai' },
  { id: 'loom', fill: '#1e3a8a', alt: 'A handloom' },
  { id: 'kite', fill: '#166534', alt: 'A paper kite' },
  { id: 'lamp', fill: '#6b21a8', alt: 'A clay lamp' },
] as const;

const FACTS = [
  { id: 'fact-1', text: '**120 videos**\nOne every week.' },
  { id: 'fact-2', text: '**4K**\nShot on location.' },
  { id: 'fact-3', text: '**9 languages**\nSubtitled by hand.' },
  { id: 'fact-4', text: '**Free**\nNo paywall, ever.' },
] as const;

const IDS = {
  socials: SOCIALS.map((item) => item.id),
  pictures: PICTURES.map((item) => item.id),
  facts: FACTS.map((item) => item.id),
};

/** `small` gives each section its own sizes from the registry, as an app does. */
function blocks(small: boolean): SiteGridBlock[] {
  const size = (type: string) => (small ? blockGridSize(type) : undefined);
  return [
    {
      id: 'profile',
      kind: 'profile',
      sticky: true,
      children: (
        <CreatorHeader
          name="Desi Origins"
          tagline="How everyday things began"
        />
      ),
    },
    ...SOCIALS.map((item): SiteGridBlock => ({
      id: item.id,
      kind: 'card',
      size: size('social-card'),
      children: (
        <SocialCard
          platform={item.platform}
          handle="desiorigins"
          name="Desi Origins"
          followers={item.followers}
          tile="1x1"
          tint
        />
      ),
    })),
    ...PICTURES.map((item): SiteGridBlock => ({
      id: item.id,
      kind: 'media',
      size: size('site-image'),
      children: (
        <SiteImage src={picture(item.fill)} alt={item.alt} ratio="square" />
      ),
    })),
    ...FACTS.map((item): SiteGridBlock => ({
      id: item.id,
      kind: 'text',
      size: size('text-block'),
      children: <TextBlock text={item.text} tone="surface" size="sm" />,
    })),
  ];
}

/**
 * Four to a row under the profile, each tile 2 of the 10 columns, a column
 * free at each side. (Beside a profile, which needs 3 columns, 7 are left:
 * three such tiles to a row.)
 */
const row = (ids: readonly string[], y: number, h: number) =>
  ids.map((i, index) => ({ i, x: 1 + index * 2, y, w: 2, h }));
/** Two to a row, each half a phone's width. */
const pairs = (ids: readonly string[], y: number, h: number) =>
  ids.map((i, index) => ({
    i,
    x: (index % 2) * 5,
    y: y + Math.floor(index / 2) * h,
    w: 5,
    h,
  }));

const LAYOUTS: PageLayouts = {
  desktop: [
    { i: 'profile', x: 1, y: 0, w: 8, h: 3 },
    ...row(IDS.socials, 3, 3),
    ...row(IDS.pictures, 6, 3),
    ...row(IDS.facts, 9, 2),
  ],
  phone: [
    { i: 'profile', x: 0, y: 0, w: 10, h: 3 },
    ...pairs(IDS.socials, 3, 3),
    ...pairs(IDS.pictures, 9, 3),
    ...pairs(IDS.facts, 15, 2),
  ],
};

function TilesPage({ small }: { small: boolean }) {
  return <SiteGrid as="main" blocks={blocks(small)} layouts={LAYOUTS} />;
}

const meta = {
  title: 'Pages/Grid page/Small tiles',
  component: TilesPage,
  parameters: { layout: 'fullscreen', frame: 'wide' },
} satisfies Meta<typeof TilesPage>;

export default meta;
type Story = StoryObj<typeof meta>;

const box = (root: HTMLElement, id: string) => {
  const element = root.querySelector<HTMLElement>(`[data-grid-block="${id}"]`);
  if (!element) throw new Error(`No block ${id}`);
  return element;
};

/** How many tiles of a group start on the first one's row. */
function onFirstRow(root: HTMLElement, ids: readonly string[]) {
  const top = Math.round(box(root, ids[0]!).getBoundingClientRect().top);
  return ids.filter(
    (id) => Math.round(box(root, id).getBoundingClientRect().top) === top
  ).length;
}

/** Nothing covers anything else, spills out of its tile or off the page. */
async function expectTilesFit(root: HTMLElement) {
  const page = document.documentElement;
  await expect(page.scrollWidth).toBeLessThanOrEqual(page.clientWidth);
  const tiles = [...root.querySelectorAll<HTMLElement>('[data-grid-block]')];
  const wrong: string[] = [];
  tiles.forEach((a, index) => {
    const boxA = a.getBoundingClientRect();
    if (a.scrollWidth > a.clientWidth + 1) {
      wrong.push(`${a.dataset.gridBlock} spills`);
    }
    for (const inner of a.querySelectorAll<HTMLElement>('a, p, span, img')) {
      const boxIn = inner.getBoundingClientRect();
      if (boxIn.width === 0) continue;
      if (boxIn.left < boxA.left - 1 || boxIn.right > boxA.right + 1) {
        wrong.push(`${a.dataset.gridBlock}: ${inner.tagName} sticks out`);
        break;
      }
    }
    for (const b of tiles.slice(index + 1)) {
      const boxB = b.getBoundingClientRect();
      const across =
        Math.min(boxA.right, boxB.right) - Math.max(boxA.left, boxB.left);
      const down =
        Math.min(boxA.bottom, boxB.bottom) - Math.max(boxA.top, boxB.top);
      if (across > 1 && down > 1) {
        wrong.push(`${a.dataset.gridBlock} covers ${b.dataset.gridBlock}`);
      }
    }
  });
  await expect(wrong).toEqual([]);
}

/** Four social cards, four pictures and four text cards, each group one row. */
export const FourToARow: Story = {
  args: { small: true },
  globals: { theme: 'dark', ...onScreen('desktop') },
  play: async ({ canvas, canvasElement }) => {
    await expectTilesFit(canvasElement);
    await expect(onFirstRow(canvasElement, IDS.socials)).toBe(4);
    await expect(onFirstRow(canvasElement, IDS.pictures)).toBe(4);
    await expect(onFirstRow(canvasElement, IDS.facts)).toBe(4);
    // Each follow button is still a full touch target.
    for (const link of canvas.getAllByRole('link', {
      name: /follow|subscribe/i,
    })) {
      await expect(link.getBoundingClientRect().height).toBeGreaterThanOrEqual(
        44
      );
    }
  },
};

/** The same sections, two to a row on a phone. */
export const TwoToARowOnPhone: Story = {
  args: { small: true },
  globals: { theme: 'light', ...onScreen('phone') },
  play: async ({ canvasElement }) => {
    await expectTilesFit(canvasElement);
    await expect(onFirstRow(canvasElement, IDS.socials)).toBe(2);
    await expect(onFirstRow(canvasElement, IDS.pictures)).toBe(2);
    await expect(onFirstRow(canvasElement, IDS.facts)).toBe(2);
  },
};

/**
 * The same arrangement for sections that keep their kind's sizes (3 columns
 * at least): three fit a row, and the fourth starts a new row from the row's
 * left edge, with no zigzag and nothing covered.
 */
export const TooSmallWraps: Story = {
  args: { small: false },
  globals: { theme: 'dark', ...onScreen('desktop') },
  play: async ({ canvasElement }) => {
    await expectTilesFit(canvasElement);
    await expect(onFirstRow(canvasElement, IDS.socials)).toBe(3);
    const [first, , , fourth] = IDS.socials.map((id) =>
      box(canvasElement, id).getBoundingClientRect()
    );
    await expect(Math.round(fourth!.left)).toBe(Math.round(first!.left));
    await expect(fourth!.top).toBeGreaterThanOrEqual(first!.bottom);
  },
};
