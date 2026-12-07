import { expect, test } from '@playwright/test';
import * as ui from '../src';
import { BLOCKS as REGISTRY, type BlockInfo } from '../src/system/registry';
import {
  settingToJsonSchema,
  settingsToJsonSchema,
  type JsonSchema,
} from '../src/system/json-schema';
import { LOOK_SETTINGS, type SettingField } from '../src/system/settings';
import { leastProps, sampleProps } from './setting-samples';

/*
 * Each block's settings as JSON Schema (json-schema.ts). No browser. The schema is what an agent is told a
 * block takes, so every value the tests already render a block with has to
 * pass it, and nothing the registry wouldn't save may.
 */

const BLOCKS: readonly BlockInfo[] = REGISTRY;

/** Where `value` breaks `schema`, by path; empty when it fits. */
function errors(schema: JsonSchema, value: unknown, path = '$'): string[] {
  const wrong = (why: string) => [`${path}: ${why}`];
  if (schema.enum && !schema.enum.some((option) => option === value))
    return wrong(`${JSON.stringify(value)} isn't one of the options`);
  switch (schema.type) {
    case 'string':
      if (typeof value !== 'string') return wrong('not a string');
      break;
    case 'boolean':
      if (typeof value !== 'boolean') return wrong('not true or false');
      break;
    case 'number':
      if (typeof value !== 'number' || !Number.isFinite(value))
        return wrong('not a number');
      if (schema.minimum !== undefined && value < schema.minimum)
        return wrong('below the minimum');
      if (schema.maximum !== undefined && value > schema.maximum)
        return wrong('above the maximum');
      break;
    case 'array': {
      if (!Array.isArray(value)) return wrong('not a list');
      if (schema.minItems !== undefined && value.length < schema.minItems)
        return wrong('too few items');
      if (schema.maxItems !== undefined && value.length > schema.maxItems)
        return wrong('too many items');
      return value.flatMap((item, i) =>
        schema.items ? errors(schema.items, item, `${path}[${i}]`) : []
      );
    }
    case 'object': {
      if (typeof value !== 'object' || value === null || Array.isArray(value))
        return wrong('not an object');
      const record = value as Record<string, unknown>;
      const found = (schema.required ?? [])
        .filter((name) => record[name] === undefined)
        .map((name) => `${path}.${name}: required`);
      for (const [name, item] of Object.entries(record)) {
        const own = schema.properties?.[name];
        if (own) found.push(...errors(own, item, `${path}.${name}`));
        else if (schema.additionalProperties === false)
          found.push(`${path}.${name}: not a setting`);
        else if (typeof schema.additionalProperties === 'object')
          found.push(
            ...errors(schema.additionalProperties, item, `${path}.${name}`)
          );
      }
      return found;
    }
  }
  return [];
}

/** A block's own settings and the shared look, as an agent is shown them. */
const panel = (block: BlockInfo): readonly SettingField[] => [
  ...block.settings,
  ...LOOK_SETTINGS,
];

test('every block’s sample settings fit its schema', () => {
  for (const block of BLOCKS) {
    const schema = settingsToJsonSchema(panel(block));
    for (const n of [0, 1]) {
      const props = sampleProps(panel(block), block.id, n);
      expect(errors(schema, props), `${block.id} sample ${n}`).toEqual([]);
    }
    const least = leastProps(panel(block), block.id);
    expect(errors(schema, least), `${block.id} as first added`).toEqual([]);
  }
});

test('a schema asks for what a block needs and nothing it doesn’t take', () => {
  for (const block of BLOCKS) {
    const schema = settingsToJsonSchema(block.settings);
    expect(schema.type).toBe('object');
    expect(schema.additionalProperties).toBe(false);
    const own = block.settings.filter((field) => !field.forApp);
    expect(Object.keys(schema.properties ?? {}).sort(), block.id).toEqual(
      own.map((field) => field.name).sort()
    );
    expect(schema.required ?? [], block.id).toEqual(
      own.filter((field) => field.required).map((field) => field.name)
    );
    expect(errors(schema, { notASetting: 1 }), block.id).toContain(
      '$.notASetting: not a setting'
    );
    // Plain JSON: it survives a round trip, so a tool can send it as is.
    expect(JSON.parse(JSON.stringify(schema))).toEqual(schema);
  }
});

test('each kind of setting becomes the JSON type a program sends', () => {
  const at = (field: SettingField) => settingToJsonSchema(field);
  expect(at({ name: 'a', label: 'A', type: 'text' }).type).toBe('string');
  expect(at({ name: 'a', label: 'A', type: 'longText' }).description).toMatch(
    /never HTML/
  );
  expect(
    at({ name: 'a', label: 'A', type: 'number', min: 1, max: 5, unit: 'px' })
  ).toEqual({
    title: 'A',
    type: 'number',
    description: 'In px.',
    minimum: 1,
    maximum: 5,
  });
  const hideOn = LOOK_SETTINGS.find((field) => field.name === 'hideOn');
  expect(hideOn && at(hideOn)).toMatchObject({
    type: 'array',
    uniqueItems: true,
    items: { type: 'string', enum: ['phone', 'tablet', 'desktop'] },
  });
  const mixed = settingToJsonSchema({
    name: 'newTab',
    label: 'Open in a new tab',
    type: 'choice',
    options: ['auto', true, false],
    optionLabels: { auto: 'Other sites only', true: 'Always' },
  });
  expect(mixed.type).toBeUndefined();
  expect(mixed.enum).toEqual(['auto', true, false]);
  expect(mixed.description).toBe(
    'Options: "auto" (Other sites only), true (Always), false.'
  );
  expect(
    at({ name: 'tags', label: 'Tags', type: 'list', of: 'text', max: 3 })
  ).toMatchObject({ type: 'array', maxItems: 3, items: { type: 'string' } });
  expect(
    at({ name: 'w', label: 'Words', type: 'words', from: 'SELL_LABELS' })
      .additionalProperties
  ).toEqual({ type: 'string' });
  expect(
    settingToJsonSchema(
      { name: 'p', label: 'Picture', type: 'picture' },
      { notes: { picture: 'One this site holds.' } }
    ).description
  ).toBe('The address of a picture. One this site holds.');
  expect(
    settingsToJsonSchema([
      { name: 'feed', label: 'Feed', type: 'text', forApp: true },
    ]).properties
  ).toEqual({});
});

test('words become named properties when their set is given', () => {
  const field: SettingField = {
    name: 'labels',
    label: 'Words',
    type: 'words',
    from: 'EMBED_LABELS',
  };
  const named = settingToJsonSchema(field, {
    words: { EMBED_LABELS: ui.EMBED_LABELS },
  });
  expect(named.additionalProperties).toBe(false);
  expect(Object.keys(named.properties ?? {})).toEqual(
    Object.keys(ui.EMBED_LABELS)
  );
  expect(named.properties?.play).toEqual({
    type: 'string',
    default: ui.EMBED_LABELS.play,
  });
  expect(errors(named, { play: 'Listen' })).toEqual([]);
  expect(errors(named, { nope: 'x' })).toEqual(['$.nope: not a setting']);
  // Without its set, any key of words.
  expect(settingToJsonSchema(field).additionalProperties).toEqual({
    type: 'string',
  });
  expect(typeof ui.settingsToJsonSchema).toBe('function');
});

test('no schema uses a keyword some AI apps refuse', () => {
  const refused = /"(\$ref|\$schema|oneOf|allOf|patternProperties)"/;
  for (const block of BLOCKS) {
    const text = JSON.stringify(settingsToJsonSchema(panel(block)));
    expect(text, block.id).not.toMatch(refused);
  }
});

/** `fields` with the editor's hints taken out, inside lists and groups. */
function withoutHints(fields: readonly SettingField[]): SettingField[] {
  return fields.map((field) => {
    const rest: Record<string, unknown> = { ...field };
    for (const hint of ['panel', 'when', 'control', 'optionIcons'])
      delete rest[hint];
    return ('fields' in field && field.fields
      ? { ...rest, fields: withoutHints(field.fields) }
      : rest) as unknown as SettingField;
  });
}

test('the editor’s hints don’t change what an agent is told (ui#133)', () => {
  let hinted = 0;
  const count = (fields: readonly SettingField[]): void =>
    fields.forEach((field) => {
      if ('panel' in field || 'when' in field || 'control' in field) hinted++;
      if ('fields' in field && field.fields) count(field.fields);
    });
  for (const block of BLOCKS) {
    count(panel(block));
    expect(JSON.stringify(settingsToJsonSchema(panel(block))), block.id).toBe(
      JSON.stringify(settingsToJsonSchema(withoutHints(panel(block))))
    );
  }
  expect(hinted).toBeGreaterThan(20);
});
