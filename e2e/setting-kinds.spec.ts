import { expect, test } from '@playwright/test';
import * as ui from '../src';
import { settingToJsonSchema } from '../src/system/json-schema';
import { MAX_SECTION_CSS } from '../src/system/custom-style';
import { OWN_ICON_MAX } from '../src/system/own-icon';
import { BLOCKS as REGISTRY, type BlockInfo } from '../src/system/registry';
import {
  EMAIL_MAX_LENGTH,
  LOOK_SETTINGS,
  TEXT_KINDS,
  TEXT_LIMITS,
  fitsSetting,
  textProblem,
  type SettingField,
  type TextSetting,
} from '../src/system/settings';
import { cleanUsername } from '../src/system/social';

/*
 * Plain checks of what a text field may hold: its most characters and, for
 * an email, a phone number or a username, what it has to be. No browser.
 */

/** Every field, with its path and the fields beside it. */
function* walk(
  fields: readonly SettingField[],
  path: string
): Generator<[string, SettingField, readonly SettingField[]]> {
  for (const field of fields) {
    const at = `${path}.${field.name}`;
    yield [at, field, fields];
    if ((field.type === 'list' || field.type === 'group') && field.fields) {
      yield* walk(field.fields, at);
    }
  }
}

const BLOCKS: readonly BlockInfo[] = REGISTRY;
const everyField = () => [
  ...walk(LOOK_SETTINGS, 'look'),
  ...BLOCKS.flatMap((block) => [...walk(block.settings, block.id)]),
];

/** A block's field by its path, as ['save-contact', 'contact', 'email']. */
function fieldAt(block: string, ...names: string[]): SettingField {
  let fields: readonly SettingField[] = ui.blockInfo(block)!.settings;
  let found: SettingField | undefined;
  for (const name of names) {
    found = fields.find((one) => one.name === name);
    if (!found) throw new Error(`${block}.${names.join('.')} not found`);
    if (found.type === 'group' || found.type === 'list') {
      fields = found.fields ?? [];
    }
  }
  return found!;
}

const text = (extra: Partial<TextSetting> = {}): TextSetting => ({
  name: 'x',
  label: 'X',
  type: 'text',
  ...extra,
});

test('every text field, and every list of text, has a most-characters limit', () => {
  let count = 0;
  for (const [at, field, beside] of everyField()) {
    if (field.type === 'text' || field.type === 'longText') {
      count += 1;
      expect(field.maxLength, at).toBeGreaterThan(0);
      // Words stop at TEXT_LIMITS.long; a custom style is code, with its
      // own cap (MAX_SECTION_CSS, Levuche/app#728), and so is an own
      // icon (OWN_ICON_MAX, ui#325).
      expect(field.maxLength!, at).toBeLessThanOrEqual(
        field.kind === 'sectionCss'
          ? MAX_SECTION_CSS
          : field.kind === 'iconSvg'
            ? OWN_ICON_MAX
            : TEXT_LIMITS.long
      );
      if (field.minLength !== undefined) {
        expect(field.minLength, at).toBeLessThanOrEqual(field.maxLength!);
      }
      // Words that run to paragraphs get room for them.
      if (field.type === 'longText') {
        expect(field.maxLength!, at).toBeGreaterThanOrEqual(TEXT_LIMITS.short);
      }
      if (field.kind) expect(TEXT_KINDS, at).toContain(field.kind);
      // A kind that reads another field names a choice beside it.
      if (field.kindFrom) {
        const from = beside.find((one) => one.name === field.kindFrom);
        expect(from?.type, at).toBe('choice');
      }
    }
    if (
      field.type === 'list' &&
      (field.of === 'text' || field.of === 'longText')
    ) {
      expect(field.maxLength, at).toBeGreaterThan(0);
    }
  }
  expect(count).toBeGreaterThan(250);
});

test('the shared limits are the numbers the issue asked for', () => {
  expect(TEXT_LIMITS).toEqual({
    label: 40,
    name: 80,
    title: 120,
    short: 300,
    long: 2000,
  });
  expect(ui.TEXT_LIMITS).toBe(TEXT_LIMITS);
  expect(ui.EMAIL_MAX_LENGTH).toBe(254);
  expect(ui.PHONE_MAX_LENGTH).toBe(30);
  expect(ui.textProblem).toBe(textProblem);
  expect(ui.cleanUsername).toBe(cleanUsername);
});

test('the contact fields say what they hold', () => {
  expect(fieldAt('save-contact', 'contact', 'email')).toMatchObject({
    kind: 'email',
    maxLength: EMAIL_MAX_LENGTH,
  });
  expect(fieldAt('save-contact', 'contact', 'phone')).toMatchObject({
    kind: 'phone',
  });
  expect(fieldAt('social-card', 'handle')).toMatchObject({
    kind: 'username',
    kindFrom: 'platform',
  });
  expect(fieldAt('message-card', 'to')).toMatchObject({
    kind: 'messageTarget',
    kindFrom: 'channel',
  });
  expect(fieldAt('creator-header', 'name')).toMatchObject({
    maxLength: TEXT_LIMITS.name,
  });
});

test('length is counted in characters, after trimming, and empty fits', () => {
  const field = text({ maxLength: 5, minLength: 2 });
  expect(textProblem(field, 'hello')).toBeNull();
  expect(textProblem(field, '  hello  ')).toBeNull();
  expect(textProblem(field, 'hello!')).toBe('too-long');
  // Each emoji is one character, however many code units it takes.
  expect(textProblem(field, '😀😀😀😀😀')).toBeNull();
  expect(textProblem(field, 'a')).toBe('too-short');
  // Left empty is left out: a required field is asked for apart from this.
  expect(textProblem(field, '')).toBeNull();
  expect(textProblem(field, '   ')).toBeNull();
  expect(textProblem(field, 3)).toBe('not-text');
  expect(textProblem(field, undefined)).toBe('not-text');
  expect(fitsSetting(field, 'hello!')).toBe(false);
  expect(fitsSetting(text(), 'x'.repeat(10_000))).toBe(true);
});

test('an email field takes only an email address', () => {
  const field = text({ kind: 'email' });
  expect(textProblem(field, 'hello@example.com')).toBeNull();
  expect(textProblem(field, ' Hello@Example.COM ')).toBeNull();
  for (const bad of [
    'not an email',
    'a@b',
    'a@b.com?bcc=x@y.com',
    'a@b.com, c@d.com',
    '@example.com',
  ]) {
    expect(textProblem(field, bad), bad).toBe('not-an-email');
  }
});

test('a phone field asks for the country code', () => {
  const field = text({ kind: 'phone' });
  expect(textProblem(field, '+91 98765 43210')).toBeNull();
  expect(textProblem(field, '0091 98765 43210')).toBeNull();
  expect(textProblem(field, '98765 43210')).toBe('country-code');
  expect(textProblem(field, 'call me maybe')).toBe('not-a-phone');
  expect(textProblem(field, '+91 98765 43210 ext 4')).toBe('not-a-phone');
});

test('a username is checked for the platform beside it', () => {
  const handle = fieldAt('social-card', 'handle');
  const fits = (platform: string, value: string) =>
    fitsSetting(handle, value, { platform });
  expect(fits('instagram', '@desi.origins')).toBe(true);
  expect(fits('instagram', 'bad handle with spaces')).toBe(false);
  expect(fits('instagram', 'evil.com/x')).toBe(false);
  expect(fits('substack', 'desi_origins')).toBe(false);
  expect(fits('substack', 'desiorigins')).toBe(true);
  // A Discord server's name is only shown as words.
  expect(fits('discord', 'Desi Origins Club')).toBe(true);
  expect(fits('discord', 'line\nbreak')).toBe(false);
  // With no platform beside it, a plain name.
  expect(fitsSetting(handle, 'desi.origins')).toBe(true);
  expect(fitsSetting(handle, 'two words')).toBe(false);
  expect(textProblem(handle as TextSetting, 'two words')).toBe(
    'not-a-username'
  );
});

test('cleanUsername keeps a name a platform takes, and nothing else', () => {
  expect(cleanUsername('x', '@@desiorigins ')).toBe('desiorigins');
  expect(cleanUsername('linkedin', 'asha-menon')).toBe('asha-menon');
  expect(cleanUsername('instagram', 'a..b')).toBeNull();
  expect(cleanUsername('instagram', '')).toBeNull();
  expect(cleanUsername('spotify', 'Asha & the Chai Band')).toBe(
    'Asha & the Chai Band'
  );
  expect(cleanUsername('spotify', 'x'.repeat(101))).toBeNull();
  expect(cleanUsername(null, 'desi_origins')).toBe('desi_origins');
  expect(cleanUsername(null, 'javascript:alert(1)')).toBeNull();
  expect(cleanUsername(null, 42)).toBeNull();
});

test('where a message goes is checked for its channel', () => {
  const to = fieldAt('message-card', 'to') as TextSetting;
  const problem = (channel: string, value: string) =>
    textProblem(to, value, { channel });
  expect(problem('whatsapp', '+91 98765 43210')).toBeNull();
  expect(problem('whatsapp', 'hello there')).toBe('not-a-phone');
  expect(problem('whatsapp', '98765 43210')).toBe('country-code');
  expect(problem('sms', '+44 7700 900123')).toBeNull();
  expect(problem('telegram', '@desi_origins')).toBeNull();
  expect(problem('telegram', '+91 98765 43210')).toBeNull();
  expect(problem('telegram', 'no')).toBe('not-a-username');
  expect(problem('messenger', 'desi.origins')).toBeNull();
  expect(problem('email', 'hello@example.com')).toBeNull();
  expect(problem('email', 'hello there')).toBe('not-an-email');
  // With no channel beside it, it has to work on one of them.
  expect(textProblem(to, '+91 98765 43210')).toBeNull();
  expect(textProblem(to, 'hello there')).toBe('not-a-username');
});

test('a block’s own values are read beside a field inside a group or list', () => {
  const contact = fieldAt('save-contact', 'contact');
  expect(
    fitsSetting(contact, {
      name: 'Asha',
      email: 'asha@example.com',
      phone: '+91 98765 43210',
    })
  ).toBe(true);
  expect(fitsSetting(contact, { name: 'Asha', email: 'not an email' })).toBe(
    false
  );
  expect(fitsSetting(contact, { name: 'Asha', phone: 'call me maybe' })).toBe(
    false
  );
  expect(fitsSetting(contact, { name: 'x'.repeat(500) })).toBe(false);
  const list: SettingField = {
    name: 'accounts',
    label: 'Accounts',
    type: 'list',
    fields: [
      {
        name: 'platform',
        label: 'Where',
        type: 'choice',
        options: ['x', 'discord'],
      },
      {
        name: 'handle',
        label: 'Username',
        type: 'text',
        maxLength: 100,
        kind: 'username',
        kindFrom: 'platform',
      },
    ],
  };
  expect(
    fitsSetting(list, [
      { platform: 'x', handle: 'desiorigins' },
      { platform: 'discord', handle: 'Desi Origins Club' },
    ])
  ).toBe(true);
  expect(
    fitsSetting(list, [{ platform: 'x', handle: 'Desi Origins Club' }])
  ).toBe(false);
  const words: SettingField = {
    name: 'items',
    label: 'Words',
    type: 'list',
    of: 'text',
    maxLength: 5,
  };
  expect(fitsSetting(words, ['short', 'tiny'])).toBe(true);
  expect(fitsSetting(words, ['far too long'])).toBe(false);
});

test('a time zone field takes only a time zone’s name', () => {
  expect(fieldAt('event-card', 'timeZone')).toMatchObject({ kind: 'timeZone' });
  expect(fieldAt('local-time', 'timeZone')).toMatchObject({
    kind: 'timeZone',
  });
  const zone = text({ kind: 'timeZone' });
  expect(textProblem(zone, 'Asia/Kolkata')).toBeNull();
  expect(textProblem(zone, ' Europe/London ')).toBeNull();
  expect(textProblem(zone, 'UTC')).toBeNull();
  expect(textProblem(zone, '')).toBeNull();
  expect(textProblem(zone, 'Asia/Kolkatta')).toBe('not-a-time-zone');
  expect(textProblem(zone, 'India')).toBe('not-a-time-zone');
  expect(textProblem(zone, '+05:30')).toBe('not-a-time-zone');
  expect(fitsSetting(zone, 'Asia/Kolkatta')).toBe(false);
  expect(fitsSetting(zone, 'Asia/Kolkata')).toBe(true);
});

test('every time zone field is marked, and offers names that fit', () => {
  for (const block of REGISTRY) {
    for (const [at, field] of walk(block.settings, block.id)) {
      if (field.name === 'timeZone') {
        expect(field, at).toMatchObject({ type: 'text', kind: 'timeZone' });
      }
    }
  }
  const names = ui.timeZoneNames();
  expect(names).toContain('Asia/Kolkata');
  expect(names).toContain('UTC');
  expect([...names].sort()).toEqual([...names]);
  const zone = text({ kind: 'timeZone' });
  for (const name of names) expect(textProblem(zone, name), name).toBeNull();
  expect(settingToJsonSchema(zone).description).toContain('Asia/Kolkata');
});

test('an agent is told the same limits and kinds', () => {
  const email = settingToJsonSchema(
    fieldAt('save-contact', 'contact', 'email')
  );
  expect(email).toMatchObject({
    type: 'string',
    format: 'email',
    maxLength: EMAIL_MAX_LENGTH,
  });
  const phone = settingToJsonSchema(
    fieldAt('save-contact', 'contact', 'phone')
  );
  expect(phone.description).toContain('country code');
  const handle = settingToJsonSchema(fieldAt('social-card', 'handle'));
  expect(handle.description).toContain('"platform"');
  expect(handle.maxLength).toBe(TEXT_LIMITS.name);
  const title = settingToJsonSchema(text({ maxLength: 120, minLength: 2 }));
  expect(title).toMatchObject({ maxLength: 120, minLength: 2 });
  expect(title.format).toBeUndefined();
});
