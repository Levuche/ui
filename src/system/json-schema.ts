import { MAX_RICH_TEXT_FONTS } from './rich-text';
import { RICH_DOC_MAX_LENGTH } from './settings';
import type {
  ChoiceValue,
  SettingField,
  SettingType,
  TextKind,
} from './settings';

/*
 * A block's settings as JSON Schema, so a program that isn't the page editor
 * (an AI agent through an MCP server, a script, a form builder) can be told
 * exactly what a block takes and build it from the registry alone. Each
 * setting becomes one property: its label is the title, its help and any
 * limits the description, and a `required` field is listed as required.
 *
 * The schema says what a block takes; it doesn't replace the checks on what
 * is saved. A link still goes through isSafeHref, a colour through
 * isSafeColor, and the app keeps its own rules for pictures and lengths.
 *
 * Only plain JSON Schema keywords (type, enum, items, properties, required,
 * minimum, maximum, minItems, maxItems, uniqueItems, default,
 * additionalProperties), with no $schema, $ref, oneOf or patternProperties.
 * AI apps differ in what they enforce (some drop uniqueItems or the limits),
 * so treat limits as hints and check what's saved. Strict tool modes also
 * refuse an object of free keys: pass `words` so a block's words become
 * named properties instead.
 */

/** A JSON Schema object, as plain data. */
export type JsonSchema = {
  type?: 'object' | 'array' | 'string' | 'number' | 'boolean';
  title?: string;
  description?: string;
  enum?: readonly ChoiceValue[];
  default?: unknown;
  minimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
  /** "email" for an email address. */
  format?: string;
  items?: JsonSchema;
  minItems?: number;
  maxItems?: number;
  uniqueItems?: boolean;
  properties?: Record<string, JsonSchema>;
  required?: string[];
  additionalProperties?: boolean | JsonSchema;
};

export type JsonSchemaOptions = {
  /**
   * A line added to every field of a type, where the program has its own
   * rule, as `{ picture: 'An address upload_picture returned.' }`.
   */
  notes?: Partial<Record<SettingType, string>>;
  /**
   * The word sets a `words` field names in `from`, by that name, as
   * `{ EMBED_LABELS, SELL_LABELS }`. With its set, the field lists each word
   * by key; without, it's an object of any keys.
   */
  words?: Readonly<Record<string, Readonly<Record<string, unknown>>>>;
};

/** What each type of field holds, for the description. */
const TYPE_NOTES: Partial<Record<SettingType, string>> = {
  longText:
    'Rich text, never HTML: **bold**, *italic*, [words](https://example.com), a blank line between paragraphs, and lines starting "- " or "1. " for lists.',
  link: 'An https://, http://, mailto:, tel: or sms: address, or a path on this site such as /about.',
  colour: 'A colour, as #rrggbb, rgb(), hsl() or oklch().',
  dateTime: 'A date and time, as 2026-12-31T18:00 or with a time zone.',
  picture: 'The address of a picture.',
  words:
    'The words a visitor sees, by key. Leave out a key to keep the page language’s words.',
  product: 'Something to sell from the creator’s store.',
};

/** What a text field's kind asks for, for the description. */
const KIND_NOTES: Record<TextKind, (from?: string) => string> = {
  email: () => 'An email address.',
  phone: () =>
    'A phone number with its country code after a "+", as +91 98765 43210.',
  username: (from) =>
    `A username on the platform ${from ? `"${from}" names` : 'it is for'}, without a link.`,
  messageTarget: (from) =>
    `Where the message goes on the channel ${from ? `"${from}" names` : 'it is for'}: a phone number with its country code after a "+", a username, or an email address for email.`,
  timeZone: () => 'A time zone by its name, as Asia/Kolkata or Europe/London.',
  sectionCss: () =>
    'CSS scoped to this section: declarations alone style the section itself, rules style what is inside it; & or :scope at the start of a selector is the section. Allowed: @media, @supports, @container, @keyframes, !important, custom properties. Refused: url(), image-set(), @import, @font-face, expression(), position: fixed, nested rules, backslashes outside quotes, html, body and :root; on the section itself (declarations alone, & or :scope) also position, inset, top/right/bottom/left, z-index, transform, translate, scale, rotate, animation, clip-path, overflow-clip-margin, overflow other than hidden or clip, and negative margins; a section with a style is clipped to its box with 1.5rem of room; content: strings over 3 characters. Animations and transitions only run without prefers-reduced-motion: reduce.',
  iconSvg: () =>
    'An SVG icon as text, written by cleanOwnIcon: plain shapes (path, circle, ellipse, rect, line, polyline, polygon) in currentColor, with a viewBox. Refused: scripts, event handlers, links to elsewhere, text, pictures and use. Anything else is left out when drawn.',
  siteCss: () =>
    'CSS scoped to the whole page: declarations alone style the page itself, rules style what is inside it; body, html, :root or & at the start of a selector is the page. Allowed: @media, @supports, @container, @keyframes, !important, custom properties. Refused: url(), image-set(), @import, @font-face, expression(), position: fixed, nested rules and backslashes outside quotes.',
};

const join = (...lines: (string | undefined)[]) => {
  const text = lines.filter(Boolean).join(' ');
  return text || undefined;
};

/** "auto (Other sites only), true (Always)", for a choice's description. */
function optionsLine(
  options: readonly ChoiceValue[],
  labels: Readonly<Record<string, string>> | undefined
) {
  if (!labels) return undefined;
  const named = options.map((option) => {
    const label = labels[String(option)];
    return label ? `${JSON.stringify(option)} (${label})` : `${option}`;
  });
  return `Options: ${named.join(', ')}.`;
}

/** The JSON type all of a choice's options share, when they share one. */
function choiceType(options: readonly ChoiceValue[]): JsonSchema['type'] {
  const types = new Set(options.map((option) => typeof option));
  if (types.size !== 1) return undefined;
  const [only] = types;
  return only === 'string' || only === 'number' || only === 'boolean'
    ? only
    : undefined;
}

/** Drops keys whose value is undefined, so the schema stays plain JSON. */
function clean(schema: JsonSchema): JsonSchema {
  return Object.fromEntries(
    Object.entries(schema).filter(([, value]) => value !== undefined)
  ) as JsonSchema;
}

/** One field as JSON Schema. */
/** What an agent reads about a field drawn as rich text (app#1150). */
const RICH_NOTE = (words?: number) =>
  `Markdown, or a rich text document as JSON: {"v":1,"blocks":[…]}, with paragraphs (lines of runs, and an optional style: title, subtitle, body or small), lists and runs of text in marks: strong, em, del, u, hl (highlighter), link (href), color (#rrggbb), font (a font reference: "g:" and a free font’s id, a device font’s id, "heading", "text", or "u:" and the name of one of the page’s own uploaded fonts; at most ${MAX_RICH_TEXT_FONTS} in the field) and size (small, large or xlarge).${words ? ` At most ${words} characters of words.` : ''}`;

export function settingToJsonSchema(
  field: SettingField,
  options: JsonSchemaOptions = {}
): JsonSchema {
  const note = join(TYPE_NOTES[field.type], options.notes?.[field.type]);
  const base = { title: field.label };
  const describe = (...lines: (string | undefined)[]) =>
    join(field.help, ...lines);

  switch (field.type) {
    case 'text':
    case 'longText':
      return clean({
        ...base,
        type: 'string',
        description: describe(
          note,
          field.kind ? KIND_NOTES[field.kind](field.kindFrom) : undefined,
          field.type === 'longText' && field.rich
            ? RICH_NOTE(field.maxLength)
            : undefined
        ),
        minLength: field.minLength,
        // A rich document's JSON is longer than its words (app#1150).
        maxLength:
          field.type === 'longText' && field.rich
            ? RICH_DOC_MAX_LENGTH
            : field.maxLength,
        format: field.kind === 'email' ? 'email' : undefined,
        default: field.default,
      });
    case 'link':
    case 'colour':
    case 'dateTime':
    case 'picture':
      return clean({
        ...base,
        type: 'string',
        description: describe(note),
        default: field.default,
      });
    case 'toggle':
      return clean({
        ...base,
        type: 'boolean',
        description: describe(),
        default: field.default,
      });
    case 'number':
      return clean({
        ...base,
        type: 'number',
        description: describe(field.unit ? `In ${field.unit}.` : undefined),
        minimum: field.min,
        maximum: field.max,
        default: field.default,
      });
    case 'choice': {
      const one = clean({
        type: choiceType(field.options),
        enum: field.options,
      });
      const labels = optionsLine(field.options, field.optionLabels);
      return field.multiple
        ? clean({
            ...base,
            type: 'array',
            description: describe(labels),
            items: one,
            uniqueItems: true,
            default: field.default,
          })
        : clean({
            ...base,
            ...one,
            description: describe(labels),
            default: field.default,
          });
    }
    case 'list': {
      const item = field.fields
        ? settingsToJsonSchema(field.fields, options)
        : settingToJsonSchema(
            {
              name: '',
              label: field.itemLabel ?? 'Item',
              type: field.of ?? 'text',
            } as SettingField,
            options
          );
      return clean({
        ...base,
        type: 'array',
        description: describe(),
        items:
          field.fields && field.itemLabel
            ? { ...item, title: field.itemLabel }
            : item,
        minItems: field.min,
        maxItems: field.max,
        default: field.default,
      });
    }
    case 'group':
      return clean({
        ...settingsToJsonSchema(field.fields, options),
        ...base,
        description: describe(),
      });
    case 'words': {
      const set = options.words?.[field.from];
      const keys = set
        ? Object.keys(set).filter((key) => typeof set[key] === 'string')
        : undefined;
      return clean({
        ...base,
        type: 'object',
        description: describe(note),
        properties: keys
          ? Object.fromEntries(
              keys.map((key) => [
                key,
                { type: 'string', default: set?.[key] } as JsonSchema,
              ])
            )
          : undefined,
        additionalProperties: keys ? false : { type: 'string' },
      });
    }
    case 'product':
      return clean({
        ...base,
        type: 'object',
        description: describe(
          note,
          field.itemKinds?.length
            ? `It can sell: ${field.sells.join(', ')}, of these kinds only: ${field.itemKinds.join(', ')}.`
            : `It can sell: ${field.sells.join(', ')}.`
        ),
      });
  }
}

/**
 * Fields as one JSON Schema object, as a block's settings or one item of a
 * list. Fields the app reads itself (`forApp`) are left out; pass only the
 * fields a program may set, as the app does with what its panel shows.
 */
export function settingsToJsonSchema(
  fields: readonly SettingField[],
  options: JsonSchemaOptions = {}
): JsonSchema {
  const shown = fields.filter((field) => !field.forApp);
  const required = shown
    .filter((field) => field.required)
    .map((field) => field.name);
  return clean({
    type: 'object',
    properties: Object.fromEntries(
      shown.map((field) => [field.name, settingToJsonSchema(field, options)])
    ),
    required: required.length ? required : undefined,
    additionalProperties: false,
  });
}
