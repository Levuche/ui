import { mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { createElement as h, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  AssignmentPage,
  Certificate,
  CertificateCheck,
  CertificateName,
  CourseCard,
  CourseClosed,
  CourseList,
  CourseOutline,
  CreatorTheme,
  LessonPage,
  QuizPage,
  StudentView,
} from '../src';
import { expectNoA11yViolations } from './a11y';
import {
  CERTIFICATE,
  COURSE,
  COURSE_ITEMS,
  LESSON_PARTS,
  LESSON_TEXT,
  longOutline,
  QUIZ_QUESTIONS,
  QUIZ_VALUES,
} from './course-samples';

/*
 * The course pages in a real browser, drawn as the app draws them: plain
 * HTML with the stylesheet and no script of ours. Each page is measured at
 * 320, 390, 1024 and 1440 px, light and dark. Set COURSE_SCREENS to a folder
 * to keep a picture of each.
 */

const CSS = readdirSync('gallery-dist/assets')
  .filter((file) => file.endsWith('.css'))
  .map((file) => readFileSync(`gallery-dist/assets/${file}`, 'utf8'))
  .join('\n');

const SHOTS = process.env.COURSE_SCREENS;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

/** The app's player, as a frame with nothing in it. */
const lessonProps = {
  courseTitle: COURSE,
  title: 'Your spice box',
  position: { n: 3, total: 24 },
  length: '12 min',
  parts: LESSON_PARTS,
  doneAction: '/progress',
  doneGoesOn: true,
  ask: { action: '/ask' },
  previous: { title: 'Welcome', href: '/learn/spice/welcome' },
  next: { title: 'Where to buy', href: '/learn/spice/shops' },
  outlineHref: '/learn/spice',
};

/** Every page, and the widest column the app gives it, in rem. */
const PAGES: Record<string, { page: ReactNode; width: number }> = {
  outline: {
    width: 48,
    page: h(CourseOutline, {
      title: COURSE,
      items: COURSE_ITEMS,
      levelNames: ['Week'],
      timeZone: 'Asia/Kolkata',
      goOn: {
        title: 'Your spice box',
        href: '/learn/spice/box',
        detail: 'At 4:05 of 12:30',
      },
      news: { note: 'Two new lessons on grinding', on: '2026-12-20' },
      access: { kind: 'until', on: '2027-12-31' },
      refund: { daysLeft: 6, until: '2027-01-06', href: '/refund' },
      backHref: '/',
    }),
  },
  'outline-604': {
    width: 48,
    page: h(CourseOutline, { title: COURSE, items: longOutline(604) }),
  },
  lesson: {
    width: 68,
    page: h(LessonPage, {
      ...lessonProps,
      aside: h(CourseOutline, {
        title: COURSE,
        items: COURSE_ITEMS,
        side: true,
        headingAs: 'h2',
      }),
    }),
  },
  preview: {
    width: 48,
    page: h(LessonPage, {
      ...lessonProps,
      state: 'preview',
      buyHref: '/buy/spice',
      parts: LESSON_PARTS.slice(0, 1),
    }),
  },
  'lesson-shut': {
    width: 48,
    page: h(LessonPage, {
      ...lessonProps,
      closed: { reason: 'opens', on: '2027-01-05T03:30:00Z' },
      timeZone: 'Asia/Kolkata',
    }),
  },
  'payment-late': {
    width: 48,
    page: h(CourseClosed, {
      title: COURSE,
      closed: { reason: 'payment-late', href: '/pay' },
      backHref: '/',
    }),
  },
  quiz: {
    width: 48,
    page: h(QuizPage, {
      courseTitle: COURSE,
      title: 'What do you know so far?',
      questions: QUIZ_QUESTIONS,
      action: '/quiz',
      passMark: 70,
      tries: { left: 2 },
      canSave: true,
      values: { q1: 'a' },
      missing: ['q4'],
    }),
  },
  'quiz-result': {
    width: 48,
    page: h(QuizPage, {
      courseTitle: COURSE,
      title: 'What do you know so far?',
      questions: QUIZ_QUESTIONS,
      passMark: 70,
      tries: { left: 1 },
      retryHref: '/quiz?again=1',
      values: QUIZ_VALUES,
      result: {
        state: 'failed',
        percent: 56,
        points: 7,
        pointsTotal: 13,
        marks: {
          q1: {
            verdict: 'wrong',
            points: 0,
            answers: ['a'],
            explanation: 'Small seeds take the heat first.',
          },
          q2: { verdict: 'right', points: 3 },
          q3: { verdict: 'right', points: 1 },
          q4: { verdict: 'part', points: 0.5 },
          q6: { verdict: 'waiting' },
        },
      },
    }),
  },
  assignment: {
    width: 48,
    page: h(AssignmentPage, {
      courseTitle: COURSE,
      title: 'Roast your own cumin',
      task: LESSON_TEXT,
      action: '/roast',
      state: 'sent-back',
      work: {
        on: '2026-12-20',
        text: 'I roasted it for two minutes.',
        note: 'Give it one more minute.',
      },
      earlier: [{ on: '2026-12-15', text: 'My first try.' }],
      canSave: true,
    }),
  },
  card: {
    width: 26,
    page: h(CourseCard, {
      title: COURSE,
      detail: 'Buy, roast and blend your own, in short lessons.',
      level: 'Beginner',
      lessons: 24,
      duration: '3 h 20 min',
      price: '$40',
      was: '$70',
      href: '/buy/spice',
      previewHref: '/preview/spice/welcome',
      outline: [
        { title: 'Whole spices', lessons: 8 },
        { title: 'Blends', lessons: 16 },
      ],
      facts: {
        tiers: [
          { name: 'The course', price: '$40', was: '$70' },
          {
            name: 'With feedback',
            price: '$90',
            detail: 'I read your work and write back',
          },
        ],
        access: { kind: 'length', n: 12, unit: 'month' },
        refund: { kind: 'days', n: 14, maxOpenedPercent: 20 },
        languages: ['en'],
        captions: [{ language: 'en' }, { language: 'hi', automatic: true }],
        updated: '2026-12-01',
        trailerHref: '/preview/spice/trailer',
        placesLeft: 7,
        priceEnds: '2027-01-15',
      },
    }),
  },
};

const { learner: LEARNER, ...CERTIFICATE_PREVIEW } = CERTIFICATE;

Object.assign(PAGES, {
  certificate: {
    width: 64,
    page: h(Certificate, {
      ...CERTIFICATE,
      checkHref: '/certificate/DO-7K4M-92QX',
      correctHref: '/learn/spice/certificate/name',
      backHref: '/learn/spice',
    }),
  },
  // The longest words a certificate takes, on US paper with a band.
  'certificate-long': {
    width: 64,
    page: h(Certificate, {
      ...CERTIFICATE,
      learner:
        'Maria Aurelia Donaudampfschifffahrtsgesellschaft de la Fuente y Villanueva',
      courseTitle:
        'The complete home cook’s guide to blending, roasting and keeping your own spices',
      paper: 'letter',
      design: { style: 'band', paper: '#fffaf0', accent: '#0f766e' },
    }),
  },
  'certificate-check': {
    width: 40,
    page: h(CertificateCheck, {
      state: 'valid',
      learner: LEARNER,
      number: CERTIFICATE.number,
      courseTitle: COURSE,
      seller: CERTIFICATE.seller,
      issuedOn: '2026-12-29',
      finishedOn: '2026-12-28',
      hours: '12 hours',
      checkAction: '/certificate',
    }),
  },
  'certificate-ended': {
    width: 40,
    page: h(CertificateCheck, {
      state: 'ended',
      endedOn: '2027-01-02',
      endReason: 'replaced',
      number: CERTIFICATE.number,
      courseTitle: COURSE,
      seller: CERTIFICATE.seller,
      checkAction: '/certificate',
    }),
  },
  'certificate-name': {
    width: 40,
    page: h(CertificateName, { action: '/name', backHref: '/learn/spice' }),
  },
  'certificate-preview': {
    width: 64,
    page: h(CertificateName, {
      action: '/name',
      name: LEARNER,
      showName: true,
      preview: CERTIFICATE_PREVIEW,
    }),
  },
  'student-view': {
    width: 68,
    page: h(StudentView, {
      tiers: [
        { id: 't1', name: 'The course' },
        { id: 't2', name: 'With feedback' },
      ],
      tier: 't2',
      day: 8,
      date: '2027-01-05',
      action: '/learn/spice',
      exitHref: '/store',
    }),
  },
  'course-list': {
    width: 48,
    page: h(CourseList, {
      backHref: '/',
      courses: [
        {
          title: COURSE,
          href: '/account/course/c1',
          state: 'started',
          progress: { done: 3, total: 24 },
          next: 'Roasting',
          until: '2027-12-31',
        },
        {
          title: 'Pickles for every season, from raw mango to lime',
          href: '/account/course/c2',
          state: 'finished',
          progress: { done: 9, total: 9 },
          certificateHref: '/certificate/c2',
        },
        { title: 'Breads', href: '/account/course/c3', state: 'ended' },
      ],
    }),
  },
} satisfies Record<string, { page: ReactNode; width: number }>);

const html = (name: string, scheme: 'light' | 'dark', rtl = false) =>
  `<!doctype html><html lang="en"><head><title>${name}</title><meta name="viewport" content="width=device-width, initial-scale=1"><style>${CSS}</style></head><body style="margin:0">${renderToStaticMarkup(
    h(
      CreatorTheme,
      { theme: { scheme }, dir: rtl ? 'rtl' : 'ltr' },
      h(
        'main',
        {
          style: {
            maxWidth: `${PAGES[name]!.width}rem`,
            margin: '0 auto',
            padding: '1.25rem',
          },
        },
        PAGES[name]!.page
      )
    )
  )}</body></html>`;

/** Words drawn outside their page, or a page that scrolls sideways. */
const spills = (page: Page) =>
  page.evaluate(() => {
    const root = document.documentElement;
    const wide = root.scrollWidth > root.clientWidth;
    const out = [...document.querySelectorAll<HTMLElement>('main *')]
      .filter((el) => {
        // A table and code scroll in their own box, on purpose.
        if (el.closest('[data-rich-table], [data-rich-code]') !== null)
          return false;
        if (el.closest('.sr-only, noscript, svg')) return false;
        // Another block's bar slides its fill out of a clipped track.
        if (el.closest('[data-layout-ignore]')) return false;
        const box = el.getBoundingClientRect();
        if (!box.width || !box.height) return false;
        return box.left < -1 || box.right > root.clientWidth + 1;
      })
      .map((el) => `${el.tagName} ${el.textContent?.slice(0, 40) ?? ''}`);
    return { wide, out };
  });

for (const name of Object.keys(PAGES)) {
  test(`${name}: fits from 320 to 1440 px, light and dark`, async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'sets its own widths');
    for (const scheme of ['light', 'dark'] as const)
      for (const width of [320, 390, 1024, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await page.setContent(html(name, scheme));
        expect(await spills(page), `${name} ${scheme} ${width}`).toEqual({
          wide: false,
          out: [],
        });
        if (SHOTS)
          await page.screenshot({
            path: `${SHOTS}/${name}-${width}-${scheme}.png`,
            fullPage: true,
          });
      }
    await page.setViewportSize({ width: 320, height: 900 });
    await page.setContent(html(name, 'light', true));
    expect(await spills(page), `${name} right to left`).toEqual({
      wide: false,
      out: [],
    });
  });

  test(`${name}: has no serious accessibility problems`, async ({ page }) => {
    for (const scheme of ['light', 'dark'] as const) {
      await page.setContent(html(name, scheme));
      await expectNoA11yViolations(page, 'main');
    }
  });

  test(`${name}: every button and field is big enough to tap`, async ({
    page,
  }) => {
    await page.setContent(html(name, 'light'));
    const small = await page.evaluate(() => {
      const min = matchMedia('(pointer: coarse)').matches ? 48 : 44;
      return [
        ...document.querySelectorAll<HTMLElement>(
          'main button, main summary, main [data-option], main [data-part="button"], main textarea, main input[type="text"], main input[type="url"]'
        ),
      ]
        .filter((el) => {
          const box = el.getBoundingClientRect();
          return box.height > 0 && box.height < min;
        })
        .map((el) => `${el.tagName} ${el.textContent?.slice(0, 30)}`);
    });
    expect(small).toEqual([]);
  });
}

test.describe('with scripts off', () => {
  test.use({ javaScriptEnabled: false });

  test('sections, the transcript and the hint open on a press', async ({
    page,
  }) => {
    await page.setContent(html('lesson', 'light'));
    const said = page.getByText('Today we open the box and smell each one.');
    await expect(said).toBeHidden();
    await page.locator('[data-lesson-transcript] summary').first().click();
    await expect(said).toBeVisible();
    // The frame has nothing to run, and the page says so.
    await expect(
      page.getByText(/Your browser is set to block scripts/).first()
    ).toBeVisible();
    await page.setContent(html('quiz', 'light'));
    await page.getByText('Show a hint').click();
    await expect(page.getByText('It’s the smallest one.')).toBeVisible();
    await page.setContent(html('outline-604', 'light'));
    const first = page.getByRole('link', { name: 'Lesson 1', exact: true });
    await expect(first).toBeHidden();
    await page.locator('summary').first().click();
    await expect(first).toBeVisible();
  });

  test('the keyboard answers a question and reaches Send', async ({ page }) => {
    await page.setContent(html('quiz', 'light'));
    await page.getByRole('radio', { name: 'Cumin' }).focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('radio', { name: 'Cinnamon' })).toBeChecked();
    await page.getByRole('button', { name: 'Send my answers' }).focus();
    await page.keyboard.press('Tab');
    await expect(
      page.getByRole('button', { name: 'Save for later' })
    ).toBeFocused();
  });
});

test('the outline sits beside a lesson on a wide screen, under it on a phone', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'sets its own widths');
  const boxes = () =>
    page.evaluate(() => {
      const box = (selector: string) =>
        document.querySelector(selector)!.getBoundingClientRect().toJSON();
      return { lesson: box('main article'), aside: box('main aside') };
    });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.setContent(html('lesson', 'light'));
  const wide = await boxes();
  expect(wide.aside.left).toBeGreaterThan(wide.lesson.right);
  // Lines stay a length that reads well.
  expect(wide.lesson.width).toBeLessThan(760);
  await page.setViewportSize({ width: 390, height: 900 });
  const phone = await boxes();
  expect(phone.aside.top).toBeGreaterThan(phone.lesson.bottom);
});

test('a certificate prints alone, on one page of its own paper', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'one printer is enough');
  for (const [name, width, height] of [
    ['certificate', 841.9, 595.3],
    ['certificate-long', 792, 612],
  ] as const) {
    // The rest of an app's page around it, which mustn't reach the paper.
    await page.setContent(
      html(name, 'dark')
        .replace('<main', '<header style="height:900px">Shop</header><main')
        .replace('</main>', '</main><footer>Terms</footer>')
    );
    const pdf = await page.pdf({
      preferCSSPageSize: true,
      printBackground: true,
      ...(SHOTS ? { path: `${SHOTS}/${name}-print.pdf` } : {}),
    });
    const text = pdf.toString('latin1');
    expect(text.match(/\/Type\s*\/Page\b/g), name).toHaveLength(1);
    const box = text.match(/\/MediaBox\s*\[\s*0 0 ([\d.]+) ([\d.]+)/)!;
    expect(Math.abs(Number(box[1]) - width), name).toBeLessThan(1.5);
    expect(Math.abs(Number(box[2]) - height), name).toBeLessThan(1.5);
    await page.emulateMedia({ media: 'print' });
    await expect(page.getByText('Shop')).toBeHidden();
    await expect(page.getByText('Terms')).toBeHidden();
    await expect(page.locator('[data-certificate-sheet]')).toBeVisible();
    await page.emulateMedia({ media: null });
  }
});

test('a certificate keeps its shape, with nothing cut, from a small tablet up', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'sets its own widths');
  for (const name of ['certificate', 'certificate-long'])
    for (const width of [720, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.setContent(html(name, 'light'));
      const found = await page.evaluate(() => {
        const sheet = document.querySelector<HTMLElement>(
          '[data-certificate-sheet]'
        )!;
        const box = sheet.getBoundingClientRect();
        const small = [
          ...sheet.querySelectorAll<HTMLElement>('p, dt, dd, span'),
        ]
          .filter((el) => el.textContent?.trim() && !el.children.length)
          .filter((el) => parseFloat(getComputedStyle(el).fontSize) < 12);
        return {
          ratio: box.width / box.height,
          cut: sheet.scrollHeight - sheet.clientHeight,
          small: small.map((el) => el.textContent),
        };
      });
      const paper = name === 'certificate' ? 297 / 210 : 11 / 8.5;
      expect(Math.abs(found.ratio - paper), `${name} ${width}`).toBeLessThan(
        0.02
      );
      expect(found.cut, `${name} ${width}`).toBeLessThanOrEqual(1);
      expect(found.small, `${name} ${width}`).toEqual([]);
    }
});
