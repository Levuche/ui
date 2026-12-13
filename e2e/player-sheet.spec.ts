import { expect, test } from '@playwright/test';
import { createElement, type ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import {
  IN_PAGE_PLAYER_ORIGINS,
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

test('a player outside a sheet is unchanged: a picture and a link out', () => {
  const html = renderToString(video);
  expect(html).not.toContain('<object');
  expect(html).not.toContain('data-player="in-page"');
  expect(html).toContain('href="https://www.youtube.com/watch?v=M7lc1UVf-VE"');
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
  };
  for (const service of EMBED_SERVICES) {
    const embed = embedFor(samples[service] ?? '', { youtubeId });
    expect(embed, service).not.toBeNull();
    expect(playsInPage(embed!.src), service).toBe(true);
  }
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
