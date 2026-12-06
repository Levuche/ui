import { expect, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import {
  FormSection,
  MAX_PAGE_STATES,
  STATE_COOKIE,
  blockShows,
  changedStates,
  cleanShowWhen,
  lookProps,
  pageStates,
  readStateCookie,
  settingsToJsonSchema,
  shownBlocks,
  stateChange,
  stateCookieValue,
  stateLink,
  stateName,
  isSafeHref,
  type FormField,
} from '../src';
import { LOOK_SETTINGS } from '../src/system/settings';
import {
  BLOCKS,
  BLOCK_COMPONENT,
  appProps,
  leastProps,
  sampleProps,
  withBuyLinks,
} from './setting-samples';

/* Page states after a visitor action (C14). No browser. */

type Props = Record<string, unknown>;

const html = (block: (typeof BLOCKS)[number], props: Props) =>
  renderToString(
    createElement(BLOCK_COMPONENT(block), { ...appProps(block), ...props })
  );

/** A block's samples without the new setting: a page saved before it. */
const saved = (block: (typeof BLOCKS)[number]) =>
  [
    withBuyLinks(block, sampleProps(block.settings, block.id)),
    leastProps(block.settings, block.id),
  ].map((props) => {
    const clean = { ...props };
    delete clean.showWhen;
    return clean;
  });

test('state names are kept to letters, digits and single dashes', () => {
  expect(stateName('answered')).toBe('answered');
  expect(stateName('  Answered Form! ')).toBe('answered-form');
  expect(stateName('Café signup')).toBe('cafe-signup');
  expect(stateName('--a--b--')).toBe('a-b');
  expect(stateName('x'.repeat(50))).toHaveLength(32);
  for (const nothing of ['', '   ', '!!', '日本', 7, null, undefined, {}]) {
    expect(stateName(nothing), String(nothing)).toBe('');
  }
});

test('when a section shows: always without a state, after or before it', () => {
  expect(cleanShowWhen(undefined)).toBeNull();
  expect(cleanShowWhen({})).toBeNull();
  expect(cleanShowWhen({ state: '  ' })).toBeNull();
  expect(cleanShowWhen('answered')).toBeNull();
  expect(cleanShowWhen(['answered'])).toBeNull();
  expect(cleanShowWhen({ state: 'Answered' })).toEqual({
    state: 'answered',
    show: 'after',
  });
  expect(cleanShowWhen({ state: 'answered', show: 'sometimes' })).toEqual({
    state: 'answered',
    show: 'after',
  });
  expect(blockShows(undefined, [])).toBe(true);
  expect(blockShows({ state: 'answered' }, [])).toBe(false);
  expect(blockShows({ state: 'answered' }, ['answered'])).toBe(true);
  expect(blockShows({ state: 'answered', show: 'before' }, [])).toBe(true);
  expect(blockShows({ state: 'answered', show: 'before' }, ['answered'])).toBe(
    false
  );
  expect(blockShows({ state: 'Answered' }, new Set(['answered']))).toBe(true);
});

test('shownBlocks leaves out what the states hide, and keeps the list when nothing is', () => {
  const blocks = [
    { id: 'form', props: { showWhen: { state: 'answered', show: 'before' } } },
    { id: 'thanks', props: { showWhen: { state: 'answered' } } },
    { id: 'always', props: {} },
    { id: 'none' },
  ];
  expect(shownBlocks(blocks, []).map((block) => block.id)).toEqual([
    'form',
    'always',
    'none',
  ]);
  expect(shownBlocks(blocks, ['answered']).map((block) => block.id)).toEqual([
    'thanks',
    'always',
    'none',
  ]);
  const plain = [{ props: {} }, { props: { title: 'Hi' } }];
  expect(shownBlocks(plain, ['answered'])).toBe(plain);
});

test('a link turns states on with ?state=name and off with ?state=-name', () => {
  expect(stateChange('/about')).toBeNull();
  expect(stateChange('?other=1')).toBeNull();
  expect(stateChange('?state=answered')).toEqual({
    on: ['answered'],
    off: [],
  });
  expect(stateChange('/thanks?state=-answered#top')).toEqual({
    on: [],
    off: ['answered'],
  });
  expect(stateChange('?state=paid,-answered&state=Signed%20Up')).toEqual({
    on: ['paid', 'signed-up'],
    off: ['answered'],
  });
  // Turned on and off at once, it ends off: the way back wins.
  expect(stateChange('?state=a,-a')).toEqual({ on: [], off: ['a'] });
  expect(stateChange(new URL('https://ana.levuche.page/?state=x'))).toEqual({
    on: ['x'],
    off: [],
  });
  expect(stateChange(new URLSearchParams('state=!!'))).toEqual({
    on: [],
    off: [],
  });
});

test('the links a creator writes are safe links on the same page or site', () => {
  expect(stateLink('Answered')).toBe('?state=answered');
  expect(stateLink('answered', { off: true })).toBe('?state=-answered');
  expect(stateLink('answered', { path: '/guides' })).toBe(
    '/guides?state=answered'
  );
  // Never another site.
  expect(stateLink('answered', { path: '//evil.example' })).toBe(
    '?state=answered'
  );
  expect(stateLink('!!')).toBe('');
  for (const link of ['?state=answered', '?state=-answered']) {
    expect(isSafeHref(link)).toBe(true);
  }
});

test('a visitor keeps at most a few states, newest last, in one cookie', () => {
  expect(changedStates(['a', 'b'], { on: ['c'], off: ['a'] })).toEqual([
    'b',
    'c',
  ]);
  // Turned on again, a state moves to the end, kept longest.
  expect(changedStates(['a', 'b'], { on: ['a'], off: [] })).toEqual(['b', 'a']);
  const many = Array.from({ length: 12 }, (_, index) => `s${index}`);
  const kept = changedStates(many, null);
  expect(kept).toHaveLength(MAX_PAGE_STATES);
  expect(kept.at(-1)).toBe('s11');
  expect(stateCookieValue(['answered', 'paid'])).toBe('answered.paid');
  expect(
    readStateCookie(`theme=dark; ${STATE_COOKIE}=answered.paid; x=1`)
  ).toEqual(['answered', 'paid']);
  // A cookie written by hand can only name states.
  expect(
    readStateCookie(`${STATE_COOKIE}=answered.<script>.Paid.ok-1`)
  ).toEqual(['answered', 'ok-1']);
  expect(readStateCookie('')).toEqual([]);
  expect(readStateCookie(null)).toEqual([]);
  expect(readStateCookie('page_state_x=answered')).toEqual([]);
});

test('pageStates finds every state a page uses, and none on a plain page', () => {
  const blocks = [
    {
      props: {
        setsState: 'Answered',
        showWhen: { state: 'answered', show: 'before' },
        next: '/thanks?state=booked',
      },
    },
    {
      props: {
        actions: [
          { label: 'Unlock', href: '?state=unlocked' },
          { label: 'Back', href: '?state=-answered' },
        ],
      },
    },
    // A link to another site sets nothing here.
    { props: { href: 'https://example.com/?state=elsewhere' } },
    { props: { showWhen: { state: 'thanks' } } },
  ];
  expect(pageStates(blocks)).toEqual([
    'answered',
    'booked',
    'unlocked',
    'thanks',
  ]);
  expect(pageStates([{ props: { title: 'Hi', href: '/about' } }])).toEqual([]);
});

test('the shared setting is on every section, with plain words', () => {
  const field = LOOK_SETTINGS.find((item) => item.name === 'showWhen');
  expect(field?.type).toBe('group');
  const schema = settingsToJsonSchema(LOOK_SETTINGS) as {
    properties: Record<string, { title?: string; properties?: object }>;
  };
  expect(schema.properties.showWhen.title).toBe('Show after a visitor action');
  expect(Object.keys(schema.properties.showWhen.properties ?? {})).toEqual([
    'state',
    'show',
  ]);
});

test('a section marks when it shows, and nothing else changes', () => {
  expect(lookProps('link-card')['data-show-when']).toBeUndefined();
  expect(
    lookProps('link-card', { showWhen: { state: 'Answered' } })[
      'data-show-when'
    ]
  ).toBe('after answered');
  expect(
    lookProps('link-card', { showWhen: { state: 'a', show: 'before' } })[
      'data-show-when'
    ]
  ).toBe('before a');
});

test('an existing page renders exactly as before: no `showWhen`, or one with no state, changes nothing', () => {
  for (const block of BLOCKS) {
    for (const props of saved(block)) {
      const before = html(block, props);
      for (const showWhen of [
        undefined,
        null,
        {},
        { state: '' },
        { state: '!!', show: 'before' },
        'answered',
        7,
      ]) {
        expect(
          html(block, { ...props, showWhen }),
          `${block.id} ${JSON.stringify(showWhen)}`
        ).toBe(before);
      }
      // With a state, only the mark is added.
      const marked = html(block, {
        ...props,
        showWhen: { state: 'answered' },
      });
      expect(marked.replace(' data-show-when="after answered"', '')).toBe(
        before
      );
    }
  }
});

test('the state a form turns on is read by the app and never drawn', () => {
  const fields: FormField[] = [
    { label: 'Your email', type: 'email', required: true },
  ];
  const plain = renderToString(createElement(FormSection, { fields }));
  const sets = renderToString(
    createElement(FormSection, { fields, setsState: 'answered' })
  );
  expect(sets).toBe(plain);
});
