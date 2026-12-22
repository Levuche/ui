import { expect, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { RichText } from '../src/molecules/rich-text';
import { TextBlock } from '../src/organisms/text-blocks';
import {
  MAX_RICH_TEXT_FONTS,
  isRichDocText,
  parseRichText,
  readRichDoc,
  richDocFromMarkdown,
  richDocText,
  richTextFonts,
  richTextProblems,
  richTextWords,
  type RichBlock,
} from '../src/system/rich-text';

/* Rich documents (Levuche/app#1150): saved as JSON in a text field, read
   back with only what the format allows, drawn as React. No browser. */

const html = (text: string) =>
  renderToStaticMarkup(createElement(RichText, { text }));
const text = (words: string) => ({ type: 'text', text: words });
const doc = (blocks: unknown[]) => JSON.stringify({ v: 1, blocks });

test('markdown draws exactly as it did; a document reads back as its blocks', () => {
  const markdown = 'Hello **there**\n\n- one\n- [two](https://example.com)';
  expect(isRichDocText(markdown)).toBe(false);
  // As blocks, markdown becomes a document that draws the same.
  const saved = richDocText(richDocFromMarkdown(markdown));
  expect(isRichDocText(saved)).toBe(true);
  expect(html(saved)).toBe(html(markdown));
  expect(parseRichText(saved)).toEqual(parseRichText(markdown));
  expect(richTextWords(saved)).toBe(richTextWords(markdown));
  // A text block draws it too.
  expect(renderToStaticMarkup(createElement(TextBlock, { text: saved }))).toBe(
    renderToStaticMarkup(createElement(TextBlock, { text: markdown }))
  );
});

test('every mark and line style draws, as React and never as HTML', () => {
  const saved = doc([
    {
      type: 'paragraph',
      style: 'title',
      lines: [[text('A title')]],
    },
    {
      type: 'paragraph',
      style: 'subtitle',
      lines: [[text('A subtitle')]],
    },
    {
      type: 'paragraph',
      style: 'small',
      lines: [[text('Small print')]],
    },
    {
      type: 'paragraph',
      lines: [
        [
          { type: 'u', children: [text('under')] },
          { type: 'hl', children: [text('lit')] },
          { type: 'color', color: '#C2410C', children: [text('orange')] },
          { type: 'font', font: 'g:inter', children: [text('inter')] },
          { type: 'font', font: 'u:My Font', children: [text('mine')] },
          { type: 'size', size: 'large', children: [text('big')] },
          { type: 'strong', children: [text('<script>x</script>')] },
          {
            type: 'link',
            href: 'javascript:alert(1)',
            children: [text('not a link')],
          },
        ],
      ],
    },
  ]);
  const out = html(saved);
  expect(out).toContain('data-rich-style="title"');
  expect(out).toMatch(
    /data-rich-style="subtitle"[^>]*data-part="title"|data-part="title"[^>]*data-rich-style="subtitle"/
  );
  expect(out).toMatch(/data-rich-style="small"/);
  expect(out).toContain('<u class="underline underline-offset-2">under</u>');
  expect(out).toMatch(/<mark data-rich-highlight=""[^>]*>lit<\/mark>/);
  expect(out).toContain('<span style="color:#c2410c">orange</span>');
  expect(out).toMatch(/font-family:&#x27;Inter&#x27;[^"]*">inter</);
  expect(out).toContain(
    '<span style="font-family:&#x27;My Font&#x27;, var(--site-font)">mine</span>'
  );
  expect(out).toContain('<span style="font-size:1.25em">big</span>');
  expect(out).toContain('&lt;script&gt;');
  expect(out).not.toContain('<script');
  expect(out).not.toContain('javascript:');
  expect(out).toContain('not a link');
});

test('only what the format allows is kept', () => {
  const blocks = readRichDoc(
    doc([
      { type: 'heading', level: 2, line: [text('Kept as a paragraph')] },
      { type: 'table', rows: [] },
      {
        type: 'paragraph',
        style: 'huge',
        lines: [
          [
            { type: 'color', color: 'red', children: [text('a')] },
            { type: 'color', color: 'url(x)', children: [text('b')] },
            { type: 'font', font: "x'}body{", children: [text('c')] },
            { type: 'size', size: '400px', children: [text('d')] },
            { type: 'blink', children: [text('e')] },
            { type: 'text', text: 'f\ng' },
            { type: 'text', text: '' },
            'h',
          ],
          [],
        ],
      },
      { type: 'list', ordered: true, start: -4, items: [[text('i')]] },
    ])
  ) as RichBlock[];
  expect(blocks).toEqual([
    { type: 'paragraph', lines: [[text('Kept as a paragraph')]] },
    {
      type: 'paragraph',
      lines: [
        [text('a'), text('b'), text('c'), text('d'), text('e'), text('f g')],
      ],
    },
    { type: 'list', ordered: true, start: 1, items: [[text('i')]] },
  ]);
  // With headings on, a heading stays one.
  expect(
    readRichDoc(doc([{ type: 'heading', level: 3, line: [text('H')] }]), {
      headings: true,
    })
  ).toEqual([{ type: 'heading', level: 3, line: [text('H')] }]);
  // Not a document of a version this reads.
  expect(readRichDoc('{"v":2,"blocks":[]}')).toBeNull();
  expect(readRichDoc('{"v":1')).toBeNull();
  expect(parseRichText('{"v":1')).toEqual([]);
  expect(readRichDoc({ v: 1, blocks: 'no' })).toBeNull();
});

test('a field uses at most four fonts, and says so before it is saved', () => {
  const fonts = ['g:inter', 'g:lora', 'g:roboto', 'heading', 'g:poppins'];
  const saved = doc([
    {
      type: 'paragraph',
      lines: [
        fonts.map((font) => ({
          type: 'font',
          font,
          children: [text(font)],
        })),
      ],
    },
  ]);
  expect(MAX_RICH_TEXT_FONTS).toBe(4);
  expect(richTextFonts(saved)).toEqual(fonts.slice(0, 4));
  // The fifth draws in the font around it.
  const line = (readRichDoc(saved)![0] as { lines: unknown[][] }).lines[0]!;
  expect(line.at(-1)).toEqual(text('g:poppins'));
  expect(richTextProblems(saved)[0]).toMatch(/5 fonts.*4 at most/);
  expect(richTextProblems(doc([]))).toEqual([]);
  expect(richTextProblems('plain **markdown**')).toEqual([]);
  expect(richTextProblems('{"v":1,')).toHaveLength(1);
  expect(richTextProblems('{"v":3,"blocks":[]}')[0]).toMatch(/version 1/);
});

test('a document can’t stall a page', () => {
  const many = doc(
    Array.from({ length: 20_000 }, () => ({
      type: 'paragraph',
      lines: [[text('word ')]],
    }))
  );
  const blocks = readRichDoc(many) ?? [];
  expect(blocks.length).toBeLessThan(5000);
  const deep = (n: number): unknown =>
    n === 0 ? text('deep') : { type: 'strong', children: [deep(n - 1)] };
  const nested = readRichDoc(doc([{ type: 'paragraph', lines: [[deep(40)]] }]));
  expect(richTextWords(richDocText(nested ?? []))).toBe('deep');
});

test('marks get readability warnings, and plain words never show the JSON', async () => {
  const { richTextIssues } = await import('../src/system/text-readability');
  const { plainWords } = await import('../src/system/highlight');
  const faint = doc([
    {
      type: 'paragraph',
      lines: [
        [
          { type: 'color', color: '#eeeeee', children: [text('faint')] },
          { type: 'color', color: '#111111', children: [text('dark')] },
          { type: 'font', font: 'g:inter', children: [text('नमस्ते')] },
        ],
      ],
    },
  ]);
  const issues = richTextIssues(faint, { fill: '#ffffff' });
  expect(issues.map((one) => one.kind).sort()).toEqual(['contrast', 'script']);
  expect(issues.find((one) => one.kind === 'contrast')?.message).toContain(
    '#eeeeee'
  );
  expect(richTextIssues('**markdown**', { fill: '#ffffff' })).toEqual([]);
  expect(plainWords(faint)).toBe('faintdarkनमस्ते');
  expect(plainWords('how to *get paid*')).toBe('how to get paid');
});
