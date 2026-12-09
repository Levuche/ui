import { DetailWords, TitleWords } from '../molecules/highlighted-text';
import type { ReactNode } from 'react';
import { Block, type BlockRootProps } from '../atoms/block';
import { AppIcon, PlayIcon } from '../atoms/icons';
import { SiteLink } from '../atoms/link';
import { Thumb } from '../atoms/thumb';
import { CardActions } from '../molecules/card-actions';
import { CardMediaView } from '../molecules/card-media';
import { CardPriceView } from '../molecules/card-price';
import {
  LinkTile,
  linkTileColours,
  type LinkTileLook,
  type LinkTileShape,
  type LinkTileStyle,
} from '../molecules/link-tile';
import { cardActions, type CardAction } from '../system/card-actions';
import {
  cleanCardMedia,
  type CardMedia as CardMediaSetting,
} from '../system/card-media';
import { cleanCardPrice, type CardPrice } from '../system/card-price';
import { cn } from '../system/cn';
import { linkMarker, type LinkMarker } from '../system/link-marker';
import { textStyleCss, type TextStyle } from '../system/text-style';
import { editable, editPath } from '../system/edit';
import { isSafeHref, type LinkBehavior } from '../system/href';
import { cssImageUrl, type ImageSrc } from '../system/image';
import { WORDS_EN } from '../system/words/en';
import { usePageWords } from '../system/page-words';
import { filled } from '../system/filled';
import { rowStyleProps, type RowStyle } from '../system/row-style';
import { surfaceProps } from '../system/surface';

/*
 * Single links in their own shapes, each a block the creator places on the
 * grid by itself: a card that shows the linked site's preview, a square logo
 * tile, a small chip, and badges for an app's store pages. The app reads a
 * site's preview picture and icon from its address and passes them in; none
 * of these fetch anything.
 */

/**
 * Where a single-link block's link and pictures are set. LinkTile marks
 * `favicon` once it takes that part.
 */
const TILE_EDIT = {
  href: 'href',
  image: 'image',
  favicon: 'favicon',
} as const;

/**
 * One link as a card that shows the site it goes to: its preview picture,
 * only its icon, or only words (`look`). Sits on the page by default (tone
 * plain), like a link in a list.
 */
export function LinkCard({
  href,
  title,
  highlight,
  detail,
  image,
  imageAlt = '',
  favicon,
  look = 'preview',
  tileStyle = 'filled',
  arrow = true,
  marker,
  actions,
  media,
  price,
  titleStyle,
  detailStyle,
  newTab,
  sponsored,
  nofollow,
  opens,
  rowStyle,
  ...root
}: BlockRootProps &
  LinkBehavior & {
    href: string;
    title: string;
    /** Words of the title to set apart (see HIGHLIGHT_SETTING). */
    highlight?: string;
    /** The title's own font, size, weight, spacing and colour (text-style.ts). */
    titleStyle?: TextStyle;
    /** The detail line's own text style. */
    detailStyle?: TextStyle;
    /** A second line, such as the site's own description. */
    detail?: ReactNode;
    /** The site's preview picture. */
    image?: ImageSrc | null;
    /** Leave empty when the picture only repeats the title. */
    imageAlt?: string;
    /** The site's small icon. */
    favicon?: ImageSrc | null;
    look?: LinkTileLook;
    tileStyle?: LinkTileStyle;
    /** A round arrow at the end that says the link goes somewhere. */
    arrow?: boolean;
    /**
     * What the end shows, over `arrow`: a round arrow, ↗ for another site,
     * `auto` for one or the other by the address, or none (see
     * link-marker.ts).
     */
    marker?: LinkMarker;
    /** Up to two buttons under the link, inside its tile (see card-actions.ts). */
    actions?: CardAction[];
    /**
     * A picture, icon, photo, stack or fan beside the words, in place of the
     * site's preview picture (see card-media.ts).
     */
    media?: CardMediaSetting;
    /**
     * A price under the words, with an old price struck through and the
     * saving worked out (see card-price.ts).
     */
    price?: CardPrice;
    /** The row's own fill, line, corners, height, icon and arrow (see row-style.ts). */
    rowStyle?: RowStyle;
  }) {
  const { style: rowVars, ...rowMarks } = rowStyleProps(rowStyle);
  // With buttons, the tile's box holds the link and the buttons beside it
  // (a link can't hold links), and the link inside it is drawn plain.
  const withActions = cardActions(actions).length > 0;
  const shownMedia = cleanCardMedia(media);
  const shownPrice = cleanCardPrice(price);
  const tile = (
    <LinkTile
      data-part="card"
      href={href}
      image={image}
      imageAlt={imageAlt}
      favicon={favicon}
      look={look}
      detail={
        filled(detail) ? (
          <span {...editable('detail')} style={textStyleCss(detailStyle)}>
            <DetailWords text={detail} />
          </span>
        ) : (
          detail
        )
      }
      trailing={linkMarker(marker, href, arrow ? 'arrow' : null) ?? undefined}
      tileStyle={withActions ? 'plain' : tileStyle}
      newTab={newTab}
      sponsored={sponsored}
      nofollow={nofollow}
      opens={opens}
      edit={TILE_EDIT}
      {...(shownPrice ? { below: <CardPriceView price={shownPrice} /> } : {})}
      {...(shownMedia
        ? {
            beside: (
              <CardMediaView media={shownMedia} presence={root.presence} />
            ),
            besidePlace: shownMedia.place ?? 'start',
          }
        : {})}
    >
      <span
        data-part="title"
        {...editable('title')}
        style={textStyleCss(titleStyle)}
      >
        <TitleWords text={title} highlight={highlight} />
      </span>
    </LinkTile>
  );
  return (
    <Block
      name="link-card"
      defaults={{ tone: 'plain' }}
      presenceOnPicture={shownMedia !== null}
      {...root}
      {...rowMarks}
      {...(rowMarks['data-row-style']
        ? { style: { ...rowVars, ...root.style } }
        : {})}
      // A narrow card puts its picture above its words (link-tile.tsx).
      className={cn('@container/link-card', root.className)}
    >
      {withActions ? (
        <div
          data-tile-style={tileStyle}
          className={cn(
            'rounded-block flex flex-col pb-3',
            linkTileColours(tileStyle)
          )}
        >
          {tile}
          <CardActions actions={actions} className="px-3" />
        </div>
      ) : (
        tile
      )}
    </Block>
  );
}

/**
 * One link as a square tile: a big logo or picture, the link's name under
 * it, and a small arrow badge in the corner. Two sit side by side on the
 * grid. `look` preview lets the picture fill the tile.
 *
 * `shape` makes it wide (two squares side by side) or tall (one over the
 * other), sized so it lines up with the square tiles beside it on a grid;
 * a bigger square is the same tile across more columns. In a cell taller
 * than its shape (a taller section shares its row) it grows to fill it.
 */
export function LogoTile({
  href,
  title,
  image,
  imageAlt = '',
  favicon,
  icon,
  look,
  shape = 'square',
  tileStyle = 'filled',
  tint,
  newTab,
  sponsored,
  nofollow,
  opens,
  ...root
}: BlockRootProps &
  LinkBehavior & {
    href: string;
    title: string;
    /** Square, wide or tall (see above). */
    shape?: LinkTileShape;
    /** The logo, or with `look` preview a picture that fills the tile. */
    image?: ImageSrc | null;
    /** Leave empty when the picture only repeats the title. */
    imageAlt?: string;
    /** The site's small icon, shown big with `look` favicon. */
    favicon?: ImageSrc | null;
    /** An icon from the app, when there's no picture. */
    icon?: ReactNode;
    /** Left out, `image` shows as a logo. */
    look?: LinkTileLook;
    tileStyle?: LinkTileStyle;
    /** The brand colour the tile is washed with, as "#ff0000". */
    tint?: string;
  }) {
  // The tile is the card: with its own surface (a colour or a gradient) the
  // block's fill is the tile's, edge to edge, and the link inside is drawn
  // plain over it. A padded card around a filled tile read as a frame (#277).
  const ownSurface = Boolean(surfaceProps(root.surface)['data-surface']);
  return (
    <Block
      name="logo-tile"
      defaults={{ tone: 'plain' }}
      {...root}
      // The wide and tall shapes read this width.
      className={cn(
        '@container',
        ownSurface && 'overflow-hidden p-0',
        root.className
      )}
    >
      <LinkTile
        variant="icon"
        shape={shape}
        href={href}
        image={image}
        imageAlt={imageAlt}
        favicon={favicon}
        icon={icon}
        look={look}
        tileStyle={ownSurface ? 'plain' : tileStyle}
        tint={tint}
        newTab={newTab}
        sponsored={sponsored}
        nofollow={nofollow}
        opens={opens}
        edit={TILE_EDIT}
      >
        <span data-part="title" {...editable('title')}>
          {title}
        </span>
      </LinkTile>
    </Block>
  );
}

/**
 * One link as a small chip, tinted in its brand colour (the accent when
 * there's none): an icon over a short name. Four fit across a phone.
 */
export function LinkChip({
  href,
  title,
  image,
  imageAlt = '',
  favicon,
  icon,
  look,
  tint,
  newTab,
  sponsored,
  nofollow,
  opens,
  ...root
}: BlockRootProps &
  LinkBehavior & {
    href: string;
    /** Short, as "Shop": a chip has room for a word or two. */
    title: string;
    image?: ImageSrc | null;
    /** Leave empty when the picture only repeats the title. */
    imageAlt?: string;
    /** The site's small icon, shown with `look` favicon. */
    favicon?: ImageSrc | null;
    /** An icon from the app, when there's no picture. */
    icon?: ReactNode;
    look?: LinkTileLook;
    /** The brand colour, as "#ff0000". */
    tint?: string;
  }) {
  return (
    <Block name="link-chip" defaults={{ tone: 'plain' }} {...root}>
      <LinkTile
        variant="chip"
        href={href}
        image={image}
        imageAlt={imageAlt}
        favicon={favicon}
        icon={icon}
        look={look}
        tint={tint}
        newTab={newTab}
        sponsored={sponsored}
        nofollow={nofollow}
        opens={opens}
        edit={TILE_EDIT}
      >
        <span data-part="title" {...editable('title')}>
          {title}
        </span>
      </LinkTile>
    </Block>
  );
}

/** The app stores a badge can link to. */
export const APP_STORES = ['app-store', 'google-play'] as const;
export type AppStoreName = (typeof APP_STORES)[number];

export type AppBadgeLabels = {
  /** The list's name, for screen readers. */
  list: string;
  /** The small line over the store's name. */
  appStoreLead: string;
  appStore: string;
  googlePlayLead: string;
  googlePlay: string;
};

export const APP_BADGE_LABELS: AppBadgeLabels = WORDS_EN.appBadges;

/** The host each store's app pages are on. */
const STORE_HOSTS: Record<AppStoreName, string> = {
  'app-store': 'apps.apple.com',
  'google-play': 'play.google.com',
};

/**
 * Whether `href` is an app's page in `store`: on apps.apple.com for the App
 * Store, play.google.com for Google Play, over https. A badge that names
 * one store and opens somewhere else misleads, so AppBadges leaves it out
 * and an editor can say so with this.
 */
export function isAppStoreLink(store: AppStoreName, href: string): boolean {
  if (!APP_STORES.includes(store) || typeof href !== 'string') return false;
  if (!isSafeHref(href)) return false;
  try {
    const url = new URL(href.trim());
    return (
      url.protocol === 'https:' &&
      url.hostname.toLowerCase() === STORE_HOSTS[store] &&
      url.pathname.length > 1
    );
  } catch {
    return false;
  }
}

/** One app store link. */
export type AppBadgeLink = LinkBehavior & {
  store: AppStoreName;
  /** The app's page in that store. */
  href: string;
  /**
   * The store's own badge picture, when the app has it. Without one, the
   * badge is drawn in the page's colours.
   */
  badge?: ImageSrc | null;
};

const STORE_WORDS: Record<
  AppStoreName,
  { lead: keyof AppBadgeLabels; name: keyof AppBadgeLabels; icon: ReactNode }
> = {
  'app-store': {
    lead: 'appStoreLead',
    name: 'appStore',
    icon: <AppIcon size={24} />,
  },
  'google-play': {
    lead: 'googlePlayLead',
    name: 'googlePlay',
    icon: <PlayIcon size={24} />,
  },
};

/**
 * Badges that link to an app's pages in the App Store and Google Play, side
 * by side. Each is drawn in the page's text colour, or shows the store's own
 * badge picture when the app passes one. A badge whose link isn't on its
 * store (see isAppStoreLink) is left out.
 */
export function AppBadges({
  apps,
  labels: given,
  ...root
}: BlockRootProps & {
  apps: AppBadgeLink[];
  labels?: Partial<AppBadgeLabels>;
}) {
  const labels = usePageWords('appBadges', given);
  return (
    <Block
      as="nav"
      name="app-badges"
      aria-label={labels.list}
      defaults={{ tone: 'plain' }}
      {...root}
    >
      <ul className="m-0 flex list-none flex-wrap gap-2.5 p-0">
        {apps.map(({ store, href, badge, ...link }, i) => {
          // Mapped before filtering, so `i` is the app's place in the setting.
          if (!isAppStoreLink(store, href)) return null;
          const words = STORE_WORDS[store];
          const lead = labels[words.lead];
          const name = labels[words.name];
          const picture = badge && cssImageUrl(badge) ? badge : null;
          return (
            <li key={`${i}-${store}`} className="m-0">
              <SiteLink
                href={href}
                action="app_store_click"
                data-store={store}
                data-lift=""
                data-part="button"
                {...editable(editPath('apps', i, 'href'), 'link')}
                {...link}
                className={cn(
                  'rounded-block inline-flex min-h-12 items-center no-underline hover:opacity-90',
                  picture
                    ? ''
                    : 'bg-site-text text-site-bg gap-2.5 py-1.5 ps-3 pe-4'
                )}
              >
                {picture ? (
                  <Thumb
                    src={picture}
                    alt={`${lead} ${name}`}
                    fit="contain"
                    sizes="180px"
                    className="h-12 w-auto rounded-none"
                    marks={editable(editPath('apps', i, 'badge'), 'picture')}
                  />
                ) : (
                  <>
                    {words.icon}
                    <span className="flex flex-col text-start leading-tight">
                      <span
                        {...editable(`labels.${words.lead}`)}
                        className="text-xs"
                      >
                        {lead}
                      </span>{' '}
                      <span
                        {...editable(`labels.${words.name}`)}
                        className="text-lg font-semibold"
                      >
                        {name}
                      </span>
                    </span>
                  </>
                )}
              </SiteLink>
            </li>
          );
        })}
      </ul>
    </Block>
  );
}
