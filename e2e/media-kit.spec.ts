import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from '@playwright/test';
import { MediaKit } from '../src/organisms/media-kit';
import {
  MEDIA_KIT_MAX_NUMBERS,
  MEDIA_KIT_MAX_PARTNERS,
  MEDIA_KIT_MAX_RATES,
} from '../src/system/media-kit';
import { noScriptProblems } from '../src/system/no-script';
import { BLOCKS } from '../src/system/registry';
import { CreatorTheme } from '../src';
import { WORDS_DE } from '../src/system/words/de';

/* The media kit (ui#159): typed numbers, rates and partners for brand deals. */

const draw = (props: Record<string, unknown>) =>
  renderToStaticMarkup(createElement(MediaKit, props as never));

const KIT = {
  title: 'Work with me',
  intro: 'I film slow food.',
  numbers: [
    { value: '124K', label: 'Instagram followers' },
    { value: '4.8%', label: 'Engagement' },
  ],
  asOf: 'November 2026',
  rates: [
    { name: 'Instagram reel', price: '$400', detail: 'One 30-second reel' },
    { name: 'Newsletter feature' },
  ],
  partners: [
    { src: '/l/acme.svg', alt: 'Acme', href: 'https://example.com/acme' },
    { alt: 'Birch' },
  ],
  href: 'mailto:hello@example.com',
};

test('it draws each part under its own heading, with nothing but links to press', () => {
  const html = draw(KIT);
  expect(html).toContain('data-block="media-kit"');
  expect(html).toMatch(/<h3[^>]*>Work with me<\/h3>/);
  // The parts sit one level under the title.
  expect(html).toMatch(/<h4[^>]*>Audience<\/h4>/);
  expect(html).toMatch(/<h4[^>]*>Rates<\/h4>/);
  expect(html).toMatch(/<h4[^>]*>Worked with<\/h4>/);
  // A number and what it counts are one pair in a list of terms.
  expect(html).toMatch(/<dt[^>]*>Instagram followers<\/dt><dd[^>]*>124K<\/dd>/);
  expect(html).toContain('As of ');
  expect(html).toContain('>November 2026<');
  expect(html).toContain('>$400<');
  expect(html).toContain('One 30-second reel');
  expect(html).toMatch(/<img[^>]*alt="Acme"/);
  expect(html).toMatch(
    /<a[^>]*href="https:\/\/example.com\/acme"[^>]*data-action="partner_click"/
  );
  expect(html).toMatch(
    /<a[^>]*href="mailto:hello@example.com"[^>]*data-action="media_kit_contact"/
  );
  expect(html).toContain('>Work with me</span></a>');
  expect(html).not.toContain('<button');
  expect(noScriptProblems(html)).toEqual([]);
});

test('a title the app sets as a paragraph puts the parts in paragraphs too', () => {
  const html = draw({ ...KIT, headingAs: 'p' });
  expect(html).not.toMatch(/<h[1-6]/);
  const second = draw({ ...KIT, headingAs: 'h2' });
  expect(second).toMatch(/<h2[^>]*>Work with me<\/h2>/);
  expect(second).toMatch(/<h3[^>]*>Audience<\/h3>/);
});

test('a part with nothing in it takes no space, and an empty kit draws nothing', () => {
  expect(draw({})).toBe('');
  expect(draw({ numbers: [], rates: [], partners: [], title: '  ' })).toBe('');
  expect(draw({ href: 'javascript:alert(1)' })).toBe('');
  const onlyRates = draw({ rates: [{ name: 'Reel', price: '$400' }] });
  expect(onlyRates).toContain('data-media-kit="rates"');
  expect(onlyRates).not.toContain('data-media-kit="numbers"');
  expect(onlyRates).not.toContain('data-media-kit="partners"');
  expect(onlyRates).not.toContain('<a ');
  // The date line belongs to the numbers: none, no date.
  expect(draw({ title: 'Kit', asOf: 'November 2026' })).not.toContain(
    'November 2026'
  );
  // A rate with no price is its name alone; a row with no name is left out.
  const rates = draw({
    rates: [{ name: 'Reel' }, { name: ' ', price: '$1' }, { price: '$2' }],
  });
  expect(rates.match(/<li/g)).toHaveLength(1);
  expect(rates).not.toContain('$1');
  // A number needs both its figure and what it counts.
  const numbers = draw({
    numbers: [
      { value: '1K', label: '' },
      { value: '', label: 'Followers' },
      { value: '2K', label: 'Readers' },
    ],
  });
  expect(numbers.match(/<dt/g)).toHaveLength(1);
  expect(numbers).toContain('2K');
});

test('it keeps to six numbers, twelve rates and twelve partners', () => {
  const many = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
  const html = draw({
    numbers: many(9).map((i) => ({ value: `${i}K`, label: `Count ${i}` })),
    rates: many(15).map((i) => ({ name: `Rate ${i}` })),
    partners: many(15).map((i) => ({ alt: `Brand ${i}` })),
  });
  expect(html.match(/<dt/g)).toHaveLength(MEDIA_KIT_MAX_NUMBERS);
  expect(html.match(/Rate \d+/g)).toHaveLength(MEDIA_KIT_MAX_RATES);
  expect(html.match(/Brand \d+/g)).toHaveLength(MEDIA_KIT_MAX_PARTNERS);
  expect(html).not.toContain('Count 7');
});

test('nothing a creator types can run code or leave the page’s own links', () => {
  const html = draw({
    title: '<script>alert(1)</script>',
    numbers: [{ value: '<b>1</b>', label: '"><img src=x onerror=alert(1)>' }],
    rates: [{ name: 'Reel', price: '<i>$1</i>' }],
    partners: [
      { src: 'javascript:alert(1)', alt: 'Bad logo' },
      { alt: 'Bad link', href: 'javascript:alert(1)' },
    ],
    href: 'data:text/html,<script>alert(1)</script>',
  });
  expect(html).not.toContain('<script');
  expect(html).not.toContain('<b>');
  expect(html).not.toContain('onerror=alert(1)>');
  expect(html).not.toContain('javascript:');
  expect(html).not.toContain('href="data:');
  // An unsafe logo falls back to the brand's name.
  expect(html).toContain('Bad logo');
  expect(html).not.toMatch(/<img/);
});

test('odd settings don’t break it', () => {
  for (const props of [
    { numbers: null, rates: undefined, partners: [null, undefined, {}] },
    { numbers: [null, 5, 'x'], title: 'Kit' },
    { rates: [{ name: 42 }], title: 'Kit' },
    { asOf: '   ', numbers: [{ value: '1', label: 'One' }] },
    {
      labels: { asOf: 'Numbers from' },
      asOf: 'May',
      numbers: [{ value: '1', label: 'One' }],
    },
  ]) {
    expect(() => draw(props as never), JSON.stringify(props)).not.toThrow();
  }
  // Words with no {date} still show the date after them.
  expect(
    draw({
      labels: { asOf: 'Numbers from' },
      asOf: 'May',
      numbers: [{ value: '1', label: 'One' }],
    })
  ).toContain('Numbers from <span');
});

test('the page’s language words it, and the creator’s own words win', () => {
  const german = renderToStaticMarkup(
    createElement(
      CreatorTheme,
      { theme: { language: 'de' }, words: WORDS_DE },
      createElement(MediaKit, KIT)
    )
  );
  expect(german).toContain('Publikum');
  expect(german).toContain('Stand: ');
  expect(german).toContain('Zusammenarbeiten');
  const own = draw({
    ...KIT,
    buttonLabel: 'Email my manager',
    labels: { rates: 'What I charge' },
  });
  expect(own).toContain('Email my manager');
  expect(own).toContain('What I charge');
  expect(own).not.toContain('>Rates<');
});

test('the registry offers it in the Growth pack and loads nothing', () => {
  const entry = BLOCKS.find((block) => block.id === 'media-kit')!;
  expect(entry.pack).toBe('growth');
  expect(entry.client).toBe(false);
  expect(entry.privacy.services).toEqual([]);
  expect('needsScript' in entry).toBe(false);
});
