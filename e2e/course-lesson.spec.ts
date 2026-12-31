import { expect, test } from '@playwright/test';
import { createElement, type ComponentType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  AssignmentPage,
  CLOSED_REASONS,
  COURSE_CLOSED_LABELS,
  CourseCard,
  CourseClosed,
  CourseOutline,
  CreatorTheme,
  LESSON_PART_KINDS,
  LessonPage,
  OUTLINE_OPEN_LESSONS,
  QuizPage,
  cleanCourseFacts,
  cleanLessonParts,
  cleanOutlineItems,
  cleanQuestions,
  courseMoment,
  noScriptProblems,
  outlineProgress,
  type CourseOutlineItem,
  type LessonPart,
} from '../src';
import { WORDS_DE } from '../src/system/words/de';
import {
  CHECK_QUESTION,
  COURSE,
  COURSE_ITEMS,
  LESSON_PARTS,
  LESSON_TEXT,
  longOutline,
  QUIZ_QUESTIONS,
  QUIZ_VALUES,
} from './course-samples';

/*
 * A course as its learner reads it: the outline on three levels, a lesson
 * made of parts, what shuts one, a quiz, an assignment, and what the card
 * says before buying. Drawn as a live page draws them, with no script.
 */

const draw = <P extends object>(Component: ComponentType<P>, props: P) =>
  renderToStaticMarkup(createElement(Component, props)).replaceAll(
    '<!-- -->',
    ''
  );

const words = (html: string) =>
  html
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/* The outline ------------------------------------------------------------- */

const outline = (props: Partial<Parameters<typeof CourseOutline>[0]> = {}) =>
  draw(CourseOutline, { title: COURSE, items: COURSE_ITEMS, ...props });

test('a locked section locks every lesson in it, and none is a link', () => {
  const items = cleanOutlineItems([
    {
      kind: 'section',
      title: 'Shut',
      locked: true,
      items: [
        { title: 'Open by mistake', href: '/learn/a', state: 'open' },
        { title: 'Done before', href: '/learn/b', state: 'done' },
        {
          kind: 'section',
          title: 'Inside',
          items: [{ title: 'Deeper', href: '/learn/c' }],
        },
      ],
    },
  ]);
  expect(JSON.stringify(items)).not.toContain('/learn/');
  const html = outline({ items });
  expect(html).not.toContain('/learn/');
  expect(html.match(/data-lesson-state="locked"/g)).toHaveLength(2);
  expect(html).toContain('data-lesson-state="done"');
});

test('a state the outline doesn’t know is locked, never open', () => {
  const [lesson] = cleanOutlineItems([
    { title: 'New rule', href: '/learn/x', state: 'after-the-moon' },
  ]);
  expect(lesson).toEqual({ title: 'New rule', state: 'locked' });
  // With no state at all it's the plain case, as it always was.
  expect(cleanOutlineItems([{ title: 'Plain', href: '/learn/x' }])).toEqual([
    { title: 'Plain', state: 'open', href: '/learn/x' },
  ]);
  expect(cleanOutlineItems('junk')).toEqual([]);
  expect(cleanOutlineItems([null, 3, { title: ' ' }])).toEqual([]);
});

test('a fourth level joins the third, so no lesson is lost', () => {
  const deep = (levels: number): CourseOutlineItem =>
    levels === 0
      ? { title: 'The lesson', href: '/learn/deep' }
      : {
          kind: 'section',
          title: `Level ${levels}`,
          items: [deep(levels - 1)],
        };
  const html = outline({ items: [deep(5)] });
  expect(html).toContain('href="/learn/deep"');
  expect(html).toContain('Level 5');
  expect(html).toContain('Level 4');
  expect(html).not.toContain('Level 3');
  // Still locked when a level that went away was locked.
  const locked = deep(5) as { items: { items: { locked?: boolean }[] }[] };
  locked.items[0]!.items[0]!.locked = true;
  expect(outline({ items: [locked as never] })).not.toContain('/learn/deep');
});

test('each state and reason is said in words', () => {
  const text = words(outline({ timeZone: 'Asia/Kolkata' }));
  for (const line of [
    'Done',
    'Started',
    'Not passed yet, try again',
    'Waiting for an answer',
    'Sent back with a note',
    'Opens after “Garam masala”',
    'Not part of what you bought',
    'Not available right now',
    'Quiz',
    'Assignment',
    'Practice',
    'Optional',
    'New',
    'Day 8',
  ])
    expect(text, line).toContain(line);
  // The section says the hour, on the course's own clock, by a place's name.
  expect(text).toMatch(/Opens on January 5, 2027 at 9:00\sAM, Kolkata time/);
  // Its lessons don't each say Locked again.
  expect(text).not.toMatch(/Garam masala Locked/);
});

test('optional and preview lessons don’t hold back the count', () => {
  expect(outlineProgress(cleanOutlineItems(COURSE_ITEMS))).toEqual({
    done: 1,
    total: 10,
  });
  expect(outline()).toContain('1 of 10 done');
  // The app's own count wins, and a broken one doesn't.
  expect(outline({ progress: { done: 7, total: 9 } })).toContain('7 of 9 done');
  expect(outline({ progress: { done: -1, total: 9 } })).toContain(
    '1 of 10 done'
  );
});

test('level names are the creator’s, and aren’t said twice', () => {
  const html = outline({
    levelNames: ['Week', 'Day'],
    items: [
      {
        kind: 'section',
        title: 'Week 1: Whole spices',
        items: [{ title: 'A' }],
      },
      {
        kind: 'section',
        title: 'Roasting',
        items: [{ kind: 'section', title: 'Pans', items: [{ title: 'B' }] }],
      },
    ],
  });
  const text = words(html);
  expect(text).not.toContain('Week 1 : Week 1');
  expect(text).toContain('Week 2 : Roasting');
  expect(text).toContain('Day 1 : Pans');
});

test('604 lessons fold into sections, with only the learner’s own open', () => {
  const html = outline({ items: longOutline(604), locale: 'en' });
  expect(html.match(/<details/g)).toHaveLength(Math.ceil(604 / 12));
  expect(html.match(/<details open=""/g)).toHaveLength(1);
  // 100 are done, so lesson 101 is where they are.
  const open = html.slice(html.indexOf('<details open=""'));
  expect(open.slice(0, open.indexOf('</details>'))).toContain('Lesson 101<');
  expect(html).toContain('100 of 604 done');
  expect(html.match(/<li /g)).toHaveLength(604);
  expect(noScriptProblems(html)).toEqual([]);
  // Cheap enough to send: under a megabyte for the longest course we met.
  expect(html.length).toBeLessThan(1_000_000);
});

test('604 lessons in one flat list are cut into numbered parts', () => {
  const flat = longOutline(604, 604)[0]!.items;
  const html = outline({ items: flat });
  expect(html).toContain('Lessons 1 to 25');
  expect(html).toContain('Lessons 601 to 604');
  expect(html.match(/<details open=""/g)).toHaveLength(1);
});

test('a short outline stays open, with no folding', () => {
  const html = outline({ items: longOutline(OUTLINE_OPEN_LESSONS, 5) });
  expect(html).not.toContain('<details');
  expect(outline({ items: longOutline(21, 5) })).toContain('<details');
});

test('go on, news, the end and the terms each show only when given', () => {
  const plain = outline();
  for (const part of [
    'data-course-go-on',
    'data-course-news',
    'data-course-finished',
    'data-course-closing',
    'data-course-terms',
  ])
    expect(plain).not.toContain(part);
  const html = outline({
    goOn: {
      title: 'Your spice box',
      href: '/learn/spice/box',
      detail: 'At 4:05 of 12:30',
    },
    news: { note: 'Two lessons on grinding', on: '2026-12-20' },
    finished: { on: '2026-12-28', certificateHref: '/learn/spice/certificate' },
    refund: { daysLeft: 6, until: '2027-01-06', href: '/account/refund' },
    access: { kind: 'until', on: '2027-12-31' },
    closesOn: '2027-06-30',
  });
  const text = words(html);
  for (const line of [
    'Go on with Your spice box At 4:05 of 12:30',
    'What’s new December 20, 2026 Two lessons on grinding',
    'You finished this course',
    'You finished it on December 28, 2026 .',
    'Get your certificate',
    'You can ask for a refund for 6 more days, until January 6, 2027 .',
    'This course is open to you until December 31, 2027 .',
    'This course closes on June 30, 2027 .',
  ])
    expect(text, line).toContain(line);
  expect(html).toContain('href="/learn/spice/certificate"');
  expect(noScriptProblems(html)).toEqual([]);
});

test('go on says start with when nothing is done, and only on this site', () => {
  const items = [{ title: 'One', href: '/learn/1' }];
  expect(
    words(outline({ items, goOn: { title: 'One', href: '/learn/1' } }))
  ).toContain('Start with One');
  expect(
    outline({
      items,
      goOn: { title: 'One', href: 'https://elsewhere.example' },
    })
  ).not.toContain('elsewhere');
});

test('the refund line counts down and then goes away', () => {
  const refund = (daysLeft: number) =>
    words(outline({ refund: { daysLeft, until: '2027-01-06' } }));
  expect(refund(1)).toContain('for 1 more day, until');
  expect(refund(0)).toContain('Today is the last day to ask for a refund.');
  expect(refund(-1)).not.toContain('refund');
  expect(refund(Number.NaN)).not.toContain('refund');
});

test('no end date never reads as for life', () => {
  const text = words(outline({ access: { kind: 'no-end' } }));
  expect(text).toContain('for as long as the course is online');
  expect(text.toLowerCase()).not.toContain('lifetime');
});

test('beside a lesson the outline is only its title, count and lessons', () => {
  const html = outline({
    side: true,
    headingAs: 'h2',
    goOn: { title: 'X', href: '/learn/x' },
    access: { kind: 'no-end' },
    backHref: '/',
  });
  for (const gone of ['go-on', 'data-course-terms', 'data-course-back'])
    expect(html).not.toContain(gone);
  expect(html).toContain('1 of 10 done');
});

/* A lesson ---------------------------------------------------------------- */

const lesson = (props: Partial<Parameters<typeof LessonPage>[0]> = {}) =>
  draw(LessonPage, {
    courseTitle: COURSE,
    title: 'Your spice box',
    position: { n: 3, total: 24 },
    length: '12 min',
    parts: LESSON_PARTS,
    doneAction: '/learn/spice/box/progress',
    ask: { action: '/learn/spice/box/ask' },
    previous: { title: 'Welcome', href: '/learn/spice/welcome' },
    next: { title: 'Where to buy', href: '/learn/spice/shops' },
    outlineHref: '/learn/spice',
    ...props,
  });

test('every kind of part draws, in the order given', () => {
  const html = lesson();
  const drawn = [...html.matchAll(/data-lesson-part="([a-z_]+)"/g)].map(
    ([, kind]) => kind
  );
  expect(drawn).toEqual(LESSON_PARTS.map((part) => part.kind));
  // `file` is a PDF's twin; the samples hold every other kind.
  expect(new Set([...drawn, 'file'])).toEqual(new Set(LESSON_PART_KINDS));
  const text = words(html);
  for (const line of [
    'Lesson 3 of 24',
    '12 min',
    'Automatic captions. Some words may be wrong.',
    'Transcript',
    'Seven bowls are plenty to start with.',
    'Before you start',
    'Save my ticks',
    'Check my answer',
    'From Vimeo. It loads only when you press it.',
    'Affiliate',
    'Mark as done',
    'Ask the creator',
  ])
    expect(text, line).toContain(line);
});

test('the only thing on a lesson page that needs a script is the frame', () => {
  // The app's player frame is its own page; everything else must work alone.
  const html = lesson();
  expect(noScriptProblems(html)).toEqual(['a <iframe>', 'a <iframe>']);
  const noPlayer = LESSON_PARTS.filter(
    (part) => part.kind !== 'video' && part.kind !== 'audio'
  );
  expect(noScriptProblems(lesson({ parts: noPlayer }))).toEqual([]);
  // With scripts off the frame stays empty, and the page says why.
  expect(html).toMatch(/<noscript><p[^>]*>Your browser is set to block/);
});

test('another site loads only after a press', () => {
  const html = lesson({
    parts: [
      { kind: 'embed', url: 'https://vimeo.com/76979871', title: 'A market' },
    ],
  });
  // Its player is an <object> inside a shut <details>, hidden until opened.
  expect(html).toMatch(/<details[^>]*data-player="in-place"/);
  expect(html).not.toMatch(/<details[^>]*open=""/);
  expect(html).toMatch(/<object[^>]*class="[^"]*hidden[^"]*"/);
  expect(html).not.toContain('<iframe');
  // A site with no player here is a plain link.
  const link = lesson({
    parts: [
      { kind: 'embed', url: 'https://example.com/tool', title: 'A tool' },
    ],
  });
  expect(link).toContain('href="https://example.com/tool"');
  expect(link).not.toContain('<object');
});

test('unsafe or unknown parts are left out and the rest still draws', () => {
  const parts = cleanLessonParts([
    { kind: 'text', text: '  ' },
    { kind: 'text', text: 'Kept' },
    { kind: 'licence_key', key: 'x' },
    { kind: 'video' },
    { kind: 'picture', src: 'javascript:alert(1)', alt: 'x' },
    { kind: 'link', href: 'javascript:alert(1)', title: 'x' },
    { kind: 'embed', url: 'http://vimeo.com/76979871', title: 'not https' },
    { kind: 'file', name: 'x.pdf', action: 'https://elsewhere.example/x' },
    { kind: 'checklist', items: [{ id: '"><b>', text: 'x' }] },
    {
      kind: 'question',
      question: CHECK_QUESTION,
      action: 'https://elsewhere.example',
    },
    { kind: 'callout', tone: 'loud', text: 'Mind' },
    null,
    'x',
  ]);
  expect(parts).toEqual([
    { kind: 'text', text: 'Kept' },
    { kind: 'callout', tone: 'note', text: 'Mind' },
  ]);
  expect(cleanLessonParts({})).toEqual([]);
});

test('a paid link in a lesson says so once, in words and to search engines', () => {
  const link = LESSON_PARTS.find((part) => part.kind === 'link')!;
  const html = lesson({ parts: [link] });
  expect(words(html).match(/Affiliate/g)).toHaveLength(1);
  expect(html).toMatch(/rel="[^"]*sponsored/);
  expect(
    lesson({ parts: [{ ...link, sponsored: undefined } as LessonPart] })
  ).not.toMatch(/Affiliate|sponsored/);
});

test('files are buttons that say which file they are', () => {
  const html = lesson({
    parts: [
      {
        kind: 'pdf',
        name: 'Chart.pdf',
        size: '2 MB',
        openHref: '/f/1',
        action: '/f/1',
        fields: { file: 'f1' },
      },
      { kind: 'file', name: 'Only to read.pdf', openHref: '/f/2' },
    ],
  });
  expect(html).toMatch(/>Open<span class="sr-only">: Chart\.pdf<\/span><\/a>/);
  expect(html).toMatch(
    /<span>Download<span class="sr-only">: Chart\.pdf<\/span><\/span>/
  );
  // No download when the creator didn't allow one.
  expect(html.match(/data-action="download"/g)).toHaveLength(1);
});

test('ticks post by line, and a save is said', () => {
  const checklist = LESSON_PARTS.find((part) => part.kind === 'checklist')!;
  const html = lesson({ parts: [{ ...checklist, saved: true } as LessonPart] });
  expect(html).toMatch(
    /<form[^>]*action="\/learn\/spice\/box\/ticks"[^>]*method="post"/
  );
  expect(html.match(/name="tick"/g)).toHaveLength(3);
  expect(html).toMatch(
    /name="tick"[^>]*checked=""[^>]*value="pan"|value="pan"[^>]*checked=""/
  );
  expect(html).toMatch(/role="status"[^>]*>Your ticks are saved\./);
});

test('a self-check question says nothing of the answer before it’s sent', () => {
  const part: LessonPart = {
    kind: 'question',
    question: CHECK_QUESTION,
    action: '/check',
  };
  const before = lesson({ parts: [part] });
  expect(before).toContain('name="q.store"');
  expect(before).toContain('required=""');
  expect(before).not.toContain('data-verdict');
  const after = words(
    lesson({
      parts: [
        {
          ...part,
          given: 'sun',
          mark: {
            verdict: 'wrong',
            answers: ['tin'],
            explanation: 'Light fades them.',
          },
        },
      ],
    })
  );
  for (const line of [
    'Not right',
    'Right answer In a dark tin with a tight lid',
    'Why Light fades them.',
    'Check another answer',
  ])
    expect(after, line).toContain(line);
});

const SECRETS = [
  'dark tin',
  'Spice chart',
  'iframe',
  'spice-box.jpg',
  'Hello and welcome',
  '/learn/spice/files',
  'data-lesson-part',
  'data-lesson-progress',
  'data-lesson-ask',
];

test('a closed lesson keeps everything of the lesson off the page', () => {
  for (const reason of CLOSED_REASONS) {
    const html = lesson({ closed: { reason } });
    for (const secret of SECRETS)
      expect(html, `${reason}: ${secret}`).not.toContain(secret);
    expect(html).toContain(`data-closed="${reason}"`);
    // The way round it still shows.
    expect(html).toContain('href="/learn/spice"');
    expect(html).toContain('href="/learn/spice/shops"');
  }
  for (const state of ['locked', 'ended', 'something-new'])
    for (const secret of SECRETS)
      expect(lesson({ state: state as never }), state).not.toContain(secret);
});

test('each reason says why and, where one helps, the next step', () => {
  const says = (closed: Parameters<typeof CourseClosed>[0]['closed']) =>
    words(draw(CourseClosed, { closed, timeZone: 'America/New_York' }));
  expect(says({ reason: 'opens', on: '2027-01-05T14:00:00Z' })).toMatch(
    /It opens on January 5, 2027 at 9:00\sAM, New York time/
  );
  expect(says({ reason: 'opens' })).toContain('It opens later.');
  expect(
    says({ reason: 'after-item', after: { title: 'Roasting', href: '/l/2' } })
  ).toContain('when you finish “Roasting”. Go to that lesson');
  expect(says({ reason: 'after-item' })).toContain('the one before it');
  expect(
    says({ reason: 'other-tier', tier: 'With feedback', href: '/buy/c' })
  ).toContain('It comes with “With feedback”. See what’s in each version');
  expect(says({ reason: 'taken-down' })).toContain(
    'This lesson isn’t available right now'
  );
  expect(says({ reason: 'access-ended', on: '2026-12-01' })).toContain(
    'It ended on December 1, 2026 . What you’ve done so far is kept.'
  );
  expect(says({ reason: 'payment-late', href: '/account/pay' })).toContain(
    'Pay now'
  );
  expect(says({ reason: 'course-closed', on: '2027-06-30' })).toContain(
    'It closed on June 30, 2027'
  );
  // When the app couldn't check, it never says they haven't bought it.
  const again = says({ reason: 'try-again', href: '/learn/spice' });
  expect(again).toContain('Try again in a minute. Try again');
  expect(again.toLowerCase()).not.toMatch(/bought|buy|purchase/);
  expect(says({ reason: 'brand-new' as never })).toContain('It opens later.');
  // A button only goes somewhere safe.
  expect(
    draw(CourseClosed, {
      closed: { reason: 'payment-late', href: 'javascript:alert(1)' },
    })
  ).not.toContain('<a');
});

test('the reason is the page’s heading when there’s no course to name', () => {
  const closed = { reason: 'try-again' } as const;
  expect(draw(CourseClosed, { closed })).toMatch(/<h1[^>]*>We can’t open/);
  const named = draw(CourseClosed, { closed, title: COURSE });
  expect(named).toMatch(new RegExp(`<h1[^>]*>${COURSE}</h1>`));
  expect(named.match(/<h1/g)).toHaveLength(1);
});

test('a free preview offers the whole course and takes no progress', () => {
  const html = lesson({ state: 'preview', buyHref: '/buy/spice' });
  expect(html).toContain('href="/buy/spice"');
  expect(words(html)).toContain(`free preview of “${COURSE}”`);
  expect(html).toContain('data-lesson-part="video"');
  expect(html).not.toContain('data-lesson-progress');
  expect(html).not.toContain('data-lesson-ask');
  // Only a preview sells: an owner never sees it.
  expect(lesson({ buyHref: '/buy/spice' })).not.toContain('/buy/spice');
});

test('ask, done and watched say what they do', () => {
  expect(lesson({ doneGoesOn: true })).toContain('Mark as done and go on');
  expect(lesson({ doneAfterWatched: 80 })).toContain(
    'you’ve watched 80% of it'
  );
  expect(lesson({ doneAfterWatched: 80, state: 'done' })).not.toContain('80%');
  const sent = lesson({
    ask: { action: '/ask', status: 'sent', value: 'How long?' },
  });
  expect(sent).toContain('Your question is on its way.');
  expect(sent).not.toContain('How long?');
  const error = lesson({
    ask: { action: '/ask', status: 'error', value: 'How long?' },
  });
  expect(error).toContain('How long?');
  expect(error).toContain('Write your question first.');
  expect(error).toMatch(
    /<details open=""[^>]*data-lesson-ask|data-lesson-ask[^>]*open=""/
  );
  expect(lesson({ ask: { href: 'mailto:me@example.com' } })).toContain(
    'href="mailto:me@example.com"'
  );
});

test('the outline beside a lesson comes after it in the page', () => {
  const html = lesson({
    aside: createElement(CourseOutline, {
      title: COURSE,
      items: COURSE_ITEMS,
      side: true,
      headingAs: 'h2',
    }),
  });
  expect(html.indexOf('<article')).toBeLessThan(html.indexOf('<aside'));
  expect(html).toContain('<aside aria-label="Lessons"');
});

test('a lesson with only its old props draws no new part', () => {
  const html = draw(LessonPage, {
    title: 'Notes',
    text: 'Read | this |\n> first',
  });
  expect(html).not.toContain('data-lesson-part');
  // The old text prop reads as it did: a bar and a > stay as typed.
  expect(html).toContain('&gt; first');
});

/* Quiz and assignment ----------------------------------------------------- */

const quiz = (props: Partial<Parameters<typeof QuizPage>[0]> = {}) =>
  draw(QuizPage, {
    title: 'What do you know?',
    questions: QUIZ_QUESTIONS,
    action: '/learn/spice/quiz-1',
    passMark: 70,
    tries: { left: 2 },
    ...props,
  });

test('a quiz is one form with a field for each question', () => {
  const html = quiz({ canSave: true });
  expect(html.match(/<form/g)).toHaveLength(1);
  for (const { id } of QUIZ_QUESTIONS) expect(html).toContain(`name="q.${id}"`);
  const text = words(html);
  for (const line of [
    'Question 1 of 6 · 2 points',
    'Question 3 of 6 · 1 point ',
    'Pick all that fit.',
    'Show a hint',
    'True',
    'To pass: 70%',
    'Tries left: 2',
    'Send my answers Save for later',
  ])
    expect(text, line).toContain(line);
  expect(html).toMatch(
    /formnovalidate=""[^>]*name="save"|name="save"[^>]*formnovalidate=""/i
  );
  expect(noScriptProblems(html)).toEqual([]);
  // Nothing on the page gives an answer away.
  expect(html).not.toContain('data-verdict');
  expect(html).not.toContain('Right answer');
});

test('what was answered is drawn again, with what’s missing', () => {
  const html = quiz({ values: QUIZ_VALUES, missing: ['q4'] });
  expect(html).toMatch(
    /role="status"[^>]*>Some questions still need an answer/
  );
  expect(html.match(/data-invalid=""/g)).toHaveLength(1);
  expect(html.match(/checked=""/g)).toHaveLength(4);
  expect(html).toContain('value="35"');
  expect(html).toContain('Two parts cumin, one part coriander.</textarea>');
});

test('questions are cleaned: an id, words and two answers at least', () => {
  const kept = cleanQuestions([
    {
      id: 'a',
      kind: 'one_answer',
      text: 'One?',
      options: [{ id: 'x', text: 'X' }],
    },
    { id: 'b', kind: 'order', text: 'Later' },
    { id: 'c d', kind: 'number', text: 'Bad id' },
    { id: 'e', kind: 'number', text: 'Kept' },
    { id: 'e', kind: 'number', text: 'Twice' },
    { id: 'f', kind: 'true_false', text: 'Kept too', points: -3 },
  ]);
  expect(kept.map(({ id }) => id)).toEqual(['e', 'f']);
  expect(kept[1]).not.toHaveProperty('points');
  expect(quiz({ questions: [] })).toContain('No questions yet.');
});

test('a result shows the score, the verdicts, and only the answers it’s given', () => {
  const html = quiz({
    values: QUIZ_VALUES,
    retryHref: '/learn/spice/quiz-1?again=1',
    result: {
      state: 'failed',
      percent: 62,
      points: 8,
      pointsTotal: 13,
      best: 65,
      marks: {
        q1: {
          verdict: 'wrong',
          points: 0,
          answers: ['a'],
          explanation: 'Small seeds burn first.',
        },
        q2: { verdict: 'part', points: 2 },
        q3: { verdict: 'right', points: 1, answers: ['false'] },
        q6: { verdict: 'waiting', note: 'Reading it tonight.' },
      },
    },
  });
  expect(html).not.toContain('data-quiz-form');
  const text = words(html);
  for (const line of [
    'Not passed yet',
    'Your score: 62% 8 of 13 points',
    'Your best so far: 65%',
    'Tries left: 2',
    'Try again',
    '0 of 2 points',
    'Your answer Cinnamon Not right Right answer Cumin Why Small seeds burn first.',
    'Partly right',
    'Waiting for an answer From the creator Reading it tonight.',
  ])
    expect(text, line).toContain(line);
  // Right already: the answer isn't said twice. No answers sent, none shown.
  expect(html.match(/data-feedback="answer"/g)).toHaveLength(1);
});

test('no try is offered when none is left, or the next one isn’t open', () => {
  const failed = { state: 'failed', percent: 20 } as const;
  const none = quiz({
    result: failed,
    retryHref: '/again',
    tries: { left: 0 },
  });
  expect(none).toContain('No tries left.');
  expect(none).not.toContain('/again');
  const later = quiz({
    result: failed,
    retryHref: '/again',
    tries: { left: 1, nextOn: '2027-01-02' },
  });
  expect(words(later)).toContain('You can try again on January 2, 2027 .');
  expect(later).not.toContain('/again');
  expect(
    quiz({ result: { state: 'waiting' }, retryHref: '/again', tries: {} })
  ).not.toContain('/again');
  expect(quiz({ tries: {} })).toContain('Try as often as you like.');
});

test('a closed quiz or assignment shows no question and no task', () => {
  const closed = { reason: 'after-item' } as const;
  expect(quiz({ closed })).not.toContain('data-question');
  const html = draw(AssignmentPage, {
    title: 'Roast',
    task: 'Roast the cumin.',
    action: '/hand-in',
    closed,
  });
  expect(html).not.toContain('Roast the cumin');
  expect(html).not.toContain('<form');
});

const assignment = (
  props: Partial<Parameters<typeof AssignmentPage>[0]> = {}
) =>
  draw(AssignmentPage, {
    title: 'Roast your own cumin',
    task: LESSON_TEXT,
    examples: [{ name: 'Example.pdf', openHref: '/f/example' }],
    action: '/learn/spice/roast',
    ...props,
  });

test('an assignment asks for words, a link or both', () => {
  const both = assignment();
  expect(both).toContain('name="text"');
  expect(both).toContain('name="link"');
  // With two ways, neither is required by the browser; the app checks.
  expect(both).not.toContain('required=""');
  expect(both).toContain('Example.pdf');
  expect(noScriptProblems(both)).toEqual([]);
  const one = assignment({ answers: ['link'], problem: 'link' });
  expect(one).not.toContain('name="text"');
  expect(one).toContain('required=""');
  expect(one).toContain('Add a link that starts with https://.');
  expect(assignment({ problem: 'empty' })).toMatch(
    /role="status"[^>]*>Write your work or add a link\./
  );
});

test('each place it can stand says so, with the note and the work', () => {
  const work = {
    on: '2026-12-20',
    text: 'It <b>smelled</b> nutty.',
    link: 'https://example.com/photo',
    note: 'Lovely. A shade darker next time.',
  };
  const waiting = assignment({ state: 'waiting', work });
  expect(words(waiting)).toContain('You handed it in on December 20, 2026 .');
  expect(waiting).toContain('The creator reads it and answers you here.');
  expect(waiting).not.toContain('<form');
  expect(waiting).toContain('It &lt;b&gt;smelled&lt;/b&gt; nutty.');
  const back = assignment({ state: 'sent-back', work });
  expect(back).toContain('A shade darker next time.');
  expect(back).toContain('Hand in again');
  // The form starts from what was handed in.
  expect(back).toMatch(/<textarea[^>]*>It &lt;b&gt;smelled/);
  const approved = assignment({
    state: 'approved',
    work: { ...work, link: 'javascript:alert(1)' },
    earlier: [
      { on: '2026-12-18', text: 'Second try' },
      { on: '2026-12-15', text: 'First try', note: 'Too pale' },
    ],
  });
  expect(approved).not.toContain('javascript:');
  expect(words(approved)).toContain('Version 2 December 18, 2026 Second try');
  expect(words(approved)).toContain('Version 1 December 15, 2026 First try');
});

/* The card ---------------------------------------------------------------- */

const card = (facts: unknown) =>
  draw(CourseCard as ComponentType<Record<string, unknown>>, {
    title: COURSE,
    price: '$40',
    href: '/buy/spice',
    facts,
  });

test('the card says what a buyer should know before paying', () => {
  const html = card({
    tiers: [
      { name: 'The course', price: '$40', was: '$70' },
      {
        name: 'With a call',
        price: '$310',
        soldOut: true,
        detail: '30 minutes',
      },
    ],
    access: { kind: 'length', n: 12, unit: 'month' },
    refund: { kind: 'days', n: 14, maxOpenedPercent: 20 },
    languages: ['en', 'hi'],
    captions: [{ language: 'en' }, { language: 'hi', automatic: true }],
    updated: '2026-12-01',
    trailerHref: '/preview/spice/trailer',
    placesLeft: 1,
    priceEnds: '2027-01-15',
  });
  const text = words(html);
  for (const line of [
    'Pick what you get The course',
    'With a call 30 minutes Sold out',
    'Open to you for 12 months after buying',
    'Money back within 14 days of buying, if you’ve opened no more than 20% of the course',
    'In English and Hindi',
    'Captions: English',
    'Automatic captions: Hindi',
    'Updated December 1, 2026',
    'Watch the trailer',
    'This price ends on January 15, 2027',
    '1 place left',
  ])
    expect(text, line).toContain(line);
  // A sold out version shows no price to pay.
  expect(text).not.toContain('$310');
  expect(noScriptProblems(html)).toEqual([]);
});

test('a card with no facts, or broken ones, draws as it did', () => {
  const plain = card(undefined);
  for (const facts of [null, 'x', [], {}, { tiers: [{ name: 'No price' }] }])
    expect(card(facts)).toBe(plain);
  // A refund limit it can't read must not turn into "for any reason".
  expect(
    cleanCourseFacts({
      refund: { kind: 'days', n: 14, maxOpenedPercent: 'some' },
    })
  ).toEqual({});
  expect(
    cleanCourseFacts({
      access: { kind: 'length', n: 0, unit: 'month' },
      priceEnds: 'soon',
      placesLeft: 2.5,
    })
  ).toEqual({});
});

/* Dates and languages ------------------------------------------------------ */

test('a day is one day everywhere; an hour needs the course’s zone', () => {
  expect(courseMoment('2027-01-05', 'en', 'Asia/Kolkata')?.text).toBe(
    'January 5, 2027'
  );
  const late = '2027-01-05T20:00:00Z';
  expect(courseMoment(late, 'en')?.text).toBe('January 5, 2027');
  expect(courseMoment(late, 'en', 'Asia/Kolkata')?.text).toMatch(
    /^January 6, 2027 at 1:30\sAM$/
  );
  // Across a clock change the hour is the one people there read.
  expect(
    courseMoment('2027-03-14T13:00:00Z', 'en', 'America/New_York')?.text
  ).toMatch(/9:00\sAM$/);
  expect(courseMoment(late, 'en', 'Nowhere/Land')?.place).toBeUndefined();
  for (const bad of ['soon', '', null, undefined])
    expect(courseMoment(bad)).toBeNull();
  expect(courseMoment('2027-01-05', 'not a locale')?.text).toBe(
    'January 5, 2027'
  );
});

test('the pages speak the page’s language, numbers and dates too', () => {
  const html = renderToStaticMarkup(
    createElement(
      CreatorTheme,
      { theme: { language: 'de' }, words: WORDS_DE },
      createElement(CourseOutline, {
        title: 'Kurs',
        items: COURSE_ITEMS,
        access: { kind: 'until', on: '2027-12-31' },
      }),
      createElement(QuizPage, {
        title: 'Quiz',
        questions: QUIZ_QUESTIONS,
        action: '/q',
        passMark: 70,
      })
    )
  ).replaceAll('<!-- -->', '');
  const text = words(html);
  expect(text).toContain('1 von 10 erledigt');
  expect(text).toContain('bis 31. Dezember 2027 offen');
  expect(text).toContain('Antworten abgeben');
  expect(text).toMatch(/Zum Bestehen: 70\s%/);
  expect(COURSE_CLOSED_LABELS.takenDownTitle).toBe(
    'This lesson isn’t available right now'
  );
});
