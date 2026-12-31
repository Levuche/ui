import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import { CourseClosed, CourseOutline } from '../src';
import { COURSE, COURSE_ITEMS, longOutline } from '../e2e/course-samples';
import { expectNoSideScroll, expectNothingDead } from './course-story';
import { expectTapSize } from './expect-tap-size';
import { onScreen } from './screens';

/*
 * A course's outline on up to three levels, with quizzes, assignments and
 * every state, and the pages that say why a course can't be opened. The
 * two-level outline from before is in Selling/Course pages.
 */

const meta = {
  title: 'Selling/Course outline',
  component: CourseOutline,
  args: {
    title: COURSE,
    items: COURSE_ITEMS,
    levelNames: ['Week'],
    timeZone: 'Asia/Kolkata',
    goOn: {
      title: 'Your spice box',
      href: '/learn/spice/box',
      detail: 'At 4:05 of 12:30',
    },
    access: { kind: 'until', on: '2027-12-31' },
    refund: { daysLeft: 6, until: '2027-01-06', href: '/account/refund' },
    backHref: '/',
  },
} satisfies Meta<typeof CourseOutline>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Every state in words, a locked section, and the lesson to go on with. */
const levels = (
  screen: Parameters<typeof onScreen>[0],
  dark = false
): Story => ({
  globals: { ...onScreen(screen), ...(dark ? { theme: 'dark' } : {}) },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('1 of 10 done')).toBeVisible();
    const goOn = canvas.getByRole('link', { name: /Go on with/ });
    await expect(goOn).toHaveAttribute('href', '/learn/spice/box');
    await expect(
      canvas.getByRole('link', { name: 'Your spice box' })
    ).toHaveAttribute('aria-current', 'page');
    // Locked, by its own rule or its section's: words, never a link.
    for (const name of ['Garam masala', 'Keeping blends fresh', 'Old recipe'])
      await expect(canvas.queryByRole('link', { name })).toBeNull();
    for (const line of [
      'Waiting for an answer',
      'Sent back with a note',
      'Opens after “Garam masala”',
      'Not part of what you bought',
    ])
      await expect(canvas.getByText(line)).toBeVisible();
    for (const link of canvas.getAllByRole('link'))
      if (link.textContent !== 'Ask for a refund')
        await expectTapSize(link, link.textContent ?? 'link');
    await expectNoSideScroll(canvasElement);
    await expectNothingDead(canvasElement);
  },
});

export const Levels = levels('small');
export const LevelsPhoneDark = levels('phone', true);
export const LevelsTablet = levels('tablet');
export const LevelsDesktopDark = levels('desktop', true);

/** 604 lessons: a short list of sections, the learner's own one open. */
export const SixHundredLessons: Story = {
  globals: onScreen('small'),
  args: { items: longOutline(604), levelNames: [], goOn: undefined },
  play: async ({ canvas, canvasElement }) => {
    const open = canvasElement.querySelectorAll('details[open]');
    await expect(open).toHaveLength(1);
    await expect(
      canvas.getByRole('link', { name: 'Lesson 101' })
    ).toBeVisible();
    // Another part opens on a press, with no script of ours.
    const first = canvasElement.querySelector('summary')!;
    await expectTapSize(first, 'section');
    await userEvent.click(first);
    await expect(canvas.getByRole('link', { name: 'Lesson 1' })).toBeVisible();
    await expectNoSideScroll(canvasElement);
  },
};

/** 604 lessons with no sections: cut into numbered parts. */
export const OneLongList: Story = {
  globals: onScreen('small'),
  args: {
    items: longOutline(604, 604)[0]!.items,
    levelNames: [],
    goOn: undefined,
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('Lessons 1 to 25')).toBeVisible();
    await expect(canvas.getByText('Lessons 601 to 604')).toBeVisible();
    await expectNoSideScroll(canvasElement);
  },
};

/** The course is finished: its certificate, and what's new since. */
export const Finished: Story = {
  globals: onScreen('phone'),
  args: {
    goOn: undefined,
    finished: { on: '2026-12-28', certificateHref: '/learn/spice/certificate' },
    news: { note: 'Two new lessons on grinding', on: '2026-12-20' },
    access: { kind: 'no-end' },
    refund: undefined,
  },
  play: async ({ canvas }) => {
    const certificate = canvas.getByRole('link', {
      name: 'Get your certificate',
    });
    await expect(certificate).toHaveAttribute(
      'href',
      '/learn/spice/certificate'
    );
    await expectTapSize(certificate, 'certificate');
    await expect(canvas.getByText('Two new lessons on grinding')).toBeVisible();
  },
};

/** The whole course closes on a day: said on top. */
export const Closing: Story = {
  globals: { ...onScreen('phone'), theme: 'dark' },
  args: { closesOn: '2027-06-30' },
  play: async ({ canvasElement }) => {
    await expect(
      canvasElement.querySelector('[data-course-closing]')
    ).toBeVisible();
  },
};

/** The longest names, a word with no break and right to left. */
export const LongNames: Story = {
  globals: { ...onScreen('small'), direction: 'rtl' },
  args: {
    title:
      'The complete home cook’s guide to blending, roasting and keeping your own spices',
    levelNames: ['Semester', 'Unterrichtseinheit'],
    items: [
      {
        kind: 'section',
        title: 'Supercalifragilisticexpialidociousspiceblends and more',
        items: [
          {
            kind: 'section',
            title: 'Donaudampfschifffahrtsgesellschaftskapitän',
            items: [
              {
                title:
                  'Why whole spices keep their smell for a year and ground ones only for a month or two',
                href: '/learn/spice/why',
                state: 'sent-back',
                kind: 'assignment',
                isNew: true,
                optional: true,
                label: 'A label of forty letters, no more than so',
                length: '1 hr 20 min',
              },
            ],
          },
        ],
      },
    ],
  },
  play: async ({ canvasElement }) => expectNoSideScroll(canvasElement),
};

/** Small, as it sits beside a lesson. */
export const BesideALesson: Story = {
  globals: onScreen('small'),
  args: { side: true, headingAs: 'h2' },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.queryByRole('link', { name: /Go on with/ })).toBeNull();
    await expectNoSideScroll(canvasElement);
  },
};

type ClosedStory = StoryObj<typeof CourseClosed>;

/** Why a course can't be opened, each as a page of its own. */
export const WhyShut: ClosedStory = {
  globals: onScreen('small'),
  render: () => (
    <div className="flex flex-col gap-8">
      <CourseClosed
        title={COURSE}
        headingAs="h2"
        closed={{
          reason: 'access-ended',
          on: '2026-12-01',
          href: '/#courses',
        }}
        backHref="/"
      />
      <CourseClosed
        title={COURSE}
        headingAs="h2"
        closed={{ reason: 'payment-late', href: '/account/pay' }}
      />
      <CourseClosed
        title={COURSE}
        headingAs="h2"
        closed={{ reason: 'course-closed', on: '2027-06-30' }}
      />
      <CourseClosed
        headingAs="h2"
        closed={{ reason: 'try-again', href: '/learn/spice' }}
      />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('Your access has ended')).toBeVisible();
    await expect(
      canvas.getByRole('heading', { name: 'We can’t open this just now' })
    ).toBeVisible();
    for (const link of canvas.getAllByRole('link'))
      await expectTapSize(link, link.textContent ?? 'link');
    await expectNoSideScroll(canvasElement);
    await expectNothingDead(canvasElement);
  },
};
export const WhyShutDark: ClosedStory = {
  ...WhyShut,
  globals: { ...onScreen('desktop'), theme: 'dark' },
};
