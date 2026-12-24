import { contrastRatio } from './contrast';
import { isSafeHref } from './href';
import { SERVER_LOCALE } from './locale';
import { isSafeColor } from './safe-color';

/*
 * The social platforms a SocialCard can show, and what each one needs: its
 * name, its colour for the brand tint, the word on its button, what its
 * count is called, whether a handle is written with an "@", and where a
 * profile lives, so a card can link to one from the handle alone.
 *
 * Plain data and plain functions only, so they run on a server, in a browser
 * or in a test.
 */

export const SOCIAL_PLATFORMS = [
  'instagram',
  'tiktok',
  'youtube',
  'x',
  'threads',
  'linkedin',
  'facebook',
  'behance',
  'dribbble',
  'pinterest',
  'twitch',
  'discord',
  'substack',
  'medium',
  'github',
  'spotify',
  'soundcloud',
  'bluesky',
  'mastodon',
  'snapchat',
  'telegram',
  'whatsapp',
] as const;
export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number];

/** The words a button can say; each is a key of SocialCardLabels. */
export const SOCIAL_ACTIONS = [
  'follow',
  'subscribe',
  'connect',
  'addFriend',
  'join',
  'message',
] as const;
export type SocialAction = (typeof SOCIAL_ACTIONS)[number];

/** What a platform's count is called; each is a key of SocialCardLabels. */
export const SOCIAL_COUNTS = [
  'followers',
  'subscribers',
  'members',
  'connections',
] as const;
export type SocialCount = (typeof SOCIAL_COUNTS)[number];

export type SocialPlatformInfo = {
  /** The platform's own name, as visitors know it. */
  name: string;
  /**
   * Its colour, for the brand tint. Some are a shade deeper than the logo's
   * so the words on the button can still be read (4.5:1).
   */
  color: string;
  /** The button's word unless the creator picks another. */
  action: SocialAction;
  /** What its count is called unless the creator says otherwise. */
  count: SocialCount;
  /** Handles are written "@name" there. */
  at: boolean;
  /**
   * The profile address for a plain handle, or null when the handle can't
   * be one there or a handle isn't enough.
   */
  profile: ((handle: string) => string | null) | null;
};

export const SOCIAL_PLATFORM_INFO: Record<SocialPlatform, SocialPlatformInfo> =
  {
    instagram: {
      name: 'Instagram',
      color: '#c13584',
      action: 'follow',
      count: 'followers',
      at: true,
      profile: (h) => `https://www.instagram.com/${h}/`,
    },
    tiktok: {
      name: 'TikTok',
      color: '#000000',
      action: 'follow',
      count: 'followers',
      at: true,
      profile: (h) => `https://www.tiktok.com/@${h}`,
    },
    youtube: {
      name: 'YouTube',
      color: '#cc0000',
      action: 'subscribe',
      count: 'subscribers',
      at: true,
      profile: (h) => `https://www.youtube.com/@${h}`,
    },
    x: {
      name: 'X',
      color: '#000000',
      action: 'follow',
      count: 'followers',
      at: true,
      profile: (h) => `https://x.com/${h}`,
    },
    threads: {
      name: 'Threads',
      color: '#000000',
      action: 'follow',
      count: 'followers',
      at: true,
      profile: (h) => `https://www.threads.net/@${h}`,
    },
    linkedin: {
      name: 'LinkedIn',
      color: '#0a66c2',
      action: 'connect',
      count: 'followers',
      at: false,
      profile: (h) => `https://www.linkedin.com/in/${h}/`,
    },
    facebook: {
      name: 'Facebook',
      color: '#0866ff',
      action: 'follow',
      count: 'followers',
      at: false,
      profile: (h) => `https://www.facebook.com/${h}`,
    },
    behance: {
      name: 'Behance',
      color: '#0057ff',
      action: 'follow',
      count: 'followers',
      at: false,
      profile: (h) => `https://www.behance.net/${h}`,
    },
    dribbble: {
      name: 'Dribbble',
      color: '#c32361',
      action: 'follow',
      count: 'followers',
      at: false,
      profile: (h) => `https://dribbble.com/${h}`,
    },
    pinterest: {
      name: 'Pinterest',
      color: '#e60023',
      action: 'follow',
      count: 'followers',
      at: true,
      profile: (h) => `https://www.pinterest.com/${h}/`,
    },
    twitch: {
      name: 'Twitch',
      color: '#9146ff',
      action: 'follow',
      count: 'followers',
      at: false,
      profile: (h) => `https://www.twitch.tv/${h}`,
    },
    discord: {
      name: 'Discord',
      color: '#5865f2',
      action: 'join',
      count: 'members',
      at: false,
      // A server is joined by its invite link, which a name doesn't give.
      profile: null,
    },
    substack: {
      name: 'Substack',
      color: '#ff6719',
      action: 'subscribe',
      count: 'subscribers',
      at: true,
      // A publication's name is its subdomain: letters, digits and hyphens.
      profile: (h) =>
        /^[A-Za-z0-9-]+$/.test(h) && !/^-|-$/.test(h)
          ? `https://${h.toLowerCase()}.substack.com/`
          : null,
    },
    medium: {
      name: 'Medium',
      color: '#000000',
      action: 'follow',
      count: 'followers',
      at: true,
      profile: (h) => `https://medium.com/@${h}`,
    },
    github: {
      name: 'GitHub',
      color: '#181717',
      action: 'follow',
      count: 'followers',
      at: true,
      profile: (h) => `https://github.com/${h}`,
    },
    spotify: {
      name: 'Spotify',
      color: '#1db954',
      action: 'follow',
      count: 'followers',
      at: false,
      // Artists and podcasts are found by an id, not a name.
      profile: null,
    },
    soundcloud: {
      name: 'SoundCloud',
      color: '#ff5500',
      action: 'follow',
      count: 'followers',
      at: false,
      profile: (h) => `https://soundcloud.com/${h}`,
    },
    bluesky: {
      name: 'Bluesky',
      color: '#0085ff',
      action: 'follow',
      count: 'followers',
      at: true,
      // A handle is a domain, as "asha.bsky.social".
      profile: (h) =>
        /^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/.test(h)
          ? `https://bsky.app/profile/${h.toLowerCase()}`
          : null,
    },
    mastodon: {
      name: 'Mastodon',
      color: '#563acc',
      action: 'follow',
      count: 'followers',
      at: true,
      // An account lives on its own server, which a name alone doesn't say.
      profile: null,
    },
    snapchat: {
      name: 'Snapchat',
      color: '#fffc00',
      action: 'addFriend',
      count: 'followers',
      at: false,
      profile: (h) => `https://www.snapchat.com/add/${h}`,
    },
    telegram: {
      name: 'Telegram',
      color: '#26a5e4',
      action: 'join',
      count: 'subscribers',
      at: true,
      profile: (h) => `https://t.me/${h}`,
    },
    whatsapp: {
      name: 'WhatsApp',
      color: '#25d366',
      action: 'message',
      count: 'followers',
      at: false,
      // A chat needs the number, so use the Message button for it.
      profile: null,
    },
  };

/** Hosts whose links are a platform's, beside www. and m. versions of them. */
const PLATFORM_HOSTS: Record<SocialPlatform, readonly string[]> = {
  instagram: ['instagram.com', 'instagr.am'],
  tiktok: ['tiktok.com'],
  youtube: ['youtube.com', 'youtu.be'],
  x: ['x.com', 'twitter.com'],
  threads: ['threads.net', 'threads.com'],
  linkedin: ['linkedin.com', 'lnkd.in'],
  facebook: ['facebook.com', 'fb.com', 'fb.me'],
  behance: ['behance.net'],
  dribbble: ['dribbble.com'],
  pinterest: ['pinterest.com', 'pin.it'],
  twitch: ['twitch.tv'],
  discord: ['discord.com', 'discord.gg', 'discordapp.com'],
  substack: ['substack.com'],
  medium: ['medium.com'],
  github: ['github.com'],
  spotify: ['spotify.com', 'spotify.link'],
  soundcloud: ['soundcloud.com', 'on.soundcloud.com'],
  bluesky: ['bsky.app'],
  mastodon: ['mastodon.social', 'mastodon.online', 'mstdn.social'],
  snapchat: ['snapchat.com'],
  telegram: ['t.me', 'telegram.me'],
  whatsapp: ['wa.me', 'whatsapp.com'],
};

/**
 * The platform a link goes to, from its host, as "x" for a twitter.com or
 * x.com profile, or null when it's none of SOCIAL_PLATFORMS. A host's
 * subdomains count too (asha.substack.com, open.spotify.com, any country's
 * pinterest), and so does a Mastodon server whose name says so
 * (mastodon.art). Only an http or https link counts.
 */
export function socialPlatformFromHref(href: unknown): SocialPlatform | null {
  if (typeof href !== 'string') return null;
  let host: string;
  try {
    const url = new URL(href.trim());
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    host = url.hostname.toLowerCase().replace(/\.$/, '');
  } catch {
    return null;
  }
  for (const platform of SOCIAL_PLATFORMS) {
    for (const base of PLATFORM_HOSTS[platform]) {
      if (host === base || host.endsWith(`.${base}`)) return platform;
    }
  }
  // Pinterest's own sites for each country, as pinterest.co.uk.
  if (/^(?:[a-z]+\.)?pinterest\.(?:[a-z]{2,3}|com?\.[a-z]{2})$/.test(host)) {
    return 'pinterest';
  }
  if (/^(?:mastodon|mstdn)\.[a-z0-9.-]+$/.test(host)) return 'mastodon';
  return null;
}

/** True when `value` is one of SOCIAL_PLATFORMS. */
export function isSocialPlatform(value: unknown): value is SocialPlatform {
  return SOCIAL_PLATFORMS.includes(value as SocialPlatform);
}

/**
 * A handle as the creator typed it, made plain: spaces trimmed, a pasted "@"
 * dropped, and cut to 100 characters. Null when nothing is left.
 */
export function cleanHandle(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const handle = Array.from(value.trim().replace(/^@+/, '').trim())
    .slice(0, 100)
    .join('');
  return handle || null;
}

/**
 * A username as a platform takes it, without its "@", or null when it isn't
 * one. Where the profile's address is made from the name, it has to be one
 * socialProfileHref can use (a plain name, or a domain on Bluesky). Where it
 * isn't (a Discord server's name, a Spotify artist), any name of up to 100
 * characters with no control characters, since it's only shown as words.
 * With no platform, a plain name.
 */
export function cleanUsername(
  platform: SocialPlatform | null,
  value: unknown
): string | null {
  if (typeof value !== 'string') return null;
  const pasted = platform ? profileLinkOf(platform, value) : null;
  if (pasted) {
    // A profile link pasted where the name goes: its name, or the link
    // itself where a name isn't enough there (a Discord invite).
    return (
      pasted.handle ??
      (pasted.link && !SOCIAL_PLATFORM_INFO[platform!].profile
        ? pasted.link
        : null)
    );
  }
  if (looksLikeLink(value)) return null;
  const typed = value.trim().replace(/^@+/, '').trim();
  // eslint-disable-next-line no-control-regex -- these are what it refuses
  const control = /[\u0000-\u001f\u007f]/;
  if (!typed || Array.from(typed).length > 100 || control.test(typed)) {
    return null;
  }
  if (platform && !SOCIAL_PLATFORM_INFO[platform]?.profile) return typed;
  if (platform) return socialProfileHref(platform, typed) ? typed : null;
  return /^[A-Za-z0-9](?:[A-Za-z0-9._-]{0,58}[A-Za-z0-9_])?$/.test(typed) &&
    !typed.includes('..')
    ? typed
    : null;
}

/** The handle as the platform writes it, as "@asha.cooks" on Instagram. */
export function socialHandleText(
  platform: SocialPlatform,
  handle: unknown
): string | null {
  const plain = plainHandle(platform, handle);
  if (!plain) return null;
  // A LinkedIn company or school page is shown by its name.
  const shown =
    platform === 'linkedin' ? plain.replace(LINKEDIN_PAGE, '') : plain;
  return SOCIAL_PLATFORM_INFO[platform]?.at && !YOUTUBE_CHANNEL.test(plain)
    ? `@${shown}`
    : shown;
}

/**
 * The profile's address from its handle, or null when the handle isn't a
 * plain username (letters, digits, dots, underscores and hyphens, up to 60)
 * or the platform needs more than a name (Discord, Spotify). Nothing else
 * goes into the address, so a handle can't add a host, a path or a query.
 *
 * A few handles name another kind of page: a YouTube channel id (UC and 22
 * more) links to /channel/, a LinkedIn "company/name" or "school/name" to
 * that page, and a Mastodon "name@server" to the account on its server. A
 * profile link pasted as the handle gives the same address as its name.
 */
export function socialProfileHref(
  platform: SocialPlatform,
  handle: unknown
): string | null {
  const plain = plainHandle(platform, handle);
  if (!plain) return null;
  if (platform === 'youtube' && YOUTUBE_CHANNEL.test(plain)) {
    return `https://www.youtube.com/channel/${plain}`;
  }
  if (platform === 'linkedin') {
    const page = LINKEDIN_PAGE.exec(plain);
    const name = plain.slice(page?.[0].length ?? 0);
    if (!PLAIN_NAME.test(name) || name.includes('..')) return null;
    return `https://www.linkedin.com/${page ? page[1] : 'in'}/${name}/`;
  }
  if (platform === 'mastodon') {
    const account = MASTODON_ACCOUNT.exec(plain);
    return account
      ? `https://${account[2].toLowerCase()}/@${account[1]}`
      : null;
  }
  const profile = SOCIAL_PLATFORM_INFO[platform]?.profile;
  if (!profile) return null;
  if (!PLAIN_NAME.test(plain) || plain.includes('..')) return null;
  return profile(plain);
}

/**
 * The address a SocialCard links to: its own when it's safe, else (with
 * none given) one made from the handle, else a profile link pasted as the
 * handle. An unsafe address of its own gives no link. Null when it has none,
 * and the editor asks for one before publishing (socialCardNeedsLink).
 */
export function socialCardHref(
  platform: unknown,
  handle: unknown,
  href?: unknown
): string | null {
  if (typeof href === 'string' && href.trim()) {
    return isSafeHref(href.trim()) ? href.trim() : null;
  }
  if (!isSocialPlatform(platform)) return null;
  return (
    socialProfileHref(platform, handle) ??
    (typeof handle === 'string'
      ? profileLinkOf(platform, handle)?.link
      : null) ??
    null
  );
}

/**
 * True when a social card would publish with no button: its platform can't
 * make a link from the handle (Discord, Spotify, WhatsApp, a Mastodon name
 * without its server), or it has neither. The editor asks for the profile's
 * address then.
 */
export function socialCardNeedsLink(
  values: Readonly<Record<string, unknown>>
): boolean {
  return !socialCardHref(values.platform, values.handle, values.href);
}

/** A plain name, as in a profile's address. */
const PLAIN_NAME = /^[A-Za-z0-9](?:[A-Za-z0-9._-]{0,58}[A-Za-z0-9_])?$/;
/** The first part of a link that is a page, not a profile's name. */
const NOT_A_PROFILE = new Set([
  'p',
  'reel',
  'reels',
  'stories',
  'explore',
  'home',
  'i',
  'intent',
  'search',
  'share',
  'hashtag',
  'watch',
  'profile.php',
  'pages',
  'groups',
  'events',
  'pin',
]);
/** SoundCloud's own pages, which a profile's name can't be. */
const SOUNDCLOUD_PAGES = new Set([
  'discover',
  'search',
  'stream',
  'upload',
  'you',
  'charts',
  'pages',
  'settings',
  'messages',
  'notifications',
]);
/** A YouTube channel's id. */
const YOUTUBE_CHANNEL = /^UC[A-Za-z0-9_-]{22}$/;
/** "company/" or "school/" before a LinkedIn page's name. */
const LINKEDIN_PAGE = /^(company|school)\//;
/** A Mastodon account, as "asha@mastodon.social". */
const MASTODON_ACCOUNT =
  /^([A-Za-z0-9_]{1,30})@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+)$/;

/** Starts like an address: a scheme and //, or a host and a path. */
function looksLikeLink(value: string) {
  const text = value.trim();
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) return true;
  // A host before the first "/", as "x.com/levuche", read without a
  // pattern that could take long on a long value.
  const slash = text.indexOf('/');
  if (slash <= 0) return false;
  const host = text.slice(0, slash);
  return host.indexOf('.') > 0 && !/[\s@]/.test(host);
}

/**
 * The handle as plain words: trimmed, without its "@", or the name in a
 * profile link of the platform pasted as the handle. Null for a link that
 * isn't one, so a card never shows "@https://…".
 */
function plainHandle(platform: SocialPlatform, handle: unknown): string | null {
  if (typeof handle !== 'string') return null;
  const pasted = profileLinkOf(platform, handle);
  if (pasted) return pasted.handle;
  if (looksLikeLink(handle)) return null;
  return cleanHandle(handle);
}

/**
 * A profile link of the platform pasted where the handle goes, with the
 * name in it where it has one ("https://x.com/levuche" is "levuche"), or
 * null when the value isn't that platform's link. A link with "https://"
 * left off counts too (instagram.com/asha).
 */
function profileLinkOf(
  platform: SocialPlatform,
  value: string
): { link: string | null; handle: string | null } | null {
  const text = value.trim();
  if (!looksLikeLink(text)) return null;
  const full = /^https?:\/\//i.test(text) ? text : `https://${text}`;
  if (socialPlatformFromHref(full) !== platform || !isSafeHref(full)) {
    return null;
  }
  const url = new URL(full);
  const host = url.hostname.toLowerCase().replace(/^(?:www|m)\./, '');
  let parts: string[];
  try {
    parts = url.pathname.split('/').filter(Boolean).map(decodeURIComponent);
  } catch {
    return { link: url.href, handle: null };
  }
  const name = (found: string | undefined) => {
    const plain = found?.replace(/^@/, '');
    return plain && (PLAIN_NAME.test(plain) || MASTODON_ACCOUNT.test(plain))
      ? plain
      : null;
  };
  const [first, second] = parts;
  let handle: string | null = null;
  switch (platform) {
    case 'youtube':
      if (first === 'channel' && second && YOUTUBE_CHANNEL.test(second)) {
        handle = second;
      } else if (first?.startsWith('@')) handle = name(first);
      break;
    case 'linkedin':
      if (first === 'in') handle = name(second);
      else if ((first === 'company' || first === 'school') && name(second)) {
        handle = `${first}/${second}`;
      }
      break;
    case 'substack':
      handle =
        host === 'substack.com'
          ? first?.startsWith('@')
            ? name(first)
            : null
          : name(host.replace(/\.substack\.com$/, ''));
      break;
    case 'bluesky':
      handle = first === 'profile' ? (second ?? null) : null;
      break;
    case 'snapchat':
      handle = first === 'add' ? name(second) : null;
      break;
    case 'mastodon':
      handle =
        first?.startsWith('@') && name(first) ? `${name(first)}@${host}` : null;
      break;
    case 'soundcloud':
      // on.soundcloud.com/… is a short share link, not a name, and only
      // soundcloud.com/<name> is a profile; a track is <name>/<track>.
      handle =
        host === 'soundcloud.com' &&
        first &&
        !SOUNDCLOUD_PAGES.has(first.toLowerCase())
          ? name(first)
          : null;
      break;
    case 'discord':
    case 'spotify':
    case 'whatsapp':
      handle = null;
      break;
    default:
      // A post, a search or a share page has no profile's name in it.
      handle =
        first && !NOT_A_PROFILE.has(first.toLowerCase()) ? name(first) : null;
  }
  if (handle && !socialProfileHref(platform, handle)) handle = null;
  return { link: url.href, handle };
}

/** Text on the brand colour: white, or near-black when that reads better. */
export const SOCIAL_ON_LIGHT = '#111111';
export const SOCIAL_ON_DARK = '#ffffff';

/**
 * The colours for a brand tint: the brand colour and the colour for words on
 * it, whichever of white and near-black reads better. `color` is the
 * creator's own colour, used when it's a plain one (see isSafeColor);
 * otherwise the platform's. Null for an unknown platform with no colour.
 */
export function socialTint(
  platform: SocialPlatform,
  color?: string | null
): { color: string; on: string } | null {
  const own = typeof color === 'string' && isSafeColor(color);
  const brand = own ? color.trim() : SOCIAL_PLATFORM_INFO[platform]?.color;
  if (!brand) return null;
  const light = contrastRatio(SOCIAL_ON_DARK, brand) ?? 0;
  const dark = contrastRatio(SOCIAL_ON_LIGHT, brand) ?? 0;
  return { color: brand, on: light >= dark ? SOCIAL_ON_DARK : SOCIAL_ON_LIGHT };
}

/**
 * A count written short in the visitor's way, as "1.1K", "860K" or "2.4M".
 * Formats with SERVER_LOCALE unless `locale` is given, so the server and the
 * browser write the same. Empty for anything that isn't a count.
 */
export function shortCount(value: unknown, locale: string = SERVER_LOCALE) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return '';
  }
  try {
    return new Intl.NumberFormat(locale, { notation: 'compact' }).format(value);
  } catch {
    // An unknown locale tag: fall back rather than break the page.
    return new Intl.NumberFormat(SERVER_LOCALE, {
      notation: 'compact',
    }).format(value);
  }
}
