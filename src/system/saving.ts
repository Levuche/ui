/*
 * What a visitor saves, worked out from a price and the price before a
 * discount, both as a creator wrote them. Shared by every block that shows
 * an old price (through the Price molecule), so a saving reads the same on
 * a membership, a product or a link.
 */

type Amount = {
  number: number;
  prefix: string;
  suffix: string;
  decimals: number;
  comma: boolean;
};

/**
 * Reads a price as a creator wrote it ("$1,299", "₹499", "12,50 €"): the
 * number, and the words around it. Null when there's no single number.
 */
function readAmount(price: string): Amount | null {
  const match = /^([^\d]*?)(\d[\d.,\s]*\d|\d)([^\d]*)$/.exec(price.trim());
  if (!match) return null;
  const [, prefix, digits, suffix] = match;
  const plain = digits.replace(/\s/g, '');
  // A comma before one or two final digits, with no full stop, is a decimal
  // comma (12,50); otherwise commas group thousands (1,299).
  const comma = /^[\d.]*,\d{1,2}$/.test(plain) && !plain.includes('.');
  const normal = comma
    ? plain.replace(/\./g, '').replace(',', '.')
    : plain.replace(/,/g, '');
  if (!/^\d+(\.\d+)?$/.test(normal)) return null;
  const decimals = normal.includes('.') ? normal.split('.')[1].length : 0;
  return { number: Number(normal), prefix, suffix, decimals, comma };
}

/** Both prices read, when they can be compared and something is saved. */
function compare(value: string, was: string) {
  const now = readAmount(value);
  const before = readAmount(was);
  if (!now || !before) return null;
  if (now.prefix !== before.prefix || now.suffix !== before.suffix) return null;
  const saved = before.number - now.number;
  if (!(saved > 0)) return null;
  return { now, before, saved };
}

/**
 * What a visitor saves, written the way the price is ("$8", "₹1,000"), or
 * null when the two prices can't be compared or nothing is saved.
 */
export function priceSaving(value: string, was: string): string | null {
  const prices = compare(value, was);
  if (!prices) return null;
  const { now, before, saved } = prices;
  const decimals = Math.max(now.decimals, before.decimals);
  const text = saved.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  const number = now.comma ? text.replace(/,/g, ' ').replace('.', ',') : text;
  return `${now.prefix}${number}${now.suffix}`;
}

/**
 * The whole percent a visitor saves on the old price ("$12" from "$20":
 * 40), or null when the prices can't be compared or it's under 1%.
 */
export function percentSaving(value: string, was: string): number | null {
  const prices = compare(value, was);
  if (!prices) return null;
  const percent = Math.round((prices.saved / prices.before.number) * 100);
  return percent >= 1 ? percent : null;
}

/**
 * The whole percent a year's price saves over twelve months of the monthly
 * one ("₹299" a month, "₹2,999" a year: 16), or null when the two can't be
 * compared or the year saves less than 1%.
 */
export function yearlySaving(monthly: string, yearly: string): number | null {
  const month = readAmount(monthly);
  const year = readAmount(yearly);
  if (!month || !year || !(month.number > 0)) return null;
  if (month.prefix !== year.prefix || month.suffix !== year.suffix) return null;
  const percent = Math.floor((1 - year.number / (month.number * 12)) * 100);
  return percent >= 1 ? percent : null;
}

/**
 * The whole percent a year saves over twelve months, from the two prices'
 * amounts in minor units as the product gives them (ui#199): 29900 a month
 * and 299900 a year save 16. Null when either isn't a whole positive
 * number of minor units, or the year saves less than 1%. Use it over
 * yearlySaving whenever the amounts are known, since price text can be
 * worded in ways it can't read.
 */
export function yearlySavingFromAmounts(
  monthly: unknown,
  yearly: unknown
): number | null {
  const whole = (n: unknown): n is number =>
    typeof n === 'number' && Number.isSafeInteger(n) && n > 0;
  if (!whole(monthly) || !whole(yearly)) return null;
  const percent = Math.floor((1 - yearly / (monthly * 12)) * 100);
  return percent >= 1 ? percent : null;
}

/** The words a saving line fills in. */
export const SAVING_FILLS = ['{amount}', '{percent}'] as const;

/**
 * The line beside an old price: `label` with {amount} as the money saved
 * and {percent} as the whole percent saved ("Save {amount}": "Save $132").
 * A label with neither is shown as written ("Best value"). Null when
 * there's no label, nothing old to compare with, the prices can't be
 * compared or nothing is saved, so a line never shows a wrong amount.
 */
export function savingLine({
  label,
  value,
  was,
}: {
  label: string | null | undefined;
  value: string;
  was?: string | null;
}): string | null {
  if (!label || !label.trim() || !was) return null;
  const amount = priceSaving(value, was);
  if (!amount) return null;
  if (!label.includes('{percent}')) return label.replaceAll('{amount}', amount);
  const percent = percentSaving(value, was);
  if (percent === null) return null;
  return label
    .replaceAll('{amount}', amount)
    .replaceAll('{percent}', String(percent));
}
