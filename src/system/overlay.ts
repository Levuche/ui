import { filled } from './filled';
import { sameSitePath } from './href';
import { anchorId } from './rich-text';

/*
 * Sheets and pop-ups over the page (C6 of the reference page rebuild test, 5 Dec
 * 2026): any link can open a group of sections, or later another page of the
 * site, over the current page instead of going there, as "Pick your guide"
 * or "Book a free call" on a link-in-bio page.
 *
 * Two shared settings make it, and no new section type:
 *
 * - `opens` on every link (LINK_BEHAVIOR_SETTINGS, so card buttons, link
 *   rows and linked cards alike): open as a sheet or a pop-up, with an
 *   optional heading and line under it. The link's own address says what it
 *   opens: `#name` is the sections shown in the pop-up of that name, and
 *   `/path` another page of the site.
 * - `overlay` on every section (LOOK_SETTINGS): the name of the pop-up the
 *   section shows in. Such a section leaves the page and shows only there.
 *
 * A live levuche.page runs no script, so it's all the browser's own HTML:
 * the link is drawn as a button that opens a <dialog> with the browser's
 * invoker commands (`commandfor`/`command="show-modal"`), which keeps focus
 * inside it, closes it on Escape, the close button, a press outside it or a
 * phone's back gesture, and sends focus back to the button. Browsers without
 * commands fall back to the popover attribute on the same button: it still
 * opens over the page and closes on Escape, but doesn't keep focus in.
 * Nothing is set, nothing changes: pages without them draw as before.
 */

/** How a link opens: going to the page, or over it as a sheet or pop-up. */
export const LINK_OPENS = ['page', 'sheet', 'popup'] as const;
export type LinkOpensAs = (typeof LINK_OPENS)[number];

/** The ways a link can open over the page. */
export type OverlayKind = Exclude<LinkOpensAs, 'page'>;

/** What a link opens over the page, as the creator sets it. */
export type LinkOpens = {
  /** `page` (or left out) goes to the link as usual. */
  as?: LinkOpensAs;
  /** The sheet's heading, as "Pick your guide". Left empty, the link's words. */
  title?: string;
  /** A line under the heading. */
  subtitle?: string;
  /** How heavy the heading is (ui#327). Left out, bold (700). */
  titleWeight?: OverlayTitleWeight;
  /** A small bar at the top of a sheet that says it can be dragged. */
  handle?: boolean;
  /** A line under the heading. */
  divider?: boolean;
  /**
   * How it moves (ui#320): `in` slides it in as today, `in-out` slides it
   * out again as it closes, `none` keeps it still. Left out, the page's
   * own (SiteTheme `sheetMotion`), else `in`.
   */
  motion?: OverlayMotion;
};

/**
 * How a sheet or pop-up moves (ui#320): `in` comes in and goes at once, as
 * every sheet did before; `in-out` also slides a sheet down (and fades a
 * pop-up) as it closes; `none` stays still. Always still for visitors who
 * ask for less motion.
 */
export const OVERLAY_MOTIONS = ['in', 'in-out', 'none'] as const;
export type OverlayMotion = (typeof OVERLAY_MOTIONS)[number];

/** How heavy a sheet's heading is; left out, bold (700) as today. */
export const OVERLAY_TITLE_WEIGHTS = [
  '500',
  '600',
  '700',
  '800',
  '900',
] as const;
export type OverlayTitleWeight = (typeof OVERLAY_TITLE_WEIGHTS)[number];

/** A link's sheet or pop-up, worked out and ready to draw. */
export type LinkOverlay = {
  /** What it shows: `#name` for a group of sections, or a page's `/path`. */
  target: string;
  kind: OverlayKind;
  title?: string;
  subtitle?: string;
  titleWeight?: OverlayTitleWeight;
  /** A sheet's grab handle; only sheets have one. */
  handle?: true;
  divider?: true;
  /** Its own motion, only when set; else the page's. */
  motion?: OverlayMotion;
  /** The <dialog>'s id, the same wherever the same overlay is asked for. */
  id: string;
};

/**
 * The name a section shows under (its `overlay` look setting), as a link to
 * it is written: "Pick a guide" becomes "pick-a-guide". Empty when it shows on
 * the page as usual.
 */
export function overlayName(value: unknown): string {
  return typeof value === 'string' ? anchorId(value) : '';
}

/**
 * What a link opens over the page, read from its address: `#name` for the
 * sections shown in the pop-up of that name, or a same-site `/path` (without
 * its ?query or #part) for another page. Anything else (another site, an
 * email, a call) can't open over the page: undefined.
 */
export function overlayTarget(href: string | null | undefined) {
  if (typeof href !== 'string') return undefined;
  const value = href.trim();
  if (value.startsWith('#')) {
    const name = overlayName(value.slice(1));
    return name ? `#${name}` : undefined;
  }
  const path = sameSitePath(value)?.split(/[?#]/)[0];
  return path || undefined;
}

/** A short, steady hash, so one overlay gets one id on every render. */
function hash(text: string) {
  let value = 5381;
  for (let index = 0; index < text.length; index++) {
    value = ((value << 5) + value + text.charCodeAt(index)) | 0;
  }
  return (value >>> 0).toString(36);
}

/** The setting's words, or undefined when there are none. */
const words = (value: unknown) =>
  typeof value === 'string' && filled(value) ? value.trim() : undefined;

/**
 * How a link opens over the page, or null when it goes to its address as
 * usual: `opens.as` left out or `page`, an unknown value (a saved page could
 * hold anything), or an address that can't open over the page.
 */
export function linkOverlay(
  href: string | null | undefined,
  opens: unknown
): LinkOverlay | null {
  if (!opens || typeof opens !== 'object') return null;
  const { as, title, subtitle, titleWeight, handle, divider, motion } =
    opens as Record<string, unknown>;
  if (as !== 'sheet' && as !== 'popup') return null;
  const target = overlayTarget(href);
  if (!target) return null;
  const shown = { title: words(title), subtitle: words(subtitle) };
  // Its look (ui#327), each only when set, so an overlay saved before keeps
  // its id and its HTML.
  const look = {
    ...(OVERLAY_TITLE_WEIGHTS.includes(titleWeight as OverlayTitleWeight) &&
    titleWeight !== '700'
      ? { titleWeight: titleWeight as OverlayTitleWeight }
      : {}),
    ...(handle === true && as === 'sheet' ? { handle: true as const } : {}),
    ...(divider === true ? { divider: true as const } : {}),
    ...(OVERLAY_MOTIONS.includes(motion as OverlayMotion)
      ? { motion: motion as OverlayMotion }
      : {}),
  };
  const key = [
    target,
    as,
    shown.title ?? '',
    shown.subtitle ?? '',
    ...(Object.keys(look).length ? [JSON.stringify(look)] : []),
  ].join('\n');
  const name = anchorId(target.replace(/^[#/]+/, '')) || 'page';
  return {
    target,
    kind: as,
    ...(shown.title ? { title: shown.title } : {}),
    ...(shown.subtitle ? { subtitle: shown.subtitle } : {}),
    ...look,
    id: `overlay-${name}-${hash(key)}`,
  };
}

/** The words a link shows, for a sheet without a heading of its own. */
const LINK_WORDS = ['label', 'title', 'text', 'name'] as const;

/**
 * Every sheet and pop-up a page's links open, once each, in the order they
 * come: the page draws one <dialog> for each (SiteOverlay), holding what
 * its `target` names. It looks through any settings (lists, groups, buttons)
 * for a link with `opens`. A sheet without its own heading takes the words
 * of the first link that opens it.
 */
export function pageOverlays(
  blocks: readonly { props?: unknown }[]
): LinkOverlay[] {
  const found = new Map<string, LinkOverlay>();
  const seen = new Set<unknown>();
  const visit = (value: unknown, depth: number) => {
    if (!value || typeof value !== 'object' || depth > 8 || seen.has(value)) {
      return;
    }
    seen.add(value);
    if (Array.isArray(value)) {
      for (const item of value) visit(item, depth + 1);
      return;
    }
    const record = value as Record<string, unknown>;
    const overlay =
      typeof record.href === 'string'
        ? linkOverlay(record.href, record.opens)
        : null;
    if (overlay && !found.has(overlay.id)) {
      const fallback = LINK_WORDS.map((key) => words(record[key])).find(
        Boolean
      );
      found.set(overlay.id, {
        ...overlay,
        ...(!overlay.title && fallback ? { title: fallback } : {}),
      });
    }
    for (const [key, child] of Object.entries(record)) {
      if (key !== 'opens') visit(child, depth + 1);
    }
  };
  for (const block of blocks) visit(block.props, 0);
  return [...found.values()];
}

/**
 * The props with `opens` taken off every link whose sheet or pop-up `shows`
 * says has nothing in it, so the link goes to its address as usual and never
 * draws a button that opens nothing. Returns the same object when nothing
 * changes.
 */
export function withoutEmptyOverlays<T>(
  props: T,
  shows: (target: string) => boolean
): T {
  const clean = (value: unknown, depth: number): unknown => {
    if (!value || typeof value !== 'object' || depth > 8) return value;
    if (Array.isArray(value)) {
      const items = value.map((item) => clean(item, depth + 1));
      return items.some((item, index) => item !== value[index]) ? items : value;
    }
    const record = value as Record<string, unknown>;
    let changed: Record<string, unknown> | undefined;
    const overlay =
      typeof record.href === 'string'
        ? linkOverlay(record.href, record.opens)
        : null;
    if (overlay && !shows(overlay.target)) {
      changed = { ...record };
      delete changed.opens;
    }
    for (const [key, child] of Object.entries(record)) {
      if (key === 'opens') continue;
      const next = clean(child, depth + 1);
      if (next !== child) {
        changed ??= { ...record };
        changed[key] = next;
      }
    }
    return changed ?? value;
  };
  return clean(props, 0) as T;
}

/**
 * The attributes that make a button open the overlay with this id: the
 * browser's invoker command for a modal dialog, and the popover attribute
 * for browsers without commands (those with both take the command). React
 * has no names for the command attributes yet, so they're written as typed.
 */
export function overlayOpener(id: string): Record<string, string> {
  return { commandfor: id, command: 'show-modal', popoverTarget: id };
}

/** The attributes that make a button close the overlay with this id. */
export function overlayCloser(id: string): Record<string, string> {
  return {
    commandfor: id,
    command: 'close',
    popoverTarget: id,
    popoverTargetAction: 'hide',
  };
}
