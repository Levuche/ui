import type { CSSProperties } from 'react';
import { cn } from '../system/cn';
import {
  focusStyle,
  imageAttrs,
  toImageSource,
  type ImageSrc,
} from '../system/image';
import { part } from '../system/parts';
import type { EditMarks } from '../system/edit';

/**
 * First letters of up to two words: "Desi Origins" becomes "DO". A word that
 * starts with a sign or an emoji gives the first letter or number in it, and
 * one with none its first character, whole. Empty for a missing name, which
 * saved settings can leave.
 */
export function initials(name: string) {
  return (typeof name === 'string' ? name : '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) =>
      (/[\p{L}\p{N}]/u.exec(word)?.[0] ?? [...word][0] ?? '').toUpperCase()
    )
    .join('');
}

/**
 * A round profile picture, or initials when there is no picture. Decorative
 * by default, since the name is shown next to it; give `alt` when it isn't.
 */
export function Avatar({
  name,
  src,
  size = 48,
  shape = 'circle',
  ring = false,
  initialsFont = 'body',
  alt = '',
  className,
  sizes,
  marks,
}: {
  name: string;
  src?: ImageSrc | null;
  /** Width and height in px. */
  size?: number;
  /** `rounded` follows the block's corners. */
  shape?: 'circle' | 'rounded' | 'square';
  /** A ring in the button colour around it. */
  ring?: boolean;
  /** The initials' font: the page's own, or the theme's display font. */
  initialsFont?: 'body' | 'display';
  alt?: string;
  className?: string;
  /** The img sizes, when the picture can show bigger than `size`. */
  sizes?: string;
  /** Marks the picture for edit mode, as editable(path, 'picture'). */
  marks?: EditMarks;
}) {
  // --avatar-size lets a page of tiles grow the picture into a tile's free
  // room and never make it smaller than this (tokens.css, #273).
  const style = {
    width: size,
    height: size,
    fontSize: Math.round(size / 3),
    '--avatar-size': `${size}px`,
  } as CSSProperties;
  const classes = cn(
    'flex-none',
    shape === 'circle'
      ? 'rounded-full'
      : shape === 'rounded'
        ? 'rounded-block-inner'
        : 'rounded-none',
    // An outline leaves a see-through gap, so the ring works on any background.
    ring && 'outline-site-button outline-2 outline-offset-2',
    className
  );
  const source = toImageSource(src);
  if (source) {
    return (
      <img
        {...marks}
        {...part('picture')}
        data-avatar=""
        {...imageAttrs(source, sizes ?? `${size}px`)}
        alt={alt}
        width={size}
        height={size}
        style={focusStyle(source, style)}
        className={cn('object-cover', classes)}
      />
    );
  }
  return (
    <span
      {...marks}
      {...part('picture')}
      data-avatar=""
      {...(alt ? { role: 'img', 'aria-label': alt } : { 'aria-hidden': true })}
      style={style}
      className={cn(
        'bg-site-button text-site-on-button inline-flex items-center justify-center font-bold',
        initialsFont === 'display' &&
          'font-[family-name:var(--site-display-font,var(--site-font))]',
        classes
      )}
    >
      {initials(name)}
    </span>
  );
}
