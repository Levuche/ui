import { blockInfo } from '../registry';
import {
  LOOK_SETTINGS,
  fitsSetting,
  settingDefaults,
  type SettingField,
} from '../settings';
import type { Example, ExampleBlock } from './types';

/*
 * What a creator gets when they start a page from an example, and the check
 * that every example is a page the editor could have made.
 */

/** Settings that shape how a block looks, not what it says. */
const DESIGN_TYPES = new Set<SettingField['type']>([
  'choice',
  'toggle',
  'number',
  'colour',
]);

/** Settings that hold words, links or pictures someone typed or chose. */
const CONTENT_TYPES = new Set<SettingField['type']>([
  'text',
  'longText',
  'link',
  'picture',
  'dateTime',
]);

/**
 * Design-typed settings that say something about the creator all the same:
 * a verified tick, and where a map points. These go too.
 */
const CLAIMS = new Set(['verified', 'lat', 'lng']);

function startValue(field: SettingField, value: unknown): unknown {
  if (CLAIMS.has(field.name)) return undefined;
  if (DESIGN_TYPES.has(field.type)) {
    return fitsSetting(field, value) ? value : undefined;
  }
  if (field.type === 'list') return [];
  if (field.type === 'group') {
    if (typeof value !== 'object' || value === null) return undefined;
    const kept = startProps(field.fields, value as Record<string, unknown>);
    return Object.keys(kept).length ? kept : undefined;
  }
  if (CONTENT_TYPES.has(field.type) && field.required) return '';
  // Words, products and optional texts, links and pictures go.
  return undefined;
}

function startProps(
  fields: readonly SettingField[],
  props: Record<string, unknown>
): Record<string, unknown> {
  const kept: Record<string, unknown> = {};
  for (const field of fields) {
    const value =
      field.name in props
        ? startValue(field, props[field.name])
        : field.type === 'list' && field.required
          ? []
          : field.required && CONTENT_TYPES.has(field.type)
            ? ''
            : undefined;
    if (value !== undefined) kept[field.name] = value;
  }
  return kept;
}

export type ExampleStarterOptions = {
  /** The creator's own name, for the header (creator-header's `name`). */
  name?: string;
};

/**
 * An example's sections with everything made up taken out, for a creator to
 * start their page from: lists are empty, names and texts blank, links,
 * pictures, dates, words, a verified tick and a map's place gone. What stays is the design: the sections,
 * their order, and their choices, toggles, numbers and colours (layout,
 * columns, which one takes the accent). So nothing made up ever goes live;
 * as with a new page's first sections, the editor asks for what's missing
 * and the live page leaves an empty section out. Pair it with
 * exampleTheme(example) for the page's look.
 */
export function exampleStarter(
  example: Pick<Example, 'blocks'>,
  options: ExampleStarterOptions = {}
): ExampleBlock[] {
  return example.blocks.flatMap((block) => {
    const info = blockInfo(block.type);
    if (!info) return [];
    const props = startProps([...info.settings, ...LOOK_SETTINGS], block.props);
    if (block.type === 'creator-header' && options.name !== undefined) {
      props.name = options.name;
    }
    return [{ type: block.type, props }];
  });
}

/**
 * What's wrong with an example's sections, as lines naming the section and
 * the setting: a block that isn't in BLOCKS, a setting the block doesn't
 * have (or one the app fills in), a value that doesn't fit its setting, or
 * a required setting left out, or a page of tiles (`grid`) that doesn't
 * place every section on a screen. Empty when the example is a page the editor
 * could have made.
 */
export function exampleIssues(
  example: Pick<Example, 'blocks' | 'grid'>
): string[] {
  const issues: string[] = [];
  // A page of tiles places every section, on every screen.
  for (const [screen, places] of Object.entries(example.grid ?? {})) {
    if (places.length !== example.blocks.length) {
      issues.push(
        `grid.${screen}: ${places.length} places for ${example.blocks.length} sections`
      );
    }
  }
  example.blocks.forEach((block, index) => {
    const at = `${index + 1}. ${block.type}`;
    const info = blockInfo(block.type);
    if (!info) {
      issues.push(`${at}: not a block in BLOCKS`);
      return;
    }
    const fields = [...info.settings, ...LOOK_SETTINGS];
    for (const [name, value] of Object.entries(block.props)) {
      const field = fields.find((one) => one.name === name);
      if (!field) {
        issues.push(
          info.appOnly.includes(name)
            ? `${at}: ${name} is filled in by the app`
            : `${at}: ${name} is not a setting`
        );
      } else if (
        !fitsSetting(field, value, {
          ...settingDefaults(info.settings),
          ...block.props,
        })
      ) {
        issues.push(`${at}: ${name} doesn't fit its setting`);
      }
    }
    for (const field of info.settings) {
      if (field.required && !(field.name in block.props)) {
        issues.push(`${at}: ${field.name} is required`);
      }
    }
  });
  return issues;
}

/**
 * An example's sections with its pictures (`/examples/<name>.jpg`) served
 * from `origin` instead, as `https://levuche.com`, for a page that isn't on
 * levuche.com.
 */
export function examplePicturesFrom(
  blocks: readonly ExampleBlock[],
  origin: string
): ExampleBlock[] {
  const move = (value: unknown): unknown => {
    if (typeof value === 'string') {
      return value.startsWith('/examples/') ? `${origin}${value}` : value;
    }
    if (Array.isArray(value)) return value.map(move);
    if (typeof value === 'object' && value !== null) {
      return Object.fromEntries(
        Object.entries(value).map(([key, item]) => [key, move(item)])
      );
    }
    return value;
  };
  return blocks.map((block) => ({
    type: block.type,
    props: move(block.props) as Record<string, unknown>,
  }));
}
