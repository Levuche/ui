import { Fragment, useId, type ReactNode } from 'react';
import { SiteButton, SiteLinkButton } from '../atoms/button';
import { SiteLink } from '../atoms/link';
import { SiteHeading, SiteText } from '../atoms/text';
import { Thumb } from '../atoms/thumb';
import { Field } from '../molecules/field';
import { RichText } from '../molecules/rich-text';
import { cn } from '../system/cn';
import { filled } from '../system/filled';
import { safeHref, sameSitePath } from '../system/href';
import type { ImageSrc } from '../system/image';
import { usePageWords } from '../system/page-words';
import { WORDS_EN } from '../system/words/en';

/*
 * The two pages a buyer sees between a creator's page and their download,
 * drawn by the app on the creator's own address in the creator's theme:
 * the buy page (`/buy/<section>`) and the order page (`/order/<order>`).
 *
 * Neither runs any script: the buy page is a plain form that posts to the
 * app, and the order page is links. They show what the app gives them and
 * decide nothing: the app reads the item, price and seller, checks the form
 * and picks the state.
 *
 * They aren't blocks a creator adds, so they write no data-block and have
 * no settings or edit marks.
 */

/** The buy page's words: "Sold by {seller}", the terms line, the form. */
export type BuySummaryLabels = typeof WORDS_EN.buySummary;

export const BUY_SUMMARY_LABELS: BuySummaryLabels = WORDS_EN.buySummary;

/** The order page's words: thanks, the download, the receipt line. */
export type OrderSummaryLabels = typeof WORDS_EN.orderSummary;

export const ORDER_SUMMARY_LABELS: OrderSummaryLabels = WORDS_EN.orderSummary;

/**
 * Where a buy stands, as the app decides it: `open` shows the form; the
 * others say why it can't be bought now, with a way back. `busy` is the
 * app's own limit on checkouts at once, with Try again.
 */
export type BuySummaryState =
  'open' | 'sold-out' | 'not-on-sale' | 'not-taking-orders' | 'busy';

export const BUY_SUMMARY_STATES: readonly BuySummaryState[] = [
  'open',
  'sold-out',
  'not-on-sale',
  'not-taking-orders',
  'busy',
];

/**
 * A pay what you want price: the buyer types their own amount in a box
 * that takes the price line's place. Every text is written by the app.
 */
export interface BuyAmount {
  /** The currency in the box's label: "Your price (USD)". */
  currencyLabel: string;
  /** The currency's minor digits, 2 for USD and 0 for JPY: the box's step. */
  decimals: number;
  /** The least a buyer pays, written by the app, as "$5.00". */
  minimumText: string;
  /** The most, when there is one, as "$50.00". */
  maximumText?: string;
  /** The amount the box starts at, as a buyer types it: "10.00". */
  suggested?: string;
  /** What the buyer typed, to draw the form again. */
  value?: string;
}

/**
 * Why the app refused the buyer's amount: under the least, over the most,
 * or not an amount at all (`true` reads as that too).
 */
export type BuyAmountProblem = 'too-low' | 'too-high' | 'not-an-amount';

/** A number box's step for a currency's minor digits: "0.01", or "1". */
export function amountStep(decimals: number): string {
  const digits = Number.isInteger(decimals)
    ? Math.min(Math.max(decimals, 0), 4)
    : 2;
  return digits ? (10 ** -digits).toFixed(digits) : '1';
}

/** Where an order stands: the payment is being confirmed, or it's paid. */
export type OrderSummaryState = 'confirming' | 'paid';

/** Each closed state's words. */
const CLOSED = {
  'sold-out': 'soldOut',
  'not-on-sale': 'notOnSale',
  'not-taking-orders': 'notTakingOrders',
  busy: 'busy',
} as const satisfies Record<
  Exclude<BuySummaryState, 'open'>,
  keyof BuySummaryLabels
>;

/**
 * A sentence with its {words} filled in, where a filling can be a link:
 * fill('Sold by {seller}', { seller: 'Mia' }).
 */
function fill(words: string, values: Record<string, ReactNode>): ReactNode {
  return words.split(/(\{\w+\})/).map((part, i) => {
    const key = /^\{(\w+)\}$/.exec(part)?.[1];
    return (
      <Fragment key={i}>
        {key && Object.hasOwn(values, key) ? values[key] : part}
      </Fragment>
    );
  });
}

/** A policy's name, as a link when there's a page for it. */
function policyLink(href: string | undefined, words: string) {
  return safeHref(href) ? (
    <SiteLink
      href={href}
      className="text-site-link font-semibold underline underline-offset-2"
    >
      {words}
    </SiteLink>
  ) : (
    words
  );
}

/** "← Back to the page", or nothing without a page to go back to. */
function BackLink({ href, children }: { href?: string; children: ReactNode }) {
  const path = safeHref(href);
  if (!path) return null;
  return (
    <SiteLink
      href={path}
      newTab={false}
      className="text-site-link self-start text-sm font-semibold"
    >
      <span aria-hidden="true">← </span>
      {children}
    </SiteLink>
  );
}

/** The product's picture, name, a line about it and who sells it. */
function ProductHead({
  title,
  detail,
  image,
  imageAlt,
  soldBy,
  headingAs,
}: {
  title: ReactNode;
  detail?: ReactNode;
  image?: ImageSrc | null;
  imageAlt: string;
  soldBy: ReactNode;
  headingAs: 'h1' | 'h2' | 'h3' | 'p';
}) {
  return (
    <div className="flex items-start gap-3">
      {image ? (
        <Thumb
          src={image}
          alt={imageAlt}
          ratio="square"
          sizes="64px"
          className="size-16 flex-none"
        />
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <SiteHeading as={headingAs} size="lg">
          {title}
        </SiteHeading>
        {filled(detail) ? (
          <SiteText muted className="text-sm">
            {detail}
          </SiteText>
        ) : null}
        <SiteText muted className="text-sm" data-sold-by="">
          {soldBy}
        </SiteText>
      </div>
    </div>
  );
}

/**
 * The buy page's body: the product, its price as it will be charged,
 * "Sold by {seller}", the line that the buyer agrees to the seller's Terms
 * and Refund policy, the item's refund text, the Privacy link, name and
 * email, the box for buyers in the EU when the app turns it on, the small
 * print, and Continue to payment.
 *
 * It is a plain form that posts to `action` (a path on this site, the
 * page's own address when left out) with `name`, `email` and, with the
 * box, `euConsent=yes`. The app checks them, then sends the buyer on to pay.
 * `values` and `invalid` draw the form again after a check failed. When
 * the item can't be bought, `state` says why and the form isn't shown.
 */
export function BuySummary({
  title,
  detail,
  image,
  imageAlt = '',
  price,
  amount,
  seller,
  termsHref,
  refundHref,
  privacyHref,
  refundText,
  euConsent,
  smallPrint,
  state = 'open',
  action,
  values = {},
  invalid = {},
  backHref,
  retryHref,
  headingAs = 'h1',
  labels,
  className,
}: {
  /** The product's name. */
  title: string;
  detail?: string;
  image?: ImageSrc | null;
  imageAlt?: string;
  /** The price as it will be charged, written by the app, as "$9". */
  price?: string;
  /**
   * Pay what you want: a box for the buyer's own amount, posted as
   * `amount`, in place of the price line. The app checks it.
   */
  amount?: BuyAmount;
  /** The creator, who sells it: "Sold by {seller}". */
  seller: string;
  /** The seller's Terms, Refund policy and Privacy policy. */
  termsHref?: string;
  refundHref?: string;
  privacyHref?: string;
  /** The item's refund text, in the rich text format. */
  refundText?: string;
  /**
   * The words of the box a buyer in the EU ticks to start the download now.
   * No box without them; with them, it must be ticked to continue.
   */
  euConsent?: ReactNode;
  /** Levuche's small print, under the form. */
  smallPrint?: ReactNode;
  state?: BuySummaryState;
  /** Where the form posts, a path on this site such as "/buy/b1". */
  action?: string;
  /** What the buyer typed, to draw the form again. */
  values?: { name?: string; email?: string };
  /** The fields the app's check refused, and why it refused the amount. */
  invalid?: {
    name?: boolean;
    email?: boolean;
    euConsent?: boolean;
    amount?: boolean | BuyAmountProblem;
  };
  /** The creator's page, for Back to the page. */
  backHref?: string;
  /** The buy page again, for Try again when the app is busy. */
  retryHref?: string;
  /** The product name's level: `h1` on a page of its own. */
  headingAs?: 'h1' | 'h2';
  labels?: Partial<BuySummaryLabels>;
  className?: string;
}) {
  const words = usePageWords('buySummary', labels);
  const consentError = useId();
  const formId = useId();
  // A state the page doesn't know reads as not on sale, never as open.
  const closed =
    state === 'open'
      ? null
      : Object.hasOwn(CLOSED, state)
        ? CLOSED[state]
        : 'notOnSale';
  const subHeading = headingAs === 'h1' ? 'h2' : 'h3';
  const head = (
    <ProductHead
      title={title}
      detail={detail}
      image={image}
      imageAlt={imageAlt}
      soldBy={fill(words.soldBy, { seller })}
      headingAs={headingAs}
    />
  );
  if (closed) {
    const retry = state === 'busy' ? sameSitePath(retryHref) : undefined;
    return (
      <section
        data-checkout="buy"
        data-buy-state={state}
        className={cn('text-site-text flex flex-col gap-5', className)}
      >
        {head}
        <p className="m-0 font-semibold">{fill(words[closed], { seller })}</p>
        {retry ? (
          <SiteLinkButton href={retry} newTab={false} fullWidth>
            {words.tryAgain}
          </SiteLinkButton>
        ) : null}
        <BackLink href={backHref}>{words.back}</BackLink>
      </section>
    );
  }
  return (
    <section
      data-checkout="buy"
      data-buy-state="open"
      className={cn('text-site-text flex flex-col gap-5', className)}
    >
      {head}
      {amount ? (
        <AmountBox
          amount={amount}
          problem={invalid.amount}
          form={formId}
          words={words}
        />
      ) : filled(price) ? (
        <p className="m-0 text-2xl font-bold tabular-nums" data-price="">
          {price}
        </p>
      ) : null}
      <SiteText className="text-sm">
        {fill(words.terms, {
          seller,
          terms: policyLink(termsHref, words.termsLink),
          refund: policyLink(refundHref, words.refundLink),
        })}
      </SiteText>
      {filled(refundText) ? (
        <div className="flex flex-col gap-2">
          <SiteHeading as={subHeading} size="sm">
            {words.refund}
          </SiteHeading>
          <RichText text={refundText} className="text-sm" />
        </div>
      ) : null}
      {safeHref(privacyHref) ? (
        <SiteText muted className="text-sm">
          {fill(words.privacy, {
            seller,
            privacy: policyLink(privacyHref, words.privacyLink),
          })}
        </SiteText>
      ) : null}
      <form
        id={formId}
        method="post"
        action={sameSitePath(action)}
        className="flex flex-col gap-4"
      >
        <Field
          label={words.name}
          name="name"
          autoComplete="name"
          required
          maxLength={200}
          defaultValue={values.name}
          error={invalid.name ? words.nameError : undefined}
        />
        <Field
          label={words.email}
          name="email"
          type="email"
          autoComplete="email"
          required
          maxLength={254}
          defaultValue={values.email}
          hint={words.emailHint}
          error={invalid.email ? words.emailError : undefined}
        />
        {filled(euConsent) ? (
          <div className="flex flex-col gap-1">
            <label className="flex items-start gap-2.5 text-sm leading-normal">
              <input
                type="checkbox"
                name="euConsent"
                value="yes"
                required
                aria-invalid={invalid.euConsent || undefined}
                aria-describedby={invalid.euConsent ? consentError : undefined}
                className="accent-site-button m-0 size-5.5 flex-none"
              />
              <span>{euConsent}</span>
            </label>
            {invalid.euConsent ? (
              <p id={consentError} className="m-0 text-sm font-semibold">
                {words.consentError}
              </p>
            ) : null}
          </div>
        ) : null}
        {filled(smallPrint) ? (
          <div className="text-site-text-2 text-xs leading-normal">
            {smallPrint}
          </div>
        ) : null}
        <SiteButton type="submit" size="lg" fullWidth>
          {words.continue}
        </SiteButton>
      </form>
      <BackLink href={backHref}>{words.back}</BackLink>
    </section>
  );
}

/**
 * The buyer's own price, where the price line would be: a labelled number
 * box with the least and the most under it, and what to fix after the
 * app's check. It belongs to the buy form by its id, so it can sit above
 * the terms as the price does.
 */
function AmountBox({
  amount,
  problem,
  form,
  words,
}: {
  amount: BuyAmount;
  problem?: boolean | BuyAmountProblem;
  form: string;
  words: BuySummaryLabels;
}) {
  const minimum = amount.minimumText;
  const maximum = filled(amount.maximumText) ? amount.maximumText : undefined;
  const error = !problem
    ? undefined
    : problem === 'too-low'
      ? fill(words.amountTooLow, { minimum })
      : problem === 'too-high' && maximum
        ? fill(words.amountTooHigh, { maximum })
        : words.amountError;
  return (
    <div data-buy-amount="">
      <Field
        label={fill(words.amount, { currency: amount.currencyLabel })}
        name="amount"
        type="number"
        inputMode={amount.decimals > 0 ? 'decimal' : 'numeric'}
        step={amountStep(amount.decimals)}
        min="0"
        autoComplete="transaction-amount"
        required
        form={form}
        defaultValue={amount.value ?? amount.suggested}
        hint={
          <>
            {fill(words.amountAtLeast, { minimum })}
            {maximum ? (
              <>
                {' '}
                <span aria-hidden="true">·</span>{' '}
                {fill(words.amountUpTo, { maximum })}
              </>
            ) : null}
          </>
        }
        error={error}
      />
    </div>
  );
}

/**
 * The order page's body: thanks (or "Confirming your payment" while the
 * payment isn't confirmed yet), the product and "Sold by {seller}", a
 * download link for each file once it's paid, the receipt line, and the
 * consent line when the buyer ticked the EU box.
 *
 * It runs no script: while it's `confirming` the app's page refreshes
 * itself (a Refresh header) until the order is paid.
 */
export function OrderSummary({
  title,
  image,
  imageAlt = '',
  price,
  seller,
  state = 'paid',
  downloads = [],
  consentLine,
  backHref,
  headingAs = 'h1',
  labels,
  className,
}: {
  /** The product's name. */
  title: string;
  image?: ImageSrc | null;
  imageAlt?: string;
  /** What the buyer paid, written by the app, as "$9". */
  price?: string;
  /** The creator, who sold it. */
  seller: string;
  state?: OrderSummaryState;
  /** Each file the buyer gets: its name and its download address. */
  downloads?: { name: string; href: string }[];
  /** What the buyer agreed to with the EU box, when they ticked it. */
  consentLine?: ReactNode;
  /** The creator's page, for Back to the page. */
  backHref?: string;
  /** The page heading's level: `h1` on a page of its own. */
  headingAs?: 'h1' | 'h2';
  labels?: Partial<OrderSummaryLabels>;
  className?: string;
}) {
  const words = usePageWords('orderSummary', labels);
  const paid = state === 'paid';
  const files = paid
    ? downloads.filter((file) => filled(file.name) && safeHref(file.href))
    : [];
  return (
    <section
      data-checkout="order"
      data-order-state={paid ? 'paid' : 'confirming'}
      className={cn('text-site-text flex flex-col gap-5', className)}
    >
      <div className="flex flex-col gap-1">
        <SiteHeading as={headingAs} size="lg">
          {paid ? words.thanks : words.confirming}
        </SiteHeading>
        {paid ? null : (
          <SiteText muted className="text-sm">
            {words.confirmingHint}
          </SiteText>
        )}
      </div>
      <div className="flex items-start gap-3">
        {image ? (
          <Thumb
            src={image}
            alt={imageAlt}
            ratio="square"
            sizes="64px"
            className="size-16 flex-none"
          />
        ) : null}
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="m-0 font-bold">{title}</p>
          <SiteText muted className="text-sm" data-sold-by="">
            {fill(words.soldBy, { seller })}
          </SiteText>
          {filled(price) ? (
            <p className="m-0 text-sm font-semibold tabular-nums">{price}</p>
          ) : null}
        </div>
      </div>
      {files.length > 0 ? (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {files.map((file, i) => (
            <li key={i}>
              <SiteLinkButton
                href={file.href}
                newTab={false}
                fullWidth
                action="download"
              >
                {fill(words.download, { name: file.name })}
              </SiteLinkButton>
            </li>
          ))}
        </ul>
      ) : null}
      {paid ? (
        <SiteText muted className="text-sm">
          {words.receipt}
        </SiteText>
      ) : null}
      {filled(consentLine) ? (
        <SiteText muted className="text-sm" data-consent-line="">
          {consentLine}
        </SiteText>
      ) : null}
      <BackLink href={backHref}>{words.back}</BackLink>
    </section>
  );
}
