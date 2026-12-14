import { cn } from '../system/cn';
import { usePageLocale } from '../system/page-words';
import { minorDigits } from '../system/sell';

/*
 * What a sale splits into, for the creator: what the buyer pays, Levuche's
 * fee, Stripe's card fee (an estimate) and what the creator gets. It shows
 * numbers it is given and works nothing out: the split comes from kit's
 * `feeSplit` (integer minor units, from the one fee rule in Buildbase), so
 * every screen that shows it shows the same numbers. No fee or price is
 * written here.
 *
 * It is the creator's, never a buyer's: the sale card, Start selling, the
 * publish summary and See what buyers see in the app, and levuche.com/fees.
 * So it takes the colours of what it sits in and names no site colour.
 */

/** A sale's four lines in minor units (cents for USD), as `feeSplit` gives them. */
export type SaleSplitAmounts = {
  /** The sale's currency, as "usd". */
  currency: string;
  /** A free claim: no fee, nothing to split. */
  free: boolean;
  buyerPays: number;
  /** Levuche's fee. */
  fee: number;
  /** Stripe's card fee, an estimate. */
  stripeFee: number;
  /** What the creator gets, an estimate. */
  creatorGets: number;
};

/** The words of the four lines, and of a free claim. */
export type SaleSplitLabels = {
  buyerPays: string;
  /** The app may add the rule, as "Levuche fee (5%)", from the fee rule. */
  fee: string;
  stripeFee: string;
  creatorGets: string;
  free: string;
};

/**
 * The creator's words, in English: the app is in English. They match
 * kit's FEE_SPLIT_LABELS; the app passes its own from its selling words.
 */
export const SALE_SPLIT_LABELS: SaleSplitLabels = {
  buyerPays: 'Buyer pays',
  fee: 'Levuche fee',
  stripeFee: 'Stripe’s card fee, about',
  creatorGets: 'You get about',
  free: 'Free. No fee.',
};

/**
 * An amount in minor units in its currency's own way ("$8.91", "¥500").
 * A currency Intl doesn't know shows as the number and its code, never
 * as an error on the screen.
 */
function money(minor: number, currency: string, locale?: string) {
  const code = currency.toUpperCase();
  try {
    const digits = minorDigits(code);
    return new Intl.NumberFormat(locale ?? 'en-US', {
      style: 'currency',
      currency: code,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(minor / 10 ** digits);
  } catch {
    return `${minor} ${code}`;
  }
}

/**
 * A sale's split as four lines: Buyer pays, Levuche fee, Stripe's card fee
 * (about) and You get about, the last one bold. The two fees read as taken
 * off ("−$0.50"). A free claim shows one line, "Free. No fee."
 */
export function SaleSplit({
  split,
  labels,
  locale: localeProp,
  format,
  className,
}: {
  /** kit's `feeSplit(...)`, unchanged. */
  split: SaleSplitAmounts;
  labels?: Partial<SaleSplitLabels>;
  /** How numbers are written; the page's language when left out. */
  locale?: string;
  /** Writes an amount, to use the app's own money format (kit's formatPrice). */
  format?: (minor: number, currency: string) => string;
  className?: string;
}) {
  const words = { ...SALE_SPLIT_LABELS, ...labels };
  const locale = usePageLocale(localeProp);
  const show = (minor: number) =>
    format
      ? format(minor, split.currency)
      : money(minor, split.currency, locale);
  if (split.free) {
    return (
      <p data-sale-split="free" className={cn('m-0 font-bold', className)}>
        {words.free}
      </p>
    );
  }
  const lines = [
    { key: 'buyerPays', label: words.buyerPays, value: show(split.buyerPays) },
    { key: 'fee', label: words.fee, value: `−${show(split.fee)}` },
    {
      key: 'stripeFee',
      label: words.stripeFee,
      value: `−${show(split.stripeFee)}`,
    },
  ];
  return (
    <dl
      data-sale-split=""
      className={cn('m-0 flex flex-col gap-1 tabular-nums', className)}
    >
      {lines.map((line) => (
        <div
          key={line.key}
          data-line={line.key}
          className="flex flex-wrap items-baseline justify-between gap-x-4"
        >
          <dt>{line.label}</dt>
          <dd className="m-0 whitespace-nowrap">{line.value}</dd>
        </div>
      ))}
      <div
        data-line="creatorGets"
        className="mt-1 flex flex-wrap items-baseline justify-between gap-x-4 border-t border-current/25 pt-2 font-bold"
      >
        <dt>{words.creatorGets}</dt>
        <dd className="m-0 whitespace-nowrap">{show(split.creatorGets)}</dd>
      </div>
    </dl>
  );
}
