/*
 * The column layout (ui#507): a creator's sections in one column on a phone,
 * two on a tablet and three on a computer, in page order, left to right and
 * down. Each section says how wide it wants to be (ColumnSpan); the helpers
 * here turn that into how many of the grid's tracks it takes on each screen,
 * so no row is left with a hole.
 *
 * Plain functions only, so they run on a server, in a browser or in a test.
 */
import { GRID_BREAKPOINTS, type BlockKind, type GridScreen } from './grid';

/**
 * How wide a section wants to be in the column layout:
 *
 * - one: one column (a card, a link, a small player)
 * - two: two columns where there are three, all of them on a tablet (a
 *   video, a gallery, testimonials, a wide embed)
 * - all: across the page (the profile, a band, a section heading)
 */
export const COLUMN_SPANS = ['one', 'two', 'all'] as const;
export type ColumnSpan = (typeof COLUMN_SPANS)[number];

/** Columns on each screen. */
export const COLUMN_COUNTS: Record<GridScreen, number> = {
  phone: 1,
  tablet: 2,
  desktop: 3,
};

/**
 * The page is two columns from 48rem (768 px) wide and three from 64rem
 * (1024 px): the grid's widths (GRID_BREAKPOINTS, app#1189), so a page
 * switches at the same sizes whatever its layout, and a column is never
 * narrower than about 20rem (320 px), so its words don't stack
 * (levuche-ui-review, "squeezed"). Measured on the page itself, not the
 * window.
 */
export const COLUMN_BREAKPOINTS: Record<GridScreen, number> = GRID_BREAKPOINTS;

/**
 * Every screen is drawn on 6 tracks, so one, two and three columns are
 * whole numbers of tracks (6, 3 and 2), and two sections left in a row of
 * three can share it half and half.
 */
export const COLUMN_TRACKS = 6;

/**
 * Kinds that never grow taller than they are, even in a row that stretches:
 * a button or a chip stays a button, not a tall coloured box.
 */
export const KEEP_HEIGHT_KINDS: readonly BlockKind[] = ['link', 'chip'];

/** A kind's usual width, where its section doesn't say (registry `columns`). */
export const KIND_COLUMN_SPANS: Record<BlockKind, ColumnSpan> = {
  profile: 'all',
  band: 'all',
  media: 'two',
  gallery: 'two',
  text: 'one',
  links: 'one',
  card: 'one',
  link: 'one',
  tile: 'one',
  chip: 'one',
};

/** A section as the column layout sees it. */
export type ColumnBlockSpec = {
  i: string;
  kind: BlockKind;
  /** Its own width over its kind's (blockColumnSpan, from the registry). */
  span?: ColumnSpan;
};

/**
 * The cells of a column page: each section on its own, except that two or
 * more buttons or chips in a row of the page (KEEP_HEIGHT_KINDS, one column
 * wide) share one cell, stacked, as a column of buttons reads. Side by side,
 * two buttons beside a tall card left a tall empty space under each. A cell
 * keeps the id of its first section; `members` are its sections in order.
 */
export type ColumnCell<T extends ColumnBlockSpec = ColumnBlockSpec> = T & {
  members: T[];
};

export function columnCells<T extends ColumnBlockSpec>(
  blocks: readonly T[]
): ColumnCell<T>[] {
  const cells: ColumnCell<T>[] = [];
  const stackable = (block: T) =>
    KEEP_HEIGHT_KINDS.includes(block.kind) &&
    (block.span ?? KIND_COLUMN_SPANS[block.kind]) === 'one';
  for (const block of blocks) {
    const last = cells.at(-1);
    if (last && stackable(block) && last.members.every(stackable)) {
      last.members.push(block);
      continue;
    }
    cells.push({ ...block, members: [block] });
  }
  return cells;
}

/**
 * A section's place on one screen: the tracks it takes, of COLUMN_TRACKS,
 * and whether it stretches to its row's height. Sections stretch only in a
 * row of sections as wide as each other (three cards, two links), so they
 * line up; beside a wider one (a card by a video) each keeps its own height
 * at the top of the row, rather than a short card turning into a tall empty
 * box.
 */
export type ColumnPlace = { i: string; tracks: number; stretch: boolean };

const wanted = (span: ColumnSpan, columns: number) => {
  const per = COLUMN_TRACKS / columns;
  if (span === 'all') return COLUMN_TRACKS;
  if (span === 'two') return Math.min(2, columns) * per;
  return per;
};

/*
 * Closes a row that isn't full: the tracks left over are spread over the
 * sections in it, evenly where they're all as wide, or else to the last.
 * So one card alone takes the row, two cards in a row of three take half
 * each, and a card next to a video in a row it can't fill takes the rest.
 */
function fill(row: ColumnPlace[], used: number) {
  const left = COLUMN_TRACKS - used;
  if (row.length === 0 || left <= 0) return;
  const same = row.every((place) => place.tracks === row[0].tracks);
  if (same && COLUMN_TRACKS % row.length === 0) {
    for (const place of row) place.tracks = COLUMN_TRACKS / row.length;
    return;
  }
  row[row.length - 1].tracks += left;
}

/**
 * Each section's tracks on one screen, in page order. Rows fill left to
 * right; a section that doesn't fit in what's left of a row starts the next
 * one, and the row it leaves is filled by the sections already in it, so the
 * page never shows a hole. Nothing is moved out of page order.
 */
export function columnPlaces(
  blocks: readonly ColumnBlockSpec[],
  screen: GridScreen
): ColumnPlace[] {
  const columns = COLUMN_COUNTS[screen];
  const rows: ColumnPlace[][] = [];
  let row: ColumnPlace[] = [];
  let used = 0;
  const close = () => {
    fill(row, used);
    if (row.length) rows.push(row);
    row = [];
    used = 0;
  };
  for (const block of blocks) {
    const tracks = wanted(block.span ?? KIND_COLUMN_SPANS[block.kind], columns);
    if (used + tracks > COLUMN_TRACKS) close();
    row.push({ i: block.i, tracks, stretch: false });
    used += tracks;
    if (used === COLUMN_TRACKS) close();
  }
  close();
  for (const one of rows) {
    const even =
      one.length > 1 && one.every((place) => place.tracks === one[0].tracks);
    for (const place of one) place.stretch = even;
  }
  return rows.flat();
}

/** Each section's place on every screen, by id. */
export function columnLayouts(blocks: readonly ColumnBlockSpec[]) {
  const byScreen = {
    phone: columnPlaces(blocks, 'phone'),
    tablet: columnPlaces(blocks, 'tablet'),
    desktop: columnPlaces(blocks, 'desktop'),
  };
  const places = new Map<string, Record<GridScreen, ColumnPlace>>();
  for (const block of blocks) {
    const of = (screen: GridScreen) =>
      byScreen[screen].find((place) => place.i === block.i) ?? {
        i: block.i,
        tracks: COLUMN_TRACKS,
        stretch: false,
      };
    places.set(block.i, {
      phone: of('phone'),
      tablet: of('tablet'),
      desktop: of('desktop'),
    });
  }
  return places;
}
