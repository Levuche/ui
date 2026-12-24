import { createElement, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from '@playwright/test';
import { CreatorHeader } from '../src/organisms/profile';
import {
  HIGHLIGHT_CLASS,
  HIGHLIGHT_IN_TEXT_CLASS,
  HIGHLIGHT_IN_TITLE_CLASS,
} from '../src/molecules/highlighted-text';
import { cn } from '../src/system/cn';
import { SectionHeading, TextBlock } from '../src/organisms/text-blocks';
import {
  highlightRuns,
  markRichBlocks,
  plainWords,
} from '../src/system/highlight';
import { parseRichText } from '../src/system/rich-text';
import {
  BLOCKS,
  BLOCK_COMPONENT,
  appProps,
  sampleProps,
  withBuyLinks,
} from './setting-samples';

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

/* C15: the same words to set apart on headings, card titles and text. */

const TITLED = BLOCKS.filter(
  (block) =>
    block.id !== 'creator-header' &&
    block.settings.some((field) => field.name === 'highlight')
);

const draw = (block: (typeof BLOCKS)[number], own: Record<string, unknown>) => {
  const props = withBuyLinks(block, {
    ...sampleProps(block.settings, block.id),
    ...appProps(block),
    // A title a product sets (the event card's) is marked as the product,
    // so these draw the creator's own title.
    ...(block.id === 'event-card' ? { sell: undefined } : {}),
    ...own,
  });
  return renderToStaticMarkup(createElement(BLOCK_COMPONENT(block), props));
};

/** What's inside the first element marked as the block's `field`. */
const part = (html: string, field: string) => {
  const at = html.indexOf(`data-edit="${field}"`);
  if (at < 0) return undefined;
  const open = html.lastIndexOf('<', at);
  const tag = /^<([a-z0-9]+)/.exec(html.slice(open))![1]!;
  const start = html.indexOf('>', at) + 1;
  // Titles hold no element of their own name, so the next close ends them.
  return html.slice(start, html.indexOf(`</${tag}>`, start));
};

const TITLE_CLASS = cn(HIGHLIGHT_CLASS, HIGHLIGHT_IN_TITLE_CLASS);
const TEXT_CLASS = cn(HIGHLIGHT_CLASS, HIGHLIGHT_IN_TEXT_CLASS);

test('headings, card titles and text blocks take words to set apart', () => {
  expect(TITLED.map((block) => block.id).sort()).toEqual(
    [
      'action-card',
      'booking-card',
      'collection',
      'contact-form',
      'course-card',
      'event-card',
      'featured-link',
      'form-section',
      'lead-magnet',
      'link-card',
      'membership-card',
      'newsletter-band',
      'section-heading',
      'service-card',
      'share-and-earn',
      'text-block',
    ].sort()
  );
  for (const block of TITLED) {
    const field = block.settings.find((f) => f.name === 'highlight')!;
    expect(field.type, block.id).toBe('text');
    expect(field.label, block.id).toBe('Highlighted words');
  }
});

test('a title with no words to set apart draws as typed, marks and all', () => {
  for (const block of TITLED.filter((b) => b.id !== 'text-block')) {
    for (const highlight of [undefined, '', '   ']) {
      const html = draw(block, { title: 'Get paid *now* 5 * 3', highlight });
      expect(part(html, 'title'), block.id).toBe('Get paid *now* 5 * 3');
    }
  }
});

test('every title sets its words apart, in the title’s own colour', () => {
  for (const block of TITLED.filter((b) => b.id !== 'text-block')) {
    const html = draw(block, {
      title: 'Want me to set this up *for you?*',
      highlight: 'for you?',
    });
    expect(part(html, 'title'), block.id).toBe(
      `Want me to set this up <em class="${TITLE_CLASS}">for you?</em>`
    );
    // Words that aren't in the title set nothing apart; marks still read.
    const missing = draw(block, {
      title: 'Shop the **new** drop',
      highlight: 'old',
    });
    expect(part(missing, 'title'), block.id).toBe(
      'Shop the <strong>new</strong> drop'
    );
  }
});

test('a section heading in the clone: no asterisks, words set apart', () => {
  const html = renderToStaticMarkup(
    createElement(SectionHeading, {
      title: 'Want me to set this up *for you?*',
      highlight: 'for you?',
      titleColor: 'accent',
    })
  );
  expect(part(html, 'title')).toBe(
    `Want me to set this up <em class="${TITLE_CLASS}">for you?</em>`
  );
});

test('a text block with no words to set apart draws exactly as before', () => {
  const text = 'One **two** and [three](https://example.com)\n\n- a list';
  const before = renderToStaticMarkup(createElement(TextBlock, { text }));
  for (const highlight of [undefined, '', 'not in it']) {
    expect(
      renderToStaticMarkup(createElement(TextBlock, { text, highlight }))
    ).toBe(before);
  }
});

test('a text block sets apart the first place the words are on one line', () => {
  const html = renderToStaticMarkup(
    createElement(TextBlock, {
      text: 'Start with the *free stuff*.\n\nThe free stuff again.',
      highlight: 'free stuff',
    })
  );
  const mark = `<em class="${TEXT_CLASS}">`;
  expect(html.split(mark)).toHaveLength(2);
  // Italics typed around them aren't doubled inside.
  expect(html).toContain(`Start with the ${mark}free stuff</em>.`);
  expect(html).toContain('The free stuff again.');
});

test('marking rich text cuts across bold and keeps links whole', () => {
  const marked = (text: string, words: string) =>
    markRichBlocks(parseRichText(text), words);
  expect(marked('Shop the **new drop** now', 'drop now')).toEqual([
    {
      type: 'paragraph',
      lines: [
        [
          { type: 'text', text: 'Shop the ' },
          {
            type: 'strong',
            children: [
              { type: 'text', text: 'new ' },
              { type: 'mark', children: [{ type: 'text', text: 'drop' }] },
            ],
          },
          { type: 'mark', children: [{ type: 'text', text: ' now' }] },
        ],
      ],
    },
  ]);
  // Wholly inside: one mark around the link, never a link cut in two.
  expect(marked('See [my work](https://example.com) here', 'my work')).toEqual([
    {
      type: 'paragraph',
      lines: [
        [
          { type: 'text', text: 'See ' },
          {
            type: 'mark',
            children: [
              {
                type: 'link',
                href: 'https://example.com',
                children: [{ type: 'text', text: 'my work' }],
              },
            ],
          },
          { type: 'text', text: ' here' },
        ],
      ],
    },
  ]);
  // A list item, and words split over two lines set nothing apart.
  expect(marked('- one\n- two three', 'two')[0]).toEqual({
    type: 'list',
    ordered: false,
    start: 1,
    items: [
      [{ type: 'text', text: 'one' }],
      [
        { type: 'mark', children: [{ type: 'text', text: 'two' }] },
        { type: 'text', text: ' three' },
      ],
    ],
  });
  const split = parseRichText('one two\nthree');
  expect(markRichBlocks(split, 'two three')).toEqual(split);
  expect(markRichBlocks(split, null)).toEqual(split);
});
