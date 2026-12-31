import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import { CLOSED_REASONS, CourseOutline, LessonPage } from '../src';
import { CHECK_QUESTION, COURSE, COURSE_ITEMS } from '../e2e/course-samples';
import {
  expectNoSideScroll,
  expectNothingDead,
  STORY_PARTS,
} from './course-story';
import { expectTapSize } from './expect-tap-size';
import { onScreen } from './screens';

/*
 * A lesson made of parts, in the creator's order. The player is a frame the
 * app hands in (an empty page here); everything else works with no script.
 */

const meta = {
  title: 'Selling/Course lesson',
  component: LessonPage,
  args: {
    courseTitle: COURSE,
    title: 'Your spice box',
    position: { n: 3, total: 24 },
    length: '12 min',
    parts: STORY_PARTS,
    doneAction: '/learn/spice/box/progress',
    doneGoesOn: true,
    doneAfterWatched: 80,
    ask: { action: '/learn/spice/box/ask' },
    previous: { title: 'Welcome', href: '/learn/spice/welcome' },
    next: { title: 'Where to buy', href: '/learn/spice/shops' },
    outlineHref: '/learn/spice',
  },
} satisfies Meta<typeof LessonPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Every kind of part: all buttons can be tapped, nothing scrolls sideways. */
const everyPart = (
  screen: Parameters<typeof onScreen>[0],
  dark = false
): Story => ({
  globals: { ...onScreen(screen), ...(dark ? { theme: 'dark' } : {}) },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('Lesson 3 of 24')).toBeVisible();
    await expect(canvas.getByText(/Automatic captions/)).toBeVisible();
    for (const button of canvas.getAllByRole('button'))
      await expectTapSize(button, button.textContent ?? 'button');
    // The table is wider than a phone: it scrolls in its own box.
    await expect(canvas.getByRole('region', { name: 'Table' })).toBeVisible();
    await expectNoSideScroll(canvasElement);
    // What was said opens under the player.
    const transcript = canvasElement.querySelector<HTMLDetailsElement>(
      '[data-lesson-transcript]'
    )!;
    await expect(transcript.open).toBe(false);
    await userEvent.click(transcript.querySelector('summary')!);
    await expect(canvas.getByText(/smell each one/)).toBeVisible();
  },
});

export const EveryPart = everyPart('small');
export const EveryPartPhoneDark = everyPart('phone', true);
export const EveryPartTablet = everyPart('tablet');

/** On a wide screen the outline sits beside the lesson. */
const beside = (dark = false): Story => ({
  globals: { ...onScreen('desktop'), ...(dark ? { theme: 'dark' } : {}) },
  parameters: { frame: 'wide' },
  render: (args) => (
    <LessonPage
      {...args}
      aside={
        <CourseOutline
          title={COURSE}
          items={COURSE_ITEMS}
          side
          headingAs="h2"
        />
      }
    />
  ),
  play: async ({ canvas, canvasElement }) => {
    const aside = canvas.getByRole('complementary', { name: 'Lessons' });
    const lesson = canvas.getByRole('article');
    await expect(aside.getBoundingClientRect().left).toBeGreaterThan(
      lesson.getBoundingClientRect().right - 1
    );
    await expectNoSideScroll(canvasElement);
  },
});
export const WithTheOutline = beside();
export const WithTheOutlineDark = beside(true);

/** On a phone the outline comes under the lesson. */
export const OutlineUnderneath: Story = {
  ...beside(),
  globals: onScreen('small'),
  parameters: {},
  play: async ({ canvas, canvasElement }) => {
    const aside = canvas.getByRole('complementary', { name: 'Lessons' });
    await expect(aside.getBoundingClientRect().top).toBeGreaterThan(
      canvas.getByRole('article').getBoundingClientRect().bottom - 1
    );
    await expectNoSideScroll(canvasElement);
  },
};

/** A free preview: the lesson, and where to get the whole course. */
export const Preview: Story = {
  globals: onScreen('phone'),
  args: { state: 'preview', buyHref: '/buy/spice', position: undefined },
  play: async ({ canvas }) => {
    const buy = canvas.getByRole('link', { name: 'Get the whole course' });
    await expect(buy).toHaveAttribute('href', '/buy/spice');
    await expectTapSize(buy, 'buy');
    await expect(canvas.queryByRole('button', { name: /Mark as/ })).toBeNull();
  },
};

/** A self-check answered: right or not in words, the answer and why. */
export const CheckedYourself: Story = {
  globals: onScreen('small'),
  args: {
    parts: [
      {
        kind: 'question',
        question: CHECK_QUESTION,
        action: '/learn/spice/box/check',
        given: 'sun',
        mark: {
          verdict: 'wrong',
          answers: ['tin'],
          explanation: 'Light and warmth take the smell away.',
        },
      },
    ],
    ask: { action: '/learn/spice/box/ask', status: 'sent' },
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('Not right')).toBeVisible();
    await expect(
      canvas.getByText('Light and warmth take the smell away.')
    ).toBeVisible();
    await expect(
      canvas.getByText('Your question is on its way.')
    ).toBeVisible();
    await expectNothingDead(canvasElement);
  },
};

/** The keyboard picks an answer and reaches the button after it. */
export const ByKeyboard: Story = {
  ...CheckedYourself,
  args: {
    parts: [{ kind: 'question', question: CHECK_QUESTION, action: '/check' }],
  },
  play: async ({ canvas }) => {
    const [first, second] = canvas.getAllByRole('radio');
    first!.focus();
    await userEvent.keyboard('[ArrowDown]');
    await expect(second).toBeChecked();
    await userEvent.tab();
    await expect(
      canvas.getByRole('button', { name: 'Check my answer' })
    ).toHaveFocus();
  },
};

/** Every reason a lesson can be shut: its name, why, and nothing of it. */
export const Shut: Story = {
  globals: onScreen('small'),
  render: (args) => (
    <div className="flex flex-col gap-8">
      {CLOSED_REASONS.map((reason) => (
        <LessonPage
          key={reason}
          {...args}
          headingAs="h2"
          previous={undefined}
          next={undefined}
          timeZone="Asia/Kolkata"
          closed={{
            reason,
            on: '2027-01-05T03:30:00Z',
            after: { title: 'Roasting', href: '/learn/spice/roast' },
            tier: 'With feedback',
            href:
              reason === 'after-item' || reason === 'pass-item'
                ? undefined
                : '/learn/spice/next',
          }}
        />
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll('[data-closed]')).toHaveLength(
      CLOSED_REASONS.length
    );
    await expect(canvasElement.querySelector('[data-lesson-part]')).toBeNull();
    await expect(canvasElement.querySelector('form')).toBeNull();
    await expectNoSideScroll(canvasElement);
    await expectNothingDead(canvasElement);
  },
};
export const ShutDark: Story = {
  ...Shut,
  globals: { ...onScreen('phone'), theme: 'dark' },
};

/** The page's language and direction: German words, then right to left. */
export const German: Story = {
  globals: { ...onScreen('small'), language: 'de' },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('Lektion 3 von 24')).toBeVisible();
    await expect(
      canvas.getByRole('button', { name: 'Häkchen speichern' })
    ).toBeVisible();
    await expectNoSideScroll(canvasElement);
  },
};
export const RightToLeft: Story = {
  globals: { ...onScreen('small'), direction: 'rtl' },
  play: async ({ canvasElement }) => {
    // Code stays left to right on any page.
    await expect(
      getComputedStyle(canvasElement.querySelector('pre')!).direction
    ).toBe('ltr');
    await expectNoSideScroll(canvasElement);
  },
};
