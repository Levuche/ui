import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import { CourseList, StudentView } from '../src';
import { COURSE } from '../e2e/course-samples';
import { SAMPLE_PICTURE } from './block-samples';
import { expectNoSideScroll, expectNothingDead } from './course-story';
import { expectTapSize } from './expect-tap-size';
import { onScreen } from './screens';

/*
 * The bar a creator sees over their course while they look at it as a
 * student, and a buyer's list of courses. No script.
 */

const meta = {
  title: 'Selling/Course views',
  component: StudentView,
  args: {
    tiers: [
      { id: 't1', name: 'The course' },
      { id: 't2', name: 'With feedback and a call at the end' },
    ],
    tier: 't2',
    day: 8,
    date: '2027-01-05',
    action: '/learn/spice',
    exitHref: '/store/courses/spice',
  },
} satisfies Meta<typeof StudentView>;

export default meta;
type Story = StoryObj<typeof meta>;

/** As whom, on which day, both changed with a plain form. */
const bar = (screen: Parameters<typeof onScreen>[0], dark = false): Story => ({
  globals: { ...onScreen(screen), ...(dark ? { theme: 'dark' } : {}) },
  parameters: { frame: 'wide' },
  play: async ({ canvas, canvasElement }) => {
    const version = canvas.getByRole('combobox', { name: 'Version' });
    await expect(version).toHaveValue('t2');
    await userEvent.selectOptions(version, 't1');
    await expect(version).toHaveValue('t1');
    await expect(
      canvas.getByRole('spinbutton', { name: 'Days after buying' })
    ).toHaveValue(8);
    await expectTapSize(
      canvas.getByRole('button', { name: 'Show this view' }),
      'show'
    );
    await expectTapSize(
      canvas.getByRole('link', { name: 'Stop viewing as a student' }),
      'leave'
    );
    await expectNoSideScroll(canvasElement);
    await expectNothingDead(canvasElement);
  },
});

export const Bar = bar('small');
export const BarDesktop = bar('desktop');
export const BarDesktopDark = bar('desktop', true);

/** With one version, only the day can change. */
export const OneVersion: Story = {
  globals: onScreen('phone'),
  args: { tiers: [], tier: undefined, day: 0, date: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('combobox')).toBeNull();
    await expect(canvas.getByText(/on day 0/)).toBeVisible();
  },
};

type ListStory = StoryObj<typeof CourseList>;

/** Every place a course can stand. */
const list = (
  screen: Parameters<typeof onScreen>[0],
  dark = false
): ListStory => ({
  globals: { ...onScreen(screen), ...(dark ? { theme: 'dark' } : {}) },
  render: () => (
    <CourseList
      backHref="/"
      courses={[
        {
          title: COURSE,
          href: '/account/course/c1',
          state: 'started',
          progress: { done: 3, total: 24 },
          picture: SAMPLE_PICTURE,
          next: 'Roasting without burning',
          until: '2027-12-31',
        },
        {
          title: 'Pickles for every season, from raw mango to lime',
          href: '/account/course/c2',
          state: 'finished',
          progress: { done: 9, total: 9 },
          certificateHref: '/certificate/c2',
        },
        {
          title: 'Breads',
          href: '/account/course/c3',
          state: 'not-started',
          progress: { done: 0, total: 12 },
        },
        { title: 'Sweets', href: '/account/course/c4', state: 'ended' },
        { title: 'Teas', href: '/account/course/c5', state: 'paused' },
      ]}
    />
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByRole('link', { name: COURSE })).toHaveAttribute(
      'href',
      '/account/course/c1'
    );
    // Its own link, over the card's.
    const certificate = canvas.getByRole('link', { name: /Your certificate/ });
    await expectTapSize(certificate, 'certificate');
    const box = certificate.getBoundingClientRect();
    await expect(
      certificate.contains(
        document.elementFromPoint(
          box.left + box.width / 2,
          box.top + box.height / 2
        )
      ) || box.top > window.innerHeight
    ).toBe(true);
    await expectNoSideScroll(canvasElement);
    await expectNothingDead(canvasElement);
  },
});

export const Courses = list('small');
export const CoursesDesktopDark = list('desktop', true);

export const NoCourses: ListStory = {
  globals: onScreen('small'),
  render: () => <CourseList courses={[]} backHref="/" />,
  play: async ({ canvas }) => {
    await expect(canvas.getByText('No courses here yet.')).toBeVisible();
  },
};
