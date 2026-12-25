/*
 * Part names (ui#305): every meaningful part of a section carries a fixed
 * `data-part` attribute, so a creator's custom style (custom-style.ts) can
 * reach a card's title or a row's icon tile by name instead of by its place
 * in the markup:
 *
 *   [data-part='title'] { letter-spacing: -0.02em }
 *
 * The same part has the same name in every section: a card's title is
 * `title` in a link card, a featured link, a collection item and a form.
 * Which parts each section draws is `BLOCK_PARTS` (block-parts.ts), so the
 * editor, the agent schema and the docs read one list.
 *
 * These names are a public API: creators' saved custom CSS uses them.
 * Never rename or remove one without a migration of saved custom styles and
 * a CHANGELOG note. Adding a name is fine.
 */

/** Every part name, with what it is, in creators' words. */
export const PARTS = {
  // Boxes that hold other parts.
  card: 'A card: a section drawn as one box, or one item of a list or grid',
  'link-row': 'One link in a list of links, drawn as a row, tile or chip',
  item: 'One entry of a list that isn’t a link row, such as a question or a plan',
  sheet: 'The sheet or pop-up a link opens',
  field: 'One question of a form: its label, box and help together',
  // Words.
  title: 'A section’s, card’s or item’s title',
  detail: 'The line under a title, such as a description or tagline',
  text: 'Longer words: a paragraph, an answer or a bio',
  label: 'A small label, such as a stat’s name or a field’s question',
  name: 'A person’s or a thing’s name, such as a quote’s author',
  value: 'A number or a short value shown large, such as a stat or a countdown',
  meta: 'A small line of facts, such as a date, a place or a length',
  quote: 'Quoted words, such as a testimonial',
  caption: 'Words under or over a picture',
  message: 'A line that says what happened, such as “Thanks, you’re in”',
  // Pictures and marks.
  picture: 'A picture, photo, cover or logo',
  icon: 'An icon or emoji drawn on its own',
  'row-icon-tile': 'The small tile a row’s icon or site icon sits in',
  'arrow-circle': 'The arrow (or ↗) at a link’s far end, or in a tile’s corner',
  tag: 'A badge pinned on a section or an item',
  status: 'A live status dot or pill',
  // Presses and prices.
  button: 'A button, or a link drawn as one',
  link: 'A plain link that isn’t a row or a button, such as a social icon or a footer link',
  'button-icon': 'The arrow or icon inside a button',
  input: 'A box a visitor types in or picks from',
  price: 'A price, with its old price and saving',
  // Players.
  media: 'A player or a frame from another site, such as a video',
} as const;

export type PartName = keyof typeof PARTS;

/** Every part name, in the order of PARTS. */
export const PART_NAMES = Object.keys(PARTS) as PartName[];

/**
 * Parts that hold other parts. Words, pictures and presses inside them get
 * their own name, so a style can reach a card's title without its button.
 */
export const BOX_PARTS: ReadonlySet<PartName> = new Set([
  'card',
  'link-row',
  'item',
  'sheet',
  'field',
  'media',
]);

/**
 * A part that may sit inside another named part that isn't a box: a
 * button's arrow, a row's icon in its tile, a picture or a name in a
 * link.
 */
export const NESTED_PARTS: ReadonlySet<string> = new Set([
  'button>button-icon',
  'row-icon-tile>picture',
  'row-icon-tile>icon',
  'link>picture',
  'link>icon',
  'link>title',
  'link>name',
  'link>label',
  'link>meta',
  'link>arrow-circle',
]);

/** The attribute a part carries. */
export const PART_ATTR = 'data-part';

export type PartMark = { 'data-part'?: PartName };

/**
 * The attribute that names a part, to spread on its element:
 *
 *   <span {...part('title')} {...editable('title')}>{title}</span>
 *
 * With no name it marks nothing, so a shared piece can take its name from
 * the section that draws it.
 */
export function part(name: PartName | null | undefined): PartMark {
  return name ? { [PART_ATTR]: name } : {};
}

/** Whether a value is a part name, for names read from saved data. */
export function isPartName(value: unknown): value is PartName {
  return typeof value === 'string' && Object.hasOwn(PARTS, value);
}
