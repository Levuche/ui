import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor } from 'storybook/test';
import { FeaturedPack, PackGrid, type ProductImage } from '../src';
import { expectTapSize } from './expect-tap-size';
import { onScreen } from './screens';

/*
 * A shipped product (ui#205): the app gives the card its pictures, the
 * ways it comes, how few are left and a shipping line. The pictures are a
 * row that swipes and snaps with CSS alone, as a live page runs no script.
 */

const picture = (fill: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 4"><rect width="4" height="4" fill="${fill}"/></svg>`
  )}`;

const PICTURES: ProductImage[] = [
  { src: picture('#1e3a8a'), alt: 'The navy tee from the front' },
  { src: picture('#c2410c'), alt: 'The navy tee from the back' },
  { src: picture('#047857'), alt: 'A close look at the print' },
  { src: picture('#a16207'), alt: 'The tee worn' },
];
const SIZES = { name: 'Size', values: ['XS', 'S', 'M', 'L', 'XL', 'XXL'] };
const COLOURS = { name: 'Colour', values: ['Navy', 'Sand', 'Forest'] };
const ITEM = { itemId: 'tee', variantId: 'tee_m', priceId: 'price_1' };

const meta = {
  title: 'Selling/Shipped products',
  component: FeaturedPack,
  tags: ['autodocs'],
  args: {
    title: 'Studio tee',
    detail: 'Heavy cotton, printed in small batches.',
    price: '$28',
    sell: ITEM,
    buyHref: '/buy/featured',
    buttonLabel: 'Buy',
  },
} satisfies Meta<typeof FeaturedPack>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Many sizes and colours, several pictures, few left and shipping. */
export const ManySizes: Story = {
  args: {
    images: PICTURES,
    options: [SIZES, COLOURS],
    stockLeft: 3,
    lowStockAt: 5,
    shippingLine: '+ shipping',
    priceFrom: true,
  },
  play: async ({ canvas }) => {
    const row = canvas.getByRole('region', { name: 'Pictures of Studio tee' });
    await expect(row.querySelectorAll('img')).toHaveLength(4);
    await expect(row.querySelector('a')).toBeNull();
    // The row scrolls sideways, inside the card.
    await expect(row.scrollWidth).toBeGreaterThan(row.clientWidth);
    await expect(getComputedStyle(row).scrollSnapType).toContain('x');
    await expect(canvas.getByText('XS, S, M, L, XL, XXL')).toBeVisible();
    await expect(canvas.getByText('Only 3 left')).toBeVisible();
    await expect(canvas.getByText('+ shipping')).toBeVisible();
    await expect(canvas.getByText('From')).toBeVisible();
    await expectTapSize(canvas.getByRole('link', { name: /Buy/ }), 'buy link');
  },
};

/**
 * The picture row can be reached with Tab; once it has focus, the
 * browser's own arrow keys scroll it, as for any scrolling region.
 */
export const PicturesByKeyboard: Story = {
  args: { images: PICTURES },
  play: async ({ canvas, userEvent }) => {
    const row = canvas.getByRole('region', { name: 'Pictures of Studio tee' });
    await userEvent.tab();
    await expect(row).toHaveFocus();
    // A test's key presses don't scroll in every browser runner, so move
    // the row the way the arrow key would and check it moves inside.
    row.scrollBy({ left: row.clientWidth, behavior: 'instant' });
    await waitFor(() => expect(row.scrollLeft).toBeGreaterThan(0));
    await expect(row).toHaveFocus();
  },
};

/** One size, one picture: no row to swipe, no "From". */
export const OneSize: Story = {
  args: {
    images: [PICTURES[0]],
    options: [{ name: 'Size', values: ['One size'] }],
    shippingLine: 'Free shipping over $50',
  },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('region')).toBeNull();
    await expect(
      canvas.getByRole('img', { name: 'The navy tee from the front' })
    ).toBeVisible();
    await expect(canvas.getByText('One size')).toBeVisible();
    await expect(canvas.queryByText('From')).toBeNull();
  },
};

/** Only a few left: the line shows at or under the app's number. */
export const FewLeft: Story = {
  args: { images: PICTURES, stockLeft: 1, lowStockAt: 5 },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Only 1 left')).toBeVisible();
  },
};

/** Sold out: the facts stay, the button says so and isn't a link. */
export const SoldOut: Story = {
  args: {
    images: PICTURES,
    options: [SIZES],
    sellState: 'sold_out',
    shippingLine: '+ shipping',
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Sold out')).toBeVisible();
    await expect(canvas.queryByRole('link')).toBeNull();
    await expect(canvas.getByText('XS, S, M, L, XL, XXL')).toBeVisible();
  },
};

/** Free shipping, in the app's words, and no pictures at all. */
export const FreeShippingNoPictures: Story = {
  args: {
    options: [COLOURS],
    shippingLine: 'Free shipping over $50',
  },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('img')).toBeNull();
    await expect(canvas.getByText('Free shipping over $50')).toBeVisible();
  },
};

/** At 360 px, long names wrap and nothing spills out of the card. */
export const Narrow: Story = {
  args: {
    title: 'Hand-printed heavyweight studio tee with a very long name',
    images: PICTURES,
    options: [
      SIZES,
      {
        name: 'Colour',
        values: ['Midnight navy', 'Desert sand', 'Deep forest green'],
      },
    ],
    stockLeft: 2,
    lowStockAt: 5,
    shippingLine: 'Free shipping over $50, or $6 to most countries',
    priceFrom: true,
  },
  decorators: [
    (Story) => (
      <div style={{ width: 360 }} data-testid="narrow">
        <Story />
      </div>
    ),
  ],
  globals: onScreen('phone'),
  play: async ({ canvas, canvasElement }) => {
    const card = canvasElement.querySelector<HTMLElement>(
      '[data-block="featured-pack"]'
    );
    await expect(card).not.toBeNull();
    await expect(card!.scrollWidth).toBeLessThanOrEqual(card!.clientWidth + 1);
    const row = canvas.getByRole('region');
    await expect(row.getBoundingClientRect().width).toBeLessThanOrEqual(360);
    await expectTapSize(canvas.getByRole('link', { name: /Buy/ }), 'buy link');
  },
};

/** Right to left: the row starts on the right. */
export const RightToLeft: Story = {
  args: { images: PICTURES, options: [SIZES], stockLeft: 2, lowStockAt: 5 },
  globals: { direction: 'rtl' },
};

/** Dark, on a desktop. */
export const Desktop: Story = {
  args: { images: PICTURES, options: [SIZES, COLOURS], priceFrom: true },
  globals: { ...onScreen('desktop'), theme: 'dark' },
};

/** The grid shows each product's first picture and its facts. */
export const Grid: StoryObj<typeof PackGrid> = {
  render: () => (
    <PackGrid
      buttonLabel="Buy"
      packs={[
        {
          title: 'Studio tee',
          price: '$28',
          images: PICTURES,
          options: [SIZES],
          stockLeft: 2,
          lowStockAt: 5,
          priceFrom: true,
          sell: ITEM,
          buyHref: '/buy/grid/tee',
        },
        {
          title: 'Tote bag',
          price: '$18',
          images: [PICTURES[1]],
          shippingLine: 'Free shipping over $50',
          sell: { ...ITEM, itemId: 'tote' },
          buyHref: '/buy/grid/tote',
        },
        {
          title: 'Sticker sheet',
          price: '$6',
          sell: { ...ITEM, itemId: 'stickers' },
          sellState: 'sold_out',
        },
      ]}
    />
  ),
  globals: onScreen('small'),
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('region')).toBeNull();
    await expect(
      canvas.getByRole('img', { name: 'The navy tee from the front' })
    ).toBeVisible();
    await expect(canvas.getByText('Only 2 left')).toBeVisible();
    await expect(canvas.getByText('Sold out')).toBeVisible();
    for (const link of canvas.getAllByRole('link')) {
      await expectTapSize(link, 'buy link');
    }
  },
};
