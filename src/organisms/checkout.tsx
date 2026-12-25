import { Fragment, useId, type ReactNode } from 'react';
import { SiteButton, SiteLinkButton } from '../atoms/button';
import {
  CalendarIcon,
  ClockIcon,
  GlobeIcon,
  MapPinIcon,
  TicketIcon,
} from '../atoms/icons';
import { SiteLink } from '../atoms/link';
import { SiteHeading, SiteText } from '../atoms/text';
import { Thumb } from '../atoms/thumb';
import {
  BuyChoicesField,
  BuyQuantityField,
  type BuyChoices,
  type BuyQuantity,
} from '../molecules/buy-choices';
import {
  BuyAxesField,
  BuyDepositLine,
  BuyQuestionsField,
  BuyShippingFields,
  cleanBuyCountries,
  type BuyAxis,
  type BuyCountry,
  type BuyDeposit,
  type BuyDetailsLabels,
  type BuyQuestion,
  type BuyShipping,
} from '../molecules/buy-details';
import { AddToCalendar } from '../molecules/add-to-calendar';
import { Field } from '../molecules/field';
import {
  OrderAnswers,
  OrderBalanceForm,
  OrderNote,
  OrderShipping,
  cleanOrderItems,
  cleanShipments,
  type OrderAnswer,
  type OrderBalance,
  type OrderDetailsLabels,
  type OrderItem,
  type OrderShipment,
  type OrderShipsTo,
} from '../molecules/order-details';
import { RichText } from '../molecules/rich-text';
import { eventSpan, eventWhen, spanInZone } from '../system/calendar';
import { cn } from '../system/cn';
import { filled } from '../system/filled';
import { safeHref, sameSitePath } from '../system/href';
import type { ImageSrc } from '../system/image';
import { usePageLocale, usePageWords } from '../system/page-words';
import { WORDS_EN } from '../system/words/en';
import { isTimeZone } from '../system/calendar';
import { buyZone, zoneCity } from './buy-times';
import { policyDate } from './policy';
import { qrEncode, qrLevelFor, qrSvg } from './qr-code';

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
 * app's own limit on checkouts at once, with Try again. `not-sold-here`
 * is a buyer the seller can't sell to where they are (the app's list of
 * countries), said without naming a reason. `no-times` is a booking with
 * no free time left to pick, and `ended` is a booking or event whose time
 * has passed (ui#194).
 */
export type BuySummaryState =
  | 'open'
  | 'sold-out'
  | 'not-on-sale'
  | 'not-taking-orders'
  | 'busy'
  | 'not-sold-here'
  | 'no-times'
  | 'ended';

export const BUY_SUMMARY_STATES: readonly BuySummaryState[] = [
  'open',
  'sold-out',
  'not-on-sale',
  'not-taking-orders',
  'busy',
  'not-sold-here',
  'no-times',
  'ended',
];

/** The buy page for a price (`pay`) or for a free item (`claim`). */
export type BuyMode = 'pay' | 'claim';

/**
 * Whether tax is in the price (`included`) or added before paying
 * (`added`), in the page's words. The app's own `taxNote` wins over both.
 */
export type BuyTax = 'included' | 'added';

/**
 * The time a buyer picked for a booking (ui#194): its start and end in
 * UTC, the zone to show it in, the creator's zone (their time shows too
 * when their clock reads differently), and the address to pick again.
 */
export interface BuyBooking {
  start: string;
  end: string;
  /** The zone the buyer sees times in, an IANA name. */
  zone: string;
  creatorZone?: string;
  /** The buy page's times again, for Change time: a path on this site. */
  changeHref?: string;
}

/** The booked time in a zone, as "Tue, Mar 10, 10:00 – 10:30 AM". */
function bookingRange(
  start: number,
  end: number,
  zone: string,
  locale: string | undefined,
  long: boolean
): string {
  const format = new Intl.DateTimeFormat(locale, {
    timeZone: zone,
    weekday: long ? 'long' : 'short',
    month: long ? 'long' : 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
  return format.formatRange(start, end);
}

/**
 * The picked time under the price: when, the creator's time when their
 * clock reads differently, how long, and Change time. Nothing for a time
 * that isn't one.
 */
function BookingTime({
  booking,
  words,
  locale,
  heading,
}: {
  booking: BuyBooking;
  words: BuySummaryLabels;
  locale?: string;
  heading: 'h2' | 'h3';
}) {
  const start = Date.parse(booking.start);
  const end = Date.parse(booking.end);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start)
    return null;
  const zone = buyZone(booking.zone);
  const creator = isTimeZone(booking.creatorZone)
    ? booking.creatorZone
    : undefined;
  const shown = bookingRange(start, end, zone, locale, true);
  const theirs = creator
    ? bookingRange(start, end, creator, locale, false)
    : undefined;
  const differs =
    theirs !== undefined &&
    bookingRange(start, end, zone, locale, false) !== theirs;
  const minutes = Math.round((end - start) / 60_000);
  const change = sameSitePath(booking.changeHref);
  return (
    <div className="flex flex-col gap-1" data-booking="">
      <SiteHeading as={heading} size="sm">
        {words.time}
      </SiteHeading>
      <SiteText className="font-semibold">
        <time dateTime={new Date(start).toISOString()}>{shown}</time>
      </SiteText>
      {differs ? (
        <SiteText muted className="text-sm" data-creator-time="">
          {fill(words.creatorTime, { time: theirs, zone: zoneCity(creator!) })}
        </SiteText>
      ) : null}
      <SiteText muted className="text-sm" data-length="">
        {fill(words.minutes, { n: minutes })}
      </SiteText>
      {change ? (
        <SiteLink
          href={change}
          newTab={false}
          className="text-site-link inline-flex min-h-11 items-center self-start text-sm font-semibold"
        >
          {words.changeTime}
        </SiteLink>
      ) : null}
    </div>
  );
}

/** One more policy for the buyer, such as Levuche's Privacy notice. */
export interface BuyPolicyLink {
  /** Its name, as the link's words: "Levuche Privacy notice". */
  label: string;
  /** Its page, a path on this site or a full address. */
  href: string;
}

/** The longest refund window drawn, in days; more reads as a mistake. */
const MOST_REFUND_DAYS = 3650;

/**
 * The event a ticket is for, as the app reads it from the event product:
 * its times as the event card takes them, and where it happens.
 */
export interface BuyEvent {
  /** When it starts: "2027-03-15T19:00", read in `timeZone`. */
  start: string;
  end?: string;
  /** Where it happens, as an IANA name such as "Europe/London". */
  timeZone?: string;
  /** It happens online: "Online" in place of a venue. */
  online?: boolean;
  venue?: string;
  city?: string;
  /**
   * The buyer's zone, when the app knows it from the request. For an online
   * event whose clock there differs, the buyer's time shows too.
   */
  buyerTimeZone?: string;
}

/** The most "N left" says: more reads as a mistake. */
const MOST_LEFT = 99_999;

/**
 * How many are left, as the app counts them, when it's a whole number from
 * 1 to 99,999; otherwise nothing is said (none left is the `sold-out` state).
 */
export function leftCount(left: unknown): number | undefined {
  return typeof left === 'number' &&
    Number.isInteger(left) &&
    left >= 1 &&
    left <= MOST_LEFT
    ? left
    : undefined;
}

/** A refund window worth saying: a whole number of days, 1 to 3650. */
export function refundWindow(days: unknown): number | undefined {
  return typeof days === 'number' &&
    Number.isInteger(days) &&
    days >= 1 &&
    days <= MOST_REFUND_DAYS
    ? days
    : undefined;
}

/**
 * The item's refund text cut to its first paragraph, and whether more
 * was left out. Rich text keeps its paragraphs apart with a blank line,
 * so the cut never splits a bold or a link.
 */
export function shortRefund(text: string): { short: string; cut: boolean } {
  const parts = text
    .trim()
    .split(/\n[ \t]*\n/)
    .map((part) => part.trim())
    .filter(Boolean);
  return { short: parts[0] ?? '', cut: parts.length > 1 };
}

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
  /** The least, as a buyer types it ("5.00"): the box's `min`. */
  min?: string;
  /** The most, when there is one, as a buyer types it: the box's `max`. */
  max?: string;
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

/**
 * Where an order stands: the payment is being confirmed, it's paid, or it
 * was refunded. A service also goes through `requested` (the seller has
 * the request), `in-progress`, `late` (past the day it was due) and
 * `delivered` (ui#204). `check-email` follows a free claim: the link to the
 * item went to the buyer's email, and the page shows nothing to download.
 */
export type OrderSummaryState =
  | 'confirming'
  | 'paid'
  | 'requested'
  | 'in-progress'
  | 'late'
  | 'delivered'
  | 'refunded'
  | 'check-email'
  | 'cancelled';

/**
 * Every state the order page draws, in the order a buyer meets them.
 * `cancelled` is a booking or ticket called off with no money back (a free
 * one, or past its refund window); called off with money back is
 * `refunded`.
 */
export const ORDER_SUMMARY_STATES: readonly OrderSummaryState[] = [
  'confirming',
  'paid',
  'requested',
  'in-progress',
  'late',
  'delivered',
  'refunded',
  'check-email',
  'cancelled',
];

/** The states that show what the buyer has so far, with the receipt line. */
const HAS_ITEMS: readonly OrderSummaryState[] = [
  'paid',
  'in-progress',
  'late',
  'delivered',
];

/** The heading and line under it for each state past paid. */
const SERVICE_STATE = {
  requested: ['requested', 'requestedHint'],
  'in-progress': ['inProgress', 'inProgressHint'],
  late: ['late', 'lateHint'],
  delivered: ['delivered', 'deliveredHint'],
} as const;

/**
 * When and where a booking or an event happens, as the order page shows it:
 * the buy page's event, with the link to join an online one and whether
 * it's over. The app reads all of it from the order.
 */
export interface OrderWhen extends BuyEvent {
  /**
   * The meeting or stream link, given only to a buyer who paid; shown as
   * Join online until it's over.
   */
  joinHref?: string;
  /** It already happened: nothing to join, add, move or cancel. */
  over?: boolean;
}

/** A booked call or session on the order page (ui#195). */
export interface OrderBooking extends OrderWhen {
  /** How long, written by the app: "45 minutes". */
  length?: string;
  /** It was moved: "Moved to a new time." above the time. */
  moved?: boolean;
  /** The page to pick a new time, a path on this site. */
  moveHref?: string;
  /** The page to cancel, a path on this site. */
  cancelHref?: string;
  /**
   * The creator's rule for moving and cancelling, written by the app:
   * "Free to move or cancel until 24 hours before."
   */
  rule?: string;
}

/** An event ticket on the order page (ui#198). */
export interface OrderTicket extends OrderWhen {
  /** The tier, as "Standard". */
  tier?: string;
  /** How many tickets, 1 to 999. */
  quantity?: number;
  /**
   * The code a door scanner reads: drawn as a QR code at least 200 px wide,
   * with the code in text under it. Letters, digits, `-`, `_`, `.`, `:`
   * and `/`, up to 200 of them.
   */
  code?: string;
}

/** A ticket code worth drawing, or nothing. */
export function ticketCode(code: unknown): string | undefined {
  return typeof code === 'string' && /^[\w.:/-]{1,200}$/.test(code.trim())
    ? code.trim()
    : undefined;
}

/**
 * A file the order gives: a button in a small form that posts to the page
 * itself, so the app makes the download address only when it's pressed.
 * `fields` go in the form as hidden inputs (such as the file's id).
 */
export interface OrderFile {
  kind: 'file';
  /** The file's name, as "Weeknight dinners.pdf". */
  name: string;
  /** Its size, written by the app, as "12 MB". */
  size?: string;
  /** The version it belongs to, as "2.1". Files group by version. */
  version?: string;
  /** When that version came out, as an ISO date: newest shows first. */
  versionDate?: string;
  /** What's in it or what changed, as rich text. */
  notes?: string;
  /** Where the form goes: a path on this same site. */
  action: string;
  /** Hidden inputs the form sends. */
  fields?: Readonly<Record<string, string>>;
  /** `post` (the default), or `get` for an app that serves files by link. */
  method?: 'post' | 'get';
}

/** A private link the order gives, such as a course or a community. */
export interface OrderLinkDelivery {
  kind: 'link';
  title: string;
  href: string;
}

/** A licence key, shown as text the buyer can select and copy. */
export interface OrderKey {
  kind: 'key';
  /** What the key is for; "Your key" when there's none. */
  title?: string;
  key: string;
  /** How many places it works, written by the app, as "Works on 3 devices". */
  activations?: string;
}

/** A message from the seller, as rich text. */
export interface OrderMessage {
  kind: 'message';
  title?: string;
  text: string;
}

/** Something the buyer gets with the order. */
export type OrderDelivery =
  OrderFile | OrderLinkDelivery | OrderKey | OrderMessage;

/** A version's files, with the version's name and date. */
export interface OrderFileGroup {
  version?: string;
  /** The newest date among its files, as given. */
  versionDate?: string;
  files: OrderFile[];
}

const FIELD_NAME = /^[\w.-]{1,64}$/;

/**
 * The deliveries a buyer can use, in the order given: a file needs a name
 * and a path on this site, a link a title and a safe address, a key the
 * key, and a message its text. Anything else is left out.
 */
export function cleanDeliveries(deliveries: unknown): OrderDelivery[] {
  if (!Array.isArray(deliveries)) return [];
  return deliveries.filter((item): item is OrderDelivery => {
    if (!item || typeof item !== 'object') return false;
    const d = item as Partial<Record<string, unknown>>;
    switch (d.kind) {
      case 'file':
        return filled(d.name as string) && !!sameSitePath(d.action as string);
      case 'link':
        return filled(d.title as string) && !!safeHref(d.href as string);
      case 'key':
        return filled(d.key as string);
      case 'message':
        return filled(d.text as string);
      default:
        return false;
    }
  });
}

/** An ISO date's time, or NaN when it isn't one. */
const dateTime = (date: string | undefined) =>
  filled(date) ? new Date(date).getTime() : NaN;

/**
 * Files grouped by version, the newest version first: by `versionDate`,
 * and versions with no date after those with one, in the order given.
 * Files with no version make one group of their own.
 */
export function orderFileGroups(files: readonly OrderFile[]): OrderFileGroup[] {
  const groups: OrderFileGroup[] = [];
  for (const file of files) {
    const version = filled(file.version) ? file.version.trim() : undefined;
    let group = groups.find((g) => g.version === version);
    if (!group) {
      group = { version, files: [] };
      groups.push(group);
    }
    group.files.push(file);
    if (dateTime(file.versionDate) > (dateTime(group.versionDate) || -Infinity))
      group.versionDate = file.versionDate;
  }
  return groups
    .map((group, order) => ({ group, order }))
    .sort((a, b) => {
      const at = dateTime(a.group.versionDate);
      const bt = dateTime(b.group.versionDate);
      if (Number.isNaN(at) !== Number.isNaN(bt))
        return Number.isNaN(at) ? 1 : -1;
      if (!Number.isNaN(at) && at !== bt) return bt - at;
      return a.order - b.order;
    })
    .map(({ group }) => group);
}

/** Downloads left as a whole number of 0 or more, or undefined. */
export function downloadsLeftCount(left: unknown): number | undefined {
  return typeof left === 'number' && Number.isInteger(left) && left >= 0
    ? left
    : undefined;
}

/** Each closed state's words. */
const CLOSED = {
  'sold-out': 'soldOut',
  'not-on-sale': 'notOnSale',
  'not-taking-orders': 'notTakingOrders',
  busy: 'busy',
  'not-sold-here': 'notSoldHere',
  'no-times': 'noTimes',
  ended: 'ended',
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

/**
 * More policies in a row, each a link, named for a screen reader as one
 * list. Nothing when none has both a name and a safe address.
 */
function PolicyLinks({
  policies,
  label,
}: {
  policies: readonly BuyPolicyLink[];
  label: string;
}) {
  const links = (Array.isArray(policies) ? policies : []).filter(
    (policy) => filled(policy?.label) && safeHref(policy.href)
  );
  if (links.length === 0) return null;
  return (
    <nav aria-label={label} data-policies="">
      <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-sm">
        {links.map((policy, i) => (
          <li key={i}>{policyLink(policy.href, policy.label)}</li>
        ))}
      </ul>
    </nav>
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
 * The buy page's body: the product, its price as it will be charged and
 * whether tax is in it, "Sold by {seller}", the line that the buyer agrees
 * to the seller's Terms and Refund policy, the refund window and the
 * item's refund text (its first paragraph, with a link to the whole
 * policy), the Privacy link and any more policies, name and email, the box
 * for buyers in the EU when the app turns it on, the small print, and
 * Continue to payment.
 *
 * It is a plain form that posts to `action` (a path on this site, the
 * page's own address when left out) with `name`, `email` and, with the
 * box, `euConsent=yes`; with `choices` and `quantity`, also `variant` and
 * `quantity`, drawn first in the form; with `axes`, `option.<name>`; with
 * `questions`, `q.<key>`; with `country` and `shipping`, those two, and
 * an Update button that posts `refresh=1` for the app to draw again. The app
 * checks them, then sends the buyer on to pay.
 * `values` and `invalid` draw the form again after a check failed. When
 * the item can't be bought, `state` says why and the form isn't shown.
 *
 * `mode: 'claim'` is the same page for a free item, such as a lead
 * magnet's: "Free" in place of the price, the terms line without a refund
 * policy, "We'll send it here" under the email box and Get it free. With
 * `honeypot` it adds a box no person sees or reaches (a bot fills it in,
 * and the app drops that claim). `newsConsent` adds an unticked box to
 * get the seller's news, posted as `newsConsent=yes`, in either mode.
 */
export function BuySummary({
  title,
  detail,
  image,
  imageAlt = '',
  price,
  amount,
  choices,
  quantity,
  axes,
  questions,
  deposit,
  deliveryLine,
  country,
  shipping,
  event,
  left,
  tax,
  taxNote,
  seller,
  termsHref,
  refundHref,
  privacyHref,
  policies = [],
  refundText,
  refundWindowDays,
  euConsent,
  newsConsent,
  smallPrint,
  mode = 'pay',
  honeypot,
  booking,
  locale,
  state = 'open',
  action,
  values = {},
  invalid = {},
  backHref,
  retryHref,
  headingAs = 'h1',
  labels,
  detailLabels,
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
  /**
   * A pick-one list at the top of the form (a tier, a package), posted
   * as `variant`. Each choice's price is written by the app.
   */
  choices?: BuyChoices;
  /** How many, a number box posted as `quantity`, under the choices. */
  quantity?: BuyQuantity;
  /**
   * A product's options (Size, Colour, up to 3) as radio groups, each
   * posted as `option.<name>`. Sold out values are turned off.
   */
  axes?: readonly BuyAxis[];
  /**
   * The seller's questions (up to 5), each a field posted as `q.<key>`,
   * after the buyer's name and email.
   */
  questions?: readonly BuyQuestion[];
  /** A deposit: "Pay {now} now and {later} when it's delivered." */
  deposit?: BuyDeposit;
  /** When it arrives, in the app's words: "Delivered within 5 days". */
  deliveryLine?: string;
  /**
   * Where it ships, a list posted as `country`, with an Update button
   * that posts `refresh=1` so the app can draw the shipping again.
   */
  country?: BuyCountry;
  /**
   * The ways to ship for the picked country, posted as `shipping`; with
   * `none`, "{seller} doesn't ship to {country}" and no Continue.
   */
  shipping?: BuyShipping;
  /**
   * The event a ticket is for: its date and time where it happens (and
   * where the buyer is, for an online event), and its place or "Online".
   * Shown under the product, also when the page is closed.
   */
  event?: BuyEvent;
  /** How many are left, as the app counts them: "{n} left". */
  left?: number;
  /** Whether tax is in the price or added before paying, in page words. */
  tax?: BuyTax;
  /**
   * The tax line as the app writes it ("Includes $1.20 GST"), under the
   * price. Wins over `tax`.
   */
  taxNote?: string;
  /** The creator, who sells it: "Sold by {seller}". */
  seller: string;
  /** The seller's Terms, Refund policy and Privacy policy. */
  termsHref?: string;
  refundHref?: string;
  privacyHref?: string;
  /**
   * More policies, linked in a row under the Privacy line: Levuche's own
   * Privacy notice, the seller's Shipping policy. Unsafe or blank ones
   * are left out.
   */
  policies?: readonly BuyPolicyLink[];
  /**
   * The item's refund text, in the rich text format. With `refundHref`,
   * only its first paragraph shows, with a link to the whole policy.
   */
  refundText?: string;
  /**
   * How many days after buying a refund can be asked for, said above the
   * refund text. Only a whole number from 1 to 3650 is drawn.
   */
  refundWindowDays?: number;
  /**
   * The words of the box a buyer in the EU ticks to start the download now.
   * No box without them; with them, it must be ticked to continue.
   */
  euConsent?: ReactNode;
  /**
   * An unticked box to get the seller's news, posted as `newsConsent=yes`:
   * `true` for the page's words ("Send me news from {seller}."), or your
   * own. None when left out.
   */
  newsConsent?: boolean | ReactNode;
  /** Levuche's small print, under the form. */
  smallPrint?: ReactNode;
  /** `pay` for a price, `claim` for a free item (see above). */
  mode?: BuyMode;
  /**
   * The name of a box only a bot fills in, such as "website". It is
   * hidden from sight and from screen readers, and Tab skips it.
   */
  honeypot?: string;
  /**
   * A booking's picked time, shown under the price and sent with the form
   * as `slot` (its start in UTC). With places for more than one, pass
   * `quantity` too.
   */
  booking?: BuyBooking;
  /** The locale to write dates, times and numbers in; the page’s language when left out. */
  locale?: string;
  state?: BuySummaryState;
  /** Where the form posts, a path on this site such as "/buy/b1". */
  action?: string;
  /** What the buyer typed, to draw the form again. */
  values?: {
    name?: string;
    email?: string;
    /** The answers to `questions`, by key. */
    answers?: Readonly<Record<string, string>>;
  };
  /** The fields the app's check refused, and why it refused the amount. */
  invalid?: {
    name?: boolean;
    email?: boolean;
    euConsent?: boolean;
    amount?: boolean | BuyAmountProblem;
    /** Nothing picked in `choices`, or a choice the app can't sell. */
    variant?: boolean;
    /** A quantity outside what the app sells at once. */
    quantity?: boolean;
    /** The `axes` names left unpicked or refused. */
    options?: Readonly<Record<string, boolean>>;
    /** The `questions` keys left unanswered or refused. */
    answers?: Readonly<Record<string, boolean>>;
    country?: boolean;
    shipping?: boolean;
  };
  /** The creator's page, for Back to the page. */
  backHref?: string;
  /** The buy page again, for Try again when the app is busy. */
  retryHref?: string;
  /** The product name's level: `h1` on a page of its own. */
  headingAs?: 'h1' | 'h2';
  labels?: Partial<BuySummaryLabels>;
  /** Words for questions, deposits, options and shipping. */
  detailLabels?: Partial<BuyDetailsLabels>;
  className?: string;
}) {
  const words = usePageWords('buySummary', labels);
  const optionWords = usePageWords('buyOptions');
  const noShipping =
    shipping?.none === true &&
    cleanBuyCountries(country?.options).some(
      (c) => c.code === country?.selected
    );
  const shownLocale = usePageLocale(locale);
  const leftNow = leftCount(left);
  const consentError = useId();
  const formId = useId();
  // A state the page doesn't know reads as not on sale, never as open.
  const closed =
    state === 'open'
      ? null
      : Object.hasOwn(CLOSED, state)
        ? CLOSED[state]
        : 'notOnSale';
  const claim = mode === 'claim';
  // Never one of the form's own names, which a person fills in.
  const trap =
    filled(honeypot) &&
    FIELD_NAME.test(honeypot) &&
    !['name', 'email', 'amount', 'euConsent', 'newsConsent'].includes(honeypot)
      ? honeypot
      : null;
  const news =
    newsConsent === true
      ? fill(words.newsConsent, { seller })
      : filled(newsConsent)
        ? newsConsent
        : null;
  const subHeading = headingAs === 'h1' ? 'h2' : 'h3';
  const taxLine = filled(taxNote)
    ? taxNote
    : tax === 'included'
      ? words.taxIncluded
      : tax === 'added'
        ? words.taxAdded
        : undefined;
  // A free item has nothing to refund.
  const days = claim ? undefined : refundWindow(refundWindowDays);
  // Never cut the refund text without a link to read all of it.
  const refund =
    claim || !filled(refundText)
      ? { short: '', cut: false }
      : safeHref(refundHref)
        ? shortRefund(refundText)
        : { short: refundText, cut: false };
  const head = (
    <>
      <ProductHead
        title={title}
        detail={detail}
        image={image}
        imageAlt={imageAlt}
        soldBy={fill(words.soldBy, { seller })}
        headingAs={headingAs}
      />
      {event ? (
        <EventFacts event={event} words={words} locale={shownLocale} />
      ) : null}
    </>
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
      data-buy-mode={mode === 'claim' ? 'claim' : 'pay'}
      className={cn('text-site-text flex flex-col gap-5', className)}
    >
      {head}
      {claim ? (
        <p className="m-0 text-2xl font-bold" data-price="">
          {words.free}
        </p>
      ) : amount ? (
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
      {leftNow ? (
        <p className="m-0 text-sm font-semibold" data-buy-left="">
          {fill(words.left, {
            n: new Intl.NumberFormat(shownLocale).format(leftNow),
          })}
        </p>
      ) : null}
      {!claim && taxLine && (amount || filled(price)) ? (
        <SiteText muted className="-mt-3 text-sm" data-tax-note="">
          {taxLine}
        </SiteText>
      ) : null}
      {booking ? (
        <BookingTime
          booking={booking}
          words={words}
          locale={shownLocale}
          heading={subHeading}
        />
      ) : null}
      {deposit ? (
        <BuyDepositLine
          deposit={deposit}
          labels={detailLabels}
          className="text-sm"
        />
      ) : null}
      {filled(deliveryLine) ? (
        <SiteText className="text-sm" data-delivery-line="">
          {deliveryLine}
        </SiteText>
      ) : null}
      <SiteText className="text-sm">
        {fill(claim ? words.claimTerms : words.terms, {
          seller,
          terms: policyLink(termsHref, words.termsLink),
          refund: policyLink(refundHref, words.refundLink),
        })}
      </SiteText>
      {days || refund.short ? (
        <div className="flex flex-col gap-2" data-refund="">
          <SiteHeading as={subHeading} size="sm">
            {words.refund}
          </SiteHeading>
          {days ? (
            <SiteText className="text-sm font-semibold" data-refund-window="">
              {fill(days === 1 ? words.refundWindowOne : words.refundWindow, {
                days,
              })}
            </SiteText>
          ) : null}
          {refund.short ? (
            <RichText text={refund.short} className="text-sm" />
          ) : null}
          {refund.cut ? (
            <SiteText className="text-sm" data-refund-more="">
              {fill(words.refundMore, {
                refund: policyLink(refundHref, words.refundLink),
              })}
            </SiteText>
          ) : null}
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
      <PolicyLinks policies={policies} label={words.policies} />
      <form
        id={formId}
        method="post"
        action={sameSitePath(action)}
        className="flex flex-col gap-4"
      >
        {booking && Number.isFinite(Date.parse(booking.start)) ? (
          <input
            type="hidden"
            name="slot"
            value={new Date(Date.parse(booking.start)).toISOString()}
          />
        ) : null}
        {choices ? (
          <BuyChoicesField choices={choices} invalid={invalid.variant} />
        ) : null}
        {axes ? (
          <BuyAxesField
            axes={axes}
            invalid={invalid.options}
            soldOutLabel={optionWords.soldOut}
            errorLabel={optionWords.chooseError}
          />
        ) : null}
        {quantity ? (
          <BuyQuantityField quantity={quantity} invalid={invalid.quantity} />
        ) : null}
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
          hint={claim ? words.claimEmailHint : words.emailHint}
          error={invalid.email ? words.emailError : undefined}
        />
        {questions ? (
          <BuyQuestionsField
            questions={questions}
            values={values.answers}
            invalid={invalid.answers}
            seller={seller}
            labels={detailLabels}
          />
        ) : null}
        {country || shipping ? (
          <BuyShippingFields
            country={country}
            shipping={shipping}
            seller={seller}
            invalid={{ country: invalid.country, shipping: invalid.shipping }}
            labels={detailLabels}
          />
        ) : null}
        {trap ? (
          // For bots only: off the screen, out of the tab order and hidden
          // from screen readers, so no person fills it in.
          <div aria-hidden="true" data-honeypot="" className="sr-only">
            <label>
              {words.honeypot}
              <input
                type="text"
                name={trap}
                tabIndex={-1}
                autoComplete="off"
                defaultValue=""
              />
            </label>
          </div>
        ) : null}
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
        {news ? (
          <label
            className="flex items-start gap-2.5 text-sm leading-normal"
            data-news-consent=""
          >
            <input
              type="checkbox"
              name="newsConsent"
              value="yes"
              className="accent-site-button m-0 size-5.5 flex-none"
            />
            <span>{news}</span>
          </label>
        ) : null}
        {filled(smallPrint) ? (
          <div className="text-site-text-2 text-xs leading-normal">
            {smallPrint}
          </div>
        ) : null}
        {noShipping ? null : (
          <SiteButton type="submit" size="lg" fullWidth>
            {claim ? words.claim : words.continue}
          </SiteButton>
        )}
      </form>
      <BackLink href={backHref}>{words.back}</BackLink>
    </section>
  );
}

/** "Mon, Mar 15, 2027, 7:00 – 10:00 PM UTC+1": the time and its zone. */
const whenText = (when: { text: string; zone?: string }) =>
  [when.text, when.zone].filter(Boolean).join(' ');

/**
 * An event's or a booking's date and time with its zone as an offset, then
 * its place or "Online". The same times where the buyer is follow when
 * their clock differs: for an online event, or always with `buyerFirst`,
 * which puts the buyer's time first and the other zone's after it (a
 * booking: the buyer's time, then the creator's). `extra` adds rows under
 * them, such as a booking's length or a ticket's tier.
 */
function EventFacts({
  event,
  words,
  locale,
  buyerFirst = false,
  theirTime,
  extra,
}: {
  event: BuyEvent;
  words: { online: string; yourTime: string };
  locale?: string;
  buyerFirst?: boolean;
  /** The line for the other zone's time when the buyer's comes first. */
  theirTime?: (when: string) => ReactNode;
  extra?: ReactNode;
}) {
  const span = filled(event.start) ? eventSpan(event) : null;
  const when = span ? eventWhen(span, locale) : null;
  const buyerSpan =
    span && (event.online || buyerFirst) && filled(event.buyerTimeZone)
      ? spanInZone(span, event.buyerTimeZone)
      : null;
  const yours = buyerSpan ? eventWhen(buyerSpan, locale) : null;
  const differs =
    when && yours && (yours.text !== when.text || yours.zone !== when.zone)
      ? yours
      : null;
  const main = buyerFirst && differs ? differs : when;
  const second =
    !when || !differs
      ? null
      : buyerFirst
        ? theirTime?.(whenText(when))
        : fill(words.yourTime, { when: whenText(differs) });
  const place = event.online
    ? words.online
    : [event.venue, event.city]
        .filter((part): part is string => filled(part))
        .map((part) => part.trim())
        .join(', ');
  if (!main && !place && !extra) return null;
  const Icon = event.online ? GlobeIcon : MapPinIcon;
  return (
    <div data-buy-event="" className="flex flex-col gap-1.5 text-sm">
      {main ? (
        <p className="m-0 flex items-start gap-1.5" data-buy-when="">
          <CalendarIcon size={16} className="mt-0.5 flex-none" />
          <span>
            <time dateTime={main.dateTime} className="font-semibold">
              {main.text}
            </time>
            {main.zone ? (
              <span className="text-site-text-2"> {main.zone}</span>
            ) : null}
          </span>
        </p>
      ) : null}
      {second ? (
        <p className="text-site-text-2 m-0 ps-5.5" data-buy-your-time="">
          {second}
        </p>
      ) : null}
      {place ? (
        <p className="m-0 flex items-start gap-1.5" data-buy-place="">
          <Icon size={16} className="mt-0.5 flex-none" />
          <span className="[overflow-wrap:anywhere]">{place}</span>
        </p>
      ) : null}
      {extra}
    </div>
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
        min={filled(amount.min) ? amount.min : '0'}
        max={filled(amount.max) ? amount.max : undefined}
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
 * payment isn't confirmed yet, or "This order was refunded"), the product
 * and "Sold by {seller}", then once it's paid what the buyer bought: each
 * file as a download button grouped by version, newest first, and each
 * link, licence key and message; the downloads left, the receipt line, the
 * invoice and the consent line when the buyer ticked the EU box. After a
 * free claim (`check-email`) it says the link went to the buyer's email,
 * without the address, and shows nothing to download.
 *
 * It runs no script: each file is a small form that posts to the page
 * itself, and while it's `confirming` the app's page refreshes itself (a
 * Refresh header) until the order is paid.
 */
export function OrderSummary({
  title,
  image,
  imageAlt = '',
  price,
  seller,
  state = 'paid',
  deliveries = [],
  downloads = [],
  downloadsLeft,
  invoiceHref,
  consentLine,
  answers,
  note,
  balance,
  items: lines,
  shippingMethod,
  shipsTo,
  shipments,
  returnForm,
  booking,
  ticket,
  backHref,
  headingAs = 'h1',
  labels,
  detailLabels,
  locale,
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
  /** What the buyer gets: files, links, licence keys and messages. */
  deliveries?: readonly OrderDelivery[];
  /** Files as plain download links, as before `deliveries`. */
  downloads?: readonly { name: string; href: string }[];
  /**
   * How many more downloads the buyer has. At 0 the files are hidden and
   * the page says every download is used.
   */
  downloadsLeft?: number;
  /** The invoice's address, for "Download the invoice". */
  invoiceHref?: string;
  /** What the buyer agreed to with the EU box, when they ticked it. */
  consentLine?: ReactNode;
  /** The buyer's answers to the seller's questions, as plain text. */
  answers?: readonly OrderAnswer[];
  /** The seller's note to the buyer, as plain text. */
  note?: string;
  /**
   * The rest of a deposit: "{amount} left to pay" and Pay the rest, a form
   * that posts to a path on this site.
   */
  balance?: OrderBalance;
  /** A shipped order's lines, with their options and quantity. */
  items?: readonly OrderItem[];
  /** How it ships, in the app's words, as "Standard". */
  shippingMethod?: string;
  /** Where it ships: the city and country only. */
  shipsTo?: OrderShipsTo;
  /** Each parcel, with its status and tracking link. */
  shipments?: readonly OrderShipment[];
  /** A return or problem form, drawn by the app under the parcels. */
  returnForm?: ReactNode;
  /**
   * A booked call or session: its time where the buyer is and where the
   * creator is, length, meeting link or place, Add to calendar, and Move
   * and Cancel with the creator's rule while it's paid and not over.
   */
  booking?: OrderBooking;
  /**
   * An event ticket: the event's time (both zones when online), place or
   * join link, tier and how many, Add to calendar, and its code as a QR
   * code while it's paid and not over.
   */
  ticket?: OrderTicket;
  /** The creator's page, for Back to the page. */
  backHref?: string;
  /** The page heading's level: `h1` on a page of its own. */
  headingAs?: 'h1' | 'h2';
  labels?: Partial<OrderSummaryLabels>;
  /** Words for answers, notes, the rest to pay and parcels. */
  detailLabels?: Partial<OrderDetailsLabels>;
  /** The locale for version dates; the page's language when unset. */
  locale?: string;
  className?: string;
}) {
  const words = usePageWords('orderSummary', labels);
  const detailWords = usePageWords('orderDetails', detailLabels);
  const shownLocale = usePageLocale(locale);
  const shown: OrderSummaryState = ORDER_SUMMARY_STATES.includes(state)
    ? state
    : 'paid';
  const paid = HAS_ITEMS.includes(shown);
  const open = paid || shown === 'requested';
  const service = Object.hasOwn(SERVICE_STATE, shown)
    ? SERVICE_STATE[shown as keyof typeof SERVICE_STATE]
    : undefined;
  const goods =
    open &&
    (cleanOrderItems(lines).length > 0 ||
      cleanShipments(shipments).length > 0 ||
      filled(shippingMethod) ||
      filled(shipsTo?.country) ||
      filled(returnForm));
  const left = downloadsLeftCount(downloadsLeft);
  const usedUp = left === 0;
  const items = paid ? cleanDeliveries(deliveries) : [];
  const files = items.filter((item): item is OrderFile => item.kind === 'file');
  const groups = usedUp ? [] : orderFileGroups(files);
  const others = items.filter((item) => item.kind !== 'file');
  const links =
    paid && !usedUp && Array.isArray(downloads)
      ? downloads.filter((file) => filled(file?.name) && safeHref(file.href))
      : [];
  const hadFiles =
    files.length > 0 ||
    (paid && Array.isArray(downloads) && downloads.length > 0);
  const subHeading = headingAs === 'h1' ? 'h2' : 'h3';
  const showItems =
    groups.length > 0 ||
    links.length > 0 ||
    others.length > 0 ||
    goods ||
    (left !== undefined && hadFiles);
  return (
    <section
      data-checkout="order"
      data-order-state={shown}
      className={cn('text-site-text flex flex-col gap-5', className)}
    >
      <div className="flex flex-col gap-1">
        <SiteHeading as={headingAs} size="lg">
          {service
            ? fill(detailWords[service[0]], { seller })
            : shown === 'paid'
              ? words.thanks
              : shown === 'refunded'
                ? words.refunded
                : shown === 'check-email'
                  ? words.checkEmail
                  : shown === 'cancelled'
                    ? words.cancelled
                    : words.confirming}
        </SiteHeading>
        {service ? (
          <SiteText muted className="text-sm" data-order-hint="">
            {fill(detailWords[service[1]], { seller })}
          </SiteText>
        ) : shown === 'paid' ? null : (
          <SiteText muted className="text-sm">
            {shown === 'refunded'
              ? words.refundedHint
              : shown === 'check-email'
                ? fill(words.checkEmailHint, { title })
                : shown === 'cancelled'
                  ? words.cancelledHint
                  : words.confirmingHint}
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
      {open && filled(note) ? (
        <OrderNote
          note={note}
          seller={seller}
          headingAs={subHeading}
          labels={detailLabels}
        />
      ) : null}
      {open && balance ? (
        <OrderBalanceForm balance={balance} labels={detailLabels} />
      ) : null}
      {booking || ticket ? (
        <OrderPlan
          booking={booking}
          ticket={ticket}
          title={title}
          seller={seller}
          paid={shown === 'paid'}
          words={words}
          locale={shownLocale}
          headingAs={subHeading}
        />
      ) : null}
      {showItems ? (
        <div className="flex flex-col gap-4" data-order-items="">
          <SiteHeading as={subHeading} size="sm">
            {words.items}
          </SiteHeading>
          {left !== undefined && hadFiles ? (
            <SiteText muted className="text-sm" data-downloads-left={left}>
              {usedUp
                ? words.downloadsUsed
                : fill(words.downloadsLeft, { n: left })}
            </SiteText>
          ) : null}
          {groups.map((group, i) => (
            <FileGroup
              key={group.version ?? `group-${i}`}
              group={group}
              latest={i === 0 && groups.length > 1}
              words={words}
              locale={shownLocale}
            />
          ))}
          {links.length > 0 ? (
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {links.map((file, i) => (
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
          {others.map((item, i) => (
            <Delivery key={i} item={item} words={words} />
          ))}
          {goods ? (
            <OrderShipping
              items={lines}
              shippingMethod={shippingMethod}
              shipsTo={shipsTo}
              shipments={shipments}
              returnForm={returnForm}
              headingAs="h3"
              labels={detailLabels}
            />
          ) : null}
        </div>
      ) : null}
      {open && answers ? (
        <OrderAnswers
          answers={answers}
          headingAs={subHeading}
          labels={detailLabels}
        />
      ) : null}
      {paid || shown === 'requested' ? (
        <SiteText muted className="text-sm">
          {words.receipt}
        </SiteText>
      ) : null}
      {(open || shown === 'refunded') && safeHref(invoiceHref) ? (
        <SiteLink
          href={invoiceHref}
          newTab={false}
          className="text-site-link self-start text-sm font-semibold underline underline-offset-2"
          data-order-invoice=""
        >
          {words.invoice}
        </SiteLink>
      ) : null}
      {(open || shown === 'confirming') && filled(consentLine) ? (
        <SiteText muted className="text-sm" data-consent-line="">
          {consentLine}
        </SiteText>
      ) : null}
      <BackLink href={backHref}>{words.back}</BackLink>
    </section>
  );
}

/** The most tickets one order says it holds: more reads as a mistake. */
const MOST_TICKETS = 999;

/** A calendar entry for a booking or ticket, with its join link when https. */
function calendarEvent(title: string, when: OrderWhen, online: string) {
  const join = safeHref(when.joinHref);
  const place = when.online
    ? online
    : [when.venue, when.city].filter((p) => filled(p)).join(', ');
  return {
    title,
    start: when.start,
    end: when.end,
    timeZone: when.timeZone,
    ...(place ? { location: place } : {}),
    ...(join && /^https:\/\//i.test(join) ? { url: join } : {}),
  };
}

/**
 * A booking's or ticket's part of the order page: when and where, then,
 * once it's paid and not over, Join online, Add to calendar and the
 * ticket's code or the booking's Move and Cancel with the creator's rule.
 * Closed or still confirming, it shows only when and where.
 */
function OrderPlan({
  booking,
  ticket: ticketGiven,
  title,
  seller,
  paid,
  words,
  locale,
  headingAs,
}: {
  booking?: OrderBooking;
  ticket?: OrderTicket;
  title: string;
  seller: string;
  paid: boolean;
  words: OrderSummaryLabels;
  locale?: string;
  headingAs: 'h2' | 'h3';
}) {
  // An order is a booking or a ticket; given both, the booking wins whole.
  const ticket = booking ? undefined : ticketGiven;
  const plan: OrderWhen = (booking ?? ticket)!;
  const live = paid && !plan.over;
  const count =
    ticket &&
    typeof ticket.quantity === 'number' &&
    Number.isInteger(ticket.quantity) &&
    ticket.quantity >= 1 &&
    ticket.quantity <= MOST_TICKETS
      ? ticket.quantity
      : undefined;
  const code = ticket ? ticketCode(ticket.code) : undefined;
  const join = plan.online ? safeHref(plan.joinHref) : undefined;
  const move = booking ? sameSitePath(booking.moveHref) : undefined;
  const cancel = booking ? sameSitePath(booking.cancelHref) : undefined;
  const number = new Intl.NumberFormat(locale);
  const ticketLine = [
    filled(ticket?.tier) ? ticket.tier.trim() : null,
    count
      ? count === 1
        ? words.ticketOne
        : fill(words.ticketCount, { n: number.format(count) })
      : null,
  ].filter(Boolean);
  const extra = (
    <>
      {booking && filled(booking.length) ? (
        <p className="m-0 flex items-start gap-1.5" data-order-length="">
          <ClockIcon size={16} className="mt-0.5 flex-none" />
          <span>{booking.length.trim()}</span>
        </p>
      ) : null}
      {ticketLine.length ? (
        <p className="m-0 flex items-start gap-1.5" data-order-tier="">
          <TicketIcon size={16} className="mt-0.5 flex-none" />
          <span className="[overflow-wrap:anywhere]">
            {ticketLine.map((part, i) => (
              <Fragment key={i}>
                {i > 0 ? <span aria-hidden="true"> · </span> : null}
                {part}
              </Fragment>
            ))}
          </span>
        </p>
      ) : null}
    </>
  );
  return (
    <div
      className="flex flex-col gap-3"
      data-order-plan={booking ? 'booking' : 'ticket'}
      data-order-over={plan.over ? '' : undefined}
    >
      <SiteHeading as={headingAs} size="sm">
        {booking
          ? words.booking
          : count && count > 1
            ? words.tickets
            : words.ticket}
      </SiteHeading>
      {booking?.moved && live ? (
        <p className="m-0 text-sm font-semibold" data-order-moved="">
          {words.moved}
        </p>
      ) : null}
      {plan.over ? (
        <SiteText muted className="text-sm" data-order-over-note="">
          {words.over}
        </SiteText>
      ) : null}
      <EventFacts
        event={plan}
        words={words}
        locale={locale}
        buyerFirst={Boolean(booking)}
        theirTime={(when) => fill(words.theirTime, { seller, when })}
        extra={extra}
      />
      {live && join ? (
        <SiteLinkButton href={join} fullWidth action="open" data-order-join="">
          {words.join}
        </SiteLinkButton>
      ) : null}
      {live ? (
        <AddToCalendar
          event={calendarEvent(title, plan, words.online)}
          context={title}
          className="self-start"
        />
      ) : null}
      {live && code ? <TicketCode code={code} words={words} /> : null}
      {live && booking && (move || cancel || filled(booking.rule)) ? (
        <div className="flex flex-col gap-2" data-order-change="">
          {filled(booking.rule) ? (
            <SiteText className="text-sm">{booking.rule}</SiteText>
          ) : null}
          {move || cancel ? (
            <div className="flex flex-wrap gap-2">
              {move ? (
                <SiteLinkButton
                  href={move}
                  newTab={false}
                  variant="outline"
                  size="sm"
                >
                  {words.move}
                </SiteLinkButton>
              ) : null}
              {cancel ? (
                <SiteLinkButton
                  href={cancel}
                  newTab={false}
                  variant="outline"
                  size="sm"
                >
                  {words.cancel}
                </SiteLinkButton>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/**
 * A ticket's code as a QR code a door scanner reads, 224 px wide and always
 * dark on light, with the code in text under it for a person to read out.
 */
function TicketCode({
  code,
  words,
}: {
  code: string;
  words: OrderSummaryLabels;
}) {
  const level = qrLevelFor(code, 'M');
  const modules = level ? qrEncode(code, level) : [];
  const svg = modules.length ? qrSvg(modules) : null;
  return (
    <div className="flex flex-col items-center gap-2" data-order-code="">
      <p className="m-0 self-start text-sm font-semibold">{words.ticketCode}</p>
      {svg ? (
        <img
          src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`}
          alt={words.qrAlt.replace('{code}', code)}
          width={224}
          height={224}
          className="rounded-block-inner size-56 max-w-full bg-white"
        />
      ) : null}
      <code className="bg-site-surface-2 rounded-block-inner px-3 py-1.5 font-mono text-base tracking-wider break-all select-all">
        {code}
      </code>
      <SiteText muted className="text-center text-sm">
        {words.ticketCodeHint}
      </SiteText>
    </div>
  );
}

/** Hidden fields for a confirm form, with only safe names and string values. */
function HiddenFields({ fields }: { fields?: Record<string, string> }) {
  return (
    <>
      {Object.entries(fields ?? {})
        .filter(
          ([name, value]) => FIELD_NAME.test(name) && typeof value === 'string'
        )
        .map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
    </>
  );
}

/** The words of the pages that cancel or move a booking. */
export type OrderChangeLabels = typeof WORDS_EN.orderChange;

export const ORDER_CHANGE_LABELS: OrderChangeLabels = WORDS_EN.orderChange;

/**
 * The page that asks before a booking is cancelled (ui#195): the booking,
 * when it is, what comes back (in the app's words), then a plain form that
 * posts to `action` with Cancel booking, and Keep my booking back to the
 * order. No script.
 */
export function OrderCancel({
  title,
  seller,
  booking,
  refund,
  action,
  fields,
  backHref,
  headingAs = 'h1',
  labels,
  locale,
  className,
}: {
  /** The booking's name. */
  title: string;
  seller: string;
  booking: OrderBooking;
  /**
   * What comes back, written by the app: "You get $45 back to how you
   * paid." or "This booking isn't refunded now."
   */
  refund?: string;
  /** Where the form posts, a path on this site. */
  action?: string;
  /** Hidden fields the app checks, such as a form token. */
  fields?: Record<string, string>;
  /** The order page, for Keep my booking. */
  backHref?: string;
  headingAs?: 'h1' | 'h2';
  labels?: Partial<OrderChangeLabels>;
  locale?: string;
  className?: string;
}) {
  const words = usePageWords('orderChange', labels);
  const facts = usePageWords('orderSummary');
  const shownLocale = usePageLocale(locale);
  return (
    <section
      data-checkout="cancel"
      className={cn('text-site-text flex flex-col gap-5', className)}
    >
      <div className="flex flex-col gap-1">
        <SiteHeading as={headingAs} size="lg">
          {words.cancelTitle}
        </SiteHeading>
        <p className="m-0 font-bold">{title}</p>
      </div>
      <EventFacts
        event={booking}
        words={facts}
        locale={shownLocale}
        buyerFirst
        theirTime={(when) => fill(facts.theirTime, { seller, when })}
      />
      {filled(refund) ? (
        <p className="m-0 font-semibold" data-cancel-refund="">
          {refund}
        </p>
      ) : null}
      <form
        method="post"
        action={sameSitePath(action)}
        className="flex flex-col gap-3"
      >
        <HiddenFields fields={fields} />
        <SiteButton type="submit" size="lg" fullWidth>
          {words.cancelButton}
        </SiteButton>
      </form>
      <BackLink href={backHref}>{words.keep}</BackLink>
    </section>
  );
}

/**
 * The page that moves a booking (ui#195): the booking and its time now, the
 * creator's rule, then the times to pick from (the buy page's time list,
 * passed in as `times`). Once the app has a new time (`to`), it asks
 * "Move to …?" with a plain form that posts to `action`, and Pick another
 * time. No script.
 */
export function OrderMove({
  title,
  seller,
  booking,
  times,
  to,
  action,
  fields,
  pickAgainHref,
  backHref,
  headingAs = 'h1',
  labels,
  locale,
  className,
}: {
  title: string;
  seller: string;
  booking: OrderBooking;
  /** The times to pick from, as links: the buy page's time list. */
  times?: ReactNode;
  /** The new time the buyer picked, to confirm. */
  to?: Pick<OrderWhen, 'start' | 'end' | 'timeZone' | 'buyerTimeZone'>;
  /** Where the confirm form posts, a path on this site. */
  action?: string;
  /** Hidden fields the app checks, such as the new time's id. */
  fields?: Record<string, string>;
  /** This page again without a new time, for Pick another time. */
  pickAgainHref?: string;
  /** The order page, for Keep this time. */
  backHref?: string;
  headingAs?: 'h1' | 'h2';
  labels?: Partial<OrderChangeLabels>;
  locale?: string;
  className?: string;
}) {
  const words = usePageWords('orderChange', labels);
  const facts = usePageWords('orderSummary');
  const shownLocale = usePageLocale(locale);
  const subHeading = headingAs === 'h1' ? 'h2' : 'h3';
  const theirTime = (when: string) => fill(facts.theirTime, { seller, when });
  const newTime = to && filled(to.start) ? { ...booking, ...to } : null;
  const again = sameSitePath(pickAgainHref);
  return (
    <section
      data-checkout="move"
      data-move-step={newTime ? 'confirm' : 'pick'}
      className={cn('text-site-text flex flex-col gap-5', className)}
    >
      <div className="flex flex-col gap-1">
        <SiteHeading as={headingAs} size="lg">
          {words.moveTitle}
        </SiteHeading>
        <p className="m-0 font-bold">{title}</p>
      </div>
      <div className="flex flex-col gap-2" data-move-now="">
        <SiteHeading as={subHeading} size="sm">
          {words.now}
        </SiteHeading>
        <EventFacts
          event={booking}
          words={facts}
          locale={shownLocale}
          buyerFirst
          theirTime={theirTime}
        />
      </div>
      {filled(booking.rule) ? (
        <SiteText className="text-sm">{booking.rule}</SiteText>
      ) : null}
      {newTime ? (
        <>
          <div className="flex flex-col gap-2" data-move-to="">
            <SiteHeading as={subHeading} size="sm">
              {words.moveTo}
            </SiteHeading>
            <EventFacts
              event={newTime}
              words={facts}
              locale={shownLocale}
              buyerFirst
              theirTime={theirTime}
            />
          </div>
          <form
            method="post"
            action={sameSitePath(action)}
            className="flex flex-col gap-3"
          >
            <HiddenFields fields={fields} />
            <SiteButton type="submit" size="lg" fullWidth>
              {words.moveButton}
            </SiteButton>
          </form>
          {again ? (
            <SiteLink
              href={again}
              newTab={false}
              className="text-site-link self-start text-sm font-semibold"
            >
              {words.pickAnother}
            </SiteLink>
          ) : null}
        </>
      ) : times ? (
        <div className="flex flex-col gap-2" data-move-times="">
          <SiteHeading as={subHeading} size="sm">
            {words.pickTime}
          </SiteHeading>
          {times}
        </div>
      ) : (
        <p className="m-0 font-semibold">{words.noTimes}</p>
      )}
      <BackLink href={backHref}>{words.keep}</BackLink>
    </section>
  );
}

/**
 * One version's files: "Version 2.1 · Latest", when it came out, then a
 * download button for each, with its size and notes.
 */
function FileGroup({
  group,
  latest,
  words,
  locale,
}: {
  group: OrderFileGroup;
  latest: boolean;
  words: OrderSummaryLabels;
  locale?: string;
}) {
  const date = policyDate(group.versionDate, locale);
  return (
    <div
      className="flex flex-col gap-2"
      data-order-version={group.version ?? ''}
    >
      {group.version || date ? (
        <p className="m-0 flex flex-wrap items-baseline gap-x-2 text-sm">
          {group.version ? (
            <span className="font-semibold">
              {fill(words.version, { version: group.version })}
            </span>
          ) : null}
          {latest ? (
            <span
              className="bg-site-surface-2 rounded-full px-2 text-xs font-semibold"
              data-order-latest=""
            >
              {words.latest}
            </span>
          ) : null}
          {date ? (
            <span className="text-site-text-2">
              {fill(words.released, {
                date: <time dateTime={group.versionDate}>{date}</time>,
              })}
            </span>
          ) : null}
        </p>
      ) : null}
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {group.files.map((file, i) => (
          <li key={i} className="flex flex-col gap-1">
            <form
              method={file.method === 'get' ? 'get' : 'post'}
              action={sameSitePath(file.action)}
              data-order-file=""
            >
              {Object.entries(file.fields ?? {})
                .filter(
                  ([name, value]) =>
                    FIELD_NAME.test(name) && typeof value === 'string'
                )
                .map(([name, value]) => (
                  <input key={name} type="hidden" name={name} value={value} />
                ))}
              <SiteButton type="submit" fullWidth action="download">
                {fill(words.download, { name: file.name })}
              </SiteButton>
            </form>
            {filled(file.size) ? (
              <SiteText muted className="text-sm tabular-nums">
                {file.size}
              </SiteText>
            ) : null}
            {filled(file.notes) ? (
              <RichText text={file.notes} className="text-sm" />
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A link, a licence key or a message the order gives. */
function Delivery({
  item,
  words,
}: {
  item: Exclude<OrderDelivery, OrderFile>;
  words: OrderSummaryLabels;
}) {
  if (item.kind === 'link')
    return (
      <div className="flex flex-col gap-2" data-order-link="">
        <p className="m-0 font-semibold">{item.title}</p>
        <SiteLinkButton
          href={item.href}
          newTab={false}
          variant="outline"
          fullWidth
          action="open"
        >
          {fill(words.open, { title: item.title })}
        </SiteLinkButton>
      </div>
    );
  if (item.kind === 'key')
    return (
      <div className="flex flex-col gap-1" data-order-key="">
        <p className="m-0 font-semibold">
          {filled(item.title) ? item.title : words.key}
        </p>
        <code className="bg-site-surface-2 rounded-block-inner block px-3 py-2 font-mono text-sm break-all select-all">
          {item.key}
        </code>
        {filled(item.activations) ? (
          <SiteText muted className="text-sm">
            {item.activations}
          </SiteText>
        ) : null}
      </div>
    );
  return (
    <div className="flex flex-col gap-1" data-order-message="">
      {filled(item.title) ? (
        <p className="m-0 font-semibold">{item.title}</p>
      ) : null}
      <RichText text={item.text} className="text-sm" />
    </div>
  );
}
