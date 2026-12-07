import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from '@playwright/test';
import { FaqList } from '../src/organisms/trust';
import type { SettingField } from '../src/system/settings';
import {
  BLOCKS,
  BLOCK_COMPONENT,
  appProps,
  sampleProps,
  withBuyLinks,
} from './setting-samples';

/*
 * Words a creator types on several lines keep their lines on the page: every
 * longText setting, at the top of a block or in a list's items, is drawn in
 * an element that keeps line breaks (whitespace-pre-line or pre-wrap). No
 * browser: the server's markup is read as a tree of tags.
 */

type Props = Record<string, unknown>;

/** Elements that never hold others, so they're never left open. */
const VOID = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
  'path',
  'circle',
  'rect',
  'line',
  'polyline',
  'polygon',
  'ellipse',
  'stop',
  'use',
]);

/**
 * Whether the text at `index` in `html` sits inside an element whose class
 * keeps line breaks, read from the tags open at that point.
 */
export function keepsLines(html: string, index: number): boolean {
  const open: string[] = [];
  const tag = /<(\/?)([a-zA-Z][\w-]*)([^>]*?)(\/?)>/g;
  let match: RegExpExecArray | null;
  while ((match = tag.exec(html)) && match.index < index) {
    const [, closing, name, attributes, selfClosing] = match;
    const lower = name.toLowerCase();
    if (closing) {
      const at = open.map((entry) => entry.split(' ')[0]).lastIndexOf(lower);
      if (at >= 0) open.length = at;
    } else if (!selfClosing && !VOID.has(lower)) {
      const className = attributes.match(/class="([^"]*)"/)?.[1] ?? '';
      open.push(`${lower} ${className}`);
    }
  }
  // A text box and <pre> keep line breaks of their own.
  return open.some(
    (entry) =>
      /^(textarea|pre) /.test(entry) ||
      /\bwhitespace-pre-(line|wrap)\b/.test(entry)
  );
}

/** Where each longText setting can be set: its path, and how to set it. */
function longTextPaths(
  fields: readonly SettingField[]
): { path: string; set: (props: Props, value: string) => Props }[] {
  const out: { path: string; set: (props: Props, value: string) => Props }[] =
    [];
  for (const field of fields) {
    if (field.forApp) continue;
    if (field.type === 'longText') {
      out.push({
        path: field.name,
        set: (props, value) => ({ ...props, [field.name]: value }),
      });
    }
    if (field.type === 'list' && field.of === 'longText') {
      out.push({
        path: `${field.name}[]`,
        set: (props, value) => {
          const items = (props[field.name] as unknown[] | undefined) ?? [];
          return { ...props, [field.name]: [value, ...items.slice(1)] };
        },
      });
    }
    if (field.type === 'list' && field.fields) {
      for (const inner of field.fields) {
        if (inner.type !== 'longText') continue;
        out.push({
          path: `${field.name}[].${inner.name}`,
          set: (props, value) => {
            const items = (props[field.name] as Props[] | undefined) ?? [];
            const first = items[0] ?? {};
            return {
              ...props,
              [field.name]: [
                { ...first, [inner.name]: value },
                ...items.slice(1),
              ],
            };
          },
        });
      }
    }
    if (field.type === 'group') {
      for (const inner of field.fields) {
        if (inner.type !== 'longText') continue;
        out.push({
          path: `${field.name}.${inner.name}`,
          set: (props, value) => ({
            ...props,
            [field.name]: {
              ...((props[field.name] as Props | undefined) ?? {}),
              [inner.name]: value,
            },
          }),
        });
      }
    }
  }
  return out;
}

/**
 * Settings whose words aren't drawn as text on the page, with where they go
 * instead.
 */
const NOT_DRAWN: Record<string, string> = {
  'save-contact.contact.address': 'Goes in the contact file, as ADR',
  'save-contact.contact.note': 'Goes in the contact file, as NOTE',
};

/** The state a setting shows in, where the sample doesn't show it. */
const SHOWN_WHEN: Record<string, Props> = {
  'countdown.doneContent': { to: '2020-01-01T00:00:00Z' },
  'locked-link.message': { mode: 'warning' },
  // The bubble, not the text box a visitor can change.
  'message-card.message': { editable: false },
  // A map tile shows only the place; the address is on the card.
  'map-card.address': { form: 'card' },
};

const LINES = 'First line here\nSecond line here';

test('the markup reader sees which element holds the text', () => {
  const html =
    '<div class="a"><p class="whitespace-pre-line">x<br/><b>y</b></p><span>z</span></div>';
  expect(keepsLines(html, html.indexOf('y'))).toBe(true);
  expect(keepsLines(html, html.indexOf('z'))).toBe(false);
  const box = '<label>a</label><textarea name="m">x\ny</textarea>';
  expect(keepsLines(box, box.indexOf('x'))).toBe(true);
  expect(keepsLines(box, box.indexOf('a'))).toBe(false);
});

for (const block of BLOCKS) {
  const paths = longTextPaths(block.settings as readonly SettingField[]);
  if (!paths.length) continue;
  test(`${block.id}: words on several lines keep their lines`, () => {
    const Component = BLOCK_COMPONENT(block);
    const full = withBuyLinks(block, sampleProps(block.settings, block.id));
    const lost: string[] = [];
    for (const { path, set } of paths) {
      const key = `${block.id}.${path}`;
      if (NOT_DRAWN[key]) continue;
      const html = renderToStaticMarkup(
        createElement(Component, {
          ...appProps(block),
          ...set({ ...full, ...SHOWN_WHEN[key] }, LINES),
        })
      );
      // Rich text draws each line break as <br/>, which keeps it anywhere.
      if (html.includes(LINES.replaceAll('\n', '<br/>'))) continue;
      const at = html.indexOf(LINES);
      if (at < 0) {
        lost.push(`${key}: not drawn as typed`);
      } else if (!keepsLines(html, at)) {
        lost.push(`${key}: drawn on one line`);
      }
    }
    expect(lost).toEqual([]);
  });
}

test('a typed FAQ answer draws links, bold and lines like a text block', () => {
  const html = renderToStaticMarkup(
    createElement(FaqList, {
      items: [
        {
          question: 'How do I join?',
          answer:
            'Book on the **class page**.\nThe link comes by email.\n\nSee [the schedule](https://example.com/schedule).',
        },
        {
          question: 'Is it safe?',
          answer: 'Not [this](javascript:alert(1)) one.',
        },
      ],
    })
  );
  expect(html).toContain('href="https://example.com/schedule"');
  expect(html).toContain('>the schedule</a>');
  expect(html).not.toContain('[the schedule]');
  expect(html).toContain('<strong>class page</strong>');
  expect(html).toContain(
    'Book on the <strong>class page</strong>.<br/>The link'
  );
  // An unsafe address keeps its words and is no link.
  expect(html).toContain('Not this one.');
  expect(html).not.toContain('javascript:');
});
