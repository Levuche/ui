import type { ReactNode } from 'react';
import { Block, type BlockRootProps } from '../atoms/block';
import { SiteLinkButton, type SiteButtonVariant } from '../atoms/button';
import { SiteLink } from '../atoms/link';
import {
  ItemHead,
  subHeading,
  type HeadingTag,
  type SubHeadingTag,
} from '../molecules/item-head';
import { cn } from '../system/cn';
import { editPath, editable } from '../system/edit';
import { filled } from '../system/filled';
import { isSafeHref, type LinkBehavior } from '../system/href';
import { imageAttrs, safeImageSource, type ImageSrc } from '../system/image';
import {
  MEDIA_KIT_MAX_NUMBERS,
  MEDIA_KIT_MAX_PARTNERS,
  MEDIA_KIT_MAX_RATES,
} from '../system/media-kit';
import { usePageWords } from '../system/page-words';
import { WORDS_EN } from '../system/words/en';

/** One audience number, as the creator types it. */
export type MediaKitNumber = {
  /** As a visitor reads it, such as "120K" or "4.8%". */
  value: string;
  /** What it counts, such as "Instagram followers". */
  label: string;
};

/** One thing a brand can book, and what it costs. */
export type MediaKitRate = {
  /** Such as "Instagram reel". */
  name: string;
  /** As a visitor reads it, such as "$400" or "On request". */
  price?: string;
  /** A line about it, such as "One 30-second reel, two rounds of changes". */
  detail?: string;
};

/** A brand the creator worked with. */
export type MediaKitPartner = {
  /** The brand's logo. With none, its name is written. */
  src?: ImageSrc | null;
  /** The brand's name. */
  alt: string;
  href?: string;
} & LinkBehavior;

export type MediaKitLabels = {
  /** Above the numbers. */
  audience: string;
  /** Under the numbers; {date} is what the creator typed. */
  asOf: string;
  /** Above the rates. */
  rates: string;
  /** Above the logos. */
  partners: string;
  /** The button's words when the creator sets none. */
  contact: string;
};

export const MEDIA_KIT_LABELS: MediaKitLabels = WORDS_EN.mediaKit;

/** A list setting as a list, whatever was saved in it. */
const list = <T,>(value: T[] | null | undefined): T[] =>
  Array.isArray(value) ? value : [];

const NUMBER_COLUMNS = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-2 @md:grid-cols-3',
} as const;

/** The small heading over each part, one level under the title. */
function PartHeading({
  as: Tag,
  path,
  children,
}: {
  as: SubHeadingTag;
  path: string;
  children: ReactNode;
}) {
  return (
    <Tag
      data-part="title"
      {...editable(path)}
      className="text-site-text-2 m-0 text-xs font-bold"
    >
      {children}
    </Tag>
  );
}

/**
 * A media kit for brand deals: a few words about the creator, up to six
 * audience numbers with the date they were true, what each kind of post
 * costs, the brands they worked with and a button to get in touch.
 *
 * Everything is typed by the creator and drawn as words, pictures and plain
 * links, so it reads the same on a page with no script. Each part shows
 * only when it has something in it; with nothing at all the block draws
 * nothing. A rate's price is words to read, not something sold here: the
 * button leads to the creator, by email or a link.
 */
export function MediaKit({
  title,
  intro,
  numbers = [],
  asOf,
  rates = [],
  partners = [],
  href,
  buttonLabel,
  buttonVariant,
  newTab,
  sponsored,
  nofollow,
  opens,
  labels,
  headingAs = 'h3',
  ...root
}: BlockRootProps &
  LinkBehavior & {
    title?: ReactNode;
    /** A few lines on who the creator is and who follows them. */
    intro?: ReactNode;
    /** Up to six; more are left out. */
    numbers?: MediaKitNumber[];
    /** When the numbers were true, as the creator types it: "November 2026". */
    asOf?: string;
    rates?: MediaKitRate[];
    partners?: MediaKitPartner[];
    /** Where the button leads: "mailto:", a form or a booking page. */
    href?: string;
    /** The button's words; the page's "Work with me" when left out. */
    buttonLabel?: string;
    buttonVariant?: SiteButtonVariant;
    labels?: Partial<MediaKitLabels>;
    headingAs?: HeadingTag;
  }) {
  const words = usePageWords('mediaKit', labels);
  const partTag = subHeading(headingAs);
  // Only what has words in it, each kept with its place in the setting.
  const shownNumbers = list(numbers)
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => filled(item?.value) && filled(item?.label))
    .slice(0, MEDIA_KIT_MAX_NUMBERS);
  const shownRates = list(rates)
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => filled(item?.name))
    .slice(0, MEDIA_KIT_MAX_RATES);
  const shownPartners = list(partners)
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => safeImageSource(item?.src) || filled(item?.alt))
    .slice(0, MEDIA_KIT_MAX_PARTNERS);
  const contact = isSafeHref(href) ? href : null;
  if (
    !filled(title) &&
    !filled(intro) &&
    !shownNumbers.length &&
    !shownRates.length &&
    !shownPartners.length &&
    !contact
  )
    return null;

  // The words around the date, so the date itself can be typed in place.
  const asOfLine = words.asOf.includes('{date}')
    ? words.asOf.split('{date}')
    : [`${words.asOf} `, ''];
  const columns = Math.min(3, Math.max(1, shownNumbers.length)) as 1 | 2 | 3;

  return (
    <Block
      name="media-kit"
      {...root}
      className={cn('@container', root.className)}
    >
      {filled(title) || filled(intro) ? (
        <ItemHead
          title={title}
          detail={intro}
          headingAs={headingAs}
          edit={{ title: 'title', detail: 'intro' }}
        />
      ) : null}

      {shownNumbers.length ? (
        <div className="flex flex-col gap-2" data-media-kit="numbers">
          <PartHeading as={partTag} path="labels.audience">
            {words.audience}
          </PartHeading>
          <dl className={cn('m-0 grid gap-3', NUMBER_COLUMNS[columns])}>
            {shownNumbers.map(({ item, index }) => (
              <div
                key={index}
                className="bg-site-surface-2 rounded-block-inner flex flex-col-reverse gap-0.5 p-3"
              >
                <dt
                  data-part="label"
                  {...editable(editPath('numbers', index, 'label'))}
                  className="text-site-text-2 text-xs"
                >
                  {item.label}
                </dt>
                <dd
                  data-part="value"
                  {...editable(editPath('numbers', index, 'value'))}
                  className="text-block-title m-0 font-bold tabular-nums"
                >
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
          {typeof asOf === 'string' && filled(asOf) ? (
            <p className="text-site-text-2 m-0 text-xs">
              {asOfLine[0]}
              <span data-part="meta" {...editable('asOf')}>
                {asOf.trim()}
              </span>
              {asOfLine[1]}
            </p>
          ) : null}
        </div>
      ) : null}

      {shownRates.length ? (
        <div className="flex flex-col gap-2" data-media-kit="rates">
          <PartHeading as={partTag} path="labels.rates">
            {words.rates}
          </PartHeading>
          <ul className="divide-site-border m-0 flex list-none flex-col divide-y p-0">
            {shownRates.map(({ item, index }) => (
              <li key={index} className="m-0 flex flex-col gap-0.5 py-2">
                <span className="flex items-baseline justify-between gap-3">
                  <span
                    data-part="name"
                    {...editable(editPath('rates', index, 'name'))}
                    className="min-w-0 font-semibold"
                  >
                    {item.name}
                  </span>
                  {filled(item.price) ? (
                    <span
                      data-part="price"
                      {...editable(editPath('rates', index, 'price'))}
                      className="flex-none font-bold tabular-nums"
                    >
                      {item.price}
                    </span>
                  ) : null}
                </span>
                {filled(item.detail) ? (
                  <span
                    data-part="detail"
                    {...editable(editPath('rates', index, 'detail'))}
                    className="text-site-text-2 text-sm"
                  >
                    {item.detail}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {shownPartners.length ? (
        <div className="flex flex-col gap-2" data-media-kit="partners">
          <PartHeading as={partTag} path="labels.partners">
            {words.partners}
          </PartHeading>
          <ul className="m-0 flex list-none flex-wrap items-center gap-x-8 gap-y-4 p-0">
            {shownPartners.map(({ item, index }) => {
              const source = safeImageSource(item.src);
              const path = editPath('partners', index);
              // Logos are at most 128 px wide (max-w-32).
              const mark = source ? (
                <img
                  data-part="picture"
                  {...editable(editPath(path, 'src'), 'picture')}
                  {...imageAttrs(source, '128px')}
                  alt={item.alt}
                  className="h-8 w-auto max-w-32 object-contain"
                />
              ) : (
                <span
                  data-part="caption"
                  {...editable(editPath(path, 'alt'))}
                  className="text-site-text-2 font-bold"
                >
                  {item.alt}
                </span>
              );
              return (
                <li key={index} className="m-0 flex flex-none items-center">
                  {item.href ? (
                    <SiteLink
                      href={item.href}
                      newTab={item.newTab}
                      sponsored={item.sponsored}
                      nofollow={item.nofollow}
                      opens={item.opens}
                      action="partner_click"
                      className="min-h-control flex items-center"
                      data-part="link"
                      {...editable(editPath(path, 'href'), 'link')}
                    >
                      {mark}
                    </SiteLink>
                  ) : (
                    mark
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {contact ? (
        <SiteLinkButton
          {...editable('href', 'link')}
          href={contact}
          newTab={newTab}
          sponsored={sponsored}
          nofollow={nofollow}
          opens={opens}
          variant={buttonVariant}
          action="media_kit_contact"
          fullWidth
        >
          <span
            {...editable(
              buttonLabel === undefined ? 'labels.contact' : 'buttonLabel'
            )}
          >
            {filled(buttonLabel) ? buttonLabel : words.contact}
          </span>
        </SiteLinkButton>
      ) : null}
    </Block>
  );
}
