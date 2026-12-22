import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import {
  CreatorTheme,
  LinkList,
  SectionHeading,
  TextBlock,
  type SiteTheme,
  type TypeScale,
} from '../src';

/*
 * The page's type scale (ui#465, Levuche/app#1141): five named text styles
 * (title, subtitle, body, small, button) that every section takes, drawn as
 * one small style sheet. A page without a scale draws exactly as before.
 */
const SCALE: TypeScale = {
  title: { family: 'g:playfair-display', size: 40, weight: '800' },
  subtitle: { weight: '600', case: 'upper', spacing: 1 },
  body: { family: 'g:lora', lineHeight: 1.7 },
  small: { size: 13, italic: true },
  button: { weight: '700', spacing: 0.5 },
};

function Page({ label, theme }: { label: string; theme: SiteTheme }) {
  return (
    <CreatorTheme
      theme={theme}
      data-page={label}
      className="flex flex-col gap-4 p-6"
    >
      <SectionHeading title={label} detail="The line under a section's title" />
      <TextBlock text="Body words in every section take the body style, so a whole page changes from one place." />
      <LinkList
        links={[
          { label: 'Shop my presets', href: 'https://example.com/shop' },
          { label: 'Watch on YouTube', href: 'https://example.com/yt' },
        ]}
      />
    </CreatorTheme>
  );
}

const meta = {
  title: 'System/Type scale',
  component: Page,
  parameters: { layout: 'fullscreen' },
  args: {
    label: 'A page with a type scale',
    theme: { font: 'g:inter', typeScale: SCALE },
  },
} satisfies Meta<typeof Page>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Each named style reaches its words in every section. */
export const WithAScale: Story = {
  name: 'Five named styles',
  play: async ({ canvasElement }) => {
    const page = canvasElement.querySelector('[data-page]')!;
    await expect(page.hasAttribute('data-type-scale')).toBe(true);
    await expect(
      canvasElement.querySelector('style[data-site-type]')?.textContent
    ).toContain('font-weight:800');
    const heading = page.querySelector('h2, h3')!;
    await expect(getComputedStyle(heading).fontWeight).toBe('800');
    await expect(getComputedStyle(heading).fontFamily).toContain(
      'Playfair Display'
    );
    // The fonts the scale names load with the page.
    const rules = canvasElement.querySelector('style[data-site-fonts]');
    await expect(rules?.textContent).toContain('font-family:"Lora"');
  },
};

/** The same sections with no scale: nothing extra on the page. */
export const WithoutAScale: Story = {
  name: 'No scale, as before',
  args: { label: 'A page without a scale', theme: { font: 'g:inter' } },
  play: async ({ canvasElement }) => {
    const page = canvasElement.querySelector('[data-page]')!;
    await expect(page.hasAttribute('data-type-scale')).toBe(false);
    await expect(
      canvasElement.querySelector('style[data-site-type]')
    ).toBeNull();
  },
};
