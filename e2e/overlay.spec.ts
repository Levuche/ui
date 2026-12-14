import { expect, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import {
  LINK_BEHAVIOR_SETTINGS,
  LINK_OPENS,
  LinkCard,
  SiteLink,
  SiteOverlay,
  TextBlock,
  linkOverlay,
  overlayName,
  overlayTarget,
  pageOverlays,
  settingsToJsonSchema,
  withoutEmptyOverlays,
  type SettingField,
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

/* Sheets and pop-ups over the page from any link (C6). No browser. */

type Props = Record<string, unknown>;

/** A setting value with every `opens` taken out, at any depth. */
function withoutOpens(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(withoutOpens);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value as Props)
      .filter(([key]) => key !== 'opens')
      .map(([key, child]) => [key, withoutOpens(child)])
  );
}

/** A setting value with every link given `opens`, at any depth. */
function withOpens(value: unknown, opens: unknown): unknown {
  if (Array.isArray(value)) return value.map((item) => withOpens(item, opens));
  if (!value || typeof value !== 'object') return value;
  const record = Object.fromEntries(
    Object.entries(value as Props).map(([key, child]) => [
      key,
      key === 'opens' ? child : withOpens(child, opens),
    ])
  );
  return 'opens' in (value as Props) ? { ...record, opens } : record;
}

const html = (block: (typeof BLOCKS)[number], props: Props) =>
  renderToString(
    createElement(BLOCK_COMPONENT(block), { ...appProps(block), ...props })
  );

/** A block's samples without the new settings: a page saved before them. */
const saved = (block: (typeof BLOCKS)[number]) =>
  [
    withBuyLinks(block, sampleProps(block.settings, block.id)),
    leastProps(block.settings, block.id),
  ].map((props) => {
    const clean = withoutOpens(props) as Props;
    delete clean.overlay;
    return clean;
  });

test('every link setting takes the same shared `opens`', () => {
  const opens = LINK_BEHAVIOR_SETTINGS.find((field) => field.name === 'opens');
  expect(opens?.type).toBe('group');
  // Wherever a link has its other behaviour (`nofollow`), it has `opens` too.
  const check = (list: readonly SettingField[], where: string) => {
    if (list.some((field) => field.name === 'nofollow')) {
      expect(list, where).toContain(opens);
    }
    for (const field of list) {
      if (field.type === 'list' || field.type === 'group') {
        check(field.fields ?? [], `${where}.${field.name}`);
      }
    }
  };
  for (const block of BLOCKS) {
    check(block.settings as readonly SettingField[], block.id);
  }
});

test('an existing page renders exactly as before: no `opens`, `page` or junk changes nothing', () => {
  for (const block of BLOCKS) {
    for (const props of saved(block)) {
      const before = html(block, props);
      for (const opens of [
        { as: 'page' },
        {},
        null,
        'sheet',
        42,
        { as: 'drawer' },
        { title: 'Pick one' },
      ]) {
        expect(
          html(block, withOpens(props, opens) as Props),
          `${block.id} ${JSON.stringify(opens)}`
        ).toBe(before);
      }
      // A sheet asked for on a link to another site goes there as usual.
      expect(
        html(block, withOpens(props, { as: 'sheet' }) as Props),
        `${block.id} sheet to another site`
      ).toBe(before);
      // A section with no pop-up name, or one with no letters, stays on the page.
      for (const overlay of [undefined, '', '   ', '!!', 7, null]) {
        expect(html(block, { ...props, overlay }), `${block.id}`).toBe(before);
      }
    }
  }
});

test('a link to #name with `opens` is a button that opens its dialog, with no script', () => {
  const page = renderToString(
    createElement(
      SiteLink,
      {
        href: '#guides',
        opens: { as: 'sheet', title: 'Pick your guide' },
        action: 'guides',
        target: '_blank',
        className: 'flex',
      },
      'Guides'
    )
  );
  const overlay = linkOverlay('#guides', {
    as: 'sheet',
    title: 'Pick your guide',
  })!;
  expect(page).toMatch(/^<button /);
  expect(page).toContain('type="button"');
  expect(page).toContain(`commandfor="${overlay.id}"`);
  expect(page).toContain('command="show-modal"');
  expect(page.toLowerCase()).toContain(`popovertarget="${overlay.id}"`);
  expect(page).toContain('aria-haspopup="dialog"');
  expect(page).toContain('data-opens="sheet"');
  expect(page).toContain('data-action="guides"');
  expect(page).toContain('class="flex"');
  // Nothing a link alone takes.
  expect(page).not.toContain('href=');
  expect(page).not.toContain('target=');
});

test('only an address on this page or site can open over it', () => {
  expect(overlayTarget('#Pick a Guide')).toBe('#pick-a-guide');
  expect(overlayTarget('/guides?ref=x#top')).toBe('/guides');
  for (const elsewhere of [
    'https://example.com/guides',
    '//evil.example/x',
    '/\\evil.example',
    'mailto:me@example.com',
    'javascript:alert(1)',
    '#',
    '#!!',
    '',
    null,
  ]) {
    expect(overlayTarget(elsewhere), String(elsewhere)).toBeUndefined();
    expect(linkOverlay(elsewhere, { as: 'popup' })).toBeNull();
  }
  expect([...LINK_OPENS]).toEqual(['page', 'sheet', 'popup']);
  // The same overlay gets the same id, a different heading another.
  const a = linkOverlay('#guides', { as: 'sheet' })!;
  expect(linkOverlay('#Guides', { as: 'sheet' })!.id).toBe(a.id);
  expect(linkOverlay('#guides', { as: 'popup' })!.id).not.toBe(a.id);
  expect(linkOverlay('#guides', { as: 'sheet', title: 'Hi' })!.id).not.toBe(
    a.id
  );
  expect(a.id).toMatch(/^overlay-guides-[a-z0-9]+$/);
});

test('a card’s own button (C2) opens a pop-up too', () => {
  const page = renderToString(
    createElement(TextBlock, {
      text: 'Book a free call.',
      actions: [
        { label: 'Book now', href: '#book', opens: { as: 'popup' } },
        { label: 'Read more', href: 'https://example.com/more' },
      ],
    })
  );
  expect(page).toContain('data-opens="popup"');
  expect(page).toContain('command="show-modal"');
  // The second button is still a link.
  expect(page).toContain('href="https://example.com/more"');
});

test('a section set to show in a pop-up names it, as a link would', () => {
  expect(overlayName('Pick a Guide!')).toBe('pick-a-guide');
  expect(overlayName('  ')).toBe('');
  const page = renderToString(
    createElement(LinkCard, {
      href: 'https://example.com/naming',
      title: 'Naming',
      overlay: 'Guides',
    })
  );
  expect(page).toContain('data-overlay="guides"');
});

test('the page finds each sheet its links open once, wherever the link is', () => {
  const blocks = [
    {
      props: {
        href: '#guides',
        title: 'Guides from $12',
        opens: { as: 'sheet' },
      },
    },
    {
      props: {
        actions: [
          { label: 'See guides', href: '#guides', opens: { as: 'sheet' } },
          {
            label: 'Book',
            href: '#book',
            opens: { as: 'popup', title: 'Book' },
          },
          {
            label: 'Away',
            href: 'https://example.com',
            opens: { as: 'popup' },
          },
        ],
      },
    },
    {
      props: {
        links: [{ href: '/terms', label: 'Terms', opens: { as: 'popup' } }],
      },
    },
    { props: { href: '#plain', title: 'Just a link' } },
  ];
  const found = pageOverlays(blocks);
  expect(found.map((one) => [one.target, one.kind, one.title])).toEqual([
    // A sheet with no heading takes the words of the first link to it.
    ['#guides', 'sheet', 'Guides from $12'],
    ['#book', 'popup', 'Book'],
    ['/terms', 'popup', 'Terms'],
  ]);
  // A loop in the settings doesn't hang it.
  const loop: Props = { href: '#x', opens: { as: 'popup' } };
  loop.self = loop;
  expect(pageOverlays([{ props: loop }])).toHaveLength(1);
});

test('a link to a pop-up with nothing in it goes to its address as usual', () => {
  const props = {
    href: '#empty',
    opens: { as: 'sheet' },
    actions: [
      { label: 'Full', href: '#guides', opens: { as: 'popup' } },
      { label: 'Empty', href: '#none', opens: { as: 'popup' } },
    ],
  };
  const clean = withoutEmptyOverlays(props, (target) => target === '#guides');
  expect(clean).toEqual({
    href: '#empty',
    actions: [
      { label: 'Full', href: '#guides', opens: { as: 'popup' } },
      { label: 'Empty', href: '#none' },
    ],
  });
  // Nothing to drop: the same object back.
  expect(withoutEmptyOverlays(props, () => true)).toBe(props);
});

test('the dialog is named by its heading, closes with its button, and opens as a modal', () => {
  const overlay = linkOverlay('#guides', {
    as: 'sheet',
    title: 'Pick your guide',
    subtitle: 'Each one is a PDF.',
  })!;
  const page = renderToString(
    createElement(SiteOverlay, {
      overlay,
      children: createElement('p', null, 'Inside'),
    })
  );
  expect(page).toMatch(new RegExp(`^<dialog id="${overlay.id}"`));
  expect(page).toContain('popover="auto"');
  expect(page).toContain('closedby="any"');
  expect(page).toContain('data-overlay-kind="sheet"');
  expect(page).toContain(`aria-labelledby="${overlay.id}-title"`);
  expect(page).toContain(`aria-describedby="${overlay.id}-subtitle"`);
  expect(page).toContain(`<h2 id="${overlay.id}-title"`);
  expect(page).toContain('Pick your guide');
  expect(page).toContain('Each one is a PDF.');
  expect(page).toContain('Inside');
  // The close button closes this dialog, in the page's words.
  expect(page).toContain('command="close"');
  expect(page).toContain('aria-label="Close"');
  // Without a heading it still has a name.
  const bare = renderToString(
    createElement(SiteOverlay, {
      overlay: linkOverlay('#x', { as: 'popup' })!,
      children: 'Inside',
    })
  );
  expect(bare).toContain('aria-label="More"');
  expect(bare).not.toContain('<h2');
  expect(bare).not.toContain('aria-describedby');
});

test('an agent is told what `opens` and a section’s pop-up name take, in plain words', () => {
  const schema = settingsToJsonSchema(
    BLOCKS.find((b) => b.id === 'link-card')!.settings
  ) as { properties: Record<string, Record<string, unknown>> };
  const opens = schema.properties.opens as {
    type: string;
    description: string;
    additionalProperties: boolean;
    properties: Record<string, { enum?: unknown[]; description?: string }>;
  };
  expect(opens.type).toBe('object');
  expect(opens.description).toContain('#name');
  expect(opens.additionalProperties).toBe(false);
  expect(opens.properties.as.enum).toEqual(['page', 'sheet', 'popup']);
  expect(Object.keys(opens.properties)).toEqual([
    'as',
    'title',
    'subtitle',
    // The sheet's own look (ui#327, e2e/price-pill.spec.ts).
    'titleWeight',
    'handle',
    'divider',
    // How it moves (ui#320, e2e/sheet-motion.spec.ts).
    'motion',
  ]);
  const look = settingsToJsonSchema(
    LOOK_SETTINGS as unknown as readonly SettingField[]
  ) as { properties: Record<string, { type: string; description: string }> };
  expect(look.properties.overlay.type).toBe('string');
  expect(look.properties.overlay.description).toContain('#guides');
});
