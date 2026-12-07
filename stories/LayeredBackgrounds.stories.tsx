import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import {
  CreatorTheme,
  LinkCard,
  SiteHeading,
  SiteText,
  fixPageBackground,
  pageBackgroundIssues,
  type BlockBackground,
  type PageBackground,
  type SiteTheme,
} from '../src';

/*
 * Several backgrounds at once (C10): faint dots over a soft glow from one
 * corner, glows from two corners, a pattern over a dimmed picture. The
 * first layer is at the front. The page takes the list as its background
 * (SiteTheme.background), and so can any section or card. A glow can be a
 * theme colour or the creator's own, in any corner, on an edge or in the
 * centre, and pageBackgroundIssues counts overlapping glows together.
 */
const meta = {
  title: 'System/Layered backgrounds',
  component: CreatorTheme,
  tags: ['autodocs'],
} satisfies Meta<typeof CreatorTheme>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Faint dots over a peach glow from the top end corner, as on the test page. */
const DOTS_AND_GLOW: PageBackground = {
  type: 'layers',
  layers: [
    { type: 'pattern', pattern: 'dots', color: 'text', opacity: 10 },
    {
      type: 'glow',
      ownColor: '#f4a582',
      corner: 'top-end',
      size: 120,
      strength: 30,
    },
  ],
};

/** A card's own layers: a grid over a glow from its centre. */
const CARD_LAYERS: BlockBackground = {
  type: 'layers',
  layers: [
    { type: 'pattern', pattern: 'grid', color: 'border', opacity: 20 },
    { type: 'glow', corner: 'center', size: 80, strength: 20 },
  ],
};

const IVORY: SiteTheme = {
  colors: { bg: '#f6f0e6' },
  background: DOTS_AND_GLOW,
};

function Page({
  label,
  theme,
  dir,
}: {
  label: string;
  theme: SiteTheme;
  dir?: 'rtl';
}) {
  return (
    <div dir={dir}>
      <CreatorTheme
        theme={theme}
        data-page={label}
        className="flex flex-col gap-3 p-6"
      >
        <SiteHeading>{label}</SiteHeading>
        <SiteText>Words straight on the page sit on every layer.</SiteText>
        <LinkCard
          title="See my portfolio"
          href="https://example.com/portfolio"
          background={CARD_LAYERS}
        />
      </CreatorTheme>
    </div>
  );
}

/** The test page's look, light and dark, and a card with layers of its own. */
export const DotsAndAGlow: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <Page label="Ivory, dots and a peach glow" theme={IVORY} />
      <Page
        label="Dark, made readable"
        theme={{
          scheme: 'dark',
          background: fixPageBackground({
            scheme: 'dark',
            background: DOTS_AND_GLOW,
          }),
        }}
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const pages = [
      ...canvasElement.querySelectorAll<HTMLElement>('[data-page]'),
    ];
    await expect(pages).toHaveLength(2);
    for (const page of pages) {
      await expect(page.dataset.pageBackground).toBe('layers');
      const style = getComputedStyle(page);
      // Two layers: the dots tile, the glow is drawn once.
      await expect(
        style.backgroundImage.match(/radial-gradient/g)
      ).toHaveLength(2);
      await expect(style.backgroundSize).toBe('16px 16px, auto');
      await expect(style.backgroundRepeat).toContain('no-repeat');
      // The card draws its own layers over its fill, not the page's.
      const card = page.querySelector<HTMLElement>('[data-background]')!;
      await expect(card.dataset.background).toBe('layers');
      await expect(card.textContent).toContain('See my portfolio');
      await expect(getComputedStyle(card).backgroundSize).toBe(
        '20px 20px, 20px 20px, auto'
      );
    }
    await expect(pageBackgroundIssues(IVORY)).toEqual([]);
  },
};

/** On a right-to-left page a glow at the end corner moves to the left. */
export const RightToLeft: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <Page label="Left to right" theme={IVORY} />
      <Page label="Right to left" theme={IVORY} dir="rtl" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const [ltr, rtl] = [
      ...canvasElement.querySelectorAll<HTMLElement>('[data-page]'),
    ];
    const end = (page: HTMLElement) =>
      getComputedStyle(page).getPropertyValue('--layer-end').trim();
    await expect(end(ltr!)).toBe('');
    await expect(end(rtl!)).toBe('0%');
  },
};

/** Stars among layers twinkle as the page opens, over a glow. */
export const StarsOverAGlow: Story = {
  render: () => (
    <Page
      label="Stars over a glow"
      theme={{
        scheme: 'dark',
        background: {
          type: 'layers',
          layers: [
            { type: 'pattern', pattern: 'stars', opacity: 24, move: true },
            { type: 'glow', corner: 'bottom-start', color: 'band' },
          ],
        },
      }}
    />
  ),
  play: async ({ canvasElement }) => {
    const page = canvasElement.querySelector<HTMLElement>('[data-page]')!;
    await expect(page.dataset.pagePattern).toBe('stars');
    const layer = getComputedStyle(page, '::before');
    await expect(layer.maskImage || layer.webkitMaskImage).toContain(
      'data:image/svg+xml'
    );
    await expect(getComputedStyle(page).backgroundImage).toContain(
      'radial-gradient'
    );
  },
};

/** Two strong glows that meet are too much for soft text: a gentler set is offered. */
export const GlowsThatMeet: Story = {
  render: () => {
    const theme: SiteTheme = {
      colors: { accent: '#000000', text: '#555555', text2: '#666666' },
      background: {
        type: 'layers',
        layers: [
          { type: 'glow', corner: 'top-start', strength: 8 },
          { type: 'glow', corner: 'top-end', strength: 8 },
        ],
      },
    };
    return (
      <Page
        label="Two glows, made gentler"
        theme={{ ...theme, background: fixPageBackground(theme) }}
      />
    );
  },
  play: async () => {
    const theme: SiteTheme = {
      colors: { accent: '#000000', text: '#555555', text2: '#666666' },
      background: {
        type: 'layers',
        layers: [
          { type: 'glow', corner: 'top-start', strength: 8 },
          { type: 'glow', corner: 'top-end', strength: 8 },
        ],
      },
    };
    await expect(pageBackgroundIssues(theme).length).toBeGreaterThan(0);
    const fixed = fixPageBackground(theme);
    await expect(pageBackgroundIssues({ ...theme, background: fixed })).toEqual(
      []
    );
  },
};
