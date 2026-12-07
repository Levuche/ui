import { TitleWords } from '../molecules/highlighted-text';
import type { ReactNode } from 'react';
import { Block, type BlockRootProps } from '../atoms/block';
import { SiteLink } from '../atoms/link';
import { SectionBadge } from '../atoms/section-badge';
import { Thumb, type ThumbRatio } from '../atoms/thumb';
import { cardActions } from '../system/card-actions';
import { cleanCardMedia } from '../system/card-media';
import { cleanCardPrice } from '../system/card-price';
import { cn } from '../system/cn';
import {
  collectionColumns,
  collectionEnd,
  collectionItems,
  collectionLayout,
  type CollectionColumns,
  type CollectionEnd,
  type CollectionItem,
  type CollectionLayout,
  type ShownCollectionItem,
} from '../system/collection';
import { editable, editPath } from '../system/edit';
import { filled } from '../system/filled';
import { columnSizes } from '../system/image';
import { usePageWords } from '../system/page-words';
import { sellJson } from '../system/sell';
import { surfaceProps } from '../system/surface';
import { WORDS_EN } from '../system/words/en';
import { CardActions } from '../molecules/card-actions';
import { MediaBeside } from '../molecules/card-media';
import { CardPriceView } from '../molecules/card-price';
import type { HeadingTag } from '../molecules/item-head';
import { SellButton, type SellProps } from '../molecules/sell-button';

/** The words a collection shows. */
export type CollectionLabels = {
  /** What screen readers call it when it has no title. */
  name: string;
};

export const COLLECTION_LABELS: CollectionLabels = WORDS_EN.collection;

/** Each item's width in a row to scroll: most of a phone, then a share of the row. */
const CAROUSEL_COLUMNS: Record<CollectionColumns, string> = {
  2: 'md:auto-cols-[calc((100%-0.625rem)/2)]',
  3: 'md:auto-cols-[calc((100%-1.25rem)/3)]',
  4: 'md:auto-cols-[calc((100%-1.875rem)/4)]',
};

const CARD =
  'bg-site-surface text-site-text rounded-block relative flex h-full flex-col gap-2 p-3 no-underline';

type ItemContext = {
  layout: CollectionLayout;
  columns: CollectionColumns;
  ratio: ThumbRatio;
  buttonLabel: ReactNode;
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
  columns,
  ratio,
  buttonLabel,
  sellLabels,
  renderBuy,
}: ItemContext & { item: ShownCollectionItem }) {
  const path = editPath('items', item.index) ?? 'items';
  const selling = Boolean(sellJson(item.sell));
  const media = cleanCardMedia(item.media);
  // A product brings its own price (selling rule 2): no typed one beside it.
  const price = selling ? null : cleanCardPrice(item.price);
  const buttons = cardActions(item.actions).length > 0;
  const href = filled(item.href) ? item.href : undefined;
  const whole = Boolean(href) && !selling && !buttons;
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
      >
        <span {...editable(`${path}.title`)}>{item.title}</span>
      </SiteLink>
    ) : (
      <Tag {...editable(`${path}.title`)} className="font-semibold">
        {item.title}
      </Tag>
    );
  const words = (
    <>
      {title}
      {filled(item.detail) ? (
        <Tag
          {...editable(`${path}.detail`, 'longText')}
          className="text-site-text-2 text-sm whitespace-pre-line"
        >
          {item.detail}
        </Tag>
      ) : null}
      <CardPriceView price={price} edit={`${path}.price`} />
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
  const list = layout === 'list';
  const picture = item.image ? (
    <Thumb
      src={item.image}
      alt={item.imageAlt ?? ''}
      ratio={list ? 'square' : ratio}
      sizes={
        list
          ? '56px'
          : columnSizes(1 / columns, layout === 'carousel' ? 0.85 : 1 / 2)
      }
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
      <Tag {...editable('end.title')} className="font-bold">
        {end.title}
      </Tag>
      {filled(end.detail) ? (
        <Tag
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
export function Collection({
  title,
  highlight,
  detail,
  items,
  layout: layoutProp,
  columns: columnsProp,
  ratio = 'square',
  end,
  buttonLabel: buttonLabelProp,
  sellLabels,
  renderBuy,
  labels,
  headingAs: Heading = 'h3',
  ...root
}: BlockRootProps &
  Pick<SellProps, 'sellLabels' | 'renderBuy'> & {
    title?: string;
    /** Words of the title to set apart (see HIGHLIGHT_SETTING). */
    highlight?: string;
    detail?: ReactNode;
    items: CollectionItem[];
    /** One under another (the default), in a grid, or in a row to scroll. */
    layout?: CollectionLayout;
    /** Items to a row from a tablet up, in a grid or a row to scroll. */
    columns?: CollectionColumns;
    /** The shape of each item's picture in a grid or a row to scroll. */
    ratio?: ThumbRatio;
    /** A row after the items, as a bundle of them all. */
    end?: CollectionEnd;
    /** The words on each buy button, for items that sell a product. */
    buttonLabel?: ReactNode;
    labels?: Partial<CollectionLabels>;
    headingAs?: HeadingTag;
  }) {
  const words = usePageWords('collection', labels);
  const own = usePageWords('props');
  const buttonLabel = buttonLabelProp === undefined ? own.buy : buttonLabelProp;
  const shown = collectionItems(items);
  const closing = collectionEnd(end);
  // Nothing to show takes no space (rule 12).
  if (!shown.length && !closing) return null;
  const layout = collectionLayout(layoutProp);
  const columns = collectionColumns(columnsProp);
  const context: ItemContext = {
    layout,
    columns,
    ratio,
    buttonLabel,
    sellLabels,
    renderBuy,
  };
  const cards = shown.map((item) => (
    <li
      key={`${item.index}-${item.title}`}
      className={cn('m-0', layout === 'carousel' && 'snap-start')}
    >
      <ItemCard item={item} {...context} />
    </li>
  ));
  const name = filled(title) ? title : words.name;

  return (
    <Block
      name="collection"
      defaults={{ tone: 'plain' }}
      data-layout={layout}
      {...root}
    >
      {filled(title) ? (
        <Heading
          {...editable('title')}
          className="text-block-title m-0 font-bold"
        >
          <TitleWords text={title} highlight={highlight} />
        </Heading>
      ) : null}
      {filled(detail) ? (
        <p
          {...editable('detail', 'longText')}
          className="text-site-text-2 m-0 whitespace-pre-line"
        >
          {detail}
        </p>
      ) : null}
      {!shown.length ? null : layout === 'carousel' ? (
        // A scrolling area must be reachable with the keyboard (WCAG 2.1.1).
        <div
          role="region"
          aria-label={name}
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
          data-collection-track=""
          className="rounded-block-inner -my-2 snap-x snap-mandatory [scrollbar-width:thin] overflow-x-auto overscroll-x-contain py-2 focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:scroll-smooth"
        >
          <ul
            className={cn(
              'm-0 grid list-none auto-cols-[85%] grid-flow-col gap-2.5 p-0',
              CAROUSEL_COLUMNS[columns]
            )}
          >
            {cards}
          </ul>
        </div>
      ) : (
        <ul
          aria-label={filled(title) ? undefined : name}
          className={cn(
            'm-0 list-none p-0',
            layout === 'list'
              ? 'flex flex-col gap-2'
              : cn(
                  'grid grid-cols-2 gap-2.5',
                  columns === 3 && 'md:grid-cols-3',
                  columns === 4 && 'md:grid-cols-4'
                )
          )}
        >
          {cards}
        </ul>
      )}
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
