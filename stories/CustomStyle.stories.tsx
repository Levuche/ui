import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import {
  CreatorTheme,
  customStyleIssues,
  LinkCard,
  SectionHeading,
  SitePage,
} from '../src';

/*
 * Custom style (C19): CSS a creator writes for the whole site or one
 * section, for the last details no setting covers. It's checked and scoped:
 * it reaches only its page or section, and never loads files or runs
 * anything.
 */
const meta = {
  title: 'System/Custom style',
  component: CreatorTheme,
  tags: ['autodocs'],
} satisfies Meta<typeof CreatorTheme>;

export default meta;
type Story = StoryObj<typeof meta>;

const SITE = 'h2 { letter-spacing: -0.04em }\nbody { background: #F6F0E6 }';
const SECTION =
  'border-radius: 22px; box-shadow: 0 12px 32px rgb(220 101 48 / 0.35)';

/** A site style for headings and the page, and one card's own shadow. */
export const SiteAndSection: Story = {
  render: () => (
    <CreatorTheme
      theme={{ customCss: SITE }}
      sectionCss={[SECTION]}
      className="p-6"
    >
      <SitePage>
        <div>
          <SectionHeading title="Exact letter spacing" />
        </div>
        <div>
          <LinkCard
            data-styled=""
            href="https://example.com"
            title="See my portfolio"
            tone="accent"
            customCss={SECTION}
          />
        </div>
        <div>
          <LinkCard
            data-plain=""
            href="https://example.com"
            title="Untouched"
          />
        </div>
      </SitePage>
    </CreatorTheme>
  ),
  play: async ({ canvasElement }) => {
    const styled = canvasElement.querySelector<HTMLElement>('[data-styled]')!;
    const plain = canvasElement.querySelector<HTMLElement>('[data-plain]')!;
    await expect(getComputedStyle(styled).borderTopLeftRadius).toBe('22px');
    await expect(getComputedStyle(plain).borderTopLeftRadius).not.toBe('22px');
    await expect(
      customStyleIssues('a { background: url(x.png) }')
    ).toHaveLength(1);
  },
};
