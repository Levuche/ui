import type { ReactNode } from 'react';
import { Avatar } from '../atoms/avatar';
import { SectionStatus } from '../atoms/section-status';
import { Thumb } from '../atoms/thumb';
import type {
  CardMediaPlace,
  CardMediaSize,
  ShownCardMedia,
} from '../system/card-media';
import { cn } from '../system/cn';
import { iconTileStyle } from '../system/link-marker';
import { editable, editPath } from '../system/edit';
import { usePageWords } from '../system/page-words';
import { cleanStatus } from '../system/status';

/*
 * What a card shows beside its words (see card-media.ts), and the box that
 * places it before, after or above them. Everything here is a span or an
 * img, so a card that is one big link (a link card, a featured link) can
 * hold it inside its link. Medium is the size the action card always drew.
 */

const PICTURE: Record<CardMediaSize, { className: string; px: number }> = {
  sm: { className: 'size-12', px: 48 },
  md: { className: 'size-18', px: 72 },
  lg: { className: 'size-24', px: 96 },
};

const PHOTO: Record<CardMediaSize, number> = { sm: 48, md: 64, lg: 88 };

const ICON: Record<CardMediaSize, string> = {
  sm: 'size-10 text-xl',
  md: 'size-14 text-2xl',
  lg: 'size-18 text-4xl',
};

/** A fan's box, each cover's width and top, and where each cover sits. */
const FAN: Record<
  CardMediaSize,
  { box: string; cover: string; px: number; at: readonly string[] }
> = {
  sm: {
    box: 'h-14 w-16',
    cover: 'top-0.5 w-9',
    px: 36,
    at: [
      'z-0 -rotate-8 rtl:rotate-8 start-0',
      'z-10 start-3.5',
      'z-20 rotate-8 rtl:-rotate-8 start-7',
    ],
  },
  md: {
    box: 'h-20 w-24',
    cover: 'top-1 w-13',
    px: 52,
    at: [
      'z-0 -rotate-8 rtl:rotate-8 start-0',
      'z-10 start-5',
      'z-20 rotate-8 rtl:-rotate-8 start-10',
    ],
  },
  lg: {
    box: 'h-28 w-32',
    cover: 'top-1.5 w-18',
    px: 72,
    at: [
      'z-0 -rotate-8 rtl:rotate-8 start-0',
      'z-10 start-7',
      'z-20 rotate-8 rtl:-rotate-8 start-14',
    ],
  },
};

/** Each stacked picture's size and how far it tucks under the one before. */
const STACK: Record<CardMediaSize, { size: string; tuck: string; px: number }> =
  {
    sm: { size: 'size-8', tuck: '-ms-2.5', px: 32 },
    md: { size: 'size-12', tuck: '-ms-4', px: 48 },
    lg: { size: 'size-16', tuck: '-ms-5', px: 64 },
  };

/**
 * The picture, icon, photo, stack or fan itself. Pictures are read by
 * their alt text or skipped when it's empty; an emoji icon is decoration,
 * since the card's words say what it is. `edit` is the setting's path.
 */
export function CardMediaView({
  media,
  edit = 'media',
  presence,
}: {
  media: ShownCardMedia;
  /** The setting's path, for edit mode. */
  edit?: string;
  /**
   * The card's live status (BlockLook.presence, see status.ts). One set to
   * go on the picture is drawn here, in its corner, in place of the live
   * dot; the card then tells <Block> not to draw it (presenceOnPicture).
   */
  presence?: unknown;
}) {
  const live = usePageWords('liveStatus').live;
  if (cleanStatus(presence)?.target === 'picture') {
    return (
      <span className="relative inline-flex flex-none">
        <CardMediaView media={{ ...media, live: false }} edit={edit} />
        <SectionStatus
          status={presence}
          round={media.type === 'photo'}
          onPicture
        />
      </span>
    );
  }
  const { size } = media;
  if (media.type === 'picture') {
    return (
      <Thumb
        src={media.src}
        alt={media.alt}
        ratio="square"
        sizes={`${PICTURE[size].px}px`}
        className={cn(PICTURE[size].className, 'flex-none')}
        marks={editable(`${edit}.src`, 'picture')}
      />
    );
  }
  if (media.type === 'icon') {
    return (
      <span
        data-card-media-icon=""
        data-part="row-icon-tile"
        style={iconTileStyle(media.color)}
        className={cn(
          'rounded-block-inner flex flex-none items-center justify-center leading-none',
          'bg-[color-mix(in_oklab,var(--site-accent)_16%,var(--site-surface))]',
          ICON[size]
        )}
      >
        {media.src ? (
          <Thumb
            src={media.src}
            alt={media.alt}
            ratio="square"
            fit="contain"
            sizes={`${Math.round(PICTURE[size].px / 2)}px`}
            className="w-3/5 rounded-none"
            marks={editable(`${edit}.src`, 'picture')}
          />
        ) : (
          <span
            aria-hidden="true"
            data-part="icon"
            {...editable(`${edit}.icon`)}
          >
            {media.icon}
          </span>
        )}
      </span>
    );
  }
  if (media.type === 'covers') {
    const fan = FAN[size];
    const one = media.covers.length === 1;
    return (
      <span className={cn('relative isolate block', fan.box, 'flex-none')}>
        {media.covers.map((cover, i) => (
          <Thumb
            key={cover.index}
            src={cover.src}
            alt={cover.alt ?? ''}
            ratio="portrait"
            sizes={`${fan.px}px`}
            className={cn(
              'ring-site-surface absolute',
              fan.cover,
              'shadow-md ring-2',
              fan.at[one ? 1 : i]
            )}
            marks={editable(
              editPath(`${edit}.covers`, cover.index, 'src'),
              'picture'
            )}
          />
        ))}
      </span>
    );
  }
  if (media.type === 'stack') {
    const stack = STACK[size];
    return (
      <span
        data-card-media-stack=""
        className="relative isolate flex flex-none items-center"
      >
        {media.covers.map((cover, i) => (
          <Thumb
            key={cover.index}
            src={cover.src}
            alt={cover.alt ?? ''}
            ratio="square"
            sizes={`${stack.px}px`}
            className={cn(
              'ring-site-surface ring-2',
              stack.size,
              i > 0 && stack.tuck
            )}
            marks={editable(
              editPath(`${edit}.covers`, cover.index, 'src'),
              'picture'
            )}
          />
        ))}
      </span>
    );
  }
  return (
    <span className="relative block flex-none">
      <Avatar
        name={media.name}
        src={media.src}
        alt={media.alt}
        size={PHOTO[size]}
        marks={editable(`${edit}.src`, 'picture')}
      />
      {media.live ? (
        <span
          role="img"
          aria-label={media.liveLabel ?? live}
          className="bg-site-button ring-site-surface absolute end-0.5 bottom-0.5 size-4 rounded-full ring-3"
        >
          <span className="bg-site-button absolute inset-0 rounded-full motion-safe:animate-[levuche-live-ping_1s_cubic-bezier(0,0,0.2,1)_4]" />
        </span>
      ) : null}
    </span>
  );
}

/**
 * A card's words with its media before them, after them or on top. `usual`
 * is where the card puts it when the creator hasn't picked: after the words
 * on an action card, before them elsewhere. `as` is `span` inside a link.
 * Draw it only when there's media to show (cleanCardMedia), so a card
 * without any keeps its HTML exactly.
 */
export function MediaBeside({
  media,
  usual = 'start',
  edit = 'media',
  presence,
  as: Tag = 'div',
  className,
  wordsClassName = 'flex min-w-0 flex-1 flex-col gap-1',
  children,
}: {
  media: ShownCardMedia;
  usual?: CardMediaPlace;
  /** The setting's path, for edit mode. */
  edit?: string;
  /** The card's live status, drawn on the media when set to (see CardMediaView). */
  presence?: unknown;
  as?: 'div' | 'span';
  className?: string;
  /** The box the words go in, beside the media. */
  wordsClassName?: string;
  children: ReactNode;
}) {
  const place = media.place ?? usual;
  const art = <CardMediaView media={media} edit={edit} presence={presence} />;
  return (
    <Tag
      // Written only when the creator picked a side, so an action card
      // saved before keeps its HTML.
      {...(media.place ? { 'data-card-media': media.place } : {})}
      className={cn(
        place === 'top'
          ? 'flex flex-col items-start gap-3'
          : 'flex items-center gap-4',
        className
      )}
    >
      {place === 'end' ? null : art}
      <Tag
        className={cn(wordsClassName, place === 'top' && 'w-full flex-none')}
      >
        {children}
      </Tag>
      {place === 'end' ? art : null}
    </Tag>
  );
}
