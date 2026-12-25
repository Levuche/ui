/*
 * The kinds of words a section can style on its own (ui#466,
 * section-text-style.ts), each with the selector that reaches them inside
 * the section. Kept apart from section-text-style.ts so the page's type
 * scale (type-scale.ts) can read the same list without an import loop.
 *
 * Every name is a word part (parts.ts), so the same name reaches the same
 * words in every section. A section's own title (an h1 or h2) counts as
 * its `title`, as it does for the page's heading colours.
 */

export const TEXT_PARTS = [
  'title',
  'detail',
  'text',
  'label',
  'name',
  'value',
  'meta',
  'quote',
  'caption',
  'message',
  'price',
] as const;
export type TextPart = (typeof TEXT_PARTS)[number];

/** Which words each part reaches, as a selector inside a section. */
export const TEXT_PART_SELECTORS: Record<TextPart, string> = Object.fromEntries(
  TEXT_PARTS.map((part) => [
    part,
    part === 'title'
      ? ":is(h1, h2, [data-part='title']):not([data-part='name'])"
      : `[data-part='${part}']`,
  ])
) as Record<TextPart, string>;

/** Each part's name in creators' words, for the editor. */
export const TEXT_PART_LABELS: Record<TextPart, string> = {
  title: 'Titles',
  detail: 'Lines under titles',
  text: 'Paragraphs',
  label: 'Labels',
  name: 'Names',
  value: 'Large numbers',
  meta: 'Dates and facts',
  quote: 'Quotes',
  caption: 'Captions',
  message: 'Messages',
  price: 'Prices',
};
