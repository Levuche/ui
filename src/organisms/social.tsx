import type { CSSProperties, ReactNode } from 'react';
import { Avatar } from '../atoms/avatar';
import { Block, type BlockRootProps } from '../atoms/block';
import { SiteLinkButton } from '../atoms/button';
import { SocialPlatformIcon } from '../atoms/brand-icons';
import { CheckIcon, PlayIcon } from '../atoms/icons';
import { SiteLink } from '../atoms/link';
import { Skeleton } from '../atoms/skeleton';
import { Thumb, type ThumbRatio } from '../atoms/thumb';
import { LiveData } from '../molecules/live-data';
import { cn } from '../system/cn';
import { editable } from '../system/edit';
import { isSafeHref } from '../system/href';
import { toImageSource, type ImageSrc } from '../system/image';
import type { LiveProps } from '../system/live';
import {
  isSocialPlatform,
  shortCount,
  SOCIAL_PLATFORM_INFO,
  socialHandleText,
  socialCardHref,
  socialTint,
  type SocialAction,
  type SocialCount,
  type SocialPlatform,
} from '../system/social';
import { WORDS_EN } from '../system/words/en';
import { usePageLocale, usePageWords } from '../system/page-words';

/** One of the creator's latest posts, as the app reads it from the platform. */
export type SocialPost = {
  href: string;
  image?: ImageSrc | null;
  /** What the picture shows, for screen readers. */
  alt?: string;
  /** How many times it was seen or played. */
  views?: number | null;
};

/**
 * One of the creator's own pictures, shown on a wide or large card that has
 * no posts from the platform (ui#252).
 */
export type SocialPicture = {
  src: ImageSrc | null | undefined;
  /** What the picture shows, for screen readers. */
  alt?: string;
  /** Where a press goes, as the post it's from. Left out, it isn't a link. */
  href?: string;
};

/** The most pictures a card shows. */
export const SOCIAL_CARD_PICTURES = 4;

/**
 * The card's words. The button words and the counts are keyed by
 * SocialAction and SocialCount; {n}, {name} and {platform} are filled in.
 */
export type SocialCardLabels = Record<SocialAction, string> &
  Record<SocialCount, string> & {
    /** Read out after a post's view count, as "12K views". */
    views: string;
    /**
     * No longer read: the tick is a plain mark screen readers skip, since
     * Levuche doesn't check the account (issue #295). Kept so older labels
     * still type-check.
     * @deprecated
     */
    verified?: string;
    /** Names the list of latest posts. */
    posts: string;
    /** Names the list of the creator's own pictures. */
    pictures: string;
    /** Names a post that has no description. */
    post: string;
    /** Read out after the button's word, so "Follow" says whom and where. */
    on: string;
  };

export const SOCIAL_CARD_LABELS: SocialCardLabels = WORDS_EN.socialCard;

/** How much of the grid the card takes, in half-row tiles. */
export const SOCIAL_CARD_TILES = ['1x1', '2x1', '2x2'] as const;
export type SocialCardTile = (typeof SOCIAL_CARD_TILES)[number];

/** "{n} followers" with the number set in bold. */
function withCount(template: string, count: string) {
  const at = template.indexOf('{n}');
  if (at < 0) return template;
  return (
    <>
      {template.slice(0, at)}
      <strong
        {...editable('followers', 'setting')}
        className="text-site-text font-bold"
      >
        {count}
      </strong>
      {template.slice(at + 3)}
    </>
  );
}

/** The platform's icon on a tile in the button colour: the brand's, when tinted. */
function PlatformMark({
  icon,
  platform,
  size,
  className,
}: {
  icon?: ReactNode;
  platform: SocialPlatform;
  size: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      style={{ width: size, height: size, fontSize: Math.round(size / 2.2) }}
      className={cn(
        'bg-site-button text-site-on-button rounded-block-inner inline-flex flex-none items-center justify-center leading-none font-bold',
        className
      )}
    >
      {icon ?? (
        <SocialPlatformIcon platform={platform} size={Math.round(size * 0.6)} />
      )}
    </span>
  );
}

/**
 * One social profile: the platform, the picture, name and handle, the
 * follower count written short ("12K followers") and a button in the
 * platform's own word (Follow, Subscribe, Connect, Join server...), which
 * the creator can change. With `tint` (the default) the button and the
 * platform's mark take the brand's colour, with words in whichever of white
 * and near-black reads better; without it they follow the theme.
 *
 * `tile` is how much of the grid it takes: `1x1` stacks, `2x1` puts the
 * button beside the name from 28rem wide (24rem with pictures), and `2x2` also shows the latest
 * posts with their views. The app fetches the posts and passes them in
 * `posts`, as for any live block; the card never calls the platform.
 * With no posts, a `2x1` or `2x2` card shows up to four `pictures` the
 * creator picked: beside the name on `2x1` (the button moves under the
 * count), under it on `2x2`.
 *
 * `href` is the profile's address. Left out, it's made from the handle where
 * a handle is enough (not Discord or Spotify), or is the profile link the
 * creator pasted as the handle (socialCardHref); with none, there's no
 * button, and the editor asks for one before publishing
 * (socialCardNeedsLink). A press is reported to tracking as "social_follow", and a post as
 * "social_post", with the block's platform in data-platform.
 */
export function SocialCard({
  platform,
  handle,
  name,
  avatar,
  followers,
  verified = false,
  href,
  icon,
  tint = true,
  color,
  tile = '1x1',
  buttonAction,
  buttonLabel,
  countLabel,
  posts,
  pictures,
  postLimit = 3,
  postRatio = 'square',
  labels,
  locale,
  ...root
}: BlockRootProps & {
  platform: SocialPlatform;
  /** The username, with or without its "@". */
  handle?: string;
  /** The name on the profile. Left out, the handle is the card's title. */
  name?: string;
  /** undefined: the platform's mark; null: their initials. */
  avatar?: ImageSrc | null;
  followers?: number | null;
  /**
   * A plain tick beside the name, switched on by the creator. Levuche doesn't
   * check the account, so it carries no "Verified" word and screen readers
   * skip it.
   */
  verified?: boolean;
  /** The profile's address; made from the handle when left out. */
  href?: string;
  /** The platform's logo, from the app's own icons. Left out: the platform's own mark. */
  icon?: ReactNode;
  /** Colour the button and the mark in the brand's colour. */
  tint?: boolean;
  /** The tint's colour, over the platform's own. */
  color?: string;
  tile?: SocialCardTile;
  /** The button's word, over the platform's own (see SocialAction). */
  buttonAction?: SocialAction;
  /** The button's own words, over `buttonAction`. */
  buttonLabel?: string;
  /** What the count is called, with {n}, as "{n} monthly listeners". */
  countLabel?: string;
  /** The latest posts, shown on a 2x2 card. */
  posts?: LiveProps<SocialPost[]>;
  /** The creator's own pictures, for a 2x1 or 2x2 card with no posts. */
  pictures?: SocialPicture[];
  /** How many posts to show. */
  postLimit?: 3 | 4;
  postRatio?: ThumbRatio;
  labels?: Partial<SocialCardLabels>;
  /** For the counts. Left out, the page's language. */
  locale?: string;
}) {
  const platformShown = isSocialPlatform(platform) ? platform : 'x';
  const info = SOCIAL_PLATFORM_INFO[platformShown];
  const words = usePageWords('socialCard', labels);
  // The page's language when the block names none; both sides know it.
  const shownLocale = usePageLocale(locale);
  const at = socialHandleText(platform, handle);
  const title = name?.trim() || at || info.name;
  const link = socialCardHref(platform, handle, href);
  const count = shortCount(followers, shownLocale);
  const wide = tile === '2x1' || tile === '2x2';
  const brand = tint ? socialTint(platform, color) : null;
  const tintStyle = brand
    ? ({
        '--site-button': brand.color,
        '--site-on-button': brand.on,
      } as CSSProperties)
    : undefined;
  const word = buttonLabel?.trim() || words[buttonAction ?? info.action];
  // Where each shown word comes from, for edit mode.
  const titlePath = name?.trim() ? 'name' : at ? 'handle' : undefined;
  const wordPath = buttonLabel?.trim()
    ? 'buttonLabel'
    : `labels.${buttonAction ?? info.action}`;
  const countPath =
    countLabel === undefined ? `labels.${info.count}` : 'countLabel';
  const context = words.on
    .replace('{name}', title)
    .replace('{platform}', info.name);
  const limit = postLimit === 4 ? 4 : 3;
  const wideTile = tile === '2x1' || tile === '2x2';
  // The creator's own pictures stand in only where there are no posts.
  const own =
    wideTile && !posts
      ? (pictures ?? [])
          .filter((item) => toImageSource(item?.src))
          .slice(0, SOCIAL_CARD_PICTURES)
      : [];
  const beside = tile === '2x1' && own.length > 0;

  // In a small tile (under 11rem of room, as 5 of a phone's 10 columns) the
  // mark sits over the name, so the name and handle get the whole width
  // and don't break mid-word (ui#248).
  const identity = (
    <div className="flex min-w-0 flex-col items-start gap-2 @[11rem]:flex-row @[11rem]:items-center @[11rem]:gap-3">
      {avatar !== undefined ? (
        <span className="relative flex-none">
          <Avatar
            name={title}
            src={avatar}
            size={52}
            marks={editable('avatar', 'picture')}
          />
          <PlatformMark
            icon={icon}
            platform={platformShown}
            size={22}
            className="outline-site-surface absolute -end-1 -bottom-1 outline-2"
          />
        </span>
      ) : (
        <PlatformMark icon={icon} platform={platformShown} size={44} />
      )}
      <div className="flex w-full min-w-0 flex-col gap-0.5 @[11rem]:w-auto @[11rem]:flex-1">
        {/* A line of text, not a heading: a name or handle says whose
            account it is, not what a part of the page is about, so it stays
            out of the page's outline (ui#296). */}
        <p className="text-block-title m-0 inline-flex min-w-0 items-center gap-1.5 leading-tight font-bold">
          <span
            data-part="title"
            {...editable(titlePath)}
            className="min-w-0 [overflow-wrap:anywhere]"
          >
            {title}
          </span>
          {verified ? (
            // A plain mark the creator switches on: Levuche doesn't check the
            // account, so screen readers skip it rather than hear "Verified"
            // (issue #295).
            <span
              aria-hidden
              data-tick=""
              className="bg-site-button text-site-on-button inline-flex size-5 flex-none items-center justify-center rounded-full"
            >
              <CheckIcon size={13} strokeWidth={3} />
            </span>
          ) : null}
        </p>
        <p className="text-site-text-2 m-0 text-sm [overflow-wrap:anywhere]">
          {at && at !== title ? (
            <>
              <span data-part="meta" {...editable('handle')} dir="ltr">
                {at}
              </span>
              {/* A dot to see and a comma to hear, drawn by CSS, so copied
                  text reads "@name YouTube" with nothing stray (ui#299). */}{' '}
              <span data-meta-sep="" />
            </>
          ) : null}
          <span {...editable('platform', 'setting')}>{info.name}</span>
        </p>
      </div>
    </div>
  );

  const countLine = count ? (
    <p
      data-part="value"
      {...editable(countPath)}
      className="text-site-text-2 m-0 text-sm"
    >
      {withCount(countLabel ?? words[info.count], count)}
    </p>
  ) : null;

  const button =
    link && isSafeHref(link) ? (
      <SiteLinkButton
        href={link}
        newTab
        action="social_follow"
        {...editable('href', 'link')}
        fullWidth={!wide}
        className={
          wide ? (beside ? 'w-full @sm:w-fit' : 'w-full @md:w-auto') : undefined
        }
      >
        <span {...editable(wordPath)}>{word}</span>
        <span className="sr-only"> {context}</span>
      </SiteLinkButton>
    ) : null;

  return (
    <Block
      as="article"
      name="social-card"
      data-platform={platform}
      data-tile={tile}
      {...root}
      className={cn('@container', root.className)}
      style={{ ...tintStyle, ...root.style }}
    >
      {beside ? (
        // The pictures take the side from 24rem wide, and sit under below.
        <div className="gap-block-gap grid grid-cols-1 @sm:grid-cols-[minmax(0,1fr)_auto] @sm:items-center">
          <div className="flex min-w-0 flex-col gap-2">
            {identity}
            {countLine}
            {button}
          </div>
          <OwnPictures
            items={own}
            label={words.pictures}
            ratio={postRatio}
            className="grid-cols-4 @sm:w-36 @sm:grid-cols-2"
          />
        </div>
      ) : wide ? (
        <div className="gap-block-gap grid grid-cols-1 @md:grid-cols-[minmax(0,1fr)_auto] @md:items-center">
          <div className="flex min-w-0 flex-col gap-2">
            {identity}
            {countLine}
          </div>
          {button}
        </div>
      ) : (
        <>
          {identity}
          {countLine}
          {button}
        </>
      )}
      {tile === '2x2' && own.length > 0 ? (
        <OwnPictures
          items={own}
          label={words.pictures}
          ratio={postRatio}
          className={
            own.length === 4 ? 'grid-cols-2 @sm:grid-cols-4' : 'grid-cols-3'
          }
          fills
        />
      ) : null}
      {tile === '2x2' && posts ? (
        <LiveData
          data={posts.data}
          loading={posts.loading}
          error={posts.error}
          skeleton={
            <span className="grid grid-cols-3 gap-2">
              {Array.from({ length: 3 }, (_, n) => (
                <Skeleton key={n} shape="box" className="aspect-square" />
              ))}
            </span>
          }
        >
          {(items) =>
            items.length ? (
              <ul
                aria-label={words.posts}
                className={cn(
                  'm-0 grid list-none gap-2 p-0',
                  limit === 4 ? 'grid-cols-2 @sm:grid-cols-4' : 'grid-cols-3'
                )}
              >
                {items.slice(0, limit).map((post, i) => {
                  const views = shortCount(post.views, shownLocale);
                  return (
                    <li key={`${i}-${post.href}`} className="m-0">
                      <SiteLink
                        href={post.href}
                        newTab
                        action="social_post"
                        data-lift=""
                        className="rounded-block-inner relative block overflow-hidden no-underline"
                      >
                        <Thumb
                          src={post.image}
                          alt={post.alt ?? ''}
                          ratio={postRatio}
                          sizes="(min-width: 768px) 144px, 30vw"
                          className="w-full"
                        />
                        {post.alt ? null : (
                          <span className="sr-only">
                            {words.post.replace('{n}', String(i + 1))}
                          </span>
                        )}
                        {views ? (
                          <span className="bg-site-surface text-site-text absolute start-1.5 bottom-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold">
                            <PlayIcon size={11} />
                            <span aria-hidden>{views}</span>
                            <span className="sr-only">
                              {words.views.replace('{n}', views)}
                            </span>
                          </span>
                        ) : null}
                      </SiteLink>
                    </li>
                  );
                })}
              </ul>
            ) : null
          }
        </LiveData>
      ) : null}
    </Block>
  );
}

/** The creator's own pictures in a small grid; a link only where one is set. */
function OwnPictures({
  items,
  label,
  ratio,
  className,
  fills = false,
}: {
  items: SocialPicture[];
  label: string;
  ratio: ThumbRatio;
  className: string;
  /**
   * On a grid with even rows (SiteGrid rows="even") the card is as tall as
   * its tile, so the pictures share the room left under the name, each
   * cropped to its share: four go two by two, fewer stay side by side.
   * Anywhere else they keep their shape.
   */
  fills?: boolean;
}) {
  const even = (classes: string) => (fills ? classes : undefined);
  const cover = even(
    'in-data-[rows=even]:absolute in-data-[rows=even]:inset-0 in-data-[rows=even]:size-full in-data-[rows=even]:aspect-auto'
  );
  return (
    <ul
      aria-label={label}
      data-social-pictures=""
      className={cn(
        'm-0 grid list-none gap-2 p-0',
        className,
        even(
          items.length === 4
            ? 'in-data-[rows=even]:min-h-24 in-data-[rows=even]:flex-auto in-data-[rows=even]:grid-cols-2 in-data-[rows=even]:grid-rows-2 in-data-[rows=even]:@sm:grid-cols-2'
            : 'in-data-[rows=even]:min-h-24 in-data-[rows=even]:flex-auto in-data-[rows=even]:grid-rows-1'
        )
      )}
    >
      {items.map((item, i) => {
        const picture = (
          <Thumb
            src={item.src}
            alt={item.alt?.trim() ?? ''}
            ratio={ratio}
            sizes="(min-width: 768px) 144px, 30vw"
            className={cn('w-full', cover)}
            marks={editable(`pictures.${i}.src`, 'picture')}
          />
        );
        return (
          <li
            key={i}
            className={cn(
              'm-0 min-w-0',
              even('in-data-[rows=even]:relative in-data-[rows=even]:min-h-0')
            )}
          >
            {item.href && isSafeHref(item.href) ? (
              <SiteLink
                href={item.href}
                newTab
                action="social_post"
                data-lift=""
                aria-label={item.alt?.trim() ? undefined : hostOf(item.href)}
                className={cn(
                  'rounded-block-inner block overflow-hidden no-underline',
                  cover
                )}
              >
                {picture}
              </SiteLink>
            ) : (
              picture
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** The site a link goes to, as "example.com", to name a picture with no words. */
function hostOf(href: string): string {
  try {
    return new URL(href).hostname.replace(/^www\./, '') || href;
  } catch {
    return href;
  }
}
