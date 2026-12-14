/*
 * Selling from a block. A block that sells takes a `sell` reference: plain
 * data naming what BuildBase selling should check out. The block shows the
 * offer; the press is a plain link to the app's buy page (`buyHref`, see
 * BuyLink), because a creator's page runs no script. Nothing here calls the
 * network or knows a key, and every block stays a Server Component.
 *
 * A creator's page sells the creator's own items only (`ItemSell`). Plans
 * and credit packs name Levuche's own catalog, so `readSell`, `sellJson` and
 * the blocks refuse them; `cleanSellRef` still reads all three, for a server
 * check that must say which kind it refused.
 *
 * A form block (PackCheckout, TipJar, LeadMagnet) carries the item as a
 * hidden `sell` field, as JSON; a server action reads it with `readSell`.
 */

import { sameSitePath } from './href';
import { WORDS_EN } from './words/en';

/** An item from a seller: one-time, a subscription price, a booking or free. */
export type ItemSell = {
  itemId: string;
  variantId: string;
  priceId: string;
  /** How many; the variant's least quantity when left out. */
  quantity?: number;
  /** Pay what you want: the buyer's amount in minor units, such as cents. */
  amount?: number;
  /** A free claim: no payment page. */
  free?: boolean;
  /** The price is a subscription. */
  recurring?: boolean;
  /** The chosen slot's start, as an ISO time, for an item booked by time. */
  slotStart?: string;
  couponCode?: string;
  /**
   * The buyer's chosen options for an item that comes in sizes or colours,
   * by axis: `{ size: 'm', colour: 'navy' }`. Up to 3 keys; each key and
   * value 1 to 16 letters, digits, - or _ (`OPTION_VALUE`). The app maps
   * them to its variant and checks them again.
   */
  optionValues?: Record<string, string>;
};

/**
 * A plan of the app itself, as a subscription. Levuche's own catalog: never
 * on a creator's page.
 */
export type PlanSell = {
  planVersionId: string;
  /** As "monthly" or "yearly"; monthly when left out. */
  billingInterval?: string;
  promotionCode?: string;
};

/** A pack of the app's own credits. Never on a creator's page. */
export type CreditSell = {
  creditPackageId: string;
  promotionCode?: string;
};

/** What a block sells. */
export type SellRef = ItemSell | PlanSell | CreditSell;

export type SellKind = 'item' | 'plan' | 'credits';

/** What a creator's page may sell: the creator's own items, nothing else. */
export const CREATOR_SELLS = ['item'] as const;
export type CreatorSellKind = (typeof CREATOR_SELLS)[number];

/**
 * The kinds of product a creator sells, by what the buyer gets. The app
 * maps each of its item types to one (a "call" item type is a `booking`),
 * and a product setting can take only some (`ProductSetting.itemKinds`):
 * a booking card sells bookings, never a download. The app's product
 * picker filters by it, and its server check refuses any other kind.
 */
export const ITEM_KINDS = [
  'download',
  'tip',
  'free',
  'booking',
  'event',
  'membership',
  'course',
  'service',
  'physical',
] as const;
export type ItemKind = (typeof ITEM_KINDS)[number];

/** Whether a product of `kind` fits a setting that takes `kinds` (all, when left out). */
export function itemKindFits(
  kind: unknown,
  kinds: readonly ItemKind[] | undefined
): boolean {
  if (typeof kind !== 'string') return false;
  if (!(ITEM_KINDS as readonly string[]).includes(kind)) return false;
  return !kinds || kinds.length === 0 || kinds.includes(kind as ItemKind);
}

export function sellKind(ref: SellRef): SellKind {
  if ('planVersionId' in ref) return 'plan';
  if ('creditPackageId' in ref) return 'credits';
  return 'item';
}

/**
 * Where the sale stands, from the app, as the page was published:
 *
 * - idle: on sale; the press is a link to the buy page
 * - sold_out: "Sold out", not a link
 * - unavailable: "Not on sale right now", not a link (removed, unpublished,
 *   its price changed)
 * - not_taking_orders: "Not taking orders right now", not a link (the
 *   seller or selling is paused)
 *
 * The buy page decides again on every visit, since a published page is
 * cached and never repaints.
 */
export type SellState =
  'idle' | 'sold_out' | 'unavailable' | 'not_taking_orders';

export type SellLabels = {
  soldOut: string;
  unavailable: string;
  notTakingOrders: string;
  /** Pay what you want, with a least amount and none suggested. */
  fromMinimum: string;
  /** Pay what you want, with a suggested amount. */
  orMore: string;
};

export const SELL_LABELS: SellLabels = WORDS_EN.sell;

const ID = /^[A-Za-z0-9_-]{1,64}$/;

/**
 * The buy page of a section, as "/buy/<section>", or of one product in a
 * section that sells several (`buyPages: 'each'` in the registry, as the
 * product grid), as "/buy/<section>/<product>". Undefined when either part
 * isn't 1 to 64 letters, digits, - or _, so a block never links somewhere
 * it shouldn't. The app builds every `buyHref` with it.
 */
export function buyPath(section: string, product?: string): string | undefined {
  if (!ID.test(section)) return undefined;
  if (product === undefined) return `/buy/${section}`;
  return ID.test(product) ? `/buy/${section}/${product}` : undefined;
}

/**
 * The price line of a pay-what-you-want product, from amounts the app has
 * already written in the product's currency: "{suggested} or more" when
 * the creator suggests an amount, else "From {minimum}". Undefined with
 * neither, so the block keeps its own price. The words are the page's
 * (`sell.orMore`, `sell.fromMinimum`).
 */
export function payWhatYouWantPrice(
  amounts: { minimum?: string | null; suggested?: string | null },
  words: Pick<SellLabels, 'fromMinimum' | 'orMore'> = SELL_LABELS
): string | undefined {
  const suggested = amounts.suggested?.trim();
  if (suggested) return words.orMore.replace('{suggested}', suggested);
  const minimum = amounts.minimum?.trim();
  if (minimum) return words.fromMinimum.replace('{minimum}', minimum);
  return undefined;
}
const CODE = /^[A-Za-z0-9_-]{1,64}$/;
/** An option's key or value on an item: 1 to 16 letters, digits, - or _. */
export const OPTION_VALUE = /^[A-Za-z0-9_-]{1,16}$/;
/** The most option keys an item carries. */
export const MOST_OPTION_VALUES = 3;
/**
 * An affiliate code as BuildBase makes them: 3 to 32 letters, digits, - or
 * _. The same rule as `isReferralCode` in @levuche/kit (`src/referral.ts`),
 * which reads the code on the page the link leads to: a code kit would
 * refuse must never be put on a link. Change both together.
 */
export const REFERRAL_CODE = /^[A-Za-z0-9_-]{3,32}$/;
const INTERVAL =
  /^(daily|weekly|monthly|quarterly|half_yearly|yearly|(day|week|month|year)_[1-9][0-9]{0,2})$/;

const text = (value: unknown, pattern: RegExp) =>
  typeof value === 'string' && pattern.test(value) ? value : undefined;

const whole = (value: unknown, min: number, max: number) =>
  typeof value === 'number' &&
  Number.isInteger(value) &&
  value >= min &&
  value <= max
    ? value
    : undefined;

const isoTime = (value: unknown) =>
  typeof value === 'string' &&
  value.length <= 40 &&
  /^\d{4}-\d{2}-\d{2}T[\d:.]+(Z|[+-]\d{2}:\d{2})$/.test(value) &&
  !Number.isNaN(Date.parse(value))
    ? value
    : undefined;

/**
 * Option values kept whole or not at all: an object of 1 to 3 keys, each
 * key and value matching OPTION_VALUE. Anything else is dropped, since a
 * half-kept choice would buy the wrong variant.
 */
function optionValues(value: unknown): Record<string, string> | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return undefined;
  }
  const entries = Object.entries(value as Record<string, unknown>);
  if (entries.length === 0 || entries.length > MOST_OPTION_VALUES) {
    return undefined;
  }
  const kept: Record<string, string> = {};
  for (const [key, option] of entries) {
    if (!OPTION_VALUE.test(key) || typeof option !== 'string') return undefined;
    if (!OPTION_VALUE.test(option)) return undefined;
    kept[key] = option;
  }
  return kept;
}

/** Drops the keys that are undefined, so the JSON stays small. */
function compact<T extends object>(value: T): T {
  return Object.fromEntries(
    Object.entries(value).filter(([, v]) => v !== undefined)
  ) as T;
}

/**
 * The reference with only the fields BuildBase takes, each checked, or null
 * when it names nothing that can be sold. Use it on anything read back from
 * a page, since a visitor can change the page.
 */
export function cleanSellRef(value: unknown): SellRef | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  if ('planVersionId' in v) {
    const planVersionId = text(v.planVersionId, ID);
    if (!planVersionId) return null;
    return compact<PlanSell>({
      planVersionId,
      billingInterval: text(v.billingInterval, INTERVAL),
      promotionCode: text(v.promotionCode, CODE),
    });
  }
  if ('creditPackageId' in v) {
    const creditPackageId = text(v.creditPackageId, ID);
    if (!creditPackageId) return null;
    return compact<CreditSell>({
      creditPackageId,
      promotionCode: text(v.promotionCode, CODE),
    });
  }
  const itemId = text(v.itemId, ID);
  const variantId = text(v.variantId, ID);
  const priceId = text(v.priceId, ID);
  if (!itemId || !variantId || !priceId) return null;
  return compact<ItemSell>({
    itemId,
    variantId,
    priceId,
    quantity: whole(v.quantity, 1, 999),
    amount: whole(v.amount, 0, 100_000_000),
    free: v.free === true ? true : undefined,
    recurring: v.recurring === true ? true : undefined,
    slotStart: isoTime(v.slotStart),
    couponCode: text(v.couponCode, CODE),
    optionValues: optionValues(v.optionValues),
  });
}

/**
 * An item a creator's page may sell, each field checked, or null: for a
 * plan or credit pack (Levuche's own catalog) as for anything unusable.
 */
export function cleanItemSell(value: unknown): ItemSell | null {
  const clean = cleanSellRef(value);
  return clean && sellKind(clean) === 'item' ? (clean as ItemSell) : null;
}

/**
 * The item as JSON, for a form's hidden field; '' when it isn't an item a
 * creator's page may sell.
 */
export function sellJson(ref: ItemSell | null | undefined): string {
  const clean = ref ? cleanItemSell(ref) : null;
  return clean ? JSON.stringify(clean) : '';
}

/**
 * Reads an item back: from a form's data in a server action, or from the
 * JSON a block wrote. Null when it's missing, unusable, or a plan or credit
 * pack, which a creator's page never sells.
 */
export function readSell(
  source: FormData | string | null | undefined
): ItemSell | null {
  const raw =
    typeof source === 'string'
      ? source
      : source instanceof FormData
        ? source.get('sell')
        : null;
  if (typeof raw !== 'string' || !raw || raw.length > 2000) return null;
  try {
    return cleanItemSell(JSON.parse(raw));
  } catch {
    return null;
  }
}

/**
 * A link with an affiliate's referral code as `?ref=`, the way BuildBase
 * links carry it. Other query parts and the #anchor stay as they were.
 * A code that isn't 3 to 32 letters, digits, - or _ (`REFERRAL_CODE`)
 * leaves the link as it was.
 */
export function referralHref(href: string, code: string | null | undefined) {
  const ref = code ? text(code, REFERRAL_CODE) : undefined;
  if (!ref) return href;
  // Only the first # starts the anchor; the rest of it is kept whole.
  const at = href.indexOf('#');
  const whole = at < 0 ? href : href.slice(0, at);
  const hash = at < 0 ? '' : href.slice(at);
  const q = whole.indexOf('?');
  const path = q < 0 ? whole : whole.slice(0, q);
  // Last click wins: every older code in the link is replaced.
  const kept = (q < 0 ? '' : whole.slice(q + 1))
    .split('&')
    .filter((part) => part && !/^ref(=|$)/.test(part));
  return `${path}?${[...kept, `ref=${ref}`].join('&')}${hash}`;
}

/**
 * How many digits a currency's minor unit has, by ISO 4217: 2 for USD
 * (cents), 0 for JPY, 3 for KWD. Intl's own count is how amounts are
 * usually shown, and differs for a few (it shows IDR with none), so an
 * amount in minor units is read with this one.
 */
export function minorDigits(currency: string): number {
  const code = currency.trim().toUpperCase();
  if (ZERO_DIGITS.has(code)) return 0;
  if (THREE_DIGITS.has(code)) return 3;
  if (code === 'CLF' || code === 'UYW') return 4;
  return 2;
}

const ZERO_DIGITS = new Set(
  'BIF CLP DJF GNF ISK JPY KMF KRW PYG RWF UGX UYI VND VUV XAF XOF XPF'.split(
    ' '
  )
);
const THREE_DIGITS = new Set('BHD IQD JOD KWD LYD OMR TND'.split(' '));

/**
 * An amount in minor units (cents for USD, yen for JPY) in its currency's
 * own way, with no zeros after a whole amount: "$5", "$2.50", "¥500",
 * "€3". A currency Intl doesn't know shows as the number and its code,
 * never as an error on the screen.
 */
export function minorAmount(minor: number, currency: string, locale?: string) {
  const code = currency.trim().toUpperCase();
  const digits = minorDigits(code);
  const major = minor / 10 ** digits;
  try {
    return new Intl.NumberFormat(locale ?? 'en-US', {
      style: 'currency',
      currency: code,
      minimumFractionDigits: Number.isInteger(major) ? 0 : digits,
      maximumFractionDigits: digits,
    }).format(major);
  } catch {
    return `${minor} ${code}`;
  }
}

/** One amount a tip jar links to: its words ("$5") and its buy page. */
export type TipAmount = {
  label: string;
  /** The buy page for this amount, a path on this site. */
  buyHref?: string | null;
};

/**
 * A tip jar's amounts as links (see TipJar). Each amount is in minor units
 * of the item's `currency`, a code such as "USD" or "JPY" from the product,
 * and links to the item's buy page with the amount added as `?amount=`, in
 * the same minor units, for the buy page to start with. Amounts that aren't
 * whole numbers above 0 are left out, and with no buy page on this site no
 * amount links anywhere.
 */
export function tipAmounts(
  amounts: readonly unknown[],
  {
    currency,
    buyHref,
    locale,
  }: { currency: string; buyHref?: string | null; locale?: string }
): TipAmount[] {
  const path = sameSitePath(buyHref);
  return amounts
    .filter(
      (minor): minor is number =>
        typeof minor === 'number' && Number.isInteger(minor) && minor > 0
    )
    .map((minor) => ({
      label: minorAmount(minor, currency, locale),
      buyHref: path
        ? `${path}${path.includes('?') ? '&' : '?'}amount=${minor}`
        : undefined,
    }));
}
