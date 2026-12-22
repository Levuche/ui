import { expect, test } from '@playwright/test';
import {
  missingScripts,
  sectionTextStyleIssues,
  textReadabilityIssues,
  textScripts,
  typeScaleIssues,
} from '../src';

/*
 * Warnings for text that's hard to read (ui#467, Levuche/app#1141). Each
 * comes with a fix, and none stops a page from being saved: these are
 * plain functions an editor shows beside the setting.
 */

const kinds = (issues: { kind: string }[]) => issues.map((issue) => issue.kind);

test('grey, thin, 12 px paragraphs get every warning, each with a fix', () => {
  const issues = textReadabilityIssues(
    { size: 12, weight: '200', color: '#bbbbbb' },
    { kind: 'body', fill: '#ffffff' }
  );
  expect(kinds(issues)).toEqual(['contrast', 'small', 'thin']);
  for (const issue of issues) {
    expect(issue.message.length).toBeGreaterThan(10);
    expect(issue.fix.length).toBeGreaterThan(5);
  }
  expect(issues[0].ratio).toBeLessThan(3);
  expect(issues[1].fix).toBe('Try 15 or 16 px.');
});

test('readable styles get no warnings', () => {
  expect(
    textReadabilityIssues(
      { size: 16, weight: '400', color: '#222222' },
      { kind: 'body', fill: '#ffffff' }
    )
  ).toEqual([]);
  expect(textReadabilityIssues(undefined, { kind: 'body' })).toEqual([]);
  expect(textReadabilityIssues({ size: 'tiny' }, { kind: 'body' })).toEqual([]);
});

test('each kind of words has its own smallest size', () => {
  expect(kinds(textReadabilityIssues({ size: 13 }, { kind: 'body' }))).toEqual([
    'small',
  ]);
  expect(textReadabilityIssues({ size: 13 }, { kind: 'small' })).toEqual([]);
  expect(kinds(textReadabilityIssues({ size: 11 }, { kind: 'small' }))).toEqual(
    ['small']
  );
  expect(textReadabilityIssues({ size: 10 }, { kind: 'title' })).toEqual([]);
});

test('thin letters warn below 20 px, and never on a title', () => {
  expect(
    kinds(textReadabilityIssues({ weight: '300' }, { kind: 'body' }))
  ).toEqual(['thin']);
  expect(
    textReadabilityIssues({ weight: '300', size: 22 }, { kind: 'body' })
  ).toEqual([]);
  expect(textReadabilityIssues({ weight: '100' }, { kind: 'title' })).toEqual(
    []
  );
  expect(textReadabilityIssues({ weight: '400' }, { kind: 'small' })).toEqual(
    []
  );
});

test('large words only need 3:1, as WCAG says', () => {
  const large = textReadabilityIssues(
    { size: 32, color: '#8a8a8a' },
    { kind: 'title', fill: '#ffffff' }
  );
  expect(kinds(large)).toEqual(['contrast']);
  expect(large[0].message).toContain('fine for large words');
});

test('a free font without the words’ letters warns', () => {
  expect(textScripts('Hello नमस्ते Ünïcode')).toEqual(['latin', 'devanagari']);
  expect(textScripts('Ģirts')).toEqual(['latin-ext', 'latin']);
  expect(missingScripts('g:playfair-display', ['devanagari'])).toEqual([
    'devanagari',
  ]);
  expect(missingScripts('g:mukta', ['devanagari', 'latin'])).toEqual([]);
  // Each new language is found by its letters (Levuche/app#1153).
  expect(textScripts('નમસ્તે নমস্কার வணக்கம் مرحبا')).toEqual([
    'gujarati',
    'bengali',
    'tamil',
    'arabic',
  ]);
  // Kana are Japanese; Chinese characters are shared, and a Japanese font
  // draws them; Hangul is Korean, which no free font has yet.
  expect(textScripts('こんにちは世界')).toEqual(['japanese', 'han']);
  expect(missingScripts('g:noto-sans-jp', ['japanese', 'han'])).toEqual([]);
  expect(missingScripts('g:inter', ['japanese', 'han'])).toEqual([
    'japanese',
    'han',
  ]);
  expect(textScripts('안녕')).toEqual(['korean']);
  expect(missingScripts('g:cairo', ['arabic'])).toEqual([]);
  // Device, page and unknown fonts can't be checked, so they don't warn.
  expect(missingScripts('heading', ['devanagari'])).toEqual([]);
  expect(missingScripts('g:no-such-font', ['devanagari'])).toEqual([]);
  const byText = textReadabilityIssues(
    { family: 'g:playfair-display' },
    { kind: 'body', text: 'नमस्ते' }
  );
  expect(kinds(byText)).toEqual(['script']);
  expect(byText[0].message).toContain('Devanagari (Hindi)');
  const byLanguage = textReadabilityIssues(
    { family: 'g:playfair-display' },
    { kind: 'body', language: 'hi-IN' }
  );
  expect(kinds(byLanguage)).toEqual(['script']);
  expect(
    textReadabilityIssues(
      { family: 'g:mukta' },
      { kind: 'body', language: 'hi' }
    )
  ).toEqual([]);
});

test('the page’s named styles and a section’s own are checked by name', () => {
  expect(
    Object.keys(
      typeScaleIssues({
        title: { weight: '100', size: 40 },
        body: { size: 12 },
        small: { weight: '200' },
      })
    )
  ).toEqual(['body', 'small']);
  const section = sectionTextStyleIssues(
    {
      title: { size: 12 },
      text: { size: 13, role: 'body' },
      meta: { size: 11, color: '#cccccc' },
    },
    { fill: '#ffffff' }
  );
  expect(Object.keys(section)).toEqual(['text', 'meta']);
  expect(kinds(section.meta!)).toEqual(['contrast', 'small']);
  expect(typeScaleIssues(undefined)).toEqual({});
  expect(sectionTextStyleIssues('x')).toEqual({});
});
