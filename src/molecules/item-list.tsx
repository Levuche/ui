import {
  Children,
  isValidElement,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { cn } from '../system/cn';
import type { ItemLayout } from '../system/item-layout';
import { usePageWords } from '../system/page-words';
import { WORDS_EN } from '../system/words/en';

/** The words a swipe row says: its arrows, dots and the region's name. */
export type ItemListLabels = {
  previous: string;
  next: string;
  /** A dot's name; {n} and {total} are filled in. */
  item: string;
  /** The scrolling region's name when the section has no title. */
  region: string;
};

export const ITEM_LIST_LABELS: ItemListLabels = WORDS_EN.itemList;

const fill = (text: string, n: number, total: number) =>
  text.replace('{n}', String(n)).replace('{total}', String(total));

/**
 * A section's items, laid out as the creator chose (see item-layout.ts):
 * one under another, a grid, a row to swipe, or masonry, with its own count
 * on a phone, a tablet and a computer. Each child becomes one `<li>`, so a
 * section passes its item cards and nothing else. No script: the swipe row
 * is a scroll-snap list in a focusable, named region (WCAG 2.1.1), and its
 * arrows and dots are CSS scroll buttons and markers (tokens.css).
 */
export function ItemList({
  layout,
  name,
  labels,
  minWidth,
  gap,
  label,
  className,
  children,
}: {
  layout: ItemLayout;
  /** What the items are, as the section's title: names a swipe row's region. */
  name?: string;
  labels?: Partial<ItemListLabels>;
  /**
   * The narrowest an item is drawn, in rem, before fewer sit side by side.
   * Cards keep the default (ITEM_MIN_WIDTH); a grid of pictures goes lower.
   */
  minWidth?: number;
  /** The space between items, in rem, when the shared one doesn't suit. */
  gap?: number;
  /** The list's own name for screen readers, when no heading names it. */
  label?: string;
  className?: string;
  children: ReactNode;
}) {
  const words = usePageWords('itemList', labels);
  const items = Children.toArray(children).filter(isValidElement);
  const total = items.length;
  const style = {
    '--items-phone': layout.phone,
    '--items-tablet': layout.tablet,
    '--items-computer': layout.computer,
    ...(minWidth !== undefined && Number.isFinite(minWidth) && minWidth > 0
      ? {
          '--items-min': `min(100%, ${minWidth}rem)`,
          '--items-col': `${minWidth}rem`,
        }
      : {}),
  } as CSSProperties;
  const swipe = layout.as === 'carousel';
  // Set on the list itself: `[data-items]` sets the shared gap there.
  const gapStyle =
    gap !== undefined && Number.isFinite(gap) && gap >= 0
      ? ({ '--items-gap': `${gap}rem` } as CSSProperties)
      : undefined;
  const list = (
    <ul
      data-items={layout.as}
      aria-label={swipe ? undefined : label}
      style={swipe ? gapStyle : { ...style, ...gapStyle }}
      // Side by side, the list takes the whole width whatever the section's
      // side: centred, it would shrink to one narrow column.
      className={cn(
        'm-0 list-none p-0',
        layout.as !== 'stack' && 'w-full',
        !swipe && className
      )}
    >
      {items.map((item, i) => (
        <li
          key={item.key ?? i}
          className="m-0 min-w-0"
          {...(swipe && layout.dots
            ? { 'data-item-label': fill(words.item, i + 1, total) }
            : {})}
        >
          {item}
        </li>
      ))}
    </ul>
  );
  if (!swipe) return list;
  return (
    <div data-items-frame="" className={cn('w-full', className)}>
      {/* A scrolling area must be reachable with the keyboard (WCAG 2.1.1). */}
      <div
        role="region"
        aria-label={name || words.region}
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        data-items-track=""
        style={style}
        {...(layout.peek ? { 'data-peek': '' } : {})}
        {...(layout.arrows
          ? {
              'data-arrows': '',
              'data-previous': words.previous,
              'data-next': words.next,
            }
          : {})}
        {...(layout.dots ? { 'data-dots': '' } : {})}
      >
        {list}
      </div>
    </div>
  );
}
