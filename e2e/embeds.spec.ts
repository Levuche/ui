import { isSafeMediaSrc } from '../src/system/href';
import { expect, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { LinkEmbed, SpotifyEmbed } from '../src/organisms/embeds';
import { YouTubeVideo } from '../src/organisms/media';
import { PreviewMode } from '../src/system/preview-mode';
import { isShortsLink, youtubeId } from '../src';
import { blockInfo } from '../src/system/registry';
import { fitsSetting } from '../src/system/settings';
import { colorHex } from '../src/system/contrast';
import {
  AMAZON_MUSIC_HOSTS,
  amazonMusicEmbed,
  appleMusicEmbed,
  applePodcastsEmbed,
  deezerEmbed,
  hostedSrc,
  lumaTickets,
  embedFor,
  instagramEmbed,
  loomEmbed,
  playsInPage,
  soundcloudEmbed,
  spotifyEmbed,
  tiktokEmbed,
  tintedSrc,
  threadsPostEmbed,
  twitchEmbed,
  vimeoEmbed,
  xPostEmbed,
  youtubePlaylistId,
} from '../src/system/embeds';

/* Pasted links become players only for the right host, and only by id. */

test('each service reads its own links', () => {
  expect(
    spotifyEmbed(
      'https://open.spotify.com/intl-de/track/4uLU6hMCjMI75M1A2tKUQC?si=x'
    )
  ).toEqual({
    service: 'spotify',
    src: 'https://open.spotify.com/embed/track/4uLU6hMCjMI75M1A2tKUQC',
    shape: 'audio',
  });
  expect(
    spotifyEmbed('https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M')
      ?.shape
  ).toBe('tall');
  expect(
    tiktokEmbed('https://www.tiktok.com/@chef/video/7212345678901234567')?.src
  ).toBe('https://www.tiktok.com/player/v1/7212345678901234567');
  expect(
    instagramEmbed('https://www.instagram.com/reel/C1a2B3c4D5e/')?.src
  ).toBe('https://www.instagram.com/reel/C1a2B3c4D5e/embed');
  expect(vimeoEmbed('https://vimeo.com/76979871')?.src).toBe(
    'https://player.vimeo.com/video/76979871?dnt=1'
  );
  expect(soundcloudEmbed('https://soundcloud.com/artist/a-song')?.src).toBe(
    'https://w.soundcloud.com/player/?url=https%3A%2F%2Fsoundcloud.com%2Fartist%2Fa-song&visual=false'
  );
  expect(
    loomEmbed('https://www.loom.com/share/0123456789abcdef0123456789abcdef')
      ?.src
  ).toBe('https://www.loom.com/embed/0123456789abcdef0123456789abcdef');
});

test('look-alike hosts and odd ids are refused', () => {
  expect(
    spotifyEmbed(
      'https://open.spotify.com.evil.test/track/4uLU6hMCjMI75M1A2tKUQC'
    )
  ).toBeNull();
  expect(spotifyEmbed('https://open.spotify.com/track/../../evil')).toBeNull();
  expect(
    tiktokEmbed('https://tiktok.com.evil.test/@a/video/7212345678901234567')
  ).toBeNull();
  expect(instagramEmbed('https://instagram.com/p/<script>')).toBeNull();
  expect(vimeoEmbed('javascript:alert(1)//vimeo.com/123456')).toBeNull();
  // A showcase's or album's number is the collection's, not a video's.
  expect(vimeoEmbed('https://vimeo.com/showcase/1234567')).toBeNull();
  expect(vimeoEmbed('https://vimeo.com/album/1234567')).toBeNull();
  expect(
    vimeoEmbed('https://vimeo.com/showcase/1234567/video/76979871')?.src
  ).toBe('https://player.vimeo.com/video/76979871?dnt=1');
  expect(loomEmbed('https://loom.com/share/not-an-id')).toBeNull();
});

test('embedFor plays listed services and leaves the rest as links', () => {
  expect(embedFor('https://youtu.be/dQw4w9WgXcQ', { youtubeId })?.service).toBe(
    'youtube'
  );
  expect(embedFor('https://vimeo.com/76979871')?.service).toBe('vimeo');
  expect(embedFor('https://example.com/video')).toBeNull();
  expect(
    embedFor('https://vimeo.com/76979871', { services: ['spotify'] })
  ).toBeNull();
});

test('SoundCloud plays compact or with artwork, and takes a colour', () => {
  const page = 'https%3A%2F%2Fsoundcloud.com%2Fartist%2Fa-song';
  expect(soundcloudEmbed('https://soundcloud.com/artist/a-song')).toEqual({
    service: 'soundcloud',
    src: `https://w.soundcloud.com/player/?url=${page}&visual=false`,
    shape: 'track',
    tint: 'color',
  });
  expect(
    soundcloudEmbed('https://soundcloud.com/artist/a-song', { visual: true })
  ).toMatchObject({
    src: `https://w.soundcloud.com/player/?url=${page}&visual=true`,
    shape: 'tall',
  });
  expect(
    soundcloudEmbed('https://soundcloud.com/artist/sets/summer')?.shape
  ).toBe('tall');
  expect(
    soundcloudEmbed('https://soundcloud.com.evil.test/artist/a-song')
  ).toBeNull();
  expect(soundcloudEmbed('https://soundcloud.com/artist/a%22song')).toBeNull();
});

test('Apple Music plays songs, albums and playlists by id', () => {
  expect(
    appleMusicEmbed(
      'https://music.apple.com/us/album/chai-at-dawn/1440857781?i=1440857786'
    )
  ).toEqual({
    service: 'applemusic',
    src: 'https://embed.music.apple.com/us/album/chai-at-dawn/1440857781?i=1440857786',
    shape: 'track',
  });
  expect(
    appleMusicEmbed('https://music.apple.com/us/album/chai-at-dawn/1440857781')
  ).toMatchObject({
    src: 'https://embed.music.apple.com/us/album/chai-at-dawn/1440857781',
    shape: 'tall',
  });
  expect(
    appleMusicEmbed('https://music.apple.com/in/song/monsoon/1440857786')?.shape
  ).toBe('track');
  expect(
    appleMusicEmbed(
      'https://music.apple.com/us/playlist/morning-chai/pl.u-8aAVZAjsXJ6X0v'
    )?.src
  ).toBe(
    'https://embed.music.apple.com/us/playlist/morning-chai/pl.u-8aAVZAjsXJ6X0v'
  );
  // A name in another script is left out; the id is enough.
  expect(
    appleMusicEmbed(
      'https://music.apple.com/jp/album/%E3%81%8A%E8%8C%B6/1440857781'
    )?.src
  ).toBe('https://embed.music.apple.com/jp/album/1440857781');
  expect(
    appleMusicEmbed('https://music.apple.com.evil.test/us/album/a/1440857781')
  ).toBeNull();
  expect(
    appleMusicEmbed('https://music.apple.com/us/artist/someone/1440857781')
  ).toBeNull();
  expect(
    appleMusicEmbed('https://music.apple.com/us/album/a/1440857781?i=x"y')
  ).toBeNull();
  expect(
    appleMusicEmbed('https://music.apple.com/us/album/a/../evil')
  ).toBeNull();
});

test('Amazon Music plays songs, albums and playlists by id (ui#498)', () => {
  expect(
    amazonMusicEmbed('https://music.amazon.com/albums/B0CHAI2024')
  ).toEqual({
    service: 'amazonmusic',
    src: 'https://music.amazon.com/embed/B0CHAI2024/',
    shape: 'tall',
  });
  // One song of an album: the song's own id is what plays.
  expect(
    amazonMusicEmbed(
      'https://music.amazon.com/albums/B0CHAI2024?trackAsin=B0MONSOON1&marketplaceId=X&musicTerritory=US'
    )?.src
  ).toBe('https://music.amazon.com/embed/B0MONSOON1/');
  expect(
    amazonMusicEmbed('https://music.amazon.com/tracks/B0MONSOON1')?.src
  ).toBe('https://music.amazon.com/embed/B0MONSOON1/');
  expect(
    amazonMusicEmbed('https://music.amazon.co.uk/playlists/B0PLAYLIST')?.src
  ).toBe('https://music.amazon.co.uk/embed/B0PLAYLIST/');
  // A listener's own playlist, from the country site its link is on.
  expect(
    amazonMusicEmbed(
      'https://music.amazon.in/user-playlists/0123456789abcdef0123456789abcdefsune'
    )?.src
  ).toBe('https://music.amazon.in/embed/0123456789abcdef0123456789abcdefsune/');
  expect(
    amazonMusicEmbed('https://www.music.amazon.de/albums/B0CHAI2024/')?.src
  ).toBe('https://music.amazon.de/embed/B0CHAI2024/');
  // Every country site is one a live page may load a player from.
  for (const host of AMAZON_MUSIC_HOSTS) {
    const embed = amazonMusicEmbed(`https://${host}/albums/B0CHAI2024`);
    expect(embed?.src, host).toBe(`https://${host}/embed/B0CHAI2024/`);
    expect(playsInPage(embed!.src), host).toBe(true);
  }
  // Not Amazon Music, not a kind the player takes, or not an id.
  for (const link of [
    'https://music.amazon.com.evil.test/albums/B0CHAI2024',
    'https://music.amazon.xyz/albums/B0CHAI2024',
    'https://www.amazon.com/albums/B0CHAI2024',
    'https://amazon.com/dp/B0CHAI2024',
    'https://music.amazon.com/artists/B0ARTIST01/desi-origins',
    'https://music.amazon.com/podcasts/0123456789abcdef0123456789abcdefsune',
    'https://music.amazon.com/albums/B0CHAI2024/extra',
    'https://music.amazon.com/albums/b0chai2024',
    'https://music.amazon.com/albums/B0CHAI20245',
    'https://music.amazon.com/albums/..%2Fevil',
    'https://music.amazon.com/albums/B0CHAI2024?trackAsin=x"y',
    'https://music.amazon.com/tracks/0123456789abcdef0123456789abcdefsune',
    'https://music.amazon.com/user-playlists/B0CHAI2024',
    'https://music.amazon.com/embed/B0CHAI2024',
    'javascript:alert(1)',
  ])
    expect(amazonMusicEmbed(link), link).toBeNull();
  // The Player section takes it too, unless its list leaves it out.
  expect(embedFor('https://music.amazon.com/tracks/B0MONSOON1')?.service).toBe(
    'amazonmusic'
  );
  expect(
    embedFor('https://music.amazon.com/tracks/B0MONSOON1', {
      services: ['spotify'],
    })
  ).toBeNull();
});

test('Deezer plays tracks, albums and playlists by id', () => {
  expect(deezerEmbed('https://www.deezer.com/en/track/3135556')).toEqual({
    service: 'deezer',
    src: 'https://widget.deezer.com/widget/auto/track/3135556',
    shape: 'track',
  });
  expect(deezerEmbed('https://www.deezer.com/album/302127')).toMatchObject({
    src: 'https://widget.deezer.com/widget/auto/album/302127',
    shape: 'tall',
  });
  expect(
    deezerEmbed('https://www.deezer.com/pt-br/playlist/908622995')?.src
  ).toBe('https://widget.deezer.com/widget/auto/playlist/908622995');
  expect(deezerEmbed('https://deezer.com.evil.test/track/3135556')).toBeNull();
  expect(deezerEmbed('https://www.deezer.com/en/artist/27')).toBeNull();
  expect(deezerEmbed('https://www.deezer.com/en/track/abc')).toBeNull();
  expect(deezerEmbed('https://www.deezer.com/en/track/31/extra')).toBeNull();
});

test('Apple Podcasts plays a show or one episode by id (app#12)', () => {
  expect(
    applePodcastsEmbed(
      'https://podcasts.apple.com/us/podcast/chai-talks/id1535809341'
    )
  ).toEqual({
    service: 'applepodcasts',
    src: 'https://embed.podcasts.apple.com/us/podcast/chai-talks/id1535809341',
    shape: 'tall',
  });
  expect(
    applePodcastsEmbed(
      'https://podcasts.apple.com/IN/podcast/chai-talks/id1535809341?i=1000650123456&uo=4'
    )
  ).toMatchObject({
    src: 'https://embed.podcasts.apple.com/in/podcast/chai-talks/id1535809341?i=1000650123456',
    shape: 'track',
  });
  // A name in another script is left out; the id still finds the show.
  expect(
    applePodcastsEmbed('https://podcasts.apple.com/fr/podcast/thé/id1535809341')
      ?.src
  ).toBe('https://embed.podcasts.apple.com/fr/podcast/id1535809341');
  expect(
    applePodcastsEmbed('https://podcasts.apple.com/us/podcast/id1535809341')
      ?.src
  ).toBe('https://embed.podcasts.apple.com/us/podcast/id1535809341');
  for (const bad of [
    'https://podcasts.apple.com.evil.test/us/podcast/x/id1535809341',
    'https://podcasts.apple.com/us/podcast/x/1535809341',
    'https://podcasts.apple.com/us/channel/x/id1535809341',
    'https://podcasts.apple.com/us/podcast/x/id1535809341?i=<script>',
    'https://podcasts.apple.com/podcast/x/id1535809341',
    'https://music.apple.com/us/podcast/x/id1535809341',
  ])
    expect(applePodcastsEmbed(bad), bad).toBeNull();
});

test('Twitch plays a past broadcast or a clip, told the page’s host (app#12)', () => {
  expect(twitchEmbed('https://www.twitch.tv/videos/2245678901')).toEqual({
    service: 'twitch',
    src: 'https://player.twitch.tv/?video=v2245678901&autoplay=true',
    shape: 'video',
    host: 'parent',
  });
  expect(
    twitchEmbed('https://m.twitch.tv/videos/2245678901?t=1h2m3s')?.src
  ).toBe(
    'https://player.twitch.tv/?video=v2245678901&autoplay=true&time=1h2m3s'
  );
  // A start time that isn't one is dropped, not passed on.
  expect(
    twitchEmbed('https://www.twitch.tv/videos/2245678901?t=1h%26x%3Dy')?.src
  ).toBe('https://player.twitch.tv/?video=v2245678901&autoplay=true');
  expect(
    twitchEmbed('https://www.twitch.tv/chef/clip/BraveSpicySamosaKappa-a1B2c3')
      ?.src
  ).toBe(
    'https://clips.twitch.tv/embed?clip=BraveSpicySamosaKappa-a1B2c3&autoplay=true'
  );
  expect(
    twitchEmbed('https://clips.twitch.tv/BraveSpicySamosaKappa')?.src
  ).toBe(
    'https://clips.twitch.tv/embed?clip=BraveSpicySamosaKappa&autoplay=true'
  );
  for (const bad of [
    // A channel is the Live status block's, and a profile card's.
    'https://www.twitch.tv/chef',
    'https://www.twitch.tv/videos/abc',
    'https://www.twitch.tv/videos/12',
    'https://twitch.tv.evil.test/videos/2245678901',
    'https://www.twitch.tv/chef/clip/<script>',
    'https://clips.twitch.tv/embed',
    'https://clips.twitch.tv/a/b',
  ])
    expect(twitchEmbed(bad), bad).toBeNull();
  expect(embedFor('https://www.twitch.tv/videos/2245678901')?.service).toBe(
    'twitch'
  );
  expect(
    embedFor('https://podcasts.apple.com/us/podcast/x/id1535809341')?.service
  ).toBe('applepodcasts');
  expect(
    embedFor('https://www.twitch.tv/videos/2245678901', {
      services: ['youtube'],
    })
  ).toBeNull();
});

test('an X or Threads post shows by its id, nothing else (app#12)', () => {
  const tweet = {
    service: 'x',
    src: 'https://platform.twitter.com/embed/Tweet.html?id=1868123456789012345&dnt=true',
    shape: 'vertical',
  };
  for (const link of [
    'https://x.com/chef/status/1868123456789012345',
    'https://twitter.com/Chef_99/status/1868123456789012345?s=20',
    'https://mobile.twitter.com/chef/status/1868123456789012345',
    'https://x.com/chef/status/1868123456789012345/photo/1',
    'https://x.com/i/web/status/1868123456789012345',
  ])
    expect(xPostEmbed(link), link).toEqual(tweet);
  for (const bad of [
    'https://x.com/chef',
    'https://x.com/chef/status/abc',
    'https://x.com.evil.test/chef/status/1868123456789012345',
    'https://x.com/status/1868123456789012345',
    'https://x.com/a-b/status/1868123456789012345',
    'https://x.com/chef/status/1868123456789012345/photo/1/x/y',
  ])
    expect(xPostEmbed(bad), bad).toBeNull();
  expect(
    threadsPostEmbed(
      'https://www.threads.net/@chef.cooks/post/DDa1B2c3D4e?xmt=1'
    )
  ).toEqual({
    service: 'threads',
    src: 'https://www.threads.com/@chef.cooks/post/DDa1B2c3D4e/embed',
    shape: 'vertical',
  });
  for (const bad of [
    'https://www.threads.com/@chef',
    'https://www.threads.com/chef/post/DDa1B2c3D4e',
    'https://www.threads.com/@chef/post/<script>',
    'https://threads.com.evil.test/@chef/post/DDa1B2c3D4e',
    'https://www.threads.com/@chef/post/DDa1B2c3D4e/media',
  ])
    expect(threadsPostEmbed(bad), bad).toBeNull();
  expect(
    embedFor('https://x.com/chef/status/1868123456789012345')?.service
  ).toBe('x');
  expect(
    embedFor('https://www.threads.com/@chef/post/DDa1B2c3D4e')?.service
  ).toBe('threads');
  expect(
    embedFor('https://x.com/chef/status/1868123456789012345', {
      services: ['threads'],
    })
  ).toBeNull();
});

test('the page’s host goes in only as a plain host', () => {
  const src = 'https://player.twitch.tv/?video=v2245678901&autoplay=true';
  expect(
    new URL(hostedSrc(src, 'parent', 'Chai.levuche.page')).searchParams.get(
      'parent'
    )
  ).toBe('chai.levuche.page');
  expect(hostedSrc(src, 'parent', 'localhost')).toContain('parent=localhost');
  for (const bad of ['', 'a b', 'x&parent=evil.test', '.evil', 'évil.test'])
    expect(hostedSrc(src, 'parent', bad), bad).toBe(src);
  expect(hostedSrc(src, undefined, 'levuche.page')).toBe(src);
  expect(hostedSrc(src, 'parent', null)).toBe(src);
});

test('a player takes the page’s colour as hex, and only a plain colour', () => {
  const src = 'https://w.soundcloud.com/player/?url=x&visual=false';
  expect(
    new URL(tintedSrc(src, 'color', '#C2410C')).searchParams.get('color')
  ).toBe('#c2410c');
  expect(
    new URL(tintedSrc(src, 'color', 'rgb(15, 118, 110)')).searchParams.get(
      'color'
    )
  ).toBe('#0f766e');
  expect(tintedSrc(src, 'color', 'red; background: url(x)')).toBe(src);
  expect(tintedSrc(src, 'color', null)).toBe(src);
  expect(tintedSrc(src, undefined, '#c2410c')).toBe(src);
  expect(colorHex('#fff')).toBe('#ffffff');
  expect(colorHex('hsl(0 100% 50%)')).toBe('#ff0000');
  expect(colorHex('var(--x)')).toBeNull();
});

test('embedFor plays Apple Music and Deezer links too', () => {
  expect(
    embedFor('https://music.apple.com/us/song/monsoon/1440857786')?.service
  ).toBe('applemusic');
  expect(embedFor('https://www.deezer.com/en/track/3135556')?.service).toBe(
    'deezer'
  );
  expect(
    embedFor('https://www.deezer.com/en/track/3135556', {
      services: ['spotify'],
    })
  ).toBeNull();
});

test('audio takes a link or a local clip, nothing else', () => {
  expect(isSafeMediaSrc('https://example.com/a.mp3')).toBe(true);
  expect(isSafeMediaSrc('/media/a.mp3')).toBe(true);
  expect(isSafeMediaSrc('blob:https://example.com/1234')).toBe(true);
  expect(isSafeMediaSrc('data:audio/wav;base64,AAAA')).toBe(true);
  expect(isSafeMediaSrc('data:text/html;base64,AAAA')).toBe(false);
  expect(isSafeMediaSrc('data:video/mp4;base64,AAAA')).toBe(false);
  expect(isSafeMediaSrc('data:video/mp4;base64,AAAA', 'video')).toBe(true);
  expect(isSafeMediaSrc('javascript:alert(1)')).toBe(false);
  expect(isSafeMediaSrc('mailto:a@example.com')).toBe(false);
});

/* A live levuche.page runs no script, so a play button that only plays
 * through script would do nothing there. With the thing's own page the
 * button is a link to it: script plays it here, no script opens it there. */
const html = (node: ReturnType<typeof createElement>) =>
  renderToStaticMarkup(node);

test('a player’s button is a link to the song or video itself', () => {
  const song = 'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC';
  const spotify = html(
    createElement(SpotifyEmbed, { url: song, title: 'A song' })
  );
  expect(spotify).toContain(`href="${song}"`);
  expect(spotify).toContain('target="_blank"');
  expect(spotify).toContain('rel="noopener noreferrer"');
  expect(spotify).not.toContain('<iframe');

  const video = html(
    createElement(YouTubeVideo, {
      video: 'dQw4w9WgXcQ',
      title: 'A video',
      start: 42,
    })
  );
  expect(video).toContain(
    'href="https://www.youtube.com/watch?v=dQw4w9WgXcQ&amp;t=42"'
  );
  const short = html(
    createElement(YouTubeVideo, {
      video: 'dQw4w9WgXcQ',
      title: 'A short',
      vertical: true,
    })
  );
  expect(short).toContain('href="https://www.youtube.com/shorts/dQw4w9WgXcQ"');
  // A Shorts link typed in is upright though the toggle was left off (ui#142).
  const typed = html(
    createElement(YouTubeVideo, {
      video: 'https://www.youtube.com/shorts/dQw4w9WgXcQ',
      title: 'A short',
      vertical: false,
    })
  );
  expect(typed).toContain('href="https://www.youtube.com/shorts/dQw4w9WgXcQ"');
  expect(typed).toBe(short);
});

test('with no script a Twitch, podcast or post link opens the thing itself', () => {
  for (const url of [
    'https://www.twitch.tv/videos/2245678901',
    'https://podcasts.apple.com/us/podcast/chai-talks/id1535809341',
    'https://x.com/chef/status/1868123456789012345',
    'https://www.threads.com/@chef/post/DDa1B2c3D4e',
  ]) {
    const page = html(createElement(LinkEmbed, { url, title: 'A show' }));
    expect(page, url).toContain(`href="${url}"`);
    expect(page, url).not.toContain('<iframe');
  }
});

test('a YouTube playlist plays the playlist, with no script a link to it (app#12)', () => {
  const list = 'PLbpi6ZahtOH6Blw3RGYpWkSByi_T7Rygb';
  for (const link of [
    `https://www.youtube.com/playlist?list=${list}`,
    `https://m.youtube.com/playlist?list=${list}&si=abc`,
    `https://music.youtube.com/playlist?list=${list}`,
    `https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=${list}`,
    `https://youtu.be/dQw4w9WgXcQ?list=${list}`,
  ]) {
    expect(youtubePlaylistId(link), link).toBe(list);
  }
  for (const link of [
    'https://www.youtube.com/playlist?list=WL',
    'https://www.youtube.com/playlist?list=LL',
    `https://evil.test/playlist?list=${list}`,
    `https://youtube.com.evil.test/playlist?list=${list}`,
    'https://www.youtube.com/playlist?list=<script>',
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    `list=${list}`,
    '',
  ]) {
    expect(youtubePlaylistId(link), link).toBeNull();
  }

  // The playlist's own link plays from its first video.
  expect(
    embedFor(`https://www.youtube.com/playlist?list=${list}`, { youtubeId })
  ).toEqual({
    service: 'youtube',
    src: `https://www.youtube-nocookie.com/embed/videoseries?list=${list}&autoplay=1&rel=0`,
    shape: 'video',
  });
  // A video in a playlist plays that video, then the rest of the list.
  expect(
    embedFor(`https://youtu.be/dQw4w9WgXcQ?list=${list}`, { youtubeId })?.src
  ).toBe(
    `https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0&list=${list}`
  );

  const playlist = html(
    createElement(YouTubeVideo, {
      video: `https://www.youtube.com/playlist?list=${list}`,
      title: 'A playlist',
      start: 42,
      vertical: true,
    })
  );
  // No script: the button opens the playlist on YouTube. No video means no
  // YouTube picture, no start time and no upright Short.
  expect(playlist).toContain(
    `href="https://www.youtube.com/playlist?list=${list}"`
  );
  expect(playlist).not.toContain('i.ytimg.com');
  expect(playlist).not.toContain('aspect-[9/16]');
  const inList = html(
    createElement(YouTubeVideo, {
      video: `https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=${list}`,
      title: 'A video in a playlist',
      start: 42,
    })
  );
  expect(inList).toContain(
    `href="https://www.youtube.com/watch?v=dQw4w9WgXcQ&amp;list=${list}&amp;t=42"`
  );
  expect(inList).toContain('i.ytimg.com/vi/dQw4w9WgXcQ/');
  expect(
    html(
      createElement(YouTubeVideo, {
        video: 'https://www.youtube.com/@channel',
        title: 'x',
      })
    )
  ).toBe('');
});

test('a Shorts link is told from any other YouTube link', () => {
  for (const link of [
    'https://www.youtube.com/shorts/dQw4w9WgXcQ',
    'https://youtube.com/shorts/dQw4w9WgXcQ?feature=share',
    'https://m.youtube.com/shorts/dQw4w9WgXcQ',
    ' https://www.youtube.com/shorts/dQw4w9WgXcQ ',
  ]) {
    expect(isShortsLink(link), link).toBe(true);
  }
  for (const link of [
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    'https://youtu.be/dQw4w9WgXcQ',
    'https://evil.test/shorts/dQw4w9WgXcQ',
    'https://youtube.com.evil.test/shorts/dQw4w9WgXcQ',
    'dQw4w9WgXcQ',
    '',
  ]) {
    expect(isShortsLink(link), link).toBe(false);
  }
});

test('the help offers only what the link check takes (ui#142)', () => {
  const help = (block: string, name: string) =>
    blockInfo(block)!.settings.find((field) => field.name === name)!.help ?? '';
  expect(help('youtube-video', 'video')).not.toMatch(/\bid\b/);
  expect(help('ticket-embed', 'src')).not.toMatch(/\bor evt- id\b/);
  // Each link the help offers passes the link check and gives tickets.
  const link = blockInfo('ticket-embed')!.settings.find(
    (field) => field.name === 'src'
  )!;
  for (const page of [
    'https://luma.com/event/evt-AbC123xyz',
    'https://luma.com/embed/event/evt-AbC123xyz/simple',
  ]) {
    expect(fitsSetting(link, page), page).toBe(true);
    expect(lumaTickets(page), page).not.toBeNull();
  }
});

test('the editor’s preview keeps a still button, never a link', () => {
  const song = 'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC';
  const preview = html(
    createElement(
      PreviewMode,
      { enabled: true },
      createElement(SpotifyEmbed, { url: song, title: 'A song' })
    )
  );
  expect(preview).not.toContain(`href="${song}"`);
  expect(preview).toContain('data-preview-placeholder');
});

test('with no cover a player says what it is and where it’s from (app#1501)', () => {
  const words = (node: ReturnType<typeof createElement>) =>
    /data-blank-cover[\s\S]*?<\/summary>|data-blank-cover[\s\S]*$/.exec(
      html(node)
    )?.[0] ?? '';
  for (const [url, site] of [
    ['https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC', 'Spotify'],
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'YouTube'],
    ['https://www.tiktok.com/@chef/video/7212345678901234567', 'TikTok'],
    // Opens the other site when the page runs no script.
    ['https://www.twitch.tv/videos/2245678901', 'Twitch'],
  ] as const) {
    const blank = words(
      createElement(LinkEmbed, { url, title: 'Chai at dawn' })
    );
    expect(blank, site).toContain('>Chai at dawn</span>');
    expect(blank, site).toContain(`>${site}</span>`);
    // Once: the title above the player isn't said again on it.
    const titled = words(
      createElement(LinkEmbed, { url, title: 'Chai at dawn', showTitle: true })
    );
    expect(titled, site).not.toContain('>Chai at dawn</span>');
    expect(titled, site).toContain(`>${site}</span>`);
    // With a cover it stays as it was.
    expect(
      html(
        createElement(LinkEmbed, {
          url,
          title: 'Chai at dawn',
          poster: '/cover.jpg',
        })
      ),
      site
    ).not.toContain('data-blank-cover');
  }
  const video = (poster?: null) =>
    html(
      createElement(YouTubeVideo, {
        video: 'dQw4w9WgXcQ',
        title: 'Chai at dawn',
        poster,
      })
    );
  expect(video(null)).toContain('data-blank-cover');
  // Every word it shows is in the button's name too, for someone who says it.
  expect(video(null)).toContain('aria-label="Play: Chai at dawn, YouTube"');
  expect(video()).toContain('aria-label="Play: Chai at dawn"');
  // Left empty, YouTube's own picture is the cover.
  expect(video()).not.toContain('data-blank-cover');
});
