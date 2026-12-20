import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import { cn } from '../system/cn';
import {
  KEEP_HEIGHT_KINDS,
  columnCells,
  columnLayouts,
  type ColumnBlockSpec,
  type ColumnSpan,
} from '../system/columns';
import type { BlockKind, GridScreen } from '../system/grid';

/** A section on a column page: what it is, how wide it wants to be, and what to show. */
export type SiteColumnsBlock = {
  id: string;
  kind: BlockKind;
  /**
   * Its own width over its kind's: blockColumnSpan(type) from the registry.
   * A section left out of it takes its kind's (KIND_COLUMN_SPANS).
   */
  span?: ColumnSpan;
  children: ReactNode;
};

const SCREEN_KEYS: Record<GridScreen, string> = {
  phone: 'p',
  tablet: 't',
  desktop: 'd',
};

/*
 * Each section gets its tracks and whether it stretches on every screen as
 * CSS variables, and the container queries below pick the screen's pair:
 * two columns from @3xl (48rem) and three from @5xl (64rem), as
 * COLUMN_BREAKPOINTS says. A section that stretches fills its row's height
 * and grows its block to fill it; one that doesn't sits at the top of the
 * row at its own height. Classes are written out in full so Tailwind finds
 * them.
 */
const PLACE =
  '[grid-column:span_var(--cols-p)] [align-self:var(--align-p)] ' +
  '@3xl:[grid-column:span_var(--cols-t)] @3xl:[align-self:var(--align-t)] ' +
  '@5xl:[grid-column:span_var(--cols-d)] @5xl:[align-self:var(--align-d)]';
const GROW =
  '*:[flex-grow:var(--grow-p)] @3xl:*:[flex-grow:var(--grow-t)] ' +
  '@5xl:*:[flex-grow:var(--grow-d)]';

/**
 * A creator's page in columns (ui#507): one column on a phone, two on a
 * tablet and three on a computer, in page order, left to right and down.
 * Give it the sections in reading order; each takes the width it asks for
 * (`span`, or its kind's), and a row a wider section can't join is filled by
 * the sections already in it, so no row has a hole (columnPlaces). In a row
 * of sections as wide as each other they stretch to the row's height, so
 * cards line up; beside a wider one each keeps its own height, and a button
 * never grows into a tall box. Two or more buttons in a row of the page
 * stack in one column (columnCells), 16 px apart, as a column of buttons
 * reads.
 *
 * The screen is chosen by the page's own width, as on a grid page (app#1189):
 * two columns from 48rem and three from 64rem, so a column is never
 * narrower than about 20rem. It is the page's `site-screen` container, so a
 * section's item counts and Hide on switch with it. It grows
 * to 1152 px, or the theme's own width (SiteTheme.width, C18). The space
 * between sections is 16 px on a phone, 24 on a tablet and 32 on a computer,
 * or the theme's sectionGap on every screen.
 *
 * Nothing moves out of page order, so the Tab key and screen readers follow
 * the page as it's drawn. CSS only: it works on a page that runs no script.
 */
export function SiteColumns({
  blocks,
  as: Tag = 'div',
  className,
  ...props
}: HTMLAttributes<HTMLElement> & {
  blocks: SiteColumnsBlock[];
  as?: 'div' | 'main';
}) {
  const cells = columnCells<ColumnBlockSpec & { block: SiteColumnsBlock }>(
    blocks.map((block) => ({
      i: block.id,
      kind: block.kind,
      span: block.span,
      block,
    }))
  );
  const places = columnLayouts(cells);
  return (
    <Tag
      className={cn(
        '@container/site-screen mx-auto w-full max-w-[var(--site-page-width,72rem)]',
        className
      )}
      {...props}
    >
      <div
        data-site-columns=""
        className="grid grid-cols-6 gap-4 @3xl:gap-6 @5xl:gap-8"
      >
        {cells.map((cell) => {
          const own = places.get(cell.i);
          const keep = KEEP_HEIGHT_KINDS.includes(cell.kind);
          const style: Record<string, string> = {};
          for (const [screen, key] of Object.entries(SCREEN_KEYS)) {
            const place = own?.[screen as GridScreen];
            const stretch = Boolean(place?.stretch) && !keep;
            style[`--cols-${key}`] = String(place?.tracks ?? 6);
            style[`--align-${key}`] = stretch ? 'stretch' : 'start';
            style[`--grow-${key}`] = stretch ? '1' : '0';
          }
          const [only] = cell.members;
          if (cell.members.length === 1) {
            return (
              <div
                key={cell.i}
                data-columns-cell={cell.i}
                // Read by the app's sites Worker to count link presses per
                // section (app#457), as on a page in one column.
                data-page-block={only.block.id}
                data-columns-block={only.block.id}
                className={cn(PLACE, GROW, 'flex min-w-0 flex-col')}
                style={style as CSSProperties}
              >
                {only.block.children}
              </div>
            );
          }
          // Buttons in a row of the page, stacked in one cell (columnCells).
          return (
            <div
              key={cell.i}
              data-columns-cell={cell.i}
              className={cn(PLACE, 'flex min-w-0 flex-col gap-4')}
              style={style as CSSProperties}
            >
              {cell.members.map(({ block }) => (
                <div
                  key={block.id}
                  data-page-block={block.id}
                  data-columns-block={block.id}
                  className="flex min-w-0 flex-col"
                >
                  {block.children}
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </Tag>
  );
}
