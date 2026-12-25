import { Fragment, type ReactNode } from 'react';
import { SiteButton, SiteLinkButton } from '../atoms/button';
import {
  BookIcon,
  CalendarIcon,
  DownloadIcon,
  EmailIcon,
  PeopleIcon,
} from '../atoms/icons';
import { SiteLink } from '../atoms/link';
import { SiteHeading, SiteText } from '../atoms/text';
import { Field } from '../molecules/field';
import { cn } from '../system/cn';
import { filled } from '../system/filled';
import { safeHref, sameSitePath } from '../system/href';
import { usePageLocale, usePageWords } from '../system/page-words';
import { WORDS_EN } from '../system/words/en';
import { policyDate } from './policy';

/*
 * The buyer's own area on a creator's address, drawn by the app in the
 * creator's theme (ui#200): signing in with an emailed link, the list of
 * what they bought there, managing a membership, and the members-only page.
 * Like the order page they run no script: every step is a link or a small
 * form that posts to the app. They show what the app gives them and decide
 * nothing: the app sends the link, checks the buyer and changes the plan.
 *
 * They aren't blocks a creator adds, so they write no data-block and have
 * no settings or edit marks.
 */

/** The sign-in page's words. */
export type AccessRequestLabels = typeof WORDS_EN.accessRequest;

export const ACCESS_REQUEST_LABELS: AccessRequestLabels =
  WORDS_EN.accessRequest;

/** The purchases page's words. */
export type BuyerAccountLabels = typeof WORDS_EN.buyerAccount;

export const BUYER_ACCOUNT_LABELS: BuyerAccountLabels = WORDS_EN.buyerAccount;

/** The membership page's words. */
export type SubscriptionManageLabels = typeof WORDS_EN.subscriptionManage;

export const SUBSCRIPTION_MANAGE_LABELS: SubscriptionManageLabels =
  WORDS_EN.subscriptionManage;

/** The members-only page's words. */
export type MembersAreaLabels = typeof WORDS_EN.membersArea;

export const MEMBERS_AREA_LABELS: MembersAreaLabels = WORDS_EN.membersArea;

const FIELD_NAME = /^[\w.-]{1,64}$/;

/** Hidden inputs with a safe name and a string value. */
function HiddenFields({
  fields,
}: {
  fields?: Readonly<Record<string, string>>;
}) {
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

/** Words with `{name}` parts filled in, which may be elements. */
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

/** An ISO date as a <time> in the page's language, or null when it isn't one. */
function when(iso: string | undefined, locale?: string): ReactNode {
  const text = policyDate(iso, locale);
  return text ? <time dateTime={iso}>{text}</time> : null;
}

/** A link back, as on the order page. */
function BackLink({ href, children }: { href?: string; children: ReactNode }) {
  const path = safeHref(href);
  if (!path) return null;
  return (
    <SiteLink
      href={path}
      newTab={false}
      className="text-site-link min-h-control inline-flex items-center gap-1 self-start text-sm font-semibold"
      data-buyer-back=""
    >
      <span aria-hidden="true">←</span>
      {children}
    </SiteLink>
  );
}

/** A short state, as a small pill. `strong` for one that needs the buyer. */
function StatePill({
  children,
  strong = false,
  state,
  className,
}: {
  children: ReactNode;
  strong?: boolean;
  state: string;
  className?: string;
}) {
  return (
    <span
      data-state={state}
      className={cn(
        'rounded-full px-2.5 py-0.5 text-xs font-semibold',
        strong
          ? 'bg-site-button text-site-on-button'
          : 'bg-site-surface-2 text-site-text',
        className
      )}
    >
      {children}
    </span>
  );
}

/* Signing in ------------------------------------------------------------- */

/**
 * Where the sign-in stands:
 * - form: asking for the email
 * - busy: the link is being sent (the button waits)
 * - sent: "If you bought here, a link is on its way"
 * - landing: the buyer opened the emailed link; Continue signs them in
 * - expired: the link was used or is too old; the form again
 */
export type AccessRequestState =
  'form' | 'busy' | 'sent' | 'landing' | 'expired';

/** Every sign-in state, in the order the stories show them. */
export const ACCESS_REQUEST_STATES: readonly AccessRequestState[] = [
  'form',
  'busy',
  'sent',
  'landing',
  'expired',
];

const accessState = (state: unknown): AccessRequestState =>
  ACCESS_REQUEST_STATES.includes(state as AccessRequestState)
    ? (state as AccessRequestState)
    : 'form';

/**
 * A buyer signs in with an emailed link: the email box and "Email me a
 * link", which posts to `action`; then "Check your email", which never
 * says whether the email bought here; then, from the link, Continue, a
 * form that posts the link's details so a mail scanner opening the link
 * can't use it up.
 */
export function AccessRequest({
  state = 'form',
  seller,
  action,
  fields,
  email,
  invalid = false,
  continueAction,
  continueFields,
  anotherHref,
  backHref,
  headingAs = 'h1',
  labels,
  className,
}: {
  state?: AccessRequestState;
  /** The creator's name, as the buyer knows it. */
  seller: string;
  /** Where "Email me a link" posts the email: a path on this same site. */
  action?: string;
  /** Hidden inputs the request sends with the email. */
  fields?: Readonly<Record<string, string>>;
  /** The email: kept in the box, or shown once the link is sent. */
  email?: string;
  /** The app couldn't read the email: says what to fix under the box. */
  invalid?: boolean;
  /** Where Continue posts on the landing page: a path on this same site. */
  continueAction?: string;
  /** Hidden inputs Continue sends, such as the link's token. */
  continueFields?: Readonly<Record<string, string>>;
  /** Back to the email box from "Check your email". */
  anotherHref?: string;
  backHref?: string;
  /** The page heading's level: `h1` on a page of its own. */
  headingAs?: 'h1' | 'h2';
  labels?: Partial<AccessRequestLabels>;
  className?: string;
}) {
  const words = usePageWords('accessRequest', labels);
  const shown = accessState(state);
  const to = sameSitePath(action);
  const continueTo = sameSitePath(continueAction);
  const address = filled(email) ? email.trim() : '';
  const strongEmail = address ? (
    <strong className="font-semibold break-all">{address}</strong>
  ) : null;
  const title =
    shown === 'sent'
      ? words.sentTitle
      : shown === 'landing'
        ? words.landingTitle
        : shown === 'expired'
          ? words.expiredTitle
          : words.title;
  return (
    <section
      data-buyer="access"
      data-access-state={shown}
      className={cn('text-site-text flex min-w-0 flex-col gap-5', className)}
    >
      <SiteHeading as={headingAs} size="lg" className="break-words">
        {title}
      </SiteHeading>
      {shown === 'sent' ? (
        <div className="flex flex-col gap-3" role="status">
          <div className="bg-site-surface-2 rounded-block-inner flex items-start gap-3 p-4">
            <EmailIcon
              size={20}
              className="text-site-text-2 mt-0.5 flex-none"
            />
            <div className="flex flex-col gap-1">
              <SiteText>
                {strongEmail
                  ? fill(words.sent, { email: strongEmail })
                  : words.sentNoEmail}
              </SiteText>
              <SiteText muted className="text-sm">
                {words.sentHint}
              </SiteText>
            </div>
          </div>
          <BackLink href={anotherHref}>{words.another}</BackLink>
        </div>
      ) : shown === 'landing' ? (
        continueTo ? (
          <form
            method="post"
            action={continueTo}
            className="flex flex-col gap-4"
            data-access-continue=""
          >
            <HiddenFields fields={continueFields} />
            {strongEmail ? (
              <SiteText>{fill(words.landing, { email: strongEmail })}</SiteText>
            ) : null}
            <SiteButton type="submit" size="lg" fullWidth action="sign_in">
              {words.continue}
            </SiteButton>
          </form>
        ) : null
      ) : (
        <>
          {shown === 'expired' ? (
            <p
              role="status"
              className="bg-site-surface-2 rounded-block-inner m-0 p-4 text-sm"
              data-access-expired=""
            >
              {words.expired}
            </p>
          ) : (
            <SiteText muted>{fill(words.intro, { seller })}</SiteText>
          )}
          {to ? (
            <form
              method="post"
              action={to}
              className="flex flex-col gap-4"
              data-access-form=""
            >
              <HiddenFields fields={fields} />
              <Field
                label={words.email}
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                defaultValue={address || undefined}
                error={
                  invalid && shown !== 'busy' ? words.emailError : undefined
                }
              />
              <SiteButton
                type="submit"
                size="lg"
                fullWidth
                loading={shown === 'busy'}
                action="email_link"
              >
                {shown === 'busy' ? words.sending : words.send}
              </SiteButton>
            </form>
          ) : null}
        </>
      )}
      <BackLink href={backHref}>{words.back}</BackLink>
    </section>
  );
}

/* What they bought ------------------------------------------------------- */

/** What a purchase is, for its words, icon and link. */
export type PurchaseKind = 'download' | 'membership' | 'course' | 'booking';

export const PURCHASE_KINDS: readonly PurchaseKind[] = [
  'download',
  'membership',
  'course',
  'booking',
];

/**
 * Where a purchase stands. `ending` and `upcoming` say their date from
 * `on`; a membership's are `trial`, `active`, `payment-failed`, `ending`
 * and `ended`; a booking's `upcoming` and `past`; any can be `refunded`.
 */
export type PurchaseState =
  | 'active'
  | 'trial'
  | 'payment-failed'
  | 'ending'
  | 'ended'
  | 'upcoming'
  | 'past'
  | 'refunded';

export const PURCHASE_STATES: readonly PurchaseState[] = [
  'active',
  'trial',
  'payment-failed',
  'ending',
  'ended',
  'upcoming',
  'past',
  'refunded',
];

/** One thing a buyer bought from this creator. */
export interface Purchase {
  title: string;
  kind: PurchaseKind;
  state?: PurchaseState;
  /** When it was bought, as an ISO date. */
  bought?: string;
  /** The date `ending` or `upcoming` speaks of, as an ISO date. */
  on?: string;
  /** A line the app writes, as "Yearly" or "Tuesday, 10:00". */
  detail?: string;
  /** Its own page: a path on this same site. */
  href?: string;
}

/**
 * The purchases a buyer can see, in the order given: each needs a title
 * and a known kind; an unknown state is dropped, and `href` is kept only
 * as a path on this site.
 */
export function cleanPurchases(purchases: unknown): Purchase[] {
  if (!Array.isArray(purchases)) return [];
  const out: Purchase[] = [];
  for (const raw of purchases) {
    if (!raw || typeof raw !== 'object') continue;
    const p = raw as Partial<Record<string, unknown>>;
    if (typeof p.title !== 'string' || !filled(p.title)) continue;
    if (!PURCHASE_KINDS.includes(p.kind as PurchaseKind)) continue;
    const href = sameSitePath(p.href as string);
    const text = (key: string) =>
      typeof p[key] === 'string' && filled(p[key] as string)
        ? { [key]: (p[key] as string).trim() }
        : {};
    out.push({
      title: p.title.trim(),
      kind: p.kind as PurchaseKind,
      ...(PURCHASE_STATES.includes(p.state as PurchaseState)
        ? { state: p.state as PurchaseState }
        : {}),
      ...text('bought'),
      ...text('on'),
      ...text('detail'),
      ...(href ? { href } : {}),
    });
  }
  return out;
}

const KIND_ICON = {
  download: DownloadIcon,
  membership: PeopleIcon,
  course: BookIcon,
  booking: CalendarIcon,
} as const;

/** A purchase's state in words, or null when it needs a date it hasn't got. */
function purchaseStateWords(
  purchase: Purchase,
  words: BuyerAccountLabels,
  locale?: string
): ReactNode {
  switch (purchase.state) {
    case 'active':
      return words.active;
    case 'trial':
      return words.trial;
    case 'payment-failed':
      return words.paymentFailed;
    case 'ended':
      return words.ended;
    case 'past':
      return words.past;
    case 'refunded':
      return words.refunded;
    case 'ending':
    case 'upcoming': {
      const date = when(purchase.on, locale);
      if (!date) return null;
      return fill(purchase.state === 'ending' ? words.ending : words.upcoming, {
        date,
      });
    }
    default:
      return null;
  }
}

const OPEN_WORDS = {
  download: 'openDownload',
  membership: 'openMembership',
  course: 'openCourse',
  booking: 'openBooking',
} as const;

/**
 * "Your purchases from {seller}": each download, membership, course and
 * booking the signed-in buyer has here, with its state and a link to its
 * own page, and Sign out, a form that posts to `signOutAction`.
 */
export function BuyerAccount({
  seller,
  email,
  purchases,
  signOutAction,
  signOutFields,
  backHref,
  headingAs = 'h1',
  labels,
  locale,
  className,
}: {
  /** The creator's name, as the buyer knows it. */
  seller: string;
  /** Who is signed in. */
  email?: string;
  purchases: readonly Purchase[];
  /** Where Sign out posts: a path on this same site. */
  signOutAction?: string;
  signOutFields?: Readonly<Record<string, string>>;
  backHref?: string;
  /** The page heading's level: `h1` on a page of its own. */
  headingAs?: 'h1' | 'h2';
  labels?: Partial<BuyerAccountLabels>;
  /** The locale for dates; the page's language when unset. */
  locale?: string;
  className?: string;
}) {
  const words = usePageWords('buyerAccount', labels);
  const shownLocale = usePageLocale(locale);
  const list = cleanPurchases(purchases);
  const signOutTo = sameSitePath(signOutAction);
  const subHeading = headingAs === 'h1' ? 'h2' : 'h3';
  return (
    <section
      data-buyer="account"
      className={cn('text-site-text flex min-w-0 flex-col gap-5', className)}
    >
      <div className="flex flex-col gap-1">
        <SiteHeading as={headingAs} size="lg" className="break-words">
          {fill(words.title, { seller })}
        </SiteHeading>
        {filled(email) ? (
          <SiteText muted className="text-sm break-all">
            {fill(words.signedIn, { email: email.trim() })}
          </SiteText>
        ) : null}
      </div>
      {list.length ? (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {list.map((purchase, i) => {
            const Icon = KIND_ICON[purchase.kind];
            const state = purchaseStateWords(purchase, words, shownLocale);
            const bought = when(purchase.bought, shownLocale);
            return (
              <li
                key={i}
                data-purchase-kind={purchase.kind}
                {...(purchase.state
                  ? { 'data-purchase-state': purchase.state }
                  : {})}
                className="border-site-border rounded-block-inner flex flex-col gap-3 border p-4"
              >
                <div className="flex items-start gap-3">
                  <Icon
                    size={20}
                    className="text-site-text-2 mt-0.5 flex-none"
                  />
                  {/* The state sits beside the kind, never beside the title,
                      so a long title keeps the row's whole width on a phone
                      (#560). It stays last in the HTML: a screen reader
                      hears what it is before where it stands. The titles
                      break anywhere, so one long word can't widen the kind's
                      column. */}
                  <div className="grid min-w-0 flex-1 grid-cols-[minmax(min-content,1fr)_auto] items-center gap-x-3 gap-y-1">
                    <span className="text-site-text-2 text-xs font-semibold">
                      {words[purchase.kind]}
                    </span>
                    <SiteHeading
                      as={subHeading}
                      size="sm"
                      className="col-span-2 [overflow-wrap:anywhere]"
                    >
                      {purchase.title}
                    </SiteHeading>
                    {purchase.detail ? (
                      <SiteText
                        muted
                        className="col-span-2 text-sm [overflow-wrap:anywhere]"
                      >
                        {purchase.detail}
                      </SiteText>
                    ) : null}
                    {bought ? (
                      <SiteText muted className="col-span-2 text-sm">
                        {fill(words.bought, { date: bought })}
                      </SiteText>
                    ) : null}
                    {state ? (
                      <StatePill
                        state={purchase.state!}
                        strong={purchase.state === 'payment-failed'}
                        className="col-start-2 row-start-1"
                      >
                        {state}
                      </StatePill>
                    ) : null}
                  </div>
                </div>
                {purchase.href ? (
                  <SiteLinkButton
                    href={purchase.href}
                    newTab={false}
                    variant={
                      purchase.state === 'payment-failed' ? 'solid' : 'outline'
                    }
                    fullWidth
                    action={`open_${purchase.kind}`}
                  >
                    {words[OPEN_WORDS[purchase.kind]]}
                  </SiteLinkButton>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : (
        <p
          className="bg-site-surface-2 rounded-block-inner text-site-text-2 m-0 p-4 text-sm"
          data-buyer-empty=""
        >
          {words.empty}
        </p>
      )}
      {signOutTo ? (
        <form method="post" action={signOutTo} data-buyer-sign-out="">
          <HiddenFields fields={signOutFields} />
          <SiteButton type="submit" variant="text" action="sign_out">
            {words.signOut}
          </SiteButton>
        </form>
      ) : null}
      <BackLink href={backHref}>{words.back}</BackLink>
    </section>
  );
}

/* Managing a membership -------------------------------------------------- */

/** Where a membership stands. */
export type SubscriptionStatus =
  'trial' | 'active' | 'payment-failed' | 'ending' | 'ended';

export const SUBSCRIPTION_STATUSES: readonly SubscriptionStatus[] = [
  'trial',
  'active',
  'payment-failed',
  'ending',
  'ended',
];

const subscriptionStatus = (status: unknown): SubscriptionStatus =>
  SUBSCRIPTION_STATUSES.includes(status as SubscriptionStatus)
    ? (status as SubscriptionStatus)
    : 'active';

/** A small form the membership page posts: where to, and what with it. */
export interface BuyerFormAction {
  /** A path on this same site. */
  action: string;
  fields?: Readonly<Record<string, string>>;
}

/** Another tier the buyer can switch to; the form opens the preview step. */
export interface SwitchTier extends BuyerFormAction {
  tier: string;
  /** The app's line for it, as "₹2,999 a year". */
  detail?: string;
}

/** What switching charges, shown before the buyer confirms. */
export interface SwitchPreview extends BuyerFormAction {
  tier: string;
  /** Charged today, written by the app, as "₹1,200". */
  today: string;
  /** What it charges after, written by the app, as "₹2,999 a year". */
  then?: string;
  /** When `then` starts, as an ISO date. */
  from?: string;
  /** Back to the membership page without switching. */
  backHref?: string;
}

/** A form with hidden fields and one button, or nothing without a path. */
function OneButtonForm({
  form,
  children,
  variant = 'outline',
  action,
  data,
}: {
  form?: BuyerFormAction;
  children: ReactNode;
  variant?: 'solid' | 'outline';
  action: string;
  data: string;
}) {
  const to = sameSitePath(form?.action);
  if (!to) return null;
  return (
    <form method="post" action={to} {...{ [`data-${data}`]: '' }}>
      <HiddenFields fields={form?.fields} />
      <SiteButton type="submit" variant={variant} fullWidth action={action}>
        {children}
      </SiteButton>
    </form>
  );
}

/**
 * A buyer's membership: the tier, where it stands (a free trial, active,
 * payment failed, ending on a date, ended), the next charge, and what they
 * can do, each a form: cancel at the end of the period, keep it after
 * cancelling, or switch tier through a preview that shows what is charged
 * today before they confirm. A failed payment shows "Pay now", the app's
 * link.
 */
export function SubscriptionManage({
  tier,
  status = 'active',
  trialEnds,
  endsOn,
  nextCharge,
  payHref,
  cancel,
  keep,
  switchTiers = [],
  preview,
  rejoinHref,
  backHref,
  headingAs = 'h1',
  labels,
  locale,
  className,
}: {
  /** The tier's name, as "Supporter". */
  tier: string;
  status?: SubscriptionStatus;
  /** When a free trial ends, as an ISO date. */
  trialEnds?: string;
  /** When an ending or ended membership ends, as an ISO date. */
  endsOn?: string;
  /** The next charge: the amount as the app writes it, and an ISO date. */
  nextCharge?: { amount: string; date: string };
  /** Where to pay after a failed payment: the app's link. */
  payHref?: string;
  /** Cancel at the end of this period. */
  cancel?: BuyerFormAction;
  /** Keep the membership after cancelling (while it's ending). */
  keep?: BuyerFormAction;
  /** Other tiers to switch to; each form opens the preview. */
  switchTiers?: readonly SwitchTier[];
  /** The preview step: what switching charges, and the form to confirm. */
  preview?: SwitchPreview;
  /** Join again once it has ended. */
  rejoinHref?: string;
  /** Back to the buyer's purchases. */
  backHref?: string;
  /** The page heading's level: `h1` on a page of its own. */
  headingAs?: 'h1' | 'h2';
  labels?: Partial<SubscriptionManageLabels>;
  /** The locale for dates; the page's language when unset. */
  locale?: string;
  className?: string;
}) {
  const words = usePageWords('subscriptionManage', labels);
  const shownLocale = usePageLocale(locale);
  const shown = subscriptionStatus(status);
  const subHeading = headingAs === 'h1' ? 'h2' : 'h3';
  const trialDate = when(trialEnds, shownLocale);
  const endDate = when(endsOn, shownLocale);
  const statusWords =
    shown === 'trial'
      ? trialDate
        ? fill(words.trial, { date: trialDate })
        : words.trialNoDate
      : shown === 'ending'
        ? endDate
          ? fill(words.ending, { date: endDate })
          : words.active
        : shown === 'payment-failed'
          ? words.paymentFailed
          : shown === 'ended'
            ? words.ended
            : words.active;
  const chargeDate = nextCharge ? when(nextCharge.date, shownLocale) : null;
  const showCharge =
    (shown === 'trial' || shown === 'active' || shown === 'payment-failed') &&
    nextCharge &&
    filled(nextCharge.amount) &&
    chargeDate;
  const pay = shown === 'payment-failed' ? safeHref(payHref) : undefined;
  const live = shown !== 'ending' && shown !== 'ended';
  const tiers = live
    ? (Array.isArray(switchTiers) ? switchTiers : []).filter(
        (option) => filled(option?.tier) && !!sameSitePath(option.action)
      )
    : [];
  const previewTo =
    live && preview && filled(preview.tier) && filled(preview.today)
      ? sameSitePath(preview.action)
      : undefined;
  const previewFrom = preview ? when(preview.from, shownLocale) : null;
  return (
    <section
      data-buyer="membership"
      data-membership-status={shown}
      className={cn('text-site-text flex min-w-0 flex-col gap-5', className)}
    >
      <SiteHeading as={headingAs} size="lg" className="break-words">
        {words.title}
      </SiteHeading>
      <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
        <dt className="text-site-text-2">{words.plan}</dt>
        <dd className="m-0 font-semibold break-words">{tier}</dd>
        <dt className="text-site-text-2">{words.status}</dt>
        <dd className="m-0">
          <StatePill state={shown} strong={shown === 'payment-failed'}>
            {statusWords}
          </StatePill>
        </dd>
        {showCharge ? (
          <>
            <dt className="text-site-text-2">{words.nextCharge}</dt>
            <dd className="m-0 tabular-nums" data-next-charge="">
              {fill(words.chargeOn, {
                amount: nextCharge!.amount,
                date: chargeDate,
              })}
            </dd>
          </>
        ) : null}
      </dl>
      {shown === 'payment-failed' ? (
        <div
          className="bg-site-surface-2 rounded-block-inner flex flex-col gap-3 p-4"
          role="status"
          data-payment-failed=""
        >
          <SiteText className="text-sm font-semibold">
            {words.failedLine}
          </SiteText>
          {pay ? (
            <SiteLinkButton
              href={pay}
              newTab={false}
              fullWidth
              action="pay_now"
            >
              {words.payNow}
            </SiteLinkButton>
          ) : null}
        </div>
      ) : null}
      {previewTo ? (
        <form
          method="post"
          action={previewTo}
          className="border-site-border rounded-block-inner flex flex-col gap-4 border p-4"
          data-switch-preview=""
        >
          <HiddenFields fields={preview!.fields} />
          <SiteHeading as={subHeading} size="sm" className="break-words">
            {fill(words.previewTitle, { tier: preview!.tier })}
          </SiteHeading>
          <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            <dt className="text-site-text-2">{words.today}</dt>
            <dd className="m-0 font-semibold tabular-nums" data-charge-today="">
              {preview!.today}
            </dd>
            {filled(preview!.then) ? (
              <>
                <dt className="text-site-text-2">{words.then}</dt>
                <dd className="m-0 tabular-nums">
                  {previewFrom
                    ? fill(words.chargeOn, {
                        amount: preview!.then,
                        date: previewFrom,
                      })
                    : preview!.then}
                </dd>
              </>
            ) : null}
          </dl>
          <SiteButton type="submit" size="lg" fullWidth action="switch_tier">
            {fill(words.confirm, { tier: preview!.tier })}
          </SiteButton>
          <BackLink href={preview!.backHref}>
            {fill(words.notNow, { tier })}
          </BackLink>
        </form>
      ) : (
        <>
          {tiers.length ? (
            <div className="flex flex-col gap-3" data-switch-tiers="">
              <SiteHeading as={subHeading} size="sm">
                {words.change}
              </SiteHeading>
              <ul className="m-0 flex list-none flex-col gap-3 p-0">
                {tiers.map((option, i) => (
                  <li key={i} className="flex flex-col gap-1">
                    <OneButtonForm
                      form={option}
                      action="preview_switch"
                      data="switch-tier"
                    >
                      {fill(words.switchTo, { tier: option.tier })}
                    </OneButtonForm>
                    {filled(option.detail) ? (
                      <SiteText muted className="text-sm">
                        {option.detail}
                      </SiteText>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {live && sameSitePath(cancel?.action) ? (
            <div className="flex flex-col gap-1">
              <OneButtonForm
                form={cancel}
                action="cancel_membership"
                data="cancel"
              >
                {words.cancel}
              </OneButtonForm>
              {chargeDate ? (
                <SiteText muted className="text-sm">
                  {fill(words.cancelHint, { date: chargeDate })}
                </SiteText>
              ) : null}
            </div>
          ) : null}
          {shown === 'ending' ? (
            <div className="flex flex-col gap-3">
              {endDate ? (
                <SiteText>{fill(words.endingLine, { date: endDate })}</SiteText>
              ) : null}
              <OneButtonForm
                form={keep}
                variant="solid"
                action="keep_membership"
                data="keep"
              >
                {words.keep}
              </OneButtonForm>
            </div>
          ) : null}
          {shown === 'ended' ? (
            <div className="flex flex-col gap-3">
              <SiteText>{words.endedLine}</SiteText>
              {sameSitePath(rejoinHref) ? (
                <SiteLinkButton
                  href={sameSitePath(rejoinHref)}
                  newTab={false}
                  fullWidth
                  action="rejoin"
                >
                  {words.rejoin}
                </SiteLinkButton>
              ) : null}
            </div>
          ) : null}
        </>
      )}
      <BackLink href={backHref}>{words.back}</BackLink>
    </section>
  );
}

/* Members only ----------------------------------------------------------- */

/**
 * The page only members see: its heading, the buyer's tier, the
 * members-only sections as `children`, an optional community link and
 * "Manage your membership".
 */
export function MembersArea({
  title,
  tier,
  children,
  communityHref,
  manageHref,
  headingAs = 'h1',
  labels,
  className,
}: {
  /** The page's heading; "Members area" when unset. */
  title?: string;
  /** The buyer's tier, as "Supporter". */
  tier?: string;
  /** The members-only sections. */
  children?: ReactNode;
  /** Where members talk: a page on this site or another. */
  communityHref?: string;
  /** The membership page: a path on this same site. */
  manageHref?: string;
  /** The page heading's level: `h1` on a page of its own. */
  headingAs?: 'h1' | 'h2';
  labels?: Partial<MembersAreaLabels>;
  className?: string;
}) {
  const words = usePageWords('membersArea', labels);
  const community = safeHref(communityHref);
  const manage = sameSitePath(manageHref);
  return (
    <section
      data-buyer="members"
      className={cn('text-site-text flex min-w-0 flex-col gap-6', className)}
    >
      <div className="flex flex-col gap-1">
        <SiteHeading as={headingAs} size="lg" className="break-words">
          {filled(title) ? title : words.title}
        </SiteHeading>
        {filled(tier) ? (
          <SiteText muted className="text-sm break-words" data-members-tier="">
            {fill(words.tier, { tier })}
          </SiteText>
        ) : null}
      </div>
      {children ? (
        <div className="flex min-w-0 flex-col gap-6" data-members-content="">
          {children}
        </div>
      ) : null}
      {community || manage ? (
        <div className="flex flex-col gap-3 sm:flex-row" data-members-links="">
          {community ? (
            <SiteLinkButton
              href={community}
              variant="outline"
              fullWidth
              icon={<PeopleIcon size={16} />}
              action="open_community"
            >
              {words.community}
            </SiteLinkButton>
          ) : null}
          {manage ? (
            <SiteLinkButton
              href={manage}
              newTab={false}
              variant="text"
              fullWidth
              action="manage_membership"
            >
              {words.manage}
            </SiteLinkButton>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
