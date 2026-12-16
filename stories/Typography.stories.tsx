import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import {
  CreatorTheme,
  SectionHeading,
  SITE_FONTS,
  SiteHeading,
  SiteText,
  type SiteTextSize,
  type SiteTheme,
} from '../src';

/*
 * Type on a page (C11): a heading font apart from the page’s font, picked
 * from a wider list of fonts devices already have, or the creator's own
 * uploaded font, and a text size for the whole page. A section can take its
 * own heading font too. Left unset, every page draws as it did.
 */
const meta = {
  title: 'System/Typography',
  component: CreatorTheme,
  tags: ['autodocs'],
} satisfies Meta<typeof CreatorTheme>;

export default meta;
type Story = StoryObj<typeof meta>;

const font = (id: string) => SITE_FONTS.find((one) => one.id === id)!.stack;

function Page({ label, theme }: { label: string; theme: SiteTheme }) {
  return (
    <CreatorTheme
      theme={theme}
      data-page={label}
      className="flex flex-col gap-3 p-6"
    >
      <SiteHeading>{label}</SiteHeading>
      <SiteText>
        Words on the page keep the page’s font, at the page’s size.
      </SiteText>
      <SectionHeading
        title="My work"
        detail="A section’s heading and the line under it."
        headingAs="h3"
      />
    </CreatorTheme>
  );
}

/** Slab headings over humanist words, and the same page unchanged. */
export const HeadingAndBody: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <Page
        label="Slab headings, humanist words"
        theme={{ font: font('humanist'), headingFont: font('slab') }}
      />
      <Page label="One font, as before" theme={{ font: font('humanist') }} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const [pair, one] = [
      ...canvasElement.querySelectorAll<HTMLElement>('[data-page]'),
    ];
    const family = (el: Element | null) => getComputedStyle(el!).fontFamily;
    await expect(family(pair!.querySelector('h2'))).toContain('Rockwell');
    await expect(family(pair!.querySelector('h3'))).toContain('Rockwell');
    await expect(family(pair!.querySelector('p'))).toContain('Seravek');
    // With no heading font, headings keep the page's font.
    await expect(family(one!.querySelector('h2'))).toContain('Seravek');
  },
};

/** Compact, normal and large: every size in rem, small print kept readable. */
export const TextSizes: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      {(['compact', 'normal', 'large'] as SiteTextSize[]).map((textSize) => (
        <Page
          key={textSize}
          label={`A ${textSize} page`}
          theme={{ textSize }}
        />
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const pages = [
      ...canvasElement.querySelectorAll<HTMLElement>('[data-page]'),
    ];
    const size = (page: HTMLElement, selector: string) =>
      parseFloat(getComputedStyle(page.querySelector(selector)!).fontSize);
    const [compact, normal, large] = pages.map((page) => size(page, 'h3'));
    await expect(compact!).toBeLessThan(normal!);
    await expect(large!).toBeGreaterThan(normal!);
    for (const page of pages) {
      await expect(size(page, 'p')).toBeGreaterThanOrEqual(14);
    }
  },
};

/** A section with a heading font of its own, on a page with another. */
export const SectionHeadingFont: Story = {
  render: () => (
    <CreatorTheme
      theme={{ headingFont: font('book') }}
      className="flex flex-col gap-3 p-6"
    >
      <SiteHeading>The page’s heading font</SiteHeading>
      <SectionHeading
        title="A section with its own"
        headingAs="h3"
        headingFont={font('condensed')}
      />
    </CreatorTheme>
  ),
  play: async ({ canvasElement }) => {
    const family = (selector: string) =>
      getComputedStyle(canvasElement.querySelector(selector)!).fontFamily;
    await expect(family('h2')).toContain('Iowan Old Style');
    await expect(family('[data-block="section-heading"] h3')).toContain(
      'Bahnschrift'
    );
  },
};

/**
 * Headings and subheadings in the page's colours for them (app#3): the
 * section's title takes one, a title inside it the other, the words under
 * them keep the text's colour, and a heading on a band keeps the band's.
 */
export const HeadingColours: Story = {
  render: () => (
    <CreatorTheme
      theme={{
        colors: { bg: '#F6F0E6' },
        headingColor: '#9A3E16',
        subheadingColor: '#1F4E79',
      }}
      className="flex flex-col gap-3 p-6"
    >
      <SiteHeading>New recipes</SiteHeading>
      <SectionHeading
        title="Breakfast"
        detail="Quick ones for weekdays."
        headingAs="h3"
      />
      <SectionHeading title="On a band" tone="band" />
    </CreatorTheme>
  ),
  play: async ({ canvasElement }) => {
    const color = (selector: string) =>
      getComputedStyle(canvasElement.querySelector(selector)!).color;
    await expect(color('h2')).toBe('rgb(154, 62, 22)');
    await expect(color('h3')).toBe('rgb(31, 78, 121)');
    await expect(color('[data-block="section-heading"] p')).not.toBe(
      'rgb(31, 78, 121)'
    );
    await expect(color('[data-tone="band"] h2')).not.toBe('rgb(154, 62, 22)');
  },
};

/**
 * An Auto page's dark version with heading colours of its own (app#3): the
 * light version's maroon and blue wouldn't read on the dark page, so it
 * takes a lighter orange and a lighter blue. Drawn as an editor's
 * preview of the dark version, so it looks the same on every device.
 */
export const DarkVersionHeadingColours: Story = {
  render: () => (
    <CreatorTheme
      theme={{
        scheme: 'auto',
        colors: { bg: '#F6F0E6' },
        darkColors: { bg: '#141414' },
        headingColor: '#9A3E16',
        darkHeadingColor: '#F2A97E',
        subheadingColor: '#1F4E79',
        darkSubheadingColor: '#9CC7F0',
      }}
      scheme="dark"
      className="flex flex-col gap-3 p-6"
    >
      <SiteHeading>New recipes</SiteHeading>
      <SectionHeading
        title="Breakfast"
        detail="Quick ones for weekdays."
        headingAs="h3"
      />
    </CreatorTheme>
  ),
  play: async ({ canvasElement }) => {
    const color = (selector: string) =>
      getComputedStyle(canvasElement.querySelector(selector)!).color;
    await expect(color('h2')).toBe('rgb(242, 169, 126)');
    await expect(color('h3')).toBe('rgb(156, 199, 240)');
    await expect(color('[data-block="section-heading"] p')).not.toBe(
      'rgb(156, 199, 240)'
    );
  },
};
