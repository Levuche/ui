import { TitleWords } from '../molecules/highlighted-text';
import type { ReactNode } from 'react';
import { Block, type BlockRootProps } from '../atoms/block';
import type { SiteButtonVariant } from '../atoms/button';
import { ClockIcon, VideoIcon } from '../atoms/icons';
import { SiteLink } from '../atoms/link';
import { Badge } from '../atoms/text';
import { Thumb } from '../atoms/thumb';
import { ItemHead, type HeadingTag } from '../molecules/item-head';
import { Price } from '../molecules/price';
import { SellButton, type SellProps } from '../molecules/sell-button';
import { sellJson } from '../system/sell';
import { editable, editPath } from '../system/edit';
import type { LinkBehavior } from '../system/href';
import type { ImageSrc } from '../system/image';
import { ItemList } from '../molecules/item-list';
import {
  itemLayout,
  takeItemLayout,
  type ItemLayoutProps,
} from '../system/item-layout';
import { WORDS_EN } from '../system/words/en';
import { usePageLocale, usePageWords } from '../system/page-words';
import { filled } from '../system/filled';

/* -------------------------------------------------------------- CourseCard */

export type CourseCardLabels = {
  /** {n} is filled in. */
  lessons: string;
  button: string;
};

export const COURSE_CARD_LABELS: CourseCardLabels = WORDS_EN.courseCard;

/**
 * A course: its picture, title, how many lessons, how long, the price and a
 * button to the checkout or course page. Prices come from the app as text,
 * so "₹499" or "Free" show as written.
 */
export function CourseCard({
  title,
  highlight,
  detail,
  image,
  imageAlt,
  lessons,
  duration,
  level,
  price,
  was,
  href,
  sell,
  sellState,
  sellLabels,
  buyHref,
  renderBuy,
  labels,
  buttonVariant = 'solid',
  headingAs = 'h3',
  newTab,
  sponsored,
  nofollow,
  opens,
  saveLabel,
  ...root
}: BlockRootProps &
  LinkBehavior &
  SellProps & {
    /** With `was`, what the visitor saves ("Save {amount}"); null hides it. */
    saveLabel?: string | null;
    title: ReactNode;
    /** Words of the title to set apart (see HIGHLIGHT_SETTING). */
    highlight?: string;
    detail?: ReactNode;
    image?: ImageSrc | null;
    imageAlt?: string;
    lessons?: number;
    /** As "3 h 20 min". */
    duration?: ReactNode;
    /** As "Beginner". */
    level?: ReactNode;
    price: string;
    was?: string;
    /** The checkout or course page. Not needed with `sell`. */
    href?: string;
    labels?: Partial<CourseCardLabels>;
    buttonVariant?: SiteButtonVariant;
    headingAs?: HeadingTag;
  }) {
  const words = usePageWords('courseCard', labels);
  const language = usePageLocale();
  return (
    <Block as="article" name="course-card" {...root}>
      <ItemHead
        title={<TitleWords text={title} highlight={highlight} />}
        detail={detail}
        eyebrow={level}
        image={image}
        imageAlt={imageAlt}
        media="top"
        ratio="video"
        headingAs={headingAs}
        edit={{
          title: 'title',
          detail: 'detail',
          eyebrow: 'level',
          image: 'image',
        }}
      />
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <span className="text-site-text-2 inline-flex flex-wrap items-center gap-x-3 gap-y-1">
          {lessons != null ? (
            <span className="inline-flex items-center gap-1.5">
              <VideoIcon size={16} />
              <span
                data-part="meta"
                {...editable(
                  lessons === 1 ? 'labels.oneLesson' : 'labels.lessons'
                )}
              >
                {lessons === 1
                  ? words.oneLesson
                  : words.lessons.replace(
                      '{n}',
                      new Intl.NumberFormat(language ?? 'en-US').format(lessons)
                    )}
              </span>
            </span>
          ) : null}
          {filled(duration) ? (
            <span className="inline-flex items-center gap-1.5">
              <ClockIcon size={16} />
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
          locked={sellJson(sell) ? 'sell' : undefined}
          edit={{ save: 'saveLabel', value: 'price', was: 'was' }}
        />
      </div>
      <SellButton
        edit={{ href: 'href', sell: 'sell' }}
        href={href}
        sell={sell}
        sellState={sellState}
        sellLabels={sellLabels}
        buyHref={buyHref}
        renderBuy={renderBuy}
        variant={buttonVariant}
        newTab={newTab}
        sponsored={sponsored}
        nofollow={nofollow}
        opens={opens}
        action="buy_course"
      >
        <span {...editable('labels.button')}>{words.button}</span>
      </SellButton>
    </Block>
  );
}

/* ---------------------------------------------------------------- TopPicks */

/** One recommended product. */
export type TopPick = {
  name: ReactNode;
  href: string;
  image?: ImageSrc | null;
  /** What the picture shows. Empty when the name says it. */
  imageAlt?: string;
  /** Why the creator likes it, in a line. */
  note?: ReactNode;
  price?: string;
  /** The creator earns from the link: marked, and sent as rel="sponsored". */
  affiliate?: boolean;
};

export type TopPicksLabels = {
  affiliate: string;
  /** Shown under the list when any pick is an affiliate link. */
  disclosure: ReactNode;
};

export const TOP_PICKS_LABELS: TopPicksLabels = WORDS_EN.topPicks;

/**
 * Products the creator recommends, each with a picture, a short note and a
 * link. Affiliate links are marked on the card, sent with rel="sponsored",
 * and the list says so under it, as advertising rules ask.
 */
export function TopPicks(
  props: BlockRootProps &
    ItemLayoutProps & {
      picks: TopPick[];
      title?: ReactNode;
      labels?: Partial<TopPicksLabels>;
      newTab?: boolean;
      headingAs?: HeadingTag;
    }
) {
  const [
    layoutProps,
    { picks, title, labels, newTab = true, headingAs = 'h2', ...root },
  ] = takeItemLayout(props);
  const layout = itemLayout(layoutProps);
  const words = usePageWords('topPicks', labels);
  const anyAffiliate = picks.some((pick) => pick.affiliate);
  return (
    <Block name="top-picks" {...root}>
      {filled(title) ? (
        <ItemHead
          title={title}
          headingAs={headingAs}
          edit={{ title: 'title' }}
        />
      ) : null}
      <ItemList layout={layout} minWidth={15} className="[--items-gap:0.75rem]">
        {picks.map((pick, n) => (
          <SiteLink
            key={n}
            data-part="link-row"
            {...editable(editPath('picks', n, 'href'), 'link')}
            href={pick.href}
            newTab={newTab}
            // The card draws its own Affiliate mark, so the link adds none.
            sponsored={pick.affiliate ? 'hidden' : false}
            action="pick_click"
            className="bg-site-surface-2 rounded-block-inner flex items-center gap-3 p-2 no-underline transition-opacity hover:opacity-90 motion-reduce:transition-none"
          >
            {pick.image !== undefined ? (
              <Thumb
                src={pick.image}
                alt={pick.imageAlt ?? ''}
                ratio="square"
                sizes="64px"
                className="w-16 flex-none"
                marks={editable(editPath('picks', n, 'image'), 'picture')}
              />
            ) : null}
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span
                data-part="name"
                {...editable(editPath('picks', n, 'name'))}
                className="text-site-text font-semibold"
              >
                {pick.name}
              </span>
              {pick.note ? (
                <span
                  data-part="detail"
                  {...editable(editPath('picks', n, 'note'))}
                  className="text-site-text-2 text-sm"
                >
                  {pick.note}
                </span>
              ) : null}
            </span>
            <span className="flex flex-none flex-col items-end gap-1">
              {pick.price ? (
                <Price
                  value={pick.price}
                  size="sm"
                  className="text-site-text"
                  edit={{ value: editPath('picks', n, 'price') }}
                />
              ) : null}
              {pick.affiliate ? (
                <Badge
                  data-part="tag"
                  {...editable('labels.affiliate')}
                  tone="outline"
                >
                  {words.affiliate}
                </Badge>
              ) : null}
            </span>
          </SiteLink>
        ))}
      </ItemList>
      {anyAffiliate ? (
        <p
          data-part="detail"
          {...editable('labels.disclosure')}
          className="text-site-text-2 m-0 text-xs"
        >
          {words.disclosure}
        </p>
      ) : null}
    </Block>
  );
}
