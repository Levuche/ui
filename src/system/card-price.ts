import { filled } from './filled';
import { cleanPeriod } from './period';

/*
 * A price on any card (C5 of the reference page rebuild test, 5 Dec 2026): the
 * price, an old price struck through with the saving worked out from the
 * two, and whether it repeats ("/ month") or is paid once. One shared group
 * (CARD_PRICE_SETTING in settings.ts) on every card that takes it, drawn by
 * the CardPriceView molecule through the Price molecule, so a link card's
 * price reads like a membership's.
 *
 * Nothing is filled in for the creator: with no period the price is a
 * one-off and no "/ month" shows (the B1 rule), and with no price nothing
 * shows at all, so a card without the group draws exactly as before.
 */

/** How big the price is. Left out, medium. */
export const CARD_PRICE_SIZES = ['sm', 'md', 'lg'] as const;
export type CardPriceSize = (typeof CARD_PRICE_SIZES)[number];

/** A card's price, as the creator sets it. */
export type CardPrice = {
  /** As "$49" or "Free". */
  value?: string;
  /** The price before a discount, struck through. */
  was?: string;
  /**
   * With `was`, the line saying what the visitor saves. Left out, the
   * page's "Save {amount}" (see savingLine in saving.ts).
   */
  saveLabel?: string | null;
  /** For a price that repeats, shown as "/ month". Left out, paid once. */
  period?: string;
  /** Words after the price, as "one-time" or "bundle". */
  note?: string;
  /** Left out, medium. */
  size?: CardPriceSize;
};

/** What a card draws, worked out from the creator's setting. */
export type ShownCardPrice = {
  value: string;
  was?: string;
  /** Undefined for the page's own saving line, as Price takes it. */
  saveLabel?: string | null;
  period?: string;
  note?: string;
  size: CardPriceSize;
};

/** A string with words in it, trimmed; undefined for anything else. */
const words = (value: unknown) =>
  typeof value === 'string' && filled(value) ? value.trim() : undefined;

/**
 * The price a card draws, or null when there's none: no setting, or no
 * price in it. Anything a saved page could hold that isn't a price setting
 * shows nothing. An empty or blank period is no period, so the price reads
 * as paid once, and a typed leading slash is dropped (see period.ts).
 */
export function cleanCardPrice(price: unknown): ShownCardPrice | null {
  if (!price || typeof price !== 'object' || Array.isArray(price)) return null;
  const set = price as Record<string, unknown>;
  const value = words(set.value);
  if (!value) return null;
  const was = words(set.was);
  const period = cleanPeriod(set.period);
  const note = words(set.note);
  const shown: ShownCardPrice = {
    value,
    size: CARD_PRICE_SIZES.includes(set.size as CardPriceSize)
      ? (set.size as CardPriceSize)
      : 'md',
  };
  if (was) shown.was = was;
  if (period) shown.period = period;
  if (note) shown.note = note;
  // A label of words is a template; null or an empty one hides the line,
  // as on a membership card. Left out, the page's own line.
  if (typeof set.saveLabel === 'string' || set.saveLabel === null) {
    shown.saveLabel = set.saveLabel;
  }
  return shown;
}
