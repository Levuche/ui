import type { ReactNode } from 'react';
import { SiteButton } from '../atoms/button';
import { SiteLink } from '../atoms/link';
import { SiteHeading, SiteText } from '../atoms/text';
import { cn } from '../system/cn';
import { filled } from '../system/filled';
import { safeHref, sameSitePath } from '../system/href';
import { usePageLocale, usePageWords } from '../system/page-words';
import { WORDS_EN, type PageWords } from '../system/words/en';

/*
 * What the order page shows after the buy, with no script: a service's
 * answers, the seller's note and the rest to pay (ui#204), and a shipped
 * order's items, shipping and parcels (ui#206). The app writes every
 * amount, place and status; nothing here works one out.
 */

/** One of the buyer's answers, as the app read it back. */
export interface OrderAnswer {
  /** The question, as asked. */
  label: string;
  /** The answer, shown as plain text. */
  value: string;
}

/** The rest of a deposit, paid from the order page. */
export interface OrderBalance {
  /** What's left, written by the app, as "$40". */
  amount: string;
  /** Where "Pay the rest" posts: a path on this site. */
  action: string;
  /** Hidden inputs the form sends. */
  fields?: Readonly<Record<string, string>>;
}

/** One line of a shipped order. */
export interface OrderItem {
  name: string;
  /** The options picked, as the app writes them: "Size: M", "Navy". */
  options?: readonly string[];
  quantity?: number;
  /** The line's price, written by the app. */
  price?: string;
}

/** Where the order ships: the city and country only. */
export interface OrderShipsTo {
  city?: string;
  country: string;
}

/** Where a parcel stands. */
export type ShipmentStatus = 'preparing' | 'shipped' | 'delivered' | 'refunded';

export const SHIPMENT_STATUSES: readonly ShipmentStatus[] = [
  'preparing',
  'shipped',
  'delivered',
  'refunded',
];

/** One parcel of a shipped order. */
export interface OrderShipment {
  status: ShipmentStatus;
  /** The carrier's name, as the app writes it. */
  carrier?: string;
  /** The carrier's tracking page. */
  trackingHref?: string;
  /** What's in it, when an order ships in more than one parcel. */
  items?: readonly string[];
}

/** The order page's words for services and shipped orders. */
export type OrderDetailsLabels = PageWords['orderDetails'];

export const ORDER_DETAILS_LABELS: OrderDetailsLabels = WORDS_EN.orderDetails;

export const MOST_ORDER_ANSWERS = 5;
export const MOST_ORDER_ITEMS = 50;
export const MOST_SHIPMENTS = 10;

const FIELD_NAME = /^[\w.-]{1,64}$/;

const text = (value: unknown): value is string =>
  typeof value === 'string' && filled(value);

/** A sentence with its {n}-style words filled in. */
const fill = (words: string, values: Record<string, string>) =>
  words.replace(/\{(\w+)\}/g, (part, key: string) =>
    Object.hasOwn(values, key) ? String(values[key]) : part
  );

/** The answers to show: a label and an answer each, up to 5. */
export function cleanOrderAnswers(answers: unknown): OrderAnswer[] {
  if (!Array.isArray(answers)) return [];
  return answers
    .filter(
      (a): a is OrderAnswer =>
        Boolean(a) &&
        text((a as OrderAnswer).label) &&
        text((a as OrderAnswer).value)
    )
    .slice(0, MOST_ORDER_ANSWERS);
}

/** The items to show: a name each, a whole quantity of 1 or more. */
export function cleanOrderItems(items: unknown): OrderItem[] {
  if (!Array.isArray(items)) return [];
  const kept: OrderItem[] = [];
  for (const item of items) {
    if (!item || typeof item !== 'object' || !text((item as OrderItem).name))
      continue;
    const i = item as OrderItem;
    kept.push({
      name: i.name,
      options: Array.isArray(i.options) ? i.options.filter(text) : undefined,
      quantity:
        typeof i.quantity === 'number' &&
        Number.isInteger(i.quantity) &&
        i.quantity > 0
          ? i.quantity
          : undefined,
      price: text(i.price) ? i.price : undefined,
    });
    if (kept.length === MOST_ORDER_ITEMS) break;
  }
  return kept;
}

/**
 * The parcels to show: a known status each; a tracking link only when the
 * address is safe to open.
 */
export function cleanShipments(shipments: unknown): OrderShipment[] {
  if (!Array.isArray(shipments)) return [];
  const kept: OrderShipment[] = [];
  for (const item of shipments) {
    if (!item || typeof item !== 'object') continue;
    const s = item as OrderShipment;
    if (!SHIPMENT_STATUSES.includes(s.status)) continue;
    kept.push({
      status: s.status,
      carrier: text(s.carrier) ? s.carrier : undefined,
      trackingHref: safeHref(s.trackingHref) ? s.trackingHref : undefined,
      items: Array.isArray(s.items) ? s.items.filter(text) : undefined,
    });
    if (kept.length === MOST_SHIPMENTS) break;
  }
  return kept;
}

/** The buyer's answers, as plain text under "Your answers". */
export function OrderAnswers({
  answers,
  headingAs = 'h2',
  labels,
}: {
  answers: readonly OrderAnswer[];
  headingAs?: 'h2' | 'h3';
  labels?: Partial<OrderDetailsLabels>;
}) {
  const words = usePageWords('orderDetails', labels);
  const list = cleanOrderAnswers(answers);
  if (list.length === 0) return null;
  return (
    <div className="flex flex-col gap-2" data-order-answers={list.length}>
      <SiteHeading as={headingAs} size="sm">
        {words.answers}
      </SiteHeading>
      <dl className="m-0 flex flex-col gap-3 text-sm">
        {list.map((answer, i) => (
          <div key={i} className="flex flex-col gap-0.5">
            <dt className="text-site-text-2">{answer.label}</dt>
            <dd className="m-0 [overflow-wrap:anywhere] whitespace-pre-line">
              {answer.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** The seller's note to the buyer, as plain text. */
export function OrderNote({
  note,
  seller,
  headingAs = 'h2',
  labels,
}: {
  note: string;
  seller: string;
  headingAs?: 'h2' | 'h3';
  labels?: Partial<OrderDetailsLabels>;
}) {
  const words = usePageWords('orderDetails', labels);
  if (!text(note)) return null;
  return (
    <div
      className="bg-site-surface-2 rounded-block-inner flex flex-col gap-1 p-4"
      data-order-note=""
    >
      <SiteHeading as={headingAs} size="sm">
        {fill(words.note, { seller })}
      </SiteHeading>
      <SiteText className="text-sm [overflow-wrap:anywhere] whitespace-pre-line">
        {note}
      </SiteText>
    </div>
  );
}

/**
 * "{amount} left to pay" and Pay the rest: a small form that posts to a
 * path on this site, so the app sends the buyer on to pay. Nothing when
 * the path isn't on this site.
 */
export function OrderBalanceForm({
  balance,
  labels,
}: {
  balance: OrderBalance;
  labels?: Partial<OrderDetailsLabels>;
}) {
  const words = usePageWords('orderDetails', labels);
  const action = sameSitePath(balance?.action);
  if (!action || !text(balance.amount)) return null;
  const fields = Object.entries(balance.fields ?? {}).filter(
    ([name, value]) => FIELD_NAME.test(name) && typeof value === 'string'
  );
  return (
    <form
      method="post"
      action={action}
      className="flex flex-col gap-2"
      data-order-balance=""
    >
      <p className="m-0 font-semibold">
        {fill(words.balance, { amount: balance.amount })}
      </p>
      {fields.map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <SiteButton type="submit" size="lg" fullWidth action="pay-rest">
        {words.payRest}
      </SiteButton>
    </form>
  );
}

/**
 * A shipped order: each line with its options and quantity, how it ships
 * and where, then each parcel with its status and tracking link.
 */
export function OrderShipping({
  items = [],
  shippingMethod,
  shipsTo,
  shipments = [],
  returnForm,
  headingAs = 'h2',
  labels,
}: {
  items?: readonly OrderItem[];
  shippingMethod?: string;
  shipsTo?: OrderShipsTo;
  shipments?: readonly OrderShipment[];
  /** A return or problem form, drawn by the app under the parcels. */
  returnForm?: ReactNode;
  headingAs?: 'h2' | 'h3';
  labels?: Partial<OrderDetailsLabels>;
}) {
  const words = usePageWords('orderDetails', labels);
  const count = new Intl.NumberFormat(usePageLocale());
  const lines = cleanOrderItems(items);
  const parcels = cleanShipments(shipments);
  const place = text(shipsTo?.country)
    ? [shipsTo.city, shipsTo.country].filter(text).join(', ')
    : undefined;
  if (
    !lines.length &&
    !parcels.length &&
    !place &&
    !text(shippingMethod) &&
    !filled(returnForm)
  )
    return null;
  return (
    <div className="flex flex-col gap-4" data-order-shipping="">
      {lines.length ? (
        <ul
          className="m-0 flex list-none flex-col gap-3 p-0"
          data-order-lines=""
        >
          {lines.map((line, i) => (
            <li key={i} className="flex items-baseline justify-between gap-3">
              <span className="flex min-w-0 flex-col">
                <span className="font-semibold [overflow-wrap:anywhere]">
                  {line.name}
                </span>
                {line.options?.length || line.quantity ? (
                  <span className="text-site-text-2 text-sm">
                    {[
                      ...(line.options ?? []),
                      line.quantity
                        ? fill(words.quantity, {
                            n: count.format(line.quantity),
                          })
                        : undefined,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                ) : null}
              </span>
              {line.price ? (
                <span className="shrink-0 text-sm font-semibold tabular-nums">
                  {line.price}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      {text(shippingMethod) || place ? (
        <div className="flex flex-col gap-0.5 text-sm">
          {text(shippingMethod) ? (
            <p className="m-0" data-order-shipping-method="">
              {fill(words.shippingMethod, { method: shippingMethod })}
            </p>
          ) : null}
          {place ? (
            <p className="text-site-text-2 m-0" data-order-ships-to="">
              {fill(words.shipsTo, { place })}
            </p>
          ) : null}
        </div>
      ) : null}
      {parcels.length ? (
        <div className="flex flex-col gap-3">
          <SiteHeading as={headingAs} size="sm">
            {parcels.length > 1 ? words.parcels : words.parcel}
          </SiteHeading>
          <ol className="m-0 flex list-none flex-col gap-3 p-0">
            {parcels.map((parcel, i) => (
              <li
                key={i}
                data-shipment={parcel.status}
                className="border-site-border rounded-block-inner flex flex-col gap-2 border-2 p-3"
              >
                <p className="m-0 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <span className="font-semibold">
                    {parcels.length > 1
                      ? fill(words.parcelNumber, { n: count.format(i + 1) })
                      : words[STATUS_WORD[parcel.status]]}
                  </span>
                  {parcels.length > 1 ? (
                    <span
                      className={cn(
                        'text-sm font-semibold',
                        parcel.status === 'refunded' && 'text-site-text-2'
                      )}
                    >
                      {words[STATUS_WORD[parcel.status]]}
                    </span>
                  ) : null}
                </p>
                {parcel.items?.length ? (
                  <p className="text-site-text-2 m-0 text-sm">
                    {parcel.items.join(', ')}
                  </p>
                ) : null}
                {parcel.trackingHref && parcel.status !== 'refunded' ? (
                  <SiteLink
                    href={parcel.trackingHref}
                    newTab
                    className="text-site-link min-h-control-md inline-flex items-center self-start text-sm font-semibold underline underline-offset-2"
                    data-order-tracking=""
                  >
                    {parcel.carrier
                      ? fill(words.trackWith, { carrier: parcel.carrier })
                      : words.track}
                  </SiteLink>
                ) : parcel.carrier ? (
                  <p className="text-site-text-2 m-0 text-sm">
                    {parcel.carrier}
                  </p>
                ) : null}
              </li>
            ))}
          </ol>
        </div>
      ) : null}
      {filled(returnForm) ? <div data-order-return="">{returnForm}</div> : null}
    </div>
  );
}

const STATUS_WORD = {
  preparing: 'preparing',
  shipped: 'shipped',
  delivered: 'shipmentDelivered',
  refunded: 'shipmentRefunded',
} as const satisfies Record<ShipmentStatus, keyof OrderDetailsLabels>;
