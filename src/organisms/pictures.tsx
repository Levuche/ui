import type { ReactNode } from 'react';
import { Block, type BlockRootProps } from '../atoms/block';
import { WORDS_EN } from '../system/words/en';
import { SiteLink } from '../atoms/link';
import { LogoMarquee } from '../molecules/logo-marquee';
import type { MotionToggleLabels } from '../molecules/motion-toggle';
import type { HeadingTag } from '../molecules/item-head';
import { Thumb, type ThumbRatio } from '../atoms/thumb';
import { TileCaption, UNDER_CAPTION } from '../molecules/tile-caption';
import { CardActions } from '../molecules/card-actions';
import type { CardAction } from '../system/card-actions';
import { isOverCaption, type CaptionStyle } from '../system/gallery';
import { cn } from '../system/cn';
import { editable, editPath } from '../system/edit';
import type { LinkBehavior } from '../system/href';
import { imageAttrs, toImageSource, type ImageSrc } from '../system/image';
import { usePageWords } from '../system/page-words';
import { motionSeconds } from '../system/motion';
import { filled } from '../system/filled';

/**
 * One picture, with an optional caption, and a link if given. The caption
 * sits under the picture, or over it on a frosted bar or a small label
 * (`captionStyle`).
 *
 * `fill` is for a picture on a grid: where its tile is taller than its
 * shape (a taller section shares its row), the picture grows to the tile's
 * height, cropped from the middle, so the row ends level. Alone in its row
 * it keeps its shape. Off a grid it changes nothing.
 */
export function SiteImage({
  src,
  alt,
  decorative = false,
  caption,
  captionStyle = 'below',
  href,
  ratio = 'auto',
  fit = 'cover',
  fill = false,
  actions,
  newTab,
  sponsored,
  nofollow,
  opens,
  ...root
}: BlockRootProps &
  LinkBehavior & {
    src: ImageSrc | null | undefined;
    /** What the picture shows; it also names the link. */
    alt?: string;
    /**
     * Only decoration: drawn with an empty description, so a screen reader
     * passes over it. Not for a linked picture, which names its link.
     */
    decorative?: boolean;
    caption?: ReactNode;
    /** Where the caption sits: under the picture, or over it. */
    captionStyle?: CaptionStyle;
    href?: string;
    ratio?: ThumbRatio;
    fit?: 'cover' | 'contain';
    /** Grows to the height of its tile on a grid (see above). */
    fill?: boolean;
    /** Up to two buttons under the picture (see card-actions.ts). */
    actions?: CardAction[];
  }) {
  // A caption over the picture shares its grid cell (see TileCaption).
  const over = Boolean(caption) && isOverCaption(captionStyle);
  // A linked picture names its link, so it's never only decoration.
  const description = decorative && !href ? '' : (alt?.trim() ?? '');
  // A link whose picture has no description is named by its caption, or
  // else by the site it goes to, so it's never read as nothing.
  const linkName =
    href && !description
      ? (typeof caption === 'string' && caption.trim()) || hostOf(href)
      : undefined;
  const picture = (
    <Thumb
      src={src}
      alt={description}
      ratio={ratio}
      fit={fit}
      // flex-auto: its shape is where it starts, and it takes the room left.
      className={cn(
        'w-full',
        over && !href && UNDER_CAPTION,
        fill && 'min-h-0 flex-auto'
      )}
      marks={editable('src', 'picture')}
    />
  );
  return (
    <Block
      as="figure"
      name="site-image"
      defaults={{ tone: 'plain' }}
      {...root}
      data-fill={fill ? '' : undefined}
      className={cn(
        'm-0',
        over && 'grid grid-cols-1',
        // A grid stretches the picture's cell by itself; a column has to
        // be told which child takes the room.
        fill && (over ? 'grid-rows-[1fr]' : 'flex flex-col'),
        root.className
      )}
    >
      {href ? (
        <SiteLink
          href={href}
          newTab={newTab}
          sponsored={sponsored}
          nofollow={nofollow}
          opens={opens}
          action="image_click"
          aria-label={linkName || undefined}
          className={cn(
            fill ? 'flex min-h-0 flex-auto flex-col' : 'block',
            over && UNDER_CAPTION
          )}
          data-part="link"
          {...editable('href', 'link')}
        >
          {picture}
        </SiteLink>
      ) : (
        picture
      )}
      {filled(caption) ? (
        <TileCaption captionStyle={captionStyle} edit="caption">
          {caption}
        </TileCaption>
      ) : null}
      {/* Under the picture and its caption, in a row of their own. */}
      <CardActions actions={actions} />
    </Block>
  );
}

/** The site a link goes to, as "example.com", or the link itself. */
function hostOf(href: string): string {
  try {
    return new URL(href).hostname.replace(/^www\./, '') || href;
  } catch {
    // A path on this site, as "/about".
    return href;
  }
}

/** A brand's logo, for LogoStrip. */
export type Logo = LinkBehavior & {
  src: ImageSrc | null | undefined;
  /** The brand's name. */
  alt: string;
  href?: string;
};

export type LogoStripLabels = MotionToggleLabels;

/** What a scrolling LogoStrip's pause button says, in English. */
export const LOGO_STRIP_LABELS: LogoStripLabels = WORDS_EN.logoStrip;

/**
 * Brand logos in a row, as "As seen in" or "Worked with". `scroll` moves
 * them slowly across, with a pause button (WCAG 2.2.2), pausing on hover or
 * focus and while off screen; visitors who ask for less motion get a still,
 * wrapped row instead.
 */
export function LogoStrip({
  title,
  logos,
  mode = 'still',
  speed,
  logoHeight = 32,
  muted = true,
  label: labelProp,
  labels,
  headingAs: Heading = 'h3',
  ...root
}: BlockRootProps & {
  /** Above the logos, such as "As seen in". */
  title?: ReactNode;
  logos: Logo[];
  mode?: 'still' | 'scroll';
  /** Seconds for one full pass when scrolling. */
  speed?: number;
  /** Logo height in px. */
  logoHeight?: number;
  /** Logos in the text colour's grey until hovered. */
  muted?: boolean;
  /** The list's name for screen readers. */
  label?: string;
  /** What the pause button of a scrolling strip says to screen readers. */
  labels?: Partial<LogoStripLabels>;
  /** The title's level on the page. `p` when it's only for looks. */
  headingAs?: HeadingTag;
}) {
  const own = usePageWords('props');
  const label = labelProp === undefined ? own.brands : labelProp;
  const item = (logo: Logo, i: number, hidden = false) => {
    const source = toImageSource(logo.src);
    const path = editPath('logos', i);
    // Logos are at most 160 px wide (max-w-40).
    const image = source ? (
      <img
        data-part="picture"
        {...editable(editPath(path, 'src'), 'picture')}
        {...imageAttrs(source, '160px')}
        alt={hidden ? '' : logo.alt}
        style={{ height: logoHeight }}
        className={cn(
          'w-auto max-w-40 object-contain',
          muted &&
            'opacity-70 grayscale transition hover:opacity-100 hover:grayscale-0 motion-reduce:transition-none'
        )}
      />
    ) : (
      <span
        data-part="caption"
        {...editable(editPath(path, 'alt'))}
        className="text-site-text-2 font-bold"
      >
        {logo.alt}
      </span>
    );
    return (
      <li
        key={`${hidden ? 'copy-' : ''}${i}-${logo.alt}`}
        aria-hidden={hidden || undefined}
        className={cn(
          'm-0 flex flex-none items-center',
          hidden && 'motion-reduce:hidden'
        )}
      >
        {logo.href && !hidden ? (
          <SiteLink
            href={logo.href}
            newTab={logo.newTab}
            sponsored={logo.sponsored}
            nofollow={logo.nofollow}
            opens={logo.opens}
            action="logo_click"
            className="flex items-center"
            data-part="link"
            {...editable(editPath(path, 'href'), 'link')}
          >
            {image}
          </SiteLink>
        ) : (
          image
        )}
      </li>
    );
  };
  const scrolling = mode === 'scroll' && logos.length > 1;
  return (
    <Block
      as="section"
      name="logo-strip"
      aria-label={typeof title === 'string' ? title : label}
      defaults={{ tone: 'plain', align: 'center' }}
      {...root}
    >
      {filled(title) ? (
        <Heading
          data-part="title"
          {...editable('title')}
          className="text-site-text-2 m-0 text-xs font-bold"
        >
          {title}
        </Heading>
      ) : null}
      {scrolling ? (
        <LogoMarquee
          seconds={motionSeconds(speed, 30)}
          labels={labels}
          logos={logos.map((logo, i) => item(logo, i))}
          // The copies make the loop seamless; screen readers skip them.
          copies={logos.map((logo, i) => item(logo, i, true))}
        />
      ) : (
        <ul className="m-0 flex list-none flex-wrap items-center justify-center gap-x-10 gap-y-4 p-0">
          {logos.map((logo, i) => item(logo, i))}
        </ul>
      )}
    </Block>
  );
}
