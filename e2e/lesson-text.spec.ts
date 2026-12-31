import { expect, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  LESSON_TEXT_MAX_LENGTH,
  LessonParts,
  RichText,
  parseRichText,
  richDocText,
  richTextWords,
  type LessonRichBlock,
} from '../src';

/*
 * A lesson's text: tables, quotes, code and boxed remarks on top of what
 * every page reads. Other text must read exactly as it did. No browser.
 */

const draw = (text: string, lesson = true) =>
  renderToStaticMarkup(
    createElement(RichText, { text, lesson, headings: true })
  );

const read = (text: string) =>
  parseRichText(text, { lesson: true, headings: true });

const TABLE = `| Spice | Heat |
| :-- | --: |
| Cumin | low |
| Chilli \\| flakes | **high** |`;

test('without `lesson`, the new marks stay as typed', () => {
  const text = `> quoted\n\n${TABLE}\n\n\`\`\`js\nlet a = 1;\n\`\`\`\n\nUse \`npm\` now.`;
  const blocks = parseRichText(text);
  expect(new Set(blocks.map((block) => block.type))).toEqual(
    new Set(['paragraph'])
  );
  const html = draw(text, false);
  for (const tag of ['<table', '<blockquote', '<pre', '<code'])
    expect(html).not.toContain(tag);
  expect(html).toContain('`npm`');
  expect(html).toContain('| Cumin | low |');
});

test('a table keeps its columns, alignment, marks and escaped bars', () => {
  expect(read(TABLE)).toEqual([
    {
      type: 'table',
      align: ['start', 'end'],
      head: [
        [{ type: 'text', text: 'Spice' }],
        [{ type: 'text', text: 'Heat' }],
      ],
      rows: [
        [[{ type: 'text', text: 'Cumin' }], [{ type: 'text', text: 'low' }]],
        [
          [{ type: 'text', text: 'Chilli | flakes' }],
          [{ type: 'strong', children: [{ type: 'text', text: 'high' }] }],
        ],
      ],
    },
  ]);
  const html = draw(TABLE);
  expect(html).toMatch(/<th scope="col"[^>]*text-start[^>]*>Spice<\/th>/);
  expect(html).toMatch(/<td[^>]*text-end[^>]*><strong>high<\/strong><\/td>/);
  // A wide one scrolls in its own box, which the keyboard can reach.
  expect(html).toMatch(/role="region" aria-label="Table" tabindex="0"/);
  // A short row gets empty cells, a long one loses the extra.
  const [odd] = read('| a | b |\n|---|---|\n| 1 |\n| 1 | 2 | 3 |');
  expect(odd!.type === 'table' && odd.rows.map((row) => row.length)).toEqual([
    2, 2,
  ]);
});

test('bars with no rule under them are a paragraph, not a table', () => {
  expect(read('| not | a table |\n| at | all |').map((b) => b.type)).toEqual([
    'paragraph',
  ]);
});

test('code is kept as typed, left to right, and read as nothing else', () => {
  const [block] = read('```html\n<b>**no**</b>\n  | x |\n```');
  expect(block).toEqual({
    type: 'code',
    language: 'html',
    code: '<b>**no**</b>\n  | x |',
  });
  const html = draw('```html\n<script>alert(1)</script>\n```');
  expect(html).not.toContain('<script');
  expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
  expect(html).toMatch(/<pre dir="ltr"/);
  // A fence that never closes takes the rest, and doesn't stall.
  expect(read('```\nopen')).toEqual([{ type: 'code', code: 'open' }]);
  expect(draw('Run `npm **ci**` first')).toMatch(
    /<code dir="ltr"[^>]*>npm \*\*ci\*\*<\/code>/
  );
});

test('quotes and boxed remarks, each remark named in words', () => {
  expect(draw('> One\n> two')).toMatch(
    /<blockquote[^>]*><p[^>]*>One<br\/>two<\/p><\/blockquote>/
  );
  for (const [tone, word] of [
    ['note', 'Note'],
    ['tip', 'Tip'],
    ['warning', 'Careful'],
  ]) {
    const html = draw(`> [!${tone}] Mind the *stove*`);
    expect(html).toContain(`role="note" aria-label="${word}"`);
    expect(html).toContain('<em>stove</em>');
  }
  // A remark it doesn't know is a quote with its words.
  expect(draw('> [!danger] Hot')).toContain('[!danger] Hot');
});

test('a rich document holds the same blocks, cleaned', () => {
  const words = (text: string) => [{ type: 'text' as const, text }];
  const blocks = [
    { type: 'quote', lines: [words('Said so')] },
    { type: 'callout', tone: 'loud', lines: [words('Mind')] },
    { type: 'code', code: 'a < b', language: '"><script>' },
    {
      type: 'table',
      head: [words('A'), words('B')],
      rows: [[words('1'), []], 'junk'],
      align: ['end', 'sideways'],
    },
    { type: 'table', head: [], rows: [] },
    {
      type: 'paragraph',
      lines: [[{ type: 'code', children: words('x') }]],
    },
  ];
  const text = JSON.stringify({ v: 1, blocks });
  expect(parseRichText(text, { lesson: true })).toEqual([
    { type: 'quote', lines: [words('Said so')] },
    { type: 'callout', tone: 'note', lines: [words('Mind')] },
    { type: 'code', code: 'a < b' },
    {
      type: 'table',
      head: [words('A'), words('B')],
      rows: [
        [words('1'), []],
        [[], []],
      ],
      align: ['end', 'start'],
    },
    { type: 'paragraph', lines: [[{ type: 'code', children: words('x') }]] },
  ] satisfies LessonRichBlock[]);
  // Elsewhere they're dropped, and code words stay as words.
  expect(parseRichText(text)).toEqual([
    { type: 'paragraph', lines: [words('x')] },
  ]);
  expect(richDocText(parseRichText(text))).toContain('"v":1');
});

test('a lesson holds 100,000 letters, and long junk is read quickly', () => {
  const long = 'word '.repeat(LESSON_TEXT_MAX_LENGTH / 5) + 'gone';
  const read = richTextWords(long, { lesson: true });
  expect(read.length).toBeLessThanOrEqual(LESSON_TEXT_MAX_LENGTH);
  expect(read.length).toBeGreaterThan(99_000);
  expect(read).not.toContain('gone');
  for (const junk of ['`', '|', '> ', '``` ', '| - |\n', '|---', '[!note] ']) {
    const at = Date.now();
    parseRichText(junk.repeat(LESSON_TEXT_MAX_LENGTH / junk.length), {
      lesson: true,
      headings: true,
    });
    parseRichText(junk + ' '.repeat(99_000) + 'x', {
      lesson: true,
      headings: true,
    });
    expect(Date.now() - at, JSON.stringify(junk)).toBeLessThan(3000);
  }
});

test('the plain words of a table and code are kept for a summary', () => {
  expect(richTextWords(TABLE, { lesson: true })).toBe(
    'Spice, Heat\nCumin, low\nChilli | flakes, high'
  );
  expect(richTextWords('```\nx = 1\n```', { lesson: true })).toBe('x = 1');
});

test('right-to-left words in a cell and a quote keep their own way', () => {
  const html = draw('> مرحبا\n\n| أ | b |\n|---|---|\n| ج | d |');
  expect(html).toMatch(/<blockquote[^>]*dir="auto"/);
  expect(html).toMatch(/<th[^>]*dir="auto"[^>]*>أ<\/th>/);
});

test('the lesson parts draw code and remarks through the same text', () => {
  const html = renderToStaticMarkup(
    createElement(LessonParts, {
      parts: [
        { kind: 'code_text', code: '{"v": 1}\n```\n', language: 'json' },
        { kind: 'callout', tone: 'tip', text: 'Two\nlines' },
      ],
    })
  );
  expect(html).toContain('{&quot;v&quot;: 1}\n```');
  expect(html).toContain('aria-label="Tip"');
  expect(html).toContain('Two<br/>lines');
});
