import { expect, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  CourseOutline,
  LessonPage,
  cleanOutlineModules,
  courseProgress,
  lessonState,
  noScriptProblems,
} from '../src';

/*
 * The course outline and lesson pages a buyer reads (ui#202), drawn as a
 * creator's page draws them: plain HTML, no script. No browser.
 */

const MODULES = [
  {
    title: 'Getting started',
    lessons: [
      {
        title: 'Welcome',
        href: '/learn/c1/welcome',
        state: 'done',
        length: '3 min',
      },
      {
        title: 'Your spice box',
        href: '/learn/c1/box',
        state: 'open',
        current: true,
      },
    ],
  },
  {
    title: 'Blends',
    lessons: [
      { title: 'Garam masala', href: '/learn/c1/garam', state: 'preview' },
      {
        title: 'Sambar powder',
        href: '/learn/c1/sambar',
        state: 'locked',
        opensOn: '2027-01-05',
      },
      { title: 'Chai masala', state: 'locked' },
    ],
  },
];

const outline = (props: Record<string, unknown> = {}) =>
  renderToStaticMarkup(
    createElement(CourseOutline, {
      title: 'Spice blending at home',
      modules: MODULES as never,
      backHref: '/',
      ...props,
    })
  ).replaceAll('<!-- -->', '');

test('the outline cleans what the app gives', () => {
  expect(cleanOutlineModules(null)).toEqual([]);
  expect(cleanOutlineModules('x')).toEqual([]);
  const cleaned = cleanOutlineModules([
    { title: '  ', lessons: [{ title: 'Gone' }] },
    { title: 'No lessons', lessons: [] },
    {
      title: ' Kept ',
      lessons: [
        null,
        { title: '' },
        { title: ' One ', href: 'https://elsewhere.example/x', state: 'odd' },
        { title: 'Two', href: '/learn/two', state: 'locked' },
        { title: 'Three', href: '/learn/three', state: 'done', current: 'yes' },
      ],
    },
  ]);
  expect(cleaned).toEqual([
    {
      title: 'Kept',
      lessons: [
        // Another site's address is no lesson link; an unknown state is open.
        { title: 'One', state: 'open' },
        // A locked lesson keeps no link.
        { title: 'Two', state: 'locked' },
        { title: 'Three', state: 'done', href: '/learn/three' },
      ],
    },
  ]);
  expect(lessonState('nope')).toBe('open');
});

test('progress counts done lessons, leaving free previews out', () => {
  expect(courseProgress(cleanOutlineModules(MODULES))).toEqual({
    done: 1,
    total: 4,
  });
  expect(outline()).toContain('1 of 4 done');
  expect(courseProgress([])).toEqual({ done: 0, total: 0 });
});

test('each lesson the buyer can open is a link; a locked one is words', () => {
  const html = outline();
  expect(html).toContain('href="/learn/c1/welcome"');
  expect(html).toContain('href="/learn/c1/box"');
  expect(html).toContain('href="/learn/c1/garam"');
  expect(html).not.toContain('/learn/c1/sambar');
  expect(html).toContain('aria-current="page"');
  expect(html).toContain('data-lesson-state="locked"');
  expect(html).toMatch(
    /Opens on <time dateTime="2027-01-05">January 5, 2027<\/time>/
  );
  // A locked lesson with no date says it's locked.
  expect(html).toContain('Locked');
  expect(html).toContain('Free preview');
  expect(html).toContain('3 min');
});

test('an outline with no lessons says so, and shows no progress', () => {
  const html = outline({ modules: [] });
  expect(html).toContain('No lessons yet.');
  expect(html).not.toContain('data-course-progress');
});

test('the outline needs no script and writes no block', () => {
  const html = outline();
  expect(noScriptProblems(html)).toEqual([]);
  expect(html).not.toContain('data-block');
  expect(html).not.toContain('<script');
});

const lesson = (props: Record<string, unknown> = {}) =>
  renderToStaticMarkup(
    createElement(LessonPage, {
      courseTitle: 'Spice blending at home',
      title: 'Your spice box',
      video: {
        kind: 'file',
        src: 'https://media.example/box.mp4',
        tracks: [
          { src: '/captions/box-en.vtt', lang: 'en', label: 'English' },
          { src: 'javascript:alert(1)', lang: 'hi', label: 'Hindi' },
        ],
      },
      text: 'Keep **whole** spices in a dark tin.',
      files: [
        {
          name: 'Spice chart.pdf',
          size: '2 MB',
          action: '/learn/c1/file',
          fields: { file: 'f1' },
        },
        { name: 'Elsewhere.pdf', action: 'https://elsewhere.example/f' },
      ],
      doneAction: '/learn/c1/box/progress',
      doneFields: { lesson: 'l2' },
      previous: { title: 'Welcome', href: '/learn/c1/welcome' },
      next: { title: 'Garam masala', href: '/learn/c1/garam' },
      outlineHref: '/learn/c1',
      ...props,
    })
  ).replaceAll('<!-- -->', '');

test('the video is the browser’s own player, with safe captions only', () => {
  const html = lesson();
  expect(html).toMatch(/<video[^>]*controls=""/);
  expect(html).toMatch(/<video[^>]*playsInline=""/);
  expect(html).toMatch(/<video[^>]*preload="metadata"/);
  expect(html).toMatch(/<video[^>]*crossorigin="anonymous"/i);
  expect(html).toMatch(/<track[^>]*kind="captions"/);
  expect(html).toContain('src="/captions/box-en.vtt"');
  expect(html).not.toContain('javascript:');
});

test('a video on another site is a link out, and an unsafe one nothing', () => {
  const out = lesson({
    video: { kind: 'link', href: 'https://video.example/watch?v=1' },
  });
  expect(out).not.toContain('<video');
  expect(out).toContain('href="https://video.example/watch?v=1"');
  expect(out).toContain('Watch the video');
  const bad = lesson({ video: { kind: 'file', src: 'javascript:alert(1)' } });
  expect(bad).not.toContain('<video');
  expect(bad).not.toContain('javascript:');
});

test('files and progress are forms with a method and a same-site action', () => {
  const html = lesson();
  expect(html).toMatch(/<form[^>]*action="\/learn\/c1\/file" method="post"/);
  expect(html).toContain('name="file" value="f1"');
  expect(html).toContain('Download Spice chart.pdf');
  expect(html).not.toContain('Elsewhere.pdf');
  expect(html).toMatch(
    /<form[^>]*action="\/learn\/c1\/box\/progress" method="post"/
  );
  expect(html).toContain('name="done" value="1"');
  expect(html).toContain('name="lesson" value="l2"');
  expect(html).toContain('Mark as done');
  expect(noScriptProblems(html)).toEqual([]);
});

test('a done lesson can be marked as not done', () => {
  const html = lesson({ state: 'done' });
  expect(html).toContain('name="done" value="0"');
  expect(html).toContain('Mark as not done');
  expect(html).toContain('data-lesson-done');
});

test('a free preview has no progress form', () => {
  const html = lesson({ state: 'preview' });
  expect(html).toContain('Free preview');
  expect(html).not.toContain('data-lesson-progress');
  expect(html).toContain('<video');
});

test('a locked lesson shows the day it opens and nothing of the lesson', () => {
  const html = lesson({ state: 'locked', opensOn: '2027-01-05' });
  expect(html).toContain('This lesson isn’t open yet');
  expect(html).toMatch(
    /It opens on <time dateTime="2027-01-05">January 5, 2027<\/time>\./
  );
  for (const gone of [
    '<video',
    'box.mp4',
    'dark tin',
    'Spice chart',
    '<form',
    'captions',
  ])
    expect(html, gone).not.toContain(gone);
  expect(lesson({ state: 'locked' })).toContain('It opens later.');
  // The way back still shows.
  expect(html).toContain('href="/learn/c1"');
});

test('previous, next and back are plain links on this site', () => {
  const html = lesson();
  expect(html).toMatch(
    /<a[^>]*href="\/learn\/c1\/welcome"[^>]*rel="prev"|rel="prev"[^>]*href="\/learn\/c1\/welcome"/
  );
  expect(html).toContain('href="/learn/c1/garam"');
  expect(html).toContain('Back to the course');
  const elsewhere = lesson({
    previous: { title: 'X', href: 'https://elsewhere.example' },
    next: undefined,
  });
  expect(elsewhere).not.toContain('data-lesson-nav');
});

test('the lesson page uses the page’s language', () => {
  const html = renderToStaticMarkup(
    createElement(LessonPage, {
      title: 'Lektion',
      doneAction: '/p',
      labels: { markDone: 'Fertig' },
    })
  );
  expect(html).toContain('Fertig');
});
