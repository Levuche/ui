import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fireEvent, userEvent } from 'storybook/test';
import {
  AmazonMusicEmbed,
  AppleMusicEmbed,
  AudioPlayer,
  DeezerEmbed,
  InstagramPost,
  LinkEmbed,
  PodcastEpisodes,
  SoundCloudEmbed,
  SpotifyEmbed,
  TikTokVideo,
} from '../src';
import { expectTapSize } from './expect-tap-size';
import { onScreen } from './screens';

/** A second of silence, so the audio stories never reach the network. */
const SILENCE =
  'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';

const meta = {
  title: 'Blocks/Embeds',
  component: SpotifyEmbed,
  tags: ['autodocs'],
  args: {
    url: 'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC',
    title: 'Chai at dawn',
  },
} satisfies Meta<typeof SpotifyEmbed>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A track: a play button until pressed, then Spotify's player. */
export const Spotify: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(canvasElement.querySelector('iframe')).toBeNull();
    const play = canvas.getByRole('link', {
      name: 'Play: Chai at dawn, Spotify',
    });
    await expect(play).toHaveAttribute('data-action', 'play_spotify');
  },
};

/**
 * No cover: the play button says what it plays and where it's from, so a
 * page of songs and videos isn't a column of blank boxes (app#1501).
 */
export const WithoutACover: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <SpotifyEmbed
        url="https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC"
        title="Chai at dawn"
      />
      <SpotifyEmbed
        url="https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC"
        title="Chai at dawn"
        showTitle
      />
      <InstagramPost
        url="https://www.instagram.com/p/C1a2B3c4D5e/"
        title="The first rain of the year, from the roof"
      />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const covers = canvasElement.querySelectorAll('[data-blank-cover]');
    await expect(covers).toHaveLength(3);
    await expect(covers[0]).toHaveTextContent('Chai at dawn Spotify');
    // The title is above this one already.
    await expect(covers[1]).toHaveTextContent('Spotify');
    await expect(covers[1]).not.toHaveTextContent('Chai at dawn');
    await expect(covers[2]).toHaveTextContent('Instagram');
    await expect(
      canvas.getAllByRole('link', { name: 'Play: Chai at dawn, Spotify' })
    ).toHaveLength(2);
  },
};

/** A link Spotify can't play shows as a plain link. */
export const NotSpotify: Story = {
  args: { url: 'https://example.com/chai', title: 'Chai at dawn' },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: /Chai at dawn/ })
    ).toHaveAttribute('href', 'https://example.com/chai');
  },
};

/** The height of a block's player, in pixels. */
const playerHeight = (canvasElement: HTMLElement, name: RegExp) =>
  [...canvasElement.querySelectorAll('a, button')]
    .find((control) => name.test(control.getAttribute('aria-label') ?? ''))
    ?.getBoundingClientRect().height ?? 0;

/**
 * A SoundCloud track in the slim player. When play is pressed it takes the
 * colour of the page's buttons.
 */
export const SoundCloud: StoryObj<typeof SoundCloudEmbed> = {
  render: () => (
    <SoundCloudEmbed
      url="https://soundcloud.com/desi-origins/chai-at-dawn"
      title="Chai at dawn"
      showTitle
      detail="Asha Menon"
    />
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(canvasElement.querySelector('iframe')).toBeNull();
    const play = canvas.getByRole('link', {
      name: 'Play: Chai at dawn, SoundCloud',
    });
    await expect(play).toHaveAttribute('data-action', 'play_soundcloud');
    await expectTapSize(play, 'Play');
    await expect(
      canvasElement.querySelector('[data-block="soundcloud-embed"]')
    ).toHaveAttribute('data-service', 'soundcloud');
    await expect(
      canvas.getByRole('heading', { name: 'Chai at dawn' })
    ).toBeVisible();
  },
};

/** The player with big artwork, on a phone: taller than the slim one. */
export const SoundCloudArtwork: StoryObj<typeof SoundCloudEmbed> = {
  globals: onScreen('phone'),
  render: () => (
    <div className="flex flex-col gap-4">
      <SoundCloudEmbed
        url="https://soundcloud.com/desi-origins/chai-at-dawn"
        title="Chai at dawn"
        player="visual"
      />
      <SoundCloudEmbed
        url="https://soundcloud.com/desi-origins/monsoon"
        title="Monsoon"
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const big = playerHeight(canvasElement, /Chai at dawn/);
    const slim = playerHeight(canvasElement, /Monsoon/);
    await expect(slim).toBeGreaterThanOrEqual(44);
    await expect(big).toBeGreaterThan(slim);
  },
};

/** An Apple Music album, then one song of it. */
export const AppleMusic: StoryObj<typeof AppleMusicEmbed> = {
  render: () => (
    <div className="flex flex-col gap-4">
      <AppleMusicEmbed
        url="https://music.apple.com/us/album/monsoon-songs/1440857781"
        title="Monsoon songs"
      />
      <AppleMusicEmbed
        url="https://music.apple.com/us/album/monsoon-songs/1440857781?i=1440857786"
        title="Chai at dawn"
      />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(canvasElement.querySelector('iframe')).toBeNull();
    await expect(
      canvas.getByRole('link', { name: 'Play: Monsoon songs, Apple Music' })
    ).toHaveAttribute('data-action', 'play_applemusic');
    await expect(playerHeight(canvasElement, /Monsoon songs/)).toBeGreaterThan(
      playerHeight(canvasElement, /Chai at dawn/)
    );
  },
};

/** A Deezer playlist, with the creator's own words on the button, on a tablet. */
export const Deezer: StoryObj<typeof DeezerEmbed> = {
  globals: onScreen('tablet'),
  render: () => (
    <DeezerEmbed
      url="https://www.deezer.com/en/playlist/908622995"
      title="Morning chai"
      labels={{ play: 'Listen: {title}' }}
    />
  ),
  play: async ({ canvas }) => {
    const play = canvas.getByRole('link', {
      name: 'Listen: Morning chai, Deezer',
    });
    await expect(play).toHaveAttribute('data-action', 'play_deezer');
    await expectTapSize(play, 'Play');
  },
};

/**
 * An Amazon Music album from the US site, then a listener's own playlist
 * from the India site: each plays from the country site its link is on, and
 * an artist's page, which the player doesn't take, stays a plain link.
 */
export const AmazonMusic: StoryObj<typeof AmazonMusicEmbed> = {
  render: () => (
    <div className="flex flex-col gap-4">
      <AmazonMusicEmbed
        url="https://music.amazon.com/albums/B0CHAI2024"
        title="Monsoon songs"
      />
      <AmazonMusicEmbed
        url="https://music.amazon.in/user-playlists/0123456789abcdef0123456789abcdefsune"
        title="Morning chai"
      />
      <AmazonMusicEmbed
        url="https://music.amazon.com/artists/B0ARTIST01/desi-origins"
        title="Desi Origins on Amazon Music"
      />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(canvasElement.querySelector('iframe')).toBeNull();
    const play = canvas.getByRole('link', {
      name: 'Play: Monsoon songs, Amazon Music',
    });
    await expect(play).toHaveAttribute('data-action', 'play_amazonmusic');
    await expectTapSize(play, 'Play');
    await expect(
      canvas.getByRole('link', { name: 'Play: Morning chai, Amazon Music' })
    ).toHaveAttribute('data-action', 'play_amazonmusic');
    await expect(
      canvas.getByRole('link', { name: /Desi Origins on Amazon Music/ })
    ).toHaveAttribute(
      'href',
      'https://music.amazon.com/artists/B0ARTIST01/desi-origins'
    );
  },
};

/** A music link the block can't play shows as a plain link. */
export const NotMusic: StoryObj<typeof DeezerEmbed> = {
  render: () => (
    <DeezerEmbed url="https://example.com/playlist" title="Morning chai" />
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(
      canvas.getByRole('link', { name: /Morning chai/ })
    ).toHaveAttribute('href', 'https://example.com/playlist');
    await expect(canvasElement.querySelector('button')).toBeNull();
  },
};

/** A TikTok video, tall, on a phone. */
export const TikTok: StoryObj<typeof TikTokVideo> = {
  globals: onScreen('phone'),
  render: () => (
    <TikTokVideo
      url="https://www.tiktok.com/@chef/video/7212345678901234567"
      title="Folding a samosa in 20 seconds"
      showTitle
    />
  ),
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('heading', { name: 'Folding a samosa in 20 seconds' })
    ).toBeVisible();
    await expectTapSize(
      canvas.getByRole('link', { name: /Play: Folding/ }),
      'Play'
    );
  },
};

/** An Instagram reel. */
export const Instagram: StoryObj<typeof InstagramPost> = {
  render: () => (
    <InstagramPost
      url="https://www.instagram.com/reel/C1a2B3c4D5e/"
      title="The spice market at 6 am"
    />
  ),
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: /Play: The spice market/ })
    ).toHaveAttribute('data-action', 'play_instagram');
  },
};

/** Any listed service plays; this one is a Vimeo link, on a tablet. */
export const AnyLink: StoryObj<typeof LinkEmbed> = {
  globals: onScreen('tablet'),
  render: () => (
    <LinkEmbed url="https://vimeo.com/76979871" title="Behind the cookbook" />
  ),
  play: async ({ canvasElement }) => {
    await expect(
      canvasElement.querySelector('[data-block="link-embed"]')
    ).toHaveAttribute('data-service', 'vimeo');
  },
};

/**
 * An Apple Podcasts episode and a Twitch video in the any-link block, on a
 * phone (app#12). Twitch's player is told the page's host when play is
 * pressed, as Twitch asks.
 */
export const PodcastAndTwitch: StoryObj<typeof LinkEmbed> = {
  globals: onScreen('phone'),
  render: () => (
    <div className="flex flex-col gap-4">
      <LinkEmbed
        url="https://podcasts.apple.com/us/podcast/introducing-apple-events/id1473854035?i=1000485307531"
        title="Chai talks, episode 12"
      />
      <LinkEmbed
        url="https://www.twitch.tv/videos/2929921638"
        title="The great bake-off stream"
      />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const blocks = canvasElement.querySelectorAll('[data-block="link-embed"]');
    await expect(blocks[0]).toHaveAttribute('data-service', 'applepodcasts');
    await expect(blocks[1]).toHaveAttribute('data-service', 'twitch');
    const podcast = canvas.getByRole('link', {
      name: 'Play: Chai talks, episode 12, Apple Podcasts',
    });
    await expect(podcast).toHaveAttribute('data-action', 'play_applepodcasts');
    await expectTapSize(podcast, 'Play');
    const twitch = canvas.getByRole('link', {
      name: 'Play: The great bake-off stream, Twitch',
    });
    await expect(twitch).toHaveAttribute(
      'href',
      'https://www.twitch.tv/videos/2929921638'
    );
    await userEvent.click(twitch);
    const frame = await canvas.findByTitle('The great bake-off stream');
    await expect(
      new URL(frame.getAttribute('src') ?? '').searchParams.get('parent')
    ).toBe(window.location.hostname);
  },
};

/** A post from X and one from Threads in the any-link block (app#12). */
export const XAndThreadsPosts: StoryObj<typeof LinkEmbed> = {
  globals: onScreen('tablet'),
  render: () => (
    <div className="flex flex-col gap-4">
      <LinkEmbed
        url="https://x.com/Interior/status/463440424141459456"
        title="My post about the new menu"
      />
      <LinkEmbed
        url="https://www.threads.com/@chef/post/DDa1B2c3D4e"
        title="Behind the kitchen door"
      />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(canvasElement.querySelector('iframe')).toBeNull();
    const blocks = canvasElement.querySelectorAll('[data-block="link-embed"]');
    await expect(blocks[0]).toHaveAttribute('data-service', 'x');
    await expect(blocks[1]).toHaveAttribute('data-service', 'threads');
    const x = canvas.getByRole('link', {
      name: 'Play: My post about the new menu, X',
    });
    await expect(x).toHaveAttribute('data-action', 'play_x');
    await expect(x).toHaveAttribute(
      'href',
      'https://x.com/Interior/status/463440424141459456'
    );
    await expectTapSize(x, 'Play');
    await expect(
      canvas.getByRole('link', {
        name: 'Play: Behind the kitchen door, Threads',
      })
    ).toHaveAttribute('data-action', 'play_threads');
  },
};

/** One track with its own controls. */
export const Audio: StoryObj<typeof AudioPlayer> = {
  globals: onScreen('desktop'),
  render: () => (
    <AudioPlayer
      heading="My new single"
      src={SILENCE}
      title="Monsoon"
      detail="Asha Menon"
      transcriptHref="https://example.com/lyrics"
    />
  ),
  play: async ({ canvas }) => {
    const play = canvas.getByRole('button', { name: 'Play Monsoon' });
    await expectTapSize(play, 'Play');
    await expect(
      canvas.getByRole('slider', { name: 'Position' })
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole('link', { name: 'Transcript' })
    ).toBeVisible();
    await userEvent.click(play);
    // The silent clip ends at once; the button names the next press.
    fireEvent.ended(play.parentElement!.querySelector('audio')!);
    await expect(
      canvas.getByRole('button', { name: 'Play Monsoon' })
    ).toBeVisible();
  },
};

/** The newest episodes, from data the app reads from the feed. */
export const Podcast: StoryObj<typeof PodcastEpisodes> = {
  render: () => (
    <PodcastEpisodes
      title="Origins, the podcast"
      allHref="https://example.com/podcast"
      data={[
        {
          title: 'Where chai came from',
          audioUrl: `${SILENCE}#1`,
          detail: '12 Nov 2026 · 42 min',
        },
        {
          title: 'The first samosa',
          audioUrl: `${SILENCE}#2`,
          detail: '5 Nov 2026 · 38 min',
        },
      ]}
    />
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('listitem')).toHaveLength(2);
    await expect(
      canvas.getByRole('button', { name: 'Play Where chai came from' })
    ).toBeVisible();
  },
};

/** While the feed loads. */
export const PodcastLoading: StoryObj<typeof PodcastEpisodes> = {
  render: () => <PodcastEpisodes title="Origins, the podcast" loading />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status', { name: 'Loading' })).toBeVisible();
  },
};
