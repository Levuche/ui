import { columnSizes } from './image';
import type { SettingField } from './settings';

/*
 * How a section lays out its items (owner, 8 Dec 2026): one under another,
 * in a grid, in a row to swipe, or in masonry columns, with how many show
 * side by side on a phone, a tablet and a computer. One shared set of
 * settings that every list section spreads into its own (itemLayoutSettings)
 * and one molecule that draws the items (ItemList), so every section offers
 * the same choices under the same names, to creators and AI agents alike.
 *
 * Live pages run no script, so every layout is plain HTML and CSS
 * (tokens.css, `[data-items]`): a swipe row is a scroll-snap list in a
 * focusable, named region; its arrows and dots are CSS scroll buttons and
 * markers, drawn by browsers that have them (Chrome and Edge 135+) and left
 * out by the rest, where the row still swipes and scrolls. Nothing moves by
 * itself (WCAG 2.2.2), so there's no autoplay.
 *
 * The counts follow the screen the page is shown on, measured on the page's
 * outer frame (`[data-site]` is the `site-screen` container, and so is a
 * SiteGrid inside it), so a phone preview inside a wide editor shows the
 * phone count: a phone below 48rem, a tablet from 48rem and a computer from
 * 64rem, the same widths as the grid and Hide on (GRID_BREAKPOINTS). Each item stays at least
 * ITEM_MIN_WIDTH wide, so a narrow section shows fewer, never squashed ones.
 */

/** How the items sit: one under another, a grid, a row to swipe, masonry. */
export const ITEM_LAYOUTS = ['stack', 'grid', 'carousel', 'masonry'] as const;
export type ItemLayoutName = (typeof ITEM_LAYOUTS)[number];

/** Items side by side on each screen. */
export const ITEMS_PER_PHONE = [1, 2, 3] as const;
export const ITEMS_PER_TABLET = [1, 2, 3, 4] as const;
export const ITEMS_PER_COMPUTER = [1, 2, 3, 4, 5, 6] as const;
export type ItemsPerPhone = (typeof ITEMS_PER_PHONE)[number];
export type ItemsPerTablet = (typeof ITEMS_PER_TABLET)[number];
export type ItemsPerComputer = (typeof ITEMS_PER_COMPUTER)[number];

/** Where the counts change, in rem of the page's screen. */
export const ITEM_SCREENS = { tablet: 48, computer: 64 } as const;

/** The narrowest an item is drawn, in rem, before fewer show side by side. */
export const ITEM_MIN_WIDTH = 12;

/** Where a grid of pictures starts: three to a row on every screen. */
export const PICTURE_LAYOUT: ItemLayoutDefaults = {
  as: 'grid',
  phone: 3,
  tablet: 3,
  computer: 3,
};

/** Where a grid of reels starts, as PICTURE_LAYOUT. */
export const REEL_LAYOUT: ItemLayoutDefaults = PICTURE_LAYOUT;

/** Where a grid of products starts: two to a row on every screen. */
export const PACK_LAYOUT: ItemLayoutDefaults = {
  as: 'grid',
  phone: 2,
  tablet: 2,
  computer: 2,
};

/** A picture in a grid stays at least this wide, in rem (80 px). */
export const PICTURE_MIN_WIDTH = 5;

/** The props every section that takes these settings has. */
export type ItemLayoutProps = {
  /** How the items sit. Left out, the section's own default. */
  itemLayout?: ItemLayoutName;
  /** Items side by side on a phone (grid, swipe and masonry). */
  perPhone?: ItemsPerPhone;
  /** On a tablet. */
  perTablet?: ItemsPerTablet;
  /** On a computer. */
  perComputer?: ItemsPerComputer;
  /** A swipe row shows part of the next item, so people see there's more. */
  peek?: boolean;
  /** A swipe row has previous and next buttons, where the browser draws them. */
  arrows?: boolean;
  /** A swipe row has a dot for each item, where the browser draws them. */
  dots?: boolean;
};

/** A layout ready to draw: every part set. */
export type ItemLayout = {
  as: ItemLayoutName;
  phone: ItemsPerPhone;
  tablet: ItemsPerTablet;
  computer: ItemsPerComputer;
  peek: boolean;
  arrows: boolean;
  dots: boolean;
};

/** A section's own starting point, as its registry entry's defaults. */
export type ItemLayoutDefaults = Partial<
  Pick<ItemLayout, 'as' | 'phone' | 'tablet' | 'computer'>
>;

const BASE: ItemLayout = {
  as: 'stack',
  phone: 1,
  tablet: 2,
  computer: 3,
  peek: true,
  arrows: true,
  dots: true,
};

const SIDE_BY_SIDE = ['grid', 'carousel', 'masonry'] as const;

/**
 * The settings, to spread into a section's own after its list. `defaults`
 * is where a new section starts (stack, 1, 2, 3 unless it says otherwise).
 * The names and options are the same everywhere, so the editor and agents
 * learn them once.
 */
export function itemLayoutSettings(defaults: ItemLayoutDefaults = {}) {
  const start = { ...BASE, ...defaults };
  return [
    {
      name: 'itemLayout',
      label: 'Layout',
      type: 'choice',
      options: ITEM_LAYOUTS,
      optionLabels: {
        stack: 'One under another',
        grid: 'Grid',
        carousel: 'Swipe sideways',
        masonry: 'Masonry',
      },
      default: start.as,
      help: 'Swipe sideways keeps a long list short. Masonry fits items of different heights together.',
      icon: 'layout',
      panel: 'style',
      control: 'tiles',
    },
    {
      name: 'perPhone',
      label: 'Side by side on a phone',
      type: 'choice',
      options: ITEMS_PER_PHONE,
      default: start.phone,
      icon: 'layout',
      panel: 'style',
      control: 'segments',
      when: { field: 'itemLayout', is: SIDE_BY_SIDE },
    },
    {
      name: 'perTablet',
      label: 'On a tablet',
      type: 'choice',
      options: ITEMS_PER_TABLET,
      default: start.tablet,
      icon: 'layout',
      panel: 'style',
      control: 'segments',
      when: { field: 'itemLayout', is: SIDE_BY_SIDE },
    },
    {
      name: 'perComputer',
      label: 'On a computer',
      type: 'choice',
      options: ITEMS_PER_COMPUTER,
      default: start.computer,
      help: 'In a narrow section fewer show, so none is squashed.',
      icon: 'layout',
      panel: 'style',
      control: 'segments',
      when: { field: 'itemLayout', is: SIDE_BY_SIDE },
    },
    {
      name: 'peek',
      label: 'Show part of the next one',
      type: 'toggle',
      default: true,
      help: 'So people see there’s more to swipe to.',
      panel: 'style',
      when: { field: 'itemLayout', is: ['carousel'] },
    },
    {
      name: 'arrows',
      label: 'Arrows',
      type: 'toggle',
      default: true,
      help: 'Shown by browsers that draw them; people can always swipe.',
      panel: 'style',
      when: { field: 'itemLayout', is: ['carousel'] },
    },
    {
      name: 'dots',
      label: 'Dots',
      type: 'toggle',
      default: true,
      panel: 'style',
      when: { field: 'itemLayout', is: ['carousel'] },
    },
  ] as const satisfies readonly SettingField[];
}

/** The settings' names, as a section's props carry them. */
export const ITEM_LAYOUT_NAMES = [
  'itemLayout',
  'perPhone',
  'perTablet',
  'perComputer',
  'peek',
  'arrows',
  'dots',
] as const;

const pick = <T extends number | string>(
  options: readonly T[],
  value: unknown,
  fallback: T
): T => (options.includes(value as T) ? (value as T) : fallback);

/**
 * The layout to draw from a section's props: anything unset or unknown
 * takes the section's default, so a saved page with a bad value still draws.
 */
export function itemLayout(
  props: ItemLayoutProps,
  defaults: ItemLayoutDefaults = {}
): ItemLayout {
  const start = { ...BASE, ...defaults };
  return {
    as: pick(ITEM_LAYOUTS, props.itemLayout, start.as),
    phone: pick(ITEMS_PER_PHONE, props.perPhone, start.phone),
    tablet: pick(ITEMS_PER_TABLET, props.perTablet, start.tablet),
    computer: pick(ITEMS_PER_COMPUTER, props.perComputer, start.computer),
    peek: props.peek !== false,
    arrows: props.arrows !== false,
    dots: props.dots !== false,
  };
}

/**
 * The settings that draw a section's old "to a row" count (`columns`, on a
 * tablet and up) the same: a grid of that many from a tablet and `phone`
 * on a phone, or the stack for one to a row. The app runs it (through
 * withItemLayout) on a saved section that has `columns` and no
 * `itemLayout`, before it reads the settings, so no live page changes when
 * the old setting goes.
 */
export function itemLayoutFromColumns(
  columns: unknown,
  phone: ItemsPerPhone = 1
): ItemLayoutProps {
  if (typeof columns !== 'number' || !Number.isInteger(columns)) return {};
  if (columns <= 1) return { itemLayout: 'stack' };
  const n = Math.min(columns, 6) as ItemsPerComputer;
  return {
    itemLayout: 'grid',
    perPhone: Math.min(phone, n, 3) as ItemsPerPhone,
    perTablet: Math.min(n, 4) as ItemsPerTablet,
    perComputer: n,
  };
}

/**
 * Sections whose old `columns` setting became the layout settings, with
 * how many they showed side by side on a phone.
 */
export const COLUMNS_TO_LAYOUT: Readonly<Record<string, ItemsPerPhone>> = {
  testimonials: 1,
  'image-grid': 3,
  'reel-grid': 3,
  'pack-grid': 2,
  'top-picks': 1,
};

/**
 * A saved section's props with an old `columns` turned into the layout
 * settings (itemLayoutFromColumns) and dropped, for the sections in
 * COLUMNS_TO_LAYOUT, and a collection's old `layout` and `columns` the same
 * way (itemLayoutFromCollection). Anything else comes back as it was.
 */
export function withItemLayout(
  type: string,
  props: Record<string, unknown>
): Record<string, unknown> {
  if (type === 'collection') {
    if (!('layout' in props) && !('columns' in props)) return props;
    const { layout, columns, ...rest } = props;
    if (rest.itemLayout !== undefined) return rest;
    return { ...itemLayoutFromCollection(layout, columns), ...rest };
  }
  const phone = Object.hasOwn(COLUMNS_TO_LAYOUT, type)
    ? COLUMNS_TO_LAYOUT[type]
    : undefined;
  if (phone === undefined || !('columns' in props)) return props;
  const { columns, ...rest } = props;
  if (rest.itemLayout !== undefined) return rest;
  return { ...itemLayoutFromColumns(columns, phone), ...rest };
}

/**
 * Chips that wrap (ui#284): a section of small chips, such as a tech stack,
 * starts as chips side by side that wrap onto the next line, as it always
 * did. Picking any other layout draws each chip filling its place in that
 * layout. `wrap` is the section's own choice, beside the shared four.
 */
export const CHIP_LAYOUTS = ['wrap', ...ITEM_LAYOUTS] as const;
export type ChipLayoutName = (typeof CHIP_LAYOUTS)[number];

/** Where chips start once they're laid out: two, three, then four to a row. */
export const CHIP_LAYOUT: ItemLayoutDefaults = {
  as: 'grid',
  phone: 2,
  tablet: 3,
  computer: 4,
};

/** A chip stays at least this wide, in rem (128 px), before fewer sit side by side. */
export const CHIP_MIN_WIDTH = 8;

/**
 * The layout settings for a section of chips: the shared ones, with `wrap`
 * first and the default, so a saved section draws as before.
 */
export function chipLayoutSettings(defaults: ItemLayoutDefaults = CHIP_LAYOUT) {
  const [layout, ...rest] = itemLayoutSettings(defaults);
  return [
    {
      ...layout,
      options: CHIP_LAYOUTS,
      optionLabels: { wrap: 'Wrap onto the next line', ...layout.optionLabels },
      default: 'wrap',
      help: 'Wrap keeps each chip as wide as its words. The others give every chip the same width.',
    },
    ...rest,
  ] as const;
}

/**
 * A chip section's layout, or null to wrap the chips as before: when it's
 * left out, `wrap`, or a value the section doesn't know.
 */
export function chipLayout(
  props: Omit<ItemLayoutProps, 'itemLayout'> & { itemLayout?: unknown },
  defaults: ItemLayoutDefaults = CHIP_LAYOUT
): ItemLayout | null {
  if (!ITEM_LAYOUTS.includes(props.itemLayout as ItemLayoutName)) return null;
  return itemLayout(props as ItemLayoutProps, defaults);
}

/**
 * A link list's layouts (ui#284): `shape` (the default) keeps each shape
 * as it always was (rows one under another, or `columns` to a row from a
 * tablet; square tiles two or three to a row; small chips four), so a saved
 * list draws the same HTML. The shared four work for every shape, each
 * starting from its own counts, since four chips fit a phone where four
 * rows don't.
 */
export const LINK_LAYOUTS = ['shape', ...ITEM_LAYOUTS] as const;
export type LinkLayoutName = (typeof LINK_LAYOUTS)[number];

/** A link list's shapes (LinkTileVariant). */
type LinkShape = 'row' | 'icon' | 'chip';

/** Where each shape starts once it's laid out, and how narrow one gets. */
export const LINK_SHAPE_LAYOUTS: Readonly<
  Record<LinkShape, ItemLayoutDefaults & { minWidth: number }>
> = {
  row: { as: 'stack', phone: 1, tablet: 2, computer: 3, minWidth: 12 },
  icon: { as: 'grid', phone: 2, tablet: 3, computer: 4, minWidth: 7 },
  chip: { as: 'grid', phone: 3, tablet: 4, computer: 6, minWidth: 5 },
};

/** A setting without its default. */
function withoutDefault<T extends { default?: unknown }>(
  field: T
): Omit<T, 'default'> {
  const rest: Partial<T> = { ...field };
  delete rest.default;
  return rest as Omit<T, 'default'>;
}

/**
 * The layout settings for a link list: `shape` first and the default.
 * The counts have no default of their own: left unset, they're the
 * shape's (LINK_SHAPE_LAYOUTS).
 */
export function linkLayoutSettings() {
  const [layout, phone, tablet, computer, ...rest] = itemLayoutSettings(
    LINK_SHAPE_LAYOUTS.row
  );
  return [
    {
      ...layout,
      options: LINK_LAYOUTS,
      optionLabels: { shape: 'As the shape has it', ...layout.optionLabels },
      default: 'shape',
      help: 'As the shape has it: rows one under another, square tiles two or three to a row, chips four. The others work for any shape.',
    },
    {
      ...withoutDefault(phone),
      help: 'Left unset, one row, two square tiles or three chips.',
    },
    {
      ...withoutDefault(tablet),
      help: 'Left unset, two rows, three square tiles or four chips.',
    },
    {
      ...withoutDefault(computer),
      help: 'Left unset, three rows, four square tiles or six chips. In a narrow section fewer show, so none is squashed.',
    },
    ...rest,
  ] as const;
}

/**
 * A link list's layout and how narrow a link gets, or null to draw the
 * shape as before: when the layout is left out, `shape`, or a value the
 * list doesn't know.
 */
export function linkLayout(
  props: Omit<ItemLayoutProps, 'itemLayout'> & { itemLayout?: unknown },
  shape: unknown
): { layout: ItemLayout; minWidth: number } | null {
  if (!ITEM_LAYOUTS.includes(props.itemLayout as ItemLayoutName)) return null;
  const { minWidth, ...defaults } =
    LINK_SHAPE_LAYOUTS[
      typeof shape === 'string' && Object.hasOwn(LINK_SHAPE_LAYOUTS, shape)
        ? (shape as LinkShape)
        : 'row'
    ];
  return {
    layout: itemLayout(props as ItemLayoutProps, defaults),
    minWidth,
  };
}

/** Where a list of events starts: one under another, as rows. */
export const EVENT_LAYOUT: ItemLayoutDefaults = { as: 'stack' };

/** Where plans start: a grid, one on a phone and two on a tablet. */
export const PLAN_LAYOUT: ItemLayoutDefaults = {
  as: 'grid',
  phone: 1,
  tablet: 2,
  computer: 3,
};

/** A plan stays at least this wide, in rem, before fewer sit side by side. */
export const PLAN_MIN_WIDTH = 14;

/** Where a collection starts: one under another, as small rows. */
export const COLLECTION_LAYOUT: ItemLayoutDefaults = {
  as: 'stack',
  phone: 2,
  tablet: 2,
  computer: 2,
};

/**
 * The settings that draw a collection's old `layout` (list, grid or
 * carousel) and `columns` (2 to 4, from a tablet up) the same: the list is
 * the stack, the grid showed two on a phone and the row to scroll one. The
 * section runs it on props without `itemLayout`, and so does the app
 * (through withItemLayout) so the editor shows what the page draws.
 */
export function itemLayoutFromCollection(
  layout: unknown,
  columns: unknown
): ItemLayoutProps {
  if (layout !== 'grid' && layout !== 'carousel') {
    return layout === undefined ? {} : { itemLayout: 'stack' };
  }
  const n = (
    typeof columns === 'number' && [2, 3, 4].includes(columns) ? columns : 2
  ) as 2 | 3 | 4;
  return {
    itemLayout: layout,
    perPhone: layout === 'grid' ? 2 : 1,
    perTablet: n,
    perComputer: n,
  };
}

/**
 * The `sizes` of a picture that fills one item, for the browser to pick a
 * file (see columnSizes): its share on a phone and of the column from a
 * tablet up.
 */
export function itemPictureSizes(layout: ItemLayout): string {
  if (layout.as === 'stack') return columnSizes();
  return columnSizes(1 / layout.tablet, 1 / layout.phone);
}

/**
 * A section's props split in two: the layout settings, and the rest, so a
 * section can pass the rest on to its root without them.
 */
export function takeItemLayout<P extends ItemLayoutProps>(
  props: P
): [ItemLayoutProps, Omit<P, keyof ItemLayoutProps>] {
  const {
    itemLayout: as,
    perPhone,
    perTablet,
    perComputer,
    peek,
    arrows,
    dots,
    ...rest
  } = props;
  return [
    {
      itemLayout: as,
      perPhone,
      perTablet,
      perComputer,
      peek,
      arrows,
      dots,
    },
    rest,
  ];
}
