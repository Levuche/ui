import { expect, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FaqList, faqOpenAtFirst } from '../src';
import { blockInfo } from '../src/system/registry';
import { EXAMPLES } from '../src/system/examples/catalog';

/* Which FAQ questions start open (ui#166). No browser. */

const ITEMS = [
  { question: 'One?', answer: 'First answer.' },
  { question: 'Two?', answer: 'Second answer.' },
  { question: 'Three?', answer: 'Third answer.' },
];

/** The questions drawn open, by their words. */
function openQuestions(props: Parameters<typeof FaqList>[0]): string[] {
  const html = renderToStaticMarkup(createElement(FaqList, props));
  return [...html.matchAll(/<details([^>]*)>.*?<span[^>]*>([^<]*)<\/span>/g)]
    .filter(([, attrs]) => / open=""/.test(attrs))
    .map(([, , question]) => question);
}

test('a question marked open starts open', () => {
  expect(openQuestions({ items: ITEMS })).toEqual([]);
  expect(
    openQuestions({ items: [{ ...ITEMS[0], open: true }, ITEMS[1]] })
  ).toEqual(['One?']);
  // A list of one question can start open.
  expect(openQuestions({ items: [{ ...ITEMS[0], open: true }] })).toEqual([
    'One?',
  ]);
  expect(
    openQuestions({
      items: [
        ITEMS[0],
        { ...ITEMS[1], open: true },
        { ...ITEMS[2], open: true },
      ],
    })
  ).toEqual(['Two?', 'Three?']);
});

test('with one open at a time, only the first marked opens', () => {
  expect(
    openQuestions({
      items: [
        ITEMS[0],
        { ...ITEMS[1], open: true },
        { ...ITEMS[2], open: true },
      ],
      exclusive: true,
    })
  ).toEqual(['Two?']);
});

test('an app’s position counts from 0, and one past the last opens the last', () => {
  expect(openQuestions({ items: ITEMS, defaultOpen: 0 })).toEqual(['One?']);
  expect(openQuestions({ items: ITEMS, defaultOpen: 1 })).toEqual(['Two?']);
  expect(openQuestions({ items: ITEMS, defaultOpen: 9 })).toEqual(['Three?']);
  expect(openQuestions({ items: [ITEMS[0]], defaultOpen: 1 })).toEqual([
    'One?',
  ]);
  for (const bad of [-1, Number.NaN, Infinity]) {
    expect(
      openQuestions({ items: ITEMS, defaultOpen: bad }),
      String(bad)
    ).toEqual([]);
  }
  expect(faqOpenAtFirst([], false, 0)).toEqual([]);
});

test('creators get a toggle on each question, not a number', () => {
  const info = blockInfo('faq-list')!;
  expect(info.settings.map((field) => field.name)).not.toContain('defaultOpen');
  expect(info.appOnly).toContain('defaultOpen');
  const items = info.settings.find((field) => field.name === 'items');
  if (items?.type !== 'list') throw new Error('no items list');
  expect(items.fields?.find((field) => field.name === 'open')).toMatchObject({
    type: 'toggle',
    default: false,
  });
});

test('example pages open their first question', () => {
  let seen = 0;
  for (const example of EXAMPLES) {
    for (const block of example.blocks) {
      if (block.type !== 'faq-list') continue;
      seen += 1;
      const props = block.props as Parameters<typeof FaqList>[0];
      expect(props.defaultOpen, example.slug).toBeUndefined();
      expect(openQuestions(props)[0], example.slug).toBe(
        props.items[0].question
      );
    }
  }
  expect(seen).toBeGreaterThan(0);
});
