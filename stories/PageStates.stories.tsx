import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import type { ComponentProps } from 'react';
import {
  FormSection,
  LinkCard,
  SitePage,
  TextBlock,
  shownBlocks,
  stateLink,
} from '../src';

type FormProps = ComponentProps<typeof FormSection>;
type LinkCardProps = ComponentProps<typeof LinkCard>;
type TextBlockProps = ComponentProps<typeof TextBlock>;

/*
 * Page states (C14): sections that show or hide once a visitor has done
 * something. Here the questions show until the form is sent (it turns on
 * "answered"); then a thank-you and the free resources show instead, with
 * "← Change my answers" (a link to ?state=-answered) as the way back. On a
 * live page the app's server keeps the visitor's states and draws the page
 * with shownBlocks; here each story passes the states it shows.
 */

type Block = {
  id: string;
  kind: 'form' | 'text' | 'link';
  props: Record<string, unknown>;
};

const BLOCKS: Block[] = [
  {
    id: 'questions',
    kind: 'form',
    props: {
      title: 'A few questions before we talk',
      fields: [
        { label: 'What’s your name?', required: true, key: 'name' },
        { label: 'Your email', type: 'email', required: true },
      ],
      setsState: 'answered',
      showWhen: { state: 'answered', show: 'before' },
    },
  },
  {
    id: 'thanks',
    kind: 'text',
    props: {
      text: '**Want me to set this up for you?** I’ll write back within a day.',
      showWhen: { state: 'answered' },
    },
  },
  {
    id: 'resources',
    kind: 'link',
    props: {
      href: 'https://example.com/free',
      title: 'Start with the free stuff',
      showWhen: { state: 'answered', show: 'after' },
    },
  },
  {
    id: 'back',
    kind: 'link',
    props: {
      href: stateLink('answered', { off: true }),
      title: '← Change my answers',
      tone: 'plain',
      showWhen: { state: 'answered' },
    },
  },
];

function Page({ states }: { states: string[] }) {
  return (
    <SitePage>
      {shownBlocks(BLOCKS, states).map((block) =>
        block.kind === 'form' ? (
          <FormSection
            key={block.id}
            {...(block.props as unknown as FormProps)}
          />
        ) : block.kind === 'text' ? (
          <TextBlock
            key={block.id}
            {...(block.props as unknown as TextBlockProps)}
          />
        ) : (
          <LinkCard
            key={block.id}
            {...(block.props as unknown as LinkCardProps)}
          />
        )
      )}
    </SitePage>
  );
}

const meta = {
  title: 'System/Page states',
  component: Page,
} satisfies Meta<typeof Page>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Before: only the questions, marked to show until "answered" is on. */
export const BeforeTheForm: Story = {
  args: { states: [] },
  play: async ({ canvasElement }) => {
    const blocks = [...canvasElement.querySelectorAll('[data-block]')];
    await expect(blocks).toHaveLength(1);
    await expect(blocks[0].getAttribute('data-show-when')).toBe(
      'before answered'
    );
    // Where the form sends its state is the app's to read, never drawn.
    await expect(canvasElement.innerHTML).not.toContain('setsState');
  },
};

/** After: the thank-you, the resources and the way back, not the form. */
export const AfterTheForm: Story = {
  args: { states: ['answered'] },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('form')).toBeNull();
    await expect(canvasElement.textContent).toContain(
      'Want me to set this up for you?'
    );
    const back = [...canvasElement.querySelectorAll('a')].find((link) =>
      link.textContent?.includes('Change my answers')
    )!;
    await expect(back.getAttribute('href')).toBe('?state=-answered');
    // A link on the page itself stays in this tab.
    await expect(back.getAttribute('target')).toBeNull();
  },
};
