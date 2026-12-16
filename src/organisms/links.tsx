import { DetailWords, TitleWords } from '../molecules/highlighted-text';
import type { ReactNode } from 'react';
import { Block, type BlockRootProps } from '../atoms/block';
import { SectionBadge } from '../atoms/section-badge';
import type { BlockBadge } from '../system/badge';
import { SocialPlatformIcon } from '../atoms/brand-icons';
import { GlobeIcon } from '../atoms/icons';
import { SiteLink } from '../atoms/link';
import { Thumb, type ThumbRatio } from '../atoms/thumb';
import { CardActions } from '../molecules/card-actions';
import { MediaBeside } from '../molecules/card-media';
import { LinkMarkerView } from '../molecules/link-marker';
import { CardPriceView } from '../molecules/card-price';
import { cardActions, type CardAction } from '../system/card-actions';
import { cleanCardMedia, type CardMedia } from '../system/card-media';
import { cleanCardPrice, type CardPrice } from '../system/card-price';
import { cn } from '../system/cn';
import { rowStyleProps, type RowStyle } from '../system/row-style';
import { priceStyleProps, type PriceStyle } from '../system/price-style';
import { linkMarker, type LinkMarker } from '../system/link-marker';
import { textStyleCss, type TextStyle } from '../system/text-style';
import { editable, editPath, editPaths } from '../system/edit';
import type { LinkBehavior } from '../system/href';
import {
  LinkTile,
  type LinkTileLook,
  type LinkTileStyle,
  type LinkTileVariant,
} from '../molecules/link-tile';
import type { ImageSrc } from '../system/image';
import { ItemList } from '../molecules/item-list';
import {
  linkLayout,
  type ItemLayoutProps,
  type LinkLayoutName,
} from '../system/item-layout';
import { usePageWords } from '../system/page-words';
import { socialPlatformFromHref } from '../system/social';
import { filled } from '../system/filled';
import { SiteIcon } from '../atoms/site-icon';
import { OwnIcon } from '../atoms/own-icon';
import { isSiteIconName, type SiteIconName } from '../system/site-icons';
import { ownIconDrawing } from '../system/own-icon';

/** One link in a list. */
export type LinkItem = LinkBehavior & {
  label: string;
  href: string;
  icon?: ReactNode;
  /** A small picture on the start side, in place of the icon. */
  image?: ImageSrc | null;
  imageAlt?: string;
  /** The site's small icon, for the list's `look` favicon or preview. */
  favicon?: ImageSrc | null;
  /** The link's brand colour, as "#ff0000", for chips and square tiles. */
  tint?: string;
  detail?: ReactNode;
  /**
   * A price, `arrow` for a round arrow or `external` for ↗. Left out, the
   * list's `marker`.
   */
  trailing?: ReactNode | 'arrow' | 'external';
  /**
   * An emoji, as "📘", in the small tile before the words when there's no
   * picture. The creator's own, so it's drawn over the app's `icon`.
   */
  emoji?: string;
  /**
   * An icon from the built-in set (SITE_ICON_NAMES, ui#325), as "music", in
   * the same small tile, drawn in the tile's colours. An emoji wins over it;
   * it wins over the app's `icon`. A name not in the set draws nothing.
   */
  iconName?: SiteIconName;
  /**
   * The creator's own icon (ui#325): an SVG cleanOwnIcon wrote, drawn in
   * the same tile in the tile's colours. An emoji wins over it; it wins
   * over `iconName` and the app's `icon`. Anything that isn't a clean icon
   * draws nothing.
   */
  iconSvg?: string;
  /** The colour of that tile, over the list's `iconColor` (see iconTileStyle). */
  iconColor?: string;
  /**
   * The row's own badge, as a section's (BlockLook.tag, see badge.ts):
   * above the row, or pinned to a corner of it (ui#310).
   */
  tag?: BlockBadge;
};

/** A row's own end words: a marker keyword, or words such as a price. */
const MARKER_WORDS = new Set(['arrow', 'external']);

/**
 * A column of links, as on a link-in-bio page. On a tablet and desktop it
 * can show two or three to a row. Sits on the page by default (tone plain);
 * each link is a tile in `tileStyle`.
 *
 * `variant` icon shows square logo tiles, two to a row (three from a tablet
 * with `columns` 3); `variant` chip shows small tinted chips, four to a row.
 * `look` picks what every link shows of its site (see LinkTileLook).
 */
export function LinkList({
  links,
  label: labelProp,
  tileStyle = 'filled',
  tileAlign = 'start',
  columns = 1,
  variant = 'row',
  look,
  marker,
  iconColor,
  rowStyle,
  priceStyle,
  itemLayout,
  perPhone,
  perTablet,
  perComputer,
  peek,
  arrows,
  dots,
  ...root
}: BlockRootProps &
  Omit<ItemLayoutProps, 'itemLayout'> & {
    /**
     * How the links sit (ui#284): `shape` (or left out) as the shape has
     * them, or one of the shared layouts, which start from the shape's own
     * counts (LINK_SHAPE_LAYOUTS).
     */
    itemLayout?: LinkLayoutName;
    links: LinkItem[];
    /** Accessible name for the list. */
    label?: string;
    tileStyle?: LinkTileStyle;
    tileAlign?: 'start' | 'center';
    /**
     * Links to a row from a tablet up, for rows and square tiles as the
     * shape has them. A shared layout's counts take its place.
     */
    columns?: 1 | 2 | 3;
    variant?: LinkTileVariant;
    look?: LinkTileLook;
    /**
     * What every row shows at its far end when it has nothing of its own: a
     * round arrow, ↗ for another site, or `auto` for one or the other by its
     * address (see link-marker.ts). Left out, nothing.
     */
    marker?: LinkMarker;
    /** The colour of every row's icon tile, as "#ffd9c2" (see iconTileStyle). */
    iconColor?: string;
    /**
     * A row's own end words, such as a price, on their own or as a pill
     * (see price-style.ts).
     */
    priceStyle?: PriceStyle;
    /**
     * The rows' own fill, line, corners and height, icon and arrow (see
     * row-style.ts).
     */
    rowStyle?: RowStyle;
  }) {
  const own = usePageWords('props');
  const label = labelProp === undefined ? own.links : labelProp;
  const { style: pillVars, ...pillMark } = priceStyleProps(priceStyle);
  const pill = 'data-price-pill' in pillMark;
  const { style: rowVars, ...rowMarks } = rowStyleProps(rowStyle, {
    tile: iconColor,
  });
  const laid = linkLayout(
    { itemLayout, perPhone, perTablet, perComputer, peek, arrows, dots },
    variant
  );
  const Item = laid ? 'div' : 'li';
  const rows = links.map(
    (
      {
        label: text,
        href,
        detail,
        trailing: ownTrailing,
        emoji,
        iconName,
        iconSvg,
        iconColor: ownIconColor,
        tag,
        ...link
      },
      i
    ) => {
      const trailing = filled(ownTrailing)
        ? ownTrailing
        : (linkMarker(marker, href) ?? ownTrailing);
      const tileColor = filled(ownIconColor) ? ownIconColor : iconColor;
      return (
        <Item
          key={`${i}-${href}`}
          className={cn(
            laid ? 'flex h-full flex-col' : 'm-0 min-w-0',
            tag && 'relative flex flex-col gap-1.5'
          )}
        >
          {tag ? (
            <SectionBadge badge={tag} edit={editPath('links', i, 'tag')} />
          ) : null}
          <LinkTile
            href={href}
            tileStyle={tileStyle}
            align={tileAlign}
            variant={variant}
            {...(laid ? { className: 'flex-1' } : {})}
            look={look}
            {...link}
            {...(filled(emoji)
              ? {
                  icon: (
                    <span
                      className="text-xl leading-none"
                      data-part="icon"
                      {...editable(editPath('links', i, 'emoji'))}
                    >
                      {emoji}
                    </span>
                  ),
                }
              : ownIconDrawing(iconSvg)
                ? {
                    icon: (
                      <span
                        className="inline-flex leading-none"
                        data-part="icon"
                        {...editable(editPath('links', i, 'iconSvg'))}
                      >
                        <OwnIcon svg={iconSvg} />
                      </span>
                    ),
                  }
                : isSiteIconName(iconName)
                  ? {
                      icon: (
                        <span
                          className="inline-flex leading-none"
                          data-part="icon"
                          {...editable(editPath('links', i, 'iconName'))}
                        >
                          <SiteIcon name={iconName} />
                        </span>
                      ),
                    }
                  : {})}
            {...(tileColor ? { markColor: tileColor } : {})}
            detail={
              detail ? (
                <span {...editable(editPath('links', i, 'detail'))}>
                  <DetailWords text={detail} />
                </span>
              ) : (
                detail
              )
            }
            trailing={
              trailing &&
              !(typeof trailing === 'string' && MARKER_WORDS.has(trailing)) ? (
                <span
                  data-part="meta"
                  {...editable(editPath('links', i, 'trailing'))}
                  {...(pill ? { 'data-row-price': '' } : {})}
                >
                  {trailing}
                </span>
              ) : (
                trailing
              )
            }
            edit={editPaths(editPath('links', i), ['href', 'image', 'favicon'])}
          >
            <span
              data-part="title"
              {...editable(editPath('links', i, 'label'))}
            >
              {text}
            </span>
          </LinkTile>
        </Item>
      );
    }
  );
  return (
    <Block
      as="nav"
      name="link-list"
      aria-label={label}
      defaults={{ tone: 'plain' }}
      {...root}
      {...pillMark}
      {...rowMarks}
      {...(pill || rowMarks['data-row-style']
        ? { style: { ...pillVars, ...rowVars, ...root.style } }
        : {})}
    >
      {laid ? (
        <ItemList
          layout={laid.layout}
          minWidth={laid.minWidth}
          gap={variant === 'chip' ? 0.5 : 0.625}
          // The nav already carries the name; a row to swipe names its
          // scrolling region with it too.
          name={label}
        >
          {rows}
        </ItemList>
      ) : (
        <ul
          data-variant={variant}
          className={cn(
            'm-0 grid list-none gap-2.5 p-0',
            variant === 'chip'
              ? 'grid-cols-4 gap-2'
              : variant === 'icon'
                ? cn('grid-cols-2', columns === 3 && 'md:grid-cols-3')
                : cn(
                    columns === 2 && 'md:grid-cols-2',
                    columns === 3 && 'md:grid-cols-3'
                  )
          )}
        >
          {rows}
        </ul>
      )}
    </Block>
  );
}

/**
 * A link shown big: a picture over its title, for the one link a creator
 * wants seen first (a new video, a launch).
 */
export function FeaturedLink({
  href,
  title,
  highlight,
  detail,
  image,
  imageAlt = '',
  ratio = 'video',
  actions,
  media,
  price,
  titleStyle,
  detailStyle,
  marker,
  newTab,
  sponsored,
  nofollow,
  opens,
  ...root
}: BlockRootProps &
  LinkBehavior & {
    href: string;
    title: string;
    /** Words of the title to set apart (see HIGHLIGHT_SETTING). */
    highlight?: string;
    detail?: ReactNode;
    image?: ImageSrc | null;
    /** Leave empty when the picture only repeats the title. */
    imageAlt?: string;
    ratio?: ThumbRatio;
    /** Up to two buttons under the title (see card-actions.ts). */
    actions?: CardAction[];
    /** A picture, icon, photo, stack or fan beside the title (see card-media.ts). */
    media?: CardMedia;
    /** A price under the words, with the saving worked out (see card-price.ts). */
    price?: CardPrice;
    /** The title's own font, size, weight, spacing and colour (text-style.ts). */
    titleStyle?: TextStyle;
    /** The detail line's own text style. */
    detailStyle?: TextStyle;
    /**
     * A round arrow or ↗ beside the words (see link-marker.ts). Left out,
     * none.
     */
    marker?: LinkMarker;
  }) {
  // The buttons sit beside the card's link, not in it (a link can't hold
  // links), so the words above them lose their bottom padding.
  const withActions = cardActions(actions).length > 0;
  const shownMedia = cleanCardMedia(media);
  const shownPrice = cleanCardPrice(price);
  const shownMarker = linkMarker(marker, href);
  const text = (
    <>
      <span
        data-part="title"
        {...editable('title')}
        className="font-semibold"
        style={textStyleCss(titleStyle)}
      >
        <TitleWords text={title} highlight={highlight} />
      </span>
      {filled(detail) ? (
        <span
          data-part="detail"
          {...editable('detail', 'longText')}
          className="text-site-text-2 text-sm whitespace-pre-line"
          style={textStyleCss(detailStyle)}
        >
          <DetailWords text={detail} />
        </span>
      ) : null}
      {shownPrice ? (
        <CardPriceView price={shownPrice} className="mt-1" />
      ) : null}
    </>
  );
  // With a marker, the words keep their column and the marker sits after it.
  const words = shownMarker ? (
    <span className="flex items-center gap-3">
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">{text}</span>
      <LinkMarkerView marker={shownMarker} />
    </span>
  ) : (
    text
  );
  return (
    <Block
      name="featured-link"
      defaults={{ tone: 'surface' }}
      data-lift=""
      presenceOnPicture={shownMedia !== null}
      {...root}
      className={cn('overflow-hidden p-0', root.className)}
    >
      <SiteLink
        href={href}
        newTab={newTab}
        sponsored={sponsored}
        nofollow={nofollow}
        opens={opens}
        action="link_click"
        data-part="card"
        {...editable('href', 'link')}
        // lv-tile-fill and lv-tile-grow: in a tile taller than the card the
        // picture takes the room left (tokens.css, #273).
        className="text-site-text lv-tile-fill relative flex flex-col no-underline"
        // On the card's top corner, on the card's own fill: after the
        // words it sat in the padding under them.
        paidLabelClassName="bg-site-surface text-site-text absolute end-2 top-2 ms-0 border-transparent"
      >
        <Thumb
          src={image}
          alt={imageAlt}
          ratio={ratio}
          className="lv-tile-grow w-full rounded-none"
          marks={editable('image', 'picture')}
        />
        {shownMedia ? (
          <MediaBeside
            media={shownMedia}
            presence={root.presence}
            as="span"
            className={cn('p-block', withActions && 'pb-0')}
            wordsClassName="flex min-w-0 flex-1 flex-col gap-0.5"
          >
            {words}
          </MediaBeside>
        ) : (
          <span
            className={cn(
              'p-block flex flex-col gap-0.5',
              withActions && 'pb-0'
            )}
          >
            {words}
          </span>
        )}
      </SiteLink>
      <CardActions actions={actions} className="px-block pb-block" />
    </Block>
  );
}

/** The platform's mark for a social address, or a globe for any other. */
function AccountIcon({ href }: { href: string }) {
  const platform = socialPlatformFromHref(href);
  return platform ? (
    <SocialPlatformIcon platform={platform} />
  ) : (
    <GlobeIcon size={20} />
  );
}

/** A row of icon links to the creator's social accounts. */
export function SocialIcons({
  links,
  label: labelProp,
  iconStyle = 'plain',
  ...root
}: BlockRootProps & {
  /**
   * `label` names each link for screen readers, as "Instagram". `icon` left
   * out: the platform's own mark, read from the address, or a globe for an
   * address that is no known platform.
   */
  links: (LinkBehavior & { label: string; href: string; icon?: ReactNode })[];
  label?: string;
  /**
   * `filled` puts each icon on a round tile, `outline` in a ring, and `chip`
   * on a round chip in the card colour with a thin line.
   */
  iconStyle?: 'plain' | 'filled' | 'outline' | 'chip';
}) {
  const own = usePageWords('props');
  const label = labelProp === undefined ? own.socialAccounts : labelProp;
  // No links, nothing to show: no empty strip on the page.
  if (!links.length) return null;
  return (
    <Block
      as="nav"
      name="social-icons"
      aria-label={label}
      defaults={{ tone: 'plain', align: 'center' }}
      {...root}
    >
      <ul className="m-0 flex list-none flex-wrap gap-1 p-0">
        {links.map(({ label: name, href, icon, ...link }, i) => (
          <li key={`${i}-${href}`} className="m-0">
            <SiteLink
              href={href}
              aria-label={name}
              title={name}
              action="social_click"
              data-lift=""
              data-part="link"
              {...editable(editPath('links', i, 'href'), 'link')}
              {...link}
              className={cn(
                'text-site-text size-control-md inline-flex items-center justify-center rounded-full',
                iconStyle === 'plain' && 'hover:bg-site-surface-2',
                iconStyle === 'filled' && 'bg-site-surface-2',
                iconStyle === 'outline' && 'border-site-border border-2',
                iconStyle === 'chip' &&
                  'bg-site-surface border-site-border hover:bg-site-surface-2 border'
              )}
            >
              {icon ?? <AccountIcon href={href} />}
            </SiteLink>
          </li>
        ))}
      </ul>
    </Block>
  );
}
