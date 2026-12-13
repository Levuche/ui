import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import {
  CameraIcon,
  FeaturedLink,
  LinkList,
  LinkTile,
  SOCIAL_PLATFORM_INFO,
  SOCIAL_PLATFORMS,
  SocialIcons,
  socialProfileHref,
} from '../src';
import { expectTapSize } from './expect-tap-size';
import { SAMPLE_LINKS, SAMPLE_SOCIALS } from './sample-page';

const meta = {
  title: 'Blocks/Links',
  component: LinkList,
  tags: ['autodocs'],
  args: { label: 'Desi Origins links', links: SAMPLE_LINKS },
} satisfies Meta<typeof LinkList>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Links to other sites open in a new tab; email links don't. */
export const List: Story = {
  play: async ({ canvas }) => {
    const nav = canvas.getByRole('navigation', { name: 'Desi Origins links' });
    await expect(nav).toBeVisible();
    const youtube = canvas.getByRole('link', { name: /YouTube channel/ });
    await expect(youtube).toHaveAttribute('target', '_blank');
    await expect(youtube).toHaveAttribute(
      'rel',
      expect.stringContaining('noopener')
    );
    await expect(youtube).toHaveTextContent('New video every Friday');
    await expect(
      canvas.getByRole('link', { name: 'Email me' })
    ).not.toHaveAttribute('target');
    for (const link of canvas.getAllByRole('link')) {
      await expectTapSize(link, link.textContent ?? 'link');
    }
  },
};

export const Tile: StoryObj<typeof LinkTile> = {
  render: () => (
    <LinkTile
      href="https://www.instagram.com/example"
      icon={<CameraIcon size={20} />}
    >
      Instagram
    </LinkTile>
  ),
};

/** The one link a creator wants seen first, with a big picture. */
export const Featured: StoryObj<typeof FeaturedLink> = {
  render: () => (
    <FeaturedLink
      href="https://www.youtube.com/watch?v=M7lc1UVf-VE"
      title="New: how tea came to India"
      detail="12 minutes, out now"
    />
  ),
  play: async ({ canvas }) => {
    const link = canvas.getByRole('link', { name: /how tea came to India/ });
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveTextContent('12 minutes, out now');
  },
};

/** Round icon links, each named for screen readers. */
export const Social: StoryObj<typeof SocialIcons> = {
  render: () => <SocialIcons links={SAMPLE_SOCIALS} />,
  play: async ({ canvas }) => {
    const nav = canvas.getByRole('navigation', { name: 'Social accounts' });
    await expect(nav).toBeVisible();
    for (const name of ['Instagram', 'YouTube', 'Email']) {
      const link = canvas.getByRole('link', { name });
      await expectTapSize(link, name);
    }
    await expect(
      canvas.getByRole('link', { name: 'Email' })
    ).not.toHaveAttribute('target');
  },
};

/** A plain picture in one colour with a word on it, for the stories. */
const cover = (fill: string, word: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="${fill}"/><text x="48" y="56" font-family="sans-serif" font-size="20" text-anchor="middle" fill="#fff">${word}</text></svg>`
  )}`;

/** Links with a small picture on one side and a round arrow on the other. */
export const WithPicturesAndArrows: Story = {
  args: {
    links: [
      {
        label: 'Origins reel pack',
        detail: '100 prompts and 12 templates',
        href: 'https://example.com/pack',
        image: cover('#9a3412', 'Reels'),
        trailing: 'arrow',
      },
      {
        label: 'Latest video',
        detail: 'How tea came to India',
        href: 'https://example.com/video',
        image: cover('#0f766e', 'Tea'),
        trailing: 'arrow',
      },
    ],
  },
  play: async ({ canvas }) => {
    const link = canvas.getByRole('link', { name: /Origins reel pack/ });
    await expectTapSize(link, 'Origins reel pack');
    // The picture only repeats the words, and the arrow is decoration.
    await expect(link.querySelector('img')).toHaveAttribute('alt', '');
    await expect(link.querySelector('svg')).toHaveAttribute(
      'aria-hidden',
      'true'
    );
  },
};

/** Social icons on round chips with a thin line. */
export const SocialChips: StoryObj<typeof SocialIcons> = {
  render: () => <SocialIcons links={SAMPLE_SOCIALS} iconStyle="chip" />,
  play: async ({ canvas }) => {
    for (const link of canvas.getAllByRole('link')) {
      await expectTapSize(link, link.getAttribute('aria-label') ?? 'icon');
      await expect(getComputedStyle(link).borderTopWidth).toBe('1px');
    }
  },
};

/** An address for each platform, for the icon stories. */
const EVERY_ACCOUNT = SOCIAL_PLATFORMS.map((platform) => ({
  label: SOCIAL_PLATFORM_INFO[platform].name,
  href:
    socialProfileHref(platform, 'desi.origins') ??
    {
      // A Substack name can't hold a dot, so it has its own address.
      substack: 'https://desiorigins.substack.com',
      discord: 'https://discord.gg/desiorigins',
      spotify: 'https://open.spotify.com/artist/desiorigins',
      mastodon: 'https://mastodon.social/@desiorigins',
      whatsapp: 'https://wa.me/919876543210',
    }[platform as string] ??
    'https://example.com',
}));

/**
 * With no icon given, each link shows its platform's own mark, read from the
 * address, in every icon style; any other address shows a globe.
 */
export const EveryPlatformIcon: StoryObj<typeof SocialIcons> = {
  render: () => (
    <div className="grid gap-4">
      {(['plain', 'filled', 'outline', 'chip'] as const).map((iconStyle) => (
        <SocialIcons
          key={iconStyle}
          label={`Social accounts, ${iconStyle}`}
          iconStyle={iconStyle}
          links={[
            ...EVERY_ACCOUNT,
            { label: 'Website', href: 'https://example.com' },
          ]}
        />
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const iconStyle of ['plain', 'filled', 'outline', 'chip']) {
      const nav = canvas.getByRole('navigation', {
        name: `Social accounts, ${iconStyle}`,
      });
      for (const platform of SOCIAL_PLATFORMS) {
        const name = SOCIAL_PLATFORM_INFO[platform].name;
        const link = within(nav).getByRole('link', { name });
        await expectTapSize(link, name);
        const mark = link.querySelector(`svg[data-platform="${platform}"]`);
        await expect(mark, `${iconStyle} ${platform}`).toBeVisible();
        // In the text colour, so it reads in light and dark.
        await expect(getComputedStyle(mark!).color).toBe(
          getComputedStyle(link).color
        );
      }
      const site = within(nav).getByRole('link', { name: 'Website' });
      await expect(site.querySelector('svg[data-platform]')).toBeNull();
      await expect(site.querySelector('svg')).toBeVisible();
    }
  },
};

export const EveryPlatformIconDark: StoryObj<typeof SocialIcons> = {
  ...EveryPlatformIcon,
  globals: { theme: 'dark' },
};

/**
 * Icons from the built-in set (ui#325) in each row's small tile, plain and
 * in a tile of the row's own colour, drawn so they read on it.
 */
export const IconsFromTheSet: Story = {
  args: {
    label: 'Desi Origins links',
    links: [
      {
        label: 'New songs',
        href: 'https://example.com/music',
        iconName: 'music',
      },
      {
        label: 'Book a call',
        href: 'https://example.com/call',
        iconName: 'calendar',
      },
      {
        label: 'The shop',
        href: 'https://example.com/shop',
        iconName: 'shop',
        iconColor: '#facc15',
      },
      {
        label: 'Newsletter',
        href: 'mailto:hello@example.com',
        iconName: 'mail',
        iconColor: '#1d4ed8',
      },
    ],
  },
  play: async ({ canvasElement }) => {
    const icons = canvasElement.querySelectorAll('[data-site-icon]');
    await expect(icons).toHaveLength(4);
    for (const icon of icons) {
      await expect(icon).toHaveAttribute('aria-hidden', 'true');
    }
  },
};
