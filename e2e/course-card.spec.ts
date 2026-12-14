import { expect, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  COURSE_OUTLINE_SHOWN,
  CourseCard,
  cleanCourseOutline,
  lessonCount,
  outlineShown,
} from '../src';
import { BLOCKS } from '../src/system/registry';
import type { SettingField } from '../src/system/settings';

/*
 * The course card's outline and free lesson (ui#201), drawn as a string as
 * a live page draws it. No browser.
 */

const card = (props: Record<string, unknown>) =>
  renderToStaticMarkup(
    createElement(CourseCard, {
      title: 'Spice blending at home',
      price: '$[PRICE]',
      href: 'https://example.com/course',
      ...props,
    } as Parameters<typeof CourseCard>[0])
  );

const MODULES = (n: number) =>
  Array.from({ length: n }, (_, i) => ({
    title: `Module ${i + 1}`,
    lessons: i + 1,
  }));

test('a bad outline from the app is left out, a good one kept in order', () => {
  expect(cleanCourseOutline(undefined)).toEqual([]);
  expect(cleanCourseOutline('modules')).toEqual([]);
  expect(
    cleanCourseOutline([
      { title: '  Whole spices ', lessons: 3 },
      { title: '', lessons: 2 },
      { title: 'Roasting', lessons: 2.5 },
      { title: 'Blends', lessons: -1 },
      null,
      { lessons: 4 },
      { title: 'Keeping', lessons: 0 },
    ])
  ).toEqual([
    { title: 'Whole spices', lessons: 3 },
    { title: 'Roasting' },
    { title: 'Blends' },
    { title: 'Keeping', lessons: 0 },
  ]);
  expect(lessonCount(Number.NaN)).toBeUndefined();
  expect(lessonCount(Infinity)).toBeUndefined();
});

test('the outline lists the first modules, then how many more', () => {
  expect(outlineShown(MODULES(3)).more).toBe(0);
  // One left over is listed: "And 1 more" tells less than its name.
  expect(outlineShown(MODULES(COURSE_OUTLINE_SHOWN + 1))).toEqual({
    modules: MODULES(COURSE_OUTLINE_SHOWN + 1),
    more: 0,
  });
  const long = outlineShown(MODULES(12));
  expect(long.modules).toHaveLength(COURSE_OUTLINE_SHOWN);
  expect(long.more).toBe(12 - COURSE_OUTLINE_SHOWN);

  const html = card({ outline: MODULES(12) });
  expect(html).toMatch(/<ol aria-labelledby="([^"]+)"/);
  const [, id] = html.match(/<ol aria-labelledby="([^"]+)"/)!;
  expect(html).toContain(`id="${id}"`);
  expect(html).toContain('What’s inside');
  expect(html.match(/<li /g)).toHaveLength(COURSE_OUTLINE_SHOWN);
  expect(html).toContain('Module 1');
  expect(html).toContain('1 lesson');
  expect(html).toContain('5 lessons');
  expect(html).not.toContain('Module 6');
  expect(html).toContain(`And ${12 - COURSE_OUTLINE_SHOWN} more`);
});

test('no outline, no list and no label', () => {
  for (const outline of [undefined, [], [{ title: ' ' }]]) {
    const html = card({ outline });
    expect(html).not.toContain('data-part="outline"');
    expect(html).not.toContain('What’s inside');
  }
});

test('the outline speaks the page’s language and the creator’s words', () => {
  const html = card({
    outline: MODULES(8),
    labels: { inside: 'In this course', more: '+{n} modules' },
  });
  expect(html).toContain('In this course');
  expect(html).toContain('+3 modules');
});

test('a free lesson is a plain link with its own words, above the price', () => {
  const html = card({ previewHref: 'https://example.com/lesson-1' });
  const link = html.match(
    /<a [^>]*href="https:\/\/example.com\/lesson-1"[^>]*>/
  );
  expect(link).not.toBeNull();
  expect(link![0]).toContain('data-action="preview_course"');
  expect(link![0]).toContain('data-edit="previewHref"');
  expect(html).toContain('Watch a free lesson');
  expect(html.indexOf('Watch a free lesson')).toBeLessThan(
    html.indexOf('$[PRICE]')
  );
  // An unsafe address shows its words, never a link.
  expect(card({ previewHref: 'javascript:alert(1)' })).not.toContain(
    'href="javascript'
  );
  // Blank, nothing shows.
  expect(card({ previewHref: ' ' })).not.toContain('Watch a free lesson');
});

test('with a product, the lessons and length are the product’s, not typed', () => {
  const sell = { itemId: '6a1b2c', variantId: 'course', priceId: 'usd' };
  const typed = card({ lessons: 12, duration: '2 h' });
  expect(typed).toContain('data-edit="labels.lessons"');
  expect(typed).toContain('data-edit="duration"');
  const sold = card({ lessons: 12, duration: '2 h', sell, buyHref: '/buy/c' });
  expect(sold).not.toContain('data-edit="duration"');
  expect(sold).not.toContain('data-edit="labels.lessons"');
  // The lessons, the length, the price and the buy button.
  expect(sold.match(/data-edit="sell" data-edit-kind="setting"/g)?.length).toBe(
    4
  );
  const entry = BLOCKS.find((block) => block.id === 'course-card')!;
  const fields = entry.settings as readonly SettingField[];
  for (const name of ['lessons', 'duration', 'price', 'was']) {
    const field = fields.find((f) => f.name === name)!;
    expect('fromProduct' in field && field.fromProduct, name).toBe('sell');
  }
  expect(entry.appOnly).toContain('outline');
  expect(fields.some((f) => f.name === 'outline')).toBe(false);
});

test('a course card with an outline and a free lesson needs no script', () => {
  const html = card({
    outline: MODULES(9),
    previewHref: 'https://example.com/lesson-1',
  });
  expect(html).not.toMatch(/<script|<button|\son[a-z]+=/i);
});
