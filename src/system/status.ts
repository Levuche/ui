import { colorHex } from './contrast';
import { filled } from './filled';
import {
  LOCAL_TIME_DAYS,
  WEEKDAYS,
  isOpenAt,
  localTimeZone,
  parseClockTime,
  zoneClock,
  zoneOffset,
  type LocalTimeDay,
} from './local-time';
import { WORDS_EN } from './words/en';
import { PLACE_ANCHORS, PLACE_OVERLAPS, type PlaceAnchor } from './placement';

/*
 * A live status on a picture or a card (C9 of the reference page rebuild test,
 * 6 Dec 2026): "Online", "Open now", "Busy", "Live now", "Away", "Closed",
 * set by hand or worked out from a week of opening hours in a time zone.
 *
 *   <BookingCard media={{ type: 'photo', src }} presence={{ state: 'online' }} />
 *   <LinkCard presence={{
 *     source: 'hours', state: 'open', offState: 'closed', zone: 'Europe/Lisbon',
 *     hours: [{ from: '09:00', to: '18:00' }], on: 'card', style: 'pill',
 *   }} />
 *
 * Part of the look every block shares (look.ts, as `presence`, since forms
 * have a `status` of their own), drawn by
 * <Block> in a corner of the card, or by a block with a picture (the
 * profile photo, a card's photo beside its words) on that picture. Pinning
 * uses the shared placement (placement.ts), as badges do. Left out, a
 * block draws exactly as before.
 *
 * Never colour alone: each state has its own shape (a filled dot, a dot
 * with a bar, a ringed dot, a hollow ring), and its words are always there,
 * shown on a pill and read by screen readers on a dot.
 *
 * Everything here is plain and pure: every answer comes from the time
 * passed in, never the clock, so the server, the browser and a test agree.
 */

/**
 * What the status says. Each has its own words (in the page's language),
 * colour and shape:
 *
 * - online, open: a filled green dot
 * - busy: an amber dot with a bar across it
 * - live: a red dot with a ring that pulses a few times
 * - away, closed: a hollow grey ring
 */
export const STATUS_STATES = [
  'online',
  'open',
  'busy',
  'live',
  'away',
  'closed',
] as const;
export type StatusState = (typeof STATUS_STATES)[number];

/** Outside the hours: one of the states, or nothing at all. */
export const STATUS_OFF_STATES = [...STATUS_STATES, 'none'] as const;
export type StatusOffState = (typeof STATUS_OFF_STATES)[number];

/** Set by hand, or worked out from opening hours. */
export const STATUS_SOURCES = ['manual', 'hours'] as const;
export type StatusSource = (typeof STATUS_SOURCES)[number];

/** A dot (its words for screen readers), or a pill with its words shown. */
export const STATUS_STYLES = ['dot', 'pill'] as const;
export type StatusStyle = (typeof STATUS_STYLES)[number];

/**
 * The thin ring around a dot (ui#312), so it stands apart from what it sits
 * on: in the card's colour (the default, as before), in its own colour, or
 * none. A pill has its own edge and takes no ring.
 */
export const STATUS_RINGS = ['card', 'color', 'none'] as const;
export type StatusRing = (typeof STATUS_RINGS)[number];

/**
 * Whether its dot pulses (ui#322): as its state does (the default: a live
 * dot's ring spreads a few times, the others stay still), not at all, or a
 * few times whatever the state. Either way it's over within five seconds
 * (WCAG 2.2.2), and it never moves for visitors who ask for less motion or
 * on a page whose attention effects are off (SiteTheme `attention`). A
 * live dot that doesn't move shows a small hole in its middle, so live
 * still has a shape of its own.
 */
export const STATUS_PULSES = ['auto', 'none', 'few'] as const;
export type StatusPulse = (typeof STATUS_PULSES)[number];

/** The widest ring around a dot, in px; it's 2px unless set. */
export const MAX_STATUS_RING = 4;

/**
 * Where it goes: on the section's picture (its profile photo, or the photo
 * beside a card's words), or in a corner of the card. A section with no
 * picture puts it on the card.
 */
export const STATUS_TARGETS = ['picture', 'card'] as const;
export type StatusTarget = (typeof STATUS_TARGETS)[number];

/** The most stretches of opening hours a status takes. */
export const MAX_STATUS_HOURS = 14;

/** One stretch of opening hours, on the days it starts. */
export type StatusHours = {
  /** From, as "09:00" (24-hour). */
  from: string;
  /** Until, as "17:30". Earlier than `from` runs past midnight. */
  to: string;
  /** The days it starts on. Left out, Monday to Friday. */
  days?: LocalTimeDay[];
};

/**
 * A status as the creator sets it. Only `state` is needed:
 *
 * - source: manual (the default), or hours to follow `hours` in `zone`
 * - state: what it says; with hours, what it says during them
 * - label, color: its own words and colour, over the state's
 * - hours, zone: the week's opening hours, in an IANA time zone such as
 *   "Europe/Lisbon" (UTC if left out or unknown)
 * - offState, offLabel, offColor: outside the hours (closed if left out,
 *   or none to show nothing)
 * - style: dot (the default) or pill
 * - ring, ringColor, ringWidth: a dot's ring, in the card's colour (the
 *   default), its own colour or none, 0 to 4px wide (2 if left out)
 * - pulse: as the state (the default), none, or a few times
 * - on: picture (the default) or card
 * - corner: where it's pinned; the bottom end corner of a picture, the top
 *   end corner of a card, if left out
 * - overlap: just inside the edge (the default) or across it
 */
export type BlockStatus = {
  source?: StatusSource;
  state: StatusState;
  label?: string;
  color?: string;
  hours?: StatusHours[];
  zone?: string;
  offState?: StatusOffState;
  offLabel?: string;
  offColor?: string;
  style?: StatusStyle;
  ring?: StatusRing;
  ringColor?: string;
  ringWidth?: number;
  pulse?: StatusPulse;
  on?: StatusTarget;
  corner?: PlaceAnchor;
  overlap?: (typeof PLACE_OVERLAPS)[number];
};

/** One state as it's drawn: words and colour only if the creator set them. */
export type StatusFace = {
  state: StatusState;
  /** The creator's own words; left out, the state's in the page's language. */
  label?: string;
  /** The creator's own colour, as #rrggbb. */
  color?: string;
  /** Which of the creator's word settings it came from, for edit mode. */
  edit: 'label' | 'offLabel';
};

/** A readable stretch of hours: minutes after midnight, and its days. */
export type CleanStatusHours = {
  from: string;
  to: string;
  days: LocalTimeDay[];
};

/** A status after cleanStatus: only known values, colours checked. */
export type CleanStatus = {
  source: StatusSource;
  /** What it says by hand, or during the hours. */
  on: StatusFace;
  /** What it says outside the hours; null shows nothing then. */
  off: StatusFace | null;
  /** With source hours: each readable stretch, at least one. */
  hours: CleanStatusHours[];
  /** The IANA time zone the hours are in. */
  zone: string;
  style: StatusStyle;
  /** A dot's ring in its own colour, as #rrggbb; left out, the card's. */
  ringColor?: string;
  /** A dot's ring width in px, 0 for none; left out, 2. */
  ringWidth?: number;
  /** none or few when set; left out, as the state. */
  pulse?: Exclude<StatusPulse, 'auto'>;
  target: StatusTarget;
  /** Left out, where the target puts it (see statusCorner). */
  corner?: PlaceAnchor;
  overlap: (typeof PLACE_OVERLAPS)[number];
};

const oneOf = <T extends string>(list: readonly T[], value: unknown) =>
  list.includes(value as T) ? (value as T) : undefined;

const words = (value: unknown) =>
  typeof value === 'string' && filled(value) ? value.trim() : undefined;

const hex = (value: unknown) =>
  typeof value === 'string' ? (colorHex(value) ?? undefined) : undefined;

const face = (
  state: StatusState,
  label: unknown,
  color: unknown,
  edit: StatusFace['edit']
): StatusFace => {
  const own = words(label);
  const paint = hex(color);
  return {
    state,
    ...(own ? { label: own } : {}),
    ...(paint ? { color: paint } : {}),
    edit,
  };
};

/**
 * The stretches of hours that can be read. One that can't (no list, times
 * that aren't "09:00", from and until the same) is left out; days that
 * aren't days are dropped, and none at all means Monday to Friday.
 */
export function cleanStatusHours(hours: unknown): CleanStatusHours[] {
  if (!Array.isArray(hours)) return [];
  const clean: CleanStatusHours[] = [];
  for (const item of hours.slice(0, MAX_STATUS_HOURS)) {
    if (typeof item !== 'object' || item === null) continue;
    const raw = item as Record<string, unknown>;
    const from = parseClockTime(raw.from);
    const to = parseClockTime(raw.to);
    if (from === null || to === null || from === to) continue;
    const days = Array.isArray(raw.days)
      ? LOCAL_TIME_DAYS.filter((day) => (raw.days as unknown[]).includes(day))
      : [];
    clean.push({
      from: String(raw.from).trim(),
      to: String(raw.to).trim(),
      days: days.length ? days : [...WEEKDAYS],
    });
  }
  return clean;
}

/**
 * A dot's ring as set (ui#312), only what differs from the card-coloured
 * 2px ring every dot had before: none is a width of 0; an own colour that
 * isn't a plain colour, or is left empty, keeps the card's; a width is a
 * whole number of px from 0 to 4.
 */
function statusRing(
  raw: Record<string, unknown>
): Pick<CleanStatus, 'ringColor' | 'ringWidth'> {
  const ring = oneOf(STATUS_RINGS, raw.ring) ?? 'card';
  if (ring === 'none') return { ringWidth: 0 };
  const width =
    typeof raw.ringWidth === 'number' && Number.isFinite(raw.ringWidth)
      ? Math.min(MAX_STATUS_RING, Math.max(0, Math.round(raw.ringWidth)))
      : undefined;
  const color = ring === 'color' ? hex(raw.ringColor) : undefined;
  return {
    ...(color ? { ringColor: color } : {}),
    ...(width !== undefined ? { ringWidth: width } : {}),
  };
}

/**
 * The status with anything unknown dropped, or undefined when there's none
 * to show: no known state, or opening hours with not one stretch that can
 * be read (then neither open nor closed is shown, rather than a wrong one).
 */
export function cleanStatus(status: unknown): CleanStatus | undefined {
  if (typeof status !== 'object' || status === null || Array.isArray(status))
    return undefined;
  const raw = status as Record<string, unknown>;
  const state = oneOf(STATUS_STATES, raw.state);
  if (!state) return undefined;
  const source = oneOf(STATUS_SOURCES, raw.source) ?? 'manual';
  const hours = source === 'hours' ? cleanStatusHours(raw.hours) : [];
  if (source === 'hours' && hours.length === 0) return undefined;
  const offState =
    source === 'hours'
      ? (oneOf(STATUS_OFF_STATES, raw.offState) ?? 'closed')
      : 'none';
  const corner = oneOf(PLACE_ANCHORS, raw.corner);
  const ring = statusRing(raw);
  const pulse = oneOf(STATUS_PULSES, raw.pulse);
  return {
    source,
    on: face(state, raw.label, raw.color, 'label'),
    off:
      offState === 'none'
        ? null
        : face(offState, raw.offLabel, raw.offColor, 'offLabel'),
    hours,
    zone: localTimeZone(undefined, raw.zone as string | undefined),
    style: oneOf(STATUS_STYLES, raw.style) ?? 'dot',
    ...ring,
    ...(pulse && pulse !== 'auto' ? { pulse } : {}),
    target: oneOf(STATUS_TARGETS, raw.on) ?? 'picture',
    ...(corner ? { corner } : {}),
    overlap: oneOf(PLACE_OVERLAPS, raw.overlap) ?? 'inside',
  };
}

/**
 * Whether a status that follows hours is in them at `at` (ms): in any one
 * of its stretches, in its zone. Always true for one set by hand.
 */
export function statusIsOn(status: CleanStatus, at: number): boolean {
  if (status.source === 'manual') return true;
  return status.hours.some(
    (hours) => isOpenAt(at, status.zone, hours) === true
  );
}

/** What the status shows at `at` (ms): a state, or null for nothing. */
export function statusAt(status: CleanStatus, at: number): StatusFace | null {
  return statusIsOn(status, at) ? status.on : status.off;
}

const DAY = 86_400_000;

/**
 * The moment (ms) a wall-clock time in a zone happens: `minutes` after
 * midnight on that day. A time the clocks skip over (in the hour they go
 * forward) is read with the offset from before the change: 01:30 on the
 * morning London's clocks jump from 01:00 to 02:00 is read as 02:30.
 */
export function zoneMoment(
  year: number,
  month: number,
  day: number,
  minutes: number,
  zone: string
): number {
  const wall = Date.UTC(year, month - 1, day, 0, minutes);
  const first = wall - zoneOffset(wall, zone) * 60_000;
  return wall - zoneOffset(first, zone) * 60_000;
}

/**
 * The next moment (ms) after `at` when what a status shows changes: when
 * its hours open or close. Null when it never changes: one set by hand, or
 * hours that are on, or off, all week. Looks up to eight days ahead in the
 * status's own zone, so a week's hours always find their next change.
 */
export function nextStatusChange(
  status: CleanStatus,
  at: number
): number | null {
  if (status.source === 'manual') return null;
  const now = statusIsOn(status, at);
  const today = zoneClock(at, status.zone);
  const start = Date.UTC(today.year, today.month - 1, today.day);
  const times = new Set<number>();
  for (const hours of status.hours) {
    times.add(parseClockTime(hours.from) as number);
    times.add(parseClockTime(hours.to) as number);
  }
  const moments: number[] = [];
  for (let k = 0; k <= 8; k++) {
    const date = new Date(start + k * DAY);
    for (const minutes of times) {
      const moment = zoneMoment(
        date.getUTCFullYear(),
        date.getUTCMonth() + 1,
        date.getUTCDate(),
        minutes,
        status.zone
      );
      if (moment > at) moments.push(moment);
    }
  }
  moments.sort((a, b) => a - b);
  let before = at;
  for (const moment of moments) {
    if (statusIsOn(status, moment) !== now) {
      return firstChange(status, now, before, moment);
    }
    before = moment;
  }
  return null;
}

const MINUTE = 60_000;

/**
 * The first whole minute after `from` and no later than `to` at which the
 * status is no longer `now`. Between two of its opening or closing times a
 * status changes only once, but where the clocks jump forward it can
 * change earlier than the time it was looked for at (hours opening at
 * 01:30 open when the clocks jump to 02:00), so this narrows it down.
 */
function firstChange(
  status: CleanStatus,
  now: boolean,
  from: number,
  to: number
): number {
  let low = Math.floor(from / MINUTE);
  let high = Math.ceil(to / MINUTE);
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2);
    if (statusIsOn(status, middle * MINUTE) !== now) high = middle;
    else low = middle;
  }
  return high * MINUTE;
}

/** Where a status is pinned when the creator didn't pick a corner. */
export function statusCorner(
  status: CleanStatus,
  onPicture: boolean
): PlaceAnchor {
  return status.corner ?? (onPicture ? 'bottom-end' : 'top-end');
}

/** The words a status shows or reads out, by state, in a page's language. */
export type StatusWords = Record<StatusState, string>;

export const STATUS_WORDS: StatusWords = WORDS_EN.status;

/** The words a face shows: the creator's own, or its state's. */
export function statusLabel(face: StatusFace, words: StatusWords): string {
  return face.label ?? words[face.state];
}
