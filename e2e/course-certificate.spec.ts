import { expect, test } from '@playwright/test';
import { createElement, type ComponentType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  CERTIFICATE_NAME_MAX,
  CERTIFICATE_PAPERS,
  CERTIFICATE_STYLES,
  Certificate,
  CertificateCheck,
  CertificateName,
  CourseList,
  CreatorTheme,
  StudentView,
  certificateColors,
  certificateDesignMoved,
  cleanCourseList,
  contrastRatio,
  noScriptProblems,
} from '../src';
import { WORDS_DE } from '../src/system/words/de';
import { CERTIFICATE, COURSE } from './course-samples';

/*
 * The certificate, its public check page and the form for its name, the bar
 * a creator sees as a student, and a buyer's list of courses. Drawn as a
 * live page draws them, with no script. No browser.
 */

const draw = <P extends object>(Component: ComponentType<P>, props: P) =>
  renderToStaticMarkup(createElement(Component, props)).replaceAll(
    '<!-- -->',
    ''
  );

const words = (html: string) =>
  html
    .replace(/<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/* The certificate --------------------------------------------------------- */

const sheet = (props: Partial<Parameters<typeof Certificate>[0]> = {}) =>
  draw(Certificate, { ...CERTIFICATE, ...props });

test('the certificate says who, what, when, how to check it', () => {
  const html = sheet({ checkHref: '/certificate/DO-7K4M-92QX' });
  const text = words(html);
  for (const line of [
    'Certificate of completion',
    'Awarded to Asha Rao for finishing the course Spice blending at home',
    'Finished on December 28, 2026',
    'Course length 12 hours',
    'Given by Desi Origins',
    'Mira Shah Cook and teacher',
    'Certificate number DO-7K4M-92QX',
    'Check it at desi.levuche.page/certificate/DO-7K4M-92QX',
  ])
    expect(text, line).toContain(line);
  expect(html).toContain('href="/certificate/DO-7K4M-92QX"');
  expect(noScriptProblems(html)).toEqual([]);
});

test('it always says it isn’t a degree or a licence, whatever the labels', () => {
  const line = 'It isn’t a degree or a licence.';
  expect(sheet()).toContain(line);
  expect(
    sheet({ labels: { notDegree: 'An accredited diploma' } as never })
  ).toContain(line);
  expect(sheet({ printable: false })).toContain(line);
  const german = renderToStaticMarkup(
    createElement(
      CreatorTheme,
      { theme: { language: 'de' }, words: WORDS_DE },
      createElement(Certificate, CERTIFICATE)
    )
  );
  expect(german).toContain('kein Studienabschluss und keine Lizenz');
  expect(german).toContain('28. Dezember 2026');
});

test('every design reads at 4.5:1, whatever the creator picks', () => {
  const picks = [
    undefined,
    '#ffffff',
    '#000000',
    '#fff4c2',
    '#777777',
    '#ff8a3d',
    '#0f766e',
    'red',
    'url(x)',
    'javascript:alert(1)',
  ];
  for (const paper of picks)
    for (const ink of picks)
      for (const accent of picks) {
        const c = certificateColors({ paper, ink, accent });
        const name = JSON.stringify({ paper, ink, accent });
        for (const color of Object.values(c))
          expect(color, name).toMatch(/^#[0-9a-f]{6}$/);
        for (const [front, back] of [
          [c.ink, c.paper],
          [c.soft, c.paper],
          [c.accent, c.paper],
          [c.onAccent, c.accent],
        ])
          expect(
            contrastRatio(front!, back!),
            `${name} ${front} on ${back}`
          ).toBeGreaterThanOrEqual(4.5);
      }
  // One that reads already stays exactly as picked.
  expect(
    certificateColors({ paper: '#ffffff', ink: '#111111', accent: '#0f766e' })
  ).toMatchObject({ ink: '#111111', accent: '#0f766e' });
  // An editor can say which one it moved.
  expect(certificateDesignMoved({ ink: '#fafafa', accent: '#0f766e' })).toEqual(
    ['ink']
  );
});

test('the sheet has its own colours, so a dark page doesn’t change it', () => {
  const html = sheet({ design: { paper: '#fffdf5', ink: '#222222' } });
  expect(html).toContain('--site-bg:#fffdf5');
  expect(html).toContain('--site-text:#222222');
  expect(html).toContain('color-scheme:light');
});

test('it prints alone on one page of its own paper', () => {
  for (const paper of CERTIFICATE_PAPERS) {
    const html = sheet({ paper });
    const css = html.match(/<style[^>]*>([\s\S]*?)<\/style>/)![1]!;
    expect(css).toContain(
      `@page{size:${paper === 'a4' ? 'A4' : 'letter'} landscape;margin:0}`
    );
    // Everything that isn't the sheet is left out of the print.
    expect(css).toContain('display:none!important');
    expect(html).toContain(`data-certificate-sheet="${paper}"`);
  }
  // A paper it doesn't know is A4, and nothing typed reaches the style.
  expect(sheet({ paper: '</style><script>' as never })).toContain(
    'data-certificate-sheet="a4"'
  );
  // A preview leaves the printer alone.
  expect(sheet({ printable: false })).not.toContain('@page');
});

test('blank parts take no space, unsafe pictures aren’t drawn', () => {
  const html = draw(Certificate, {
    learner: 'Asha',
    courseTitle: 'C',
    seller: 'S',
    logo: 'javascript:alert(1)',
    signer: { name: ' ', signature: '/s.png' },
    wording: '',
    number: '',
  });
  expect(html).not.toContain('<img');
  expect(html).not.toContain('data-certificate-signer');
  expect(words(html)).not.toMatch(/Certificate number|Check it at|Finished on/);
  const full = sheet({ logo: '/logo.png' });
  // The creator's name is beside the logo in words.
  expect(full).toMatch(/<img src="\/logo\.png" alt=""/);
});

test('longer names are drawn smaller, and typed marks stay words', () => {
  const size = (learner: string) =>
    sheet({ learner }).match(
      /data-certificate-learner=""[^>]*class="([^"]*)"/
    )![1]!;
  expect(size('Asha Rao')).toContain('5.4cqw');
  expect(size('Wolfeschlegelsteinhausen Bergerdorff')).toContain('4.2cqw');
  expect(size('x'.repeat(CERTIFICATE_NAME_MAX))).toContain('3.1cqw');
  expect(sheet({ learner: '<b>Asha</b>' })).toContain(
    '&lt;b&gt;Asha&lt;/b&gt;'
  );
  expect(sheet({ learner: 'عائشة' })).toMatch(
    /data-certificate-learner=""[^>]*dir="auto"/
  );
});

test('each look draws its own edge, and an unknown one the frame', () => {
  const edges = CERTIFICATE_STYLES.map(
    (style) =>
      sheet({ design: { style } }).match(/data-certificate-style="(\w+)"/)![1]
  );
  expect(edges).toEqual([...CERTIFICATE_STYLES]);
  expect(sheet({ design: { style: 'gold' as never } })).toContain(
    'data-certificate-style="frame"'
  );
});

/* Checking ----------------------------------------------------------------- */

const check = (props: Parameters<typeof CertificateCheck>[0]) =>
  draw(CertificateCheck, {
    number: CERTIFICATE.number,
    courseTitle: COURSE,
    seller: CERTIFICATE.seller,
    issuedOn: '2026-12-29',
    finishedOn: '2026-12-28',
    hours: '12 hours',
    checkAction: '/certificate',
    ...props,
  });

test('a valid one says so, with the name only when it’s given', () => {
  const shown = words(check({ state: 'valid', learner: 'Asha Rao' }));
  for (const line of [
    'This certificate is valid',
    'Desi Origins gave it on December 29, 2026 .',
    'Name Asha Rao',
    'Course Spice blending at home',
    'Finished on December 28, 2026',
    'Course length 12 hours',
    'Certificate number DO-7K4M-92QX',
    'It isn’t a degree or a licence.',
    'Check another certificate',
  ])
    expect(shown, line).toContain(line);
  expect(words(check({ state: 'valid' }))).toContain(
    'Name The learner chose not to show it here'
  );
});

test('an ended one says why in a word, never that there was a refund', () => {
  const ended = (endReason?: 'replaced' | 'withdrawn' | 'cancelled') =>
    words(check({ state: 'ended', endedOn: '2027-01-02', endReason }));
  expect(ended('replaced')).toContain(
    'This certificate has ended It ended on January 2, 2027 . A newer one took its place.'
  );
  expect(ended('withdrawn')).toContain('Desi Origins took it back.');
  expect(ended('cancelled')).toContain(
    'The place on the course was cancelled.'
  );
  expect(ended()).toContain('It ended on January 2, 2027 .');
  for (const text of [
    ended('replaced'),
    ended('withdrawn'),
    ended('cancelled'),
  ])
    expect(text.toLowerCase()).not.toMatch(/refund|dispute|payment/);
  expect(ended('cancelled')).not.toContain('is valid');
  // A reason it doesn't know is left out, not guessed.
  expect(
    check({ state: 'ended', endReason: 'refund' as never }).toLowerCase()
  ).not.toContain('refund');
});

test('one that ran out says until when; an unknown number shows nothing', () => {
  expect(
    words(check({ state: 'expired', validUntil: '2026-06-30' }))
  ).toContain(
    'This certificate has run out It was valid until June 30, 2026 .'
  );
  const unknown = check({
    state: 'unknown',
    learner: 'Asha Rao',
    number: '"><script>',
  });
  expect(words(unknown)).toContain('We don’t know this number');
  for (const gone of ['Asha', COURSE, 'Desi Origins', '<script'])
    expect(unknown).not.toContain(gone);
  // What was typed is there to correct.
  expect(unknown).toContain('value="&quot;&gt;&lt;script&gt;"');
  // A state it doesn't know proves nothing.
  expect(check({ state: 'perhaps' as never, learner: 'Asha' })).not.toMatch(
    /is valid|Asha/
  );
});

test('the form checks a number with a plain GET on this site', () => {
  const html = check({});
  expect(html).toMatch(/<form[^>]*action="\/certificate"[^>]*method="get"/);
  expect(html).toContain('name="number"');
  expect(html).not.toContain('data-certificate-state');
  expect(noScriptProblems(html)).toEqual([]);
  expect(check({ checkAction: 'https://elsewhere.example' })).not.toContain(
    '<form'
  );
});

/* The name ------------------------------------------------------------------ */

const naming = (props: Partial<Parameters<typeof CertificateName>[0]> = {}) =>
  draw(CertificateName, { action: '/learn/spice/certificate', ...props });

test('the name is typed once, and showing it is off until they say so', () => {
  const html = naming();
  expect(html).toContain('name="step" value="preview"');
  expect(html).toMatch(/<input[^>]*name="name"/);
  expect(html).toContain(`maxLength="${CERTIFICATE_NAME_MAX}"`);
  expect(html).toMatch(/type="checkbox"[^>]*name="show"/);
  expect(html).not.toContain('checked=""');
  expect(words(html)).toContain('You can correct it once later.');
  expect(words(naming({ correcting: true }))).toContain(
    'This is your one correction.'
  );
  expect(naming({ problem: true })).toContain('Type your name first.');
  expect(noScriptProblems(html)).toEqual([]);
});

test('then they see it, and both ways on keep what they typed', () => {
  const { learner: _learner, ...preview } = CERTIFICATE;
  void _learner;
  const html = naming({ name: ' Asha Rao ', showName: true, preview });
  expect(html).toContain('data-certificate-sheet');
  expect(html).not.toContain('@page');
  expect(html.match(/name="name" value="Asha Rao"/g)).toHaveLength(2);
  expect(html.match(/name="show" value="1"/g)).toHaveLength(2);
  expect(html).toContain('name="step" value="save"');
  expect(html).toContain('name="step" value="type"');
  expect(html).toContain('Your name will show on the check page.');
  expect(html.match(/<h1/g)).toHaveLength(1);
  const quiet = naming({ name: 'Asha', preview });
  expect(quiet).toContain('Your name won’t show on the check page.');
  expect(quiet).not.toContain('name="show"');
  // With no name there's nothing to preview: back to the form.
  expect(naming({ name: '  ', preview })).toContain('value="preview"');
});

/* Looking as a student ------------------------------------------------------ */

const TIERS = [
  { id: 't1', name: 'The course' },
  { id: 't2', name: 'With feedback' },
];

const view = (props: Partial<Parameters<typeof StudentView>[0]> = {}) =>
  draw(StudentView, {
    tiers: TIERS,
    tier: 't2',
    day: 8,
    date: '2027-01-05',
    action: '/learn/spice',
    fields: { as: 'student' },
    exitHref: 'https://app.levuche.com/store/courses/c1',
    ...props,
  });

test('the bar says as whom and when, and changes both with a plain form', () => {
  const html = view();
  expect(words(html)).toContain(
    'You see this as a student of With feedback, on day 8 ( January 5, 2027 ).'
  );
  expect(html).toMatch(/<form[^>]*action="\/learn\/spice"[^>]*method="get"/);
  expect(html).toContain('name="as" value="student"');
  expect(html).toMatch(/<option value="t2" selected="">With feedback/);
  expect(html).toMatch(/name="day"[^>]*value="8"|value="8"[^>]*name="day"/);
  expect(html).toContain('href="https://app.levuche.com/store/courses/c1"');
  expect(html).toContain('Nothing you do here is saved.');
  expect(noScriptProblems(html)).toEqual([]);
});

test('one version needs no choice, and a broken day is the first one', () => {
  const html = view({ tiers: TIERS.slice(0, 1), tier: undefined, day: -4 });
  expect(html).not.toContain('<select');
  expect(words(html)).toContain('You see this as a student, on day 0');
  expect(view({ day: Number.NaN })).toContain('value="0"');
  expect(view({ exitHref: 'javascript:alert(1)' })).not.toContain('javascript');
});

/* A buyer's courses ---------------------------------------------------------- */

const COURSES = [
  {
    title: COURSE,
    href: '/account/course/c1',
    state: 'started' as const,
    progress: { done: 3, total: 24 },
    next: 'Roasting',
    until: '2027-12-31',
  },
  {
    title: 'Pickles',
    href: '/account/course/c2',
    state: 'finished' as const,
    progress: { done: 9, total: 9 },
    next: 'Never shown',
    certificateHref: '/certificate/c2',
  },
  {
    title: 'Breads',
    href: '/account/course/c3',
    state: 'ended' as const,
    until: '2026-01-01',
  },
];

test('each course says how far they are, what’s next and until when', () => {
  const html = draw(CourseList, { courses: COURSES, backHref: '/' });
  const text = words(html);
  for (const line of [
    'Your courses',
    '3 of 24 done',
    'Next: Roasting',
    'Open to you until December 31, 2027',
    'Finished 9 of 9 done Your certificate : Pickles',
    'Breads Your access has ended',
  ])
    expect(text, line).toContain(line);
  expect(text).not.toContain('Never shown');
  // An ended one doesn't also say until when it was open.
  expect(text).not.toContain('January 1, 2026');
  expect(noScriptProblems(html)).toEqual([]);
});

test('the list keeps only courses on this site, and says when it’s empty', () => {
  expect(
    cleanCourseList([
      null,
      { title: '', href: '/a' },
      { title: 'Elsewhere', href: 'https://elsewhere.example' },
      {
        title: ' Kept ',
        href: '/a',
        state: 'odd',
        progress: { done: 9, total: 3 },
        picture: 'javascript:alert(1)',
      },
    ])
  ).toEqual([{ title: 'Kept', href: '/a', progress: { done: 3, total: 3 } }]);
  expect(draw(CourseList, { courses: [] })).toContain('No courses here yet.');
});
