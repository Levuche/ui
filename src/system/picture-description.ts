import { BLOCKS } from './registry';
import { settingShown, type SettingField } from './settings';

/** A picture a screen reader has no words for (app#734). */
export type PictureDescriptionIssue = {
  /** Where its description goes in the block's props, as ['pictures', 0, 'alt']. */
  path: (string | number)[];
  /** The description field's label, as "What it shows". */
  label: string;
};

type Values = Readonly<Record<string, unknown>>;

const isRecord = (value: unknown): value is Values =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const filled = (value: unknown) =>
  typeof value === 'string' ? value.trim() !== '' : isRecord(value);

/** The fields that say what the picture beside them shows. */
const DESCRIPTIONS = new Set(['alt', 'imageAlt']);

/** Text that's a drawing or is only for screen readers of another part. */
const NOT_WORDS = new Set(['icon', 'emoji', 'iconSvg', 'liveLabel']);

const isWords = (field: SettingField) =>
  (field.type === 'text' || field.type === 'longText') &&
  !DESCRIPTIONS.has(field.name) &&
  !NOT_WORDS.has(field.name);

/**
 * The pictures in a block that have no description and no words beside them,
 * so a visitor who can't see them hears nothing, or only a link's address.
 * A picture beside a title or a caption isn't one: its description is left
 * empty on purpose when it only repeats those words. Nor is a picture whose
 * description is required (an image grid's), which an editor already asks
 * for. An editor lists these as reminders, never as a reason not to save.
 *
 * @param id The block's id in the registry, as 'social-card'.
 * @param props Its settings, as saved.
 */
export function pictureDescriptionIssues(
  id: string,
  props: unknown
): PictureDescriptionIssue[] {
  const block = BLOCKS.find((each) => each.id === id);
  if (!block || !isRecord(props)) return [];
  const issues: PictureDescriptionIssue[] = [];
  /** `named` is whether words around this set of fields already name it. */
  const walk = (
    fields: readonly SettingField[],
    values: Values,
    path: (string | number)[],
    parent: Values | undefined,
    around: boolean,
    inGroup: boolean
  ) => {
    // A choice left unset counts as its default, as an editor shows it.
    const beside: Record<string, unknown> = { ...values };
    for (const field of fields) {
      if (beside[field.name] === undefined && 'default' in field) {
        beside[field.name] = field.default;
      }
    }
    const shown = fields.filter((field) => settingShown(field, beside, parent));
    const named =
      around ||
      shown.some((field) => isWords(field) && filled(values[field.name]));
    const description = shown.find(
      (field) => DESCRIPTIONS.has(field.name) && !field.required
    );
    if (
      !named &&
      description &&
      !filled(values[description.name]) &&
      shown.some(
        (field) => field.type === 'picture' && pictureSet(values[field.name])
      )
    ) {
      issues.push({
        path: [...path, description.name],
        label: description.label,
      });
    }
    for (const field of shown) {
      const value = values[field.name];
      const at = [...path, field.name];
      if (field.type === 'group' && isRecord(value)) {
        // A group is part of what's around it, as a card's own picture.
        walk(field.fields, value, at, beside, named, true);
      } else if (
        field.type === 'list' &&
        'fields' in field &&
        field.fields &&
        Array.isArray(value)
      ) {
        // Each item stands alone, unless the whole list is a card's picture
        // (its covers, fanned out).
        value.forEach((item, i) => {
          if (isRecord(item)) {
            walk(
              field.fields as readonly SettingField[],
              item,
              [...at, i],
              beside,
              inGroup && named,
              false
            );
          }
        });
      }
    }
  };
  walk(block.settings, props, [], undefined, false, false);
  return issues;
}

/** A picture's address, or an ImageSource with one. */
function pictureSet(value: unknown): boolean {
  return filled(isRecord(value) ? value.src : value);
}
