import { safeHref, sameSitePath } from './href';

/**
 * A creator's own affiliate program, as the app gives it to the Share and
 * earn card (ui#430, Levuche/app#1018). The program lives in BuildBase and
 * is set up in the app, so none of this is a setting: a creator never types
 * a join address or a rate.
 */
export type AffiliateProgram = {
  /**
   * The program's join page, where a fan signs in and joins: the app's own
   * https page (as `https://app.levuche.com/affiliates/join/<id>`) or a path
   * on this site.
   */
  joinHref: string;
  /** What an affiliate earns on a sale, in percent: 10 is 10%. */
  rate?: number;
  /**
   * How fans get in: `open` joins at once, `approval` waits for the creator
   * to say yes. A program by invitation only has no public join page, so
   * the app passes no program at all.
   */
  joining?: 'open' | 'approval';
};

/** The most a rate can be: all of the sale. */
const MOST_RATE = 100;

/**
 * The program as the card can show it, or null when there's nothing to
 * join: no join page, or one that isn't an https page or a path on this
 * site (never mailto:, tel: or plain http). A rate that isn't a number
 * above 0 and at most 100 is left out, and one with more than one decimal
 * is rounded to one. A `joining` the card doesn't know is left out, and the
 * card then reads as open.
 */
export function cleanAffiliateProgram(
  program: unknown
): AffiliateProgram | null {
  if (!program || typeof program !== 'object') return null;
  const { joinHref, rate, joining } = program as Record<string, unknown>;
  const safe = typeof joinHref === 'string' ? safeHref(joinHref) : undefined;
  const href =
    safe && /^https:\/\//i.test(safe) ? safe : sameSitePath(safe ?? null);
  if (!href) return null;
  const kept: AffiliateProgram = { joinHref: href };
  if (
    typeof rate === 'number' &&
    Number.isFinite(rate) &&
    rate > 0 &&
    rate <= MOST_RATE
  ) {
    kept.rate = Math.round(rate * 10) / 10;
  }
  if (joining === 'open' || joining === 'approval') kept.joining = joining;
  return kept;
}

/**
 * A rate as the visitor's language writes a percent: "10%", "12.5%",
 * "10 %" in French. Undefined for a language tag Intl refuses, so the
 * card leaves the line out rather than show a bare number.
 */
export function affiliateRate(rate: number, locale?: string) {
  try {
    return new Intl.NumberFormat(locale ?? 'en-US', {
      style: 'percent',
      maximumFractionDigits: 1,
    }).format(rate / 100);
  } catch {
    return undefined;
  }
}
