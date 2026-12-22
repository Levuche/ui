import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import {
  CreatorTheme,
  MAX_RICH_TEXT_FONTS,
  RichText,
  TextBlock,
  richDocFromMarkdown,
  richDocText,
} from '../src';

/*
 * Rich text documents (ui#468, ui#470, Levuche/app#1150): a text field can
 * hold a document, saved as JSON in the same string, for what markdown
 * can't say: underline, a highlighter, a colour, another font, a size and a
 * named style for a paragraph. Text that isn't a document reads as
 * markdown, exactly as before.
 */
const text = (words: string) => ({ type: 'text', text: words });
const doc = (blocks: unknown[]) => JSON.stringify({ v: 1, blocks });

const EVERY_MARK = doc([
  { type: 'paragraph', style: 'title', lines: [[text('A title paragraph')]] },
  {
    type: 'paragraph',
    style: 'subtitle',
    lines: [[text('A subtitle under it')]],
  },
  {
    type: 'paragraph',
    lines: [
      [
        text('Words can be '),
        { type: 'strong', children: [text('bold')] },
        text(', '),
        { type: 'em', children: [text('italic')] },
        text(', '),
        { type: 'u', children: [text('underlined')] },
        text(', '),
        { type: 'hl', children: [text('highlighted')] },
        text(', '),
        { type: 'color', color: '#C2410C', children: [text('orange')] },
        text(', in '),
        {
          type: 'font',
          font: 'g:playfair-display',
          children: [text('Playfair Display')],
        },
        text(' or '),
        { type: 'size', size: 'large', children: [text('larger')] },
        text('.'),
      ],
    ],
  },
  { type: 'paragraph', style: 'small', lines: [[text('Small print last.')]] },
]);

/** Five fonts in one field: the fifth draws in the font around it. */
const TOO_MANY_FONTS = doc([
  {
    type: 'paragraph',
    lines: [
      ['g:inter', 'g:lora', 'g:pacifico', 'g:oswald', 'g:caveat'].flatMap(
        (font, index) => [
          { type: 'font', font, children: [text(`Font ${index + 1}`)] },
          text(' '),
        ]
      ),
    ],
  },
]);

const MARKDOWN = 'Hello **there**, this is *markdown*.\n\n- one\n- two';

function Page({ children }: { children: React.ReactNode }) {
  return (
    <CreatorTheme
      theme={{
        font: 'g:inter',
        catalogueFonts: [
          'playfair-display',
          'lora',
          'pacifico',
          'oswald',
          'caveat',
        ],
      }}
      className="flex flex-col gap-4 p-6"
    >
      {children}
    </CreatorTheme>
  );
}

const meta = {
  title: 'System/Rich text',
  component: RichText,
  parameters: { layout: 'fullscreen' },
  args: { text: EVERY_MARK },
  render: (args) => (
    <Page>
      <RichText {...args} />
    </Page>
  ),
} satisfies Meta<typeof RichText>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Every mark and paragraph style, drawn as React, never as HTML. */
export const EveryMark: Story = {
  name: 'Every mark and paragraph style',
  play: async ({ canvasElement }) => {
    await expect(
      canvasElement.querySelector('[data-rich-style="title"]')
    ).not.toBeNull();
    await expect(
      canvasElement.querySelector('[data-rich-style="small"]')
    ).not.toBeNull();
    await expect(canvasElement.querySelector('u')?.textContent).toBe(
      'underlined'
    );
    await expect(
      canvasElement.querySelector('mark[data-rich-highlight]')?.textContent
    ).toBe('highlighted');
    const orange = [...canvasElement.querySelectorAll('span')].find(
      (span) => span.textContent === 'orange'
    );
    await expect(orange?.style.color).toBe('rgb(194, 65, 12)');
    const serif = [...canvasElement.querySelectorAll('span')].find(
      (span) => span.textContent === 'Playfair Display'
    );
    await expect(serif?.style.fontFamily).toContain('Playfair Display');
  },
};

/** Markdown, and the same words saved as a document, draw the same. */
export const MarkdownAndDocument: Story = {
  name: 'Markdown and the same words as a document',
  render: () => (
    <Page>
      <div data-kind="markdown">
        <RichText text={MARKDOWN} />
      </div>
      <div data-kind="document">
        <RichText text={richDocText(richDocFromMarkdown(MARKDOWN))} />
      </div>
    </Page>
  ),
  play: async ({ canvasElement }) => {
    const html = (kind: string) =>
      canvasElement.querySelector(`[data-kind="${kind}"]`)!.innerHTML;
    await expect(html('document')).toBe(html('markdown'));
  },
};

/** At most MAX_RICH_TEXT_FONTS fonts a field; a fifth keeps the words font. */
export const AtMostFourFonts: Story = {
  name: 'At most four fonts in a field',
  args: { text: TOO_MANY_FONTS },
  play: async ({ canvasElement }) => {
    await expect(MAX_RICH_TEXT_FONTS).toBe(4);
    const span = (words: string) =>
      [...canvasElement.querySelectorAll('span')].find(
        (one) => one.textContent === words
      );
    await expect(span('Font 4')?.style.fontFamily).toContain('Oswald');
    // The fifth font is dropped: its words have no font of their own.
    await expect(span('Font 5')?.style.fontFamily ?? '').not.toContain(
      'Caveat'
    );
  },
};

/** A text block holding a document, as a page draws it. */
export const InATextBlock: Story = {
  name: 'In a text block',
  render: () => (
    <Page>
      <TextBlock text={EVERY_MARK} />
    </Page>
  ),
  play: async ({ canvasElement }) => {
    await expect(
      canvasElement.querySelector('[data-block] [data-rich-style="title"]')
    ).not.toBeNull();
  },
};
