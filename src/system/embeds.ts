/*
 * Turning a link a creator pastes into a player's address. Each service has
 * its own parser that checks the host exactly and keeps only an id, so a
 * pasted link can never put another address in a frame. Plain functions, so
 * the app's server can check a link before saving it.
 */

import { colorHex, contrastRatio, TEXT_CONTRAST } from './contrast';

/**
 * The shape a player takes on the page: `audio` is a short bar, `track` a
 * single song's player with its artwork, `tall` a list of songs.
 */
export type EmbedShape =
  'video' | 'vertical' | 'square' | 'audio' | 'track' | 'tall';

/** A player for a pasted link: where it loads from and its shape. */
export type Embed = {
  service: EmbedService;
  src: string;
  shape: EmbedShape;
  /**
   * For a player that takes a colour: the name of the address's setting
   * that the page's button colour goes in, as #rrggbb, when play is pressed
   * (see tintedSrc).
   */
  tint?: string;
  /**
   * For a player that must be told which site it's on (Twitch): the name of
   * the address's setting that the page's own host goes in when play is
   * pressed (see hostedSrc). Such a player can't play in a sheet on a page
   * that runs no script, so it isn't in IN_PAGE_PLAYER_ORIGINS.
   */
  host?: string;
};

export const EMBED_SERVICES = [
  'youtube',
  'spotify',
  'tiktok',
  'instagram',
  'vimeo',
  'soundcloud',
  'loom',
  'applemusic',
  'deezer',
  'applepodcasts',
  'twitch',
  'x',
  'threads',
  'amazonmusic',
] as const;
export type EmbedService = (typeof EMBED_SERVICES)[number];

/**
 * Where the players above load from. A player in a sheet or pop-up plays in
 * the page on a live page that runs no script (ui#364), so the live page's
 * security rules must let these, and only these, load there: the app adds
 * them to the live page's object-src and frame-src. A player from anywhere
 * else in a sheet keeps its plain link out. Twitch isn't here: its player
 * needs the page's host, which only script can fill in (see `host`).
 * Amazon Music has one address for each country site (AMAZON_MUSIC_HOSTS).
 */
export const IN_PAGE_PLAYER_ORIGINS = [
  'https://www.youtube-nocookie.com',
  'https://open.spotify.com',
  'https://www.tiktok.com',
  'https://www.instagram.com',
  'https://player.vimeo.com',
  'https://w.soundcloud.com',
  'https://www.loom.com',
  'https://embed.music.apple.com',
  'https://widget.deezer.com',
  'https://embed.podcasts.apple.com',
  'https://platform.twitter.com',
  'https://www.threads.com',
  // Amazon Music plays from the country site the link is on (ui#498).
  'https://music.amazon.com',
  'https://music.amazon.co.uk',
  'https://music.amazon.de',
  'https://music.amazon.fr',
  'https://music.amazon.it',
  'https://music.amazon.es',
  'https://music.amazon.co.jp',
  'https://music.amazon.in',
  'https://music.amazon.ca',
  'https://music.amazon.com.au',
  'https://music.amazon.com.br',
  'https://music.amazon.com.mx',
] as const;

/** Whether a player's address may play in the page; see above. */
export function playsInPage(src: string): boolean {
  try {
    const url = new URL(src);
    return (IN_PAGE_PLAYER_ORIGINS as readonly string[]).includes(url.origin);
  } catch {
    return false;
  }
}

const parse = (input: string) => {
  try {
    const url = new URL(input.trim());
    return url.protocol === 'https:' || url.protocol === 'http:' ? url : null;
  } catch {
    return null;
  }
};
const hostOf = (url: URL) =>
  url.hostname.toLowerCase().replace(/^(www|m)\./, '');
const parts = (url: URL) => url.pathname.split('/').filter(Boolean);

const SPOTIFY_KINDS = [
  'track',
  'album',
  'playlist',
  'show',
  'episode',
  'artist',
];

/** A Spotify track, album, playlist, show, episode or artist. */
export function spotifyEmbed(input: string): Embed | null {
  const url = parse(input);
  if (!url || hostOf(url) !== 'open.spotify.com') return null;
  const path = parts(url).filter((p) => !/^intl-[a-z-]+$/i.test(p));
  const [kind, id] = path;
  if (
    !kind ||
    !SPOTIFY_KINDS.includes(kind) ||
    !id ||
    !/^[A-Za-z0-9]{22}$/.test(id)
  )
    return null;
  return {
    service: 'spotify',
    src: `https://open.spotify.com/embed/${kind}/${id}`,
    shape: kind === 'track' || kind === 'episode' ? 'audio' : 'tall',
  };
}

/** One TikTok video, as www.tiktok.com/@name/video/123. */
export function tiktokEmbed(input: string): Embed | null {
  const url = parse(input);
  if (!url || hostOf(url) !== 'tiktok.com') return null;
  const path = parts(url);
  const at = path.indexOf('video');
  const id = at >= 0 ? path[at + 1] : undefined;
  if (!id || !/^\d{8,25}$/.test(id)) return null;
  return {
    service: 'tiktok',
    src: `https://www.tiktok.com/player/v1/${id}`,
    shape: 'vertical',
  };
}

/** One Instagram post or reel. */
export function instagramEmbed(input: string): Embed | null {
  const url = parse(input);
  if (!url || hostOf(url) !== 'instagram.com') return null;
  const path = parts(url);
  const at = path.findIndex((p) => p === 'p' || p === 'reel' || p === 'tv');
  const kind = path[at];
  const code = path[at + 1];
  if (at < 0 || !code || !/^[A-Za-z0-9_-]{5,40}$/.test(code)) return null;
  return {
    service: 'instagram',
    src: `https://www.instagram.com/${kind === 'p' ? 'p' : 'reel'}/${code}/embed`,
    shape: 'vertical',
  };
}

const VIMEO_COLLECTIONS = new Set(['showcase', 'album', 'event', 'ondemand']);

/** A Vimeo video, as vimeo.com/123 or player.vimeo.com/video/123. */
export function vimeoEmbed(input: string): Embed | null {
  const url = parse(input);
  if (!url) return null;
  const host = hostOf(url);
  const path = parts(url);
  // In a showcase or album the number after it is the collection's, not a
  // video's: only "…/video/123" inside one names a video.
  const inVideo = path.indexOf('video');
  const id =
    host === 'vimeo.com'
      ? inVideo >= 0
        ? path[inVideo + 1]
        : VIMEO_COLLECTIONS.has(path[0] ?? '')
          ? undefined
          : path.find((p) => /^\d+$/.test(p))
      : host === 'player.vimeo.com' && path[0] === 'video'
        ? path[1]
        : undefined;
  if (!id || !/^\d{4,12}$/.test(id)) return null;
  return {
    service: 'vimeo',
    src: `https://player.vimeo.com/video/${id}?dnt=1`,
    shape: 'video',
  };
}

/**
 * A SoundCloud track or playlist page. `visual` shows the big artwork player
 * in place of the compact one. The player takes the page's button colour.
 */
export function soundcloudEmbed(
  input: string,
  { visual = false }: { visual?: boolean } = {}
): Embed | null {
  const url = parse(input);
  if (!url || hostOf(url) !== 'soundcloud.com') return null;
  const path = parts(url);
  if (path.length < 2 || !path.every((p) => /^[\w-]+$/.test(p))) return null;
  const page = `https://soundcloud.com/${path.join('/')}`;
  return {
    service: 'soundcloud',
    src: `https://w.soundcloud.com/player/?url=${encodeURIComponent(page)}&visual=${visual}`,
    shape: visual || path.includes('sets') ? 'tall' : 'track',
    tint: 'color',
  };
}

const APPLE_MUSIC_KINDS = new Set(['song', 'album', 'playlist']);
const APPLE_MUSIC_IDS = /^\d{4,15}$/;

/**
 * An Apple Music song, album or playlist, as
 * music.apple.com/us/album/name/123, with ?i=456 for one song of an album.
 */
export function appleMusicEmbed(input: string): Embed | null {
  const url = parse(input);
  if (!url || hostOf(url) !== 'music.apple.com') return null;
  const [store, kind, ...rest] = parts(url);
  if (
    !store ||
    !/^[a-z]{2}$/i.test(store) ||
    !kind ||
    !APPLE_MUSIC_KINDS.has(kind) ||
    rest.length < 1 ||
    rest.length > 2
  )
    return null;
  const id = rest[rest.length - 1] ?? '';
  const valid =
    kind === 'playlist' ? /^pl\.[A-Za-z0-9-]{8,64}$/ : APPLE_MUSIC_IDS;
  if (!valid.test(id)) return null;
  // The name in the address is only for people; one in another script (or
  // anything odd) is left out, and the player still finds the music by id.
  const name = rest.length === 2 && /^[\w-]{1,120}$/.test(rest[0] ?? '');
  const song = kind === 'album' ? url.searchParams.get('i') : null;
  if (song !== null && !APPLE_MUSIC_IDS.test(song)) return null;
  const path = [store.toLowerCase(), kind, ...(name ? [rest[0]] : []), id];
  return {
    service: 'applemusic',
    src: `https://embed.music.apple.com/${path.join('/')}${song ? `?i=${song}` : ''}`,
    shape: kind === 'song' || song ? 'track' : 'tall',
  };
}

const DEEZER_KINDS = new Set(['track', 'album', 'playlist']);

/**
 * A Deezer track, album or playlist, as www.deezer.com/en/album/123. The
 * player follows the visitor's light or dark setting.
 */
export function deezerEmbed(input: string): Embed | null {
  const url = parse(input);
  if (!url || hostOf(url) !== 'deezer.com') return null;
  const path = parts(url);
  // A language may come first, as /en/ or /pt-br/.
  const [kind, id, ...extra] = /^[a-z]{2}(-[a-z]{2})?$/i.test(path[0] ?? '')
    ? path.slice(1)
    : path;
  if (
    !kind ||
    !DEEZER_KINDS.has(kind) ||
    !id ||
    !/^\d{1,15}$/.test(id) ||
    extra.length
  )
    return null;
  return {
    service: 'deezer',
    src: `https://widget.deezer.com/widget/auto/${kind}/${id}`,
    shape: kind === 'track' ? 'track' : 'tall',
  };
}

/** Amazon Music's country sites: a link plays from the one it is on. */
export const AMAZON_MUSIC_HOSTS = [
  'music.amazon.com',
  'music.amazon.co.uk',
  'music.amazon.de',
  'music.amazon.fr',
  'music.amazon.it',
  'music.amazon.es',
  'music.amazon.co.jp',
  'music.amazon.in',
  'music.amazon.ca',
  'music.amazon.com.au',
  'music.amazon.com.br',
  'music.amazon.com.mx',
] as const;
const AMAZON_MUSIC_KINDS = new Set([
  'albums',
  'tracks',
  'playlists',
  'user-playlists',
]);
/** Amazon's id for a song, an album or one of its own playlists. */
const AMAZON_MUSIC_ID = /^B[0-9A-Z]{9}$/;
/** A listener's own playlist: 32 hex digits and its store's four letters. */
const AMAZON_USER_PLAYLIST = /^[0-9a-f]{32}[a-z]{4}$/;

/**
 * An Amazon Music song, album or playlist, as music.amazon.com/albums/B0…
 * (with ?trackAsin=B0… for one song of an album), /tracks/B0…,
 * /playlists/B0… or /user-playlists/…, on any of Amazon Music's country
 * sites. Amazon's player finds the music by its id alone, and plays from
 * the country site the link is on. Its own code asks for 250 px for a song
 * and 550 px for a list; every one takes the `tall` shape here, so a song's
 * player is never cut and a list scrolls inside (ui#498). An artist's page
 * and a podcast aren't here: they stay a plain link.
 */
export function amazonMusicEmbed(input: string): Embed | null {
  const url = parse(input);
  if (!url) return null;
  const host = hostOf(url);
  if (!(AMAZON_MUSIC_HOSTS as readonly string[]).includes(host)) return null;
  const [kind, id, ...extra] = parts(url);
  if (!kind || !AMAZON_MUSIC_KINDS.has(kind) || !id || extra.length)
    return null;
  const valid =
    kind === 'user-playlists' ? AMAZON_USER_PLAYLIST : AMAZON_MUSIC_ID;
  if (!valid.test(id)) return null;
  const song = kind === 'albums' ? url.searchParams.get('trackAsin') : null;
  if (song !== null && !AMAZON_MUSIC_ID.test(song)) return null;
  return {
    service: 'amazonmusic',
    src: `https://${host}/embed/${song ?? id}/`,
    shape: 'tall',
  };
}

/** A Loom recording, as loom.com/share/abc. */
export function loomEmbed(input: string): Embed | null {
  const url = parse(input);
  if (!url || hostOf(url) !== 'loom.com') return null;
  const [kind, id] = parts(url);
  if (
    (kind !== 'share' && kind !== 'embed') ||
    !id ||
    !/^[a-f0-9]{32}$/i.test(id)
  )
    return null;
  return {
    service: 'loom',
    src: `https://www.loom.com/embed/${id}`,
    shape: 'video',
  };
}

/**
 * An Apple Podcasts show or one episode of it, as
 * podcasts.apple.com/us/podcast/name/id123, with ?i=456 for an episode.
 */
export function applePodcastsEmbed(input: string): Embed | null {
  const url = parse(input);
  if (!url || hostOf(url) !== 'podcasts.apple.com') return null;
  const [store, kind, ...rest] = parts(url);
  if (
    !store ||
    !/^[a-z]{2}$/i.test(store) ||
    kind !== 'podcast' ||
    rest.length < 1 ||
    rest.length > 2
  )
    return null;
  const id = rest[rest.length - 1] ?? '';
  if (!/^id\d{4,15}$/.test(id)) return null;
  // As with Apple Music, a name in another script (or anything odd) is left
  // out, and the player still finds the show by id.
  const name = rest.length === 2 && /^[\w-]{1,120}$/.test(rest[0] ?? '');
  const episode = url.searchParams.get('i');
  if (episode !== null && !/^\d{4,20}$/.test(episode)) return null;
  const path = [store.toLowerCase(), kind, ...(name ? [rest[0]] : []), id];
  return {
    service: 'applepodcasts',
    src: `https://embed.podcasts.apple.com/${path.join('/')}${episode ? `?i=${episode}` : ''}`,
    shape: episode ? 'track' : 'tall',
  };
}

/** A start time in a Twitch video's link, as 1h2m3s, 95s or 95. */
const TWITCH_TIME = /^(?=\d)(\d{1,2}h)?(\d{1,4}m)?(\d{1,6}s?)?$/;

/**
 * A past Twitch broadcast or a clip: twitch.tv/videos/123 (with ?t=1h2m3s to
 * start there), twitch.tv/name/clip/Slug or clips.twitch.tv/Slug. Twitch's
 * player must be told the page's host, which the press fills in (`host`).
 * A channel's own address isn't here: its live player is the Live status
 * block's.
 */
export function twitchEmbed(input: string): Embed | null {
  const url = parse(input);
  if (!url) return null;
  const host = hostOf(url);
  const path = parts(url);
  const clipSlug = /^[A-Za-z0-9_-]{6,100}$/;
  let clip: string | undefined;
  if (host === 'clips.twitch.tv') {
    if (path.length !== 1) return null;
    clip = path[0];
  } else if (host === 'twitch.tv') {
    if (path.length === 2 && path[0] === 'videos') {
      const id = path[1] ?? '';
      if (!/^\d{5,15}$/.test(id)) return null;
      const t = url.searchParams.get('t');
      const time = t && TWITCH_TIME.test(t) ? t : null;
      return {
        service: 'twitch',
        src: `https://player.twitch.tv/?video=v${id}&autoplay=true${time ? `&time=${time}` : ''}`,
        shape: 'video',
        host: 'parent',
      };
    }
    if (path.length !== 3 || path[1] !== 'clip') return null;
    clip = path[2];
  } else return null;
  if (!clip || !clipSlug.test(clip)) return null;
  return {
    service: 'twitch',
    src: `https://clips.twitch.tv/embed?clip=${clip}&autoplay=true`,
    shape: 'video',
    host: 'parent',
  };
}

/**
 * One post on X, as x.com/name/status/123 (or twitter.com, or a photo or
 * video link inside the post), through X's own post page for embedding,
 * with X's "do not track" on.
 */
export function xPostEmbed(input: string): Embed | null {
  const url = parse(input);
  if (!url) return null;
  const host = hostOf(url).replace(/^mobile\./, '');
  if (host !== 'x.com' && host !== 'twitter.com') return null;
  const path = parts(url);
  const at = path.indexOf('status');
  const user = path[at - 1];
  const id = path[at + 1];
  if (
    at < 1 ||
    !user ||
    !(/^\w{1,15}$/.test(user) || (at === 2 && path[0] === 'i')) ||
    !id ||
    !/^\d{5,25}$/.test(id) ||
    path.length > at + 4
  )
    return null;
  return {
    service: 'x',
    src: `https://platform.twitter.com/embed/Tweet.html?id=${id}&dnt=true`,
    // Like an Instagram post: room for a picture under the words.
    shape: 'vertical',
  };
}

/**
 * One Threads post, as threads.com/@name/post/Code (or threads.net), through
 * the post's own page for embedding.
 */
export function threadsPostEmbed(input: string): Embed | null {
  const url = parse(input);
  if (!url) return null;
  const host = hostOf(url);
  if (host !== 'threads.com' && host !== 'threads.net') return null;
  const [user, kind, code, ...extra] = parts(url);
  if (
    !user ||
    !/^@[\w.]{1,30}$/.test(user) ||
    kind !== 'post' ||
    !code ||
    !/^[A-Za-z0-9_-]{5,40}$/.test(code) ||
    extra.length
  )
    return null;
  return {
    service: 'threads',
    src: `https://www.threads.com/${user}/post/${code}/embed`,
    shape: 'vertical',
  };
}

/**
 * The playlist id from a YouTube address with `list=`: a playlist's own
 * page (youtube.com/playlist?list=…) or a video's link inside one
 * (watch?v=…&list=…, youtu.be/…?list=…). Null when it has none. A list
 * id is letters, digits, "-" and "_", 12 to 64 of them, so a visitor's own
 * private lists (WL, LL) never count.
 */
export function youtubePlaylistId(input: string): string | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m|music)\./, '');
  if (!['youtu.be', 'youtube.com', 'youtube-nocookie.com'].includes(host))
    return null;
  const list = url.searchParams.get('list');
  return list && /^[\w-]{12,64}$/.test(list) ? list : null;
}

/**
 * A YouTube video, through the privacy-enhanced player: in its playlist
 * when the link has one, or a playlist's own link from its first video.
 */
export function youtubeEmbed(input: string, id: string | null): Embed | null {
  const list = parse(input) ? youtubePlaylistId(input) : null;
  if (!id && !list) return null;
  return {
    service: 'youtube',
    src: id
      ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0${list ? `&list=${list}` : ''}`
      : `https://www.youtube-nocookie.com/embed/videoseries?list=${list}&autoplay=1&rel=0`,
    shape: id && /\/shorts\//.test(input) ? 'vertical' : 'video',
  };
}

const PARSERS = [
  spotifyEmbed,
  tiktokEmbed,
  instagramEmbed,
  vimeoEmbed,
  soundcloudEmbed,
  loomEmbed,
  appleMusicEmbed,
  deezerEmbed,
  applePodcastsEmbed,
  twitchEmbed,
  xPostEmbed,
  threadsPostEmbed,
  amazonMusicEmbed,
];

/**
 * A player's address with the page's colour put in, for a player that takes
 * one (`tint` names its setting). The colour must be a plain colour, as
 * isSafeColor lets through; anything else leaves the address as it was.
 */
export function tintedSrc(
  src: string,
  tint: string | undefined,
  color: string | null | undefined
): string {
  const hex = tint && color ? colorHex(color) : null;
  if (!tint || !hex) return src;
  try {
    const url = new URL(src);
    url.searchParams.set(tint, hex);
    return url.toString();
  } catch {
    return src;
  }
}

/**
 * A player's address with the page's own host put in, for a player that
 * must be told which site it's on (`host` names its setting, as Twitch's
 * `parent`). A host is letters, digits, dots and dashes only; anything else
 * (or none) leaves the address as it was.
 */
export function hostedSrc(
  src: string,
  host: string | undefined,
  pageHost: string | null | undefined
): string {
  if (!host || !pageHost || !/^[a-z0-9]([a-z0-9.-]{0,252})$/i.test(pageHost))
    return src;
  try {
    const url = new URL(src);
    url.searchParams.set(host, pageHost.toLowerCase());
    return url.toString();
  } catch {
    return src;
  }
}

/**
 * The player for a pasted link, or null when its service isn't on the list
 * (show it as a link instead). `services` narrows the list; an empty list
 * allows all. YouTube needs its id parser passed in, to keep this file free
 * of block code.
 */
export function embedFor(
  input: string,
  {
    services,
    youtubeId,
  }: {
    services?: readonly EmbedService[];
    youtubeId?: (input: string) => string | null;
  } = {}
): Embed | null {
  // An empty list is what the editor saves when nothing is ticked: all.
  const allowed = (s: EmbedService) =>
    !services || services.length === 0 || services.includes(s);
  if (allowed('youtube') && youtubeId) {
    const yt = youtubeEmbed(input, parse(input) ? youtubeId(input) : null);
    if (yt) return yt;
  }
  for (const parser of PARSERS) {
    const embed = parser(input);
    if (embed && allowed(embed.service)) return embed;
  }
  return null;
}

/* ---------- Calendars and tickets ---------- */

/** The calendar services a public calendar can be shown from. */
export const CALENDAR_SERVICES = ['googlecalendar', 'outlookcalendar'] as const;
export type CalendarService = (typeof CALENDAR_SERVICES)[number];

/** How a calendar lays out its events. Only Google's takes one. */
export const CALENDAR_VIEWS = ['agenda', 'month', 'week'] as const;
export type CalendarView = (typeof CALENDAR_VIEWS)[number];

/** A public calendar: the page to show in a frame, and its service. */
export type CalendarPage = { service: CalendarService; src: string };

const GOOGLE_CALENDAR_ID =
  /^[A-Za-z0-9._%+#-]{1,128}@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;
const GOOGLE_VIEWS: Record<CalendarView, string> = {
  agenda: 'AGENDA',
  month: 'MONTH',
  week: 'WEEK',
};

/** A Google calendar id, plain or as the base64 a share link carries. */
const googleCalendarId = (value: string | null): string | null => {
  if (!value) return null;
  const plain = value.trim();
  if (GOOGLE_CALENDAR_ID.test(plain)) return plain;
  if (!/^[A-Za-z0-9+/_-]{4,400}={0,2}$/.test(plain)) return null;
  try {
    const decoded = atob(plain.replace(/-/g, '+').replace(/_/g, '/'));
    return GOOGLE_CALENDAR_ID.test(decoded) ? decoded : null;
  } catch {
    return null;
  }
};

/**
 * The calendar ids in a Google Calendar link: an embed link
 * (calendar.google.com/calendar/embed?src=…, one or more), a share link
 * (…/calendar/u/0?cid=…) or the public address in iCal form
 * (…/calendar/ical/<id>/public/basic.ics). Empty when it's none of those.
 */
export function googleCalendarIds(input: string): string[] {
  const url = parse(input);
  if (!url || url.protocol !== 'https:') return [];
  const host = url.hostname.toLowerCase();
  const path = parts(url);
  const onGoogle =
    (host === 'calendar.google.com' && path[0] === 'calendar') ||
    (host === 'www.google.com' && path[0] === 'calendar');
  if (!onGoogle) return [];
  if (path[1] === 'ical') {
    if (path[3] !== 'public') return [];
    let id: string;
    try {
      id = decodeURIComponent(path[2] ?? '');
    } catch {
      return [];
    }
    return GOOGLE_CALENDAR_ID.test(id) ? [id] : [];
  }
  const ids = [
    ...url.searchParams.getAll('src'),
    ...url.searchParams.getAll('cid'),
  ]
    .map(googleCalendarId)
    .filter((id): id is string => id !== null);
  return [...new Set(ids)].slice(0, 10);
}

/**
 * Whether a colour can be a Google calendar's background: its own text is
 * dark grey, so the colour must leave that readable (4.5:1).
 */
const googleBackground = (color: string | null | undefined) => {
  const hex = color ? colorHex(color) : null;
  if (!hex) return null;
  const ratio = contrastRatio('#3c4043', hex);
  return ratio !== null && ratio >= TEXT_CONTRAST ? hex : null;
};

/**
 * A public Google calendar in a frame. `view` is agenda, month or week;
 * `timeZone` (an IANA zone, checked by the caller) and `language` (as
 * "de") set how times and words read; `background` is the page's colour,
 * used only when the calendar's own dark text stays readable on it.
 */
export function googleCalendarEmbed(
  input: string,
  {
    view = 'agenda',
    timeZone,
    language,
    background,
  }: {
    view?: CalendarView;
    timeZone?: string;
    language?: string;
    background?: string | null;
  } = {}
): CalendarPage | null {
  const ids = googleCalendarIds(input);
  if (!ids.length) return null;
  const params = new URLSearchParams();
  for (const id of ids) params.append('src', id);
  params.set('mode', GOOGLE_VIEWS[view] ?? GOOGLE_VIEWS.agenda);
  for (const shown of ['showTitle', 'showPrint', 'showTabs', 'showCalendars'])
    params.set(shown, '0');
  if (timeZone && /^[A-Za-z][A-Za-z0-9_+\-/]{0,63}$/.test(timeZone))
    params.set('ctz', timeZone);
  const hl = language?.trim().split(/[-_]/)[0]?.toLowerCase();
  if (hl && /^[a-z]{2,3}$/.test(hl)) params.set('hl', hl);
  const bg = googleBackground(background);
  if (bg) params.set('bgcolor', bg);
  return {
    service: 'googlecalendar',
    src: `https://calendar.google.com/calendar/embed?${params}`,
  };
}

const OUTLOOK_HOSTS = new Set([
  'outlook.office365.com',
  'outlook.office.com',
  'outlook.live.com',
]);
const OUTLOOK_FILES = new Set([
  'calendar.html',
  'index.html',
  'calendar.ics',
  'reachcalendar.ics',
]);

/**
 * A published Outlook calendar, from the HTML or ICS link that Publish a
 * calendar gives (…/owa/calendar/<id>/<key>/calendar.html). It's shown as
 * Outlook lays it out: the link takes no colour or view.
 */
export function outlookCalendarEmbed(input: string): CalendarPage | null {
  const url = parse(input);
  if (!url || url.protocol !== 'https:') return null;
  const host = url.hostname.toLowerCase();
  if (!OUTLOOK_HOSTS.has(host)) return null;
  const path = parts(url);
  if (path.length !== 5) return null;
  const [owa, calendar, id = '', key = '', file = ''] = path;
  if (
    owa?.toLowerCase() !== 'owa' ||
    calendar?.toLowerCase() !== 'calendar' ||
    !OUTLOOK_FILES.has(file.toLowerCase())
  )
    return null;
  let owner: string;
  try {
    owner = decodeURIComponent(id);
  } catch {
    return null;
  }
  if (
    !/^[A-Za-z0-9._%+-]{1,128}(@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,})?$/.test(
      owner
    ) ||
    !/^[A-Za-z0-9_-]{16,128}$/.test(key)
  )
    return null;
  return {
    service: 'outlookcalendar',
    src: `https://${host}/owa/calendar/${encodeURIComponent(owner).replace(/%40/g, '@')}/${key}/calendar.html`,
  };
}

/**
 * Whether a pasted calendar address is one its owner should keep secret:
 * Google's "Secret address in iCal format" (…/calendar/ical/<id>/private-…/
 * basic.ics), or any other iCal (.ics or webcal:) address that isn't a
 * public Google calendar or a published Outlook one. Anyone who has such an
 * address can read every event's details, so a page never shows it, as a
 * calendar or as a link. The editor should refuse it with words like "This
 * is your calendar's secret address. Use its public address instead."
 */
export function isPrivateCalendarAddress(input: string): boolean {
  if (typeof input !== 'string') return false;
  const value = input.trim();
  if (/^webcals?:/i.test(value)) return true;
  const url = parse(value);
  if (!url) return false;
  const path = parts(url);
  const host = url.hostname.toLowerCase();
  if (
    (host === 'calendar.google.com' || host === 'www.google.com') &&
    path[0] === 'calendar' &&
    path[1] === 'ical'
  ) {
    return path[3] !== 'public';
  }
  if (!/\.ics$/i.test(path[path.length - 1] ?? '')) return false;
  return !googleCalendarIds(value).length && !outlookCalendarEmbed(value);
}

/**
 * The calendar for a pasted link, Google's or Outlook's, or null when it's
 * neither (show it as a link instead). The options are Google's only.
 */
export function calendarEmbed(
  input: string,
  options: Parameters<typeof googleCalendarEmbed>[1] = {}
): CalendarPage | null {
  return googleCalendarEmbed(input, options) ?? outlookCalendarEmbed(input);
}

/** The ticket services TicketEmbed knows. */
export const TICKET_SERVICES = ['luma', 'eventbrite'] as const;
export type TicketService = (typeof TICKET_SERVICES)[number];

/**
 * An event's tickets. `src` is the checkout to show in a frame, when the
 * service has one a page can frame; `href` is the event's own page, for the
 * button and the plain link under the frame.
 */
export type TicketPage =
  | { service: 'luma'; src: string; href: string }
  | { service: 'eventbrite'; src?: undefined; href: string };

const LUMA_HOSTS = new Set(['luma.com', 'lu.ma']);
const LUMA_EVENT = /^evt-[A-Za-z0-9]{6,40}$/;
const LUMA_TICKET_TYPE = /^ttyp-[A-Za-z0-9]{6,40}$/;

/**
 * A Luma event's registration, from its embed code's address
 * (luma.com/embed/event/evt-…/simple), its page's address with the id in it
 * (luma.com/event/evt-…) or the event's id (evt-…) as the event's More tab
 * shows it. A ticket type (?tt=ttyp-…) is kept. The public page's own short
 * address (luma.com/chai-walk) carries no id, so it can't be framed.
 */
export function lumaTickets(
  input: string
): Extract<TicketPage, { service: 'luma' }> | null {
  const text = input.trim();
  let id: string | undefined;
  let ticketType: string | null = null;
  if (LUMA_EVENT.test(text)) id = text;
  else {
    const url = parse(text);
    if (!url || url.protocol !== 'https:') return null;
    if (!LUMA_HOSTS.has(hostOf(url))) return null;
    const path = parts(url);
    // luma.com/embed/event/evt-…/simple, or the page luma.com/event/evt-…
    const embed = path[0] === 'embed';
    const [kind, evt, ...rest] = embed ? path.slice(1) : path;
    if (kind !== 'event' || !evt || !LUMA_EVENT.test(evt)) return null;
    if (!embed && rest.length) return null;
    id = evt;
    ticketType = url.searchParams.get('tt');
    if (ticketType !== null && !LUMA_TICKET_TYPE.test(ticketType)) return null;
  }
  return {
    service: 'luma',
    src: `https://luma.com/embed/event/${id}/simple${ticketType ? `?tt=${ticketType}` : ''}`,
    href: `https://luma.com/event/${id}`,
  };
}

const EVENTBRITE_HOST =
  /^(www\.)?eventbrite\.(com|ca|ie|fr|de|es|it|nl|be|ch|at|pt|se|dk|fi|co\.uk|com\.au|co\.nz|com\.br|com\.mx|com\.ar|cl|co|com\.pe|sg|hk|in)$/;

/**
 * An Eventbrite event, from its page (eventbrite.com/e/name-tickets-123…).
 * Eventbrite shows its checkout in a page only through its own script,
 * which no block loads, so the tickets open on Eventbrite's page.
 */
export function eventbriteTickets(
  input: string
): Extract<TicketPage, { service: 'eventbrite' }> | null {
  const url = parse(input);
  if (!url || url.protocol !== 'https:') return null;
  const host = url.hostname.toLowerCase();
  if (!EVENTBRITE_HOST.test(host)) return null;
  const [e, slug, ...rest] = parts(url);
  const id = slug?.match(/(?:^|-)(\d{9,15})$/)?.[1];
  if (e !== 'e' || !id || rest.length || !/^[\w-]{1,200}$/.test(slug ?? ''))
    return null;
  return {
    service: 'eventbrite',
    href: `https://${host}/e/${slug}${keptQuery(url)}`,
  };
}

/** Query parts that only say where a link was shared, never what it does. */
const SHARE_TRACKING =
  /^(utm_[a-z_]+|fbclid|gclid|gbraid|wbraid|dclid|msclkid|yclid|twclid|ttclid|igshid|li_fat_id|mc_cid|mc_eid|_hsenc|_hsmi|ref_src|ref_url)$/i;

/**
 * The creator's own query on an event page, such as a discount code or an
 * affiliate tag, rebuilt so each part is safely encoded. Share-tracking
 * parts and empty names are dropped.
 */
function keptQuery(url: URL): string {
  const kept = new URLSearchParams();
  for (const [name, value] of url.searchParams) {
    if (!name || name.length > 64 || SHARE_TRACKING.test(name)) continue;
    kept.append(name, value.slice(0, 200));
  }
  const query = kept.toString();
  return query ? `?${query}` : '';
}

/** The tickets for a pasted link or id, or null for any other service. */
export function ticketsFor(input: string): TicketPage | null {
  return lumaTickets(input) ?? eventbriteTickets(input);
}
