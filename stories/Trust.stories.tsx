import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { FaqList, Testimonials } from '../src';
import { expectTapSize } from './expect-tap-size';
import { SAMPLE_FAQ, SAMPLE_TESTIMONIALS } from './sample-page';

const meta = {
  title: 'Blocks/Reviews and questions',
  component: Testimonials,
  tags: ['autodocs'],
  args: { items: SAMPLE_TESTIMONIALS },
} satisfies Meta<typeof Testimonials>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Quotes with who said them; stars are read as "5 out of 5 stars". */
export const Reviews: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('img', { name: '5 out of 5 stars' })
    ).toBeVisible();
    await expect(canvas.getByText('Meera K.')).toBeVisible();
  },
};

/** Answers open one question at a time. */
export const Questions: StoryObj<typeof FaqList> = {
  render: () => <FaqList items={SAMPLE_FAQ} />,
  play: async ({ canvas, userEvent }) => {
    const question = canvas
      .getByText('What do I get in the reel pack?')
      .closest('summary')!;
    const answer = canvas.getByText(/100 prompts/);
    await expect(answer).not.toBeVisible();
    await expectTapSize(question, 'question');
    await userEvent.click(question);
    await expect(answer).toBeVisible();
  },
};

/**
 * Typed answers keep their line breaks, and draw bold words and links the
 * way a text block does.
 */
export const AnswerWithLink: StoryObj<typeof FaqList> = {
  render: () => (
    <FaqList
      items={[
        {
          question: 'How do I join the live class?',
          answer:
            'Book a seat on the **class page**.\nThe link comes by email.\n\nSee [the schedule](https://example.com/schedule) for times.',
        },
      ]}
    />
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByText('How do I join the live class?').closest('summary')!
    );
    const link = canvas.getByRole('link', { name: 'the schedule' });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', 'https://example.com/schedule');
    await expect(canvas.getByText('class page').tagName).toBe('STRONG');
    await expect(canvas.queryByText(/\[the schedule\]/)).toBeNull();
    // Two lines in the first paragraph, then a second paragraph.
    const first = canvas.getByText(/Book a seat/).closest('p')!;
    await expect(first.querySelectorAll('br')).toHaveLength(1);
    await expect(
      first.parentElement!.querySelectorAll(':scope > p')
    ).toHaveLength(2);
  },
};

/**
 * A question marked to start open, with one open at a time: opening another
 * closes it, with no script.
 */
export const StartOpen: StoryObj<typeof FaqList> = {
  render: () => (
    <FaqList
      exclusive
      items={[{ ...SAMPLE_FAQ[0], open: true }, SAMPLE_FAQ[1]]}
    />
  ),
  play: async ({ canvas, userEvent }) => {
    const first = canvas.getByText(/100 prompts/);
    const second = canvas.getByText(/for any work you make/);
    await expect(first).toBeVisible();
    await expect(second).not.toBeVisible();
    await userEvent.click(
      canvas
        .getByText('Can I use the templates for clients?')
        .closest('summary')!
    );
    await expect(second).toBeVisible();
    await expect(first).not.toBeVisible();
  },
};
