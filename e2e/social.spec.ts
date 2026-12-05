import { expect, test } from '@playwright/test';
import { contrastRatio, TEXT_CONTRAST } from '../src/system/contrast';
import { isSafeHref } from '../src/system/href';
import { blockInfo } from '../src/system/registry';
import {
  cleanHandle,
  isSocialPlatform,
  shortCount,
  SOCIAL_ACTIONS,
  SOCIAL_COUNTS,
  SOCIAL_ON_DARK,
  SOCIAL_ON_LIGHT,
  SOCIAL_PLATFORM_INFO,
  SOCIAL_PLATFORMS,
  socialHandleText,
  socialPlatformFromHref,
  socialProfileHref,
  socialTint,
} from '../src/system/social';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  SOCIAL_ICON_PATHS,
  SocialPlatformIcon,
} from '../src/atoms/brand-icons';
import { GlobeIcon } from '../src/atoms/icons';
import { SocialIcons } from '../src/organisms/links';
import { isSafeColor } from '../src/system/theme';
import { SOCIAL_CARD_LABELS, SocialCard } from '../src/organisms/social';

/* Plain checks of the social card's platforms and helpers. No browser. */

test('every platform has its name, a safe colour and words for its button', () => {
  expect(Object.keys(SOCIAL_PLATFORM_INFO)).toEqual([...SOCIAL_PLATFORMS]);
  for (const platform of SOCIAL_PLATFORMS) {
    const info = SOCIAL_PLATFORM_INFO[platform];
    expect(info.name.length, platform).toBeGreaterThan(0);
    expect(isSafeColor(info.color), platform).toBe(true);
    expect(SOCIAL_ACTIONS).toContain(info.action);
    expect(SOCIAL_COUNTS).toContain(info.count);
    expect(SOCIAL_CARD_LABELS[info.action].length).toBeGreaterThan(0);
    expect(SOCIAL_CARD_LABELS[info.count]).toContain('{n}');
    expect(isSocialPlatform(platform)).toBe(true);
  }
  expect(isSocialPlatform('myspace')).toBe(false);
  expect(isSocialPlatform(undefined)).toBe(false);
});

test('the brand tint can always be read (4.5:1)', () => {
  for (const platform of SOCIAL_PLATFORMS) {
    const tint = socialTint(platform)!;
    expect(tint.color).toBe(SOCIAL_PLATFORM_INFO[platform].color);
    expect(contrastRatio(tint.on, tint.color), platform).toBeGreaterThanOrEqual(
      TEXT_CONTRAST
    );
  }
  expect(socialTint('youtube')?.on).toBe(SOCIAL_ON_DARK);
  expect(socialTint('spotify')?.on).toBe(SOCIAL_ON_LIGHT);
  expect(socialTint('substack')?.on).toBe(SOCIAL_ON_LIGHT);
});

test('a creator’s own tint is used only when it’s a plain colour', () => {
  expect(socialTint('x', '#facc15')).toEqual({
    color: '#facc15',
    on: SOCIAL_ON_LIGHT,
  });
  expect(socialTint('x', ' #1e3a8a ')).toEqual({
    color: '#1e3a8a',
    on: SOCIAL_ON_DARK,
  });
  for (const bad of [
    'red; background: url(x)',
    'url(https://example.com/a.png)',
    'var(--site-accent)',
    '',
  ]) {
    expect(socialTint('instagram', bad)?.color, bad).toBe('#c13584');
  }
});

test('counts are written short, in the visitor’s way', () => {
  expect(shortCount(1100)).toBe('1.1K');
  expect(shortCount(860000)).toBe('860K');
  expect(shortCount(12400)).toBe('12K');
  expect(shortCount(2_100_000)).toBe('2.1M');
  expect(shortCount(950)).toBe('950');
  expect(shortCount(0)).toBe('0');
  expect(shortCount(1100, 'fr')).toMatch(/^1,1\sk$/);
  expect(shortCount(2_100_000, 'de')).toMatch(/^2,1\sMio\.$/);
  // The same on the server and in the browser when no locale is given.
  expect(shortCount(1100)).toBe(shortCount(1100, 'en-US'));
  for (const bad of [-1, Number.NaN, Infinity, '12', null, undefined]) {
    expect(shortCount(bad), String(bad)).toBe('');
  }
  // An unknown locale falls back instead of throwing.
  expect(shortCount(1100, 'not a locale!')).toBe('1.1K');
});

test('handles are trimmed and written as the platform writes them', () => {
  expect(cleanHandle('  @@desiorigins ')).toBe('desiorigins');
  expect(cleanHandle('@')).toBeNull();
  expect(cleanHandle(42)).toBeNull();
  expect(cleanHandle('x'.repeat(300))).toHaveLength(100);
  expect(socialHandleText('instagram', 'desiorigins')).toBe('@desiorigins');
  expect(socialHandleText('youtube', '@desiorigins')).toBe('@desiorigins');
  expect(socialHandleText('linkedin', 'asha-menon')).toBe('asha-menon');
  expect(socialHandleText('discord', 'Desi Origins Club')).toBe(
    'Desi Origins Club'
  );
  expect(socialHandleText('x', '  ')).toBeNull();
});

test('a profile link is made from a plain handle and nothing else', () => {
  expect(socialProfileHref('instagram', '@desi.origins')).toBe(
    'https://www.instagram.com/desi.origins/'
  );
  expect(socialProfileHref('tiktok', 'desiorigins')).toBe(
    'https://www.tiktok.com/@desiorigins'
  );
  expect(socialProfileHref('youtube', 'desiorigins')).toBe(
    'https://www.youtube.com/@desiorigins'
  );
  expect(socialProfileHref('linkedin', 'asha-menon')).toBe(
    'https://www.linkedin.com/in/asha-menon/'
  );
  expect(socialProfileHref('substack', 'DesiOrigins')).toBe(
    'https://desiorigins.substack.com/'
  );
  expect(socialProfileHref('substack', 'desi_origins')).toBeNull();
  expect(socialProfileHref('github', 'asha-builds')).toBe(
    'https://github.com/asha-builds'
  );
  // A handle isn't enough on these.
  expect(socialProfileHref('discord', 'desiorigins')).toBeNull();
  expect(socialProfileHref('spotify', 'desiorigins')).toBeNull();
  // Nothing a creator types can add a host, a path, a query or a scheme.
  for (const bad of [
    'evil.com/x',
    'a?b=c',
    'a#b',
    'a b',
    '../admin',
    'a..b',
    '.hidden',
    'javascript:alert(1)',
    '//evil.com',
    'a\\b',
    'ünïcode',
    'x'.repeat(61),
    '',
  ]) {
    expect(socialProfileHref('instagram', bad), bad).toBeNull();
  }
  for (const platform of SOCIAL_PLATFORMS) {
    const href = socialProfileHref(platform, 'desiorigins');
    if (href) {
      expect(isSafeHref(href), platform).toBe(true);
      expect(href, platform).toMatch(/^https:\/\/[a-z0-9.-]+\//);
    }
  }
});

test('the social card is in the registry, free, in the profile group', () => {
  expect(blockInfo('social-card')).toMatchObject({
    component: 'SocialCard',
    kind: 'card',
    group: 'profile',
    pack: 'core',
    client: false,
  });
});

test('every platform has its own mark, drawn in the text colour', () => {
  expect(Object.keys(SOCIAL_ICON_PATHS).sort()).toEqual(
    [...SOCIAL_PLATFORMS].sort()
  );
  for (const platform of SOCIAL_PLATFORMS) {
    const d = SOCIAL_ICON_PATHS[platform];
    // A real path in a 24 by 24 box, and nothing but path data.
    expect(d.length, platform).toBeGreaterThan(40);
    expect(d, platform).toMatch(/^[Mm][0-9MmLlHhVvCcSsQqTtAaZz .,-]+$/);
    const html = renderToStaticMarkup(
      createElement(SocialPlatformIcon, { platform })
    );
    expect(html, platform).toContain('viewBox="0 0 24 24"');
    expect(html, platform).toContain('fill="currentColor"');
    expect(html, platform).toContain(`data-platform="${platform}"`);
    // Only decoration unless it's given a name.
    expect(html, platform).toContain('aria-hidden="true"');
  }
  const named = renderToStaticMarkup(
    createElement(SocialPlatformIcon, { platform: 'github', title: 'GitHub' })
  );
  expect(named).toContain('role="img"');
  expect(named).toContain('aria-label="GitHub"');
  expect(named).not.toContain('aria-hidden');
});

test('a link’s platform is read from its host and nothing else', () => {
  const cases: [string, string | null][] = [
    ['https://www.instagram.com/desi.origins/', 'instagram'],
    ['https://instagr.am/p/abc', 'instagram'],
    ['https://twitter.com/desiorigins', 'x'],
    ['https://x.com/desiorigins', 'x'],
    ['https://m.youtube.com/@desiorigins', 'youtube'],
    ['https://youtu.be/M7lc1UVf-VE', 'youtube'],
    ['https://www.threads.com/@desiorigins', 'threads'],
    ['https://www.linkedin.com/in/asha-menon/', 'linkedin'],
    ['https://desiorigins.substack.com/', 'substack'],
    ['https://open.spotify.com/artist/1', 'spotify'],
    ['https://in.pinterest.com/desiorigins', 'pinterest'],
    ['https://www.pinterest.co.uk/desiorigins', 'pinterest'],
    ['https://discord.gg/abc', 'discord'],
    ['https://bsky.app/profile/asha.bsky.social', 'bluesky'],
    ['https://mastodon.social/@asha', 'mastodon'],
    ['https://mastodon.art/@asha', 'mastodon'],
    ['https://www.snapchat.com/add/desiorigins', 'snapchat'],
    ['https://t.me/desiorigins', 'telegram'],
    ['https://wa.me/919876543210', 'whatsapp'],
    ['HTTPS://WWW.GITHUB.COM/asha-builds', 'github'],
    ['https://github.com./asha-builds', 'github'],
    // Look-alikes and other places are no platform.
    ['https://instagram.com.evil.test/x', null],
    ['https://notinstagram.com/x', null],
    ['https://evil.test/instagram.com', null],
    ['https://evil.test/?u=https://x.com/a', null],
    ['https://example.com', null],
    ['javascript:alert("x.com")', null],
    ['mailto:asha@x.com', null],
    ['//x.com/a', null],
    ['x.com/a', null],
    ['', null],
  ];
  for (const [href, platform] of cases) {
    expect(socialPlatformFromHref(href), href).toBe(platform);
  }
  expect(socialPlatformFromHref(undefined)).toBeNull();
  expect(socialPlatformFromHref(42)).toBeNull();
});

test('the new platforms make only the profile links they can', () => {
  expect(socialProfileHref('bluesky', 'asha.bsky.social')).toBe(
    'https://bsky.app/profile/asha.bsky.social'
  );
  // A Bluesky handle is a domain name.
  expect(socialProfileHref('bluesky', 'asha')).toBeNull();
  expect(socialProfileHref('snapchat', 'desiorigins')).toBe(
    'https://www.snapchat.com/add/desiorigins'
  );
  expect(socialProfileHref('telegram', '@desiorigins')).toBe(
    'https://t.me/desiorigins'
  );
  // These need more than a name: a server, or a number.
  expect(socialProfileHref('mastodon', 'asha')).toBeNull();
  expect(socialProfileHref('whatsapp', '919876543210')).toBeNull();
  for (const platform of SOCIAL_PLATFORMS) {
    const href = socialProfileHref(platform, 'desi.origins');
    if (href) expect(socialPlatformFromHref(href), platform).toBe(platform);
  }
});

test('social icons left without an icon show the platform’s mark', () => {
  const html = renderToStaticMarkup(
    createElement(SocialIcons, {
      links: [
        { label: 'Instagram', href: 'https://www.instagram.com/desi' },
        { label: 'Bluesky', href: 'https://bsky.app/profile/desi.bsky.social' },
        { label: 'Website', href: 'https://example.com' },
        {
          label: 'YouTube',
          href: 'https://www.youtube.com/@desi',
          icon: createElement('b', { id: 'own' }),
        },
      ],
    })
  );
  expect(html).toContain('data-platform="instagram"');
  expect(html).toContain('data-platform="bluesky"');
  // An address that's no platform gets the globe.
  expect(html).toContain(
    renderToStaticMarkup(createElement(GlobeIcon, { size: 20 }))
  );
  // An icon the app gives wins.
  expect(html).toContain('<b id="own"></b>');
  expect(html).not.toContain('data-platform="youtube"');
  // Every link still has its name for screen readers.
  for (const name of ['Instagram', 'Bluesky', 'Website', 'YouTube']) {
    expect(html).toContain(`aria-label="${name}"`);
  }
});

test('the social card shows the platform’s mark, not a letter', () => {
  for (const platform of SOCIAL_PLATFORMS) {
    const html = renderToStaticMarkup(
      createElement(SocialCard, { platform, handle: 'desiorigins' })
    );
    // The card itself names its platform too, so look for the mark's own svg.
    expect(html, platform).toMatch(
      new RegExp(`<svg[^>]*data-platform="${platform}"`)
    );
  }
  // An icon the app gives wins.
  const own = renderToStaticMarkup(
    createElement(SocialCard, {
      platform: 'github',
      handle: 'asha',
      icon: createElement('b', { id: 'own' }),
    })
  );
  expect(own).toContain('<b id="own"></b>');
  expect(own).not.toContain('<svg');
});

test('the social card offers every platform by its name', () => {
  const setting = blockInfo('social-card')!.settings.find(
    (s) => s.name === 'platform'
  );
  if (setting?.type !== 'choice') throw new Error('no platform choice');
  for (const platform of SOCIAL_PLATFORMS) {
    expect(setting.optionLabels?.[platform], platform).toBe(
      SOCIAL_PLATFORM_INFO[platform].name
    );
  }
});
