import type { CSSProperties } from 'react';

/*
 * An attention effect (ui#319): one card on the page that catches the eye
 * with a shine across it or a short wiggle, a set number of times, and then
 * stays still.
 *
 *   <LinkCard attention={{ effect: 'wiggle', plays: 3 }} ... />
 *
 * - shine: a soft light sweeps across the card
 * - wiggle: the card rocks a little from side to side
 *
 * It plays 1 to 3 times (2 when left out), 1.4 seconds each from 0.6
 * seconds in, so it is all over within five seconds and needs no pause button (WCAG 2.2.2).
 * It waits while the card is off screen on a page that runs useBlockEffects,
 * is never drawn for visitors who ask their device for less motion, and the
 * page can switch every one off (SiteTheme `attention: 'off'`). It uses
 * transform only, and takes the place of the card's gentle movement
 * (BlockLook.effect) so the two never fight.
 *
 * A page keeps it on one section at most: attentionKeeper says which one,
 * so an editor can move it there and say so.
 */

export const ATTENTION_EFFECTS = ['none', 'shine', 'wiggle'] as const;
export type AttentionEffect = (typeof ATTENTION_EFFECTS)[number];

export type BlockAttention = {
  /** The effect; none, or anything unknown, plays nothing. */
  effect?: AttentionEffect;
  /** How many times it plays, 1 to 3; 2 when left out. */
  plays?: number;
};

/** The most times an attention effect plays. */
export const MAX_ATTENTION_PLAYS = 3;
/** How many times it plays when the section doesn't say. */
export const DEFAULT_ATTENTION_PLAYS = 2;
/** How many sections on a page may carry an attention effect. */
export const ATTENTION_PER_PAGE = 1;

/** Whether the page lets its sections' attention effects play. */
export const SITE_ATTENTIONS = ['on', 'off'] as const;
export type SiteAttention = (typeof SITE_ATTENTIONS)[number];

const effectOf = (value: unknown) => {
  if (!value || typeof value !== 'object') return undefined;
  const effect = (value as Record<string, unknown>).effect;
  return effect === 'shine' || effect === 'wiggle' ? effect : undefined;
};

/**
 * How many times it plays: a whole number from 1 to 3 (one outside is
 * brought to the nearest end), or undefined when none is given.
 */
export function attentionPlays(value: unknown): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
  return Math.min(MAX_ATTENTION_PLAYS, Math.max(1, Math.round(value)));
}

/**
 * The attention effect a section can be drawn with: shine or wiggle, and
 * its plays from 1 to 3 when they're given. Anything else is left out, and
 * with no effect there is nothing.
 */
export function cleanAttention(attention: unknown): BlockAttention {
  const effect = effectOf(attention);
  if (!effect) return {};
  const plays = attentionPlays((attention as Record<string, unknown>).plays);
  return plays === undefined ? { effect } : { effect, plays };
}

/**
 * What a section's attention effect puts on its element: data-attention
 * (tokens.css draws it) and, when the plays are set, --attention-plays.
 * Nothing at all without an effect, so a page saved before draws the same.
 */
export function attentionProps(attention: unknown): {
  style: CSSProperties;
  'data-attention'?: 'shine' | 'wiggle';
} {
  const { effect, plays: times } = cleanAttention(attention);
  if (!effect || effect === 'none') return { style: {} };
  return {
    style: (times === undefined
      ? {}
      : { '--attention-plays': String(times) }) as CSSProperties,
    'data-attention': effect,
  };
}

/**
 * Which section of a page keeps its attention effect, given each section's
 * look in page order: `chosen` when that one has an effect (the one a
 * creator just picked it on), otherwise the first that has one, or -1 when
 * none does. An editor clears it from every other section and says so.
 */
export function attentionKeeper(looks: readonly unknown[], chosen?: number) {
  const has = (look: unknown) =>
    !!look &&
    typeof look === 'object' &&
    !!effectOf((look as Record<string, unknown>).attention);
  if (chosen !== undefined && has(looks[chosen])) return chosen;
  return looks.findIndex(has);
}
