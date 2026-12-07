import { expect, test } from '@playwright/test';
import type { BlockInfo } from '../src/system/registry';
import { BLOCKS as EVERY_BLOCK } from '../src/system/registry';
import type { SettingField } from '../src/system/settings';
import {
  SOURCE_KINDS,
  channelOf,
  feedAddress,
  githubRepo,
  githubUser,
  npmPackage,
  sourceId,
} from '../src/system/sources';

/*
 * The links a section loads its data from (ui#147): each parser answers one
 * spelling of the id, or null, and never lets a link point the app's server
 * at another site.
 */

const BLOCKS: readonly BlockInfo[] = EVERY_BLOCK;

/** Things no parser may take. */
const NEVER = [
  '',
  '   ',
  'javascript:alert(1)',
  'data:text/html,<script>alert(1)</script>',
  'file:///etc/passwd',
  'ftp://github.com/levuche',
  'https://',
  'two words',
  'https://user:secret@github.com/levuche',
  '<script>',
];

test('a GitHub user is its name, from a link, an @ or the name alone', () => {
  const good: [string, string][] = [
    ['https://github.com/Levuche', 'levuche'],
    ['http://www.github.com/levuche/', 'levuche'],
    ['github.com/levuche', 'levuche'],
    ['https://github.com/levuche?tab=repositories', 'levuche'],
    ['https://github.com/levuche/ui', 'levuche'],
    ['@levuche', 'levuche'],
    ['  levuche  ', 'levuche'],
    ['a-b-c', 'a-b-c'],
    ['a'.repeat(39), 'a'.repeat(39)],
  ];
  for (const [input, id] of good) expect(githubUser(input), input).toBe(id);
  const bad = [
    ...NEVER,
    'https://gitlab.com/levuche',
    'https://github.com.evil.example/levuche',
    'https://evil.example/github.com/levuche',
    'https://gist.github.com/levuche',
    'https://github.com/',
    'https://github.com/settings',
    'https://github.com/orgs/levuche',
    'https://github.com:8443/levuche',
    '-levuche',
    'levuche-',
    'le--vuche',
    'le_vuche',
    'a'.repeat(40),
    'https://github.com/%2e%2e',
  ];
  for (const input of bad) expect(githubUser(input), input).toBeNull();
});

test('a GitHub repository is "owner/repo", from any page inside it', () => {
  const good: [string, string][] = [
    ['https://github.com/Levuche/UI', 'levuche/ui'],
    ['https://github.com/levuche/ui/', 'levuche/ui'],
    ['https://github.com/levuche/ui/issues/147', 'levuche/ui'],
    ['https://github.com/levuche/ui.git', 'levuche/ui'],
    ['github.com/levuche/ui', 'levuche/ui'],
    ['levuche/ui', 'levuche/ui'],
    ['facebook/react.js', 'facebook/react.js'],
    ['https://github.com/a/b_c-d.e', 'a/b_c-d.e'],
  ];
  for (const [input, id] of good) expect(githubRepo(input), input).toBe(id);
  const bad = [
    ...NEVER,
    'https://github.com/levuche',
    'levuche',
    'https://github.com/orgs/levuche',
    'https://github.com/settings/profile',
    'https://gitlab.com/levuche/ui',
    'https://github.com/levuche/..',
    'https://github.com/levuche/.',
    'levuche/ui/extra',
    'https://github.com/levuche/u%20i',
    `levuche/${'a'.repeat(101)}`,
  ];
  for (const input of bad) expect(githubRepo(input), input).toBeNull();
});

test('an npm package is its name, with its scope', () => {
  const good: [string, string][] = [
    ['https://www.npmjs.com/package/react', 'react'],
    ['https://npmjs.com/package/@levuche/ui', '@levuche/ui'],
    ['https://www.npmjs.com/package/@levuche/ui/v/0.16.0', '@levuche/ui'],
    ['https://www.npmjs.com/package/react/v/19.0.0', 'react'],
    ['https://www.npmjs.com/package/%40levuche%2Fui', '@levuche/ui'],
    ['npmjs.com/package/left-pad', 'left-pad'],
    ['react', 'react'],
    ['@levuche/ui', '@levuche/ui'],
    ['lodash.debounce', 'lodash.debounce'],
  ];
  for (const [input, id] of good) expect(npmPackage(input), input).toBe(id);
  const bad = [
    ...NEVER,
    'https://www.npmjs.com/',
    'https://www.npmjs.com/~levuche',
    'https://www.npmjs.com/package/',
    'https://www.npmjs.com/package/@levuche',
    'https://www.npmjs.com/package/React',
    'https://yarnpkg.com/package/react',
    'https://npmjs.com.evil.example/package/react',
    'React',
    '.hidden',
    '_private',
    '@levuche/',
    'a'.repeat(215),
    'https://www.npmjs.com/package/..%2F..%2Fetc',
  ];
  for (const input of bad) expect(npmPackage(input), input).toBeNull();
});

test('a channel is a YouTube id or handle, or a Twitch name', () => {
  const id = 'UC' + 'a1B2c3D4e5F6g7H8i9J0_-'.slice(0, 22);
  const good: [string, string, string][] = [
    [
      `https://www.youtube.com/channel/${id}`,
      `youtube:${id}`,
      `https://www.youtube.com/channel/${id}`,
    ],
    [
      `https://youtube.com/channel/${id}/videos`,
      `youtube:${id}`,
      `https://www.youtube.com/channel/${id}`,
    ],
    [
      'https://www.youtube.com/@LevuChe',
      'youtube:@levuche',
      'https://www.youtube.com/@levuche',
    ],
    [
      'https://m.youtube.com/@levu.che/live',
      'youtube:@levu.che',
      'https://www.youtube.com/@levu.che',
    ],
    [
      'youtube.com/@levuche',
      'youtube:@levuche',
      'https://www.youtube.com/@levuche',
    ],
    [
      'https://www.twitch.tv/LevuChe',
      'twitch:levuche',
      'https://www.twitch.tv/levuche',
    ],
    [
      'https://twitch.tv/levu_che/videos',
      'twitch:levu_che',
      'https://www.twitch.tv/levu_che',
    ],
  ];
  for (const [input, key, href] of good) {
    const channel = channelOf(input);
    expect(channel?.key, input).toBe(key);
    expect(channel?.href, input).toBe(href);
    expect(`${channel?.service}:${channel?.id}`, input).toBe(key);
  }
  const bad = [
    ...NEVER,
    'levuche',
    '@levuche',
    'https://www.youtube.com/',
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    'https://youtu.be/dQw4w9WgXcQ',
    // Only YouTube can say which channel these are.
    'https://www.youtube.com/c/levuche',
    'https://www.youtube.com/user/levuche',
    'https://www.youtube.com/channel/UCshort',
    'https://www.youtube.com/@ab',
    'https://www.youtube.com/@a/b',
    'https://youtube.com.evil.example/@levuche',
    'https://www.twitch.tv/',
    'https://www.twitch.tv/directory',
    'https://www.twitch.tv/videos/123456',
    'https://www.twitch.tv/ab',
    'https://clips.twitch.tv/levuche',
    'https://vimeo.com/levuche',
  ];
  for (const input of bad) expect(channelOf(input), input).toBeNull();
});

test('a feed is a public https address the app may ask', () => {
  const good: [string, string][] = [
    ['https://example.org/feed.xml', 'https://example.org/feed.xml'],
    [
      '  https://Blog.Example.org/rss?x=1#top ',
      'https://blog.example.org/rss?x=1',
    ],
    ['blog.example.org/atom.xml', 'https://blog.example.org/atom.xml'],
    ['feed://example.org/feed.xml', 'https://example.org/feed.xml'],
    ['feed:https://example.org/feed.xml', 'https://example.org/feed.xml'],
    [
      'https://anchor.fm/s/abc123/podcast/rss',
      'https://anchor.fm/s/abc123/podcast/rss',
    ],
  ];
  for (const [input, id] of good) expect(feedAddress(input), input).toBe(id);
  const bad = [
    ...NEVER,
    // Not over https.
    'http://example.org/feed.xml',
    // This machine, a private network, or a number for a host.
    'https://localhost/feed',
    'https://intranet/feed',
    'https://printer.local/feed',
    'https://db.internal/feed',
    'https://127.0.0.1/feed',
    'https://10.0.0.5/feed',
    'https://169.254.169.254/latest/meta-data',
    'https://2130706433/feed',
    'https://[::1]/feed',
    'https://[fd00::1]/feed',
    'https://example.org:8443/feed',
    'https://example.org./feed',
    `https://example.org/${'a'.repeat(2000)}`,
  ];
  for (const input of bad) expect(feedAddress(input), input).toBeNull();
});

test('one call checks a link of any kind, and takes only text', () => {
  expect(sourceId('github-user', 'https://github.com/Levuche')).toBe('levuche');
  expect(sourceId('github-repo', 'https://github.com/Levuche/ui')).toBe(
    'levuche/ui'
  );
  expect(sourceId('npm-package', '@levuche/ui')).toBe('@levuche/ui');
  expect(sourceId('channel', 'https://www.twitch.tv/Levuche')).toBe(
    'twitch:levuche'
  );
  expect(sourceId('feed', 'https://example.org/feed.xml')).toBe(
    'https://example.org/feed.xml'
  );
  for (const kind of SOURCE_KINDS) {
    for (const input of [undefined, null, 42, {}, [], ...NEVER])
      expect(sourceId(kind, input), `${kind} ${String(input)}`).toBeNull();
  }
  // A kind that isn't one answers null rather than throwing.
  expect(sourceId('gitlab' as never, 'https://gitlab.com/x')).toBeNull();
});

test('every link a section loads data from names what it must be', () => {
  const named: Record<string, string> = {};
  for (const block of BLOCKS) {
    for (const field of block.settings as readonly SettingField[]) {
      if (field.type !== 'link') continue;
      if (field.source) {
        expect(SOURCE_KINDS, `${block.id}.${field.name}`).toContain(
          field.source
        );
        // Only a link the app reads on its server has a source.
        expect(field.forApp, `${block.id}.${field.name}`).toBe(true);
        named[`${block.id}.${field.name}`] = field.source;
      }
    }
  }
  expect(named).toEqual({
    'contribution-graph.profile': 'github-user',
    'github-profile.profile': 'github-user',
    'latest-posts.feed': 'feed',
    'latest-videos.channel': 'channel',
    'live-status.channel': 'channel',
    'package-stats.package': 'npm-package',
    'podcast-episodes.feed': 'feed',
    'repo-card.repo': 'github-repo',
    'repo-list.profile': 'github-user',
  });
  // A link the app loads from with no parser yet: say why here.
  const unparsed = BLOCKS.flatMap((block) =>
    (block.settings as readonly SettingField[])
      .filter(
        (field) =>
          field.type === 'link' && field.forApp && field.slow && !field.source
      )
      .map((field) => `${block.id}.${field.name}`)
  );
  expect(unparsed).toEqual([
    // Which review sites are read is the app's choice (Levuche/app): no
    // one host to check here yet.
    'review-summary.page',
  ]);
});
