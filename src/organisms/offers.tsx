import { TitleWords } from '../molecules/highlighted-text';
import type { FormEventHandler, ReactNode } from 'react';
import { Block, type BlockRootProps } from '../atoms/block';
import type { SiteButtonVariant } from '../atoms/button';
import { ClockIcon } from '../atoms/icons';
import { Badge, Ribbon } from '../atoms/text';
import { cleanCardMedia, type CardMedia } from '../system/card-media';
import { cn } from '../system/cn';
import { editable, type EditPaths } from '../system/edit';
import type { LinkBehavior } from '../system/href';
import type { FormStatus } from '../system/state';
import { MediaBeside } from '../molecules/card-media';
import { CheckList } from '../molecules/check-list';
import {
  EMAIL_FORM_LABELS,
  EmailForm,
  type EmailFormLabels,
} from '../molecules/email-form';
import {
  ItemHead,
  type HeadingTag,
  type SubHeadingTag,
} from '../molecules/item-head';
import { Price } from '../molecules/price';
import {
  SellButton,
  SellField,
  type SellProps,
} from '../molecules/sell-button';
import { sellJson, type SellLabels } from '../system/sell';
import { fewLeft } from '../molecules/product-facts';
import type { ImageSrc } from '../system/image';
import { usePageLocale, usePageWords } from '../system/page-words';
import { WORDS_EN, type PageWords } from '../system/words/en';
import { filled } from '../system/filled';

/**
 * A call or session to book: what it is, how long, the price, and a link to
 * the booking page or, with `sell`, to the app's buy page for the creator's
 * booking item, whose price then comes from the item.
 */
export function BookingCard({
  title,
  highlight,
  detail,
  duration,
  price,
  href,
  sell,
  sellState,
  sellLabels,
  buyHref,
  renderBuy,
  buttonLabel: buttonLabelProp,
  buttonVariant = 'solid',
  buttonArrow = false,
  image,
  media,
  headingAs = 'h3',
  newTab,
  sponsored,
  nofollow,
  opens,
  ...root
}: BlockRootProps &
  LinkBehavior &
  SellProps & {
    title: string;
    /** Words of the title to set apart (see HIGHLIGHT_SETTING). */
    highlight?: string;
    detail?: ReactNode;
    /** As "30 min". Left out or blank, no length shows. */
    duration?: string;
    /**
     * As "$40" or "Free". Left out or blank, no price shows (a product
     * brings its own).
     */
    price?: string;
    /** The booking page. Not needed with `sell`. */
    href?: string;
    buttonLabel?: string;
    buttonVariant?: SiteButtonVariant;
    /** Ends the button with an arrow (see BUTTON_ARROW_SETTING). */
    buttonArrow?: boolean;
    image?: ImageSrc | null;
    /**
     * A picture, icon, photo, stack or fan beside the title, in place of
     * `image` (see card-media.ts).
     */
    media?: CardMedia;
    headingAs?: HeadingTag;
  }) {
  const own = usePageWords('props');
  const buttonLabel =
    buttonLabelProp === undefined ? own.bookCall : buttonLabelProp;
  const shownMedia = cleanCardMedia(media);
  const head = (
    <ItemHead
      title={<TitleWords text={title} highlight={highlight} />}
      detail={detail}
      image={shownMedia ? undefined : image}
      headingAs={headingAs}
      edit={{ title: 'title', detail: 'detail', image: 'image' }}
    />
  );
  return (
    <Block
      as="article"
      name="booking-card"
      presenceOnPicture={shownMedia !== null}
      {...root}
    >
      {shownMedia ? (
        <MediaBeside media={shownMedia} presence={root.presence}>
          {head}
        </MediaBeside>
      ) : (
        head
      )}
      {/* Either one may be left out (gap 3 of the Gui Paulino rebuild). */}
      {filled(duration) || filled(price) ? (
        <p className="m-0 flex items-center justify-between gap-3 text-sm">
          {filled(duration) ? (
            <span className="text-site-text-2 inline-flex items-center gap-1.5">
              <ClockIcon size={16} />
              <span data-part="meta" {...editable('duration')}>
                {duration}
              </span>
            </span>
          ) : null}
          {filled(price) ? (
            <Price
              value={price}
              locked={sellJson(sell) ? 'sell' : undefined}
              edit={{ value: 'price' }}
              className={filled(duration) ? undefined : 'ms-auto'}
            />
          ) : null}
        </p>
      ) : null}
      <SellButton
        edit={{ href: 'href', sell: 'sell' }}
        href={href}
        sell={sell}
        sellState={sellState}
        sellLabels={sellLabels}
        buyHref={buyHref}
        renderBuy={renderBuy}
        variant={buttonVariant}
        arrow={buttonArrow}
        newTab={newTab}
        sponsored={sponsored}
        nofollow={nofollow}
        opens={opens}
        action="book"
      >
        <span {...editable('buttonLabel')}>{buttonLabel}</span>
      </SellButton>
    </Block>
  );
}

type MembershipCardProps = BlockRootProps &
  LinkBehavior &
  SellProps & {
    /** With `was`, what the visitor saves ("Save {amount}"); null hides it. */
    saveLabel?: string | null;
    title: string;
    /** Words of the title to set apart (see HIGHLIGHT_SETTING). */
    highlight?: string;
    price: string;
    /** The price before a discount. */
    was?: string;
    /**
     * For a price that repeats, as "month": shown as "/ month". Left out or
     * empty, the price is paid once and no period shows.
     */
    period?: string;
    perks: ReactNode[];
    /** Where members join. Not needed with `sell`. */
    href?: string;
    buttonLabel?: string;
    /** Outlines the tier in the button colour, for the one to pick. */
    featured?: boolean;
    /** A pill on the featured tier, such as "Most popular". */
    featuredLabel?: string;
    /** A small tilted label over the top corner, such as "Best value". */
    ribbon?: ReactNode;
    /** A picture, icon, photo, stack or fan beside the tier's name and price (see card-media.ts). */
    media?: CardMedia;
    headingAs?: HeadingTag | SubHeadingTag;
  };

/** The parts of a membership tier edit mode marks (see edit.ts). */
export type MembershipEditPaths = EditPaths<
  | 'title'
  | 'price'
  | 'was'
  | 'period'
  | 'perks'
  | 'buttonLabel'
  | 'featuredLabel'
  | 'ribbon'
  | 'href'
  | 'sell'
>;

const MEMBERSHIP_EDIT: MembershipEditPaths = {
  href: 'href',
  sell: 'sell',
  title: 'title',
  price: 'price',
  was: 'was',
  period: 'period',
  perks: 'perks',
  buttonLabel: 'buttonLabel',
  featuredLabel: 'featuredLabel',
  ribbon: 'ribbon',
};

/** A membership tier: the price per period, what members get and a link. */
export function MembershipCard(props: MembershipCardProps) {
  return <MembershipTier {...props} edit={MEMBERSHIP_EDIT} />;
}

/**
 * MembershipCard with the setting paths its parts are marked with, for a
 * block that shows tiers among its own settings, as PricingTable does.
 */
export function MembershipTier({
  title,
  highlight,
  price,
  was,
  period,
  perks,
  href,
  sell,
  sellState,
  sellLabels,
  buyHref,
  renderBuy,
  buttonLabel: buttonLabelProp,
  featured = false,
  featuredLabel,
  ribbon,
  media,
  headingAs: Heading = 'h3',
  newTab,
  sponsored,
  nofollow,
  opens,
  saveLabel,
  edit = {},
  ...root
}: MembershipCardProps & { edit?: MembershipEditPaths }) {
  const own = usePageWords('props');
  const buttonLabel =
    buttonLabelProp === undefined ? own.join : buttonLabelProp;
  const shownMedia = cleanCardMedia(media);
  const head = (
    <>
      <div className="flex items-center justify-between gap-2">
        <Heading
          data-part="title"
          {...editable(edit.title)}
          className="text-block-title m-0 font-bold"
        >
          <TitleWords text={title} highlight={highlight} />
        </Heading>
        {featured && featuredLabel ? (
          <Badge data-part="tag" {...editable(edit.featuredLabel)} tone="solid">
            {featuredLabel}
          </Badge>
        ) : null}
      </div>
      <p className="m-0">
        <Price
          saveLabel={saveLabel}
          value={price}
          was={was}
          period={period}
          size="lg"
          locked={sellJson(sell) ? edit.sell : undefined}
          edit={{
            save: 'saveLabel',
            value: edit.price,
            was: edit.was,
            period: edit.period,
          }}
        />
      </p>
    </>
  );
  return (
    <Block
      as="article"
      name="membership-card"
      presenceOnPicture={shownMedia !== null}
      {...root}
      className={cn(
        'relative border-2',
        featured ? 'border-site-button' : 'border-transparent',
        root.className
      )}
    >
      {filled(ribbon) ? (
        <Ribbon data-part="tag" {...editable(edit.ribbon)}>
          {ribbon}
        </Ribbon>
      ) : null}
      {shownMedia ? (
        <MediaBeside
          media={shownMedia}
          presence={root.presence}
          wordsClassName="gap-block-gap flex min-w-0 flex-1 flex-col"
        >
          {head}
        </MediaBeside>
      ) : (
        head
      )}
      <CheckList items={perks} path={edit.perks} />
      <SellButton
        edit={{ href: edit.href, sell: edit.sell }}
        href={href}
        sell={sell}
        sellState={sellState}
        sellLabels={sellLabels}
        buyHref={buyHref}
        renderBuy={renderBuy}
        variant={featured ? 'solid' : 'outline'}
        newTab={newTab}
        sponsored={sponsored}
        nofollow={nofollow}
        opens={opens}
        action="join"
      >
        <span {...editable(edit.buttonLabel)}>{buttonLabel}</span>
      </SellButton>
    </Block>
  );
}

/** The words a lead magnet shows. */
export type LeadMagnetLabels = EmailFormLabels & { free: string };

export const LEAD_MAGNET_LABELS: LeadMagnetLabels = {
  ...EMAIL_FORM_LABELS,
  button: WORDS_EN.props.sendIt,
  sent: WORDS_EN.props.sentCheckInbox,
  free: WORDS_EN.props.free,
};

/**
 * Something free in return for an email address, such as a guide: the
 * visitor types their address and the creator's app sends it. `status` is
 * how the send went (see EmailForm). With `sell` (the creator's free item),
 * the form also carries it, so the app can make the claim.
 */
export function LeadMagnet({
  title,
  highlight,
  detail,
  image,
  buttonLabel: buttonLabelProp,
  placeholder,
  labels,
  status,
  onSubmit,
  action,
  sell,
  headingAs = 'h3',
  ...root
}: BlockRootProps & {
  title: string;
  /** Words of the title to set apart (see HIGHLIGHT_SETTING). */
  highlight?: string;
  detail?: ReactNode;
  image?: ImageSrc | null;
  /** A free item to claim with the address. */
  sell?: SellProps['sell'];
  buttonLabel?: string;
  placeholder?: string;
  labels?: Partial<LeadMagnetLabels>;
  status?: FormStatus;
  onSubmit?: FormEventHandler<HTMLFormElement>;
  action?: string | ((data: FormData) => void | Promise<void>);
  headingAs?: HeadingTag;
}) {
  const own = usePageWords('props');
  const { free = own.free, ...formLabels } = labels ?? {};
  // The props win over `labels`, as for every other block.
  const buttonLabel = buttonLabelProp ?? formLabels.button ?? own.sendIt;
  return (
    <Block as="article" name="lead-magnet" {...root}>
      <ItemHead
        title={<TitleWords text={title} highlight={highlight} />}
        detail={detail}
        eyebrow={free}
        image={image}
        media="top"
        headingAs={headingAs}
        edit={{
          title: 'title',
          detail: 'detail',
          eyebrow: 'labels.free',
          image: 'image',
        }}
      />
      <EmailForm
        layout="stack"
        status={status}
        action={action}
        onSubmit={onSubmit}
        labels={{
          sent: own.sentCheckInbox,
          ...formLabels,
          button: buttonLabel,
          ...(placeholder ? { placeholder } : {}),
        }}
        edit={{
          button: buttonLabelProp ? 'buttonLabel' : 'labels.button',
          sent: 'labels.sent',
          error: 'labels.error',
        }}
      >
        <SellField sell={sell} />
      </EmailForm>
    </Block>
  );
}

/** One package of a service, from the app, as "Basic" at "$40". */
export type ServiceTier = { name: string; price: string };

export const MOST_SERVICE_TIERS = 3;
export const MOST_SERVICE_INCLUDES = 6;

/** The words a service card writes itself, in the page's language. */
export type ServiceCardLabels = PageWords['serviceCard'];

export const SERVICE_CARD_LABELS: ServiceCardLabels = WORDS_EN.serviceCard;

/**
 * The words for when a service can't be requested, in place of a shop's:
 * "Not taking requests right now" rather than "orders".
 */
export const SERVICE_SELL_LABELS: SellLabels = {
  ...WORDS_EN.sell,
  ...WORDS_EN.serviceClosed,
};

/** The packages that can be shown: a name and a price each, up to 3. */
export function cleanServiceTiers(
  tiers: readonly ServiceTier[] | undefined
): ServiceTier[] {
  if (!Array.isArray(tiers)) return [];
  return tiers
    .filter(
      (tier) =>
        tier &&
        typeof tier.name === 'string' &&
        tier.name.trim() &&
        typeof tier.price === 'string' &&
        tier.price.trim()
    )
    .slice(0, MOST_SERVICE_TIERS)
    .map((tier) => ({ name: tier.name.trim(), price: tier.price.trim() }));
}

/**
 * Work done for one buyer, such as a review, a portrait or a personal
 * video (ui#203): what they get, how long it takes, how many spots are
 * open, what it costs, and one button to the app's buy page. The price,
 * packages, delivery time, spots and deposit line come from the app; the
 * press is a plain link, so it works on a live page with no script.
 */
export function ServiceCard({
  title,
  highlight,
  detail,
  image,
  imageAlt = '',
  includes = [],
  price,
  was,
  saveLabel,
  tiers,
  deliveryDays,
  slotsLeft,
  lowSlotsAt,
  deposit,
  sell,
  sellState,
  sellLabels,
  buyHref,
  renderBuy,
  buttonLabel: buttonLabelProp,
  buttonVariant = 'solid',
  buttonArrow = false,
  labels,
  headingAs = 'h3',
  ...root
}: BlockRootProps &
  SellProps & {
    title: string;
    /** Words of the title to set apart (see HIGHLIGHT_SETTING). */
    highlight?: string;
    detail?: ReactNode;
    image?: ImageSrc | null;
    imageAlt?: string;
    /** "What you get", one line each, up to 6. */
    includes?: ReactNode[];
    /** From the product; with packages that differ, the lowest. */
    price?: string;
    was?: string;
    /** With `was`, what the visitor saves ("Save {amount}"); null hides it. */
    saveLabel?: string | null;
    /** Up to 3 packages, from the app; "From {price}" when they differ. */
    tiers?: readonly ServiceTier[];
    /** "Delivered within {n} days", from the app. */
    deliveryDays?: number;
    /** How many spots are open, from the app. */
    slotsLeft?: number;
    /** "Only {n} left" shows when `slotsLeft` is this many or fewer. */
    lowSlotsAt?: number;
    /** The app's words for the deposit, as "$20 now, the rest on delivery". */
    deposit?: string;
    buttonLabel?: string;
    buttonVariant?: SiteButtonVariant;
    /** Ends the button with an arrow (see BUTTON_ARROW_SETTING). */
    buttonArrow?: boolean;
    /** The card's own words: "What you get", delivery, spots, packages. */
    labels?: Partial<ServiceCardLabels>;
    headingAs?: HeadingTag;
  }) {
  const words = usePageWords('serviceCard', labels);
  const closedWords = usePageWords('serviceClosed');
  const sellWords = usePageWords('sell');
  const locale = usePageLocale();
  const count = (n: number) => {
    try {
      return new Intl.NumberFormat(locale).format(n);
    } catch {
      return String(n);
    }
  };
  const buttonLabel =
    buttonLabelProp === undefined ? words.request : buttonLabelProp;
  const packages = cleanServiceTiers(tiers);
  const shownPrice = filled(price) ? price : packages[0]?.price;
  const pricesDiffer = new Set(packages.map((tier) => tier.price)).size > 1;
  const days =
    typeof deliveryDays === 'number' &&
    Number.isInteger(deliveryDays) &&
    deliveryDays > 0 &&
    deliveryDays <= 3650
      ? deliveryDays
      : undefined;
  const left = fewLeft(slotsLeft, lowSlotsAt);
  const lines = includes
    .filter((line) => filled(line))
    .slice(0, MOST_SERVICE_INCLUDES);
  const selling = Boolean(sellJson(sell));
  return (
    <Block as="article" name="service-card" {...root}>
      <ItemHead
        title={<TitleWords text={title} highlight={highlight} />}
        detail={detail}
        image={image}
        imageAlt={imageAlt}
        media="top"
        headingAs={headingAs}
        edit={{ title: 'title', detail: 'detail', image: 'image' }}
      />
      {lines.length ? (
        <div className="flex flex-col gap-2">
          <p
            data-part="label"
            className="text-site-text m-0 text-sm font-semibold"
            {...editable('labels.whatYouGet')}
          >
            {words.whatYouGet}
          </p>
          <CheckList items={lines} path="includes" />
        </div>
      ) : null}
      {packages.length > 1 ? (
        <dl data-service-tiers="" className="m-0 flex flex-col gap-1 text-sm">
          {packages.map((tier) => (
            <div
              key={tier.name}
              className="flex items-baseline justify-between gap-3"
            >
              <dt className="text-site-text-2 min-w-0 break-words">
                {tier.name}
              </dt>
              <dd className="text-site-text m-0 font-semibold whitespace-nowrap tabular-nums">
                {tier.price}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
      {days || left || filled(deposit) ? (
        <div className="flex flex-col gap-1 text-sm">
          {days ? (
            <p
              data-part="meta"
              data-delivery-days={days}
              className="text-site-text-2 m-0 inline-flex items-center gap-1.5"
            >
              <ClockIcon size={16} className="flex-none" />
              {(days === 1 ? words.deliveredDay : words.deliveredDays).replace(
                '{n}',
                count(days)
              )}
            </p>
          ) : null}
          {left ? (
            <p
              data-few-left={left}
              className="text-site-text m-0 font-semibold"
            >
              {words.onlyLeft.replace('{n}', count(left))}
            </p>
          ) : null}
          {filled(deposit) ? (
            <p data-service-deposit="" className="text-site-text-2 m-0">
              {deposit}
            </p>
          ) : null}
        </div>
      ) : null}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
        {filled(shownPrice) ? (
          <Price
            value={shownPrice}
            was={was}
            saveLabel={saveLabel}
            from={pricesDiffer ? words.from : undefined}
            size="lg"
            locked={selling ? 'sell' : undefined}
            edit={{ value: 'price', was: 'was', save: 'saveLabel' }}
          />
        ) : null}
        <SellButton
          edit={{ sell: 'sell' }}
          sell={sell}
          sellState={sellState}
          sellLabels={{
            ...sellWords,
            ...closedWords,
            ...sellLabels,
          }}
          buyHref={buyHref}
          renderBuy={renderBuy}
          variant={buttonVariant}
          arrow={buttonArrow}
          size="sm"
          fullWidth={false}
          action="request"
        >
          <span {...editable('buttonLabel')}>{buttonLabel}</span>
        </SellButton>
      </div>
    </Block>
  );
}
