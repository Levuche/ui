import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import {
  CreatorHeader,
  LogoTile,
  SiteGrid,
  VideoIcon,
  blockGridSize,
  type LinkTileShape,
  type PageLayouts,
  type SiteGridBlock,
} from '../src';
import { onScreen } from './screens';

/*
 * Picture link tiles at any size (ui#254): a logo tile is square, wide or
 * tall (`shape`), and a bigger square is the same tile across more columns.
 * Wide and tall count the grid's gap, so a wide tile is as tall as the
 * small square beside it and a tall one as two of them, and every row ends
 * level.
 */

const picture = (fill: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="${fill}"/><circle cx="270" cy="130" r="90" fill="#ffffff" fill-opacity="0.35"/></svg>`
  )}`;

type Tile = {
  id: string;
  title: string;
  fill?: string;
  shape?: LinkTileShape;
};

const TILES: Tile[] = [
  { id: 'shop', title: 'Shop', fill: '#9a3412' },
  { id: 'blog', title: 'Blog', fill: '#1e3a8a' },
  { id: 'film', title: 'Our new film', fill: '#166534', shape: 'wide' },
  { id: 'kit', title: 'Press kit', fill: '#6b21a8' },
  { id: 'book', title: 'The book', fill: '#be123c', shape: 'tall' },
  { id: 'tour', title: 'On tour this winter', fill: '#0f766e' },
  { id: 'notes', title: 'Notes', fill: '#a16207' },
  { id: 'talks', title: 'Talks', fill: '#334155' },
  { id: 'channel', title: 'Watch the channel', shape: 'wide' },
];

const size = blockGridSize('logo-tile');

const BLOCKS: SiteGridBlock[] = [
  {
    id: 'profile',
    kind: 'profile',
    children: (
      <CreatorHeader name="Desi Origins" tagline="How everyday things began" />
    ),
  },
  ...TILES.map((tile): SiteGridBlock => ({
    id: tile.id,
    kind: 'tile',
    size,
    children: tile.fill ? (
      <LogoTile
        href={`https://example.com/${tile.id}`}
        title={tile.title}
        image={picture(tile.fill)}
        look="preview"
        shape={tile.shape}
      />
    ) : (
      <LogoTile
        href={`https://example.com/${tile.id}`}
        title={tile.title}
        icon={<VideoIcon />}
        tint="#b91c1c"
        shape={tile.shape}
      />
    ),
  })),
];

const LAYOUTS: PageLayouts = {
  desktop: [
    { i: 'profile', x: 0, y: 0, w: 10, h: 3 },
    // Two squares, a wide tile, a square.
    { i: 'shop', x: 0, y: 3, w: 2, h: 2 },
    { i: 'blog', x: 2, y: 3, w: 2, h: 2 },
    { i: 'film', x: 4, y: 3, w: 4, h: 2 },
    { i: 'kit', x: 8, y: 3, w: 2, h: 2 },
    // A tall tile, a big square, and two squares over a wide tile.
    { i: 'book', x: 0, y: 5, w: 2, h: 4 },
    { i: 'tour', x: 2, y: 5, w: 4, h: 4 },
    { i: 'notes', x: 6, y: 5, w: 2, h: 2 },
    { i: 'talks', x: 8, y: 5, w: 2, h: 2 },
    { i: 'channel', x: 6, y: 7, w: 4, h: 2 },
  ],
  phone: [
    { i: 'profile', x: 0, y: 0, w: 10, h: 3 },
    { i: 'shop', x: 0, y: 3, w: 5, h: 2 },
    { i: 'blog', x: 5, y: 3, w: 5, h: 2 },
    { i: 'film', x: 0, y: 5, w: 10, h: 2 },
    { i: 'book', x: 0, y: 7, w: 5, h: 4 },
    { i: 'kit', x: 5, y: 7, w: 5, h: 2 },
    { i: 'notes', x: 5, y: 9, w: 5, h: 2 },
    { i: 'tour', x: 0, y: 11, w: 10, h: 4 },
    { i: 'talks', x: 0, y: 15, w: 5, h: 2 },
    { i: 'channel', x: 0, y: 17, w: 10, h: 2 },
  ],
};

function TilesPage() {
  return <SiteGrid as="main" blocks={BLOCKS} layouts={LAYOUTS} />;
}

const meta = {
  title: 'Pages/Grid page/Picture link tiles',
  component: TilesPage,
  parameters: { layout: 'fullscreen', frame: 'wide' },
} satisfies Meta<typeof TilesPage>;

export default meta;
type Story = StoryObj<typeof meta>;

const box = (root: HTMLElement, id: string) => {
  const link = root.querySelector<HTMLElement>(`[data-grid-block="${id}"] a`);
  if (!link) throw new Error(`No tile ${id}`);
  return link.getBoundingClientRect();
};
const near = (a: number, b: number) => Math.abs(a - b) < 1.5;

/** Small, wide, tall and big tiles on one page, every row level. */
export const OnAComputer: Story = {
  globals: { theme: 'dark', ...onScreen('desktop') },
  play: async ({ canvasElement, canvas }) => {
    const of = (id: string) => box(canvasElement, id);
    const small = of('shop');
    await expect(near(small.width, small.height)).toBe(true);
    // Wide: two squares and the gap across, one square tall.
    const wide = of('film');
    await expect(near(wide.height, small.height)).toBe(true);
    await expect(wide.width).toBeGreaterThan(small.width * 2);
    await expect(near(wide.bottom, of('kit').bottom)).toBe(true);
    // Tall: one square across, two and the gap tall.
    const tall = of('book');
    await expect(near(tall.width, small.width)).toBe(true);
    await expect(near(tall.top, of('notes').top)).toBe(true);
    await expect(near(tall.bottom, of('channel').bottom)).toBe(true);
    // A big square is the same tile across more columns.
    const big = of('tour');
    await expect(near(big.width, big.height)).toBe(true);
    await expect(near(big.bottom, tall.bottom)).toBe(true);
    // A wide logo tile under two squares.
    const channel = of('channel');
    await expect(near(channel.height, small.height)).toBe(true);
    await expect(near(channel.left, of('notes').left)).toBe(true);
    await expect(near(channel.right, of('talks').right)).toBe(true);
    // Each is one link by its name, the picture filling it.
    const film = canvas.getByRole('link', { name: 'Our new film' });
    await expect(film).toHaveAttribute('data-shape', 'wide');
    await expect(film.querySelector('img')).toHaveClass('object-cover');
    await expect(film.querySelector('[data-arrow-badge]')).toBeInTheDocument();
  },
};

/** On a phone: two squares to a row, a wide tile the whole row. */
export const OnAPhone: Story = {
  globals: { theme: 'light', ...onScreen('phone') },
  play: async ({ canvasElement }) => {
    const of = (id: string) => box(canvasElement, id);
    const small = of('shop');
    await expect(near(small.top, of('blog').top)).toBe(true);
    await expect(near(small.width, small.height)).toBe(true);
    const wide = of('film');
    await expect(near(wide.height, small.height)).toBe(true);
    await expect(near(wide.right, of('blog').right)).toBe(true);
    const tall = of('book');
    await expect(near(tall.bottom, of('notes').bottom)).toBe(true);
    const big = of('tour');
    await expect(near(big.width, big.height)).toBe(true);
  },
};
