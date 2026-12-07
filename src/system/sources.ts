/*
 * Turning a link a creator pastes into the one thing an app fetches data
 * for: a GitHub user or repository, an npm package, a YouTube or Twitch
 * channel, a feed's address (ui#147). Like the players in embeds.ts, each
 * parser checks the host exactly and keeps only an id, so a pasted link can
 * never send the app's server somewhere else. Each answers the id in one
 * spelling, or null. Plain functions with no browser in them: the editor
 * checks a field as it's typed, the app checks again at publish, and its
 * data fetcher keys what it fetched by the same id.
 */

const parse = (input: string): URL | null => {
  const text = input.trim();
  if (!text || /\s/.test(text)) return null;
  try {
    // A link pasted without "https://", as "github.com/name".
    const url = new URL(
      /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`
    );
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    // No name and password, and no port: none of these sites has either.
    if (url.username || url.password || url.port) return null;
    return url;
  } catch {
    return null;
  }
};
const hostOf = (url: URL) =>
  url.hostname.toLowerCase().replace(/^(www|m)\./, '');
const parts = (url: URL) => {
  try {
    return url.pathname.split('/').filter(Boolean).map(decodeURIComponent);
  } catch {
    return null;
  }
};
/** A name typed on its own, not a link: no dot-com, no slash, no colon. */
const bare = (input: string) => {
  const text = input.trim();
  return text && !/[\s/:]/.test(text) ? text : null;
};

/** GitHub's rule: letters, digits and single hyphens inside, up to 39. */
const GITHUB_NAME = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;
const GITHUB_REPO = /^[\w.-]{1,100}$/;
/** First parts of a github.com address that aren't a person or a team. */
const GITHUB_PAGES = new Set([
  'about',
  'account',
  'apps',
  'collections',
  'contact',
  'customer-stories',
  'enterprise',
  'events',
  'explore',
  'features',
  'issues',
  'login',
  'join',
  'marketplace',
  'new',
  'notifications',
  'orgs',
  'organizations',
  'pricing',
  'pulls',
  'search',
  'security',
  'settings',
  'signup',
  'site',
  'sponsors',
  'topics',
  'trending',
  'users',
]);

/**
 * A GitHub user or organisation, as its name in GitHub's own letters'
 * case-blind form (lower case): from "https://github.com/Name",
 * "github.com/name", "@name" or "name". A link to one of their
 * repositories names them too.
 */
export function githubUser(input: string): string | null {
  const typed = bare(input)?.replace(/^@/, '');
  if (typed && !typed.includes('.'))
    return GITHUB_NAME.test(typed) ? typed.toLowerCase() : null;
  const url = parse(input);
  if (!url || hostOf(url) !== 'github.com') return null;
  const [name] = parts(url) ?? [];
  if (!name || !GITHUB_NAME.test(name) || GITHUB_PAGES.has(name.toLowerCase()))
    return null;
  return name.toLowerCase();
}

/**
 * A GitHub repository as "owner/repo", lower case: from
 * "https://github.com/Owner/Repo", any page inside it, a clone address
 * ending ".git", or "owner/repo" typed on its own.
 */
export function githubRepo(input: string): string | null {
  const text = input.trim();
  let owner: string | undefined;
  let repo: string | undefined;
  if (/^[^\s/:]+\/[^\s/:]+$/.test(text)) {
    [owner, repo] = text.split('/');
  } else {
    const url = parse(text);
    if (!url || hostOf(url) !== 'github.com') return null;
    [owner, repo] = parts(url) ?? [];
  }
  repo = repo?.replace(/\.git$/i, '');
  if (
    !owner ||
    !repo ||
    !GITHUB_NAME.test(owner) ||
    GITHUB_PAGES.has(owner.toLowerCase()) ||
    !GITHUB_REPO.test(repo) ||
    repo === '.' ||
    repo === '..'
  )
    return null;
  return `${owner}/${repo}`.toLowerCase();
}

/** npm's rule for a name: lower case, no leading dot or underscore, to 214. */
const NPM_PART = /^[a-z0-9~-][a-z0-9._~-]*$/;
const npmName = (name: string) => {
  if (!name || name.length > 214) return null;
  const scoped = /^@([^/]+)\/([^/]+)$/.exec(name);
  const ok = scoped
    ? NPM_PART.test(scoped[1]!) && NPM_PART.test(scoped[2]!)
    : NPM_PART.test(name);
  return ok ? name : null;
};

/**
 * An npm package's name, as "react" or "@levuche/ui": from its page
 * ("https://www.npmjs.com/package/name", with or without a version after
 * it) or the name typed on its own. npm names are lower case; a name with
 * a capital is one of the old ones npm no longer takes, and isn't taken.
 */
export function npmPackage(input: string): string | null {
  const text = input.trim();
  if (/^(@[^\s/:]+\/)?[^\s/:@]+$/.test(text)) return npmName(text);
  const url = parse(text);
  if (!url || !['npmjs.com', 'npmjs.org'].includes(hostOf(url))) return null;
  const [first, a, b] = parts(url) ?? [];
  if (first !== 'package' || !a) return null;
  // A scope's slash may come written as "%2F", inside one part.
  return npmName(a.startsWith('@') && !a.includes('/') ? `${a}/${b ?? ''}` : a);
}

export const CHANNEL_SERVICES = ['youtube', 'twitch'] as const;
export type ChannelService = (typeof CHANNEL_SERVICES)[number];

/** A channel an app reads videos or a live status from. */
export type Channel = {
  service: ChannelService;
  /**
   * The channel in one spelling: a YouTube channel id ("UC" and 22 more),
   * a YouTube handle with its "@", lower case, or a Twitch name, lower case.
   */
  id: string;
  /** `id` with the service before it, as "youtube:@name": a key to store by. */
  key: string;
  /** The channel's own page. */
  href: string;
};

const YOUTUBE_ID = /^UC[\w-]{22}$/;
/** 3 to 30 letters, digits, dots, hyphens and underscores (YouTube's rule). */
const YOUTUBE_HANDLE = /^[\p{L}\p{N}_.·-]{3,30}$/u;
const TWITCH_NAME = /^[a-z0-9][a-z0-9_]{2,24}$/i;
/** First parts of a twitch.tv address that aren't a channel. */
const TWITCH_PAGES = new Set([
  'directory',
  'downloads',
  'jobs',
  'p',
  'popout',
  'privacy',
  'search',
  'settings',
  'store',
  'subscriptions',
  'turbo',
  'videos',
  'wallet',
]);

/**
 * A YouTube or Twitch channel: from "https://www.youtube.com/@name",
 * "https://www.youtube.com/channel/UC…", "https://www.twitch.tv/name", or
 * a tab inside one ("/@name/videos"). A YouTube "/c/name" or "/user/name"
 * link isn't taken: only YouTube can say which channel that is, so the
 * creator pastes the channel's "@" address instead. A video's link isn't a
 * channel.
 */
export function channelOf(input: string): Channel | null {
  const url = parse(input);
  const path = url ? parts(url) : null;
  if (!url || !path) return null;
  const host = hostOf(url);
  if (host === 'youtube.com') {
    const [first, second] = path;
    if (first === 'channel' && second && YOUTUBE_ID.test(second))
      return {
        service: 'youtube',
        id: second,
        key: `youtube:${second}`,
        href: `https://www.youtube.com/channel/${second}`,
      };
    if (first?.startsWith('@') && YOUTUBE_HANDLE.test(first.slice(1))) {
      const id = first.toLowerCase();
      return {
        service: 'youtube',
        id,
        key: `youtube:${id}`,
        href: `https://www.youtube.com/${encodeURI(id)}`,
      };
    }
    return null;
  }
  if (host === 'twitch.tv') {
    const [name] = path;
    if (
      !name ||
      !TWITCH_NAME.test(name) ||
      TWITCH_PAGES.has(name.toLowerCase())
    )
      return null;
    const id = name.toLowerCase();
    return {
      service: 'twitch',
      id,
      key: `twitch:${id}`,
      href: `https://www.twitch.tv/${id}`,
    };
  }
  return null;
}

/** Hosts that are this machine or a private network, never a public feed. */
const PRIVATE_HOST =
  /^(localhost|.*\.(local|localhost|internal|lan|home|test|invalid|example))$/i;

/**
 * A feed's address (RSS or Atom), or a blog's, for the app's server to
 * fetch: https, a public host name with a dot in it, no name and password,
 * no port, no number for a host (so not this machine or a private
 * network), at most 2,000 characters. The answer is the address in one
 * spelling, without what follows "#". Whether a feed is really there, the
 * app learns when it fetches: this only says it is safe to ask.
 */
export function feedAddress(input: string): string | null {
  const text = input.trim();
  if (text.length > 2000) return null;
  // "feed:https://…" and "feed://…" are old ways to write a feed's address.
  const url = parse(
    /^feed:https?:/i.test(text)
      ? text.slice(5)
      : text.replace(/^feed:\/\//i, 'https://')
  );
  if (!url || url.protocol !== 'https:') return null;
  const host = url.hostname.toLowerCase();
  if (
    !host.includes('.') ||
    host.endsWith('.') ||
    PRIVATE_HOST.test(host) ||
    // An IPv4 or IPv6 number, in any of the ways a URL writes one.
    /^[\d.]+$/.test(host) ||
    host.startsWith('[')
  )
    return null;
  url.hash = '';
  return url.href;
}

/** What a link a section loads its data from must be. */
export const SOURCE_KINDS = [
  'github-user',
  'github-repo',
  'npm-package',
  'channel',
  'feed',
] as const;
export type SourceKind = (typeof SOURCE_KINDS)[number];

/**
 * The id an app fetches by, for a link of this kind: a GitHub name,
 * "owner/repo", an npm name, a channel's `key` ("youtube:@name"), or a
 * feed's address. Null when the link isn't one. A link setting names its
 * kind in the registry (`source`), so one call checks any of them:
 *
 *   sourceId(field.source, value)
 */
export function sourceId(kind: SourceKind, input: unknown): string | null {
  if (typeof input !== 'string') return null;
  switch (kind) {
    case 'github-user':
      return githubUser(input);
    case 'github-repo':
      return githubRepo(input);
    case 'npm-package':
      return npmPackage(input);
    case 'channel':
      return channelOf(input)?.key ?? null;
    case 'feed':
      return feedAddress(input);
    default:
      return null;
  }
}
