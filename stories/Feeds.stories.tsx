import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import {
  EventList,
  LatestPosts,
  LatestVideos,
  LiveStatus,
  NowPlaying,
  ReviewSummary,
  type EventItem,
  type PostItem,
  type VideoItem,
} from '../src';
import { expectTapSize } from './expect-tap-size';
import { onScreen } from './screens';

/* Fixed sample data: the stories never call a feed or a service. */

const VIDEOS: VideoItem[] = [
  {
    title: 'Ten-minute dal',
    href: 'https://example.com/v/1',
    thumbnail: null,
    detail: '3 days ago',
  },
  {
    title: 'Sharpening a knife',
    href: 'https://example.com/v/2',
    thumbnail: null,
    detail: '1 week ago',
  },
  {
    title: 'Weekly shop',
    href: 'https://example.com/v/3',
    thumbnail: null,
    detail: '2 weeks ago',
  },
  {
    title: 'Chai, three ways',
    href: 'https://example.com/v/4',
    thumbnail: null,
    detail: '3 weeks ago',
  },
  { title: 'Not shown', href: 'https://example.com/v/5', thumbnail: null },
];

const POSTS: PostItem[] = [
  {
    title: 'Why I stopped buying ground spices',
    href: 'https://example.com/p/1',
    date: '12 Nov 2026',
    dateTime: '2026-11-12',
    excerpt:
      'Whole spices keep their flavour for a year; ground ones fade in weeks.',
  },
  {
    title: 'A tiffin for every day of the week',
    href: 'https://example.com/p/2',
    date: '2 Nov 2026',
    dateTime: '2026-11-02',
  },
];

const EVENTS: EventItem[] = [
  {
    date: 'Sat 6 Dec',
    dateTime: '2026-12-06T19:00',
    end: '2026-12-06T22:00',
    timeZone: 'Asia/Kolkata',
    title: 'Live cooking night',
    venue: 'The Hall',
    city: 'Pune',
    href: 'https://example.com/t/1',
  },
  {
    date: 'Sun 14 Dec',
    dateTime: '2026-12-14',
    title: 'Spice market walk',
    city: 'Mumbai',
    soldOut: true,
  },
];

const meta = {
  title: 'Blocks/Feeds',
  component: LatestVideos,
  tags: ['autodocs'],
  args: {
    title: 'Latest videos',
    data: VIDEOS,
    channelHref: 'https://example.com/channel',
  },
} satisfies Meta<typeof LatestVideos>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The newest four videos, two to a row on a tablet. */
export const Videos: Story = {
  globals: onScreen('tablet'),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('listitem')).toHaveLength(4);
    await expect(
      canvas.getByRole('link', { name: 'Ten-minute dal' })
    ).toHaveAttribute('data-action', 'video_click');
    await expect(
      canvas.getByRole('link', { name: /See the channel/ })
    ).toHaveAttribute('target', '_blank');
  },
};

/** A cover with its own size, as YouTube's are: larger than the phone. */
const COVER = {
  src: `data:image/svg+xml,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><rect width="1280" height="720" fill="#b45309"/></svg>'
  )}`,
  width: 1280,
  height: 720,
};

/**
 * On the narrowest phone, one to a row: each cover is as wide as the list,
 * whatever its own size, and nothing slides sideways.
 */
export const VideosOnASmallPhone: Story = {
  globals: onScreen('small'),
  args: { data: VIDEOS.map((video) => ({ ...video, thumbnail: COVER })) },
  play: async ({ canvasElement }) => {
    const list = canvasElement.querySelector('ul')!;
    const covers = list.querySelectorAll('img');
    await expect(covers).toHaveLength(4);
    for (const cover of covers)
      await expect(Math.round(cover.getBoundingClientRect().width)).toBe(
        Math.round(list.getBoundingClientRect().width)
      );
    await expect(canvasElement.scrollWidth).toBeLessThanOrEqual(
      canvasElement.clientWidth
    );
  },
};

/** On a usual phone too. */
export const VideosOnAPhone: Story = {
  ...VideosOnASmallPhone,
  globals: onScreen('phone'),
};

/** While the app fetches the channel. */
export const VideosLoading: Story = {
  args: { data: null, loading: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status', { name: 'Loading' })).toBeVisible();
  },
};

/** Blog posts with dates and a short excerpt, on a phone. */
export const Posts: StoryObj<typeof LatestPosts> = {
  globals: onScreen('phone'),
  render: () => <LatestPosts title="From the blog" data={POSTS} />,
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('listitem')).toHaveLength(2);
    await expect(canvas.getByText('12 Nov 2026')).toHaveAttribute(
      'datetime',
      '2026-11-12'
    );
  },
};

/** A picture keeps its square beside a long post, never a tall strip. */
export const PostsWithPictures: StoryObj<typeof LatestPosts> = {
  globals: onScreen('small'),
  render: () => (
    <LatestPosts
      title="From the blog"
      data={POSTS.map((post) => ({ ...post, image: COVER }))}
    />
  ),
  play: async ({ canvasElement }) => {
    const pictures = canvasElement.querySelectorAll('li img');
    await expect(pictures).toHaveLength(2);
    for (const picture of pictures) {
      const { width, height } = picture.getBoundingClientRect();
      await expect(Math.round(height)).toBe(Math.round(width));
    }
  },
};

/** Live now: the title, the viewers and a player that loads on a tap. */
export const Live: StoryObj<typeof LiveStatus> = {
  render: () => (
    <LiveStatus
      locale="en"
      parents={['storybook.levuche.com', 'localhost']}
      data={{
        live: true,
        channel: 'ashacooks',
        url: 'https://example.com/live',
        title: 'Sunday batch cooking',
        viewers: 1840,
      }}
    />
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Live now')).toBeVisible();
    await expect(canvas.getByText('1.8K watching')).toBeVisible();
    await expect(
      canvas.getByRole('link', { name: 'Watch ashacooks live' })
    ).toBeVisible();
  },
};

/** Offline: the schedule and a link to the channel, no player. */
export const Offline: StoryObj<typeof LiveStatus> = {
  render: () => (
    <LiveStatus
      data={{
        live: false,
        channel: 'ashacooks',
        url: 'https://example.com/live',
        schedule: 'Live Sundays at 6 pm',
      }}
    />
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Offline')).toBeVisible();
    await expect(canvas.getByText('Live Sundays at 6 pm')).toBeVisible();
    await expect(canvas.queryByRole('button')).toBeNull();
  },
};

/** Tour dates: tickets on one, sold out on the other. */
export const Events: StoryObj<typeof EventList> = {
  globals: onScreen('desktop'),
  render: () => <EventList title="Coming up" data={EVENTS} />,
  play: async ({ canvas, canvasElement }) => {
    await expect(
      canvas.getByRole('link', {
        name: 'Tickets: Live cooking night, Sat 6 Dec',
      })
    ).toHaveAttribute('data-action', 'event_tickets');
    await expect(canvas.getByText('Sold out')).toBeVisible();
    // Each row has "Add to calendar", named for its event.
    const opens = canvasElement.querySelectorAll('summary');
    await expect(opens).toHaveLength(2);
    await expect(opens[0]).toHaveTextContent(
      'Add to calendar: Live cooking night, Sat 6 Dec'
    );
    await expectTapSize(opens[0], 'Add to calendar');
    await userEvent.click(opens[0]);
    const first = within(opens[0].parentElement!);
    const google = first.getByRole('link', { name: 'Google Calendar' });
    await expect(
      new URL(google.getAttribute('href')!).searchParams.get('dates')
    ).toBe('20261206T133000Z/20261206T163000Z');
    const file = first.getByRole('link', { name: 'Other calendars (.ics)' });
    await expect(file).toHaveAttribute('download', 'live-cooking-night.ics');
  },
};

/** On the narrowest phone the buttons go below, never over the words. */
export const EventsOnASmallPhone: StoryObj<typeof EventList> = {
  globals: onScreen('small'),
  render: () => <EventList title="Coming up" data={EVENTS} />,
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('Sold out')).toBeVisible();
    for (const row of canvasElement.querySelectorAll('li:has(time)')) {
      const words = row.firstElementChild!;
      const buttons = words.nextElementSibling!;
      // The words fit in their own space, and the buttons start under it.
      await expect(words.scrollWidth).toBeLessThanOrEqual(words.clientWidth);
      await expect(buttons.getBoundingClientRect().top).toBeGreaterThanOrEqual(
        words.getBoundingClientRect().bottom
      );
      // Room to read, not a letter or two a line.
      await expect(words.clientWidth).toBeGreaterThanOrEqual(192);
    }
    await expect(canvasElement.scrollWidth).toBeLessThanOrEqual(
      canvasElement.clientWidth
    );
  },
};

/**
 * On a usual phone too: both buttons fit on one line there, so the row used
 * to stay whole and leave the words a letter or two a line.
 */
export const EventsOnAPhone: StoryObj<typeof EventList> = {
  ...EventsOnASmallPhone,
  globals: onScreen('phone'),
};

/** Events as cards in a row to swipe: each keeps its ticket link. */
export const EventsToSwipe: StoryObj<typeof EventList> = {
  render: () => (
    <EventList
      title="Coming up"
      data={EVENTS}
      itemLayout="carousel"
      perPhone={1}
      perTablet={2}
      perComputer={2}
    />
  ),
  play: async ({ canvas, canvasElement }) => {
    const row = canvas.getByRole('region', { name: 'Coming up' });
    await expect(row).toHaveAttribute('tabindex', '0');
    await expect(
      canvasElement.querySelectorAll('[data-items="carousel"] > li')
    ).toHaveLength(2);
    await expect(
      canvas.getByRole('link', {
        name: 'Tickets: Live cooking night, Sat 6 Dec',
      })
    ).toBeVisible();
  },
};

/** Without the calendar button. */
export const EventsWithoutCalendar: StoryObj<typeof EventList> = {
  render: () => <EventList title="Coming up" data={EVENTS} calendar={false} />,
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('summary')).toBeNull();
  },
};

/** A star rating and recent reviews, with the line the review site asks for. */
export const Reviews: StoryObj<typeof ReviewSummary> = {
  render: () => (
    <ReviewSummary
      title="What people say"
      attribution="Reviews from Google"
      locale="en"
      data={{
        rating: 4.8,
        count: 1260,
        url: 'https://example.com/reviews',
        reviews: [
          {
            author: 'Ravi',
            rating: 5,
            text: 'The best cooking class in town.',
            date: '2 weeks ago',
          },
          {
            author: 'Meera',
            rating: 4,
            text: 'Lovely evening, a bit crowded.',
          },
        ],
      }}
    />
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('4.8 from 1,260 reviews')).toBeVisible();
    await expect(canvas.getByText('Reviews from Google')).toBeVisible();
  },
};

/** What the creator is listening to, linked. */
export const Listening: StoryObj<typeof NowPlaying> = {
  render: () => (
    <NowPlaying
      kind="listening"
      title="Monsoon Ragas"
      by="Anoushka Rao"
      image={null}
      href="https://example.com/album"
    />
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Listening to')).toBeVisible();
    await expect(canvas.getByRole('link')).toHaveAttribute(
      'data-action',
      'now_playing'
    );
  },
};
