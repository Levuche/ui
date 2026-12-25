import { expect, test } from '@playwright/test';
import { createElement, type FunctionComponent } from 'react';
import { renderToString } from 'react-dom/server';
import {
  BUTTON_ARROW_SETTING,
  BookingCard,
  CreatorTheme,
  FormSection,
  HIGHLIGHT_CLASS,
  HIGHLIGHT_IN_TEXT_CLASS,
  LinkCard,
  RichText,
  cleanFormFields,
  cn,
  highlightColorIssue,
  parseInline,
  plainWords,
  siteThemeStyle,
} from '../src';
import { BLOCKS } from './setting-samples';

/*
 * The settings the reference page rebuild (6 Dec 2026) found missing, each one
 * shared rather than for that page: a card button across the card ending in
 * an arrow (1), struck-through words (2), a booking with no price or length
 * (3), a font (4) and a colour (5) for words set apart, a form's button
 * words and note (6), placeholders and option hints (7) and its questions'
 * style (8). No browser.
 */

type Props = Record<string, unknown>;
const html = (type: unknown, props: Props) =>
  renderToString(createElement(type as FunctionComponent<Props>, props));

test('1: a card button can go across the card and end in an arrow', () => {
  const href = 'https://example.com/guides';
  const plain = html(LinkCard, {
    title: 'Guides',
    href,
    actions: [{ label: 'Choose a guide', href }],
  });
  expect(plain).not.toContain('data-button-arrow');
  expect(plain).not.toContain('justify-between');
  const bar = html(LinkCard, {
    title: 'Guides',
    href,
    actions: [{ label: 'Choose a guide', href, width: 'full', arrow: true }],
  });
  expect(bar).toContain('data-button-arrow');
  expect(bar).toMatch(/data-card-action="main"[^>]*class="[^"]*w-full/);
  expect(bar).toContain('justify-between');
  // The arrow turns in right-to-left text.
  expect(bar).toContain('rtl:-scale-x-100');
  // As wide as its words, the arrow simply follows them.
  const fit = html(LinkCard, {
    title: 'Guides',
    href,
    actions: [{ label: 'Choose a guide', href, arrow: true }],
  });
  expect(fit).toContain('data-button-arrow');
  expect(fit).not.toContain('justify-between');
});

test('1: booking and form buttons take the shared arrow', () => {
  for (const id of ['booking-card', 'form-section']) {
    const info = BLOCKS.find((b) => b.id === id)!;
    expect(info.settings, id).toContain(BUTTON_ARROW_SETTING);
  }
  const booking = html(BookingCard, {
    title: 'Book a free call',
    href: 'https://example.com/book',
    buttonLabel: 'Pick a time',
    buttonArrow: true,
  });
  expect(booking).toContain('data-button-arrow');
  expect(booking).toContain('justify-between');
});

test('2: ~~words~~ are struck through, in text and in a detail line', () => {
  expect(parseInline('instead of ~~$90~~ · save $30')).toEqual([
    { type: 'text', text: 'instead of ' },
    { type: 'del', children: [{ type: 'text', text: '$90' }] },
    { type: 'text', text: ' · save $30' },
  ]);
  // Not a mark: spaces inside, a lone pair, or escaped.
  for (const typed of ['~~ x ~~', 'a ~~ b', '\\~~x~~', '~~~~']) {
    expect(
      parseInline(typed).every((node) => node.type === 'text'),
      typed
    ).toBe(true);
  }
  expect(plainWords('instead of ~~$90~~')).toBe('instead of $90');
  expect(html(RichText, { text: 'Was ~~$90~~' })).toContain('<s>$90</s>');
  const card = html(LinkCard, {
    title: 'Bundle',
    href: 'https://example.com',
    detail: 'instead of ~~$90~~ · save $30',
  });
  expect(card).toContain('<s>$90</s>');
  // A detail line with no marks is the string as typed.
  const same = html(LinkCard, {
    title: 'Bundle',
    href: 'https://example.com',
    detail: 'Every guide in one payment',
  });
  expect(same).toContain('Every guide in one payment');
  expect(same).not.toContain('<s>');
});

test('3: a booking shows no price or length when either is left out', () => {
  const info = BLOCKS.find((b) => b.id === 'booking-card')!;
  for (const name of ['duration', 'price']) {
    const field = info.settings.find((f) => f.name === name)!;
    expect('required' in field && field.required, name).toBeFalsy();
  }
  const base = { title: 'Book a free call', href: 'https://example.com/b' };
  const neither = html(BookingCard, base);
  expect(neither).not.toContain('data-edit="duration"');
  expect(neither).not.toContain('data-edit="price"');
  expect(neither).not.toContain('Free');
  const both = html(BookingCard, {
    ...base,
    duration: '15 min',
    price: 'Free',
  });
  expect(both).toContain('15 min');
  expect(both).toContain('Free');
  const priceOnly = html(BookingCard, { ...base, price: 'Free' });
  expect(priceOnly).toContain('Free');
  expect(priceOnly).not.toContain('data-edit="duration"');
  const lengthOnly = html(BookingCard, { ...base, duration: '15 min' });
  expect(lengthOnly).toContain('15 min');
  expect(lengthOnly).not.toContain('data-edit="price"');
});

test('4 and 5: words set apart take a font and a colour of their own', () => {
  const style = siteThemeStyle({
    highlightFont: "'Instrument Serif', serif",
    highlightColor: '#DC6530',
  }) as Record<string, string>;
  expect(style['--site-highlight-font']).toBe("'Instrument Serif', serif");
  expect(style['--site-highlight-color']).toBe('#DC6530');
  // Unsafe values write nothing.
  const bad = siteThemeStyle({
    highlightFont: 'x;}body{',
    highlightColor: 'url(x)',
  }) as Record<string, string>;
  expect(bad['--site-highlight-font']).toBeUndefined();
  expect(bad['--site-highlight-color']).toBeUndefined();
  // The classes read them, falling back to what they drew before.
  expect(HIGHLIGHT_CLASS).toContain(
    'var(--site-highlight-font,var(--site-display-font,var(--site-font)))'
  );
  expect(HIGHLIGHT_CLASS).toContain(
    'var(--site-highlight-color,var(--site-text))'
  );
  // In a title, the colour for them wins over the title's own.
  expect(cn(HIGHLIGHT_CLASS, HIGHLIGHT_IN_TEXT_CLASS)).toContain(
    'var(--site-highlight-color,currentColor)'
  );
  expect(cn(HIGHLIGHT_CLASS, HIGHLIGHT_IN_TEXT_CLASS)).not.toContain(
    'var(--site-highlight-color,var(--site-text))'
  );
  // A theme without them draws as before.
  const page = html(CreatorTheme, { theme: {}, children: 'x' });
  expect(page).not.toContain('--site-highlight');
});

test('5: a colour for words set apart has to read', () => {
  expect(highlightColorIssue('#9A3E16', { colors: { bg: '#F6F0E6' } })).toBe(
    null
  );
  // A title carries it at 3:1; small words draw a deeper shade (app#731,
  // highlight-small.spec.ts).
  expect(highlightColorIssue('#DC6530', { colors: { bg: '#F6F0E6' } })).toBe(
    null
  );
  const faint = highlightColorIssue('#F6E0D0', { colors: { bg: '#FFFFFF' } });
  expect(faint?.needed).toBe(3);
  expect(highlightColorIssue('url(x)')).toBe(null);
});

test('6: a form takes its own button words and a line under the button', () => {
  const fields = [{ label: 'Your name' }];
  const plain = html(FormSection, { fields });
  expect(plain).toContain('>Send answers<');
  const own = html(FormSection, {
    fields,
    buttonLabel: 'Pick a time',
    buttonArrow: true,
    buttonNote: 'Your answers go into the booking.',
  });
  expect(own).toContain('Pick a time');
  expect(own).not.toContain('>Send answers<');
  expect(own).toContain('data-button-arrow');
  expect(own).toContain('Your answers go into the booking.');
});

test('7: questions take an example in the box, and options a second line', () => {
  const [name, who] = cleanFormFields([
    { label: 'Your brand', placeholder: 'e.g. Chai Corner · @chaicorner' },
    {
      label: 'Who is this for?',
      type: 'choice',
      placeholder: 'never on a pick',
      options: [{ label: 'My clients', hint: 'I run an agency or freelance' }],
    },
  ]);
  expect(name!.placeholder).toBe('e.g. Chai Corner · @chaicorner');
  expect(who!.placeholder).toBeUndefined();
  expect(who!.groups[0]!.options[0]!.hint).toBe('I run an agency or freelance');
  // The hint isn't part of the answer sent.
  expect(who!.groups[0]!.options[0]!.value).toBe('My clients');
  const form = html(FormSection, {
    fields: [
      { label: 'Your brand', placeholder: 'e.g. Chai Corner · @chaicorner' },
      {
        label: 'Who is this for?',
        type: 'choice',
        options: [
          { label: 'My clients', hint: 'I run an agency or freelance' },
          { label: 'Me' },
        ],
      },
    ],
  });
  expect(form).toContain('placeholder="e.g. Chai Corner · @chaicorner"');
  expect(form).toContain('I run an agency or freelance');
  // The hint sits inside the option's label, so it's read with it.
  expect(form).toMatch(
    /<label[^>]*data-option[^]*?I run an agency[^]*?<\/label>/
  );
});

test('8: questions can be in small capitals', () => {
  const fields = [{ label: '1. Who is this for?' }];
  expect(html(FormSection, { fields })).not.toContain('uppercase');
  const caps = html(FormSection, { fields, questionStyle: 'caps' });
  expect(caps).toContain('uppercase');
  expect(caps).toContain('tracking-[0.08em]');
  // The words stay as typed; only their look changes.
  expect(caps).toContain('1. Who is this for?');
});
