import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from '@playwright/test';
import { SiteLink } from '../src/atoms/link';
import { CreatorTheme } from '../src/system/theme';
import {
  PAID_LINK_OPTIONS,
  linkAttrs,
  paidLinkLabel,
} from '../src/system/href';
import { fitsSetting, type SettingField } from '../src/system/settings';
import { WORDS_DE } from '../src/system/words/de';
import { WORDS_EN } from '../src/system/words/en';
import { WORDS_ES } from '../src/system/words/es';
import { WORDS_FR } from '../src/system/words/fr';
import { WORDS_HI } from '../src/system/words/hi';
import { WORDS_PT } from '../src/system/words/pt';
import {
  BLOCKS,
  BLOCK_COMPONENT,
  appProps,
  sampleProps,
  withBuyLinks,
} from './setting-samples';

/*
 * A paid or affiliate link shows visitors a label (ui#156): advertising
 * rules ask for it where the link is, and rel="sponsored" alone is only
 * for search engines. No browser.
 */

const html = (type: unknown, props: object, children?: unknown) =>
  renderToStaticMarkup(createElement(type as never, props, children as never));

const LABEL = /<span data-paid-link=""[^>]*>([^<]*)<\/span>/g;
const labels = (out: string) => [...out.matchAll(LABEL)].map((m) => m[1]);

test('the setting says which label a link shows', () => {
  expect(paidLinkLabel(undefined)).toBeNull();
  expect(paidLinkLabel(false)).toBeNull();
  expect(paidLinkLabel('hidden')).toBeNull();
  expect(paidLinkLabel(true)).toBe('ad');
  expect(paidLinkLabel('affiliate')).toBe('affiliate');
  // A value this doesn't know still counts as paid: the label stays.
  expect(paidLinkLabel('yes')).toBe('ad');
  expect(PAID_LINK_OPTIONS).toEqual([false, true, 'affiliate', 'hidden']);
});

test('every kind of paid link still tells search engines', () => {
  for (const sponsored of [true, 'affiliate', 'hidden'] as const) {
    expect(linkAttrs('https://a.com', { sponsored })?.rel).toContain(
      'sponsored'
    );
  }
  expect(linkAttrs('https://a.com', { sponsored: false })?.rel).not.toContain(
    'sponsored'
  );
});

test('a paid link shows its label inside the link, after its words', () => {
  const ad = html(SiteLink, { href: 'https://a.com', sponsored: true }, 'Shop');
  expect(labels(ad)).toEqual(['Ad']);
  // Inside the <a>, so a screen reader reads it with the link's name.
  expect(ad).toMatch(/^<a [^>]*rel="[^"]*sponsored[^"]*"[^>]*>Shop<span /);
  expect(ad.endsWith('</span></a>')).toBe(true);
  const affiliate = html(
    SiteLink,
    { href: 'https://a.com', sponsored: 'affiliate' },
    'Shop'
  );
  expect(labels(affiliate)).toEqual(['Affiliate']);
});

test('a link named by aria-label reads the label’s word in its name', () => {
  const out = html(
    SiteLink,
    { href: 'https://a.com', sponsored: true, 'aria-label': 'My desk' },
    'picture'
  );
  expect(out).toContain('aria-label="My desk, Ad"');
  expect(labels(out)).toEqual(['Ad']);
  expect(
    html(SiteLink, { href: 'https://a.com', 'aria-label': 'My desk' }, 'x')
  ).toContain('aria-label="My desk"');
});

test('a link that isn’t paid, or hides its label, draws as before', () => {
  const plain = html(SiteLink, { href: 'https://a.com' }, 'Shop');
  expect(plain).toBe(
    '<a href="https://a.com" target="_blank" rel="noopener noreferrer">Shop</a>'
  );
  expect(
    html(SiteLink, { href: 'https://a.com', sponsored: false }, 'Shop')
  ).toBe(plain);
  const hidden = html(
    SiteLink,
    { href: 'https://a.com', sponsored: 'hidden' },
    'Shop'
  );
  expect(labels(hidden)).toEqual([]);
  expect(hidden).toContain('sponsored');
});

test('an unsafe address shows its words with no link and no label', () => {
  const out = html(
    SiteLink,
    { href: 'javascript:alert(1)', sponsored: true },
    'Shop'
  );
  expect(out).toContain('data-unsafe-link');
  expect(labels(out)).toEqual([]);
});

test('the label is in the page’s language, in all six', () => {
  const all = { WORDS_EN, WORDS_DE, WORDS_ES, WORDS_FR, WORDS_HI, WORDS_PT };
  for (const [name, words] of Object.entries(all)) {
    expect(words.paidLink.ad.trim(), name).not.toBe('');
    expect(words.paidLink.affiliate.trim(), name).not.toBe('');
  }
  const out = html(
    CreatorTheme,
    { theme: {}, language: 'de', words: WORDS_DE },
    createElement(
      SiteLink,
      { href: 'https://a.com', sponsored: true } as never,
      'Shop'
    )
  );
  expect(labels(out)).toEqual([WORDS_DE.paidLink.ad]);
});

/** Every `sponsored` setting in a block: its own, and each list item's. */
function paidFields(
  fields: readonly SettingField[],
  path: string[] = []
): { path: string[]; field: SettingField }[] {
  const found: { path: string[]; field: SettingField }[] = [];
  for (const field of fields) {
    if (field.name === 'sponsored') found.push({ path, field });
    if ((field.type === 'list' || field.type === 'group') && 'fields' in field)
      found.push(
        ...paidFields(field.fields as readonly SettingField[], [
          ...path,
          field.name,
        ])
      );
  }
  return found;
}

/** `props` with `sponsored` set to `value` at `path` (in every list item). */
function setPaid(
  props: Record<string, unknown>,
  path: string[],
  value: unknown
): Record<string, unknown> {
  if (!path.length) return { ...props, sponsored: value };
  const [head, ...rest] = path as [string, ...string[]];
  const at = props[head];
  if (Array.isArray(at))
    return {
      ...props,
      [head]: at.map((item) =>
        setPaid(item as Record<string, unknown>, rest, value)
      ),
    };
  if (at && typeof at === 'object')
    return {
      ...props,
      [head]: setPaid(at as Record<string, unknown>, rest, value),
    };
  return props;
}

test('every section that takes "Paid or affiliate link" shows the label', () => {
  let checked = 0;
  for (const block of BLOCKS) {
    const Component = BLOCK_COMPONENT(block);
    const base: Record<string, unknown> = {
      ...appProps(block),
      ...withBuyLinks(block, sampleProps(block.settings, block.id)),
    };
    const fields = paidFields(block.settings);
    // Every other paid link in the block off, so one setting is read alone.
    const quiet = fields.reduce(
      (props, { path }) => setPaid(props, path, false),
      base
    );
    for (const { path, field } of fields) {
      const where = `${block.id} ${[...path, 'sponsored'].join('.')}`;
      // The setting takes each choice, and `true` saved by older pages.
      for (const value of PAID_LINK_OPTIONS)
        expect(fitsSetting(field, value), where).toBe(true);
      const draw = (value: unknown) =>
        renderToStaticMarkup(
          createElement(Component, setPaid(quiet, path, value))
        );
      const off = draw(false);
      const ad = draw(true);
      const affiliate = draw('affiliate');
      const hidden = draw('hidden');
      // A block may draw its paid link only in some states; when it draws
      // one (rel says so), the label is there too.
      if (!/rel="[^"]*sponsored/.test(ad)) continue;
      checked += 1;
      expect(labels(off), where).toEqual([]);
      expect(labels(ad).length, where).toBeGreaterThan(0);
      expect(new Set(labels(ad)), where).toEqual(new Set(['Ad']));
      expect(new Set(labels(affiliate)), where).toEqual(new Set(['Affiliate']));
      expect(labels(hidden), where).toEqual([]);
      expect(hidden, where).toMatch(/rel="[^"]*sponsored/);
      // One label for each paid link, never two on one link.
      expect(labels(ad).length, where).toBe(
        ad.match(/rel="[^"]*sponsored/g)!.length
      );
    }
  }
  // Link list, cards, buttons, pictures, offers, store and more.
  expect(checked).toBeGreaterThan(15);
});

test('top picks keep their own Affiliate mark and add no second label', () => {
  const block = BLOCKS.find((entry) => entry.id === 'top-picks')!;
  const out = renderToStaticMarkup(
    createElement(BLOCK_COMPONENT(block), {
      picks: [{ name: 'Tawa', href: 'https://a.com', affiliate: true }],
    })
  );
  expect(out).toMatch(/rel="[^"]*sponsored/);
  expect(labels(out)).toEqual([]);
  expect(out).toContain(WORDS_EN.topPicks.affiliate);
});
