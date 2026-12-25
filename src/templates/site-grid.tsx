import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import { cn } from '../system/cn';
import {
  pageLayouts,
  type BlockKind,
  type BlockSize,
  type GridItem,
  type GridScreen,
  type PageLayouts,
} from '../system/grid';

/** A block on a grid page: what it is, and what to show. */
export type SiteGridBlock = {
  id: string;
  kind: BlockKind;
  /** Sits in the side column on a tablet and desktop. Profiles do already. */
  side?: boolean;
  /** Its own sizes over its kind's: blockGridSize(type) from the registry. */
  size?: Partial<BlockSize>;
  /** Stays in view while the rest of the page scrolls, on a tablet and desktop. */
  sticky?: boolean;
  children: ReactNode;
};

const SCREEN_KEYS: Record<GridScreen, string> = {
  phone: 'p',
  tablet: 't',
  desktop: 'd',
};

/*
 * Each block gets its column and row on every screen as CSS variables, and
 * the container queries below pick the screen's pair. Classes are written
 * out in full so Tailwind finds them.
 */
const PLACE =
  '[grid-column:var(--grid-p-col)] [grid-row:var(--grid-p-row)] ' +
  '@3xl:[grid-column:var(--grid-t-col)] @3xl:[grid-row:var(--grid-t-row)] ' +
  '@5xl:[grid-column:var(--grid-d-col)] @5xl:[grid-row:var(--grid-d-row)]';

function placeStyle(places: Record<GridScreen, GridItem | undefined>) {
  const style: Record<string, string> = {};
  for (const [screen, key] of Object.entries(SCREEN_KEYS)) {
    const item = places[screen as GridScreen];
    if (!item) continue;
    style[`--grid-${key}-col`] = `${item.x + 1} / span ${item.w}`;
    style[`--grid-${key}-row`] = `${item.y + 1} / span ${item.h}`;
  }
  return style as CSSProperties;
}

/**
 * A creator's page laid out on a 10-column grid, with its own arrangement on
 * a phone, a tablet and a desktop. Give it the blocks, in reading order, and
 * the layouts the creator saved; a screen with no saved layout gets the
 * default one (see defaultLayout). Saved layouts go through fitLayout first,
 * so a block that's gone, new or out of bounds can't break the page.
 *
 * Each row is as tall as what's in it, so text is never cut off and a block
 * with little in it, like a profile with only a name, leaves no empty space
 * under it, however many rows it spans. The kinds' heights in BLOCK_SIZES
 * only guide an editor. The screen is chosen by the page's own width: a tablet from
 * 48rem and a desktop from 64rem (GRID_BREAKPOINTS). The grid is the page's
 * `site-screen` container, so a section's items and Hide on switch with it. Screen readers and the Tab key follow the
 * phone's arrangement (the order of `blocks` when none is saved), and each
 * screen's own rows in browsers that know reading-flow.
 *
 * It grows to 1152 px, or the theme's own width (SiteTheme.width, C18), and
 * the theme's sectionGap replaces the 16 px between its blocks, across and
 * down.
 */
/**
 * How the grid's rows are sized:
 *
 * - auto: each row is as tall as what's in it (the default)
 * - even: a row is a fixed share of the page's width, so the arrangement's
 *   `w` by `h` is a tile's real shape, as on a page of tiles. Three rows are
 *   as tall as a small tile is wide: 2 columns on a computer, 5 on a phone
 *   or tablet. So 2 by 3 on a computer (5 by 3 on a phone) is a square, 4 by
 *   3 a wide tile, 2 by 6 a tall one, 4 by 6 a big square. A row still grows
 *   when what's in it needs more, so nothing is ever cut off.
 */
export const GRID_ROWS = ['auto', 'even'] as const;
export type GridRows = (typeof GRID_ROWS)[number];

/*
 * A block's box is its rows less the 1rem under it (its bottom margin), and
 * a column and its gap are (100cqw + 1rem) / 10. For 3 rows to be a tile U
 * columns wide: row = U * (100cqw + 1rem) / 30.
 */
const EVEN_ROWS =
  '[grid-auto-rows:minmax(calc((100cqw+1rem)/6),auto)] ' +
  '@5xl:[grid-auto-rows:minmax(calc((100cqw+1rem)/15),auto)]';

export function SiteGrid({
  blocks,
  layouts,
  rows = 'auto',
  as: Tag = 'div',
  className,
  ...props
}: HTMLAttributes<HTMLElement> & {
  blocks: SiteGridBlock[];
  layouts?: PageLayouts;
  /** Rows as tall as what's in them, or even ones (see GRID_ROWS). */
  rows?: GridRows;
  as?: 'div' | 'main';
}) {
  const fitted = pageLayouts(
    blocks.map(({ id, kind, side, size }) => ({ i: id, kind, side, size })),
    layouts,
    // With even rows a short card can be one row on a tablet (#281): fitted
    // with rows that fit their content, it was pushed back to two.
    rows
  );
  const placeOf = (screen: GridScreen, id: string) =>
    fitted[screen].find((item) => item.i === id);
  // Written in the order a phone shows them, top to bottom and start to
  // end, so the Tab key and a screen reader follow the page as it's laid
  // out and don't jump around a page of tiles (#278). With no arrangement
  // saved that is the order of `blocks`. One document can only have one
  // order: on a tablet and a computer, reading-flow (below) follows that
  // screen's own rows where the browser knows it.
  const rank = new Map(
    blocks.map((block, index) => {
      const place = placeOf('phone', block.id);
      return [block.id, { y: place?.y ?? Infinity, x: place?.x ?? 0, index }];
    })
  );
  const written = [...blocks].sort((a, b) => {
    const [first, second] = [rank.get(a.id)!, rank.get(b.id)!];
    return (
      first.y - second.y || first.x - second.x || first.index - second.index
    );
  });

  return (
    <Tag
      className={cn(
        '@container/site-screen mx-auto w-full max-w-[var(--site-page-width,72rem)]',
        className
      )}
      {...props}
    >
      {/* The space between rows is each block's own bottom margin, not a row
          gap: a gap would be added for every row a block spans, even an
          empty one, and leave space under a tall block with little in it. */}
      <div
        data-site-grid=""
        {...(rows === 'even' ? { 'data-rows': 'even' } : {})}
        className={
          rows === 'even'
            ? cn(
                '-mb-4 grid grid-cols-10 gap-x-4 [reading-flow:grid-rows]',
                EVEN_ROWS
              )
            : '-mb-4 grid auto-rows-auto grid-cols-10 gap-x-4 [reading-flow:grid-rows]'
        }
      >
        {written.map((block) => (
          <div
            key={block.id}
            // Read by the app's sites Worker to count link presses per
            // block (app#457): don't rename without the app (ui#233).
            data-grid-block={block.id}
            className={cn(
              PLACE,
              'mb-4 flex min-w-0 flex-col *:grow',
              block.sticky && '@3xl:sticky @3xl:top-6 @3xl:self-start'
            )}
            style={placeStyle({
              phone: placeOf('phone', block.id),
              tablet: placeOf('tablet', block.id),
              desktop: placeOf('desktop', block.id),
            })}
          >
            {block.children}
          </div>
        ))}
      </div>
    </Tag>
  );
}
