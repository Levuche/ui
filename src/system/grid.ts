/*
 * The grid a creator arranges their page on. Every screen is 10 columns wide
 * and as many rows tall as the page needs. Each screen (phone, tablet and
 * desktop) has its own arrangement, so a block can sit in a different place,
 * and take a different size, on each one.
 *
 * A layout is a list of { i, x, y, w, h } items, in columns and rows, counted
 * from 0 at the top left. It's the shape drag-and-drop grid editors read and
 * write, so an editor's output can be saved as is and given to <SiteGrid>.
 *
 * Plain functions only, so they run on a server, in a browser or in a test.
 */

/** Columns on every screen. */
export const GRID_COLUMNS = 10;

/** The screens a page has an arrangement for, smallest first. */
export const GRID_SCREENS = ['phone', 'tablet', 'desktop'] as const;
export type GridScreen = (typeof GRID_SCREENS)[number];

/**
 * The page is laid out as a tablet from 48rem (768 px) wide and as a desktop
 * from 64rem (1024 px). These are the page's only screen widths: the grid,
 * how a section lays out its items (ITEM_SCREENS) and Hide on all switch
 * here (app#1189). Measured on the page itself, not the window, so a page
 * inside an editor's preview pane switches at the same sizes: on a grid page
 * that's the grid (SiteGrid is the `site-screen` container), elsewhere the
 * page's outer frame (`[data-site]`).
 */
export const GRID_BREAKPOINTS: Record<GridScreen, number> = {
  phone: 0,
  tablet: 48,
  desktop: 64,
};

/** One row is 3rem (48 px), and there's 1rem (16 px) between rows and columns. */
export const GRID_ROW = 3;
export const GRID_GAP = 1;

/**
 * About how wide the grid is on each screen, in rem. Used to turn a block's
 * sizes into columns; the real width varies a little with the screen.
 */
export const GRID_WIDTH: Record<GridScreen, number> = {
  phone: 22,
  tablet: 44,
  desktop: 68,
};

/** A block's place on one screen, in columns and rows. */
export type GridItem = {
  /** The block's id. */
  i: string;
  /** First column, 0 to 9. */
  x: number;
  /** First row, from 0. */
  y: number;
  /** Columns it spans, 1 to 10. */
  w: number;
  /** Rows it spans. On the page a row grows to fit what's in it. */
  h: number;
};

export type GridLayout = GridItem[];

/** A page's arrangement on each screen. A missing one is made by defaultLayout. */
export type PageLayouts = Partial<Record<GridScreen, GridLayout>>;

/**
 * The kinds of block, each with the sizes it needs:
 *
 * - profile: CreatorHeader, with SocialIcons under it
 * - link: SiteLinkButton, a LinkTile, SaveContact or LockedLink
 * - links: LinkList, TopPicks, PodcastEpisodes
 * - tile: LogoTile, a square link tile; two sit side by side
 * - chip: LinkChip, a small link; it can be a quarter of a phone's width
 * - card: ActionCard, FeaturedLink, FeaturedPack, PackRow, BookingCard, MembershipCard,
 *   LeadMagnet, TipJar, DiscountCode, Countdown, EventCard, ContactForm, MessageCard,
 *   MapCard, QrCode, CourseCard, BookingEmbed, GitHubProfile, RepoCard,
 *   PackageStats, AudioPlayer, LocalTime
 * - media: YouTubeVideo, SiteImage, ImageCarousel, BeforeAfter, SpotifyEmbed,
 *   SoundCloudEmbed, AppleMusicEmbed, DeezerEmbed, AmazonMusicEmbed,
 *   TikTokVideo, InstagramPost, LinkEmbed
 * - gallery: ImageGrid, ReelGrid, PackGrid, RepoList
 * - text: SiteText, Testimonials, FaqList, Timeline, TechStack, SectionHeading,
 *   TextBlock, Spacer
 * - band: NewsletterBand, PackCheckout, CreatorFooter, LogoStrip, StatsRow,
 *   PricingTable, ContributionGraph, QuoteBlock
 *
 * Every block's kind is also in BLOCKS, in registry.ts.
 */
export type BlockKind =
  | 'profile'
  | 'link'
  | 'links'
  | 'tile'
  | 'chip'
  | 'card'
  | 'media'
  | 'gallery'
  | 'text'
  | 'band';

/** What a kind of block needs, in rem. */
export type BlockSize = {
  minWidth: number;
  maxWidth?: number;
  minHeight: number;
  maxHeight?: number;
  /** Two of these sit side by side on a desktop when they're next to each other. */
  half?: boolean;
};

export const BLOCK_SIZES: Record<BlockKind, BlockSize> = {
  profile: { minWidth: 15, maxWidth: 32, minHeight: 9 },
  link: { minWidth: 10, minHeight: 3, maxHeight: 7, half: true },
  links: { minWidth: 15, minHeight: 7 },
  tile: { minWidth: 7, maxWidth: 18, minHeight: 7, maxHeight: 18, half: true },
  chip: { minWidth: 3.5, maxWidth: 11, minHeight: 3, maxHeight: 5, half: true },
  card: { minWidth: 15, minHeight: 7, half: true },
  media: { minWidth: 18, minHeight: 11 },
  gallery: { minWidth: 15, minHeight: 7 },
  text: { minWidth: 15, minHeight: 3 },
  band: { minWidth: 18, minHeight: 7 },
};

/** A block on the page, as the layout helpers see it. */
export type GridBlockSpec = {
  i: string;
  kind: BlockKind;
  /**
   * Sits in the side column on a tablet and desktop. Profiles do unless this
   * says otherwise; anything else can join them, like a newsletter sign-up.
   */
  side?: boolean;
  /**
   * This block's own smallest or largest size, in rem, over its kind's: a
   * section with a compact form (a small social card, a picture, a short
   * text card) can be a small tile where its kind couldn't (ui#248). From
   * the registry's `grid`, through blockGridSize.
   */
  size?: Partial<BlockSize>;
};

/** Size limits in columns and rows, the way grid editors take them. */
export type GridLimits = {
  minW: number;
  maxW: number;
  minH: number;
  maxH: number;
};

const columnWidth = (screen: GridScreen) =>
  (GRID_WIDTH[screen] - (GRID_COLUMNS - 1) * GRID_GAP) / GRID_COLUMNS;

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

/** How many columns a width in rem takes on a screen, at least 1, at most 10. */
export function columnsFor(width: number, screen: GridScreen) {
  const span = Math.ceil(
    (width + GRID_GAP) / (columnWidth(screen) + GRID_GAP) - 1e-9
  );
  return clamp(span, 1, GRID_COLUMNS);
}

/** How many rows a height in rem takes, at least 1. */
export function rowsFor(height: number) {
  return Math.max(
    1,
    Math.ceil((height + GRID_GAP) / (GRID_ROW + GRID_GAP) - 1e-9)
  );
}

/**
 * How the grid's rows are sized, as SiteGrid's `rows`: `auto` rows are as
 * tall as what's in them, `even` rows are all one height, a share of the
 * page's width (see site-grid.tsx).
 */
export type GridRowMode = 'auto' | 'even';

/**
 * About how tall one even row and its gap are on each screen, in rem: a
 * sixth of the page's width on a phone and a tablet, a fifteenth on a
 * desktop, as SiteGrid's `rows="even"` sets them.
 */
const evenRow = (screen: GridScreen) =>
  (GRID_WIDTH[screen] + GRID_GAP) / (screen === 'desktop' ? 15 : 6);

/**
 * How many even rows a height in rem takes on a screen, at least 1. A row
 * still grows to fit what's in it, so a height within a tenth of a row of
 * fitting counts as fitting: a 7rem card is one 6.5rem row on a tablet, not
 * two with half of the tile empty (ui#281).
 */
export function evenRowsFor(height: number, screen: GridScreen) {
  return Math.max(1, Math.ceil((height + GRID_GAP) / evenRow(screen) - 0.1));
}

/**
 * A kind of block's size limits on a screen, in columns and rows. `own` is
 * one block's own sizes (GridBlockSpec.size), which go over its kind's.
 * With `rows` "even" the smallest height is counted in that screen's real
 * rows, never more than with rows that fit their content.
 */
export function limitsFor(
  kind: BlockKind,
  screen: GridScreen,
  own?: Partial<BlockSize>,
  rows: GridRowMode = 'auto'
): GridLimits {
  const size = { ...BLOCK_SIZES[kind], ...own };
  const minW = columnsFor(size.minWidth, screen);
  const maxW =
    size.maxWidth === undefined
      ? GRID_COLUMNS
      : Math.max(minW, columnsFor(size.maxWidth, screen));
  const minH =
    rows === 'even'
      ? Math.min(rowsFor(size.minHeight), evenRowsFor(size.minHeight, screen))
      : rowsFor(size.minHeight);
  const maxH =
    size.maxHeight === undefined
      ? Number.POSITIVE_INFINITY
      : Math.max(minH, rowsFor(size.maxHeight));
  return { minW, maxW, minH, maxH };
}

const isSide = (block: GridBlockSpec) => block.side ?? block.kind === 'profile';
/*
 * Blocks start at their smallest height. Rows grow to fit what's in them, so
 * starting small never cuts anything off, while starting tall would leave a
 * gap under a short block.
 */
const startRows = (block: GridBlockSpec) =>
  rowsFor(BLOCK_SIZES[block.kind].minHeight);

/** The row after the last one a layout uses. */
export function layoutBottom(layout: GridLayout) {
  return layout.reduce((bottom, item) => Math.max(bottom, item.y + item.h), 0);
}

/** Every block full width, one under the other, in the order given. */
export function stackLayout(
  blocks: GridBlockSpec[],
  x = 0,
  w = GRID_COLUMNS,
  y = 0
): GridLayout {
  let row = y;
  return blocks.map((block) => {
    const item = { i: block.i, x, y: row, w, h: startRows(block) };
    row += item.h;
    return item;
  });
}

/*
 * Blocks in a column `w` wide from column `x`. Two half blocks next to each
 * other share a row; everything else, and a half block on its own, takes the
 * whole column.
 */
function packLayout(blocks: GridBlockSpec[], x: number, w: number) {
  const half = Math.floor(w / 2);
  const layout: GridLayout = [];
  let row = 0;
  let open: GridItem | null = null;
  for (const block of blocks) {
    const h = startRows(block);
    if (BLOCK_SIZES[block.kind].half && half > 0) {
      if (open) {
        const item = { i: block.i, x: x + half, y: open.y, w: w - half, h };
        // Both halves take the taller one's rows, so the pair lines up.
        open.h = item.h = Math.max(open.h, h);
        layout.push(item);
        row = open.y + open.h;
        open = null;
      } else {
        open = { i: block.i, x, y: row, w: half, h };
        layout.push(open);
      }
      continue;
    }
    if (open) {
      // A half with no partner takes the whole column, so no gap is left.
      open.w = w;
      row = open.y + open.h;
      open = null;
    }
    layout.push({ i: block.i, x, y: row, w, h });
    row += h;
  }
  if (open) open.w = w;
  return layout;
}

/** The two columns a side and main layout splits into. */
function sideAndMain(blocks: GridBlockSpec[]) {
  return {
    side: blocks.filter(isSide),
    main: blocks.filter((block) => !isSide(block)),
  };
}

/*
 * The side column runs the whole height of the main one, so the profile can
 * stay in view while the rest scrolls past.
 */
function stretchSide(side: GridLayout, main: GridLayout) {
  const last = side.at(-1);
  if (last) last.h = Math.max(last.h, layoutBottom(main) - last.y);
  return [...side, ...main];
}

/*
 * One centred column for a page with next to nothing on it, every block one
 * under the other in the order given: as wide as a profile may be, in an
 * even number of columns, so it sits in the middle.
 */
function centredColumn(blocks: GridBlockSpec[], screen: GridScreen) {
  const { maxW } = limitsFor('profile', screen);
  const w = maxW - (maxW % 2);
  return stackLayout(blocks, (GRID_COLUMNS - w) / 2, w);
}

/**
 * The arrangement a page starts with on each screen:
 *
 * - phone: everything one under the other, full width, in the order given
 * - tablet: the profile in a column on the left, the rest one under the
 *   other on the right
 * - desktop: the rest in a grid on the left, two cards to a row where they
 *   fit, and the profile in a column on the right
 *
 * A page whose rest is only one or two links (its social icons and a button,
 * say) has nothing to put beside the profile: in two columns they'd sit far
 * apart on an empty screen. A tablet and a desktop show it in one centred
 * column (#303).
 */
export function defaultLayout(
  blocks: GridBlockSpec[],
  screen: GridScreen
): GridLayout {
  if (screen === 'phone') return stackLayout(blocks);
  const { side, main } = sideAndMain(blocks);
  if (side.length === 0 || main.length === 0) {
    return screen === 'desktop'
      ? packLayout(blocks, 0, GRID_COLUMNS)
      : stackLayout(blocks);
  }
  if (main.length <= 2 && main.every((block) => block.kind === 'link')) {
    return centredColumn(blocks, screen);
  }
  if (screen === 'tablet') {
    return stretchSide(stackLayout(side, 0, 4), stackLayout(main, 4, 6));
  }
  return stretchSide(stackLayout(side, 6, 4), packLayout(main, 0, 6));
}

const overlaps = (a: GridItem, b: GridItem) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/**
 * Makes a saved layout safe to show: drops blocks that are gone and closes
 * the place each leaves (closeUp), keeps each
 * block inside the 10 columns and within its size limits, moves a block down
 * if it would cover another, and adds any new block at the bottom, as wide as
 * its kind allows. Returns a new layout; the one given isn't changed.
 *
 * A block that had to grow wider than it was saved can run into the next one
 * on its row, though the two were saved side by side. That one keeps its
 * place in the row where there's room to its right; where there isn't, it
 * and the rest of the row wrap to a new row from the row's left edge, in
 * reading order. So four saved in a row that only fit two to a row come out
 * as two rows of two, not as a zigzag with holes (ui#249).
 */
export function fitLayout(
  layout: GridLayout,
  blocks: GridBlockSpec[],
  screen: GridScreen,
  rows: GridRowMode = 'auto'
): GridLayout {
  const closed = layout.some(
    (item) => !blocks.some((block) => block.i === item.i)
  )
    ? closeUp(layout, blocks, screen, rows)
    : layout;
  const specs = new Map(blocks.map((block) => [block.i, block]));
  const seen = new Set<string>();
  // Each block as it fits, beside where it was saved (whole numbers).
  const kept: { item: GridItem; saved: GridItem }[] = [];
  for (const saved of closed) {
    const spec = specs.get(saved.i);
    if (!spec || seen.has(saved.i)) continue;
    seen.add(saved.i);
    const limits = limitsFor(spec.kind, screen, spec.size, rows);
    const whole = (value: number, fallback: number) =>
      Number.isFinite(value) ? Math.round(value) : fallback;
    const w = clamp(whole(saved.w, GRID_COLUMNS), limits.minW, limits.maxW);
    const h = clamp(whole(saved.h, limits.minH), limits.minH, limits.maxH);
    const x = clamp(whole(saved.x, 0), 0, GRID_COLUMNS - w);
    const y = Math.max(0, whole(saved.y, 0));
    kept.push({
      item: { i: saved.i, x, y, w, h },
      saved: {
        i: saved.i,
        x: whole(saved.x, 0),
        y,
        w: Math.max(1, whole(saved.w, GRID_COLUMNS)),
        h: Math.max(1, whole(saved.h, limits.minH)),
      },
    });
  }

  // Place from the top down; anything covering a placed block moves below it.
  kept.sort((a, b) => a.item.y - b.item.y || a.item.x - b.item.x);
  const placed: { item: GridItem; saved: GridItem; wrapped?: boolean }[] = [];
  const clashOf = (item: GridItem) =>
    placed.find((other) => overlaps(item, other.item));
  // A row, for wrapping, is the blocks saved on one row at one height (a
  // row of tiles); a tall neighbour, like the profile beside them, isn't
  // part of it. Each row's left edge is where a wrapped row starts.
  const rowKey = (saved: GridItem) => `${saved.y}:${saved.h}`;
  const rowLeft = new Map<string, number>();
  for (const { item, saved } of kept) {
    const key = rowKey(saved);
    rowLeft.set(key, Math.min(rowLeft.get(key) ?? item.x, item.x));
  }
  for (const entry of kept) {
    const { item, saved } = entry;
    // Saved side by side on one row, and only touching now that one grew.
    const beside = (other: { saved: GridItem }) =>
      other.saved.y === saved.y && !overlaps(saved, other.saved);
    const items = () => placed.map((other) => other.item);
    let clash = clashOf(item);
    let wrapped = false;
    while (clash) {
      const free = beside(clash) ? freeColumn(item, items()) : null;
      // Its row's blocks still on the row they were saved on.
      const onRow = placed
        .filter(
          (other) =>
            beside(other) &&
            !other.wrapped &&
            rowKey(other.saved) === rowKey(saved)
        )
        .map((other) => other.item);
      if (free !== null) {
        // Along the row, to the right of what's in the way.
        item.x = free;
      } else if (beside(clash) && (wrapped || onRow.length > 0)) {
        // No room: start a new row under this one, or go on down.
        item.y = wrapped ? clash.item.y + clash.item.h : layoutBottom(onRow);
        item.x = Math.min(
          rowLeft.get(rowKey(saved)) ?? 0,
          GRID_COLUMNS - item.w
        );
        wrapped = true;
        item.x = freeColumn(item, items()) ?? item.x;
      } else {
        item.y = clash.item.y + clash.item.h;
      }
      clash = clashOf(item);
    }
    placed.push({ ...entry, wrapped });
  }

  // New blocks go at the bottom, as wide as their kind allows.
  const fitted = placed.map((entry) => entry.item);
  let row = layoutBottom(fitted);
  for (const block of blocks.filter((spec) => !seen.has(spec.i))) {
    const w = limitsFor(block.kind, screen, block.size).maxW;
    fitted.push({ i: block.i, x: 0, y: row, w, h: startRows(block) });
    row += startRows(block);
  }
  return fitted;
}

/**
 * Closes the hole a block leaves in a saved layout when it's gone (removed,
 * or not shown), so the page doesn't keep an empty place for it:
 *
 * - blocks that stood beside it on its row, at its height, share its width
 *   when they're as many as fill the row evenly and may be that wide, or
 *   else move along it, so the space is at the row's end;
 * - else everything below it in its columns
 *   moves up by its height, together, so rows below stay lined up.
 *
 * Only what the block itself left is closed: a hole the creator made by
 * arranging stays. Returns a new layout.
 */
function closeUp(
  layout: GridLayout,
  blocks: GridBlockSpec[],
  screen: GridScreen,
  rows: GridRowMode
): GridLayout {
  const specs = new Map(blocks.map((block) => [block.i, block]));
  let items = layout.map((item) => ({ ...item }));
  const gone = items
    .filter((item) => !specs.has(item.i))
    .sort((a, b) => b.y - a.y || b.x - a.x);
  for (const hole of gone) {
    items = items.filter((item) => item !== hole);
    const sound = [hole.x, hole.y, hole.w, hole.h].every(Number.isFinite);
    if (!sound) continue;
    // The run of blocks touching it on its row, all at its height.
    const row = items.filter(
      (item) => specs.has(item.i) && item.y === hole.y && item.h === hole.h
    );
    const run = [hole];
    for (let grew = true; grew;) {
      const next = row.find(
        (item) =>
          !run.includes(item) &&
          run.some(
            (other) =>
              other.x + other.w === item.x || item.x + item.w === other.x
          ) &&
          // The profile's column beside a row isn't a part of it.
          item.w === hole.w
      );
      grew = Boolean(next);
      if (next) run.push(next);
    }
    const beside = run.filter((item) => item !== hole);
    const left = Math.min(...run.map((item) => item.x));
    const width = run.reduce((sum, item) => sum + item.w, 0);
    const each = width / beside.length;
    if (
      beside.length &&
      Number.isInteger(each) &&
      beside.every((item) => {
        const spec = specs.get(item.i)!;
        return each <= limitsFor(spec.kind, screen, spec.size, rows).maxW;
      })
    ) {
      beside
        .sort((a, b) => a.x - b.x)
        .forEach((item, at) => {
          item.x = left + at * each;
          item.w = each;
        });
      continue;
    }
    // They can't fill the row: at least the hole goes to its end.
    if (beside.some((item) => item.x > hole.x)) {
      for (const item of beside) if (item.x > hole.x) item.x -= hole.w;
      continue;
    }
    const inColumns = (item: GridItem) =>
      item.x < hole.x + hole.w && hole.x < item.x + item.w;
    const below = items.filter(
      (item) => item.y >= hole.y + hole.h && inColumns(item)
    );
    // Whatever shares a row with one of those moves with it.
    for (let grew = true; grew;) {
      const next = items.find(
        (item) =>
          !below.includes(item) &&
          item.y >= hole.y + hole.h &&
          below.some(
            (other) => other.y < item.y + item.h && item.y < other.y + other.h
          )
      );
      grew = Boolean(next);
      if (next) below.push(next);
    }
    const moved = below.map((item) => ({ ...item, y: item.y - hole.h }));
    const still = items.filter((item) => !below.includes(item));
    if (moved.some((item) => still.some((other) => overlaps(item, other))))
      continue;
    below.forEach((item) => (item.y -= hole.h));
  }
  return items;
}

/**
 * The first column at or right of the item's own where it covers nothing,
 * on its own rows. Null when there's none inside the grid.
 */
function freeColumn(item: GridItem, placed: GridItem[]): number | null {
  for (let x = item.x; x + item.w <= GRID_COLUMNS; x++) {
    const at = { ...item, x };
    if (!placed.some((other) => overlaps(at, other))) return x;
  }
  return null;
}

/**
 * Grows each block to the rows its content needs, so an editor shows the
 * page as visitors will see it. On the page a row grows to fit what's in it;
 * an editor's rows are fixed, so a tall block looks cut short there and seems
 * to run into the one below.
 *
 * `measured` is each block's height in px, as the editor measured it (with a
 * ResizeObserver, say), and `rem` is the editor's root font size in px. A
 * block only ever grows, up to its kind's largest height; one with no
 * measure keeps its rows. Two blocks that shared a row (a pair of cards)
 * grow together, so they still line up, and anything a block grows into
 * moves down. Returns a new layout; the one given isn't changed.
 */
export function fitHeights(
  layout: GridLayout,
  measured: Readonly<Record<string, number>>,
  blocks: GridBlockSpec[],
  rem = 16
): GridLayout {
  const kinds = new Map(blocks.map((block) => [block.i, block.kind]));
  const grown = layout.map((item) => {
    const height = measured[item.i];
    const kind = kinds.get(item.i);
    if (!kind || height === undefined || !Number.isFinite(height) || rem <= 0) {
      return { ...item };
    }
    const { maxH } = limitsFor(kind, 'phone');
    const needs = rowsFor(Math.max(0, height) / rem);
    return { ...item, h: Math.max(item.h, Math.min(needs, maxH)) };
  });

  // A pair side by side on one row keeps lining up: both take the taller.
  const heights = grown.map((item) => item.h);
  layout.forEach((item, index) => {
    layout.forEach((other, at) => {
      const touching =
        other.x + other.w === item.x || item.x + item.w === other.x;
      if (
        at !== index &&
        touching &&
        other.y === item.y &&
        other.h === item.h
      ) {
        grown[index]!.h = Math.max(grown[index]!.h, heights[at]!);
      }
    });
  });

  // From the top down, anything a grown block now covers moves below it.
  const order = grown
    .map((item, index) => ({ item, index }))
    .sort((a, b) => a.item.y - b.item.y || a.item.x - b.item.x);
  const placed: GridItem[] = [];
  for (const { item } of order) {
    let clash = placed.find((other) => overlaps(item, other));
    while (clash) {
      item.y = clash.y + clash.h;
      clash = placed.find((other) => overlaps(item, other));
    }
    placed.push(item);
  }
  return grown;
}

/** A page's arrangement on every screen: saved ones made safe, missing ones made. */
export function pageLayouts(
  blocks: GridBlockSpec[],
  saved: PageLayouts = {},
  rows: GridRowMode = 'auto'
): Record<GridScreen, GridLayout> {
  const layouts = {} as Record<GridScreen, GridLayout>;
  for (const screen of GRID_SCREENS) {
    const layout = saved[screen];
    layouts[screen] = layout
      ? fitLayout(layout, blocks, screen, rows)
      : defaultLayout(blocks, screen);
  }
  return layouts;
}
