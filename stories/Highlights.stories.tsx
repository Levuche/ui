import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import {
  ActionCard,
  CreatorTheme,
  highlightSmallColor,
  LinkCard,
  MembershipCard,
  SectionHeading,
  TextBlock,
} from '../src';

/*
 * Words set apart anywhere (C15): the profile tagline's "Words to set
 * apart" on section headings, card titles and text sections. The words
 * show in italics in the display font, in the title's own colour, so light
 * words on an accent card stay light. Left empty, a title draws as typed.
 */

const meta = {
  title: 'System/Highlighted words',
  component: SectionHeading,
  args: {
    title: 'Want me to set this up *for you?*',
    highlight: 'for you?',
  },
} satisfies Meta<typeof SectionHeading>;

export default meta;
type Story = StoryObj<typeof meta>;

const BRIGHT_PAGE = { bg: '#F6F0E6', surface: '#FFFFFF' };

/** Each section's words set apart. */
const setApart = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLElement>('em.italic'),
];

/** The heading after the form in the clone test, with no asterisks shown. */
export const Heading: Story = {
  play: async ({ canvasElement }) => {
    const heading = canvasElement.querySelector('h2')!;
    await expect(heading.textContent).toBe('Want me to set this up for you?');
    const [words] = setApart(canvasElement);
    await expect(words?.textContent).toBe('for you?');
  },
};

/** Card titles and a text section, on the page and on an accent card. */
export const EverySection: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <LinkCard
        href="https://example.com/ai"
        title="Get paid with AI"
        highlight="AI"
        tone="accent"
      />
      <ActionCard
        href="https://example.com/drop"
        title="Shop the new drop"
        highlight="new"
        buttonLabel="See it"
      />
      <MembershipCard
        title="The **inner** circle"
        highlight="inner circle"
        price="$9"
        perks={['Monthly call']}
        href="https://example.com/join"
      />
      <TextBlock
        text={'Start with the free stuff.\n\n- Guides\n- Templates'}
        highlight="free stuff"
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const words = setApart(canvasElement).map((em) => em.textContent);
    await expect(words).toEqual(['AI', 'new', 'inner circle', 'free stuff']);
    // The accent card's words keep its light ink.
    const [ai] = setApart(canvasElement);
    const title = ai!.parentElement!;
    await expect(getComputedStyle(ai!).color).toBe(
      getComputedStyle(title).color
    );
    // Bold typed inside the words stays bold.
    await expect(canvasElement.querySelector('em strong')?.textContent).toBe(
      'inner'
    );
  },
};

/**
 * A colour that's bright enough for a title but not for small words: the
 * title shows it as picked, and the text a deeper shade of it that reads.
 */
export const BrightColour: Story = {
  render: () => (
    <CreatorTheme
      theme={{ colors: BRIGHT_PAGE, highlightColor: '#DC6530' }}
      className="p-4"
    >
      <div className="flex flex-col gap-4">
        <SectionHeading title="New drop today" highlight="today" />
        <TextBlock text="Free postage until Sunday." highlight="Sunday" />
        <LinkCard
          href="https://example.com/small"
          title="A small card"
          highlight="small"
          size="sm"
        />
        <LinkCard
          href="https://example.com/muted"
          title="A muted card"
          highlight="muted"
          tone="muted"
        />
      </div>
    </CreatorTheme>
  ),
  play: async ({ canvasElement }) => {
    const shade = highlightSmallColor('#DC6530', { colors: BRIGHT_PAGE })!;
    const rgb = (hex: string) =>
      `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`;
    const colours = setApart(canvasElement).map(
      (em) => getComputedStyle(em).color
    );
    await expect(colours).toEqual([
      rgb('#DC6530'),
      rgb(shade),
      rgb(shade),
      rgb(shade),
    ]);
  },
};

/** Without words to set apart, marks in a title show as typed. */
export const Unset: Story = {
  args: { title: 'Price: 5 * 3 *each*', highlight: undefined },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('h2')!.textContent).toBe(
      'Price: 5 * 3 *each*'
    );
    await expect(setApart(canvasElement)).toHaveLength(0);
  },
};
