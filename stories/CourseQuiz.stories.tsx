import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import { AssignmentPage, QuizPage } from '../src';
import {
  COURSE,
  LESSON_TEXT,
  QUIZ_QUESTIONS,
  QUIZ_VALUES,
} from '../e2e/course-samples';
import { expectNoSideScroll, expectNothingDead } from './course-story';
import { expectTapSize } from './expect-tap-size';
import { onScreen } from './screens';

/*
 * A quiz and an assignment: one page, one form, no script. The app marks
 * the answers and draws the page again with what happened.
 */

const meta = {
  title: 'Selling/Course quiz',
  component: QuizPage,
  args: {
    courseTitle: COURSE,
    title: 'What do you know so far?',
    position: { n: 7, total: 24 },
    questions: QUIZ_QUESTIONS,
    action: '/learn/spice/quiz-1',
    passMark: 70,
    tries: { left: 2 },
    canSave: true,
    outlineHref: '/learn/spice',
  },
} satisfies Meta<typeof QuizPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Every kind of question, to answer. */
const questions = (
  screen: Parameters<typeof onScreen>[0],
  dark = false
): Story => ({
  globals: { ...onScreen(screen), ...(dark ? { theme: 'dark' } : {}) },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('To pass: 70%')).toBeVisible();
    // A question's own words name its box.
    const grams = canvas.getByRole('textbox', { name: /How many grams/ });
    await userEvent.type(grams, '3,5');
    await expect(grams).toHaveValue('3,5');
    for (const pick of canvasElement.querySelectorAll('[data-option]'))
      await expectTapSize(pick, pick.textContent ?? 'answer');
    for (const button of canvas.getAllByRole('button'))
      await expectTapSize(button, button.textContent ?? 'button');
    await expectNoSideScroll(canvasElement);
    await expectNothingDead(canvasElement);
  },
});

export const Questions = questions('small');
export const QuestionsPhoneDark = questions('phone', true);
export const QuestionsDesktop = questions('desktop');

/** Sent with a question open: what was typed stays, and it says which. */
export const Missing: Story = {
  globals: onScreen('small'),
  args: { values: QUIZ_VALUES, missing: ['q4'] },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'Some questions still need an answer.'
    );
    const box = canvas.getByRole('textbox', { name: /What do we call/ });
    await expect(box).toHaveAttribute('aria-invalid', 'true');
    await expect(box).toHaveAccessibleDescription('Answer this question.');
  },
};

const MARKS = {
  q1: {
    verdict: 'wrong',
    points: 0,
    answers: ['a'],
    explanation: 'Small seeds take the heat first.',
  },
  q2: { verdict: 'right', points: 3 },
  q3: { verdict: 'right', points: 1 },
  q4: { verdict: 'part', points: 0.5, answers: ['Nutty, just before burnt'] },
  q5: { verdict: 'wrong', points: 0, answers: ['40'] },
  q6: { verdict: 'waiting' },
} as const;

/** Not passed: the score, each answer's mark in words, and another try. */
const result = (
  screen: Parameters<typeof onScreen>[0],
  dark = false
): Story => ({
  globals: { ...onScreen(screen), ...(dark ? { theme: 'dark' } : {}) },
  args: {
    values: QUIZ_VALUES,
    retryHref: '/learn/spice/quiz-1?again=1',
    result: {
      state: 'failed',
      percent: 56,
      points: 4.5,
      pointsTotal: 8,
      best: 60,
      marks: MARKS,
    },
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(
      canvas.getByRole('heading', { name: 'Not passed yet' })
    ).toBeVisible();
    await expect(canvas.getByText('56%')).toBeVisible();
    await expect(
      canvas.getByRole('link', { name: 'Try again' })
    ).toHaveAttribute('href', '/learn/spice/quiz-1?again=1');
    await expect(
      canvasElement.querySelectorAll('[data-verdict="wrong"]')
    ).toHaveLength(2);
    await expectNoSideScroll(canvasElement);
    await expectNothingDead(canvasElement);
  },
});

export const NotPassed = result('small');
export const NotPassedDesktopDark = result('desktop', true);

/** Passed, with the next lesson to go to. */
export const Passed: Story = {
  globals: onScreen('phone'),
  args: {
    values: QUIZ_VALUES,
    result: { state: 'passed', percent: 92, points: 12, pointsTotal: 13 },
    next: { title: 'Garam masala', href: '/learn/spice/garam' },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('heading', { name: 'You passed' })
    ).toBeVisible();
    await expect(canvas.getByRole('link', { name: /Next/ })).toBeVisible();
  },
};

type WorkStory = StoryObj<typeof AssignmentPage>;

const ASSIGNMENT = {
  courseTitle: COURSE,
  title: 'Roast your own cumin',
  task: LESSON_TEXT,
  examples: [
    {
      name: 'A page from my notebook.pdf',
      size: '1 MB',
      openHref: '/learn/spice/files/notebook',
    },
  ],
  action: '/learn/spice/roast',
  outlineHref: '/learn/spice',
};

/** To hand in: what to do, an example, and the form. */
const assignment = (
  screen: Parameters<typeof onScreen>[0],
  dark = false
): WorkStory => ({
  globals: { ...onScreen(screen), ...(dark ? { theme: 'dark' } : {}) },
  render: () => <AssignmentPage {...ASSIGNMENT} canSave />,
  play: async ({ canvas, canvasElement }) => {
    await expect(
      canvas.getByRole('textbox', { name: 'Your work' })
    ).toBeVisible();
    await expect(
      canvas.getByRole('textbox', { name: 'A link to your work' })
    ).toHaveAttribute('type', 'url');
    await expectTapSize(
      canvas.getByRole('button', { name: 'Hand in my work' }),
      'hand in'
    );
    await expectNoSideScroll(canvasElement);
    await expectNothingDead(canvasElement);
  },
});

export const Assignment = assignment('small');
export const AssignmentDesktopDark = assignment('desktop', true);

/** Sent back: the note, and the form with what was handed in. */
export const AssignmentSentBack: WorkStory = {
  globals: onScreen('small'),
  render: () => (
    <AssignmentPage
      {...ASSIGNMENT}
      state="sent-back"
      work={{
        on: '2026-12-20',
        text: 'I roasted it for two minutes.',
        note: 'Lovely start. Give it one more minute, until it smells of bread.',
      }}
      earlier={[{ on: '2026-12-15', text: 'My first try.', note: 'Too pale.' }]}
    />
  ),
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('heading', { name: 'Sent back with a note' })
    ).toBeVisible();
    await expect(
      canvas.getByRole('textbox', { name: 'Your work' })
    ).toHaveValue('I roasted it for two minutes.');
    await userEvent.click(canvas.getByText('Earlier versions'));
    await expect(canvas.getByText('My first try.')).toBeVisible();
  },
};

/** With the creator, and approved: no form, the work as it was handed in. */
export const AssignmentAnswered: WorkStory = {
  globals: { ...onScreen('phone'), theme: 'dark' },
  render: () => (
    <div className="flex flex-col gap-8">
      <AssignmentPage
        {...ASSIGNMENT}
        headingAs="h2"
        task={undefined}
        examples={[]}
        state="waiting"
        work={{ on: '2026-12-20', link: 'https://example.com/my-roast' }}
      />
      <AssignmentPage
        {...ASSIGNMENT}
        headingAs="h2"
        task={undefined}
        examples={[]}
        state="approved"
        work={{
          on: '2026-12-21',
          text: 'Three minutes, low heat.',
          note: 'Just right.',
        }}
      />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('Handed in')).toBeVisible();
    await expect(canvas.getByText('Approved')).toBeVisible();
    await expect(canvasElement.querySelector('form')).toBeNull();
    await expectNoSideScroll(canvasElement);
  },
};
