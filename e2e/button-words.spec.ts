import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from '@playwright/test';
import { BLOCKS, ContactForm, FormSection, NewsletterBand } from '../src';
import { WORDS_DE } from '../src/system/words/de';
import { WORDS_EN, type PageWords } from '../src/system/words/en';
import { WORDS_ES } from '../src/system/words/es';
import { WORDS_FR } from '../src/system/words/fr';
import { WORDS_HI } from '../src/system/words/hi';
import { WORDS_PT } from '../src/system/words/pt';

/*
 * Form buttons say what they do (ui#298): a page's two forms no longer both
 * say "Send", and the newsletter tile's "Sign up" says what it signs up for.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const html = (type: any, props: object) =>
  renderToStaticMarkup(createElement(type, props));

/** The words inside an element, tags taken out, spaces run together. */
const words = (markup: string) =>
  markup
    .split(/<[^>]*>/)
    .join('')
    .replace(/\s+/g, ' ')
    .trim();

const SETS: Record<string, PageWords> = {
  en: WORDS_EN,
  de: WORDS_DE,
  es: WORDS_ES,
  fr: WORDS_FR,
  hi: WORDS_HI,
  pt: WORDS_PT,
};

test('the contact form sends a message and a form sends answers, by default', () => {
  const contact = html(ContactForm, {});
  const form = html(FormSection, { fields: [{ label: 'Your name' }] });
  const button = (markup: string) =>
    words(markup.match(/<button[^>]*type="submit"[^>]*>.*?<\/button>/)![0]);
  expect(button(contact)).toBe('Send message');
  expect(button(form)).toBe('Send answers');
});

test('a creator’s own button words still win', () => {
  const contact = html(ContactForm, {
    labels: { button: 'Send my enquiry' },
  });
  const form = html(FormSection, {
    fields: [{ label: 'Your name' }],
    buttonLabel: 'Join the waitlist',
  });
  expect(contact).toContain('Send my enquiry');
  expect(contact).not.toContain('Send message');
  expect(form).toContain('Join the waitlist');
  expect(form).not.toContain('Send answers');
});

for (const [lang, set] of Object.entries(SETS)) {
  test(`${lang}: the two forms' buttons say different things`, () => {
    const contact = set.contactForm.button;
    const form = set.formSection.button;
    expect(contact).not.toBe(form);
    // More than the bare verb: a noun says what goes.
    expect(contact.trim().split(/\s+/).length).toBeGreaterThan(1);
    expect(form.trim().split(/\s+/).length).toBeGreaterThan(1);
  });
}

test('the newsletter tile’s button reads with its title', () => {
  const tile = html(NewsletterBand, {
    title: 'The Friday letter',
    display: 'tile',
  });
  const summary = tile.match(/<summary[^>]*>.*?<\/summary>/)![0];
  // Seen: "Sign up". Read: "Sign up: The Friday letter".
  expect(summary).toMatch(
    /<span[^>]*>Sign up<\/span><span class="sr-only">: The Friday letter<\/span>/
  );
  expect(words(summary)).toBe('Sign up: The Friday letter');
  // A highlighted title reads whole.
  const marked = html(NewsletterBand, {
    title: 'The Friday letter',
    highlight: 'Friday',
    display: 'tile',
  });
  expect(words(marked.match(/<summary[^>]*>.*?<\/summary>/)![0])).toBe(
    'Sign up: The Friday letter'
  );
  // No title, nothing added.
  const bare = html(NewsletterBand, { title: '', display: 'tile' });
  expect(bare.match(/<summary[^>]*>.*?<\/summary>/)![0]).not.toContain(
    'sr-only'
  );
});

test('the newsletter band shows its email box in place, with one button', () => {
  const band = html(NewsletterBand, { title: 'The Friday letter' });
  expect(band.match(/type="email"/g)).toHaveLength(1);
  expect(band.match(/<button/g)).toHaveLength(1);
  expect(band).not.toContain('<summary');
});

test('the editor says to name what a button does', () => {
  const help = (id: string, name: string) =>
    (
      BLOCKS.find((b) => b.id === id)!.settings!.find(
        (s) => s.name === name
      ) as { help?: string }
    ).help;
  expect(help('form-section', 'buttonLabel')).toContain('Send answers');
  expect(help('newsletter-band', 'buttonLabel')).toContain(
    'Get the Friday letter'
  );
  expect(help('newsletter-band', 'display')).toContain('one more press');
});
