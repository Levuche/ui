import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { ActionCard, FeaturedPack, PricingTable, type ItemSell } from '../src';
import { expectTapSize } from './expect-tap-size';
import { onScreen } from './screens';

/** A plain picture in one colour with a word on it, for the stories. */
const picture = (fill: string, word: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 260"><rect width="200" height="260" fill="${fill}"/><text x="100" y="140" font-family="sans-serif" font-size="28" text-anchor="middle" fill="#fff">${word}</text></svg>`
  )}`;

/*
 * A bold card for one of the creator's main offers, with a bar that says
 * what happens next. A press anywhere on the card is one press on the bar.
 */
const meta = {
  title: 'Blocks/Action card',
  component: ActionCard,
  tags: ['autodocs'],
  args: {
    title: 'Book a 1:1 call',
    detail: 'Thirty minutes on your next video, with notes after',
    buttonLabel: 'Pick a time',
    href: 'https://example.com/book',
  },
} satisfies Meta<typeof ActionCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The point a visitor would press: the middle of the card's title. */
const titleCentre = (title: HTMLElement) => {
  const box = title.getBoundingClientRect();
  return [box.left + box.width / 2, box.top + box.height / 2] as const;
};

/** In the accent colour, as a link. Pressing the title presses the bar. */
export const AsALink: Story = {
  play: async ({ canvas, canvasElement }) => {
    const link = canvas.getByRole('link', { name: 'Pick a time' });
    await expectTapSize(link, 'bar');
    await expect(link).toHaveAttribute('href', 'https://example.com/book');
    await expect(
      canvasElement.querySelector('[data-block="action-card"]')
    ).toHaveAttribute('data-tone', 'accent');
    const [x, y] = titleCentre(
      canvas.getByRole('heading', { name: 'Book a 1:1 call' })
    );
    await expect(link.contains(document.elementFromPoint(x, y))).toBe(true);
  },
};

export const WithAPicture: Story = {
  args: {
    title: 'Origins reel pack',
    detail: '100 prompts, a guide and 12 templates',
    buttonLabel: 'See what’s inside',
    media: { type: 'picture', src: picture('#9a3412', 'Reels') },
  },
};

/** A bundle, its covers fanned out, with a ribbon over the corner. */
export const WithCoversAndARibbon: Story = {
  args: {
    title: 'The whole bundle',
    detail: 'Every pack so far, and the next two',
    buttonLabel: 'Get the bundle',
    ribbon: 'Most popular',
    media: {
      type: 'covers',
      covers: [
        { src: picture('#9a3412', 'Reels') },
        { src: picture('#0f766e', 'Hooks') },
        { src: picture('#1e1b4b', 'Scripts') },
      ],
    },
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('Most popular')).toBeVisible();
    // Even over the covers, a press lands on the bar.
    const covers = canvasElement.querySelectorAll('img');
    await expect(covers).toHaveLength(3);
    const box = covers[2].getBoundingClientRect();
    const hit = document.elementFromPoint(
      box.left + box.width / 2,
      box.top + box.height / 2
    );
    await expect(
      canvas.getByRole('link', { name: 'Get the bundle' }).contains(hit)
    ).toBe(true);
  },
};

/** The creator's photo, with a dot while they're live. */
export const WithALivePhoto: Story = {
  args: {
    title: 'Live: Q&A on hooks',
    detail: 'Ask me anything about your first three seconds',
    buttonLabel: 'Join the stream',
    tone: 'band',
    media: { type: 'photo', name: 'Desi Origins', live: true },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('img', { name: 'Live now' })).toBeVisible();
  },
};

const PACK: ItemSell = { itemId: 'pack1', variantId: 'std', priceId: 'inr' };

/**
 * Selling through BuildBase: the whole card is one link to the item's buy
 * page, and the page says nothing of what it sells.
 */
export const Selling: Story = {
  args: {
    title: 'Origins reel pack',
    detail: '100 prompts, a guide and 12 templates',
    buttonLabel: 'Buy for ₹999',
    href: undefined,
    sell: PACK,
    buyHref: '/buy/reels',
  },
  play: async ({ canvas, canvasElement }) => {
    const buy = canvas.getByRole('link', { name: 'Buy for ₹999' });
    await expect(buy).toHaveAttribute('href', '/buy/reels');
    await expect(canvasElement.querySelector('[data-sell]')).toBeNull();
    await expectTapSize(buy, 'bar');
    const [x, y] = titleCentre(
      canvas.getByRole('heading', { name: 'Origins reel pack' })
    );
    // A press on the title is a press on the link.
    const hit = document.elementFromPoint(x, y) as HTMLElement;
    await expect(buy.contains(hit)).toBe(true);
  },
};

/** Sold out: the card says so, and nothing on it is a press. */
export const SellingSoldOut: Story = {
  args: { ...Selling.args, sellState: 'sold_out' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Sold out')).toBeVisible();
    await expect(canvas.queryByRole('link')).toBeNull();
  },
};

/** Two cards side by side on a tablet, as a page might lead with them. */
export const TwoOnATablet: Story = {
  globals: onScreen('tablet'),
  render: (args) => (
    <div className="grid gap-4 md:grid-cols-2">
      <ActionCard {...args} />
      <ActionCard
        title="Story presets"
        detail="Twelve looks for your reels"
        buttonLabel="Shop the presets"
        href="https://example.com/presets"
        tone="band"
        ribbon="New"
      />
    </div>
  ),
};

/** Right to left: the arrow and the ribbon turn round. */
export const RightToLeft: Story = {
  decorators: [
    (Story) => (
      <div dir="rtl">
        <Story />
      </div>
    ),
  ],
  args: {
    title: 'احجز مكالمة',
    detail: 'ثلاثون دقيقة عن فيديوك القادم',
    buttonLabel: 'اختر وقتاً',
    ribbon: 'جديد',
  },
};

/** The ribbon also goes on a featured pack and a pricing plan. */
export const RibbonsOnOtherCards: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <FeaturedPack
        title="Origins reel pack"
        detail="100 prompts, a guide and 12 templates"
        price="$12"
        ribbon="Best seller"
      />
      <PricingTable
        plans={[
          {
            name: 'Reader',
            price: '₹299',
            perks: ['Every new story'],
            href: 'https://example.com/reader',
          },
          {
            name: 'Supporter',
            price: '₹999',
            perks: ['Every new story', 'Early access'],
            href: 'https://example.com/supporter',
            featured: true,
            ribbon: 'Best value',
          },
        ]}
      />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Best seller')).toBeVisible();
    await expect(canvas.getByText('Best value')).toBeVisible();
  },
};

/*
 * The title and detail text styles (#306), set to the values from the
 * customisation test: heading font, 21px, 800, white; detail 14px white.
 * The test's 85% white detail reads 4.17:1 on the default amber accent, under
 * 4.5:1, so `textStyleIssue` warns about it in the editor; here it's 95%.
 * Settings only, no custom style.
 */
export const WithTextStyles: Story = {
  args: {
    titleStyle: {
      family: 'heading',
      size: 21,
      weight: '800',
      spacing: -0.5,
      color: '#ffffff',
    },
    detailStyle: { size: 14, color: '#ffffff', opacity: 95 },
  },
  play: async ({ canvas }) => {
    const title = canvas.getByRole('heading', { name: 'Book a 1:1 call' });
    const style = getComputedStyle(title);
    await expect(style.fontSize).toBe('21px');
    await expect(style.fontWeight).toBe('800');
    await expect(style.color).toBe('rgb(255, 255, 255)');
    const detail = canvas.getByText(
      'Thirty minutes on your next video, with notes after'
    );
    await expect(getComputedStyle(detail).fontSize).toBe('14px');
  },
};
