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

const PARTS_CSS =
  "[data-part='title'] { letter-spacing: -0.02em; font-weight: 800 }\n[data-part='detail'] { opacity: 0.85 }\n[data-part='arrow-circle'] { background: #FFF8F1 }";

/**
 * Part names (ui#305): a style reaches a card's title, detail line and
 * arrow by name, not by their place in the markup.
 */
export const PartNames: Story = {
  render: () => (
    <CreatorTheme sectionCss={[PARTS_CSS]} className="p-6">
      <SitePage>
        <div>
          <LinkCard
            data-named=""
            href="https://example.com"
            title="Shop my presets"
            detail="New pack every month"
            look="text"
            customCss={PARTS_CSS}
          />
        </div>
        <div>
          <LinkCard
            data-plain=""
            href="https://example.com"
            title="Untouched"
            detail="Same words"
            look="text"
          />
        </div>
      </SitePage>
    </CreatorTheme>
  ),
  play: async ({ canvasElement }) => {
    const named = canvasElement.querySelector('[data-named]')!;
    const plain = canvasElement.querySelector('[data-plain]')!;
    const title = named.querySelector<HTMLElement>("[data-part='title']")!;
    const detail = named.querySelector<HTMLElement>("[data-part='detail']")!;
    await expect(getComputedStyle(title).fontWeight).toBe('800');
    await expect(getComputedStyle(detail).opacity).toBe('0.85');
    await expect(
      getComputedStyle(plain.querySelector("[data-part='title']")!).fontWeight
    ).not.toBe('800');
  },
};
