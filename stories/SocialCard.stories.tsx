import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import {
  SOCIAL_CARD_LABELS,
  SOCIAL_PLATFORM_INFO,
  SOCIAL_PLATFORMS,
  SocialCard,
  type SocialPost,
} from '../src';
import { expectTapSize } from './expect-tap-size';
import { onScreen } from './screens';

/*
 * One social profile with its follower count and a button in the platform's
 * own word. Fixed sample data: the stories never call any platform.
 */

const POSTS: SocialPost[] = [
  {
    href: 'https://example.com/p/1',
    image: null,
    alt: 'A cup of masala chai on a brass tray',
    views: 12400,
  },
  { href: 'https://example.com/p/2', image: null, views: 860000 },
  {
    href: 'https://example.com/p/3',
    image: null,
    alt: 'Spices laid out in a row',
    views: 2100000,
  },
  { href: 'https://example.com/p/4', image: null, views: 950 },
];

const meta = {
  title: 'Blocks/Social card',
  component: SocialCard,
  tags: ['autodocs'],
  args: {
    platform: 'instagram',
    handle: 'desiorigins',
    name: 'Desi Origins',
    followers: 128400,
    avatar: null,
  },
} satisfies Meta<typeof SocialCard>;

export default meta;
type Story = StoryObj<typeof meta>;

const themedPage = (canvasElement: HTMLElement) =>
  canvasElement.querySelector<HTMLElement>('[data-testid="story-theme"]')!;

/** Half a row (1x1): the button under the name, full width. */
export const OneByOne: Story = {
  play: async ({ canvas, canvasElement }) => {
    // The name is a line of text, not a heading: a profile card isn't a
    // section of the page (ui#296).
    const name = canvasElement.querySelector('[data-part="title"]')!;
    await expect(name).toHaveTextContent('Desi Origins');
    await expect(name.closest('p')).not.toBeNull();
    await expect(canvas.queryByRole('heading')).toBeNull();
    await expect(canvas.getByText('@desiorigins')).toBeVisible();
    await expect(canvas.getByText('128K')).toBeVisible();
    // The dot between handle and platform is drawn by CSS, so copied text
    // has nothing stray in it (ui#299).
    const handle = canvas.getByText('@desiorigins');
    const line = handle.closest('p')!;
    await expect(line.textContent).toBe('@desiorigins Instagram');
    const sep = line.querySelector('[data-meta-sep]')!;
    await expect(getComputedStyle(sep, '::before').content).toContain('·');
    const button = canvas.getByRole('link', {
      name: 'Follow Desi Origins on Instagram',
    });
    await expect(button).toHaveAttribute(
      'href',
      'https://www.instagram.com/desiorigins/'
    );
    await expect(button).toHaveAttribute('target', '_blank');
    await expect(button).toHaveAttribute('data-action', 'social_follow');
    await expectTapSize(button, 'Follow');
    // Tinted: the brand's colour, with white words.
    await expect(getComputedStyle(button).backgroundColor).toBe(
      'rgb(193, 53, 132)'
    );
    await expect(getComputedStyle(button).color).toBe('rgb(255, 255, 255)');
  },
};

/** A full row (2x1) on a desktop: the button beside the name. */
export const TwoByOne: Story = {
  args: { tile: '2x1', platform: 'youtube', followers: 86400 },
  globals: onScreen('desktop'),
  play: async ({ canvas, canvasElement }) => {
    const button = canvas.getByRole('link', { name: /^Subscribe/ });
    const card = canvasElement.querySelector('[data-block="social-card"]')!;
    await expect(card).toHaveAttribute('data-tile', '2x1');
    const heading = canvasElement
      .querySelector('[data-part="title"]')!
      .getBoundingClientRect();
    const box = button.getBoundingClientRect();
    await expect(box.left).toBeGreaterThan(heading.right);
    await expect(box.width).toBeLessThan(
      card.getBoundingClientRect().width / 2
    );
    await expect(canvas.getByText(/subscribers/)).toBeVisible();
  },
};

/** The same 2x1 card on a phone stacks, with the button full width. */
export const TwoByOneOnAPhone: Story = {
  ...TwoByOne,
  globals: onScreen('phone'),
  play: async ({ canvas, canvasElement }) => {
    const button = canvas.getByRole('link', { name: /^Subscribe/ });
    const heading = canvasElement
      .querySelector('[data-part="title"]')!
      .getBoundingClientRect();
    await expect(button.getBoundingClientRect().top).toBeGreaterThan(
      heading.bottom
    );
    await expect(
      canvasElement.querySelector('[data-block="social-card"]')
    ).toHaveAttribute('data-tile', '2x1');
  },
};

/** Two rows (2x2): the latest posts with their views. */
export const TwoByTwo: Story = {
  args: {
    tile: '2x2',
    platform: 'tiktok',
    verified: true,
    posts: { data: POSTS },
    postLimit: 4,
    postRatio: 'portrait',
  },
  play: async ({ canvas, canvasElement }) => {
    // The tick shows, but it's a plain mark: nobody hears "Verified" (#295).
    const tick = canvasElement.querySelector<HTMLElement>('[data-tick]')!;
    await expect(tick).toBeVisible();
    await expect(tick).toHaveAttribute('aria-hidden', 'true');
    await expect(canvas.queryByRole('img', { name: /verified/i })).toBeNull();
    const list = canvas.getByRole('list', { name: 'Latest posts' });
    const posts = within(list).getAllByRole('link');
    await expect(posts).toHaveLength(4);
    await expect(posts[0]).toHaveAccessibleName(
      'A cup of masala chai on a brass tray 12K views'
    );
    // A post with no description is named by its place.
    await expect(posts[1]).toHaveAccessibleName('Post 2 860K views');
    await expect(posts[1]).toHaveAttribute('data-action', 'social_post');
    await expect(posts[2]).toHaveTextContent('2.1M');
    for (const post of posts) await expectTapSize(post, 'post');
  },
};

const swatch = (fill: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="${fill}"/></svg>`
  )}`;

const OWN_PICTURES = [
  {
    src: swatch('#9a3412'),
    alt: 'A cup of masala chai on a brass tray',
    href: 'https://example.com/p/1',
  },
  { src: swatch('#1e3a8a'), alt: 'Spices laid out in a row' },
  { src: swatch('#166534'), href: 'https://example.com/p/3' },
  { src: swatch('#6b21a8'), alt: 'A clay lamp' },
  // A fifth is left out, and one with no picture is passed over.
  { src: swatch('#111827'), alt: 'One too many' },
];

/**
 * A wide card with the creator's own pictures (ui#252): they sit beside the
 * name from 28rem wide, two by two, and the button moves under the count.
 */
export const WideWithOwnPictures: Story = {
  args: { tile: '2x1', pictures: [{ src: null }, ...OWN_PICTURES] },
  globals: onScreen('desktop'),
  play: async ({ canvas, canvasElement }) => {
    const list = canvas.getByRole('list', { name: 'Pictures' });
    const pictures = within(list).getAllByRole('listitem');
    await expect(pictures).toHaveLength(4);
    // Only the ones with a link are links; one with no words is named by
    // where it goes.
    const links = within(list).getAllByRole('link');
    await expect(links).toHaveLength(2);
    await expect(links[0]).toHaveAccessibleName(
      'A cup of masala chai on a brass tray'
    );
    await expect(links[1]).toHaveAccessibleName('example.com');
    await expect(
      within(list).getByRole('img', { name: 'Spices laid out in a row' })
    ).toBeVisible();
    // Beside the name, and the button under the count.
    const heading = canvasElement
      .querySelector('[data-part="title"]')!
      .getBoundingClientRect();
    const box = list.getBoundingClientRect();
    await expect(box.left).toBeGreaterThan(heading.right);
    const button = canvas.getByRole('link', { name: /^Follow/ });
    await expect(button.getBoundingClientRect().top).toBeGreaterThan(
      canvas.getByText(/followers/).getBoundingClientRect().bottom - 1
    );
    await expect(button.getBoundingClientRect().right).toBeLessThan(box.left);
    await expectTapSize(button, 'button');
  },
};

/** The same on a phone: the pictures in one row under the button. */
export const WideWithOwnPicturesOnAPhone: Story = {
  ...WideWithOwnPictures,
  globals: onScreen('phone'),
  play: async ({ canvas }) => {
    const list = canvas.getByRole('list', { name: 'Pictures' });
    const button = canvas.getByRole('link', { name: /^Follow/ });
    await expect(list.getBoundingClientRect().top).toBeGreaterThan(
      button.getBoundingClientRect().bottom
    );
    const tops = within(list)
      .getAllByRole('listitem')
      .map((item) => Math.round(item.getBoundingClientRect().top));
    await expect(new Set(tops).size).toBe(1);
  },
};

/** A large card with no posts shows the creator's pictures under the name. */
export const LargeWithOwnPictures: Story = {
  args: { tile: '2x2', pictures: OWN_PICTURES, platform: 'tiktok' },
  play: async ({ canvas }) => {
    const list = canvas.getByRole('list', { name: 'Pictures' });
    await expect(within(list).getAllByRole('listitem')).toHaveLength(4);
    await expect(list.getBoundingClientRect().top).toBeGreaterThan(
      canvas.getByRole('link', { name: /^Follow/ }).getBoundingClientRect().top
    );
  },
};

/** Posts from the platform win over the creator's pictures; a small card shows neither. */
export const PostsOverOwnPictures: Story = {
  args: { tile: '2x2', pictures: OWN_PICTURES, posts: { data: POSTS } },
  render: (args) => (
    <div className="flex flex-col gap-3">
      <SocialCard {...args} />
      <SocialCard {...args} posts={undefined} tile="1x1" />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('list', { name: 'Latest posts' })
    ).toBeVisible();
    await expect(canvas.queryByRole('list', { name: 'Pictures' })).toBeNull();
  },
};

/** Three posts by default. */
export const ThreePosts: Story = {
  args: { tile: '2x2', posts: { data: POSTS } },
  play: async ({ canvas }) => {
    await expect(
      within(canvas.getByRole('list', { name: 'Latest posts' })).getAllByRole(
        'listitem'
      )
    ).toHaveLength(3);
  },
};

/** While the app fetches the posts: a skeleton, read out as "Loading". */
export const PostsLoading: Story = {
  args: { tile: '2x2', posts: { data: null, loading: true } },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('status', { name: 'Loading' })
    ).toHaveAttribute('aria-busy', 'true');
    // The profile shows while the posts load.
    await expect(canvas.getByText('128K')).toBeVisible();
  },
};

/** Posts are only for a 2x2 card; a 1x1 card leaves them out. */
export const PostsOnlyOnTwoByTwo: Story = {
  args: { tile: '1x1', posts: { data: POSTS } },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('list')).toBeNull();
  },
};

/** Tint off: the button and the mark follow the theme's colours. */
export const ThemeColours: Story = {
  args: { tint: false },
  play: async ({ canvas, canvasElement }) => {
    // The theme's accent, as the browser writes a colour.
    const probe = document.createElement('span');
    probe.style.color = 'var(--site-accent)';
    themedPage(canvasElement).append(probe);
    const expected = getComputedStyle(probe).color;
    probe.remove();
    const button = canvas.getByRole('link', { name: /^Follow/ });
    await expect(getComputedStyle(button).backgroundColor).toBe(expected);
  },
};

/** A creator's own tint colour, with dark words when they read better. */
export const OwnColour: Story = {
  args: { color: '#facc15', platform: 'x', handle: 'desi_origins' },
  play: async ({ canvas }) => {
    const button = canvas.getByRole('link', { name: /^Follow/ });
    await expect(getComputedStyle(button).backgroundColor).toBe(
      'rgb(250, 204, 21)'
    );
    await expect(getComputedStyle(button).color).toBe('rgb(17, 17, 17)');
    await expect(button).toHaveAttribute('href', 'https://x.com/desi_origins');
  },
};

/** The creator's own words: another button word and what the count is called. */
export const OwnWords: Story = {
  args: {
    platform: 'spotify',
    handle: undefined,
    name: 'Desi Origins Radio',
    href: 'https://open.spotify.com/show/example',
    followers: 4300,
    buttonLabel: 'Listen',
    countLabel: '{n} monthly listeners',
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: 'Listen Desi Origins Radio on Spotify' })
    ).toBeVisible();
    await expect(canvas.getByText(/monthly listeners/)).toHaveTextContent(
      '4.3K monthly listeners'
    );
  },
};

/** A Discord server: Join server and members, linked by its invite. */
export const DiscordServer: Story = {
  args: {
    platform: 'discord',
    handle: 'Desi Origins Club',
    name: undefined,
    avatar: undefined,
    followers: 2300,
    href: 'https://discord.gg/example',
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Desi Origins Club')).toBeVisible();
    await expect(canvas.getByText(/members/)).toHaveTextContent('2.3K members');
    await expect(
      canvas.getByRole('link', { name: /^Join server/ })
    ).toHaveAttribute('href', 'https://discord.gg/example');
  },
};

/** No address and none that the handle can make: no button at all. */
export const NoLink: Story = {
  args: { platform: 'discord', handle: 'Desi Origins Club' },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('link')).toBeNull();
  },
};

/** An address a creator typed that isn't safe gets no button. */
export const UnsafeLink: Story = {
  args: { href: 'javascript:alert(1)' },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('link')).toBeNull();
    await expect(canvas.getByText('128K')).toBeVisible();
  },
};

/** In another language, through `labels` and `locale`. */
export const OtherLanguage: Story = {
  args: {
    locale: 'fr',
    followers: 1100,
    labels: {
      follow: 'Suivre',
      followers: '{n} abonnés',
      on: '{name} sur {platform}',
    },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: 'Suivre Desi Origins sur Instagram' })
    ).toBeVisible();
    await expect(canvas.getByText(/abonnés/)).toHaveTextContent(
      /^1,1\sk abonnés$/
    );
  },
};

/** Every platform, with its own word and colour, in both schemes. */
export const EveryPlatform: Story = {
  args: { avatar: undefined },
  render: (args) => (
    <div className="grid gap-3 sm:grid-cols-2">
      {SOCIAL_PLATFORMS.map((platform) => (
        <SocialCard
          key={platform}
          {...args}
          platform={platform}
          href={`https://example.com/${platform}`}
          name={`Desi Origins ${SOCIAL_PLATFORM_INFO[platform].name}`}
        />
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const cards = canvasElement.querySelectorAll('[data-block="social-card"]');
    await expect(cards).toHaveLength(SOCIAL_PLATFORMS.length);
    for (const card of cards) {
      const platform = card.getAttribute(
        'data-platform'
      ) as (typeof SOCIAL_PLATFORMS)[number];
      const info = SOCIAL_PLATFORM_INFO[platform];
      // The platform's own mark, drawn in the words' colour on the tint.
      const mark = card.querySelector(`svg[data-platform="${platform}"]`);
      await expect(mark, platform).toBeVisible();
      await expect(getComputedStyle(mark!).color).toBe(
        getComputedStyle(mark!.parentElement!).color
      );
      const button = within(card as HTMLElement).getByRole('link');
      await expect(button).toHaveTextContent(
        new RegExp(`^${SOCIAL_CARD_LABELS[info.action]}`)
      );
    }
  },
};

export const EveryPlatformDark: Story = {
  ...EveryPlatform,
  globals: { theme: 'dark' },
};

/**
 * A profile link pasted as the username: the card keeps just the name and
 * links to the profile, and a LinkedIn company page links to that page.
 */
export const PastedProfileLink: Story = {
  args: {
    platform: 'x',
    handle: 'https://x.com/levuche',
    name: undefined,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('@levuche')).toBeVisible();
    await expect(canvas.queryByText(/@https/)).toBeNull();
    await expect(canvas.getByRole('link')).toHaveAttribute(
      'href',
      'https://x.com/levuche'
    );
  },
};

/** A LinkedIn company page, typed as "company/levuche". */
export const LinkedInCompany: Story = {
  args: {
    platform: 'linkedin',
    handle: 'company/levuche',
    name: 'Levuche',
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link')).toHaveAttribute(
      'href',
      'https://www.linkedin.com/company/levuche/'
    );
  },
};
