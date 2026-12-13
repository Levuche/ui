import { TitleWords } from '../molecules/highlighted-text';
import type { CSSProperties, ReactNode } from 'react';
import { Block, type BlockRootProps } from '../atoms/block';
import { SiteLink } from '../atoms/link';
import { SectionBadge } from '../atoms/section-badge';
import { Thumb, type ThumbRatio } from '../atoms/thumb';
import { cardActions } from '../system/card-actions';
import { cleanCardMedia } from '../system/card-media';
import { cleanCardPrice } from '../system/card-price';
import { cn } from '../system/cn';
import {
  collectionEnd,
  collectionItems,
  type CollectionColumns,
  type CollectionEnd,
  type CollectionItem,
  type CollectionLayout,
  type ShownCollectionItem,
  ITEM_TITLE_WEIGHTS,
  type ItemTitleWeight,
} from '../system/collection';
import {
  cleanTextStyle,
  textStyleCss,
  type TextStyle,
} from '../system/text-style';
import { editable, editPath } from '../system/edit';
import { filled } from '../system/filled';
import {
  COLLECTION_LAYOUT,
  itemLayout,
  itemLayoutFromCollection,
  itemPictureSizes,
  type ItemLayout,
  type ItemLayoutProps,
} from '../system/item-layout';
import { usePageWords } from '../system/page-words';
import { sellJson } from '../system/sell';
import { surfaceProps } from '../system/surface';
import { WORDS_EN } from '../system/words/en';
import { CardActions } from '../molecules/card-actions';
import { MediaBeside } from '../molecules/card-media';
import { CardPriceView } from '../molecules/card-price';
import { priceStyleProps, type PriceStyle } from '../system/price-style';
import type { HeadingTag } from '../molecules/item-head';
import { ItemList } from '../molecules/item-list';
import { SellButton, type SellProps } from '../molecules/sell-button';

/** The words a collection shows. */
export type CollectionLabels = {
  /** What screen readers call it when it has no title. */
  name: string;
};

export const COLLECTION_LABELS: CollectionLabels = WORDS_EN.collection;

/** An item with a picture stays at least this wide, in rem. */
const COLLECTION_MIN_WIDTH = 8;

const CARD =
  'bg-site-surface text-site-text rounded-block relative flex h-full flex-col gap-2 p-3 no-underline';

type ItemContext = {
  layout: ItemLayout;
  ratio: ThumbRatio;
  buttonLabel: ReactNode;
  /** Every item's title and detail line, as their own text style. */
  titleCss?: CSSProperties;
  detailCss?: CSSProperties;
  /** Prices as pills, at the end of each row in a list (price-style.ts). */
  pill?: boolean;
  /** The items' titles at their own weight. */
  titleWeight?: ItemTitleWeight;
} & Pick<SellProps, 'sellLabels' | 'renderBuy'>;

/**
 * One item: a small card made from the groups every card shares (see
 * collection.ts). The whole card is its link when it has nothing else to
 * press; with buttons or a product to buy, its title is the link instead,
 * as a link can't hold another one.
 */
function ItemCard({
  item,
  layout,
  ratio,
  buttonLabel,
  sellLabels,
  renderBuy,
  titleCss,
  detailCss,
  pill,
  titleWeight,
}: ItemContext & { item: ShownCollectionItem }) {
  const weight = titleWeight ? { style: { fontWeight: titleWeight } } : {};
  const path = editPath('items', item.index) ?? 'items';
  const selling = Boolean(sellJson(item.sell));
  const media = cleanCardMedia(item.media);
  // A product brings its own price (selling rule 2): no typed one beside it.
  const price = selling ? null : cleanCardPrice(item.price);
  const buttons = cardActions(item.actions).length > 0;
  const href = filled(item.href) ? item.href : undefined;
  const whole = Boolean(href) && !selling && !buttons;
  // In a list, a price drawn as a pill goes to the end of the row.
  const priceAtEnd = Boolean(pill && price && layout.as === 'stack');
  const Tag = whole ? 'span' : 'div';
  const { style, ...surface } = surfaceProps(item.surface);
  const link = {
    newTab: item.newTab,
    sponsored: item.sponsored,
    nofollow: item.nofollow,
    opens: item.opens,
  };

  const title =
    href && !whole && !selling ? (
      <SiteLink
        {...editable(`${path}.href`, 'link')}
        href={href}
        {...link}
        action="view_item"
        className="text-site-text font-semibold underline-offset-2 hover:underline"
        {...weight}
      >
        <span
          data-part="title"
          {...editable(`${path}.title`)}
          className={TITLE_WRAP}
          style={titleCss}
        >
          {item.title}
        </span>
      </SiteLink>
    ) : (
      <Tag
        data-part="title"
        {...editable(`${path}.title`)}
        className={cn('font-semibold', TITLE_WRAP)}
        style={
          titleWeight ? { ...titleCss, fontWeight: titleWeight } : titleCss
        }
      >
        {item.title}
      </Tag>
    );
  const words = (
    <>
      {title}
      {filled(item.detail) ? (
        <Tag
          data-part="detail"
          {...editable(`${path}.detail`, 'longText')}
          className="text-site-text-2 text-sm whitespace-pre-line"
          style={detailCss}
        >
          {item.detail}
        </Tag>
      ) : null}
      {priceAtEnd ? null : (
        <CardPriceView price={price} edit={`${path}.price`} />
      )}
    </>
  );
  const wordsBox = media ? (
    <MediaBeside
      media={media}
      edit={`${path}.media`}
      as={Tag}
      className="min-w-0 flex-1"
    >
      {words}
    </MediaBeside>
  ) : (
    <Tag className="flex min-w-0 flex-1 flex-col gap-1">{words}</Tag>
  );
  const list = layout.as === 'stack';
  const picture = item.image ? (
    <Thumb
      src={item.image}
      alt={item.imageAlt ?? ''}
      ratio={list ? 'square' : ratio}
      sizes={list ? '56px' : itemPictureSizes(layout)}
      className={list ? 'size-14' : 'w-full'}
      marks={editable(`${path}.image`, 'picture')}
    />
  ) : null;
  const body = (
    <>
      <SectionBadge badge={item.tag} edit={`${path}.tag`} />
      {list ? (
        <Tag className="flex items-center gap-3">
          {picture}
          {wordsBox}
          {priceAtEnd ? (
            <CardPriceView
              price={price}
              edit={`${path}.price`}
              className="flex-none"
            />
          ) : null}
        </Tag>
      ) : (
        <>
          {picture}
          {wordsBox}
        </>
      )}
    </>
  );
  const card = {
    'data-item-card': '',
    'data-part': 'card' as const,
    ...surface,
    style,
  };

  if (whole) {
    return (
      <SiteLink
        {...editable(`${path}.href`, 'link')}
        {...card}
        href={href}
        {...link}
        action="view_item"
        className={cn(CARD, 'w-full text-start')}
      >
        {body}
      </SiteLink>
    );
  }
  return (
    <div {...card} className={CARD}>
      {body}
      {selling ? (
        <SellButton
          edit={{ href: `${path}.href`, sell: `${path}.sell` }}
          sell={item.sell}
          sellState={item.sellState}
          sellLabels={sellLabels}
          buyHref={item.buyHref}
          renderBuy={renderBuy}
          href={href}
          {...link}
          size="sm"
          className="mt-auto"
        >
          <span {...editable('buttonLabel')}>{buttonLabel}</span>
        </SellButton>
      ) : (
        <CardActions
          actions={item.actions}
          edit={`${path}.actions`}
          className="mt-auto"
        />
      )}
    </div>
  );
}

/**
 * The row after the items, as "or get all 13 for $49": its words, a price
 * and a button. With a product it sells it; with a link and no words for a
 * button, the whole row is the link.
 */
function EndRow({
  end,
  buttonLabel,
  sellLabels,
  renderBuy,
}: { end: CollectionEnd; buttonLabel: ReactNode } & Pick<
  SellProps,
  'sellLabels' | 'renderBuy'
>) {
  const selling = Boolean(sellJson(end.sell));
  const media = cleanCardMedia(end.media);
  const price = selling ? null : cleanCardPrice(end.price);
  const href = filled(end.href) ? end.href : undefined;
  const ownLabel = filled(end.buttonLabel) ? end.buttonLabel : undefined;
  const whole = Boolean(href) && !selling && !ownLabel;
  const Tag = whole ? 'span' : 'div';
  const link = {
    newTab: end.newTab,
    sponsored: end.sponsored,
    nofollow: end.nofollow,
    opens: end.opens,
  };
  const words = (
    <>
      <Tag data-part="title" {...editable('end.title')} className="font-bold">
        {end.title}
      </Tag>
      {filled(end.detail) ? (
        <Tag
          data-part="detail"
          {...editable('end.detail', 'longText')}
          className="text-site-text-2 text-sm whitespace-pre-line"
        >
          {end.detail}
        </Tag>
      ) : null}
      <CardPriceView price={price} edit="end.price" />
    </>
  );
  const wordsBox = media ? (
    <MediaBeside
      media={media}
      edit="end.media"
      as={Tag}
      className="min-w-48 flex-1"
    >
      {words}
    </MediaBeside>
  ) : (
    <Tag className="flex min-w-48 flex-1 flex-col gap-1">{words}</Tag>
  );
  const row =
    'bg-site-surface text-site-text rounded-block border-site-button flex flex-wrap items-center gap-3 border-2 p-3 no-underline';
  if (whole) {
    return (
      <SiteLink
        {...editable('end.href', 'link')}
        data-collection-end=""
        href={href}
        {...link}
        action="view_bundle"
        className={cn(row, 'w-full text-start')}
      >
        {wordsBox}
      </SiteLink>
    );
  }
  return (
    <div data-collection-end="" className={row}>
      {wordsBox}
      <SellButton
        edit={{ href: 'end.href', sell: 'end.sell' }}
        sell={end.sell}
        sellState={end.sellState}
        sellLabels={sellLabels}
        buyHref={end.buyHref}
        renderBuy={renderBuy}
        href={href}
        {...link}
        size="sm"
        fullWidth={false}
        action={selling ? 'buy' : 'view_bundle'}
      >
        {ownLabel ? (
          <span {...editable('end.buttonLabel')}>{ownLabel}</span>
        ) : (
          <span {...editable('buttonLabel')}>{buttonLabel}</span>
        )}
      </SellButton>
    </div>
  );
}

/**
 * Many items in one section (see collection.ts): each with a picture, a
 * title, a price and a link, as a list, a grid or a row to scroll through,
 * with an optional closing row such as a bundle of them all. The row to
 * scroll runs no script and never moves by itself: Tab reaches it, the arrow
 * keys scroll it, and each item snaps into place.
 */
/**
 * A card's title keeps its words whole and only breaks a word too long for
 * the whole line (ui#361). With the block's `anywhere` a title beside a
 * price or in a two-up grid on a phone could be squeezed until ordinary
 * words split.
 */
const TITLE_WRAP = '[overflow-wrap:break-word]';

/**
 * A card's title at its own size, but never so big on a narrow card that
 * ordinary words break in the middle (ui#361). Above 24 px it shrinks with
 * the card, to a ninth of one item's share of the width (`--items-n` side
 * by side), and never below 18 px. A wide card keeps the size it was given,
 * and so does every title of 24 px or less, as on pages saved before.
 */
export function cardTitleCss(style: unknown): CSSProperties | undefined {
  const css = textStyleCss(style);
  const size = cleanTextStyle(style)?.size;
  if (!css || size === undefined || size <= 24) return css;
  return {
    ...css,
    fontSize: `min(${String(css.fontSize)}, max(1.125rem, calc(100cqi / var(--items-n, 1) / 9)))`,
  };
}

export function Collection({
  title,
  highlight,
  detail,
  items,
  layout: oldLayout,
  columns: oldColumns,
  itemLayout: as,
  perPhone,
  perTablet,
  perComputer,
  peek,
  arrows,
  dots,
  ratio = 'square',
  end,
  buttonLabel: buttonLabelProp,
  sellLabels,
  renderBuy,
  titleStyle,
  detailStyle,
  labels,
  headingAs: Heading = 'h3',
  priceStyle,
  itemTitleWeight,
  ...root
}: BlockRootProps &
  ItemLayoutProps &
  Pick<SellProps, 'sellLabels' | 'renderBuy'> & {
    title?: string;
    /** Words of the title to set apart (see HIGHLIGHT_SETTING). */
    highlight?: string;
    detail?: ReactNode;
    items: CollectionItem[];
    /**
     * @deprecated Use `itemLayout` and the counts for each screen. Read
     * only when `itemLayout` is left out (see itemLayoutFromCollection).
     */
    layout?: CollectionLayout;
    /** @deprecated As `layout`: use `perTablet` and `perComputer`. */
    columns?: CollectionColumns;
    /** The shape of each item's picture, unless one sits under another. */
    ratio?: ThumbRatio;
    /** A row after the items, as a bundle of them all. */
    end?: CollectionEnd;
    /** The words on each buy button, for items that sell a product. */
    buttonLabel?: ReactNode;
    /** Every item's title, as its own text style (see text-style.ts). */
    titleStyle?: TextStyle;
    /** Every item's detail line, as its own text style. */
    detailStyle?: TextStyle;
    labels?: Partial<CollectionLabels>;
    headingAs?: HeadingTag;
    /** Prices on a line under the words, or as pills (see price-style.ts). */
    priceStyle?: PriceStyle;
    /** How heavy each item's title is. Left out, semibold. */
    itemTitleWeight?: ItemTitleWeight;
  }) {
  const words = usePageWords('collection', labels);
  const own = usePageWords('props');
  const buttonLabel = buttonLabelProp === undefined ? own.buy : buttonLabelProp;
  const shown = collectionItems(items);
  const closing = collectionEnd(end);
  // Nothing to show takes no space (rule 12).
  if (!shown.length && !closing) return null;
  // A page saved before the shared layouts draws as it did.
  const layout = itemLayout(
    {
      ...(as === undefined
        ? itemLayoutFromCollection(oldLayout, oldColumns)
        : { itemLayout: as }),
      ...(perPhone === undefined ? {} : { perPhone }),
      ...(perTablet === undefined ? {} : { perTablet }),
      ...(perComputer === undefined ? {} : { perComputer }),
      peek,
      arrows,
      dots,
    },
    COLLECTION_LAYOUT
  );
  const { style: pillVars, ...pillMark } = priceStyleProps(priceStyle);
  const pill = 'data-price-pill' in pillMark;
  const titleWeight = ITEM_TITLE_WEIGHTS.includes(
    itemTitleWeight as ItemTitleWeight
  )
    ? itemTitleWeight
    : undefined;
  const context: ItemContext = {
    layout,
    ratio,
    buttonLabel,
    sellLabels,
    renderBuy,
    titleCss: cardTitleCss(titleStyle),
    detailCss: textStyleCss(detailStyle),
    ...(pill ? { pill } : {}),
    ...(titleWeight ? { titleWeight } : {}),
  };
  const cards = shown.map((item) => (
    <ItemCard key={`${item.index}-${item.title}`} item={item} {...context} />
  ));
  const name = filled(title) ? title : words.name;

  return (
    <Block
      name="collection"
      defaults={{ tone: 'plain' }}
      data-layout={layout.as}
      {...root}
      {...pillMark}
      {...(pill ? { style: { ...pillVars, ...root.style } } : {})}
    >
      {filled(title) ? (
        <Heading
          data-part="title"
          {...editable('title')}
          className="text-block-title m-0 font-bold"
        >
          <TitleWords text={title} highlight={highlight} />
        </Heading>
      ) : null}
      {filled(detail) ? (
        <p
          data-part="detail"
          {...editable('detail', 'longText')}
          className="text-site-text-2 m-0 whitespace-pre-line"
        >
          {detail}
        </p>
      ) : null}
      {shown.length ? (
        <ItemList
          layout={layout}
          name={name}
          label={filled(title) ? undefined : name}
          gap={layout.as === 'stack' ? 0.5 : undefined}
          minWidth={COLLECTION_MIN_WIDTH}
        >
          {cards}
        </ItemList>
      ) : null}
      {closing ? (
        <EndRow
          end={closing}
          buttonLabel={buttonLabel}
          sellLabels={sellLabels}
          renderBuy={renderBuy}
        />
      ) : null}
    </Block>
  );
}
