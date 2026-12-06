/*
 * The period after a price, as "month" in "$5 / month" (ui#164). The price
 * draws the slash itself, so a creator who types "/month" or "/ month"
 * would see it twice: a leading slash and the spaces around it are
 * dropped. Nothing is filled in: an empty or blank period is no period, and
 * the price reads as paid once (the B1 rule), on every block that shows
 * one.
 */

/** The period a price shows, without a typed leading slash; undefined for none. */
export function cleanPeriod(period: unknown): string | undefined {
  if (typeof period !== 'string') return undefined;
  const shown = period.replace(/^[\s/]+/, '').trim();
  return shown === '' ? undefined : shown;
}
