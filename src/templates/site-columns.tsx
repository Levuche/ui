import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import { cn } from '../system/cn';
import {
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
 * Each section gets its tracks on every screen as CSS variables, and the
 * container queries below pick the screen's one: two columns from @2xl
 * (42rem) and three from @5xl (64rem), as COLUMN_BREAKPOINTS says. Classes
 * are written out in full so Tailwind finds them.
 */
const SPAN =
  '[grid-column:span_var(--cols-p)] ' +
  '@2xl:[grid-column:span_var(--cols-t)] ' +
  '@5xl:[grid-column:span_var(--cols-d)]';

/**
 * A creator's page in columns (ui#507): one column on a phone, two on a
 * tablet and three on a computer, in page order, left to right and down.
 * Give it the sections in reading order; each takes the width it asks for
 * (`span`, or its kind's), and a row a wider section can't join is filled by
 * the sections already in it, so no row has a hole (columnPlaces). Sections
 * in a row stretch to the row's height, so cards line up.
 *
 * The screen is chosen by the page's own width: two columns from 42rem and
 * three from 64rem, so a column is never narrower than about 20rem. It grows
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
  const specs: ColumnBlockSpec[] = blocks.map(({ id, kind, span }) => ({
    i: id,
    kind,
    span,
  }));
  const tracks = columnLayouts(specs);
  return (
    <Tag
      className={cn(
        '@container mx-auto w-full max-w-[var(--site-page-width,72rem)]',
        className
      )}
      {...props}
    >
      <div
        data-site-columns=""
        className="grid grid-cols-6 gap-4 @2xl:gap-6 @5xl:gap-8"
      >
        {blocks.map((block) => {
          const own = tracks.get(block.id);
          const style: Record<string, string> = {};
          for (const [screen, key] of Object.entries(SCREEN_KEYS)) {
            style[`--cols-${key}`] = String(own?.[screen as GridScreen] ?? 6);
          }
          return (
            <div
              key={block.id}
              // Read by the app's sites Worker to count link presses per
              // section (app#457), as on a page in one column.
              data-page-block={block.id}
              data-columns-block={block.id}
              className={cn(SPAN, 'flex min-w-0 flex-col *:grow')}
              style={style as CSSProperties}
            >
              {block.children}
            </div>
          );
        })}
      </div>
    </Tag>
  );
}
