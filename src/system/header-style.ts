import type { CSSProperties } from 'react';
import { colorHex } from './contrast';
import { isSafeColor } from './safe-color';

/*
 * The creator header's own details (ui#314): a ring around the photo with
 * a gap of its own colour between them, where the verified tick sits and
 * how big it is with its line, and the name's exact size and letter
 * spacing, with no custom CSS:
 *
 *   <CreatorHeader avatarSize={96} verified verifiedColor="#0B99F6"
 *     headerStyle={{ ringColor: '#DC6530', ringWidth: 3, gap: 4,
 *       gapColor: '#FFF4E0', tickPlace: 'photo', tickSize: 26,
 *       tickLine: '#FFF4E0', tickLineWidth: 3, nameSize: 27,
 *       nameSpacing: -1.1 }} />
 *
 * Left out, each keeps today's look, and a header without any draws as it
 * did. The photo's size stays `avatarSize`; the name's font, weight,
 * colour and capitals stay their own settings.
 */

/** Where the tick sits: after the name (today), or on the photo. */
export const TICK_PLACES = ['name', 'photo'] as const;
export type TickPlace = (typeof TICK_PLACES)[number];

/** The limits of each size, in px. */
export const HEADER_STYLE_LIMITS = {
  ringWidth: { min: 0, max: 8 },
  gap: { min: 0, max: 12 },
  tickSize: { min: 16, max: 40 },
  tickLineWidth: { min: 0, max: 4 },
  nameSize: { min: 16, max: 64 },
  nameSpacing: { min: -4, max: 8 },
} as const;

export type HeaderStyle = {
  /** The ring around the photo; the page's button colour if left out. */
  ringColor?: string;
  /** In px; 2 if a ring colour is set and this isn't. */
  ringWidth?: number;
  /** The space between the photo and its ring, in px. */
  gap?: number;
  /** That space's colour; the page's colour if left out. */
  gapColor?: string;
  tickPlace?: TickPlace;
  /** The tick's width and height, in px. */
  tickSize?: number;
  /** A line around the tick, in this colour; the page's if only a width. */
  tickLine?: string;
  tickLineWidth?: number;
  /** The name's size, in px, in place of its size choice. */
  nameSize?: number;
  /** The name's letter spacing, in px. */
  nameSpacing?: number;
};

const COLOURS = ['ringColor', 'gapColor', 'tickLine'] as const;
const SIZES = [
  'ringWidth',
  'gap',
  'tickSize',
  'tickLineWidth',
  'nameSize',
  'nameSpacing',
] as const;

/** The fields of a header style, in the order an editor shows them. */
export const HEADER_STYLE_FIELDS = [
  {
    name: 'ringColor',
    label: 'Ring colour',
    type: 'colour',
    help: 'A ring around the photo. Left empty with a ring width, the page’s button colour.',
  },
  {
    name: 'ringWidth',
    label: 'Ring width',
    type: 'number',
    min: HEADER_STYLE_LIMITS.ringWidth.min,
    max: HEADER_STYLE_LIMITS.ringWidth.max,
    step: 0.5,
    unit: 'px',
  },
  {
    name: 'gap',
    label: 'Gap inside the ring',
    type: 'number',
    min: HEADER_STYLE_LIMITS.gap.min,
    max: HEADER_STYLE_LIMITS.gap.max,
    step: 1,
    unit: 'px',
  },
  {
    name: 'gapColor',
    label: 'Gap colour',
    type: 'colour',
    help: 'Left empty, the page’s colour, so the ring seems to float.',
  },
  {
    name: 'tickPlace',
    label: 'Where the tick sits',
    type: 'choice',
    options: TICK_PLACES,
    optionLabels: { name: 'After the name', photo: 'On the photo' },
    default: 'name',
    control: 'segments',
    help: 'On the photo, it sits on its bottom corner on the end side.',
  },
  {
    name: 'tickSize',
    label: 'Tick size',
    type: 'number',
    min: HEADER_STYLE_LIMITS.tickSize.min,
    max: HEADER_STYLE_LIMITS.tickSize.max,
    step: 1,
    unit: 'px',
  },
  {
    name: 'tickLine',
    label: 'Tick line colour',
    type: 'colour',
  },
  {
    name: 'tickLineWidth',
    label: 'Tick line width',
    type: 'number',
    min: HEADER_STYLE_LIMITS.tickLineWidth.min,
    max: HEADER_STYLE_LIMITS.tickLineWidth.max,
    step: 0.5,
    unit: 'px',
  },
  {
    name: 'nameSize',
    label: 'Exact name size',
    type: 'number',
    min: HEADER_STYLE_LIMITS.nameSize.min,
    max: HEADER_STYLE_LIMITS.nameSize.max,
    step: 1,
    unit: 'px',
    help: 'In place of the name size above.',
  },
  {
    name: 'nameSpacing',
    label: 'Name letter spacing',
    type: 'number',
    min: HEADER_STYLE_LIMITS.nameSpacing.min,
    max: HEADER_STYLE_LIMITS.nameSpacing.max,
    step: 0.1,
    unit: 'px',
    help: 'Below 0 draws the letters closer.',
  },
] as const;

function within(value: unknown, { min, max }: { min: number; max: number }) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
  return Math.min(max, Math.max(min, Math.round(value * 10) / 10));
}

const rem = (px: number) => `${Math.round((px / 16) * 10000) / 10000}rem`;

/** The style with only what a page can use: every field checked. */
export function cleanHeaderStyle(style: unknown): HeaderStyle | null {
  if (!style || typeof style !== 'object' || Array.isArray(style)) return null;
  const raw = style as Record<string, unknown>;
  const clean: HeaderStyle = {};
  for (const key of COLOURS) {
    const value = raw[key];
    if (typeof value === 'string' && isSafeColor(value)) {
      const hex = colorHex(value);
      if (hex) clean[key] = hex;
    }
  }
  for (const key of SIZES) {
    const value = within(raw[key], HEADER_STYLE_LIMITS[key]);
    if (value !== undefined) clean[key] = value;
  }
  // The name is today's place, so it's left out.
  if (raw.tickPlace === 'photo') clean.tickPlace = 'photo';
  return Object.keys(clean).length ? clean : null;
}

/**
 * The ring around the photo: CSS variables for its box (tokens.css draws
 * the ring and gap as shadows, and keeps their room clear with a margin),
 * or nothing with no ring and no gap.
 */
/**
 * How far past the photo's edge its own ring and gap reach, in px, or 0
 * when it has none. The word ring sits just outside this (ui#482).
 */
export function photoRingReach(clean: HeaderStyle | null): number {
  if (!clean) return 0;
  const ring = clean.ringColor || clean.ringWidth ? (clean.ringWidth ?? 2) : 0;
  return ring + (clean.gap ?? 0);
}

export function photoRingStyle(clean: HeaderStyle | null) {
  if (!clean) return undefined;
  const ring = clean.ringColor || clean.ringWidth ? (clean.ringWidth ?? 2) : 0;
  const gap = clean.gap ?? 0;
  if (!ring && !gap) return undefined;
  return {
    '--photo-ring': clean.ringColor ?? 'var(--site-button)',
    '--photo-ring-width': `${ring}px`,
    '--photo-gap': clean.gapColor ?? 'var(--site-bg)',
    '--photo-gap-width': `${gap}px`,
  } as CSSProperties;
}

/** The tick's own size and line, over its colours. */
export function tickStyle(clean: HeaderStyle | null) {
  if (!clean) return undefined;
  const style: Record<string, string> = {};
  if (clean.tickSize !== undefined) {
    style.width = rem(clean.tickSize);
    style.height = rem(clean.tickSize);
  }
  if (clean.tickLine || clean.tickLineWidth) {
    style.border = `${clean.tickLineWidth ?? 2}px solid ${clean.tickLine ?? 'var(--site-bg)'}`;
  }
  return Object.keys(style).length ? (style as CSSProperties) : undefined;
}

/** The name's exact size and letter spacing. */
export function nameSizeStyle(clean: HeaderStyle | null) {
  if (!clean) return undefined;
  const style: CSSProperties = {};
  if (clean.nameSize !== undefined) style.fontSize = rem(clean.nameSize);
  if (clean.nameSpacing !== undefined)
    style.letterSpacing = rem(clean.nameSpacing);
  return Object.keys(style).length ? style : undefined;
}
