import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import {
  CreatorTheme,
  SectionHeading,
  type SectionTextStyles as Styles,
} from '../src';

/*
 * A section's own text styles (ui#466, Levuche/app#1141): for each kind of
 * words a section draws (its title, the line under it, its paragraphs,
 * labels and so on), one of the page's named styles and any field set over
 * it. The section's own field wins over the page style it picked; a section
 * without text styles draws exactly as before.
 */
const OWN: Styles = {
  title: { family: 'g:bebas-neue', size: 40, case: 'upper', spacing: 1 },
  detail: { role: 'small', italic: true, color: '#7C3AED' },
};

function Sections({ textStyles }: { textStyles?: Styles }) {
  return (
    <CreatorTheme
      theme={{
        font: 'g:inter',
        typeScale: { small: { size: 13 } },
      }}
      className="grid gap-4 p-6 sm:grid-cols-2"
    >
      <div data-section="own">
        <SectionHeading
          title="Its own styles"
          detail="Small, italic and purple, from the page's small style"
          textStyles={textStyles}
        />
      </div>
      <div data-section="plain">
        <SectionHeading
          title="The page's styles"
          detail="The same section with no styles of its own"
        />
      </div>
    </CreatorTheme>
  );
}

const meta = {
  title: 'System/Section text styles',
  component: Sections,
  parameters: { layout: 'fullscreen' },
  args: { textStyles: OWN },
} satisfies Meta<typeof Sections>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One section with its own title and line styles, one without. */
export const OwnAndPlain: Story = {
  name: 'A section with its own styles beside one without',
  play: async ({ canvasElement }) => {
    const section = (name: string) =>
      canvasElement.querySelector(
        `[data-section="${name}"] [data-block]`
      ) as HTMLElement;
    const own = section('own');
    await expect(own.getAttribute('data-text-style')).toContain('title-font');
    await expect(own.getAttribute('data-text-style')).toContain('detail:small');
    await expect(section('plain').hasAttribute('data-text-style')).toBe(false);
    const title = own.querySelector('[data-part="title"]')!;
    await expect(getComputedStyle(title).textTransform).toBe('uppercase');
    await expect(getComputedStyle(title).fontFamily).toContain('Bebas Neue');
    const detail = own.querySelector('[data-part="detail"]')!;
    await expect(getComputedStyle(detail).fontStyle).toBe('italic');
  },
};
