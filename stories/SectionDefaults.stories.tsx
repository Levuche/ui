import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import {
  ActionCard,
  CreatorTheme,
  SectionHeading,
  SitePage,
  TextBlock,
  type SiteTheme,
} from '../src';

/*
 * What every section takes from the page unless it sets its own (ui#323,
 * SiteTheme.sectionDefaults): a shadow, a card style, a button style and a
 * badge's look, set once. The card at the end sets its own corners and
 * keeps the page's button fill.
 */
function Page({ theme }: { theme: SiteTheme }) {
  return (
    <CreatorTheme theme={theme} className="p-4">
      <SitePage gap="sm">
        <SectionHeading title="Every section, one look" />
        <TextBlock
          text="A card in the page's card style."
          tag={{ text: 'New' }}
        />
        <ActionCard
          title="Book a call"
          buttonLabel="Book"
          href="#book"
          buttonStyle={{ radius: 4 }}
        />
      </SitePage>
    </CreatorTheme>
  );
}

const meta = {
  title: 'Pages/Section defaults',
  component: Page,
  parameters: { layout: 'fullscreen' },
  args: {
    theme: {
      sectionDefaults: {
        shadow: 'md',
        surface: { fill: 'soft', color: '#2563eb' },
        buttonStyle: { fill: '#111827', ink: '#ffffff' },
        badge: { style: 'outline', caps: true },
      },
    },
  },
} satisfies Meta<typeof Page>;

export default meta;
type Story = StoryObj<typeof meta>;

export const EverySection: Story = {
  play: async ({ canvasElement, canvas }) => {
    const text = canvasElement.querySelector('[data-block="text-block"]')!;
    const heading = canvasElement.querySelector(
      '[data-block="section-heading"]'
    )!;
    await expect(getComputedStyle(text).boxShadow).not.toBe('none');
    await expect(getComputedStyle(heading).boxShadow).toBe('none');
    await expect(text).toHaveAttribute('data-surface', 'soft');
    const button = canvas.getByRole('link', { name: /Book/ });
    await expect(getComputedStyle(button).backgroundColor).toBe(
      'rgb(17, 24, 39)'
    );
    await expect(getComputedStyle(button).borderRadius).toBe('4px');
    await expect(text.querySelector('[data-badge]')).toHaveAttribute(
      'data-badge',
      'outline'
    );
  },
};

export const Dark: Story = {
  args: {
    theme: { ...meta.args.theme, scheme: 'dark' },
  },
};

/** Nothing set: every section draws as it always has. */
export const NothingSet: Story = {
  args: { theme: {} },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-shadow]')).toBeNull();
    await expect(canvasElement.querySelector('[data-surface]')).toBeNull();
  },
};
