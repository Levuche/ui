import { expect, test } from '@playwright/test';
import { createElement, type ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import {
  IN_PAGE_PLAYER_ORIGINS,
  LinkEmbed,
  PreviewMode,
  SiteOverlay,
  SoundCloudEmbed,
  SpotifyEmbed,
  YouTubeVideo,
  pageOverlays,
  playsInPage,
} from '../src';
import { EMBED_SERVICES, embedFor } from '../src/system/embeds';
import { youtubeId } from '../src/organisms/media';

/*
 * A player in a sheet or pop-up plays in the page with no script (ui#364).
 * No browser: what the page's HTML holds. player-sheet-browser.spec.ts
 * checks loading and stopping in a real browser.
 */

const link = {
  href: '#trailer',
  title: 'Watch the trailer',
  opens: { as: 'sheet' as const, title: 'The trailer' },
};
const [sheet] = pageOverlays([{ props: link }]);
const inSheetElement = (child: ReactElement) =>
  createElement(SiteOverlay, { overlay: sheet, children: child });
const inSheet = (child: ReactElement) => renderToString(inSheetElement(child));

const video = createElement(YouTubeVideo, {
  video: 'https://www.youtube.com/watch?v=M7lc1UVf-VE',
  title: 'How tea came to India',
  poster: null,
});

test('a video in a sheet is an <object> in the page’s HTML', () => {
  const html = inSheet(video);
  expect(html).toContain('<dialog');
  expect(html).toMatch(
    /<object[^>]*data="https:\/\/www\.youtube-nocookie\.com\/embed\/M7lc1UVf-VE\?autoplay=1&amp;rel=0"/
  );
  expect(html).toMatch(/<object[^>]*type="text\/html"/);
  expect(html).toMatch(/<object[^>]*title="How tea came to India"/);
  expect(html).toContain('data-player="in-page"');
  // No script on the page, and no iframe: nothing loads until it opens.
  expect(html).not.toContain('<iframe');
  expect(html).not.toContain('<script');
  // A browser that can't load it gets the video on YouTube instead.
  expect(html).toMatch(
    /<object[^>]*>[\s\S]*href="https:\/\/www\.youtube\.com\/watch\?v=M7lc1UVf-VE"[\s\S]*<\/object>/
  );
});

test('a player outside a sheet waits for a press, then plays in place (ui#495)', () => {
  const html = renderToString(video);
  // Not the sheet's drawing, which loads as soon as it's drawn.
  expect(html).not.toContain('data-player="in-page"');
  // The cover is a <details> that starts closed, and the player is inside
  // it, held out of the drawing until the <details> is open.
  expect(html).toMatch(/<details[^>]*data-player="in-place"/);
  expect(html).not.toMatch(/<details[^>]* open/);
  expect(html).toMatch(
    /<summary[^>]*aria-label="Play: How tea came to India, YouTube"/
  );
  const player = /<object[^>]*>/.exec(html)?.[0] ?? '';
  expect(player).toContain(
    'data="https://www.youtube-nocookie.com/embed/M7lc1UVf-VE?autoplay=1&amp;rel=0"'
  );
  expect(player).toContain('type="text/html"');
  expect(player).toMatch(/class="[^"]*\bhidden\b[^"]*group-open\/player:block/);
  expect(html).not.toContain('<iframe');
  expect(html).not.toContain('<script');
  // A browser that can't load it gets the video on YouTube instead.
  expect(html).toMatch(
    /<object[^>]*>[\s\S]*href="https:\/\/www\.youtube\.com\/watch\?v=M7lc1UVf-VE"[\s\S]*<\/object>/
  );
});

test('Twitch, which needs the host, keeps its link out on the page (ui#495)', () => {
  const url = 'https://www.twitch.tv/videos/2245678901';
  const html = renderToString(
    createElement(LinkEmbed, { url, title: 'The bake-off' })
  );
  expect(html).not.toContain('<details');
  expect(html).not.toContain('<object');
  expect(html).toContain(`href="${url}"`);
});

test('on the page, the editor’s preview and a player waiting for consent stay as they were', () => {
  const preview = renderToString(createElement(PreviewMode, null, video));
  expect(preview).not.toContain('<details');
  expect(preview).not.toContain('<object');
  expect(preview).toContain('data-preview-placeholder');
  const waiting = renderToString(
    createElement(YouTubeVideo, {
      video: 'https://www.youtube.com/watch?v=M7lc1UVf-VE',
      title: 'How tea came to India',
      consent: false,
    })
  );
  expect(waiting).not.toContain('<details');
  expect(waiting).not.toContain('<object');
});

test('music players play in a sheet too', () => {
  const spotify = inSheet(
    createElement(SpotifyEmbed, {
      url: 'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC',
      title: 'Chai at dawn',
    })
  );
  expect(spotify).toMatch(
    /<object[^>]*data="https:\/\/open\.spotify\.com\/embed\/track\/4uLU6hMCjMI75M1A2tKUQC/
  );
  const soundcloud = inSheet(
    createElement(SoundCloudEmbed, {
      url: 'https://soundcloud.com/desi-origins/chai-at-dawn',
      title: 'Chai at dawn',
    })
  );
  expect(soundcloud).toMatch(/<object[^>]*data="https:\/\/w\.soundcloud\.com/);
});

test('every player service loads from an address the app lets in', () => {
  const samples: Record<string, string> = {
    youtube: 'https://www.youtube.com/watch?v=M7lc1UVf-VE',
    spotify: 'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC',
    tiktok: 'https://www.tiktok.com/@desi/video/7212345678901234567',
    instagram: 'https://www.instagram.com/p/CxYz123AbCd/',
    vimeo: 'https://vimeo.com/76979871',
    soundcloud: 'https://soundcloud.com/desi-origins/chai-at-dawn',
    loom: 'https://www.loom.com/share/0123456789abcdef0123456789abcdef',
    applemusic: 'https://music.apple.com/us/album/chai/1440857781',
    deezer: 'https://www.deezer.com/track/3135556',
    applepodcasts:
      'https://podcasts.apple.com/us/podcast/chai-talks/id1535809341?i=1000650123456',
    twitch: 'https://www.twitch.tv/videos/2245678901',
    x: 'https://x.com/chef/status/1868123456789012345',
    threads: 'https://www.threads.com/@chef/post/DDa1B2c3D4e',
    amazonmusic: 'https://music.amazon.co.jp/playlists/B0PLAYLIST',
  };
  for (const service of EMBED_SERVICES) {
    const embed = embedFor(samples[service] ?? '', { youtubeId });
    expect(embed, service).not.toBeNull();
    // A player that must be told the page's host needs script to learn it,
    // so in a sheet with no script it stays a link (app#12).
    expect(playsInPage(embed!.src), service).toBe(!embed!.host);
  }
  expect(embedFor(samples.twitch!)?.host).toBe('parent');
  // Only https, only these exact origins.
  for (const origin of IN_PAGE_PLAYER_ORIGINS) {
    expect(origin.startsWith('https://')).toBe(true);
  }
  expect(playsInPage('https://evil.example/embed')).toBe(false);
  expect(playsInPage('http://open.spotify.com/embed/track/x')).toBe(false);
  expect(playsInPage('https://open.spotify.com.evil.example/embed')).toBe(
    false
  );
  expect(playsInPage('javascript:alert(1)')).toBe(false);
  expect(playsInPage('not a link')).toBe(false);
});

test('Apple Podcasts plays in a sheet; Twitch, which needs the host, opens Twitch (app#12)', () => {
  const podcast = inSheet(
    createElement(LinkEmbed, {
      url: 'https://podcasts.apple.com/us/podcast/chai-talks/id1535809341?i=1000650123456',
      title: 'Chai talks',
    })
  );
  expect(podcast).toMatch(
    /<object[^>]*data="https:\/\/embed\.podcasts\.apple\.com\/us\/podcast\/chai-talks\/id1535809341\?i=1000650123456"/
  );
  const url = 'https://www.twitch.tv/videos/2245678901';
  const twitch = inSheet(
    createElement(LinkEmbed, { url, title: 'The bake-off' })
  );
  expect(twitch).not.toContain('<object');
  expect(twitch).not.toContain('<iframe');
  expect(twitch).toContain(`href="${url}"`);
});

test('in the editor’s preview a sheet’s player stays a picture', () => {
  const html = renderToString(
    createElement(PreviewMode, null, inSheetElement(video))
  );
  expect(html).not.toContain('<object');
});

test('a player waiting for consent keeps its notice in a sheet', () => {
  const html = inSheet(
    createElement(YouTubeVideo, {
      video: 'https://www.youtube.com/watch?v=M7lc1UVf-VE',
      title: 'How tea came to India',
      consent: false,
    })
  );
  expect(html).not.toContain('<object');
  expect(html).not.toContain('<iframe');
});
