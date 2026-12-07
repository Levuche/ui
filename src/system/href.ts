import type { LinkOpens } from './overlay';

/*
 * Links a creator types in. Only addresses that open a page, an email, a call
 * or a text are used; anything else (javascript:, data:, vbscript:, file:,
 * or an address with hidden characters) is dropped, so a saved page can never
 * run code in a visitor's browser.
 */

// http and https need their "//": "http:evil.com" and "https:/evil.com"
// open another site, so they'd pass as links on this one.
const SAFE_SCHEME = /^(https?:\/\/|mailto:|tel:|sms:)/i;
// Characters a browser ignores inside a scheme ("java\tscript:").
// eslint-disable-next-line no-control-regex -- these are what it removes
const HIDDEN = /[\u0000-\u0020\u007f-\u009f\u200b-\u200f\u2028\u2029\ufeff]/g;

// A phone number for tel: and sms:, as people type it: digits with spaces,
// dashes, dots, brackets and a leading plus. At least one digit.
const PHONE = /^\+?[\d\s().-]*\d[\d\s().-]*$/;

/** A web address that opens a real host, with no user name or password in it. */
function isWebAddress(value: string) {
  // Spaces and hidden characters belong encoded; raw, they hide where the
  // link goes ("https://exa mple.com").
  if (value !== value.replace(HIDDEN, '')) return false;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  // "https://good.example@evil.example" shows one site and opens another.
  return Boolean(url.hostname) && !url.username && !url.password;
}

/**
 * True for https, http, mailto, tel and sms addresses, and for links on the
 * same site. A web address needs a host, and no user name, password or
 * spaces; mailto: needs an address, and tel: and sms: a number.
 */
export function isSafeHref(href: string | null | undefined): href is string {
  if (typeof href !== 'string') return false;
  const value = href.trim();
  // eslint-disable-next-line no-control-regex -- control characters are refused
  if (!value || value !== value.replace(/[\u0000-\u001f\u007f]/g, '')) {
    return false;
  }
  // Same site: /path, #anchor, ?query or ./path. Not //host or /\host:
  // browsers read a backslash as a slash, so both open another site.
  if (/^(\/(?![/\\])|#|\?|\.\/)/.test(value)) return true;
  const clean = value.replace(HIDDEN, '');
  if (!SAFE_SCHEME.test(clean)) return false;
  if (/^https?:/i.test(clean)) return isWebAddress(value);
  // What comes before any ?subject= or ?body=.
  const [, target = ''] = /^[a-z]+:([^?]*)/i.exec(value) ?? [];
  if (/^mailto:/i.test(clean)) {
    return target
      .split(',')
      .every((address) => /^[^\s@]+@[^\s@]+$/.test(address.trim()));
  }
  return PHONE.test(target.split(';')[0]);
}

/** The address, if it's safe; otherwise undefined, so no link is made. */
export function safeHref(href: string | null | undefined) {
  return isSafeHref(href) ? href.trim() : undefined;
}

/**
 * A path on this same site, as "/buy/abc", or undefined: never another
 * site, a scheme, "//host" or "/\host". A buy link goes only here, so a
 * press can't be sent to a checkout somewhere else.
 */
export function sameSitePath(href: string | null | undefined) {
  const safe = safeHref(href);
  return safe && /^\/(?![/\\])/.test(safe) ? safe : undefined;
}

/** A page on another site (http or https). */
export function isExternalHref(href: string) {
  return /^https?:\/\//i.test(href.trim());
}

/** How a link behaves when it's followed. */
/** How a link says it's paid for: see `LinkBehavior.sponsored`. */
export type PaidLink = boolean | 'affiliate' | 'hidden';

/** What the "Paid or affiliate link" setting can be, in the editor's order. */
export const PAID_LINK_OPTIONS = [false, true, 'affiliate', 'hidden'] as const;

/**
 * The label a paid link shows visitors: `ad`, `affiliate`, or null for a
 * link that isn't paid for or whose creator hides the label. Anything else
 * that's set counts as paid and gets "Ad", so a link never loses its label
 * to a value this doesn't know.
 */
export function paidLinkLabel(sponsored: unknown): 'ad' | 'affiliate' | null {
  if (!sponsored || sponsored === 'hidden') return null;
  return sponsored === 'affiliate' ? 'affiliate' : 'ad';
}

export type LinkBehavior = {
  /**
   * Open in a new tab. `auto` (the default) opens other sites in a new tab and
   * keeps the creator's own pages in this one.
   */
  newTab?: boolean | 'auto';
  /**
   * A paid or affiliate link: tells search engines with rel="sponsored" and
   * shows visitors a small label beside the link's words, as advertising
   * rules ask. `true` labels it "Ad", `'affiliate'` "Affiliate"; `'hidden'`
   * shows no label, for a creator who says so another way.
   */
  sponsored?: PaidLink;
  /** Ask search engines not to follow it. */
  nofollow?: boolean;
  /**
   * Open over the page as a sheet or pop-up instead (see overlay.ts): the
   * link's address names what it opens, as `#guides`.
   */
  opens?: LinkOpens;
};

/** The href, target and rel for a link, or null when the address isn't safe. */
export function linkAttrs(
  href: string | null | undefined,
  { newTab = 'auto', sponsored = false, nofollow = false }: LinkBehavior = {}
) {
  const safe = safeHref(href);
  if (!safe) return null;
  const blank = newTab === 'auto' ? isExternalHref(safe) : newTab;
  const rel = [
    blank && 'noopener noreferrer',
    sponsored && 'sponsored',
    nofollow && 'nofollow',
  ]
    .filter(Boolean)
    .join(' ');
  return {
    href: safe,
    ...(blank ? { target: '_blank' } : {}),
    ...(rel ? { rel } : {}),
  };
}

/**
 * A source for an audio or video element: a safe link, or a local file the
 * page made itself (a blob: preview, or a data: clip of that media type).
 * A media element never runs what it loads, so these are safe there and
 * nowhere else.
 */
export function isSafeMediaSrc(
  src: string | null | undefined,
  kind: 'audio' | 'video' = 'audio'
): src is string {
  if (typeof src !== 'string') return false;
  const value = src.trim();
  if (value.startsWith('blob:') || value.startsWith(`data:${kind}/`)) {
    return value === value.replace(/[\s<>"']/g, '');
  }
  return isSafeHref(value) && !/^(mailto|tel|sms):/i.test(value);
}
