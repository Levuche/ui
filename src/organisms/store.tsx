import { TitleWords } from '../molecules/highlighted-text';
import { useId, type ReactNode } from 'react';
import { Block, type BlockRootProps } from '../atoms/block';
import type { SiteButtonVariant } from '../atoms/button';
import {
  CalendarIcon,
  ChatIcon,
  ClockIcon,
  GlobeIcon,
  PlayIcon,
  RetryIcon,
  VideoIcon,
} from '../atoms/icons';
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
import { courseMoment, coursePercent } from '../system/course-dates';
import {
  cleanCourseFacts,
  cleanCourseOutline,
  courseLength,
  languageNames,
  lessonCount,
  outlineShown,
  type CourseFacts,
  type CourseModule,
  type CourseTier,
} from '../system/course';

/* -------------------------------------------------------------- CourseCard */

export type CourseCardLabels = {
  oneLesson: string;
  /** {n} is filled in. */
  lessons: string;
  button: string;
  /** Names the outline, as "What’s inside". */
  inside: string;
  /** After the listed modules; {n} is how many more. */
  more: string;
  /** The free lesson's link, as "Watch a free lesson". */
  preview: string;
  /** Over the versions, as "Pick what you get". */
  tiers: string;
  /** The trailer's link. */
  trailer: string;
  /** Names the facts for a screen reader. */
  facts: string;
  /** How long it stays open; {length} is as "6 months". */
  accessNoEnd: string;
  accessBought: string;
  accessOpened: string;
  accessUntil: string;
  /** The refund rule; {length} is as "14 days". */
  refundBought: string;
  refundOpened: string;
  refundPercent: string;
  refundNone: string;
  /** {languages} is as "English and Hindi". */
  languages: string;
  captions: string;
  captionsAutomatic: string;
  updated: string;
  placesLeft: string;
  onePlace: string;
  priceEnds: string;
};

export const COURSE_CARD_LABELS: CourseCardLabels = WORDS_EN.courseCard;

/** The versions to buy: names, prices and what's in each. */
function CourseTiers({
  tiers,
  words,
  soldOut,
}: {
  tiers: readonly CourseTier[];
  words: CourseCardLabels;
  /** The words a closed sale says, the same as the card's button. */
  soldOut: ReactNode;
}) {
  const id = useId();
  return (
    <div data-course-tiers="" className="flex flex-col gap-1.5 text-sm">
      <p
        id={id}
        data-part="label"
        className="text-site-text-2 m-0 font-semibold"
        {...editable('labels.tiers')}
      >
        {words.tiers}
      </p>
      <ul
        aria-labelledby={id}
        className="m-0 flex list-none flex-col gap-1.5 p-0"
      >
        {tiers.map((tier, i) => (
          // The price goes under the words where both don't fit.
          <li
            key={i}
            className="border-site-border rounded-block-inner flex flex-wrap items-baseline gap-x-3 gap-y-1 border px-3 py-2"
          >
            <span className="flex min-w-0 flex-[1_1_8rem] flex-col">
              <span className="font-semibold break-words">{tier.name}</span>
              {tier.detail ? (
                <span
                  data-part="detail"
                  className="text-site-text-2 break-words"
                >
                  {tier.detail}
                </span>
              ) : null}
            </span>
            {tier.soldOut ? (
              <span
                data-part="meta"
                className="text-site-text-2 font-semibold"
                {...editable('sellLabels.soldOut')}
              >
                {soldOut}
              </span>
            ) : (
              <Price value={tier.price} was={tier.was} size="sm" />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** What a buyer should know before paying, one short sentence to a line. */
function courseFactLines(
  facts: CourseFacts,
  words: CourseCardLabels,
  locale?: string
): { key: string; icon: typeof ClockIcon; text: string }[] {
  const { access, refund, languages, captions } = facts;
  const date = (iso: string) => courseMoment(iso, locale)?.text ?? iso;
  const lines: { key: string; icon: typeof ClockIcon; text: string }[] = [];
  const add = (key: string, icon: typeof ClockIcon, text: string) =>
    lines.push({ key, icon, text });
  if (access?.kind === 'no_end') add('access', ClockIcon, words.accessNoEnd);
  if (access?.kind === 'until')
    add(
      'access',
      ClockIcon,
      words.accessUntil.replace('{date}', date(access.on))
    );
  if (access?.kind === 'length')
    add(
      'access',
      ClockIcon,
      (access.from === 'first_opened'
        ? words.accessOpened
        : words.accessBought
      ).replace('{length}', courseLength(access.n, access.unit, locale))
    );
  if (refund?.kind === 'none') add('refund', RetryIcon, words.refundNone);
  if (refund?.kind === 'own') add('refund', RetryIcon, refund.words);
  if (refund?.kind === 'days') {
    const { maxOpenedPercent } = refund;
    add(
      'refund',
      RetryIcon,
      (maxOpenedPercent !== undefined
        ? words.refundPercent.replace(
            '{percent}',
            coursePercent(maxOpenedPercent, locale)
          )
        : refund.from === 'first_opened'
          ? words.refundOpened
          : words.refundBought
      ).replace('{length}', courseLength(refund.n, 'day', locale))
    );
  }
  if (languages)
    add(
      'languages',
      GlobeIcon,
      words.languages.replace('{languages}', languageNames(languages, locale))
    );
  for (const automatic of [false, true]) {
    const some = (captions ?? [])
      .filter((one) => Boolean(one.automatic) === automatic)
      .map((one) => one.language);
    if (some.length)
      add(
        automatic ? 'captions-automatic' : 'captions',
        ChatIcon,
        (automatic ? words.captionsAutomatic : words.captions).replace(
          '{languages}',
          languageNames(some, locale)
        )
      );
  }
  if (facts.updated)
    add(
      'updated',
      CalendarIcon,
      words.updated.replace('{date}', date(facts.updated))
    );
  return lines;
}

/**
 * A course: its picture, title, how many lessons, how long, the price and a
 * button to the checkout or course page. Prices come from the app as text,
 * so "₹499" or "Free" show as written. With `outline` (from the app) it
 * lists the first modules and their lessons, then "And {n} more"; with
 * `previewHref` a link to a free lesson sits above the price (ui#201).
 * `facts`, also from the app, adds the versions to buy, the trailer, and
 * what a buyer should know first: how long it stays open, the refund rule,
 * languages and captions, the last update, places left and the last day of
 * a launch price.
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
  outline,
  facts,
  previewHref,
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
    /**
     * The course's modules, from the app (never typed): the first few show
     * with their lessons, then "And {n} more".
     */
    outline?: CourseModule[];
    /** What the app tells a buyer before paying (never typed). */
    facts?: CourseFacts;
    /** A free lesson to watch before buying. */
    previewHref?: string;
    labels?: Partial<CourseCardLabels>;
    buttonVariant?: SiteButtonVariant;
    headingAs?: HeadingTag;
  }) {
  const words = usePageWords('courseCard', labels);
  const sellWords = usePageWords('sell', sellLabels);
  const language = usePageLocale();
  const count = (n: number) =>
    new Intl.NumberFormat(language ?? 'en-US').format(n);
  const lessonWords = (n: number) =>
    n === 1 ? words.oneLesson : words.lessons.replace('{n}', count(n));
  const lessonsShown = lessonCount(lessons);
  // The product sets the lessons and length (ui#201), as it sets the price.
  const fromProduct = sellJson(sell) ? 'sell' : undefined;
  const { modules, more } = outlineShown(cleanCourseOutline(outline));
  const insideId = useId();
  const known = cleanCourseFacts(facts);
  const { tiers, trailerHref, placesLeft, priceEnds } = known;
  const lines = courseFactLines(known, words, language);
  const urgent = [
    priceEnds
      ? words.priceEnds.replace(
          '{date}',
          courseMoment(priceEnds, language)?.text ?? priceEnds
        )
      : null,
    // None left is the sold out state's to say.
    placesLeft
      ? placesLeft === 1
        ? words.onePlace
        : words.placesLeft.replace('{n}', count(placesLeft))
      : null,
  ].filter(filled);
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
      {modules.length > 0 ? (
        <div data-course-outline="" className="flex flex-col gap-1.5 text-sm">
          <p
            id={insideId}
            data-part="label"
            className="text-site-text-2 m-0 font-semibold"
            {...editable('labels.inside')}
          >
            {words.inside}
          </p>
          <ol
            aria-labelledby={insideId}
            className="m-0 flex list-none flex-col gap-1 p-0"
          >
            {modules.map((module, i) => (
              <li key={i} className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 [overflow-wrap:anywhere]">
                  {module.title}
                </span>
                {module.lessons !== undefined ? (
                  <span
                    data-part="meta"
                    className="text-site-text-2 shrink-0 tabular-nums"
                  >
                    {lessonWords(module.lessons)}
                  </span>
                ) : null}
              </li>
            ))}
          </ol>
          {more > 0 ? (
            <p
              data-part="meta"
              className="text-site-text-2 m-0"
              {...editable('labels.more')}
            >
              {words.more.replace('{n}', count(more))}
            </p>
          ) : null}
        </div>
      ) : null}
      {tiers ? (
        <CourseTiers tiers={tiers} words={words} soldOut={sellWords.soldOut} />
      ) : null}
      {lines.length ? (
        <ul
          data-course-facts=""
          aria-label={words.facts}
          className="m-0 flex list-none flex-col gap-1.5 p-0 text-sm"
        >
          {lines.map(({ key, icon: Icon, text }) => (
            <li
              key={key}
              data-fact={key}
              className="text-site-text-2 flex items-start gap-2"
            >
              <Icon size={16} className="mt-0.5 flex-none" />
              <span data-part="meta" className="min-w-0 break-words">
                {text}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      {trailerHref ? (
        <SiteLink
          href={trailerHref}
          newTab={newTab}
          action="watch_trailer"
          data-part="link"
          className="text-site-link min-h-control inline-flex items-center gap-1.5 self-start text-sm font-semibold underline-offset-4 hover:underline"
        >
          <VideoIcon size={16} />
          <span data-part="label" {...editable('labels.trailer')}>
            {words.trailer}
          </span>
        </SiteLink>
      ) : null}
      {filled(previewHref) ? (
        <SiteLink
          href={previewHref}
          newTab={newTab}
          nofollow={nofollow}
          action="preview_course"
          data-part="link"
          {...editable('previewHref', 'link')}
          className="text-site-link min-h-control inline-flex items-center gap-1.5 self-start text-sm font-semibold underline-offset-4 hover:underline"
        >
          <PlayIcon size={16} />
          <span data-part="label" {...editable('labels.preview')}>
            {words.preview}
          </span>
        </SiteLink>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <span className="text-site-text-2 inline-flex flex-wrap items-center gap-x-3 gap-y-1">
          {lessonsShown !== undefined ? (
            <span className="inline-flex items-center gap-1.5">
              <VideoIcon size={16} />
              <span
                data-part="meta"
                {...(fromProduct
                  ? editable(fromProduct, 'setting')
                  : editable(
                      lessonsShown === 1 ? 'labels.oneLesson' : 'labels.lessons'
                    ))}
              >
                {lessonWords(lessonsShown)}
              </span>
            </span>
          ) : null}
          {filled(duration) ? (
            <span className="inline-flex items-center gap-1.5">
              <ClockIcon size={16} />
              <span
                data-part="meta"
                {...(fromProduct
                  ? editable(fromProduct, 'setting')
                  : editable('duration'))}
              >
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
      {urgent.length ? (
        <p
          data-course-urgent=""
          data-part="meta"
          className="text-site-text m-0 flex flex-wrap gap-x-3 text-sm font-semibold"
        >
          {urgent.map((line) => (
            <span key={line}>{line}</span>
          ))}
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
            // The words keep room to read: where the price and the mark
            // would leave them less, those go below.
            className="bg-site-surface-2 rounded-block-inner flex flex-wrap items-center gap-3 p-2 no-underline transition-opacity hover:opacity-90 motion-reduce:transition-none"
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
            <span className="flex min-w-0 flex-[1_1_7rem] flex-col gap-0.5 [overflow-wrap:anywhere]">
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
            <span className="ms-auto flex max-w-full flex-none flex-col items-end gap-1">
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
