import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import {
  CourseOutline,
  LessonPage,
  noScriptProblems,
  type CourseOutlineModule,
} from '../src';
import { SAMPLE_PICTURE } from './block-samples';
import { expectTapSize } from './expect-tap-size';
import { onScreen } from './screens';

/*
 * What a buyer reads a course on, on the creator's own address (ui#202):
 * the outline (/learn/<course>) and one lesson. Neither runs a script: the
 * lessons are links, the video is the browser's own player and Mark as
 * done is a form that posts to the app. Every state, on the narrowest
 * phone, a tablet and a desktop, light and dark.
 */

const COURSE = 'Spice blending at home';

const MODULES: CourseOutlineModule[] = [
  {
    title: 'Getting started',
    lessons: [
      {
        title: 'Welcome',
        href: '/learn/spice/welcome',
        state: 'done',
        length: '3 min',
      },
      {
        title: 'Your spice box',
        href: '/learn/spice/box',
        state: 'open',
        length: '12 min',
        current: true,
      },
    ],
  },
  {
    title: 'Blends',
    lessons: [
      {
        title: 'Garam masala',
        href: '/learn/spice/garam',
        state: 'preview',
        length: '9 min',
      },
      {
        title: 'Sambar powder',
        state: 'locked',
        opensOn: '2027-01-05',
        length: '14 min',
      },
      { title: 'Chai masala', state: 'locked' },
    ],
  },
];

/** No script anywhere, and nothing that waits for one. */
async function expectNothingDead(root: HTMLElement) {
  await expect(root.querySelector('script')).toBeNull();
  await expect(noScriptProblems(root.innerHTML)).toEqual([]);
}

/** Nothing runs wider than the screen. */
async function expectNoSideScroll(root: HTMLElement) {
  const page = root.querySelector<HTMLElement>('[data-course]')!;
  await expect(page.scrollWidth).toBeLessThanOrEqual(page.clientWidth + 1);
}

const SMALL = onScreen('small');

const meta = {
  title: 'Selling/Course pages',
  component: CourseOutline,
  args: { title: COURSE, modules: MODULES, backHref: '/' },
} satisfies Meta<typeof CourseOutline>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The outline: progress, each lesson's state, links to the ones that open. */
const outlineStory = (
  screen: Parameters<typeof onScreen>[0],
  dark = false
): Story => ({
  globals: { ...onScreen(screen), ...(dark ? { theme: 'dark' } : {}) },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('1 of 4 done')).toBeVisible();
    await expect(
      canvas.getByRole('link', { name: 'Your spice box' })
    ).toHaveAttribute('aria-current', 'page');
    // A locked lesson is words, with the day it opens.
    await expect(
      canvas.queryByRole('link', { name: 'Sambar powder' })
    ).toBeNull();
    await expect(canvas.getByText('January 5, 2027')).toBeVisible();
    await expect(canvas.getByText('Free preview')).toBeVisible();
    for (const link of canvas.getAllByRole('link'))
      await expectTapSize(link, link.textContent ?? 'link');
    await expectNoSideScroll(canvasElement);
    await expectNothingDead(canvasElement);
  },
});

export const Outline = outlineStory('small');
export const OutlineDark = outlineStory('small', true);
export const OutlineTablet = outlineStory('tablet');
export const OutlineDesktop = outlineStory('desktop', true);

/** Long names wrap on the narrowest phone; nothing is cut or scrolls. */
export const OutlineLongest: Story = {
  globals: SMALL,
  args: {
    title:
      'The complete home cook’s guide to blending, roasting and keeping your own spices',
    modules: [
      {
        title: 'Supercalifragilisticexpialidociousspiceblends and more',
        lessons: [
          {
            title:
              'Why whole spices keep their smell for a year and ground ones for a month',
            href: '/learn/spice/why',
            state: 'open',
            length: '1 hr 20 min',
          },
          {
            title: 'Roasting',
            state: 'locked',
            opensOn: '2027-12-31',
          },
        ],
      },
    ],
  },
  play: async ({ canvasElement }) => expectNoSideScroll(canvasElement),
};

/** A course with nothing in it yet says so, with no progress line. */
export const OutlineEmpty: Story = {
  globals: SMALL,
  args: { modules: [] },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('No lessons yet.')).toBeVisible();
    await expect(
      canvasElement.querySelector('[data-course-progress]')
    ).toBeNull();
  },
};

/** Right to left: the marks and words start from the right. */
export const OutlineRightToLeft: Story = {
  globals: { ...SMALL, direction: 'rtl' },
  play: async ({ canvasElement }) => {
    const page = canvasElement.querySelector<HTMLElement>('[data-course]')!;
    await expect(getComputedStyle(page).direction).toBe('rtl');
    await expectNoSideScroll(canvasElement);
  },
};

const LESSON = {
  courseTitle: COURSE,
  title: 'Your spice box',
  video: {
    kind: 'file' as const,
    src: '/videos/pouring-chai.mp4',
    poster: SAMPLE_PICTURE,
    tracks: [
      { src: '/videos/pouring-chai.en.vtt', lang: 'en', label: 'English' },
    ],
  },
  text: 'Keep **whole** spices in a dark tin, away from the stove.\n\n- Cumin\n- Coriander\n- Cardamom',
  files: [
    {
      name: 'Spice chart.pdf',
      size: '2 MB',
      action: '/learn/spice/file',
      fields: { file: 'f1' },
    },
  ],
  doneAction: '/learn/spice/box/progress',
  doneFields: { lesson: 'l2' },
  previous: { title: 'Welcome', href: '/learn/spice/welcome' },
  next: { title: 'Garam masala', href: '/learn/spice/garam' },
  outlineHref: '/learn/spice',
};

type LessonStory = StoryObj<typeof LessonPage>;

/** An open lesson: the video, text, a file, Mark as done, previous and next. */
const lessonStory = (
  screen: Parameters<typeof onScreen>[0],
  dark = false
): LessonStory => ({
  globals: { ...onScreen(screen), ...(dark ? { theme: 'dark' } : {}) },
  render: () => <LessonPage {...LESSON} />,
  play: async ({ canvas, canvasElement }) => {
    const video = canvasElement.querySelector('video')!;
    await expect(video).toHaveAttribute('controls');
    await expect(video).toHaveAttribute('playsinline');
    await expect(video).toHaveAttribute('preload', 'metadata');
    await expect(video.querySelector('track')).toHaveAttribute(
      'kind',
      'captions'
    );
    const done = canvas.getByRole('button', { name: 'Mark as done' });
    await expect(done.closest('form')).toHaveAttribute(
      'action',
      '/learn/spice/box/progress'
    );
    await expectTapSize(done, 'mark as done');
    await expectTapSize(
      canvas.getByRole('button', { name: 'Download Spice chart.pdf' }),
      'download'
    );
    const nav = canvas.getByRole('navigation', { name: 'Lessons' });
    await expect(nav).toBeVisible();
    await expect(
      canvas.getByRole('link', { name: /Next Garam masala/ })
    ).toHaveAttribute('href', '/learn/spice/garam');
    // Tab reaches the lesson first: the player where the browser lets it
    // take focus (headless Chromium skips a player with no media), else the
    // file, and never the links below it.
    await userEvent.tab();
    const download = canvasElement.querySelector('[data-action="download"]');
    await expect([video, download]).toContain(document.activeElement);
    await expectNoSideScroll(canvasElement);
    await expectNothingDead(canvasElement);
  },
});

export const Lesson = lessonStory('small');
export const LessonDark = lessonStory('small', true);
export const LessonTablet = lessonStory('tablet');
export const LessonDesktop = lessonStory('desktop', true);

/** A lesson marked as done says so and can be marked as not done. */
export const LessonDone: LessonStory = {
  globals: SMALL,
  render: () => <LessonPage {...LESSON} state="done" />,
  play: async ({ canvas, canvasElement }) => {
    await expect(
      canvasElement.querySelector('[data-lesson-done]')
    ).not.toBeNull();
    const undo = canvas.getByRole('button', { name: 'Mark as not done' });
    await expect(
      undo.closest('form')!.querySelector('input[name="done"]')
    ).toHaveAttribute('value', '0');
  },
};

/** A locked lesson: the day it opens and nothing of the lesson. */
export const LessonLocked: LessonStory = {
  globals: SMALL,
  render: () => <LessonPage {...LESSON} state="locked" opensOn="2027-01-05" />,
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('This lesson isn’t open yet')).toBeVisible();
    await expect(canvas.getByText('January 5, 2027')).toBeVisible();
    await expect(canvasElement.querySelector('video')).toBeNull();
    await expect(canvasElement.querySelector('form')).toBeNull();
    await expect(canvas.queryByText(/dark tin/)).toBeNull();
    await expect(
      canvas.getByRole('link', { name: /Back to the course/ })
    ).toHaveAttribute('href', '/learn/spice');
  },
};

/** A free preview anyone can watch: no progress form. */
export const LessonPreview: LessonStory = {
  globals: onScreen('phone'),
  render: () => <LessonPage {...LESSON} state="preview" />,
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('Free preview')).toBeVisible();
    await expect(canvasElement.querySelector('video')).not.toBeNull();
    await expect(canvas.queryByRole('button', { name: /Mark as/ })).toBeNull();
  },
};

/** A video on another site: a link to watch it there, not a player. */
export const LessonVideoElsewhere: LessonStory = {
  globals: SMALL,
  render: () => (
    <LessonPage
      {...LESSON}
      video={{ kind: 'link', href: 'https://example.com/watch?v=spice' }}
    />
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(canvasElement.querySelector('video')).toBeNull();
    const watch = canvas.getByRole('link', { name: 'Watch the video' });
    await expect(watch).toHaveAttribute(
      'href',
      'https://example.com/watch?v=spice'
    );
    await expectTapSize(watch, 'watch');
  },
};

/** The fewest parts: a title and text, no video, files or neighbours. */
export const LessonShortest: LessonStory = {
  globals: SMALL,
  render: () => <LessonPage title="Notes" text="Read this before you start." />,
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByRole('heading', { name: 'Notes' })).toBeVisible();
    await expect(canvasElement.querySelector('nav')).toBeNull();
    await expect(canvasElement.querySelector('form')).toBeNull();
  },
};

/** Long names wrap on the narrowest phone, the neighbours one under another. */
export const LessonLongest: LessonStory = {
  globals: SMALL,
  render: () => (
    <LessonPage
      {...LESSON}
      courseTitle="The complete home cook’s guide to blending, roasting and keeping your own spices"
      title="Why whole spices keep their smell for a year and ground ones only for a month"
      files={[
        {
          name: 'A-very-long-file-name-with-no-spaces-at-all-for-the-chart.pdf',
          action: '/learn/spice/file',
        },
      ]}
      previous={{
        title: 'Supercalifragilisticexpialidociousspiceblends',
        href: '/learn/spice/a',
      }}
      next={{
        title: 'Roasting, grinding and storing for the whole year',
        href: '/learn/spice/b',
      }}
    />
  ),
  play: async ({ canvasElement }) => expectNoSideScroll(canvasElement),
};

/** Right to left: previous on the right, next on the left, arrows turned. */
export const LessonRightToLeft: LessonStory = {
  globals: { ...onScreen('tablet'), direction: 'rtl' },
  render: () => <LessonPage {...LESSON} />,
  play: async ({ canvas }) => {
    const previous = canvas.getByRole('link', { name: /Previous/ });
    const next = canvas.getByRole('link', { name: /Next/ });
    await expect(previous.getBoundingClientRect().left).toBeGreaterThan(
      next.getBoundingClientRect().left
    );
  },
};
