import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import {
  BookingCard,
  CreatorHeader,
  FeaturedLink,
  LogoTile,
  QrCode,
  SiteGrid,
  SiteImage,
  SocialCard,
  TextBlock,
  VideoIcon,
  YouTubeVideo,
  blockGridSize,
  type GridRows,
  type PageLayouts,
  type SiteGridBlock,
} from '../src';
import { onScreen } from './screens';

/*
 * A whole page of tiles (ui#255): the profile over small, wide, tall and
 * big tiles of every sort a creator mixes on such a page. It is the page to
 * open after any change to the grid or to a tile.
 */

const picture = (fill: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="${fill}"/><circle cx="270" cy="130" r="90" fill="#ffffff" fill-opacity="0.35"/></svg>`
  )}`;

const OWN = [
  { src: picture('#9a3412'), alt: 'A glass of chai' },
  { src: picture('#1e3a8a'), alt: 'A handloom' },
  { src: picture('#166534'), alt: 'A paper kite' },
  { src: picture('#6b21a8'), alt: 'A clay lamp' },
];

const social = (
  id: string,
  platform: 'instagram' | 'youtube' | 'x' | 'tiktok',
  followers: number,
  tile: '1x1' | '2x1' | '2x2' = '1x1'
): SiteGridBlock => ({
  id,
  kind: 'card',
  size: blockGridSize('social-card'),
  children: (
    <SocialCard
      platform={platform}
      handle="desiorigins"
      name="Desi Origins"
      followers={followers}
      tile={tile}
      tint
      {...(tile === '1x1' ? {} : { pictures: OWN })}
    />
  ),
});

const link = (
  id: string,
  title: string,
  fill: string | null,
  shape: 'square' | 'wide' | 'tall' = 'square'
): SiteGridBlock => ({
  id,
  kind: 'tile',
  size: blockGridSize('logo-tile'),
  children: fill ? (
    <LogoTile
      href={`https://example.com/${id}`}
      title={title}
      image={picture(fill)}
      look="preview"
      shape={shape}
    />
  ) : (
    <LogoTile
      href={`https://example.com/${id}`}
      title={title}
      icon={<VideoIcon />}
      tint="#b91c1c"
      shape={shape}
    />
  ),
});

const fact = (id: string, text: string): SiteGridBlock => ({
  id,
  kind: 'text',
  size: blockGridSize('text-block'),
  children: <TextBlock text={text} tone="surface" size="sm" />,
});

const photo = (id: string, fill: string, alt: string): SiteGridBlock => ({
  id,
  kind: 'media',
  size: blockGridSize('site-image'),
  children: <SiteImage src={picture(fill)} alt={alt} ratio="square" fill />,
});

const BLOCKS: SiteGridBlock[] = [
  {
    id: 'profile',
    kind: 'profile',
    children: (
      <CreatorHeader name="Desi Origins" tagline="How everyday things began" />
    ),
  },
  social('instagram', 'instagram', 552),
  social('youtube', 'youtube', 12800, '2x1'),
  photo('chai', '#9a3412', 'A glass of chai'),
  link('shop', 'Shop', '#0f766e'),
  link('book', 'The book', '#be123c', 'tall'),
  social('tiktok', 'tiktok', 4100, '2x2'),
  fact('fact-1', '**120 videos**\nOne every week.'),
  fact('fact-2', '**9 languages**\nSubtitled by hand.'),
  link('channel', 'Watch the channel', null, 'wide'),
  link('film', 'Our new film', '#166534', 'wide'),
  social('x', 'x', 240),
  photo('loom', '#1e3a8a', 'A handloom'),
  link('kit', 'Press kit', '#6b21a8'),
];

const LAYOUTS: PageLayouts = {
  desktop: [
    { i: 'profile', x: 0, y: 0, w: 10, h: 2 },
    { i: 'instagram', x: 0, y: 3, w: 2, h: 3 },
    { i: 'youtube', x: 2, y: 3, w: 4, h: 3 },
    { i: 'chai', x: 6, y: 3, w: 2, h: 3 },
    { i: 'shop', x: 8, y: 3, w: 2, h: 3 },
    { i: 'book', x: 0, y: 6, w: 2, h: 6 },
    { i: 'tiktok', x: 2, y: 6, w: 4, h: 6 },
    { i: 'fact-1', x: 6, y: 6, w: 2, h: 3 },
    { i: 'fact-2', x: 8, y: 6, w: 2, h: 3 },
    { i: 'channel', x: 6, y: 9, w: 4, h: 3 },
    { i: 'film', x: 0, y: 12, w: 4, h: 3 },
    { i: 'x', x: 4, y: 12, w: 2, h: 3 },
    { i: 'loom', x: 6, y: 12, w: 2, h: 3 },
    { i: 'kit', x: 8, y: 12, w: 2, h: 3 },
  ],
  phone: [
    { i: 'profile', x: 0, y: 0, w: 10, h: 2 },
    { i: 'instagram', x: 0, y: 3, w: 5, h: 3 },
    { i: 'chai', x: 5, y: 3, w: 5, h: 3 },
    { i: 'youtube', x: 0, y: 6, w: 10, h: 3 },
    { i: 'book', x: 0, y: 9, w: 5, h: 6 },
    { i: 'shop', x: 5, y: 9, w: 5, h: 3 },
    { i: 'fact-1', x: 5, y: 12, w: 5, h: 3 },
    { i: 'tiktok', x: 0, y: 15, w: 10, h: 6 },
    { i: 'channel', x: 0, y: 21, w: 10, h: 3 },
    { i: 'fact-2', x: 0, y: 24, w: 5, h: 3 },
    { i: 'x', x: 5, y: 24, w: 5, h: 3 },
    { i: 'film', x: 0, y: 27, w: 10, h: 3 },
    { i: 'loom', x: 0, y: 30, w: 5, h: 3 },
    { i: 'kit', x: 5, y: 30, w: 5, h: 3 },
  ],
};

function BentoPage({ rows }: { rows: GridRows }) {
  return <SiteGrid as="main" blocks={BLOCKS} layouts={LAYOUTS} rows={rows} />;
}

const meta = {
  title: 'Pages/Grid page/A page of tiles',
  component: BentoPage,
  args: { rows: 'even' },
  parameters: { layout: 'fullscreen', frame: 'wide' },
} satisfies Meta<typeof BentoPage>;

export default meta;
type Story = StoryObj<typeof meta>;

const box = (root: HTMLElement, id: string) => {
  const tile = root.querySelector<HTMLElement>(`[data-grid-block="${id}"]`);
  const inner = tile?.firstElementChild;
  if (!inner) throw new Error(`No tile ${id}`);
  return inner.getBoundingClientRect();
};
const near = (a: number, b: number) => Math.abs(a - b) < 1.5;

/** Nothing covers anything else or runs off the page. */
async function expectTilesFit(root: HTMLElement) {
  const page = document.documentElement;
  await expect(page.scrollWidth).toBeLessThanOrEqual(page.clientWidth);
  const tiles = [...root.querySelectorAll<HTMLElement>('[data-grid-block]')];
  const wrong: string[] = [];
  tiles.forEach((a, index) => {
    const boxA = a.firstElementChild!.getBoundingClientRect();
    for (const b of tiles.slice(index + 1)) {
      const boxB = b.firstElementChild!.getBoundingClientRect();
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

/**
 * Even rows on a computer: every small tile is a square whatever is in it,
 * a wide one is two squares across, a tall one two down, a big one two by
 * two.
 */
export const OnAComputer: Story = {
  globals: { theme: 'dark', ...onScreen('desktop') },
  play: async ({ canvasElement }) => {
    await expectTilesFit(canvasElement);
    const of = (id: string) => box(canvasElement, id);
    const unit = of('shop');
    await expect(near(unit.width, unit.height)).toBe(true);
    // A social card, a picture, a text card and a link tile: the same square.
    for (const id of ['instagram', 'chai', 'fact-1', 'fact-2', 'x', 'loom']) {
      await expect(near(of(id).width, unit.width)).toBe(true);
      await expect(near(of(id).height, unit.height)).toBe(true);
    }
    for (const id of ['youtube', 'channel', 'film']) {
      await expect(near(of(id).height, unit.height)).toBe(true);
      await expect(near(of(id).width, unit.width * 2 + 16)).toBe(true);
    }
    const tall = of('book');
    await expect(near(tall.width, unit.width)).toBe(true);
    await expect(near(tall.height, unit.height * 2 + 16)).toBe(true);
    const big = of('tiktok');
    await expect(near(big.width, big.height)).toBe(true);
    await expect(near(big.height, tall.height)).toBe(true);
    // The big card's four pictures share the room left, two by two.
    const pictures = [
      ...canvasElement.querySelectorAll<HTMLElement>(
        '[data-grid-block="tiktok"] [data-social-pictures] li'
      ),
    ].map((item) => item.getBoundingClientRect());
    await expect(pictures).toHaveLength(4);
    await expect(near(pictures[0]!.top, pictures[1]!.top)).toBe(true);
    await expect(pictures[2]!.top).toBeGreaterThan(pictures[0]!.bottom);
    await expect(big.bottom - pictures[3]!.bottom).toBeLessThan(24);
  },
};

/**
 * On a phone a small tile is half the width. One with more in it than fits
 * (a social card with its button) makes its row taller: nothing is cut off.
 */
export const OnAPhone: Story = {
  globals: { theme: 'light', ...onScreen('phone') },
  play: async ({ canvasElement, canvas }) => {
    await expectTilesFit(canvasElement);
    const of = (id: string) => box(canvasElement, id);
    const unit = of('kit');
    await expect(near(unit.width, unit.height)).toBe(true);
    await expect(near(of('loom').height, unit.height)).toBe(true);
    await expect(near(of('film').height, unit.height)).toBe(true);
    // The card that needs more room got it, and its neighbour kept level.
    const card = of('instagram');
    await expect(card.height).toBeGreaterThanOrEqual(unit.height - 1);
    await expect(near(of('chai').bottom, card.bottom)).toBe(true);
    for (const button of canvas.getAllByRole('link', { name: /^Follow/ })) {
      await expect(button).toBeVisible();
    }
  },
};

/** The same page with rows as tall as what's in them, as pages draw by default. */
export const RowsThatFitTheirContent: Story = {
  args: { rows: 'auto' },
  globals: { theme: 'dark', ...onScreen('desktop') },
  play: async ({ canvasElement }) => {
    await expectTilesFit(canvasElement);
    const grid = canvasElement.querySelector('[data-site-grid]')!;
    await expect(grid).not.toHaveAttribute('data-rows');
  },
};

const SHORT: SiteGridBlock[] = [
  {
    id: 'call',
    kind: 'card',
    children: (
      <BookingCard
        title="Book a call"
        duration="30 min"
        price="Free"
        href="#"
      />
    ),
  },
  {
    id: 'about',
    kind: 'card',
    children: <TextBlock text="Tea, looms and kites, since 2014." />,
  },
];
const TALL_PROFILE: SiteGridBlock = {
  id: 'me',
  kind: 'profile',
  children: (
    <CreatorHeader
      name="Desi Origins"
      tagline="Tea, looms and kites."
      avatar={OWN[0].src}
      avatarSize={76}
    />
  ),
};
const GROWING: SiteGridBlock[] = [
  {
    id: 'workshop',
    kind: 'card',
    children: (
      <FeaturedLink
        href="#"
        title="The weaving workshop"
        image={OWN[1].src}
        ratio="video"
      />
    ),
  },
  {
    id: 'tour',
    kind: 'card',
    children: (
      <YouTubeVideo
        video="https://www.youtube.com/watch?v=M7lc1UVf-VE"
        title="A tour of the studio"
        poster={OWN[2].src}
      />
    ),
  },
  {
    id: 'scan',
    kind: 'card',
    children: <QrCode value="https://example.com" title="Scan to share" />,
  },
  {
    id: 'channel',
    kind: 'card',
    children: (
      <SocialCard
        platform="youtube"
        handle="example"
        tile="2x2"
        pictures={OWN.slice(0, 3)}
      />
    ),
  },
];
const SHORT_LAYOUTS: PageLayouts = {
  desktop: [
    { i: 'call', x: 0, y: 0, w: 4, h: 6 },
    { i: 'about', x: 4, y: 0, w: 4, h: 6 },
    { i: 'me', x: 0, y: 6, w: 4, h: 6 },
    { i: 'workshop', x: 4, y: 6, w: 3, h: 6 },
    { i: 'tour', x: 7, y: 6, w: 3, h: 6 },
    { i: 'scan', x: 0, y: 12, w: 4, h: 9 },
    { i: 'channel', x: 4, y: 12, w: 6, h: 9 },
  ],
};

/**
 * A tile taller than what's in it (#273): on even rows the words and the
 * button sit in the middle of the tile; with rows as tall as their content
 * the card is only as tall as it needs.
 */
export const ShortContentSitsInTheMiddle: Story = {
  globals: onScreen('desktop'),
  render: ({ rows }) => (
    <SiteGrid
      as="main"
      blocks={[...SHORT, TALL_PROFILE, ...GROWING]}
      layouts={SHORT_LAYOUTS}
      rows={rows}
    />
  ),
  play: async ({ canvasElement }) => {
    for (const id of ['call', 'about']) {
      const tile = canvasElement.querySelector<HTMLElement>(
        `[data-grid-block="${id}"] [data-block]`
      )!;
      const card = tile.getBoundingClientRect();
      const parts = [...tile.children].map((part) =>
        part.getBoundingClientRect()
      );
      const top = Math.min(...parts.map((part) => part.top)) - card.top;
      const bottom =
        card.bottom - Math.max(...parts.map((part) => part.bottom));
      // A big square tile, with as much room over the content as under it.
      await expect(card.height).toBeGreaterThan(300);
      await expect(Math.abs(top - bottom)).toBeLessThan(2);
    }
    // The profile's picture grows into its tile: round still, much bigger
    // than the 76 px it was given, and inside the tile.
    const profile = canvasElement.querySelector<HTMLElement>(
      '[data-grid-block="me"] [data-block]'
    )!;
    const picture = profile
      .querySelector<HTMLElement>('[data-avatar]')!
      .getBoundingClientRect();
    await expect(picture.height).toBeGreaterThan(150);
    await expect(Math.abs(picture.width - picture.height)).toBeLessThan(1.5);
    const tile = profile.getBoundingClientRect();
    await expect(picture.left).toBeGreaterThanOrEqual(tile.left);
    await expect(picture.right).toBeLessThanOrEqual(tile.right);
    await expect(profile.scrollHeight).toBeLessThanOrEqual(
      profile.clientHeight + 1
    );
    // A featured link's picture and a video's cover take their tile's
    // free room: a 16:9 picture in a narrow tall tile ends up taller than
    // it is wide, and the card ends where the tile does.
    for (const [id, part] of [
      ['workshop', 'img'],
      ['tour', '.lv-tile-grow'],
    ] as const) {
      const tile = canvasElement.querySelector<HTMLElement>(
        `[data-grid-block="${id}"]`
      )!;
      const media = tile.querySelector<HTMLElement>(part)!;
      const shape = media.getBoundingClientRect();
      await expect(shape.height).toBeGreaterThan(shape.width * 0.9);
      const card = tile.firstElementChild!.getBoundingClientRect();
      await expect(card.bottom - shape.bottom).toBeLessThan(90);
    }
    // A QR code grows into a tall tile: square still, bigger than the 176
    // px it starts at, inside its tile and with nothing cut off.
    const scan = canvasElement.querySelector<HTMLElement>(
      '[data-grid-block="scan"] [data-block]'
    )!;
    const code = scan.querySelector('img')!.getBoundingClientRect();
    await expect(code.height).toBeGreaterThan(220);
    await expect(Math.abs(code.width - code.height)).toBeLessThan(1.5);
    await expect(code.left).toBeGreaterThanOrEqual(
      scan.getBoundingClientRect().left
    );
    await expect(code.right).toBeLessThanOrEqual(
      scan.getBoundingClientRect().right
    );
    await expect(scan.scrollHeight).toBeLessThanOrEqual(scan.clientHeight + 1);
    // Three pictures on a social card share the room under the name, side
    // by side, down to the card's edge: no empty band under them.
    const channel = canvasElement.querySelector<HTMLElement>(
      '[data-grid-block="channel"] [data-block]'
    )!;
    const list = channel
      .querySelector('[data-social-pictures]')!
      .getBoundingClientRect();
    const first = channel
      .querySelector('[data-social-pictures] img')!
      .getBoundingClientRect();
    await expect(first.height).toBeGreaterThan(200);
    await expect(
      channel.getBoundingClientRect().bottom - list.bottom
    ).toBeLessThan(40);
  },
};
