import { BLOCKS, type BlockInfo } from './registry';
import {
  LOOK_SETTINGS,
  fitsSetting,
  settingDefaults,
  type SettingField,
} from './settings';

/*
 * Component links: one block and its settings as a web address, so a
 * component seen in Levuche's public gallery can be copied and pasted into
 * the page editor, which adds that block with those settings.
 *
 * The address is the gallery's page for the block, so it also opens in a
 * browser: `<origin>/components/<block id>?settings=<base64url JSON>`.
 * `componentLink` writes one; `readComponentLink` reads one back, keeping
 * only the settings the block has (its own and the shared look) whose
 * values fit, and never a picture: a pasted link brings the block's words
 * and style, not someone else's pictures, so the creator adds their own.
 *
 * Plain functions with no browser or Node APIs beyond TextEncoder, btoa and
 * atob, so they run in the editor, on the server and in a Worker.
 */

/** Where the gallery's page for a block lives, before the block's id. */
export const COMPONENT_LINK_PATH = '/components/';

/** The query parameter that holds the settings. */
export const COMPONENT_LINK_PARAM = 'settings';

/** The longest component link, in characters; the editor reads no longer. */
export const MAX_COMPONENT_LINK_LENGTH = 2000;

/** A block read from a component link: its id and the settings kept. */
export type ComponentLink = {
  id: string;
  settings: Record<string, unknown>;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function fromBase64Url(value: string): string | null {
  if (!/^[A-Za-z0-9_-]*$/.test(value)) return null;
  try {
    const binary = atob(value.replace(/-/g, '+').replace(/_/g, '/'));
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

/** `text` without trailing slashes, as `https://levuche.com`. */
function trimSlashes(text: string): string {
  let end = text.length;
  while (end > 0 && text[end - 1] === '/') end -= 1;
  return text.slice(0, end);
}

/**
 * A component link for block `id` with `settings`, at the gallery on
 * `origin` (as `https://levuche.com`). Settings the block doesn't have are
 * left out, so the link says no more than the editor would keep.
 */
export function componentLink(
  origin: string,
  id: string,
  settings: Record<string, unknown> = {}
): string {
  const info = BLOCKS.find((block) => block.id === id) as BlockInfo | undefined;
  const kept = info ? keepSettings(info, settings) : {};
  const path = COMPONENT_LINK_PATH + encodeURIComponent(id);
  const base = trimSlashes(origin) + path;
  return Object.keys(kept).length
    ? `${base}?${COMPONENT_LINK_PARAM}=${toBase64Url(JSON.stringify(kept))}`
    : base;
}

/** A field's value with pictures left out, or undefined when it doesn't fit. */
function keepValue(
  field: SettingField,
  value: unknown,
  beside?: Readonly<Record<string, unknown>>
): unknown {
  if (value === undefined || value === null) return undefined;
  if (field.type === 'picture') return undefined;
  if (field.type === 'list' && field.fields) {
    if (!Array.isArray(value)) return undefined;
    // Items keep their words even when a picture they need is left out:
    // the editor then asks for it, as for any section still being filled.
    const records = value.filter(isRecord);
    const items = records.map((item) => keepFields(field.fields ?? [], item));
    return field.max === undefined ? items : items.slice(0, field.max);
  }
  if (field.type === 'list') {
    if (!Array.isArray(value)) return undefined;
    const one = { name: '', label: '', type: field.of ?? 'text' };
    const items = value.filter((item) =>
      fitsSetting(one as SettingField, item)
    );
    return field.max === undefined ? items : items.slice(0, field.max);
  }
  if (field.type === 'group') {
    if (!isRecord(value)) return undefined;
    return keepFields(field.fields, value);
  }
  return fitsSetting(field, value, beside) ? value : undefined;
}

/** The values of `value` for `fields`, each kept only when it fits. */
function keepFields(
  fields: readonly SettingField[],
  value: Record<string, unknown>
): Record<string, unknown> {
  const kept: Record<string, unknown> = {};
  // A username's platform or a message's channel is read beside it.
  const beside = { ...settingDefaults(fields), ...value };
  for (const field of fields) {
    const read = keepValue(field, value[field.name], beside);
    if (read !== undefined) kept[field.name] = read;
  }
  return kept;
}

/** The settings a block has (its own and the shared look) that fit. */
function keepSettings(
  info: BlockInfo,
  settings: Record<string, unknown>
): Record<string, unknown> {
  if (!isRecord(settings)) return {};
  return keepFields([...info.settings, ...LOOK_SETTINGS], settings);
}

/**
 * The block and settings in a component link, or null when `text` isn't
 * one: another site (only `origins` count, as `https://levuche.com`),
 * another page, a block Levuche doesn't have, or settings that can't be
 * read. Settings that don't fit their block are dropped one by one, and
 * pictures always are.
 */
export function readComponentLink(
  text: string,
  origins: readonly string[]
): ComponentLink | null {
  const value = text.trim();
  if (!value || value.length > MAX_COMPONENT_LINK_LENGTH || /\s/.test(value))
    return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (!origins.map(trimSlashes).includes(url.origin)) return null;
  if (!url.pathname.startsWith(COMPONENT_LINK_PATH)) return null;
  let id: string;
  try {
    id = decodeURIComponent(
      trimSlashes(url.pathname.slice(COMPONENT_LINK_PATH.length))
    );
  } catch {
    return null;
  }
  const info = BLOCKS.find((block) => block.id === id) as BlockInfo | undefined;
  if (!info) return null;
  const encoded = url.searchParams.get(COMPONENT_LINK_PARAM);
  if (encoded === null) return { id, settings: {} };
  const json = fromBase64Url(encoded);
  if (json === null) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return null;
  }
  if (!isRecord(parsed)) return null;
  return { id, settings: keepSettings(info, parsed) };
}
