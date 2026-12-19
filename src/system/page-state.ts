import { filled } from './filled';

/*
 * Page states (C14 of the reference page rebuild test, 6 Dec 2026): sections that
 * show or hide once a visitor has done something, as a thank-you after a
 * signup, resources unlocked by an email, or next steps after a booking,
 * with a way back ("← Change my answers"), remembered for that visitor.
 *
 * A state is a name, as "answered". Three shared settings make it, and no
 * new section type:
 *
 * - `showWhen` on every section (LOOK_SETTINGS): show it only after the
 *   state is on, or only before. Left out, it always shows.
 * - Any link to `?state=answered` (or `/path?state=answered`) turns the state
 *   on; `?state=-answered` turns it off again, the way back. So card buttons,
 *   link rows and linked cards can all do it, with no new link setting.
 * - `setsState` on a form section: the state it turns on once its answers
 *   are in.
 *
 * A live levuche.page runs no script, so the app's server keeps the states:
 * a link with `state` in its address comes to the server, which keeps the
 * visitor's states in a cookie on the site's own address and sends them on
 * to the page without it; the page is then drawn with the sections those
 * states show (shownBlocks). The block itself only writes
 * `data-show-when`, so an editor can mark it.
 *
 * Plain functions only, so they run on a server, in a browser or in a test.
 * Nothing set, nothing changes: pages without states draw as before.
 */

/** When a section with `showWhen` shows. */
export const STATE_SHOWS = ['after', 'before'] as const;
export type StateShows = (typeof STATE_SHOWS)[number];

/** When a section shows, as the creator sets it. */
export type BlockShowWhen = {
  /** The state's name, as "answered". */
  state?: string;
  /** `after` (the default) once the state is on, `before` until it is. */
  show?: StateShows;
};

/** The address part a link sets or clears states with: `?state=answered`. */
export const STATE_QUERY = 'state';
/** The cookie the app keeps a visitor's states in, on the site's address. */
export const STATE_COOKIE = 'page_state';
/** How long a visitor's states are kept, in days. */
export const STATE_COOKIE_DAYS = 180;
/** The most states one visitor keeps on one site; the oldest go first. */
export const MAX_PAGE_STATES = 8;
/** The longest a state's name can be. */
export const STATE_NAME_MAX = 32;

/**
 * A state's name as it's kept and matched: letters a to z and digits in
 * lower case, with single dashes between words, so "Answered form!" and
 * "answered-form" are the same state. Empty when nothing is left.
 */
export function stateName(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+/, '')
    .slice(0, STATE_NAME_MAX)
    .replace(/-+$/, '');
}

/**
 * When a section shows, from what the creator saved, or null when it always
 * shows: no state named, or a saved page holding something else.
 */
export function cleanShowWhen(
  value: unknown
): { state: string; show: StateShows } | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const state = stateName(record.state);
  if (!state) return null;
  return { state, show: record.show === 'before' ? 'before' : 'after' };
}

/**
 * What a section writes on its element for an editor to mark it, as
 * "after answered" or "before answered"; undefined when it always shows.
 */
export function showWhenMark(value: unknown): string | undefined {
  const when = cleanShowWhen(value);
  return when ? `${when.show} ${when.state}` : undefined;
}

/** The states a visitor has, as a set to look names up in. */
const stateSet = (states: Iterable<string> | null | undefined) =>
  new Set(states ?? []);

/**
 * Whether a section shows for a visitor with these states: always when it
 * has no `showWhen`; with `after`, only once its state is on; with
 * `before`, only until it is.
 */
export function blockShows(
  showWhen: unknown,
  states: Iterable<string> | null | undefined
): boolean {
  const when = cleanShowWhen(showWhen);
  if (!when) return true;
  const on = stateSet(states).has(when.state);
  return when.show === 'after' ? on : !on;
}

/**
 * The sections that show for a visitor with these states, in order. Each
 * block's `showWhen` is read from its props. Returns the same list when
 * nothing is left out.
 */
export function shownBlocks<T extends { props?: unknown }>(
  blocks: readonly T[],
  states: Iterable<string> | null | undefined
): readonly T[] {
  const set = stateSet(states);
  const shown = blocks.filter((block) =>
    blockShows(
      block.props && typeof block.props === 'object'
        ? (block.props as Record<string, unknown>).showWhen
        : undefined,
      set
    )
  );
  return shown.length === blocks.length ? blocks : shown;
}

/** The query of an address or of a bare query, without its `#part`. */
function queryPart(address: string) {
  const at = address.indexOf('?');
  return (at < 0 ? address : address.slice(at + 1)).split('#')[0]!;
}

/** What a link's address asks for: states to turn on and off. */
export type StateChange = { on: string[]; off: string[] };

/**
 * The states an address turns on and off, or null when it has no `state`
 * part: `?state=answered` turns "answered" on, `?state=-answered` turns it
 * off, and several can be given, as `?state=paid,-answered` or with the part
 * twice. Names are cleaned with stateName; one turned both on and off is
 * left off. Takes the address's query (`?…`), a URLSearchParams or a URL.
 */
export function stateChange(
  query: string | URLSearchParams | URL | null | undefined
): StateChange | null {
  if (query == null) return null;
  const params =
    query instanceof URL
      ? query.searchParams
      : query instanceof URLSearchParams
        ? query
        : new URLSearchParams(queryPart(query));
  if (!params.has(STATE_QUERY)) return null;
  const on = new Set<string>();
  const off = new Set<string>();
  for (const value of params.getAll(STATE_QUERY)) {
    for (const part of value.split(',')) {
      const trimmed = part.trim();
      const leaving = trimmed.startsWith('-');
      const name = stateName(leaving ? trimmed.slice(1) : trimmed);
      if (!name) continue;
      (leaving ? off : on).add(name);
    }
  }
  for (const name of off) on.delete(name);
  return { on: [...on], off: [...off] };
}

/**
 * A visitor's states after a change: those turned off go, those turned on
 * come last (so they're kept longest), at most MAX_PAGE_STATES.
 */
export function changedStates(
  states: Iterable<string> | null | undefined,
  change: StateChange | null | undefined
): string[] {
  const kept = [...stateSet(states)]
    .map(stateName)
    .filter((name) => name && !change?.off.includes(name));
  const on = (change?.on ?? []).map(stateName).filter(Boolean);
  const all = [...kept.filter((name) => !on.includes(name)), ...on];
  return [...new Set(all)].slice(-MAX_PAGE_STATES);
}

/**
 * A visitor's states, read from a request's Cookie header: names in the
 * STATE_COOKIE cookie, joined by dots. Anything that isn't a name is left
 * out, so a cookie someone wrote by hand can only name states.
 */
export function readStateCookie(cookie: string | null | undefined): string[] {
  if (typeof cookie !== 'string' || !filled(cookie)) return [];
  for (const part of cookie.split(';')) {
    const at = part.indexOf('=');
    if (at < 0 || part.slice(0, at).trim() !== STATE_COOKIE) continue;
    const value = part.slice(at + 1).trim();
    return changedStates(
      value.split('.').filter((name) => name && stateName(name) === name),
      null
    );
  }
  return [];
}

/** The STATE_COOKIE cookie's value for these states: names joined by dots. */
export function stateCookieValue(states: Iterable<string>): string {
  return changedStates(states, null).join('.');
}

/**
 * A link that turns a state on (`?state=answered`), or off with `off`
 * (`?state=-answered`), on this page, or on another page of the site when
 * given its `path`. Empty when the name has nothing left in it.
 */
export function stateLink(
  name: string,
  { off = false, path = '' }: { off?: boolean; path?: string } = {}
): string {
  const clean = stateName(name);
  if (!clean) return '';
  const base = path.startsWith('/') && !/^\/[/\\]/.test(path) ? path : '';
  return `${base}?${STATE_QUERY}=${off ? '-' : ''}${clean}`;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/** The settings a link's address is kept in: a link's `href`, a form's `next`. */
const LINK_KEYS = new Set(['href', 'next']);

/** A link on this same site (`?…` or `/…`), the only kind that sets states. */
const onSite = (href: string) => /^(\?|\/(?![/\\]))/.test(href.trim());

/**
 * Every state a page's sections use, once each, in the order they come: a
 * section's `showWhen`, a form's `setsState`, and a link to `?state=`. The
 * app keeps only these from a visitor's cookie when it draws the page, so a
 * page with no states draws the same for everyone.
 */
export function pageStates(blocks: readonly { props?: unknown }[]): string[] {
  const found = new Set<string>();
  const seen = new Set<unknown>();
  const visit = (value: unknown, depth: number) => {
    if (!isRecord(value) || depth > 8 || seen.has(value)) return;
    seen.add(value);
    if (Array.isArray(value)) {
      for (const item of value) visit(item, depth + 1);
      return;
    }
    for (const [key, child] of Object.entries(value)) {
      if (typeof child === 'string' && LINK_KEYS.has(key) && onSite(child)) {
        const change = stateChange(child);
        for (const name of [...(change?.on ?? []), ...(change?.off ?? [])]) {
          found.add(name);
        }
      }
      visit(child, depth + 1);
    }
  };
  for (const block of blocks) {
    if (!isRecord(block.props)) continue;
    const when = cleanShowWhen(block.props.showWhen);
    if (when) found.add(when.state);
    const sets = stateName(block.props.setsState);
    if (sets) found.add(sets);
    visit(block.props, 0);
  }
  return [...found];
}
