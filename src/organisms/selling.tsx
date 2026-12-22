import type { ButtonHTMLAttributes, FormEventHandler, ReactNode } from 'react';
import { Block, type BlockRootProps } from '../atoms/block';
import {
  SiteButton,
  siteButtonClasses,
  type SiteButtonSize,
  type SiteButtonVariant,
} from '../atoms/button';
import { ClockIcon } from '../atoms/icons';
import { SiteLink } from '../atoms/link';
import { Badge, Ribbon } from '../atoms/text';
import { Thumb, type ThumbRatio } from '../atoms/thumb';
import { cn } from '../system/cn';
import { editable, editPath } from '../system/edit';
import type { LinkBehavior } from '../system/href';
import type { FormStatus } from '../system/state';
import { FormNotice } from '../molecules/form-notice';
import { ItemHead, type HeadingTag } from '../molecules/item-head';
import { Price } from '../molecules/price';
import {
  ProductFacts,
  ProductGallery,
  cleanProductImages,
  type ProductFactsLabels,
  type ProductFactsProps,
} from '../molecules/product-facts';
import {
  SellButton,
  SellField,
  type SellProps,
} from '../molecules/sell-button';
import { sellJson, type ItemSell, type SellState } from '../system/sell';
import type { ImageSrc } from '../system/image';
import { ItemList } from '../molecules/item-list';
import {
  PACK_LAYOUT,
  itemLayout,
  itemPictureSizes,
  takeItemLayout,
  type ItemLayoutProps,
} from '../system/item-layout';
import { WORDS_EN } from '../system/words/en';
import { usePageLocale, usePageWords } from '../system/page-words';
import { filled } from '../system/filled';

/**
 * A pack in a list: thumbnail, title, what's in it, price. The row links to
 * `href`, or with `sell` gets a small buy link to the app's buy page.
 */
export function PackRow({
  title,
  detail,
  price,
  was,
  image,
  href,
  newTab,
  sponsored,
  nofollow,
  opens,
  sell,
  sellState,
  sellLabels,
  buyHref,
  renderBuy,
  buttonLabel: buttonLabelProp,
  saveLabel,
  duration,
  ...root
}: BlockRootProps &
  LinkBehavior &
  SellProps & {
    /** With `was`, what the visitor saves ("Save {amount}"); null hides it. */
    saveLabel?: string | null;
    /** The words on the buy button, with `sell`. */
    buttonLabel?: ReactNode;
    title: string;
    detail?: ReactNode;
    /** How long a service takes, as "4.5 h", shown with a clock. */
    duration?: ReactNode;
    price: string;
    was?: string;
    image?: ImageSrc | null;
    href?: string;
  }) {
  const own = usePageWords('props');
  const buttonLabel = buttonLabelProp === undefined ? own.buy : buttonLabelProp;
  const selling = Boolean(sellJson(sell));
  const body = (
    <>
      <Thumb
        src={image}
        ratio="square"
        sizes="52px"
        className="size-13"
        marks={editable('image', 'picture')}
      />
      {/* The words and the price share a wrapping line: the words take at
          least 8rem, and when the price doesn't fit beside them it goes
          under them. With the price held beside them, a long price ("Pay
          what you want, from $1") left the title a few pixels wide, a
          letter a line (ui#514). */}
      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
        <span className="flex min-w-0 flex-[1_1_8rem] flex-col gap-0.5">
          <span
            data-part="title"
            {...editable('title')}
            className="font-semibold"
          >
            {title}
          </span>
          {filled(detail) ? (
            <span
              data-part="detail"
              {...editable('detail', 'longText')}
              className="text-site-text-2 text-sm whitespace-pre-line"
            >
              {detail}
            </span>
          ) : null}
          {filled(duration) ? (
            <span className="text-site-text-2 inline-flex items-center gap-1.5 text-sm">
              <ClockIcon size={14} className="flex-none" />
              <span data-part="meta" {...editable('duration')}>
                {duration}
              </span>
            </span>
          ) : null}
        </span>
        <Price
          saveLabel={saveLabel}
          value={price}
          was={was}
          locked={selling ? 'sell' : undefined}
          edit={{ save: 'saveLabel', value: 'price', was: 'was' }}
          className="max-w-full"
        />
      </span>
    </>
  );
  const row = 'text-site-text flex items-center gap-3 no-underline';
  return (
    <Block name="pack-row" {...root}>
      {selling ? (
        <div className="flex flex-wrap items-center gap-3">
          {/* The button goes under the row when less than 12rem is left
              beside it; a min-width of 12rem spilled out of a narrow card. */}
          <div className={cn(row, 'min-w-0 flex-[1_1_12rem]')}>{body}</div>
          <SellButton
            edit={{ sell: 'sell' }}
            sell={sell}
            sellState={sellState}
            sellLabels={sellLabels}
            buyHref={buyHref}
            renderBuy={renderBuy}
            size="sm"
            fullWidth={false}
          >
            <span {...editable('buttonLabel')}>{buttonLabel}</span>
          </SellButton>
        </div>
      ) : href ? (
        <SiteLink
          {...editable('href', 'link')}
          href={href}
          newTab={newTab}
          sponsored={sponsored}
          nofollow={nofollow}
          opens={opens}
          action="view_product"
          className={row}
        >
          {body}
        </SiteLink>
      ) : (
        <div className={row}>{body}</div>
      )}
    </Block>
  );
}

/** "I'll take it": the creator's buy button, in their colours and shape. */
export function BuyButton({
  variant = 'solid',
  size = 'lg',
  children: childrenProp,
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: SiteButtonVariant;
  size?: SiteButtonSize;
  loading?: boolean;
}) {
  const own = usePageWords('props');
  const children = childrenProp === undefined ? own.takeIt : childrenProp;
  return (
    <SiteButton
      type={type}
      variant={variant}
      size={size}
      action="buy"
      fullWidth
      {...props}
    >
      {children}
    </SiteButton>
  );
}

/** The words a checkout shows. */
export type PackCheckoutLabels = {
  /** Once the payment went through. */
  sent: ReactNode;
  error: ReactNode;
};

export const PACK_CHECKOUT_LABELS: PackCheckoutLabels = WORDS_EN.packCheckout;

/**
 * Checkout for a digital pack: the consent to start the download now (the
 * buyer gives up the 14-day right to cancel) must be ticked before the buy
 * button sends the form. `status` is how the payment went.
 *
 * For the app's own pages only (`appPagesOnly` in the registry): a
 * creator's page posts no form, so it sells with a link to its buy page,
 * and the consent box there is BuySummary's (ui#188).
 */
export function PackCheckout({
  price,
  consent: consentProp,
  buttonLabel,
  buttonVariant,
  labels,
  status = 'idle',
  onSubmit,
  action,
  sell,
  ...root
}: BlockRootProps & {
  price: string;
  /** The item the form buys, sent as a hidden `sell` field. */
  sell?: ItemSell;
  consent?: ReactNode;
  /** Defaults to "I'll take it, {price}". */
  buttonLabel?: ReactNode;
  buttonVariant?: SiteButtonVariant;
  labels?: Partial<PackCheckoutLabels>;
  status?: FormStatus;
  onSubmit?: FormEventHandler<HTMLFormElement>;
  action?: string | ((data: FormData) => void | Promise<void>);
}) {
  const own = usePageWords('props');
  const consent = consentProp === undefined ? own.consent : consentProp;
  const words = usePageWords('packCheckout', labels);
  return (
    <Block
      as="form"
      name="pack-checkout"
      data-action="buy"
      defaults={{ tone: 'plain' }}
      action={action}
      method={typeof action === 'string' ? 'post' : undefined}
      onSubmit={onSubmit}
      {...root}
    >
      <SellField sell={sell} />
      <label className="text-site-text-2 flex items-start gap-2.5 text-sm leading-normal">
        <input
          type="checkbox"
          name="consent"
          required
          className="accent-site-button m-0 size-5.5 flex-none"
        />
        <span
          data-part="text"
          {...editable('consent', 'longText')}
          className="whitespace-pre-line"
        >
          {consent}
        </span>
      </label>
      <BuyButton
        type="submit"
        variant={buttonVariant}
        loading={status === 'sending'}
      >
        <span {...editable('buttonLabel')}>
          {buttonLabel ?? own.takeItFor.replace('{price}', price)}
        </span>
      </BuyButton>
      <FormNotice
        status={status}
        sent={
          <span data-part="message" {...editable('labels.sent')}>
            {words.sent}
          </span>
        }
        error={
          <span data-part="message" {...editable('labels.error')}>
            {words.error}
          </span>
        }
      />
    </Block>
  );
}

/**
 * The featured pack: big picture, title, a line about it, price and buy. With
 * `sell` the buy link goes to the app's buy page and the price comes from
 * the product; with `href` it links to a checkout on another site.
 */
export function FeaturedPack({
  title,
  detail,
  duration,
  price,
  was,
  image,
  imageAlt = '',
  ratio,
  action,
  buttonLabel: buttonLabelProp,
  headingAs = 'h2',
  ribbon,
  sell,
  sellState,
  sellLabels,
  buyHref,
  renderBuy,
  saveLabel,
  href,
  newTab,
  sponsored,
  nofollow,
  opens,
  images,
  options,
  stockLeft,
  lowStockAt,
  shippingLine,
  priceFrom,
  productLabels,
  ...root
}: BlockRootProps &
  LinkBehavior &
  SellProps &
  ProductFactsProps & {
    /** The words for "From {price}", "Only {n} left" and the pictures. */
    productLabels?: Partial<ProductFactsLabels>;
    /** With `was`, what the visitor saves ("Save {amount}"); null hides it. */
    saveLabel?: string | null;
    /** A small tilted label over the top corner, such as "Most popular". */
    ribbon?: ReactNode;
    title: string;
    detail?: ReactNode;
    /** How long a service takes, as "4.5 h", shown with a clock. */
    duration?: ReactNode;
    price: string;
    was?: string;
    image?: ImageSrc | null;
    imageAlt?: string;
    ratio?: ThumbRatio;
    /**
     * The buy control. Defaults to a buy button for `sell`, a link to `href`,
     * or else a pill with `buttonLabel` that does nothing.
     */
    action?: ReactNode;
    /**
     * A checkout on another site, for a product you sell there.
     * Not used with `sell`.
     */
    href?: string;
    buttonLabel?: ReactNode;
    headingAs?: HeadingTag;
  }) {
  const own = usePageWords('props');
  const productWords = usePageWords('productFacts', productLabels);
  const buttonLabel =
    buttonLabelProp === undefined ? own.takeIt : buttonLabelProp;
  // The product's own pictures, from the app, come before the picture typed
  // into the section; several are a row to swipe.
  const pictures = cleanProductImages(images);
  const onePicture = pictures.length === 1 ? pictures[0] : null;
  return (
    <Block
      as="article"
      name="featured-pack"
      {...root}
      className={cn('relative', root.className)}
    >
      {filled(ribbon) ? (
        <Ribbon data-part="tag" {...editable('ribbon')}>
          {ribbon}
        </Ribbon>
      ) : null}
      {pictures.length > 1 ? (
        <ProductGallery
          images={pictures}
          title={title}
          ratio={ratio === undefined || ratio === 'auto' ? 'square' : ratio}
          labels={productLabels}
        />
      ) : null}
      <ItemHead
        title={title}
        detail={detail}
        image={
          pictures.length > 1
            ? null
            : onePicture
              ? onePicture.src
              : image === undefined
                ? null
                : image
        }
        imageAlt={onePicture ? onePicture.alt : imageAlt}
        ratio={ratio}
        media="top"
        headingAs={headingAs}
        edit={{
          title: 'title',
          detail: 'detail',
          image: pictures.length ? undefined : 'image',
        }}
      />
      <ProductFacts options={options} labels={productLabels} />
      {filled(duration) ? (
        <p className="text-site-text-2 m-0 inline-flex items-center gap-1.5 text-sm">
          <ClockIcon size={16} className="flex-none" />
          <span data-part="meta" {...editable('duration')}>
            {duration}
          </span>
        </p>
      ) : null}
      {/* In a narrow card the button goes under the price. Kept on one
          line with it, the button was squeezed until its words broke one
          letter a line (app#1039). */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <Price
          saveLabel={saveLabel}
          value={price}
          was={was}
          from={priceFrom ? productWords.from : undefined}
          size="lg"
          locked={sellJson(sell) ? 'sell' : undefined}
          edit={{ save: 'saveLabel', value: 'price', was: 'was' }}
        />
        {action ??
          (sell || href ? (
            <SellButton
              edit={{ href: 'href', sell: 'sell' }}
              sell={sell}
              sellState={sellState}
              sellLabels={sellLabels}
              buyHref={buyHref}
              renderBuy={renderBuy}
              href={href}
              newTab={newTab}
              sponsored={sponsored}
              nofollow={nofollow}
              opens={opens}
              size="sm"
              fullWidth={false}
            >
              <span {...editable('buttonLabel')}>{buttonLabel}</span>
            </SellButton>
          ) : (
            <span
              {...editable('buttonLabel')}
              data-part="button"
              className={siteButtonClasses({ size: 'sm' })}
            >
              {buttonLabel}
            </span>
          ))}
      </div>
      <ProductFacts
        stockLeft={stockLeft}
        lowStockAt={lowStockAt}
        shippingLine={shippingLine}
        labels={productLabels}
      />
    </Block>
  );
}

/** Smaller packs, two to a row unless set otherwise. */
export function PackGrid(
  props: BlockRootProps &
    ItemLayoutProps &
    Pick<SellProps, 'sellLabels' | 'renderBuy'> & {
      /** With `was`, what the visitor saves ("Save {amount}"); null hides it. */
      saveLabel?: string | null;
      /** The words for "From {price}" and "Only {n} left". */
      productLabels?: Partial<ProductFactsLabels>;
      packs: (LinkBehavior &
        ProductFactsProps & {
          title: string;
          price: string;
          was?: string;
          image?: ImageSrc | null;
          href?: string;
          /** Sells the creator's item, with a buy link on the tile. */
          sell?: ItemSell;
          sellState?: SellState;
          /**
           * This product's own buy page, from the app: the grid has one per
           * product, "/buy/<section>/<product>" (see `buyPath`).
           */
          buyHref?: string;
        })[];
      /** The words on each buy button, for packs with `sell`. */
      buttonLabel?: ReactNode;
    }
) {
  const [
    layoutProps,
    {
      packs,
      buttonLabel: buttonLabelProp,
      sellLabels,
      renderBuy,
      saveLabel,
      productLabels,
      ...root
    },
  ] = takeItemLayout(props);
  const layout = itemLayout(layoutProps, PACK_LAYOUT);
  const own = usePageWords('props');
  const productWords = usePageWords('productFacts', productLabels);
  const buttonLabel = buttonLabelProp === undefined ? own.buy : buttonLabelProp;
  return (
    <Block name="pack-grid" defaults={{ tone: 'plain' }} {...root}>
      <ItemList layout={layout} minWidth={8} className="text-sm">
        {packs.map(
          (
            {
              title,
              price,
              was,
              image,
              href,
              sell,
              sellState,
              images,
              options,
              stockLeft,
              lowStockAt,
              shippingLine,
              priceFrom,
              ...link
            },
            i
          ) => {
            const selling = Boolean(sellJson(sell));
            // The product's first picture, from the app, before the typed one.
            const first = cleanProductImages(images)[0];
            const body = (
              <>
                <Thumb
                  src={first ? first.src : image}
                  alt={first ? first.alt : undefined}
                  sizes={itemPictureSizes(layout)}
                  className="h-15 w-full"
                  marks={
                    first
                      ? undefined
                      : editable(editPath('packs', i, 'image'), 'picture')
                  }
                />
                <strong
                  data-part="title"
                  {...editable(editPath('packs', i, 'title'))}
                >
                  {title}
                </strong>
                <Price
                  saveLabel={saveLabel}
                  value={price}
                  was={was}
                  from={priceFrom ? productWords.from : undefined}
                  size="sm"
                  locked={selling ? editPath('packs', i, 'sell') : undefined}
                  edit={{
                    save: 'saveLabel',
                    value: editPath('packs', i, 'price'),
                    was: editPath('packs', i, 'was'),
                  }}
                />
                <ProductFacts
                  options={options}
                  stockLeft={stockLeft}
                  lowStockAt={lowStockAt}
                  shippingLine={shippingLine}
                  labels={productLabels}
                  size="sm"
                />
              </>
            );
            const tile =
              'bg-site-surface text-site-text rounded-block flex h-full flex-col gap-1.5 p-2.5 no-underline';
            const key = `${i}-${title}`;
            return selling ? (
              <div key={key} className={tile}>
                {body}
                <SellButton
                  edit={{ sell: editPath('packs', i, 'sell') }}
                  sell={sell}
                  sellState={sellState}
                  sellLabels={sellLabels}
                  buyHref={link.buyHref}
                  renderBuy={renderBuy}
                  size="sm"
                  className="mt-auto"
                >
                  <span {...editable('buttonLabel')}>{buttonLabel}</span>
                </SellButton>
              </div>
            ) : href ? (
              <SiteLink
                key={key}
                {...editable(editPath('packs', i, 'href'), 'link')}
                href={href}
                newTab={link.newTab}
                sponsored={link.sponsored}
                nofollow={link.nofollow}
                opens={link.opens}
                action="view_product"
                className={tile}
              >
                {body}
              </SiteLink>
            ) : (
              <div key={key} className={tile}>
                {body}
              </div>
            );
          }
        )}
      </ItemList>
    </Block>
  );
}

/** The words a credit pack shows. */
export type CreditPackLabels = {
  /** {n} is filled in. */
  credits: string;
  /** {n} is filled in. */
  bonus: string;
  button: string;
};

export const CREDIT_PACK_LABELS: CreditPackLabels = WORDS_EN.creditPack;

/**
 * A pack of credits: how many, any bonus, the price, how long they last and
 * a buy button. With `sell` (the creator's own item, such as ten coaching
 * credits) the button links to the app's buy page and the price comes from
 * the item; otherwise the button links to `href`.
 */
export function CreditPack({
  credits,
  bonus,
  price,
  was,
  detail,
  expires,
  href,
  sell,
  sellState,
  sellLabels,
  buyHref,
  renderBuy,
  featured = false,
  featuredLabel,
  labels,
  locale: localeProp,
  headingAs: Heading = 'h3',
  saveLabel,
  ...root
}: BlockRootProps &
  SellProps & {
    /** With `was`, what the visitor saves ("Save {amount}"); null hides it. */
    saveLabel?: string | null;
    credits: number;
    bonus?: number;
    /** As "₹499". */
    price: string;
    was?: string;
    detail?: ReactNode;
    /** As "Credits last a year". */
    expires?: ReactNode;
    href?: string;
    /** Outlines the pack in the button colour, for the one to pick. */
    featured?: boolean;
    featuredLabel?: string;
    labels?: Partial<CreditPackLabels>;
    locale?: string;
    headingAs?: HeadingTag;
  }) {
  const locale = usePageLocale(localeProp);
  const words = usePageWords('creditPack', labels);
  const count = new Intl.NumberFormat(locale);
  return (
    <Block
      as="article"
      name="credit-pack"
      {...root}
      className={cn(
        'border-2',
        featured ? 'border-site-button' : 'border-transparent',
        root.className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Heading
          data-part="value"
          {...editable('labels.credits')}
          className="text-block-title m-0 font-bold tabular-nums"
        >
          {words.credits.replace('{n}', count.format(credits))}
        </Heading>
        {featured && featuredLabel ? (
          <Badge data-part="tag" {...editable('featuredLabel')} tone="solid">
            {featuredLabel}
          </Badge>
        ) : bonus ? (
          <Badge data-part="tag" {...editable('labels.bonus')} tone="outline">
            {words.bonus.replace('{n}', count.format(bonus))}
          </Badge>
        ) : null}
      </div>
      {featured && featuredLabel && bonus ? (
        <p
          data-part="tag"
          {...editable('labels.bonus')}
          className="m-0 text-sm font-semibold"
        >
          {words.bonus.replace('{n}', count.format(bonus))}
        </p>
      ) : null}
      {filled(detail) ? (
        <p
          data-part="detail"
          {...editable('detail', 'longText')}
          className="text-site-text-2 m-0 text-sm whitespace-pre-line"
        >
          {detail}
        </p>
      ) : null}
      <p className="m-0">
        <Price
          saveLabel={saveLabel}
          value={price}
          was={was}
          size="lg"
          locked={sellJson(sell) ? 'sell' : undefined}
          edit={{ save: 'saveLabel', value: 'price', was: 'was' }}
        />
      </p>
      {filled(expires) ? (
        <p
          data-part="meta"
          {...editable('expires')}
          className="text-site-text-2 m-0 text-sm"
        >
          {expires}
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
        variant={featured ? 'solid' : 'outline'}
        action="buy_credits"
      >
        <span {...editable('labels.button')}>{words.button}</span>
      </SellButton>
    </Block>
  );
}
