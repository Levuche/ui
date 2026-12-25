import {
  ATTENTION_EFFECTS,
  DEFAULT_ATTENTION_PLAYS,
  MAX_ATTENTION_PLAYS,
  SITE_ATTENTIONS,
} from './attention';
import { isRichDocText, richTextProblems, richTextWords } from './rich-text';
import { BUTTON_STYLE_FIELDS } from './button-style';
import type { SourceKind } from './sources';
import { BADGE_LOOK_KEYS, type SectionDefaults } from './section-defaults';
import {
  BLOCK_ALIGNS,
  BLOCK_EFFECTS,
  BLOCK_MOTIONS,
  BLOCK_ITEM_ENTRANCES,
  BLOCK_RADII,
  BLOCK_SCALES,
  BLOCK_SCREENS,
  BLOCK_SHADOWS,
  BLOCK_TONES,
} from './look';
import {
  BACKGROUND_FILLS,
  BACKGROUND_INKS,
  BACKGROUND_PATTERNS,
  BACKGROUND_POSITIONS,
  BACKGROUND_TYPES,
  DEFAULT_ANGLE,
  DEFAULT_DIM,
  DEFAULT_FADE_STRENGTH,
  DEFAULT_GLOW_SIZE,
  DEFAULT_GRAIN_SIZE,
  DEFAULT_PATTERN_OPACITY,
  DRIFT_PATTERNS,
  DRIFT_SPEEDS,
  DRIFT_WAYS,
  GLOW_PLACES,
  LAYER_TYPES,
  MAX_BLUR,
  MAX_GLOW_SIZE,
  MAX_GRAIN_SIZE,
  MAX_LAYERS,
  MAX_PATTERN_OPACITY,
  MIN_COVER,
  MIN_GLOW_SIZE,
  MIN_GRADIENT_STRENGTH,
  MIN_GRAIN_SIZE,
  PICTURE_SIDES,
} from './background';
import {
  DEFAULT_SURFACE_ANGLE,
  SURFACE_FILLS,
  SURFACE_INKS,
  SURFACE_SHADOWS,
  SURFACE_LIMITS,
} from './surface';
import {
  CARD_BUTTON_STYLES,
  CARD_BUTTON_WIDTHS,
  MAX_CARD_ACTIONS,
} from './card-actions';
import {
  CARD_MEDIA_LIMITS,
  CARD_MEDIA_PLACES,
  CARD_MEDIA_SIZES,
  CARD_MEDIA_TYPES,
  MAX_CARD_MEDIA_PICTURES,
} from './card-media';
import { CARD_PRICE_SIZES } from './card-price';
import { LINK_OPENS, OVERLAY_MOTIONS, OVERLAY_TITLE_WEIGHTS } from './overlay';
import { LINK_MARKERS } from './link-marker';
import {
  MAX_CORNER_RADIUS,
  MAX_PAGE_WIDTH,
  MAX_SECTION_GAP,
  MIN_PAGE_WIDTH,
} from './sizing';
import { MAX_SECTION_SPACE } from './space';
import { ROW_STYLE_FIELDS } from './row-style';
import { STATE_NAME_MAX, STATE_SHOWS } from './page-state';
import { TEXT_STYLE_FIELDS } from './text-style';
import { SECTION_TEXT_STYLE_GROUPS } from './section-text-style';
import {
  customStyleIssues,
  MAX_SECTION_CSS,
  MAX_SITE_CSS,
} from './custom-style';
import {
  BADGE_LIMITS,
  BADGE_PLACES,
  BADGE_STYLES,
  MAX_BADGE_TILT,
} from './badge';
import { PLACE_ANCHORS, PLACE_OVERLAPS } from './placement';
import { LOCAL_TIME_DAYS } from './local-time';
import {
  MAX_STATUS_HOURS,
  MAX_STATUS_RING,
  STATUS_PULSES,
  STATUS_OFF_STATES,
  STATUS_SOURCES,
  STATUS_STATES,
  STATUS_RINGS,
  STATUS_STYLES,
  STATUS_TARGETS,
} from './status';
import { isEventTime, isTimeZone } from './calendar';
import { isSafeHref, PAID_LINK_OPTIONS } from './href';
import {
  FOOTER_LAYOUTS,
  FOOTER_LINK_LIMIT,
  FOOTER_TEXT_LIMIT,
  MAX_FOOTER_LINKS,
  type FooterContent,
} from './footer';
import {
  cleanEmail,
  cleanMessageTarget,
  isMessageChannel,
  MESSAGE_CHANNELS,
  phoneProblem,
} from './message';
import { cleanUsername, isSocialPlatform } from './social';
import { isSavedPicture, safeImageSource } from './image';
import type { CreatorSellKind, ItemKind } from './sell';
import { PAGE_LANGUAGES, type PageLanguage } from './language';
import { SITE_ICON_LABELS, SITE_ICON_NAMES } from './site-icons';
import { cleanOwnIcon, OWN_ICON_MAX } from './own-icon';
import { isSafeColor } from './safe-color';
import {
  SITE_ENTRANCES,
  SITE_ENTRANCE_TRIGGERS,
  SITE_HOVERS,
  SITE_TAPS,
  type SiteTheme,
} from './theme';

/*
 * What a creator can set on each block, described as plain data, so the page
 * editor builds a block's settings panel from it instead of a hand-made form
 * per block. Each block's entry in BLOCKS (registry.ts) has a `settings` list
 * of its own fields and an `appOnly` list of the props the app fills in
 * itself; the look every block shares (LOOK_SETTINGS) is described once here
 * and goes on every panel.
 *
 * src/settings-check.ts checks the lists against each block's props when the
 * package is type-checked: every prop is in `settings` or `appOnly`, every
 * field names a real prop, each field's type fits the prop, and a choice's
 * options are exactly the values the prop takes. So a new prop, or a changed
 * one, fails `npm run typecheck` until its setting is written.
 *
 * A field may also carry hints for people's editors only (SettingBase:
 * `panel`, `when`, `control`, `optionIcons`): which tab it goes in, when it
 * shows, how it may be drawn. settingsToJsonSchema leaves them out, so an
 * agent is told the same; settings-check checks each `when`.
 */

/**
 * The kinds of field in a panel:
 *
 * - text, longText: words, on one line or several
 * - link: a web address (checked with isSafeHref before it's used)
 * - toggle: on or off
 * - choice: one of `options`, or several with `multiple`
 * - number: a number, with an optional `min`, `max`, `step` and `unit`
 * - colour: a colour (checked with isSafeColor)
 * - dateTime: a date, or a date and time, as ISO 8601 (2026-12-01T18:30, with
 *   Z or an offset if it has one) on a day that exists
 * - picture: a picture's address
 * - list: a list of items, each made of `fields`, or plain values (`of`)
 * - group: a few fields kept together, such as an address card
 * - words: the words a visitor sees, one box per key of `from`, the name of
 *   the package's export that holds the defaults (as TIP_JAR_LABELS)
 * - product: one of the creator's own items, picked from this page's products
 */
export const SETTING_TYPES = [
  'text',
  'longText',
  'link',
  'toggle',
  'choice',
  'number',
  'colour',
  'dateTime',
  'picture',
  'list',
  'group',
  'words',
  'product',
] as const;
export type SettingType = (typeof SETTING_TYPES)[number];

/**
 * Icons the editor shows beside a field, so a panel reads at a glance. Each
 * type has its own (see settingIcon); a field sets `icon` only when another
 * says more, as `person` for a name or `mail` for an email address.
 */
export const SETTING_ICONS = [
  'text',
  'paragraph',
  'link',
  'toggle',
  'choice',
  'number',
  'colour',
  'calendar',
  'picture',
  'list',
  'group',
  'words',
  'cart',
  'person',
  'mail',
  'phone',
  'place',
  'clock',
  'money',
  'tag',
  'star',
  'lock',
  'code',
  'music',
  'video',
  'layout',
  'size',
  'eye',
  'align-start',
  'align-center',
  'align-end',
  'tablet',
  'desktop',
] as const;
export type SettingIcon = (typeof SETTING_ICONS)[number];

type SettingBase = {
  /** The block's prop this field sets, as `title`. */
  name: string;
  /** The field's name in the panel, as "Title". */
  label: string;
  /** A line under the field, when the label needs it. */
  help?: string;
  /**
   * The block needs it: the editor asks for it before the block shows. A
   * required field its `when` hides isn't asked for (see settingShown), as a
   * picture's description once it's marked only decoration.
   */
  required?: boolean;
  /**
   * Changing it makes a network call (a link that loads a preview, a name
   * that loads a feed), so the editor waits until typing stops before it
   * reloads the block.
   */
  slow?: boolean;
  /** An icon in place of the type's own; see SETTING_ICONS. */
  icon?: SettingIcon;
  /**
   * Not a prop of the block: the app reads it, as the feed or account to
   * load the block's data from, or a code it checks on its server.
   */
  forApp?: boolean;
  /*
   * Hints for people's editors only (Levuche/app#173). settingsToJsonSchema
   * doesn't write them, so an agent is told the same; fitsSetting,
   * settingDefaults and component links ignore them. Left out, the app
   * decides from the field's type. One counts beyond the panel: a required
   * field its `when` hides isn't asked for (settingShown).
   */
  /** The tab of an editor's panel it goes in. */
  panel?: SettingPanel;
  /**
   * Show it only when a field beside it (or `../name`, beside its group) is
   * one of `is`, or, with `filled`, isn't blank. settings-check.ts checks
   * the field and values are real.
   */
  when?: SettingWhen;
  /** How an editor may draw it; a hint it may follow. */
  control?: SettingControl;
  /** An icon for each option of a choice, by `String(value)`. */
  optionIcons?: Readonly<Record<string, SettingIcon>>;
};

/** The tabs of an editor's panel: what it says, how it looks, the rest. */
export const SETTING_PANELS = ['content', 'style', 'more'] as const;
export type SettingPanel = (typeof SETTING_PANELS)[number];

/** Drawings an editor may use for a field (see SettingBase `control`). */
export const SETTING_CONTROLS = [
  'segments',
  'swatches',
  'tiles',
  'menu',
  'slider',
  'chips',
] as const;
export type SettingControl = (typeof SETTING_CONTROLS)[number];

/** When a field shows (see SettingBase `when`). */
export type SettingWhen = {
  /** The field it depends on, beside it, or `../name` beside its group. */
  field: string;
  /** Shown when that field is one of these. */
  is?: readonly ChoiceValue[];
  /** Shown when that field isn't blank. */
  filled?: true;
  /**
   * Shown only while that field is blank, as a setting that a product
   * replaces (event-card's Sold out shows only without a product).
   */
  blank?: true;
};

/**
 * The most characters for words a creator types. Every text and longText
 * field in BLOCKS has a `maxLength`, most of them one of these, so the
 * editor, the app's server and an agent all hold to the same numbers.
 */
export const TEXT_LIMITS = {
  /** A word or two: a button, a badge, a price, a time. */
  label: 40,
  /** A name: a person's, a place's, a time zone's. */
  name: 80,
  /** A title or a heading. */
  title: 120,
  /** A line or two: a caption, a picture's description, a short detail. */
  short: 300,
  /** Paragraphs. */
  long: 2000,
} as const;

/**
 * The most characters a rich document's JSON can take in a field, however
 * few its words (app#1150): its marks can be many times its words.
 */
export const RICH_DOC_MAX_LENGTH = 60_000;

/** The longest email address (RFC 5321). */
export const EMAIL_MAX_LENGTH = 254;
/** The longest phone number as typed, with its spaces and brackets. */
export const PHONE_MAX_LENGTH = 30;

/**
 * What a text field holds, when it's more than words, so the editor checks
 * it as it's typed and before publishing:
 *
 * - email: an email address (cleanEmail)
 * - phone: a phone number with its country code (cleanPhone, phoneProblem)
 * - username: a username on the social platform its `kindFrom` field names
 *   (cleanUsername)
 * - messageTarget: where a message goes on the channel its `kindFrom` field
 *   names: a phone number, a username or an email (cleanMessageTarget)
 * - timeZone: a time zone by its name, as "Asia/Kolkata" (isTimeZone); the
 *   app offers timeZoneNames() to pick from
 * - sectionCss, siteCss: custom style (customStyleIssues)
 * - iconSvg: a creator's own icon, an SVG cleanOwnIcon can clean (ui#325);
 *   the app keeps the SVG it answers
 */
export const TEXT_KINDS = [
  'email',
  'phone',
  'username',
  'messageTarget',
  'timeZone',
  'sectionCss',
  'siteCss',
  'iconSvg',
] as const;
export type TextKind = (typeof TEXT_KINDS)[number];

export type TextSetting = SettingBase & {
  type: 'text' | 'longText';
  /**
   * The most characters, counting each emoji as one, after spaces at either
   * end are trimmed. See TEXT_LIMITS.
   */
  maxLength?: number;
  /** The fewest characters, when it isn't left empty. */
  minLength?: number;
  /** What it holds, when it's more than words; see TEXT_KINDS. */
  kind?: TextKind;
  /**
   * Drawn as rich text (RichText), so it can hold a rich document as well
   * as markdown (app#1150): a longText only. `maxLength` then counts the
   * document's words.
   */
  rich?: true;
  /**
   * For a username or messageTarget: the field beside it whose value names
   * the platform or channel, as 'platform' or 'channel'.
   */
  kindFrom?: string;
  /**
   * Words a block writes itself when the prop is left out (a button's words,
   * a screen-reader name) have no default here: left empty, they follow the
   * page's language (WORDS_EN.props and the other word sets).
   */
  default?: string;
  /**
   * A price or fact a product sets (a booking's length, an event's title
   * and place): the name of the product field beside it (in the same
   * block or list item), as 'sell'. Once that field names a
   * product, the app fills this from the product, the panel shows it
   * locked, and it isn't typed in place: the price shown is the price
   * charged.
   */
  fromProduct?: string;
};

export type LinkSetting = SettingBase & {
  type: 'link';
  default?: string;
  /**
   * The block's main link: a link pasted while the block's panel is open
   * goes here. At most one per block.
   */
  main?: boolean;
  /**
   * What the link must be, for a section whose data an app loads from it:
   * a GitHub user or repository, an npm package, a channel or a feed. An
   * app checks the value with `sourceId(source, value)` (sources.ts) in the
   * editor and at publish, and fetches by the id it answers.
   */
  source?: SourceKind;
};

export type ToggleSetting = SettingBase & {
  type: 'toggle';
  default?: boolean;
  /** Set by a product, as TextSetting `fromProduct` (event-card's `online`). */
  fromProduct?: string;
};

/** A value a choice can take. */
export type ChoiceValue = string | number | boolean;

export type ChoiceSetting = SettingBase & {
  type: 'choice';
  /** The values to pick from, as the block takes them. */
  options: readonly ChoiceValue[];
  /** Words for some options, by `String(value)`; others show the value. */
  optionLabels?: Readonly<Record<string, string>>;
  /** Pick any number of options; the value is a list. */
  multiple?: boolean;
  default?: ChoiceValue | readonly ChoiceValue[];
};

export type NumberSetting = SettingBase & {
  type: 'number';
  min?: number;
  max?: number;
  step?: number;
  /** Shown after the box, as "px" or "seconds". */
  unit?: string;
  default?: number;
  /** A count a product sets, as a course's lessons (see TextSetting.fromProduct). */
  fromProduct?: string;
};

export type ColourSetting = SettingBase & {
  type: 'colour';
  default?: string;
};

export type DateTimeSetting = SettingBase & {
  type: 'dateTime';
  default?: string;
  /**
   * Set by a product, as TextSetting `fromProduct`: an event's start and
   * end come from the event the product sells.
   */
  fromProduct?: string;
};

export type PictureSetting = SettingBase & {
  type: 'picture';
  default?: string;
};

/** The plain values a list can hold, when its items aren't made of fields. */
export const LIST_VALUE_TYPES = ['text', 'longText', 'number', 'link'] as const;
export type ListValueType = (typeof LIST_VALUE_TYPES)[number];

export type ListSetting = SettingBase & {
  type: 'list';
  /** Each item is made of these fields. Or set `of`. */
  fields?: readonly SettingField[];
  /** Each item is one plain value of this type. Or set `fields`. */
  of?: ListValueType;
  /** Keys of each item the app fills in, not the creator. */
  appOnly?: readonly string[];
  /** What one item is called in the panel, as "Link". */
  itemLabel?: string;
  min?: number;
  max?: number;
  /** For a list of text: the most characters in each item. */
  maxLength?: number;
  default?: readonly unknown[];
};

export type GroupSetting = SettingBase & {
  type: 'group';
  fields: readonly SettingField[];
  /** Keys the app fills in, not the creator. */
  appOnly?: readonly string[];
};

export type WordsSetting = SettingBase & {
  type: 'words';
  /** The name of the package export that holds the defaults, as 'TIP_JAR_LABELS'. */
  from: string;
};

export type ProductSetting = SettingBase & {
  type: 'product';
  /**
   * The kinds of thing it can sell. A creator's page sells its own items
   * only, so this is always ['item'] (plans and credit packs are
   * Levuche's own catalog).
   */
  sells: readonly CreatorSellKind[];
  /**
   * The kinds of product it takes (see ITEM_KINDS), such as ['booking'] on
   * a booking card. Left out, any of the creator's products. The app's
   * picker must show only these, and its server check refuse the others.
   */
  itemKinds?: readonly ItemKind[];
};

/** One field in a block's settings panel. */
export type SettingField =
  | TextSetting
  | LinkSetting
  | ToggleSetting
  | ChoiceSetting
  | NumberSetting
  | ColourSetting
  | DateTimeSetting
  | PictureSetting
  | ListSetting
  | GroupSetting
  | WordsSetting
  | ProductSetting;

const TYPE_ICONS: Record<SettingType, SettingIcon> = {
  text: 'text',
  longText: 'paragraph',
  link: 'link',
  toggle: 'toggle',
  choice: 'choice',
  number: 'number',
  colour: 'colour',
  dateTime: 'calendar',
  picture: 'picture',
  list: 'list',
  group: 'group',
  words: 'words',
  product: 'cart',
};

/** The icon to show beside a field: its own, or its type's. */
export function settingIcon(field: SettingField): SettingIcon {
  return field.icon ?? TYPE_ICONS[field.type];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const fitsList = (field: ListSetting, value: unknown) => {
  if (!Array.isArray(value)) return false;
  if (field.min !== undefined && value.length < field.min) return false;
  if (field.max !== undefined && value.length > field.max) return false;
  return value.every((item) => {
    if (field.of === 'number') return typeof item === 'number';
    if (field.of === 'text' || field.of === 'longText') {
      return (
        textProblem(
          { name: '', label: '', type: field.of, maxLength: field.maxLength },
          item
        ) === null
      );
    }
    if (field.of) return typeof item === 'string';
    return isRecord(item) && fitsFields(field.fields ?? [], item);
  });
};

/** True when every field present in `value` fits, and every required one is there. */
function fitsFields(fields: readonly SettingField[], value: object) {
  const record = value as Record<string, unknown>;
  const beside = { ...settingDefaults(fields), ...record };
  return fields.every((field) =>
    record[field.name] === undefined
      ? !field.required
      : fitsSetting(field, record[field.name], beside)
  );
}

/** Why words a creator typed don't fit their field; see textProblem. */
export type TextProblem =
  | 'not-text'
  | 'too-long'
  | 'too-short'
  | 'not-an-email'
  | 'country-code'
  | 'not-a-phone'
  | 'not-a-username'
  | 'not-a-time-zone'
  | 'not-safe-css'
  | 'not-an-icon'
  /** A rich document in a field that isn't drawn as rich text (app#1150). */
  | 'not-rich'
  /** A rich document that can't be read, or uses more than 4 fonts. */
  | 'rich-problem';

/**
 * What's wrong with a text field's value, for the editor to say beside the
 * field and before publishing, or null when it fits. Left empty fits (a
 * required field is asked for apart from this). `beside` is the block's
 * other values (with their defaults), where a username's platform or a
 * message's channel is read from the field `kindFrom` names; without it, a
 * username has to be a plain one and a message target has to work on some
 * channel.
 *
 * - too-long, too-short: more than `maxLength` or fewer than `minLength`
 *   characters
 * - not-an-email: not an email address
 * - country-code: a phone number without its country code ("Add your
 *   country code, like +91")
 * - not-a-phone: not a phone number at all
 * - not-a-username: not a username the platform or channel takes
 * - not-a-time-zone: not a time zone's name ("Asia/Kolkatta")
 * - not-safe-css: custom style that isn't drawn as written (customStyleIssues
 *   in custom-style.ts says what and on which line)
 * - not-an-icon: an SVG that can't be used as an icon (cleanOwnIcon in
 *   own-icon.ts says why, OWN_ICON_PROBLEM_WORDS in words a creator reads)
 */
export function textProblem(
  field: TextSetting,
  value: unknown,
  beside?: Readonly<Record<string, unknown>>
): TextProblem | null {
  if (typeof value !== 'string') return 'not-text';
  const text = value.trim();
  if (text === '') return null;
  // A rich document (app#1150) only where the field is drawn as rich text,
  // counted by its words, not its JSON.
  const doc = isRichDocText(text);
  if (doc && !(field.type === 'longText' && field.rich)) return 'not-rich';
  if (
    doc &&
    (text.length > RICH_DOC_MAX_LENGTH || richTextProblems(text).length)
  )
    return 'rich-problem';
  const length = Array.from(
    doc ? richTextWords(text, { maxLength: RICH_DOC_MAX_LENGTH }) : text
  ).length;
  if (field.maxLength !== undefined && length > field.maxLength) {
    return 'too-long';
  }
  if (field.minLength !== undefined && length < field.minLength) {
    return 'too-short';
  }
  const from = field.kindFrom ? beside?.[field.kindFrom] : undefined;
  switch (field.kind) {
    case 'email':
      return cleanEmail(text) ? null : 'not-an-email';
    case 'phone':
      return phoneProblem(text);
    case 'username':
      return cleanUsername(isSocialPlatform(from) ? from : null, text)
        ? null
        : 'not-a-username';
    case 'messageTarget': {
      if (!isMessageChannel(from)) {
        return MESSAGE_CHANNELS.some((one) => cleanMessageTarget(one, text))
          ? null
          : 'not-a-username';
      }
      if (cleanMessageTarget(from, text)) return null;
      if (from === 'email') return 'not-an-email';
      if (from === 'whatsapp' || from === 'sms' || text.startsWith('+')) {
        return phoneProblem(text) ?? 'not-a-phone';
      }
      return 'not-a-username';
    }
    case 'timeZone':
      return isTimeZone(text) ? null : 'not-a-time-zone';
    case 'iconSvg':
      return cleanOwnIcon(text).problem ? 'not-an-icon' : null;
    case 'sectionCss':
    case 'siteCss':
      return customStyleIssues(
        text,
        field.kind === 'siteCss' ? 'site' : 'section'
      ).length
        ? 'not-safe-css'
        : null;
    default:
      return null;
  }
}

/**
 * Whether a value fits a field: words within the field's length that are
 * what its `kind` says (see textProblem, which says why not), a safe address (or
 * nothing) for links and pictures, a number in
 * range, one of a choice's options, a safe colour, a date that can be read,
 * a list whose items fit. `beside` is the block's other values, for a field
 * whose kind reads one of them. The editor can use it on what a creator
 * typed; the package's tests use it on every default.
 */
export function fitsSetting(
  field: SettingField,
  value: unknown,
  beside?: Readonly<Record<string, unknown>>
): boolean {
  switch (field.type) {
    case 'text':
    case 'longText':
      return textProblem(field, value, beside) === null;
    // Left empty means none; anything else has to be an address a page uses.
    case 'link':
      return typeof value === 'string' && (value === '' || isSafeHref(value));
    // An address, or an address with a focal point (ui#326, SavedPicture).
    case 'picture':
      return typeof value === 'string'
        ? value === '' || safeImageSource(value) !== null
        : isSavedPicture(value);
    case 'toggle':
      return typeof value === 'boolean';
    case 'number':
      return (
        typeof value === 'number' &&
        Number.isFinite(value) &&
        (field.min === undefined || value >= field.min) &&
        (field.max === undefined || value <= field.max)
      );
    case 'colour':
      return typeof value === 'string' && isSafeColor(value);
    case 'dateTime':
      return isEventTime(value);
    case 'choice':
      return field.multiple
        ? Array.isArray(value) &&
            value.every((item) => field.options.includes(item))
        : field.options.includes(value as ChoiceValue);
    case 'list':
      return fitsList(field, value);
    case 'group':
      return isRecord(value) && fitsFields(field.fields, value);
    case 'words':
      return (
        isRecord(value) &&
        Object.values(value).every((words) => typeof words === 'string')
      );
    case 'product':
      return isRecord(value);
  }
}

/** Blank: nothing, only spaces, or an empty list. */
const isBlank = (value: unknown) =>
  value === undefined ||
  value === null ||
  (typeof value === 'string' && value.trim() === '') ||
  (Array.isArray(value) && value.length === 0);

/**
 * Whether a field shows, by its `when`: always without one. `beside` is the
 * values of the fields beside it (with their defaults), and `parent` those
 * beside its group or list, for a `when` that names `../name`. A required
 * field that doesn't show isn't asked for.
 */
export function settingShown(
  field: Pick<SettingField, 'when'>,
  beside: Readonly<Record<string, unknown>>,
  parent?: Readonly<Record<string, unknown>>
): boolean {
  const when = field.when;
  if (!when) return true;
  const up = when.field.startsWith('../');
  const value = up ? parent?.[when.field.slice(3)] : beside[when.field];
  if (when.filled) return !isBlank(value);
  if (when.blank) return isBlank(value);
  return (when.is ?? []).includes(value as ChoiceValue);
}

/** The fields' defaults by name, for a new block. Fields with none are left out. */
export function settingDefaults(
  fields: readonly SettingField[]
): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  for (const field of fields) {
    if ('default' in field && field.default !== undefined) {
      values[field.name] = field.default;
    }
  }
  return values;
}

/** The colours a creator can set, as in SiteColors. */
export const COLOUR_SETTINGS = [
  { name: 'bg', label: 'Page', type: 'colour' },
  { name: 'surface', label: 'Card', type: 'colour' },
  { name: 'surface2', label: 'Second card', type: 'colour' },
  { name: 'border', label: 'Lines', type: 'colour' },
  { name: 'text', label: 'Text', type: 'colour' },
  { name: 'text2', label: 'Quiet text', type: 'colour' },
  { name: 'link', label: 'Links', type: 'colour' },
  { name: 'accent', label: 'Accent', type: 'colour' },
  { name: 'onAccent', label: 'Text on the accent', type: 'colour' },
  { name: 'band', label: 'Band', type: 'colour' },
  { name: 'onBand', label: 'Text on the band', type: 'colour' },
] as const satisfies readonly SettingField[];

/** Words for each ready language, in that language, for the editor's menu. */
export const PAGE_LANGUAGE_LABELS: Readonly<Record<PageLanguage, string>> = {
  en: 'English',
  hi: 'हिन्दी (Hindi)',
  es: 'Español (Spanish)',
  de: 'Deutsch (German)',
  fr: 'Français (French)',
  pt: 'Português (Portuguese)',
};

/**
 * What a creator sets once for the whole page, in SiteTheme, beside the
 * colours (COLOUR_SETTINGS) and ready-made looks. Each name is a key of
 * SiteTheme.
 */
export const PAGE_SETTINGS = [
  {
    name: 'language',
    label: 'Page language',
    type: 'choice',
    options: PAGE_LANGUAGES,
    optionLabels: PAGE_LANGUAGE_LABELS,
    default: 'en',
    help: 'The words sections write themselves, and their numbers and dates, follow it.',
  },
] as const satisfies readonly (SettingField & { name: keyof SiteTheme })[];

/**
 * How the whole page moves (C12), in SiteTheme: how its sections appear when
 * it opens (SiteEntrance) and what links and linked cards do under the
 * pointer (SiteHover). A section can pick its own of each in its look
 * (`motion`, `hover`). Both are always still for visitors who ask for less
 * motion. Each name is a key of SiteTheme.
 */
/** How a sheet or pop-up moves, in words, for the page and each sheet. */
const OVERLAY_MOTION_LABELS = {
  in: 'Slide in',
  'in-out': 'Slide in and out',
  none: 'Stay still',
} as const;

export const PAGE_MOTION_SETTINGS = [
  {
    name: 'entrance',
    label: 'How sections appear',
    type: 'choice',
    options: SITE_ENTRANCES,
    optionLabels: {
      none: 'Already there',
      fade: 'Fade in',
      rise: 'Rise',
      stagger: 'One after another',
    },
    default: 'none',
    help: 'As the page opens, in under a second and a half. A section with its own entrance keeps it. Always still for visitors who ask for less motion.',
  },
  {
    name: 'entranceWhen',
    label: 'When sections appear',
    type: 'choice',
    options: SITE_ENTRANCE_TRIGGERS,
    optionLabels: {
      open: 'As the page opens',
      scroll: 'As each scrolls into view',
    },
    default: 'open',
    help: 'For the page’s entrance and each section’s own. Scrolling into view, sections already on screen are simply there, and so is every section in a browser that can’t play it.',
  },
  {
    name: 'hover',
    label: 'Hover effect',
    type: 'choice',
    options: SITE_HOVERS,
    optionLabels: {
      lift: 'Lift',
      tint: 'Deepen the colour',
      zoom: 'Zoom the picture',
      glow: 'Glow',
      none: 'Stay still',
    },
    default: 'lift',
    help: 'What links and linked cards do on hover and tap. A section can pick its own.',
  },
  {
    name: 'tap',
    label: 'On tap and click',
    type: 'choice',
    options: SITE_TAPS,
    optionLabels: {
      auto: 'As under the pointer',
      press: 'Press down',
      none: 'Stay still',
    },
    default: 'auto',
    help: 'What links and linked cards do when tapped or clicked, so a tap on a phone shows. A section can pick its own. Always still for visitors who ask for less motion.',
  },
  {
    name: 'attention',
    label: 'Catch the eye',
    type: 'choice',
    options: SITE_ATTENTIONS,
    optionLabels: { on: 'On', off: 'Off' },
    default: 'on',
    help: 'Off keeps every section still, even one set to shine or wiggle once, and every live status dot.',
  },
  {
    name: 'sheetMotion',
    label: 'How sheets and pop-ups move',
    type: 'choice',
    options: OVERLAY_MOTIONS,
    optionLabels: OVERLAY_MOTION_LABELS,
    default: 'in',
    help: 'Slide in and out also slides a sheet down, and fades a pop-up, as it closes. A sheet can pick its own. Always still for visitors who ask for less motion.',
  },
] as const satisfies readonly (SettingField & { name: keyof SiteTheme })[];

/**
 * The page's sizing (C18, SiteSizing in sizing.ts), for an app's design
 * panel and its agent tools: content width, space between sections, and an
 * exact roundness for cards and buttons, each in px. None has a default:
 * blank keeps the page as it is (its usual column, its gaps, and the corner
 * and button shapes).
 */
export const PAGE_SIZING_SETTINGS = [
  {
    name: 'width',
    label: 'Content width',
    type: 'number',
    min: MIN_PAGE_WIDTH,
    max: MAX_PAGE_WIDTH,
    step: 4,
    unit: 'px',
    help: 'How wide the page grows on a big screen: about 480 for a narrow link column, 1152 or more for a wide portfolio. Phones always use their whole width. Blank keeps the usual 576, or 1152 beside a profile.',
  },
  {
    name: 'sectionGap',
    label: 'Space between sections',
    type: 'number',
    min: 0,
    max: MAX_SECTION_GAP,
    step: 2,
    unit: 'px',
    help: 'Small for a tight page, large for an airy one. Blank keeps the usual 24, or 16 beside a profile.',
  },
  {
    name: 'radius',
    label: 'Card corners',
    type: 'number',
    min: 0,
    max: MAX_CORNER_RADIUS,
    unit: 'px',
    help: 'Exactly how round cards and tiles are, 0 for square. Replaces the corner shape. A section with its own corners keeps them.',
  },
  {
    name: 'buttonRadius',
    label: 'Button corners',
    type: 'number',
    min: 0,
    max: MAX_CORNER_RADIUS,
    unit: 'px',
    help: 'Exactly how round buttons are, 0 for square. Replaces the button shape; for fully round ends, pick the pill shape instead.',
  },
] as const satisfies readonly (SettingField & { name: keyof SiteTheme })[];

/**
 * The site's own CSS (C19, SiteTheme.customCss, see custom-style.ts), for
 * the last details no setting covers. Scoped to the page, checked, and
 * never scripts or files.
 */
export const PAGE_CUSTOM_STYLE_SETTING = {
  name: 'customCss',
  label: 'Custom style (advanced)',
  type: 'longText',
  kind: 'siteCss',
  maxLength: MAX_SITE_CSS,
  icon: 'code',
  help: 'CSS for the whole site, for what no setting covers, as h2 { letter-spacing: -0.02em }. body or & means the page itself. It reaches only your page, never the editor. Never scripts or files: url(), @import, @font-face and position: fixed are refused. A section’s own custom style wins over this.',
} as const satisfies SettingField & { name: keyof SiteTheme };

/**
 * A footer's own words and links (C13, FooterContent in footer.ts): small
 * links, a copyright line, the creator's credits and whether the line above
 * it shows (ui#316). CreatorFooter takes
 * the same names as props; the app keeps one for the whole site and shows
 * it at the foot of every page, with FOOTER_LAYOUT_SETTING. Each is
 * optional, and a footer with none of them looks as it always has.
 */
export const FOOTER_SETTINGS = [
  {
    name: 'menu',
    label: 'Small links',
    type: 'list',
    itemLabel: 'Link',
    max: MAX_FOOTER_LINKS,
    help: 'Other pages of your site, a handle or an email, in a row at the foot of every page. Up to eight.',
    fields: [
      {
        name: 'label',
        label: 'Words',
        type: 'text',
        maxLength: FOOTER_LINK_LIMIT,
        required: true,
      },
      { name: 'href', label: 'Address', type: 'link', required: true },
    ],
  },
  {
    name: 'copyright',
    label: 'Copyright line',
    type: 'text',
    maxLength: FOOTER_TEXT_LIMIT,
    help: 'Write {year} for this year, as in © {year} Ana Silva. It stays current on its own.',
  },
  {
    name: 'credits',
    label: 'Credits',
    type: 'text',
    maxLength: FOOTER_TEXT_LIMIT,
    help: 'Thanks or credits of your own, such as Photos by Ana. “Made with Levuche” stays beside them.',
  },
  {
    name: 'divider',
    label: 'Line above',
    type: 'toggle',
    default: true,
    help: 'A thin line between your page and its footer. Turn it off and the page runs into the footer. Your policy links stay either way.',
  },
] as const satisfies readonly (SettingField & { name: keyof FooterContent })[];

/**
 * How the site's footer is laid out (FooterLayout), for the app's footer
 * settings beside FOOTER_SETTINGS. A footer placed as a section uses its
 * look's alignment instead.
 */
export const FOOTER_LAYOUT_SETTING = {
  name: 'layout',
  label: 'Layout',
  type: 'choice',
  options: FOOTER_LAYOUTS,
  optionLabels: {
    spread: 'Spread across',
    center: 'In the middle',
  },
  default: 'spread',
} as const satisfies SettingField & { name: keyof FooterContent };

/** How big a grain pattern's specks are (ui#368). */
const GRAIN_SIZE_FIELD = {
  name: 'grainSize',
  label: 'Grain size',
  type: 'number',
  min: MIN_GRAIN_SIZE,
  max: MAX_GRAIN_SIZE,
  step: 10,
  unit: 'px',
  default: DEFAULT_GRAIN_SIZE,
  help: 'Bigger is coarser. Grain has dark and light specks, so it shows on any colour.',
  when: { field: 'pattern', is: ['grain'] },
} as const satisfies SettingField;

/** A slow drift for a glow or pattern (ui#321), and its speed. */
const driftFields = (when: SettingField['when'], help: string) =>
  [
    {
      name: 'drift',
      label: 'Drift',
      type: 'choice',
      options: DRIFT_WAYS,
      optionLabels: {
        up: 'Up',
        down: 'Down',
        start: 'Toward the start',
        end: 'Toward the end',
      },
      help,
      when,
    },
    {
      name: 'driftSpeed',
      label: 'Drift speed',
      type: 'choice',
      options: DRIFT_SPEEDS,
      optionLabels: { slow: 'Slow', slower: 'Slower', slowest: 'Slowest' },
      default: 'slow',
      when: { field: 'drift', filled: true },
    },
  ] as const satisfies readonly SettingField[];

const DRIFT_HELP =
  'Keeps moving slowly, with a button to pause it. Still if left empty, and always still for visitors who ask for less motion.';

/**
 * Several backgrounds in layers (C10, LayeredBackground in background.ts):
 * glows, a pattern, a gradient and a picture, the first at the front. Part
 * of a section's background, and of the page's (SiteTheme.background), so
 * the app can offer the same list for both.
 */
export const BACKGROUND_LAYERS_SETTING = {
  name: 'layers',
  label: 'Layers',
  type: 'list',
  itemLabel: 'Layer',
  max: MAX_LAYERS,
  help: 'The first is at the front. Up to six, with one picture.',
  when: { field: 'type', is: ['layers'] },
  fields: [
    {
      name: 'type',
      label: 'Kind',
      type: 'choice',
      options: LAYER_TYPES,
      optionLabels: {
        glow: 'Glow',
        pattern: 'Pattern',
        gradient: 'Gradient',
        image: 'Picture',
      },
      required: true,
      control: 'tiles',
    },
    {
      name: 'corner',
      label: 'Where it glows',
      type: 'choice',
      options: GLOW_PLACES,
      optionLabels: {
        'top-start': 'Top, start corner',
        top: 'Top',
        'top-end': 'Top, end corner',
        start: 'Start edge',
        end: 'End edge',
        'bottom-start': 'Bottom, start corner',
        bottom: 'Bottom',
        'bottom-end': 'Bottom, end corner',
        center: 'Centre',
      },
      default: 'top',
      when: { field: 'type', is: ['glow'] },
    },
    {
      name: 'size',
      label: 'Glow size',
      type: 'number',
      min: MIN_GLOW_SIZE,
      max: MAX_GLOW_SIZE,
      step: 10,
      unit: '%',
      default: DEFAULT_GLOW_SIZE,
      help: 'How far it reaches, as a share of the width.',
      when: { field: 'type', is: ['glow'] },
    },
    {
      name: 'pattern',
      label: 'Pattern',
      type: 'choice',
      options: BACKGROUND_PATTERNS,
      optionLabels: {
        lines: 'Lines',
        rings: 'Rings',
        dots: 'Dots',
        grid: 'Grid',
        waves: 'Waves',
        stars: 'Stars',
        grain: 'Grain',
      },
      when: { field: 'type', is: ['pattern'] },
      control: 'tiles',
    },
    {
      name: 'color',
      label: 'Colour',
      type: 'choice',
      options: BACKGROUND_INKS,
      optionLabels: {
        text: 'Text',
        text2: 'Quiet text',
        accent: 'Accent',
        band: 'Band',
        border: 'Lines',
        link: 'Links',
      },
      help: 'One of the page’s colours. The accent if left empty.',
      when: { field: 'type', is: ['glow', 'pattern'] },
    },
    {
      name: 'ownColor',
      label: 'Your own colour',
      type: 'colour',
      help: 'Used in place of the page’s colour. Kept as faint as one.',
      when: { field: 'type', is: ['glow', 'pattern'] },
    },
    {
      name: 'opacity',
      label: 'Pattern strength',
      type: 'number',
      min: 1,
      max: MAX_PATTERN_OPACITY,
      unit: '%',
      default: DEFAULT_PATTERN_OPACITY,
      when: { field: 'type', is: ['pattern'] },
    },
    {
      name: 'move',
      label: 'Twinkle',
      type: 'toggle',
      default: false,
      help: 'Stars twinkle as the page opens, in under five seconds. Always still for visitors who ask for less motion.',
      when: { field: 'pattern', is: ['stars'] },
    },
    GRAIN_SIZE_FIELD,
    ...driftFields(
      { field: 'type', is: ['glow', 'pattern'] },
      `${DRIFT_HELP} Lines, rings and stars stay still.`
    ),
    {
      name: 'stops',
      label: 'Gradient colours',
      type: 'choice',
      options: BACKGROUND_FILLS,
      optionLabels: {
        bg: 'Page',
        surface: 'Card',
        surface2: 'Quiet card',
        border: 'Lines',
        accent: 'Accent',
        band: 'Band',
      },
      multiple: true,
      help: 'Two or three. It covers the layers behind it.',
      when: { field: 'type', is: ['gradient'] },
      control: 'chips',
    },
    {
      name: 'angle',
      label: 'Gradient angle',
      type: 'number',
      min: 0,
      max: 360,
      step: 15,
      unit: '°',
      default: DEFAULT_ANGLE,
      when: { field: 'type', is: ['gradient'] },
    },
    {
      name: 'strength',
      label: 'Strength',
      type: 'number',
      min: 1,
      max: 100,
      unit: '%',
      help: 'A glow: up to 40, 24 if left empty. A gradient: 10 to 100, 100 if left empty. Softer keeps the words readable.',
      when: { field: 'type', is: ['glow', 'gradient'] },
    },
    {
      name: 'src',
      label: 'Picture',
      type: 'picture',
      when: { field: 'type', is: ['image'] },
    },
    {
      name: 'position',
      label: 'Keep in view',
      type: 'choice',
      options: BACKGROUND_POSITIONS,
      optionLabels: {
        center: 'Middle',
        top: 'Top',
        bottom: 'Bottom',
        left: 'Left',
        right: 'Right',
      },
      default: 'center',
      help: 'A point set by tapping the picture wins over this.',
      when: { field: 'type', is: ['image'] },
    },
    {
      name: 'dim',
      label: 'Layer over the picture',
      type: 'number',
      min: MIN_COVER,
      max: 100,
      unit: '%',
      default: DEFAULT_DIM,
      help: '0 shows the photo as it is. Stronger keeps the words readable.',
      when: { field: 'type', is: ['image'] },
    },
    {
      name: 'fade',
      label: 'Fade from',
      type: 'choice',
      options: PICTURE_SIDES,
      optionLabels: {
        top: 'Top',
        bottom: 'Bottom',
        left: 'Left',
        right: 'Right',
      },
      help: 'The layer is strongest on this side, so put the words there. Even all over if left empty.',
      when: { field: 'type', is: ['image'] },
    },
    {
      name: 'fadeStrength',
      label: 'Layer at that side',
      type: 'number',
      min: MIN_COVER,
      max: 100,
      unit: '%',
      default: DEFAULT_FADE_STRENGTH,
      when: { field: 'fade', is: PICTURE_SIDES },
    },
  ],
} as const satisfies SettingField;

/**
 * A card's own fill, colour and shadow (C1, see surface.ts). Part of the look
 * every section shares, and of each item in a collection.
 */
export const SURFACE_SETTING = {
  name: 'surface',
  label: 'Card style',
  type: 'group',
  help: 'Its own fill, colour and shadow, so it stands out. Words stay readable.',
  icon: 'colour',
  panel: 'style',
  fields: [
    {
      name: 'fill',
      label: 'Fill',
      type: 'choice',
      options: SURFACE_FILLS,
      optionLabels: {
        solid: 'Solid',
        gradient: 'Gradient',
        soft: 'Soft tint',
        outline: 'Outline',
        glass: 'Glass',
      },
      required: true,
      control: 'tiles',
    },
    {
      name: 'color',
      label: 'Colour',
      type: 'colour',
      help: 'Takes the place of the page’s accent here. Left empty, the accent.',
    },
    {
      name: 'color2',
      label: 'Gradient end colour',
      type: 'colour',
      help: 'Needs a colour above. Left empty, a deeper shade of it.',
      when: { field: 'fill', is: ['gradient'] },
    },
    {
      name: 'darkColor',
      label: 'Colour in dark mode',
      type: 'colour',
      help: 'On a page that follows the visitor’s device, when it’s set to dark. Needs a colour above. Left empty, the same colour.',
    },
    {
      name: 'darkColor2',
      label: 'Gradient end in dark mode',
      type: 'colour',
      help: 'Needs a dark mode colour above. Left empty, a deeper shade of it.',
      when: { field: 'fill', is: ['gradient'] },
    },
    {
      name: 'angle',
      label: 'Gradient angle',
      type: 'number',
      min: 0,
      max: 360,
      step: 15,
      unit: '°',
      default: DEFAULT_SURFACE_ANGLE,
      when: { field: 'fill', is: ['gradient'] },
    },
    {
      name: 'ink',
      label: 'Words',
      type: 'choice',
      options: SURFACE_INKS,
      optionLabels: {
        auto: 'Whichever reads best',
        light: 'Light',
        dark: 'Dark',
      },
      default: 'auto',
      help: 'The colour is made a little deeper or lighter if needed, so the words can be read, unless you use your colours exactly.',
      when: { field: 'fill', is: ['solid', 'gradient'] },
      control: 'segments',
    },
    {
      name: 'shadow',
      label: 'Shadow in this colour',
      type: 'choice',
      options: SURFACE_SHADOWS,
      optionLabels: { none: 'None', sm: 'Small', md: 'Medium', lg: 'Large' },
      help: 'Left unset, the section’s own shadow.',
      control: 'tiles',
    },
    {
      name: 'exact',
      label: 'Use my colours exactly',
      type: 'toggle',
      default: false,
      help: 'Off, the colours are made a little deeper or lighter so the words can be read. On, they’re drawn as picked, and Levuche says if the words are hard to read.',
      when: { field: 'fill', is: ['solid', 'gradient'] },
    },
    {
      name: 'line',
      label: 'Top line',
      type: 'colour',
      help: 'A thin line along the top edge, as a highlight. Left empty, none.',
    },
    {
      name: 'lineWidth',
      label: 'Top line width',
      type: 'number',
      min: SURFACE_LIMITS.lineWidth.min,
      max: SURFACE_LIMITS.lineWidth.max,
      step: 1,
      unit: 'px',
      default: 1,
    },
    {
      name: 'shadowColor',
      label: 'Own shadow colour',
      type: 'colour',
      help: 'Your own shadow, in place of the sizes above. Left empty, none.',
    },
    {
      name: 'shadowOpacity',
      label: 'Shadow strength',
      type: 'number',
      min: SURFACE_LIMITS.shadowOpacity.min,
      max: SURFACE_LIMITS.shadowOpacity.max,
      step: 1,
      unit: '%',
      default: 100,
      control: 'slider',
    },
    {
      name: 'shadowBlur',
      label: 'Shadow blur',
      type: 'number',
      min: SURFACE_LIMITS.shadowBlur.min,
      max: SURFACE_LIMITS.shadowBlur.max,
      step: 1,
      unit: 'px',
      default: 0,
      control: 'slider',
    },
    {
      name: 'shadowX',
      label: 'Shadow across',
      type: 'number',
      min: SURFACE_LIMITS.shadowX.min,
      max: SURFACE_LIMITS.shadowX.max,
      step: 1,
      unit: 'px',
      default: 0,
      control: 'slider',
    },
    {
      name: 'shadowY',
      label: 'Shadow down',
      type: 'number',
      min: SURFACE_LIMITS.shadowY.min,
      max: SURFACE_LIMITS.shadowY.max,
      step: 1,
      unit: 'px',
      default: 0,
      control: 'slider',
    },
    {
      name: 'radius',
      label: 'Corners',
      type: 'number',
      min: SURFACE_LIMITS.radius.min,
      max: SURFACE_LIMITS.radius.max,
      step: 1,
      unit: 'px',
      control: 'slider',
      help: 'In px, over the section’s corners. Left unset, as the section has them.',
    },
    {
      name: 'padding',
      label: 'Space inside',
      type: 'number',
      min: SURFACE_LIMITS.padding.min,
      max: SURFACE_LIMITS.padding.max,
      step: 1,
      unit: 'px',
      control: 'slider',
      help: 'In px, between the edge and what’s inside. Left unset, as the section’s size has it.',
    },
  ],
} as const satisfies SettingField;

/**
 * A short label such as New or Sold out (C3, see badge.ts). Part of the look
 * every section shares (as `tag`), and of each item in a collection.
 */
export const TAG_SETTING = {
  name: 'tag',
  label: 'Badge',
  type: 'group',
  help: 'A short label such as New, Most popular or Sold out.',
  icon: 'tag',
  panel: 'style',
  fields: [
    {
      name: 'text',
      label: 'Words',
      type: 'text',
      maxLength: TEXT_LIMITS.label,
      required: true,
      help: 'Keep it to a word or two.',
    },
    {
      name: 'color',
      label: 'Colour',
      type: 'colour',
      help: 'Left empty, the page’s button colour.',
    },
    {
      name: 'darkColor',
      label: 'Colour in dark mode',
      type: 'colour',
      help: 'On a page that follows the visitor’s device, when it’s set to dark. Needs a colour above. Left empty, the same colour.',
    },
    {
      name: 'style',
      label: 'Style',
      type: 'choice',
      options: BADGE_STYLES,
      optionLabels: {
        solid: 'Filled',
        soft: 'Soft tint',
        outline: 'Outline',
      },
      default: 'solid',
      help: 'A filled badge is made a little deeper or lighter if needed, so its words can be read.',
      control: 'tiles',
    },
    {
      name: 'place',
      label: 'Where',
      type: 'choice',
      options: BADGE_PLACES,
      optionLabels: {
        above: 'Above the content',
        inside: 'Inside a corner',
        edge: 'On the edge',
      },
      default: 'above',
      help: 'On the edge, it sits partly outside the section, like a sticker.',
      control: 'segments',
    },
    {
      name: 'corner',
      label: 'Corner or edge',
      type: 'choice',
      options: PLACE_ANCHORS,
      optionLabels: {
        'top-start': 'Top, start corner',
        top: 'Top, middle',
        'top-end': 'Top, end corner',
        start: 'Start side, middle',
        end: 'End side, middle',
        'bottom-start': 'Bottom, start corner',
        bottom: 'Bottom, middle',
        'bottom-end': 'Bottom, end corner',
      },
      default: 'top-end',
      help: 'Start is the side the words begin on: the left in English.',
      when: { field: 'place', is: ['inside', 'edge'] },
      control: 'tiles',
    },
    {
      name: 'tilt',
      label: 'Tilt',
      type: 'number',
      min: -MAX_BADGE_TILT,
      max: MAX_BADGE_TILT,
      step: 1,
      unit: '°',
      default: 0,
      help: 'A slight lean. Below 0 leans back, above 0 leans forward.',
      control: 'slider',
    },
    {
      name: 'line',
      label: 'Line colour',
      type: 'colour',
      help: 'A line around the badge. Left empty with a line width, the badge’s own colour.',
    },
    {
      name: 'lineWidth',
      label: 'Line width',
      type: 'number',
      min: BADGE_LIMITS.lineWidth.min,
      max: BADGE_LIMITS.lineWidth.max,
      step: 0.5,
      unit: 'px',
    },
    {
      name: 'size',
      label: 'Text size',
      type: 'number',
      min: BADGE_LIMITS.size.min,
      max: BADGE_LIMITS.size.max,
      step: 1,
      unit: 'px',
      help: 'Blank keeps the usual 12.',
    },
    {
      name: 'spacing',
      label: 'Letter spacing',
      type: 'number',
      min: BADGE_LIMITS.spacing.min,
      max: BADGE_LIMITS.spacing.max,
      step: 0.1,
      unit: 'px',
    },
    {
      name: 'caps',
      label: 'All capitals',
      type: 'toggle',
    },
    {
      name: 'x',
      label: 'Move across',
      type: 'number',
      min: BADGE_LIMITS.offset.min,
      max: BADGE_LIMITS.offset.max,
      step: 1,
      unit: 'px',
      help: 'Above 0 moves it towards the end side: the right in English.',
    },
    {
      name: 'y',
      label: 'Move down',
      type: 'number',
      min: BADGE_LIMITS.offset.min,
      max: BADGE_LIMITS.offset.max,
      step: 1,
      unit: 'px',
      help: 'Below 0 moves it up.',
    },
    {
      name: 'until',
      label: 'Hide after',
      type: 'dateTime',
      help: 'It hides itself after this. A date alone keeps it up all that day (UTC).',
      icon: 'clock',
    },
  ],
} as const satisfies SettingField;

const STATUS_STATE_LABELS = {
  online: 'Online',
  open: 'Open now',
  busy: 'Busy',
  live: 'Live now',
  away: 'Away',
  closed: 'Closed',
} as const;

/**
 * A live status such as Online or Open now (C9, see status.ts), set by hand
 * or from a week of opening hours. Part of the look every section shares
 * (as `presence`): on the section's picture, or in a corner of the card.
 */
export const STATUS_SETTING = {
  name: 'presence',
  label: 'Live status',
  type: 'group',
  help: 'A dot or a short label such as Online, Busy, Live now or Open now.',
  icon: 'clock',
  panel: 'style',
  fields: [
    {
      name: 'source',
      label: 'Set by',
      type: 'choice',
      options: STATUS_SOURCES,
      optionLabels: { manual: 'Hand', hours: 'Opening hours' },
      default: 'manual',
      help: 'With opening hours, it changes by itself when they open and close.',
      control: 'segments',
    },
    {
      name: 'state',
      label: 'Status',
      type: 'choice',
      options: STATUS_STATES,
      optionLabels: STATUS_STATE_LABELS,
      default: 'online',
      required: true,
      help: 'With opening hours, the status while they’re open. Each one has its own shape and colour.',
      control: 'tiles',
    },
    {
      name: 'label',
      label: 'Words',
      type: 'text',
      maxLength: TEXT_LIMITS.label,
      help: 'As "Available for calls". Left empty, the status’s own words, in the page’s language.',
    },
    {
      name: 'color',
      label: 'Colour',
      type: 'colour',
      help: 'Left empty, the status’s own colour.',
    },
    {
      name: 'hours',
      label: 'Opening hours',
      type: 'list',
      max: MAX_STATUS_HOURS,
      itemLabel: 'Hours',
      icon: 'clock',
      help: 'Add a line for each set of days with different hours.',
      when: { field: 'source', is: ['hours'] },
      fields: [
        {
          name: 'from',
          label: 'From',
          type: 'text',
          maxLength: TEXT_LIMITS.label,
          required: true,
          help: '24-hour, as "09:00".',
        },
        {
          name: 'to',
          label: 'Until',
          type: 'text',
          maxLength: TEXT_LIMITS.label,
          required: true,
          help: '24-hour, as "17:30". Earlier than From runs past midnight.',
        },
        {
          name: 'days',
          label: 'Days',
          type: 'choice',
          options: LOCAL_TIME_DAYS,
          optionLabels: {
            mon: 'Monday',
            tue: 'Tuesday',
            wed: 'Wednesday',
            thu: 'Thursday',
            fri: 'Friday',
            sat: 'Saturday',
            sun: 'Sunday',
          },
          multiple: true,
          default: ['mon', 'tue', 'wed', 'thu', 'fri'],
          help: 'The days these hours start on.',
        },
      ],
    },
    {
      name: 'zone',
      label: 'Time zone',
      type: 'text',
      maxLength: TEXT_LIMITS.name,
      kind: 'timeZone',
      help: 'The time zone the hours are in, as "Europe/London". Left empty, UTC.',
      when: { field: 'source', is: ['hours'] },
    },
    {
      name: 'offState',
      label: 'Outside the hours',
      type: 'choice',
      options: STATUS_OFF_STATES,
      optionLabels: { ...STATUS_STATE_LABELS, none: 'Show nothing' },
      default: 'closed',
      when: { field: 'source', is: ['hours'] },
      control: 'tiles',
    },
    {
      name: 'offLabel',
      label: 'Words outside the hours',
      type: 'text',
      maxLength: TEXT_LIMITS.label,
      help: 'As "Back Monday". Left empty, the status’s own words.',
      when: { field: 'source', is: ['hours'] },
    },
    {
      name: 'offColor',
      label: 'Colour outside the hours',
      type: 'colour',
      help: 'Left empty, the status’s own colour.',
      when: { field: 'source', is: ['hours'] },
    },
    {
      name: 'style',
      label: 'Style',
      type: 'choice',
      options: STATUS_STYLES,
      optionLabels: { dot: 'Dot', pill: 'Dot and words' },
      default: 'dot',
      help: 'A dot’s words are read out by screen readers and shown on hover.',
      control: 'segments',
    },
    {
      name: 'ring',
      label: 'Ring',
      type: 'choice',
      options: STATUS_RINGS,
      optionLabels: { card: 'Card colour', color: 'Own colour', none: 'None' },
      default: 'card',
      help: 'The thin ring around a dot, so it stands apart from the picture. Its shape still tells the status apart without it.',
      control: 'segments',
    },
    {
      name: 'ringColor',
      label: 'Ring colour',
      type: 'colour',
      help: 'As the border around your picture.',
      when: { field: 'ring', is: ['color'] },
    },
    {
      name: 'ringWidth',
      label: 'Ring width',
      type: 'number',
      min: 0,
      max: MAX_STATUS_RING,
      step: 1,
      unit: 'px',
      help: 'Left empty, 2px. No ring takes none.',
    },
    {
      name: 'pulse',
      label: 'Pulse',
      type: 'choice',
      options: STATUS_PULSES,
      optionLabels: {
        auto: 'As the status',
        none: 'None',
        few: 'A few times',
      },
      default: 'auto',
      help: 'As the status, only Live now pulses. A few times, any status does, then rests. Always still for visitors who ask for less motion.',
      control: 'segments',
    },
    {
      name: 'on',
      label: 'On',
      type: 'choice',
      options: STATUS_TARGETS,
      optionLabels: { picture: 'The picture', card: 'The card' },
      default: 'picture',
      help: 'The profile photo or the photo beside the words. A section with no picture shows it on the card.',
      control: 'segments',
    },
    {
      name: 'corner',
      label: 'Corner or edge',
      type: 'choice',
      options: PLACE_ANCHORS,
      optionLabels: {
        'top-start': 'Top, start corner',
        top: 'Top, middle',
        'top-end': 'Top, end corner',
        start: 'Start side, middle',
        end: 'End side, middle',
        'bottom-start': 'Bottom, start corner',
        bottom: 'Bottom, middle',
        'bottom-end': 'Bottom, end corner',
      },
      help: 'Left unset, the bottom end corner of a picture or the top end corner of a card. Start is the left in English.',
      control: 'tiles',
    },
    {
      name: 'overlap',
      label: 'How it sits',
      type: 'choice',
      options: PLACE_OVERLAPS,
      optionLabels: { inside: 'Inside the edge', edge: 'Across the edge' },
      default: 'inside',
      control: 'segments',
    },
  ],
} as const satisfies SettingField;

/**
 * The look every block shares (BlockLook), described once. Every block's
 * panel gets these after its own settings. Defaults are the look's own; a
 * block may start from another tone or alignment.
 */
export const LOOK_SETTINGS = [
  {
    name: 'tone',
    label: 'Colours',
    type: 'choice',
    options: BLOCK_TONES,
    optionLabels: {
      surface: 'Card',
      muted: 'Quiet card',
      accent: 'Accent',
      band: 'Band',
      notice: 'Notice',
      outline: 'Outlined card',
      plain: 'On the page',
      inset: 'Pressed in',
    },
    default: 'surface',
    icon: 'colour',
    panel: 'style',
    control: 'swatches',
  },
  {
    name: 'size',
    label: 'Size',
    type: 'choice',
    options: BLOCK_SCALES,
    optionLabels: { sm: 'Small', md: 'Medium', lg: 'Large' },
    default: 'md',
    icon: 'size',
    panel: 'style',
    control: 'segments',
  },
  {
    name: 'radius',
    label: 'Corners',
    type: 'choice',
    options: BLOCK_RADII,
    optionLabels: {
      theme: 'As the page',
      none: 'Square',
      sm: 'Slightly round',
      md: 'Round',
      lg: 'Very round',
      full: 'Fully round',
    },
    default: 'theme',
    panel: 'style',
    control: 'tiles',
  },
  {
    name: 'align',
    label: 'Alignment',
    type: 'choice',
    options: BLOCK_ALIGNS,
    optionLabels: { start: 'Start', center: 'Centre', end: 'End' },
    icon: 'layout',
    panel: 'style',
    control: 'tiles',
    optionIcons: {
      start: 'align-start',
      center: 'align-center',
      end: 'align-end',
    },
  },
  {
    name: 'shadow',
    label: 'Shadow',
    type: 'choice',
    options: BLOCK_SHADOWS,
    optionLabels: { none: 'None', sm: 'Small', md: 'Medium', lg: 'Large' },
    help: 'Left unset, the page’s card style decides.',
    panel: 'style',
    control: 'tiles',
  },
  {
    name: 'background',
    label: 'Background',
    type: 'group',
    help: 'A gradient, pattern, picture or short video in the page’s colours, behind the words, or several in layers with glows.',
    icon: 'picture',
    panel: 'style',
    fields: [
      {
        name: 'type',
        label: 'Kind',
        type: 'choice',
        options: BACKGROUND_TYPES,
        optionLabels: {
          gradient: 'Gradient',
          pattern: 'Pattern',
          image: 'Picture',
          layers: 'Layers',
          video: 'Video',
        },
        required: true,
        control: 'tiles',
      },
      {
        name: 'stops',
        label: 'Gradient colours',
        type: 'choice',
        options: BACKGROUND_FILLS,
        optionLabels: {
          bg: 'Page',
          surface: 'Card',
          surface2: 'Quiet card',
          border: 'Lines',
          accent: 'Accent',
          band: 'Band',
        },
        multiple: true,
        help: 'Two or three.',
        when: { field: 'type', is: ['gradient'] },
        control: 'chips',
      },
      {
        name: 'angle',
        label: 'Gradient angle',
        type: 'number',
        min: 0,
        max: 360,
        step: 15,
        unit: '°',
        default: DEFAULT_ANGLE,
        when: { field: 'type', is: ['gradient'] },
      },
      {
        name: 'move',
        label: 'Move gently',
        type: 'toggle',
        default: false,
        help: 'A gradient drifts across once and stars twinkle, in under five seconds. Always still for visitors who ask for less motion.',
        when: { field: 'type', is: ['gradient', 'pattern'] },
      },
      {
        name: 'strength',
        label: 'Gradient strength',
        type: 'number',
        min: MIN_GRADIENT_STRENGTH,
        max: 100,
        unit: '%',
        default: 100,
        help: 'Softer keeps the words readable on a strong colour.',
        when: { field: 'type', is: ['gradient'] },
      },
      {
        name: 'pattern',
        label: 'Pattern',
        type: 'choice',
        options: BACKGROUND_PATTERNS,
        optionLabels: {
          lines: 'Lines',
          rings: 'Rings',
          dots: 'Dots',
          grid: 'Grid',
          waves: 'Waves',
          stars: 'Stars',
          grain: 'Grain',
        },
        when: { field: 'type', is: ['pattern'] },
        control: 'tiles',
      },
      {
        name: 'color',
        label: 'Pattern colour',
        type: 'choice',
        options: BACKGROUND_INKS,
        optionLabels: {
          text: 'Text',
          text2: 'Quiet text',
          accent: 'Accent',
          band: 'Band',
          border: 'Lines',
          link: 'Links',
        },
        when: { field: 'type', is: ['pattern'] },
      },
      {
        name: 'opacity',
        label: 'Pattern strength',
        type: 'number',
        min: 1,
        max: MAX_PATTERN_OPACITY,
        unit: '%',
        default: DEFAULT_PATTERN_OPACITY,
        when: { field: 'type', is: ['pattern'] },
      },
      GRAIN_SIZE_FIELD,
      ...driftFields({ field: 'pattern', is: DRIFT_PATTERNS }, DRIFT_HELP),
      {
        name: 'video',
        label: 'Video',
        type: 'link',
        help: 'An MP4 or WebM clip, up to 15 seconds and 8 MB. It plays without sound, round and round, with a button to pause it.',
        when: { field: 'type', is: ['video'] },
      },
      {
        name: 'src',
        label: 'Picture',
        type: 'picture',
        help: 'For a video, the still picture shown first, and in its place for visitors who ask for less motion or to save data.',
        when: { field: 'type', is: ['image', 'video'] },
      },
      {
        name: 'position',
        label: 'Keep in view',
        type: 'choice',
        options: BACKGROUND_POSITIONS,
        optionLabels: {
          center: 'Middle',
          top: 'Top',
          bottom: 'Bottom',
          left: 'Left',
          right: 'Right',
        },
        default: 'center',
        help: 'A point set by tapping the picture wins over this.',
        when: { field: 'type', is: ['image', 'video'] },
      },
      {
        name: 'dim',
        label: 'Layer over the picture',
        type: 'number',
        min: MIN_COVER,
        max: 100,
        unit: '%',
        default: DEFAULT_DIM,
        help: '0 shows the photo as it is. Stronger keeps the words readable.',
        when: { field: 'type', is: ['image', 'video'] },
      },
      {
        name: 'fade',
        label: 'Fade from',
        type: 'choice',
        options: PICTURE_SIDES,
        optionLabels: {
          top: 'Top',
          bottom: 'Bottom',
          left: 'Left',
          right: 'Right',
        },
        help: 'The layer is strongest on this side, so put the words there. Even all over if left empty.',
        when: { field: 'type', is: ['image', 'video'] },
      },
      {
        name: 'fadeStrength',
        label: 'Layer at that side',
        type: 'number',
        min: MIN_COVER,
        max: 100,
        unit: '%',
        default: DEFAULT_FADE_STRENGTH,
        when: { field: 'fade', is: PICTURE_SIDES },
      },
      {
        name: 'blur',
        label: 'Blur',
        type: 'number',
        min: 0,
        max: MAX_BLUR,
        unit: 'px',
        default: 0,
        help: 'Softens the picture behind the words.',
        when: { field: 'type', is: ['image', 'video'] },
      },
      BACKGROUND_LAYERS_SETTING,
    ],
  },
  SURFACE_SETTING,
  TAG_SETTING,
  STATUS_SETTING,
  {
    name: 'motion',
    label: 'When it appears',
    type: 'choice',
    options: BLOCK_MOTIONS,
    optionLabels: {
      none: 'As the page',
      fade: 'Fade in',
      rise: 'Rise',
      scale: 'Grow',
      still: 'Already there',
    },
    default: 'none',
    help: 'Left as the page, the section appears as the page’s sections do. Already there keeps it still whatever the page does. Always still for visitors who ask for less motion.',
    panel: 'style',
  },
  {
    name: 'itemEntrance',
    label: 'How its items appear',
    type: 'choice',
    options: BLOCK_ITEM_ENTRANCES,
    optionLabels: {
      together: 'Together',
      'one-by-one': 'One after another',
    },
    default: 'together',
    help: 'In a list of links or cards, the items can come in one after another, all in place within about a second. Always still for visitors who ask for less motion.',
    panel: 'style',
  },
  {
    name: 'effect',
    label: 'Gentle movement',
    type: 'choice',
    options: BLOCK_EFFECTS,
    optionLabels: {
      none: 'None',
      float: 'Float',
      pulse: 'Pulse',
      shimmer: 'Shimmer',
      tilt: 'Lean towards the pointer',
    },
    default: 'none',
    help: 'A short loop once the section is on the page. Always still for visitors who ask for less motion.',
    icon: 'eye',
    panel: 'style',
  },
  {
    name: 'attention',
    label: 'Catch the eye',
    type: 'group',
    help: 'A shine or a wiggle that plays a few times as the section comes into view, then stays still. One section per page: picking it here takes it off any other. It takes the place of the gentle movement. Always still for visitors who ask for less motion.',
    icon: 'eye',
    panel: 'style',
    fields: [
      {
        name: 'effect',
        label: 'Effect',
        type: 'choice',
        options: ATTENTION_EFFECTS,
        optionLabels: { none: 'None', shine: 'Shine across', wiggle: 'Wiggle' },
        default: 'none',
      },
      {
        name: 'plays',
        label: 'Times it plays',
        type: 'number',
        min: 1,
        max: MAX_ATTENTION_PLAYS,
        step: 1,
        default: DEFAULT_ATTENTION_PLAYS,
        when: { field: 'effect', is: ['shine', 'wiggle'] },
      },
    ],
  },
  {
    name: 'hover',
    label: 'Hover effect',
    type: 'choice',
    options: SITE_HOVERS,
    optionLabels: {
      lift: 'Lift',
      tint: 'Deepen the colour',
      zoom: 'Zoom the picture',
      glow: 'Glow',
      none: 'Stay still',
    },
    help: 'What its links do on hover and tap. Left unset, the page’s hover.',
    icon: 'eye',
    panel: 'style',
  },
  {
    name: 'cardHover',
    label: 'Its card under the pointer',
    type: 'choice',
    options: SITE_HOVERS,
    optionLabels: {
      lift: 'Lift',
      tint: 'Deepen the colour',
      zoom: 'Zoom the picture',
      glow: 'Glow',
      none: 'Stay still',
    },
    help: 'Its linked card. Left unset, as the section’s.',
    icon: 'eye',
    panel: 'style',
  },
  {
    name: 'buttonHover',
    label: 'Its buttons under the pointer',
    type: 'choice',
    options: SITE_HOVERS,
    optionLabels: {
      lift: 'Lift',
      tint: 'Deepen the colour',
      zoom: 'Zoom the picture',
      glow: 'Glow',
      none: 'Stay still',
    },
    help: 'Its buttons. Left unset, they keep their own look.',
    icon: 'eye',
    panel: 'style',
  },
  {
    name: 'rowHover',
    label: 'Its rows under the pointer',
    type: 'choice',
    options: SITE_HOVERS,
    optionLabels: {
      lift: 'Lift',
      tint: 'Deepen the colour',
      zoom: 'Zoom the picture',
      glow: 'Glow',
      none: 'Stay still',
    },
    help: 'The rows of its list. Left unset, as the section’s.',
    icon: 'eye',
    panel: 'style',
  },
  {
    name: 'tap',
    label: 'On tap and click',
    type: 'choice',
    options: SITE_TAPS,
    optionLabels: {
      auto: 'As the page',
      press: 'Press down',
      none: 'Stay still',
    },
    help: 'What its links, card and chosen buttons do when tapped or clicked. Always still for visitors who ask for less motion.',
    icon: 'eye',
    panel: 'style',
  },
  {
    name: 'colors',
    label: 'Own colours',
    type: 'group',
    fields: COLOUR_SETTINGS,
    help: 'Over the page’s colours, for this section only.',
    panel: 'style',
  },
  {
    name: 'darkColors',
    label: 'Own colours in dark mode',
    type: 'group',
    fields: COLOUR_SETTINGS,
    help: 'On a page that follows the visitor’s device, the colours this section uses when the device is dark. Left empty, its own colours above, or the page’s dark ones.',
    panel: 'style',
  },
  {
    name: 'font',
    label: 'Own font',
    type: 'text',
    maxLength: TEXT_LIMITS.title,
    help: 'A font list, as "\'Sora\', sans-serif". Left empty, the page’s font.',
    panel: 'style',
  },
  {
    name: 'headingFont',
    label: 'Own heading font',
    type: 'text',
    maxLength: TEXT_LIMITS.title,
    help: 'A font list for this section’s headings, as "\'Inter Tight\', sans-serif". Left empty, its own font or the page’s heading font.',
    panel: 'style',
  },
  {
    name: 'textStyles',
    label: 'Own text styles',
    type: 'group',
    fields: SECTION_TEXT_STYLE_GROUPS,
    help: 'For each kind of words in this section (its titles, the lines under them, paragraphs, labels…), one of the page’s text styles and any change over it: font, size, weight, spacing, line height, case, italic or colour. Left empty, the page’s styles. blockTextParts says which kinds a section draws.',
    panel: 'style',
  },
  {
    name: 'highlightColor',
    label: 'Colour of words set apart',
    type: 'colour',
    help: 'For the words set apart in this section’s title or text, as #DC6530. Small words draw it a little deeper or lighter where they need that to be read. Left empty, the page’s colour for them, or the words’ own on a card with its own fill.',
    panel: 'style',
  },
  {
    name: 'overlay',
    label: 'Show in a pop-up',
    type: 'text',
    maxLength: TEXT_LIMITS.name,
    help: 'A name, as "guides": the section then shows only in the sheet or pop-up a link to #guides opens. Left empty, it shows on the page.',
    icon: 'link',
    panel: 'more',
  },
  {
    name: 'showWhen',
    label: 'Show after a visitor action',
    type: 'group',
    icon: 'eye',
    help: 'Name a state, as "answered": a form set to turn it on, or a link to ?state=answered, does. A link to ?state=-answered turns it off again, as "Change my answers". Remembered for that visitor.',
    panel: 'more',
    fields: [
      {
        name: 'state',
        label: 'State',
        type: 'text',
        maxLength: STATE_NAME_MAX,
        help: 'Letters, digits and dashes, as "answered". Left empty, the section always shows.',
      },
      {
        name: 'show',
        label: 'Show',
        type: 'choice',
        options: STATE_SHOWS,
        optionLabels: {
          after: 'Only once it’s on',
          before: 'Only until it’s on',
        },
        default: 'after',
        control: 'segments',
        when: { field: 'state', filled: true },
      },
    ],
  },
  {
    name: 'space',
    label: 'Space around',
    type: 'group',
    help: 'Space above and below this section, in place of the page’s space between sections. Blank keeps the page’s. On a page of tiles beside a profile, tiles keep the page’s space.',
    icon: 'layout',
    panel: 'style',
    fields: [
      {
        name: 'top',
        label: 'Space above',
        type: 'number',
        min: 0,
        max: MAX_SECTION_SPACE,
        step: 2,
        unit: 'px',
      },
      {
        name: 'bottom',
        label: 'Space below',
        type: 'number',
        min: 0,
        max: MAX_SECTION_SPACE,
        step: 2,
        unit: 'px',
      },
    ],
  },
  {
    name: 'hideOn',
    label: 'Hide on',
    type: 'choice',
    options: BLOCK_SCREENS,
    optionLabels: { phone: 'Phones', tablet: 'Tablets', desktop: 'Computers' },
    multiple: true,
    icon: 'eye',
    panel: 'more',
    control: 'chips',
    optionIcons: { phone: 'phone', tablet: 'tablet', desktop: 'desktop' },
  },
  {
    name: 'customCss',
    label: 'Custom style (advanced)',
    type: 'longText',
    kind: 'sectionCss',
    maxLength: MAX_SECTION_CSS,
    icon: 'code',
    panel: 'more',
    help: 'CSS for this section only, for what no setting covers. Write declarations on their own for the section itself (box-shadow: 0 8px 24px #0002;), or rules for what is inside it (h2 { letter-spacing: -0.02em }). Never scripts or files: url(), @import and position: fixed are refused. The section itself stays in its place: no position, offsets, z-index, transform, animation, clip-path or negative margin on it, and overflow only hidden or clip, though what is inside keeps them. What is inside stays inside the section’s box, with a little room for a badge across its edge. content: holds at most 3 characters, and motion stops for visitors who ask for less.',
  },
] as const satisfies readonly SettingField[];

/* Fields many blocks share, spread into their settings in registry.ts. */

/** How a link opens (LinkBehavior). */
export const LINK_BEHAVIOR_SETTINGS = [
  {
    name: 'newTab',
    label: 'Open in a new tab',
    type: 'choice',
    options: ['auto', true, false],
    optionLabels: {
      auto: 'Other sites only',
      true: 'Always',
      false: 'Never',
    },
    default: 'auto',
    panel: 'more',
  },
  {
    name: 'sponsored',
    label: 'Paid or affiliate link',
    type: 'choice',
    options: PAID_LINK_OPTIONS,
    optionLabels: {
      false: 'No',
      true: 'Yes, labelled "Ad"',
      affiliate: 'Yes, labelled "Affiliate"',
      hidden: 'Yes, with no label',
    },
    help: 'Shows visitors a small label beside the link and tells search engines it is paid for. Advertising rules ask for the label: pick "with no label" only when you already say so right beside the link.',
    default: false,
    panel: 'more',
  },
  {
    name: 'nofollow',
    label: 'Ask search engines not to follow it',
    type: 'toggle',
    default: false,
    panel: 'more',
  },
  {
    name: 'opens',
    label: 'Open over the page',
    type: 'group',
    icon: 'eye',
    help: 'Link to #name to open the sections set to show in the pop-up of that name.',
    panel: 'more',
    fields: [
      {
        name: 'as',
        label: 'Open as',
        type: 'choice',
        options: LINK_OPENS,
        optionLabels: {
          page: 'Go to the link',
          sheet: 'Sheet from the bottom',
          popup: 'Pop-up',
        },
        default: 'page',
        control: 'segments',
      },
      {
        name: 'title',
        label: 'Heading',
        type: 'text',
        maxLength: TEXT_LIMITS.title,
        help: 'As "Pick your guide". Left empty, the link’s words.',
        when: { field: 'as', is: ['sheet', 'popup'] },
      },
      {
        name: 'subtitle',
        label: 'Line under the heading',
        type: 'text',
        maxLength: TEXT_LIMITS.short,
        when: { field: 'as', is: ['sheet', 'popup'] },
      },
      {
        name: 'titleWeight',
        label: 'Heading weight',
        type: 'choice',
        options: OVERLAY_TITLE_WEIGHTS,
        optionLabels: {
          '500': 'Medium',
          '600': 'Semibold',
          '700': 'Bold',
          '800': 'Extra bold',
          '900': 'Black',
        },
        default: '700',
        control: 'menu',
        when: { field: 'as', is: ['sheet', 'popup'] },
      },
      {
        name: 'handle',
        label: 'Grab handle at the top',
        type: 'toggle',
        default: false,
        help: 'A small bar that says the sheet slides. It’s only a look: close with the button, Escape or a tap outside.',
        when: { field: 'as', is: ['sheet'] },
      },
      {
        name: 'divider',
        label: 'Line under the heading',
        type: 'toggle',
        default: false,
        when: { field: 'as', is: ['sheet', 'popup'] },
      },
      {
        name: 'motion',
        label: 'How it moves',
        type: 'choice',
        options: OVERLAY_MOTIONS,
        optionLabels: OVERLAY_MOTION_LABELS,
        help: 'Left as the page’s. Always still for visitors who ask for less motion.',
        when: { field: 'as', is: ['sheet', 'popup'] },
      },
    ],
  },
] as const satisfies readonly SettingField[];

/**
 * An arrow at the end of a button (gap 1 of the reference page rebuild, 6 Dec
 * 2026): on a button across a card, the words go to the start and the arrow
 * to the far end. A card's own buttons take it as `arrow`; a card's one
 * button (booking, form) as `buttonArrow` (BUTTON_ARROW_SETTING).
 */
const BUTTON_ARROW_FIELD = {
  name: 'arrow',
  label: 'Arrow at the end',
  type: 'toggle',
  default: false,
} as const satisfies SettingField;

/** A card's one button ending in an arrow; see BUTTON_ARROW_FIELD. */
export const BUTTON_ARROW_SETTING = {
  ...BUTTON_ARROW_FIELD,
  name: 'buttonArrow',
} as const satisfies SettingField;

/**
 * The section's buttons (ui#307, see button-style.ts): exact colours,
 * height, corners, font, weight, text size and arrow. Left unset, buttons
 * draw as the card and the page have them.
 */
export const BUTTON_STYLE_SETTING = {
  name: 'buttonStyle',
  label: 'Button style',
  type: 'group',
  icon: 'size',
  panel: 'style',
  help: 'The buttons’ own colours, height, corners, font and arrow. Left unset, they follow the card.',
  fields: BUTTON_STYLE_FIELDS,
} as const satisfies SettingField;

/**
 * What every section takes from the page unless it sets its own (ui#323,
 * SiteTheme.sectionDefaults, see section-defaults.ts): a shadow, a card
 * style, a button style and a badge's look. Each name is a key of
 * SectionDefaults, and each field is the section's own, so the page and a
 * section are set the same way. None has a default: left unset, every
 * section draws as it does today.
 */
export const PAGE_SECTION_DEFAULT_SETTINGS = [
  {
    name: 'shadow',
    label: 'Shadow',
    type: 'choice',
    options: BLOCK_SHADOWS,
    optionLabels: { none: 'None', sm: 'Small', md: 'Medium', lg: 'Large' },
    help: 'On every section that’s a card. Takes the place of the card style’s line or shadow. A section with its own shadow keeps it.',
    control: 'tiles',
  },
  {
    ...SURFACE_SETTING,
    help: 'The fill, colour and shadow of every section in the usual card colour. A section with its own card style keeps it.',
  },
  {
    ...BUTTON_STYLE_SETTING,
    help: 'Colours, height, corners, font and arrow for every section’s buttons. A section can change any of them for itself.',
  },
  {
    name: 'badge',
    label: 'Badge style',
    type: 'group',
    icon: 'tag',
    help: 'How every badge looks: colour, style, place, tilt, line and text. Each badge keeps its own words and can change any of these.',
    fields: TAG_SETTING.fields.filter((field) =>
      (BADGE_LOOK_KEYS as readonly string[]).includes(field.name)
    ),
  },
] as const satisfies readonly (SettingField & {
  name: keyof SectionDefaults;
})[];

/**
 * Up to two buttons inside a card, under its words (see card-actions.ts):
 * shared by every card that takes them, so each one reads the same.
 */
export const CARD_ACTIONS_SETTINGS = [
  {
    name: 'actions',
    label: 'Buttons',
    type: 'list',
    itemLabel: 'Button',
    max: MAX_CARD_ACTIONS,
    help: 'Up to two, under the words. The first is the main one.',
    fields: [
      {
        name: 'label',
        label: 'Words',
        type: 'text',
        maxLength: TEXT_LIMITS.label,
        required: true,
        help: 'As "Buy ticket".',
      },
      { name: 'href', label: 'Link', type: 'link', required: true },
      {
        name: 'style',
        label: 'Style',
        type: 'choice',
        options: CARD_BUTTON_STYLES,
        optionLabels: {
          solid: 'Filled',
          outline: 'Outline',
          soft: 'Soft',
          text: 'Text only',
        },
        help: 'Left unset, the first is filled and the second an outline.',
        control: 'tiles',
      },
      {
        name: 'width',
        label: 'Width',
        type: 'choice',
        options: CARD_BUTTON_WIDTHS,
        optionLabels: { fit: 'As wide as the words', full: 'Across the card' },
        default: 'fit',
        control: 'segments',
      },
      {
        name: 'icon',
        label: 'Icon before the words',
        type: 'choice',
        options: SITE_ICON_NAMES,
        optionLabels: SITE_ICON_LABELS,
        help: 'A line icon from the set, in the button’s own text colour.',
      },
      BUTTON_ARROW_FIELD,
      {
        name: 'iconSvg',
        label: 'Your own icon',
        type: 'text',
        kind: 'iconSvg',
        maxLength: OWN_ICON_MAX,
        help: 'An SVG of your own, cleaned when it’s uploaded and drawn in the button’s own text colour. It wins over the icon from the set.',
      },
      ...LINK_BEHAVIOR_SETTINGS,
    ],
  },
] as const satisfies readonly SettingField[];

/**
 * Something to look at beside a card's words (see card-media.ts): a
 * thumbnail, an icon, a round photo, or up to three pictures stacked or
 * fanned out, before the words, after them or on top. Shared by every card
 * that takes it. It keeps the action card's own names and values, so action
 * cards saved before read the same.
 */
export const CARD_MEDIA_SETTING = {
  name: 'media',
  label: 'Beside the words',
  type: 'group',
  icon: 'picture',
  help: 'A picture, an icon, a photo, or up to three pictures stacked or fanned out.',
  fields: [
    {
      name: 'type',
      label: 'Show',
      type: 'choice',
      options: CARD_MEDIA_TYPES,
      optionLabels: {
        picture: 'A picture',
        icon: 'An icon',
        photo: 'A round photo',
        stack: 'Pictures stacked',
        covers: 'Pictures fanned out',
      },
      help: 'Left unset, a round photo.',
      control: 'tiles',
    },
    {
      name: 'src',
      label: 'Picture',
      type: 'picture',
      help: 'For a picture or a photo, or a logo in place of an icon’s emoji.',
    },
    {
      name: 'alt',
      label: 'What the picture shows',
      type: 'text',
      maxLength: TEXT_LIMITS.short,
      help: 'Leave empty when it only repeats the words beside it.',
    },
    {
      name: 'icon',
      label: 'Emoji',
      type: 'text',
      maxLength: TEXT_LIMITS.label,
      help: 'As "📦". Shown in a tinted tile when there’s no logo picture.',
      when: { field: 'type', is: ['icon'] },
    },
    {
      name: 'color',
      label: 'Tile colour',
      type: 'colour',
      help: 'The icon’s tile in its own colour, as a brand colour. Left empty, a tint of the accent.',
      when: { field: 'type', is: ['icon'] },
    },
    {
      name: 'covers',
      label: 'Pictures',
      type: 'list',
      max: MAX_CARD_MEDIA_PICTURES,
      itemLabel: 'Picture',
      help: 'Up to three, for pictures stacked or fanned out.',
      when: { field: 'type', is: ['stack', 'covers'] },
      fields: [
        {
          name: 'src',
          label: 'Picture',
          type: 'picture',
          required: true,
        },
        {
          name: 'alt',
          label: 'What it shows',
          type: 'text',
          maxLength: TEXT_LIMITS.short,
        },
      ],
    },
    {
      name: 'name',
      label: 'Name',
      type: 'text',
      maxLength: TEXT_LIMITS.name,
      icon: 'person',
      help: 'Its first letters show when there’s no photo.',
      when: { field: 'type', is: ['photo'] },
    },
    {
      name: 'live',
      label: 'Live dot',
      type: 'toggle',
      help: 'A dot on the photo that says you’re live now.',
      when: { field: 'type', is: ['photo'] },
    },
    {
      name: 'liveLabel',
      label: 'What screen readers say for the dot',
      type: 'text',
      maxLength: TEXT_LIMITS.label,
      help: 'Left empty: "Live now", in the page’s language.',
      when: { field: 'live', is: [true] },
    },
    {
      name: 'place',
      label: 'Where',
      type: 'choice',
      options: CARD_MEDIA_PLACES,
      optionLabels: {
        start: 'Before the words',
        end: 'After the words',
        top: 'On top',
      },
      help: 'Before is the left on an English page. Left unset, after the words on an action card and before them on other cards.',
      control: 'segments',
    },
    {
      name: 'size',
      label: 'Size',
      type: 'choice',
      options: CARD_MEDIA_SIZES,
      optionLabels: { sm: 'Small', md: 'Medium', lg: 'Large' },
      help: 'Left unset, medium.',
      control: 'segments',
    },
    {
      name: 'width',
      label: 'Exact size',
      type: 'number',
      min: CARD_MEDIA_LIMITS.width.min,
      max: CARD_MEDIA_LIMITS.width.max,
      step: 2,
      unit: 'px',
      help: 'Its width, in place of the size above; each picture’s in a stack or fan.',
    },
    {
      name: 'line',
      label: 'Line colour',
      type: 'colour',
      help: 'A line around it. Left empty with a line width, the card’s colour.',
    },
    {
      name: 'lineWidth',
      label: 'Line width',
      type: 'number',
      min: CARD_MEDIA_LIMITS.lineWidth.min,
      max: CARD_MEDIA_LIMITS.lineWidth.max,
      step: 1,
      unit: 'px',
    },
    {
      name: 'radius',
      label: 'Corners',
      type: 'number',
      min: CARD_MEDIA_LIMITS.radius.min,
      max: CARD_MEDIA_LIMITS.radius.max,
      step: 1,
      unit: 'px',
      help: 'How round its corners are, 0 for square. A photo is round unless you set this.',
    },
    {
      name: 'spread',
      label: 'Spread',
      type: 'number',
      min: CARD_MEDIA_LIMITS.spread.min,
      max: CARD_MEDIA_LIMITS.spread.max,
      step: 1,
      unit: 'px',
      help: 'How far apart the pictures sit: in a fan, from one to the next; in a stack, how far each tucks under the one before.',
      when: { field: 'type', is: ['stack', 'covers'] },
    },
  ],
} as const satisfies SettingField;

/**
 * A link row's own style (ui#313, see row-style.ts): the rows' fill, line,
 * corners and height, the icon tile's size, the icon, and the round arrow.
 * On a link list and a link card.
 */
export const ROW_STYLE_SETTING = {
  name: 'rowStyle',
  label: 'Row style',
  type: 'group',
  help: 'The rows’ own colours, line, corners and height, and their icon and arrow. Left empty, the list’s usual look.',
  icon: 'layout',
  panel: 'style',
  fields: ROW_STYLE_FIELDS,
} as const satisfies SettingField;

/**
 * What a link shows at its far end (C16, see link-marker.ts): a round arrow,
 * ↗ for another site, either by its address, or nothing. Left unset, the
 * block's usual end.
 */
export const LINK_MARKER_SETTING = {
  name: 'marker',
  label: 'At the end',
  type: 'choice',
  options: LINK_MARKERS,
  optionLabels: {
    arrow: 'A round arrow',
    external: '↗ Another site',
    auto: '↗ for other sites, else an arrow',
    none: 'Nothing',
  },
  help: '↗ is read out as "another site", so it isn’t told by its look alone.',
  icon: 'link',
} as const satisfies SettingField;

/**
 * The colour of the small tile a link's icon sits in (C16, see
 * iconTileStyle in link-marker.ts). Left empty, the tile's usual colour.
 */
export const ICON_COLOUR_SETTING = {
  name: 'iconColor',
  label: 'Icon tile colour',
  type: 'colour',
  help: 'The small tile behind an icon or emoji, as a brand colour. The icon stays readable on it.',
  panel: 'style',
} as const satisfies SettingField;

/** What a selling block sells, and the words it shows when it can't. */
export const SELL_SETTINGS = [
  {
    name: 'sell',
    label: 'Product',
    type: 'product',
    sells: ['item'],
    help: 'One of this page’s products. Its price comes from the product.',
  },
  {
    name: 'sellLabels',
    label: 'Words about buying',
    type: 'words',
    from: 'SELL_LABELS',
  },
] as const satisfies readonly SettingField[];

/**
 * SELL_SETTINGS for a block that sells only some kinds of product (see
 * ITEM_KINDS), as a booking card sells bookings: the product setting takes
 * `itemKinds`, and `help` says what to pick.
 */
export function sellSettingsFor<const K extends readonly ItemKind[]>(
  itemKinds: K,
  help: string
) {
  const [product, labels] = SELL_SETTINGS;
  return [{ ...product, itemKinds, help }, labels] as const;
}

/**
 * The fields that take a product of some kinds only, by name, each with the
 * kinds it takes: { sell: ['booking'] } on a booking card. A field missing
 * here takes any of the creator's products.
 */
export function productKinds(
  fields: readonly SettingField[]
): Record<string, readonly ItemKind[]> {
  const found: Record<string, readonly ItemKind[]> = {};
  for (const field of fields) {
    if (field.type === 'product' && field.itemKinds?.length) {
      found[field.name] = field.itemKinds;
    }
  }
  return found;
}

/**
 * The props a selling block takes from the app, not the creator: where the
 * sale stands, the buy page its link goes to, and the app's own control.
 */
export const SELL_APP_ONLY = ['sellState', 'buyHref', 'renderBuy'] as const;

/**
 * What the app fills for a shipped product (ui#205): its pictures, the ways
 * it comes, how many are left and when to say so, a shipping line and
 * whether the price is the lowest of several. See ProductFactsProps.
 */
export const PRODUCT_FACTS_APP_ONLY = [
  'images',
  'options',
  'stockLeft',
  'lowStockAt',
  'shippingLine',
  'priceFrom',
] as const;

/**
 * The fields a product fills, by name, each with the product field it
 * comes from (see TextSetting.fromProduct): { price: 'sell', was: 'sell' }.
 */
export function productFields(
  fields: readonly SettingField[]
): Record<string, string> {
  const found: Record<string, string> = {};
  for (const field of fields) {
    if ('fromProduct' in field && field.fromProduct) {
      found[field.name] = field.fromProduct;
    }
  }
  return found;
}

/**
 * The line beside an old price. Left out, the page's "Save {amount}"; a
 * template otherwise (see savingLine in saving.ts). The help says plainly
 * that the amount is worked out, after an agent sent "$132" here believing
 * "Save" would be added (B3, 5 Dec 2026).
 */
export const SAVE_LABEL_SETTING = {
  name: 'saveLabel',
  label: 'Saving line',
  type: 'text',
  maxLength: TEXT_LIMITS.label,
  help: 'Beside the old price. Left empty, it shows "Save" and the amount worked out from the two prices. To word it yourself, put {amount} where the amount goes, or {percent} for the percent off ("{percent}% off"). Words without either show as written.',
} as const satisfies SettingField;

/**
 * A price on any card (C5 of the reference page rebuild test, 5 Dec 2026): one
 * shared group, not a field per card, so a link card's price reads like a
 * membership's. The saving comes from the shared saving line, and with no
 * period the price is paid once (no "/ month", the B1 rule). See
 * card-price.ts.
 */
export const CARD_PRICE_SETTING = {
  name: 'price',
  label: 'Price',
  type: 'group',
  icon: 'money',
  help: 'A price, an old price struck through with the saving worked out, and whether it repeats or is paid once.',
  fields: [
    {
      name: 'value',
      label: 'Price',
      type: 'text',
      maxLength: TEXT_LIMITS.label,
      required: true,
      icon: 'money',
      help: 'As "$49" or "Free".',
    },
    {
      name: 'was',
      label: 'Old price',
      type: 'text',
      maxLength: TEXT_LIMITS.label,
      icon: 'money',
      help: 'Shown struck through before the price, as "$181".',
    },
    { ...SAVE_LABEL_SETTING, when: { field: 'was', filled: true } },
    {
      name: 'period',
      label: 'Per',
      type: 'text',
      maxLength: TEXT_LIMITS.label,
      icon: 'clock',
      help: 'For a price that repeats, as "month": shown as "/ month". Leave it empty for a one-time price.',
    },
    {
      name: 'note',
      label: 'Words after it',
      type: 'text',
      maxLength: TEXT_LIMITS.label,
      help: 'As "one-time", "bundle" or "billed yearly".',
    },
    {
      name: 'size',
      label: 'Size',
      type: 'choice',
      options: CARD_PRICE_SIZES,
      optionLabels: { sm: 'Small', md: 'Medium', lg: 'Large' },
      help: 'Left unset, medium.',
      control: 'segments',
    },
  ],
} as const satisfies SettingField;

/**
 * A card's title and detail line, each its own text style (ui#306): font,
 * size, weight, letter spacing, colour and strength. Shared by every card
 * that takes them; see text-style.ts.
 */
export const TITLE_STYLE_SETTING = {
  name: 'titleStyle',
  label: 'Title style',
  type: 'group',
  icon: 'text',
  panel: 'style',
  help: 'The title’s own font, size, weight, letter spacing and colour. Left unset, it keeps the card’s.',
  fields: TEXT_STYLE_FIELDS,
} as const satisfies SettingField;

export const DETAIL_STYLE_SETTING = {
  ...TITLE_STYLE_SETTING,
  name: 'detailStyle',
  label: 'Detail style',
  help: 'The line under the title: its own font, size, weight, colour and strength. Left unset, it keeps the card’s.',
} as const satisfies SettingField;

/** Picture shapes (ThumbRatio). */
export const RATIO_OPTIONS = [
  'auto',
  'square',
  'video',
  'portrait',
  'reel',
  'wide',
] as const;

export const RATIO_LABELS = {
  auto: 'As the picture',
  square: 'Square',
  video: 'Wide (16:9)',
  portrait: 'Portrait (4:5)',
  reel: 'Tall (9:14)',
  wide: 'Very wide (21:9)',
} as const;

/** Button styles (SiteButtonVariant). */
export const BUTTON_VARIANT_OPTIONS = [
  'solid',
  'outline',
  'soft',
  'text',
] as const;

export const BUTTON_VARIANT_LABELS = {
  solid: 'Filled',
  outline: 'Outline',
  soft: 'Soft',
  text: 'Text only',
} as const;

/** Props of a form block the app wires up. */
export const FORM_APP_ONLY = ['status', 'onSubmit', 'action'] as const;

/** Props of a block whose data the app fetches (LiveProps). */
export const LIVE_APP_ONLY = ['data', 'loading', 'error', 'updatedAt'] as const;

/**
 * The words a block that loads another site shows before a visitor agrees
 * to it (see privacy.ts). The visitor's answer, `consent`, is app-only: the
 * app reads it from the page's cookie notice.
 */
export const CONSENT_LABELS_SETTING = {
  name: 'consentLabels',
  label: 'Words before it loads',
  type: 'words',
  from: 'CONSENT_LABELS',
  help: 'Shown to visitors who haven’t agreed to the other site yet.',
} as const satisfies SettingField;

/**
 * Words to set apart in a section's heading or a card's title (C15 of the
 * reference page rebuild test, 6 Dec 2026): the same setting as the profile
 * tagline's, shared by every section that takes it, drawn by `TitleWords`
 * (see highlight.ts). Left empty, the title draws exactly as before.
 */
export const HIGHLIGHT_SETTING = {
  name: 'highlight',
  label: 'Highlighted words',
  type: 'text',
  maxLength: TEXT_LIMITS.title,
  help: 'Words from the title, shown in italics in the display font, with or without their * marks. **bold** and *italic* in the title then work too.',
} as const satisfies SettingField;

/** Words to set apart in a text section's words (see HIGHLIGHT_SETTING). */
export const TEXT_HIGHLIGHT_SETTING = {
  ...HIGHLIGHT_SETTING,
  help: 'Words from the text, shown in italics in the display font, with or without their * marks. The first place they appear on one line is set apart.',
} as const satisfies SettingField;
