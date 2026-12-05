import { createElement, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from '@playwright/test';
import { CreatorHeader } from '../src/organisms/profile';
import { HIGHLIGHT_CLASS } from '../src/molecules/highlighted-text';
import { highlightRuns, plainWords } from '../src/system/highlight';

/* Words set apart in short text, with the text's own marks. No browser. */

const tagline = (props: Record<string, unknown>) => {
  const html = renderToStaticMarkup(
    createElement(CreatorHeader, { name: 'Gui', ...props })
  );
  return /<p[^>]*data-edit="tagline"[^>]*>([\s\S]*?)<\/p>/.exec(html)?.[1];
};

/** The tagline drawn as it was before marks were read (ui 0.13.0). */
function before(text: string, highlight?: string) {
  const at = highlight ? text.indexOf(highlight) : -1;
  const children =
    !highlight || at < 0
      ? text
      : createElement(
          Fragment,
          null,
          text.slice(0, at),
          createElement('em', { className: HIGHLIGHT_CLASS }, highlight),
          text.slice(at + highlight.length)
        );
  return renderToStaticMarkup(createElement(Fragment, null, children));
}

test('a tagline with no marks draws exactly as before', () => {
  const samples: [string, string | undefined][] = [
    ['Recipes from my grandmother’s kitchen, café notes ✨', undefined],
    ['I teach creators how to get paid with AI.', 'get paid with AI.'],
    ['I teach creators how to get paid with AI.', 'not in it'],
    ['Line one\nLine two with words', 'two with'],
    ['Price: 5 * 3 = 15', '15'],
    ['See https://example.com and [this](x)', 'example'],
    ['snake_case_name stays', 'stays'],
  ];
  for (const [text, highlight] of samples) {
    expect(tagline({ tagline: text, highlight })).toBe(before(text, highlight));
  }
});

test('marks in the tagline are drawn, never shown as typed', () => {
  const html = tagline({
    tagline: 'I teach creators how to *get paid with AI.*',
    highlight: 'get paid with AI.',
  });
  expect(html).not.toContain('*');
  expect(html).toBe(
    `I teach creators how to <em class="${HIGHLIGHT_CLASS}">get paid with AI.</em>`
  );
  expect(tagline({ tagline: 'Made with **care** and *love*' })).toBe(
    'Made with <strong>care</strong> and <em>love</em>'
  );
});

test('the words match with or without marks on either side', () => {
  const lit = (text: string, highlight: string) =>
    highlightRuns(text, highlight)
      .filter((run) => run.highlight)
      .map((run) => run.text)
      .join('');
  expect(lit('how to *get paid with AI.*', 'get paid with AI.')).toBe(
    'get paid with AI.'
  );
  expect(lit('how to get paid with AI.', '*get paid with AI.*')).toBe(
    'get paid with AI.'
  );
  expect(lit('how to *get paid* with AI', '_get paid with AI_')).toBe(
    'get paid with AI'
  );
  expect(lit('how to get paid', 'not here')).toBe('');
});

test('words set apart across marks are one element, keeping bold inside', () => {
  const html = tagline({
    tagline: 'Shop the **new** drop *today*',
    highlight: 'new drop today',
  });
  expect(html).toBe(
    `Shop the <em class="${HIGHLIGHT_CLASS}"><strong>new</strong> drop today</em>`
  );
});

test('runs and plain words', () => {
  expect(highlightRuns('a *b* c', 'b')).toEqual([
    { text: 'a ' },
    { text: 'b', em: true, highlight: true },
    { text: ' c' },
  ]);
  expect(plainWords('how to *get paid*\n**now**')).toBe('how to get paid\nnow');
  expect(plainWords('See [this](https://x.com) \\*')).toBe(
    'See [this](https://x.com) *'
  );
  expect(plainWords(undefined)).toBe('');
  expect(highlightRuns(null, 'x')).toEqual([]);
  expect(highlightRuns('text', '   ')).toEqual([{ text: 'text' }]);
});
