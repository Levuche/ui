import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import {
  ActionCard,
  BookingCard,
  FeaturedLink,
  LinkCard,
  MembershipCard,
  TextBlock,
  type CardMedia,
} from '../src';

/*
 * Media beside a card's words (C4): a picture, an icon, a round photo, or
 * up to three pictures stacked or fanned out, before the words, after them
 * or on top. Action, featured link, link, booking, membership and text
 * cards take it. Pictures are read by their alt text, or skipped when it's
 * empty.
 */

/** A plain picture in one colour, so stories need no network. */
const swatch = (fill: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 4"><rect width="3" height="4" fill="${fill}"/></svg>`
  )}`;

const GUIDES: CardMedia = {
  type: 'covers',
  covers: [
    { src: swatch('#c2410c'), alt: 'Brand guide' },
    { src: swatch('#0f766e'), alt: 'Ads guide' },
    { src: swatch('#4338ca'), alt: 'AI guide' },
  ],
};

const meta = {
  title: 'System/Card media',
  component: LinkCard,
  args: {
    href: 'https://example.com/guides',
    title: 'All 13 guides',
    detail: 'Every guide I’ve written, in one bundle.',
    media: GUIDES,
  },
} satisfies Meta<typeof LinkCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Every picture inside a card's media, each with its alt text. */
const pictures = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLImageElement>('[data-edit^="media"]'),
];

/** A bundle of guides fanned out beside a link card's words. */
export const FannedOut: Story = {
  play: async ({ canvasElement }) => {
    const covers = pictures(canvasElement);
    await expect(covers).toHaveLength(3);
    await expect(covers.map((cover) => cover.alt)).toEqual([
      'Brand guide',
      'Ads guide',
      'AI guide',
    ]);
    // Still one link: the media sits inside it.
    await expect(canvasElement.querySelectorAll('a')).toHaveLength(1);
  },
};

/**
 * Its own details (#311), the test's picture with settings only: 64 px,
 * a 3 px cream line and 14 px corners; and a wider fan.
 */
export const ItsOwnDetails: Story = {
  render: (args) => (
    <div className="flex flex-col gap-4">
      <FeaturedLink
        href="https://example.com/presets"
        title="Lightroom presets"
        media={{
          type: 'picture',
          src: swatch('#c2410c'),
          alt: 'A warm film look',
          width: 64,
          line: '#FFF4E0',
          lineWidth: 3,
          radius: 14,
        }}
      />
      <LinkCard {...args} media={{ ...GUIDES, width: 44, spread: 26 }} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const picture = canvasElement.querySelector<HTMLImageElement>(
      'img[alt="A warm film look"]'
    )!;
    await expect(picture.getBoundingClientRect().width).toBe(64);
    await expect(getComputedStyle(picture).borderTopWidth).toBe('3px');
    await expect(getComputedStyle(picture).borderTopLeftRadius).toBe('14px');
  },
};

/** Each kind, on each card that takes it. */
export const EveryKind: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <LinkCard
        href="https://example.com/shop"
        title="My shop"
        detail="Prints, stickers and zines."
        media={{ type: 'icon', icon: '📦' }}
      />
      <FeaturedLink
        href="https://example.com/album"
        title="New album out now"
        detail="Twelve songs, recorded at home."
        media={{
          type: 'picture',
          src: swatch('#be123c'),
          alt: 'The album cover',
          place: 'end',
        }}
      />
      <BookingCard
        title="Origin story review"
        duration="30 min"
        price="$40"
        href="https://example.com/book"
        media={{ type: 'photo', name: 'Gui Paulino', size: 'sm' }}
      />
      <MembershipCard
        title="Insiders"
        price="$5"
        period="month"
        perks={['A bonus story every week', 'Early access to new packs']}
        href="https://example.com/join"
        media={{
          type: 'stack',
          covers: [
            { src: swatch('#a16207') },
            { src: swatch('#15803d') },
            { src: swatch('#1d4ed8') },
          ],
        }}
      />
      <TextBlock
        text="We started with one stall in Pune in 2019. Today we roast and blend everything ourselves."
        media={{ ...GUIDES, place: 'top', size: 'sm' }}
      />
      <ActionCard
        title="Book a call"
        detail="Thirty minutes on your brand."
        buttonLabel="Pick a time"
        href="https://example.com/call"
        media={{ name: 'Gui Paulino', live: true }}
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    // An emoji icon is skipped by screen readers.
    const icon = canvasElement.querySelector('[data-card-media-icon] span');
    await expect(icon?.getAttribute('aria-hidden')).toBe('true');
    // A picture with alt text is read by it; a stack with none is skipped.
    await expect(
      canvasElement.querySelector('img[alt="The album cover"]')
    ).not.toBeNull();
    const stack = canvasElement.querySelectorAll('[data-card-media-stack] img');
    await expect(stack).toHaveLength(3);
    for (const picture of stack)
      await expect(picture.getAttribute('alt')).toBe('');
    // No link ever holds another.
    for (const link of canvasElement.querySelectorAll('a')) {
      await expect(link.parentElement?.closest('a')).toBeNull();
    }
  },
};

/** The same picture before the words, after them and on top. */
export const Places: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      {(['start', 'end', 'top'] as const).map((place) => (
        <LinkCard
          key={place}
          href="https://example.com/album"
          title={`Placed: ${place}`}
          media={{
            type: 'picture',
            src: swatch('#be123c'),
            alt: '',
            place,
          }}
        />
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const [start, end, top] = [...canvasElement.querySelectorAll('a')].map(
      (link) => {
        const picture = link.querySelector('img')!.getBoundingClientRect();
        const title = link
          .querySelector('[data-edit="title"]')!
          .getBoundingClientRect();
        return { picture, title };
      }
    );
    await expect(start.picture.right).toBeLessThanOrEqual(start.title.left);
    await expect(end.picture.left).toBeGreaterThanOrEqual(end.title.right);
    await expect(top.picture.bottom).toBeLessThanOrEqual(top.title.top);
  },
};

/** No media set: the card is drawn exactly as before. */
export const NoMedia: Story = {
  args: { media: undefined },
  play: async ({ canvasElement }) => {
    await expect(pictures(canvasElement)).toHaveLength(0);
  },
};
