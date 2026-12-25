import { expect, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { RichText } from '../src/molecules/rich-text';
import {
  CreatorTheme,
  FaqList,
  QuoteBlock,
  SectionHeading,
  hasRightToLeftLetters,
  languageDirection,
  languageScript,
} from '../src';

/*
 * Right-to-left pages and words (ui#471, Levuche/app#1152): a page in
 * Arabic or Hebrew reads right to left, an Arabic paragraph reads right to
 * left on any page, and pages and words that aren't change nothing.
 */

test('a language says which way it is written', () => {
  for (const tag of ['ar', 'ar-EG', 'fa', 'ur', 'he', 'yi', 'ckb', 'ku-Arab'])
    expect(languageDirection(tag), tag).toBe('rtl');
  for (const tag of [
    'en',
    'hi',
    'ja',
    'ku',
    'pt-BR',
    '',
    undefined,
    'not a tag',
  ])
    expect(languageDirection(tag), String(tag)).toBe('ltr');
  expect(hasRightToLeftLetters('مرحبا')).toBe(true);
  expect(hasRightToLeftLetters('שלום')).toBe(true);
  expect(hasRightToLeftLetters('Hello नमस्ते')).toBe(false);
  expect(hasRightToLeftLetters(null)).toBe(false);
});

test('a page language gives its script', () => {
  expect(languageScript('ar-EG')).toBe('arabic');
  expect(languageScript('ur')).toBe('arabic');
  expect(languageScript('ja')).toBe('japanese');
  expect(languageScript('gu')).toBe('gujarati');
  expect(languageScript('en')).toBeUndefined();
  // Only a real language, never something on every object.
  expect(languageScript('constructor')).toBeUndefined();
  expect(languageScript(7)).toBeUndefined();
});

test('a right-to-left page is drawn right to left; others keep their markup', () => {
  const page = (language?: string) =>
    renderToStaticMarkup(
      createElement(CreatorTheme, {
        theme: language ? { language } : {},
        children: 'Words',
      })
    );
  expect(page('ar')).toContain(' dir="rtl"');
  expect(page('he-IL')).toContain(' dir="rtl"');
  expect(page('en')).not.toContain('dir=');
  expect(page('hi')).not.toContain('dir=');
  expect(page()).not.toContain('dir=');
});

test('a paragraph with Arabic or Hebrew letters picks its own direction', () => {
  const html = renderToStaticMarkup(
    createElement(RichText, {
      text: 'Hello there\n\nمرحبا بكم في صفحتي\n\n- one\n- שלום',
    })
  );
  expect(html).toContain('<p class="m-0">Hello there</p>');
  expect(html).toContain('<p class="m-0" dir="auto">مرحبا بكم في صفحتي</p>');
  expect(html).toContain('<li class="m-0">one</li>');
  expect(html).toContain('<li class="m-0" dir="auto">שלום</li>');
});

test('a title, a question and a quote’s name pick their direction as the words with them do (app#1505)', () => {
  const heading = (title: string, detail: string) =>
    renderToStaticMarkup(createElement(SectionHeading, { title, detail }));
  const arabic = heading('أسئلة شائعة', 'كل ما تريد معرفته');
  expect(arabic).toMatch(/<h2[^>]* dir="auto"/);
  expect(arabic).toMatch(/<p[^>]* dir="auto"/);
  // Each part by its own words, and Latin ones keep the markup they had.
  expect(heading('Questions', 'كل ما تريد معرفته')).not.toMatch(
    /<h2[^>]* dir=/
  );
  expect(heading('Questions', 'All you need')).not.toContain('dir=');

  const faq = renderToStaticMarkup(
    createElement(FaqList, {
      items: [
        { question: 'كيف أطلب؟', answer: 'اكتب لي رسالة.' },
        { question: 'How do I order?', answer: 'Write to me.' },
      ],
    })
  );
  expect(faq.match(/<summary[^>]* dir="auto"/g)).toHaveLength(1);
  expect(faq.match(/<p[^>]* dir="auto"/g)).toHaveLength(1);

  const quote = (name: string) =>
    renderToStaticMarkup(createElement(QuoteBlock, { quote: 'مرحبا', name }));
  expect(quote('ليلى')).toMatch(/<figcaption[^>]* dir="auto"/);
  expect(quote('Leila')).not.toMatch(/<figcaption[^>]* dir=/);
});
