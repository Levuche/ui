import { isSafeHref } from './href';

/*
 * What a creator writes in their page's footer (C13), beside the policy
 * links and the credit CreatorFooter always had: a row of small links (other
 * pages of the site, a handle, an email), a copyright line, and their own
 * credits, such as "Photos by Ana". The app keeps one for the whole site and
 * draws it at the foot of every page; FOOTER_SETTINGS (settings.ts)
 * describes it for the editor and agents.
 *
 * Plain functions with no React, so the app's server, the sites Worker and
 * plain Node tests can all clean what was saved.
 */

/**
 * How the app lays out a site's footer:
 *
 * - spread: links at the start, the credit at the end (the default)
 * - center: everything on the middle line, as many link-in-bio pages do
 *
 * CreatorFooter itself takes the block look's `align` (center for
 * `center`), so a footer placed as a section is laid out the same way.
 */
export const FOOTER_LAYOUTS = ['spread', 'center'] as const;
export type FooterLayout = (typeof FOOTER_LAYOUTS)[number];

/** One small link in the footer's own row. */
export type FooterLink = { label: string; href: string };

/** A footer's own words and links; every part is optional. */
export type FooterContent = {
  /** Small links, in order: other pages, a handle, an email. */
  menu?: FooterLink[];
  /** The copyright line; `{year}` becomes this year (footerCopyright). */
  copyright?: string;
  /** The creator's own credits, such as "Photos by Ana". */
  credits?: string;
  /** How the site's footer is laid out; see FooterLayout. */
  layout?: FooterLayout;
  /**
   * The line above the footer (ui#316): drawn unless this is `false`, so a
   * footer saved before it keeps its line.
   */
  divider?: boolean;
};

/** The most small links a footer shows. */
export const MAX_FOOTER_LINKS = 8;
/** The longest small link's words. */
export const FOOTER_LINK_LIMIT = 40;
/** The longest copyright line or credits. */
export const FOOTER_TEXT_LIMIT = 160;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Words on one line, spaces squeezed; '' when too long or not words. */
const line = (value: unknown, limit: number) => {
  if (typeof value !== 'string') return '';
  const text = value.replace(/\s+/g, ' ').trim();
  return text.length <= limit ? text : '';
};

/**
 * The footer in `value` that can be drawn: small links with words and an
 * address isSafeHref passes, the first MAX_FOOTER_LINKS of them; a copyright
 * line and credits of up to FOOTER_TEXT_LIMIT; a layout it knows; the line
 * above turned off (`divider: false`, the only value kept). Anything
 * else is left out, so a footer saved by an older or wrong editor still
 * draws what it can. An empty object when nothing is left.
 */
export function cleanFooter(value: unknown): FooterContent {
  if (!isRecord(value)) return {};
  const footer: FooterContent = {};
  if (Array.isArray(value.menu)) {
    const menu: FooterLink[] = [];
    for (const one of value.menu) {
      if (!isRecord(one)) continue;
      const label = line(one.label, FOOTER_LINK_LIMIT);
      const href = typeof one.href === 'string' ? one.href.trim() : '';
      if (!label || !isSafeHref(href)) continue;
      menu.push({ label, href });
      if (menu.length === MAX_FOOTER_LINKS) break;
    }
    if (menu.length) footer.menu = menu;
  }
  const copyright = line(value.copyright, FOOTER_TEXT_LIMIT);
  if (copyright) footer.copyright = copyright;
  const credits = line(value.credits, FOOTER_TEXT_LIMIT);
  if (credits) footer.credits = credits;
  if (FOOTER_LAYOUTS.includes(value.layout as FooterLayout)) {
    footer.layout = value.layout as FooterLayout;
  }
  if (value.divider === false) footer.divider = false;
  return footer;
}

/** True when a footer has anything of its own to draw. */
export const hasFooterContent = (footer: FooterContent) =>
  Boolean(footer.menu?.length || footer.copyright || footer.credits);

/**
 * The copyright line as visitors read it: each `{year}` becomes `year`, so
 * "© {year} Ana" stays current without anyone editing it.
 */
export const footerCopyright = (text: string, year: number) =>
  text.replace(/\{year\}/g, String(year));
