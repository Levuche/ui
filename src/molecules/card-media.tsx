import type { CSSProperties, ReactNode } from 'react';
import { Avatar } from '../atoms/avatar';
import { SectionStatus } from '../atoms/section-status';
import { Thumb } from '../atoms/thumb';
import {
  mediaPictureStyle,
  type CardMediaPlace,
  type CardMediaSize,
  type ShownCardMedia,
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

/** How far apart a fan's covers sit, in px, at each size (start-3.5, -5, -7). */
const FAN_SPREAD: Record<CardMediaSize, number> = { sm: 14, md: 20, lg: 28 };

const rem = (px: number) => `${Math.round((px / 16) * 10000) / 10000}rem`;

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
  const { size, look } = media;
  if (media.type === 'picture') {
    return (
      <Thumb
        src={media.src}
        alt={media.alt}
        ratio="square"
        sizes={`${look?.width ?? PICTURE[size].px}px`}
        className={cn(PICTURE[size].className, 'flex-none')}
        style={mediaPictureStyle(look)}
        marks={editable(`${edit}.src`, 'picture')}
      />
    );
  }
  if (media.type === 'icon') {
    return (
      <span
        data-card-media-icon=""
        data-part="row-icon-tile"
        style={
          look
            ? {
                ...iconTileStyle(media.color),
                ...mediaPictureStyle(look),
                ...(look.width !== undefined
                  ? {
                      fontSize: `${Math.round((look.width / 16) * 0.45 * 1000) / 1000}rem`,
                    }
                  : {}),
              }
            : iconTileStyle(media.color)
        }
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
    // Its own width and spread replace the size's (ui#311): the box holds
    // the covers spread out and leaned, as the size's boxes do.
    const own = look && (look.width !== undefined || look.spread !== undefined);
    const width = look?.width ?? fan.px;
    const spread = look?.spread ?? FAN_SPREAD[size];
    return (
      <span
        className={cn('relative isolate block', fan.box, 'flex-none')}
        style={
          own
            ? {
                width: rem(width + 2 * spread),
                height: rem(Math.round(width * 1.55)),
              }
            : undefined
        }
      >
        {media.covers.map((cover, i) => (
          <Thumb
            key={cover.index}
            src={cover.src}
            alt={cover.alt ?? ''}
            ratio="portrait"
            sizes={`${width}px`}
            className={cn(
              'ring-site-surface absolute',
              fan.cover,
              'shadow-md ring-2',
              fan.at[one ? 1 : i]
            )}
            style={
              look
                ? {
                    ...mediaPictureStyle(look, { square: false }),
                    ...(own
                      ? { insetInlineStart: rem((one ? 1 : i) * spread) }
                      : {}),
                  }
                : undefined
            }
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
            sizes={`${look?.width ?? stack.px}px`}
            className={cn(
              'ring-site-surface ring-2',
              stack.size,
              i > 0 && stack.tuck
            )}
            style={
              look
                ? {
                    ...mediaPictureStyle(look),
                    ...(i > 0 && look.spread !== undefined
                      ? { marginInlineStart: rem(-look.spread) }
                      : {}),
                  }
                : undefined
            }
            marks={editable(
              editPath(`${edit}.covers`, cover.index, 'src'),
              'picture'
            )}
          />
        ))}
      </span>
    );
  }
  // A photo's line and corners reach its picture or initials through CSS
  // (tokens.css), since the avatar writes its own size inline.
  const photoLook = mediaPictureStyle(look && { ...look, width: undefined });
  return (
    <span
      className="relative block flex-none"
      {...(photoLook
        ? {
            'data-card-media-photo': '',
            style: {
              ...(photoLook.border ? { '--media-line': photoLook.border } : {}),
              ...(photoLook.borderRadius !== undefined
                ? { '--media-radius': photoLook.borderRadius }
                : {}),
            } as CSSProperties,
          }
        : {})}
    >
      <Avatar
        name={media.name}
        src={media.src}
        alt={media.alt}
        size={look?.width ?? PHOTO[size]}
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
 * The least room a card's words take beside its media: about ten letters of
 * a title. Below it the media wraps onto its own line (see MediaBeside).
 * It replaces the words box's `flex-1`, so the words still fill the row;
 * `min-w-0` stays, so one word longer than the whole card still breaks
 * rather than spilling out.
 */
const BESIDE_MIN = 'min-w-0 flex-[1_1_9rem]';

/**
 * A card's words with its media before them, after them or on top. `usual`
 * is where the card puts it when the creator hasn't picked: after the words
 * on an action card, before them elsewhere. `as` is `span` inside a link.
 * Draw it only when there's media to show (cleanCardMedia), so a card
 * without any keeps its HTML exactly.
 *
 * Beside the words, the media wraps onto its own line, above them (below
 * them when it sits at the end), once the card has less than `BESIDE_MIN`
 * left for the words (app#1180, 20 Dec 2026). Before, a two-up
 * grid on a phone squeezed the words into a column a few letters wide, so
 * "chocolate" and "Snickerdoodles" broke in the middle. It's the row
 * wrapping, not a screen width, so it follows the card wherever it sits,
 * and a wide card keeps its media beside the words.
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
          : cn(
              // `content-start`: in a card taller than its words (a grid
              // row), the media and the words sit together at the top
              // rather than spreading apart.
              'flex flex-wrap content-start items-center gap-x-4 gap-y-3',
              // On its own line, the media follows the card's alignment.
              '[.text-center_&]:justify-center [.text-end_&]:justify-end'
            ),
        className
      )}
    >
      {place === 'end' ? null : art}
      <Tag
        className={cn(
          wordsClassName,
          place === 'top' ? 'w-full flex-none' : BESIDE_MIN
        )}
      >
        {children}
      </Tag>
      {place === 'end' ? art : null}
    </Tag>
  );
}
