import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent } from 'storybook/test';
import { FormSection, type FormField } from '../src';
import { expectTapSize } from './expect-tap-size';

/*
 * The form section (C7 of the reference page rebuild test): the creator's own
 * questions, checked by the browser before sending (no script needed) and
 * by the server after.
 */

const QUESTIONS: FormField[] = [
  { label: 'Your name', required: true, key: 'name' },
  { label: 'Email', type: 'email', required: true, key: 'email' },
  { label: 'Phone', type: 'phone', help: 'With your country code.' },
  {
    label: 'What do you need?',
    type: 'choice',
    required: true,
    options: [{ label: 'A website' }, { label: 'A shop' }, { label: 'Both' }],
  },
  {
    label: 'When suits you?',
    type: 'choices',
    options: [
      { label: 'Monday morning', group: 'Weekdays' },
      { label: 'Wednesday evening', group: 'Weekdays' },
      { label: 'Saturday', group: 'Weekend' },
    ],
  },
  { label: 'Anything else?', type: 'longText' },
];

const meta = {
  title: 'Blocks/Form',
  component: FormSection,
  tags: ['autodocs'],
  args: {
    title: 'Book a free call',
    detail: 'Six quick questions, then pick a time.',
    fields: QUESTIONS,
    onSubmit: fn((event) => event.preventDefault()),
  },
} satisfies Meta<typeof FormSection>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Every kind of question, filled in and sent. */
export const Questions: Story = {
  play: async ({ canvas, args }) => {
    await userEvent.type(canvas.getByLabelText(/Your name/), 'Asha');
    await userEvent.type(canvas.getByLabelText(/^Email/), 'asha@example.com');
    await userEvent.click(canvas.getByRole('radio', { name: 'A shop' }));
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Saturday' }));
    await expect(
      canvas.getByRole('group', { name: 'Weekend' })
    ).toBeInTheDocument();
    const send = canvas.getByRole('button', { name: 'Send answers' });
    await expectTapSize(send, 'Send answers');
    await userEvent.click(send);
    await expect(args.onSubmit).toHaveBeenCalled();
  },
};

/**
 * Sent with a required question empty: the browser stops it, outlines the
 * question and moves to it, with no script on the page.
 */
export const MissingOutlined: Story = {
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Send answers' }));
    await expect(args.onSubmit).not.toHaveBeenCalled();
    const name = canvas.getByLabelText(/Your name/);
    await expect(name).toHaveFocus();
    await expect(name.matches(':user-invalid')).toBe(true);
    const danger = getComputedStyle(name).getPropertyValue('border-top-color');
    const plain = getComputedStyle(
      canvas.getByLabelText(/Phone/)
    ).getPropertyValue('border-top-color');
    await expect(danger).not.toBe(plain);
  },
};

/** The keyboard reaches every question, then the button. */
export const Keyboard: Story = {
  args: {
    fields: QUESTIONS.slice(0, 2),
  },
  play: async ({ canvas }) => {
    await userEvent.tab();
    await expect(canvas.getByLabelText(/Your name/)).toHaveFocus();
    await userEvent.tab();
    await expect(canvas.getByLabelText(/^Email/)).toHaveFocus();
    await userEvent.tab();
    await expect(
      canvas.getByRole('button', { name: 'Send answers' })
    ).toHaveFocus();
  },
};

/** What the server found wrong, said beside each question it's about. */
export const ServerProblems: Story = {
  args: {
    status: 'error',
    values: { q0: 'Asha', q1: 'asha@' },
    problems: { q1: 'email', q3: 'missing' },
  },
  play: async ({ canvas }) => {
    const email = canvas.getByLabelText(/^Email/);
    await expect(email).toHaveAttribute('aria-invalid', 'true');
    await expect(email).toHaveAccessibleDescription(/Enter an email address/);
    await expect(
      canvas.getByRole('group', { name: /What do you need/ })
    ).toHaveAccessibleDescription(/Answer this question/);
    await expect(canvas.getByLabelText(/Your name/)).toHaveValue('Asha');
  },
};

/** Sent: only the thank-you is left. */
export const Sent: Story = {
  args: { status: 'sent' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent(/Thanks/);
    await expect(
      canvas.queryByRole('button', { name: 'Send answers' })
    ).toBeNull();
  },
};

/**
 * The rebuild's own form: questions in small capitals, an example in a
 * box, a second line on an option, its own button words with an arrow and
 * a line under the button.
 */
export const OwnWords: Story = {
  args: {
    questionStyle: 'caps',
    buttonLabel: 'Pick a time',
    buttonArrow: true,
    buttonNote: 'Your answers go into the booking.',
    fields: [
      {
        label: '1. Your brand',
        placeholder: 'e.g. Chai Corner · @chaicorner',
        key: 'brand',
      },
      {
        label: '2. Who is this for?',
        type: 'choice',
        options: [
          { label: 'My clients', hint: 'I run an agency or freelance' },
          { label: 'My own brand' },
        ],
      },
    ],
  },
  play: async ({ canvasElement }) => {
    // The first text box is the one only bots fill in, so find it by label.
    const box = [
      ...canvasElement.querySelectorAll<HTMLInputElement>('input'),
    ].find((one) => one.labels?.[0]?.textContent?.includes('Your brand'));
    await expect(box?.placeholder).toBe('e.g. Chai Corner · @chaicorner');
    await expect(canvasElement.textContent).toContain(
      'I run an agency or freelance'
    );
    const button = canvasElement.querySelector('button[type="submit"]')!;
    await expect(button.textContent).toContain('Pick a time');
    await expect(button.querySelector('[data-button-arrow]')).not.toBeNull();
    await expect(canvasElement.textContent).toContain(
      'Your answers go into the booking.'
    );
  },
};

/**
 * Name and email side by side (ui#315): two half questions share a row once
 * the form is wide enough, stack on a phone, and Tab still goes name, email,
 * phone.
 */
export const HalfWidth: Story = {
  args: {
    fields: [
      { label: 'Your name', required: true, width: 'half' },
      { label: 'Email', type: 'email', required: true, width: 'half' },
      ...QUESTIONS.slice(2),
    ],
  },
  play: async ({ canvas, canvasElement }) => {
    const name = canvas.getByLabelText(/Your name/);
    const email = canvas.getByLabelText(/^Email/);
    const wide =
      (canvasElement.querySelector('[data-field-row]')?.clientWidth ?? 0) >=
      28 * 16;
    const top = (input: HTMLElement) => input.getBoundingClientRect().top;
    if (wide) await expect(top(email)).toBe(top(name));
    else await expect(top(email)).toBeGreaterThan(top(name));
    await userEvent.click(name);
    await userEvent.tab();
    await expect(email).toHaveFocus();
    await userEvent.tab();
    await expect(canvas.getByLabelText(/Phone/)).toHaveFocus();
  },
};
