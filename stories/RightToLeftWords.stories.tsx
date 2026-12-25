import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { CreatorTheme, RichText, SectionHeading } from '../src';

/*
 * Right-to-left pages and words (ui#471): a page in Arabic, Persian, Urdu,
 * Hebrew or another right-to-left language reads right to left, and a
 * paragraph in Arabic or Hebrew letters reads right to left on any page.
 * Pages and words that aren't right to left keep the markup they had.
 */
const ARABIC = 'مرحبا بكم في صفحتي. هنا تجدون كل أعمالي الجديدة.';

const meta = {
  title: 'System/Right-to-left words',
  component: CreatorTheme,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof CreatorTheme>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A page in Arabic, with an Arabic pair of fonts. */
export const ArabicPage: Story = {
  name: 'A page in Arabic',
  render: () => (
    <CreatorTheme
      theme={{
        language: 'ar',
        font: 'g:noto-sans-arabic',
        headingFont: 'g:cairo',
      }}
      data-page="arabic"
      className="flex flex-col gap-3 p-6"
    >
      <SectionHeading title="أعمالي" detail="قصص جديدة كل جمعة" />
      <RichText text={ARABIC} />
    </CreatorTheme>
  ),
  play: async ({ canvasElement }) => {
    const page = canvasElement.querySelector<HTMLElement>('[data-page]')!;
    await expect(page.getAttribute('dir')).toBe('rtl');
    await expect(page.getAttribute('lang')).toBe('ar');
    await expect(getComputedStyle(page.querySelector('p')!).direction).toBe(
      'rtl'
    );
  },
};

/** An English page: the Arabic paragraph reads right to left, the rest doesn't. */
export const ArabicParagraphOnAnEnglishPage: Story = {
  name: 'An Arabic paragraph on an English page',
  render: () => (
    <CreatorTheme
      theme={{
        language: 'en',
        font: 'g:inter',
        catalogueFonts: ['noto-sans-arabic'],
      }}
      data-page="english"
      className="flex flex-col gap-3 p-6"
    >
      <RichText
        text={`Hello, and welcome to my page.\n\n${ARABIC}\n\nNew stories every Friday.`}
      />
    </CreatorTheme>
  ),
  play: async ({ canvasElement }) => {
    const page = canvasElement.querySelector<HTMLElement>('[data-page]')!;
    await expect(page.getAttribute('dir')).not.toBe('rtl');
    const paragraphs = [...page.querySelectorAll('p')];
    const arabic = paragraphs.find((p) => p.textContent === ARABIC)!;
    await expect(arabic.getAttribute('dir')).toBe('auto');
    await expect(getComputedStyle(arabic).direction).toBe('rtl');
    const english = paragraphs.find((p) => p.textContent!.startsWith('Hello'))!;
    await expect(english.hasAttribute('dir')).toBe(false);
  },
};
