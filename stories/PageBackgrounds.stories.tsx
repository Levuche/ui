import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import {
  BookingCard,
  CreatorTheme,
  SiteHeading,
  SiteText,
  fixPageBackground,
  pageBackgroundIssues,
  type PageBackground,
  type SiteTheme,
} from '../src';

/*
 * The page's own background, behind every block (SiteTheme.background): a
 * glow of the accent from a corner, a two-colour gradient, a faint pattern
 * or a creator's picture under a layer of the page's colour. Words straight
 * on the page sit on it; cards keep their own fill. It follows the theme and
 * dark mode, and pageBackgroundIssues checks every word can be read.
 */
const meta = {
  title: 'System/Page backgrounds',
  component: CreatorTheme,
  tags: ['autodocs'],
} satisfies Meta<typeof CreatorTheme>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A busy picture, half dark and half light, the hardest kind to read on. */
const PICTURE = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><rect width="160" height="180" fill="#000"/><rect x="160" width="160" height="180" fill="#fff"/><circle cx="160" cy="90" r="60" fill="#c2410c"/></svg>'
)}`;

const BACKGROUNDS: { label: string; background: PageBackground }[] = [
  { label: 'Glow from the top', background: { type: 'glow' } },
  {
    label: 'Glow from a corner',
    background: { type: 'glow', corner: 'top-left', color: 'band' },
  },
  {
    label: 'Two-colour gradient',
    background: { type: 'gradient', stops: ['bg', 'surface'], angle: 180 },
  },
  { label: 'Faint dots', background: { type: 'pattern', pattern: 'dots' } },
  { label: 'Faint grid', background: { type: 'pattern', pattern: 'grid' } },
  { label: 'A picture, dimmed', background: { type: 'image', src: PICTURE } },
];

function Page({ label, theme }: { label: string; theme: SiteTheme }) {
  return (
    <CreatorTheme
      theme={theme}
      data-page={label}
      className="flex flex-col gap-3 p-6"
    >
      <SiteHeading>{label}</SiteHeading>
      <SiteText>Words straight on the page sit on its background.</SiteText>
      <BookingCard
        title="Origin story review"
        detail="Cards keep their own fill."
        duration="30 min"
        price="$40"
        href="https://example.com/book"
      />
    </CreatorTheme>
  );
}

const Every = (scheme: 'light' | 'dark'): Story => ({
  render: () => (
    <div className="flex flex-col gap-4">
      {BACKGROUNDS.map(({ label, background }) => (
        <Page key={label} label={label} theme={{ scheme, background }} />
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const pages = [
      ...canvasElement.querySelectorAll<HTMLElement>('[data-page]'),
    ];
    await expect(pages).toHaveLength(BACKGROUNDS.length);
    for (const [i, page] of pages.entries()) {
      const { background } = BACKGROUNDS[i]!;
      await expect(page.dataset.pageBackground).toBe(background.type);
      // Drawn on the page, never handed down to the blocks inside.
      await expect(getComputedStyle(page).backgroundImage).not.toBe('none');
      const card = page.querySelector<HTMLElement>('[data-block]')!;
      await expect(getComputedStyle(card).backgroundImage).toBe('none');
      // Ui's own colours read on every one of them.
      await expect(pageBackgroundIssues({ scheme, background })).toEqual([]);
    }
    await expect(pages[3]!.dataset.pagePattern).toBe('dots');
  },
});

/** Each kind of background in the light scheme. */
export const Light: Story = Every('light');

/** The same in the dark scheme: built from the theme's colours by name. */
export const Dark: Story = Every('dark');

/** No background is a plain page: nothing drawn, no attributes. */
export const Plain: Story = {
  render: () => <Page label="Plain" theme={{}} />,
  play: async ({ canvasElement }) => {
    const page = canvasElement.querySelector<HTMLElement>('[data-page]')!;
    await expect(page.hasAttribute('data-page-background')).toBe(false);
    await expect(getComputedStyle(page).backgroundImage).toBe('none');
  },
};

/**
 * A creator's own grey text on a strong dark glow can't be read, so the
 * check says so and suggests a fainter glow that passes.
 */
export const GlowTooStrong: Story = {
  render: () => (
    <Page
      label="A glow too strong for the text"
      theme={{
        colors: { accent: '#000000', text: '#555555', text2: '#666666' },
        background: { type: 'glow', strength: 40 },
      }}
    />
  ),
  play: async () => {
    const theme: SiteTheme = {
      colors: { accent: '#000000', text: '#555555', text2: '#666666' },
      background: { type: 'glow', strength: 40 },
    };
    const issues = pageBackgroundIssues(theme);
    await expect(issues.map((issue) => issue.label)).toEqual([
      'Text on the glow',
      'Softer text on the glow',
    ]);
    const fixed = fixPageBackground(theme);
    await expect(fixed).toMatchObject({ type: 'glow' });
    await expect(pageBackgroundIssues({ ...theme, background: fixed })).toEqual(
      []
    );
  },
};

/** A picture with too thin a layer gets a stronger one suggested. */
export const PictureTooFaint: Story = {
  render: () => (
    <Page
      label="A picture under a thin layer"
      theme={{ background: { type: 'image', src: PICTURE, dim: 50 } }}
    />
  ),
  play: async () => {
    const theme: SiteTheme = {
      background: { type: 'image', src: PICTURE, dim: 50 },
    };
    await expect(pageBackgroundIssues(theme).length).toBeGreaterThan(0);
    const fixed = fixPageBackground(theme);
    await expect(fixed).toMatchObject({ type: 'image' });
    await expect(pageBackgroundIssues({ ...theme, background: fixed })).toEqual(
      []
    );
  },
};

/**
 * A gradient into the accent is too strong to read words on, so the check
 * suggests the strongest softer one that passes: each colour mixed into the
 * page's colour.
 */
export const AccentGradientSoftened: Story = {
  render: () => {
    const fixed = fixPageBackground({
      background: { type: 'gradient', stops: ['bg', 'accent'], angle: 160 },
    });
    return (
      <Page
        label="A soft gradient into the accent"
        theme={{ background: fixed }}
      />
    );
  },
  play: async ({ canvasElement }) => {
    const theme: SiteTheme = {
      background: { type: 'gradient', stops: ['bg', 'accent'], angle: 160 },
    };
    await expect(pageBackgroundIssues(theme).length).toBeGreaterThan(0);
    const fixed = fixPageBackground(theme);
    await expect(fixed).toMatchObject({ type: 'gradient', angle: 160 });
    await expect(pageBackgroundIssues({ ...theme, background: fixed })).toEqual(
      []
    );
    const page = canvasElement.querySelector<HTMLElement>('[data-page]')!;
    await expect(page.style.getPropertyValue('--page-gradient')).toContain(
      'color-mix'
    );
  },
};

const STARS: PageBackground = {
  type: 'pattern',
  pattern: 'stars',
  opacity: 24,
  move: true,
};

/**
 * Stars joined by fainter lines, like constellations, in the accent. They
 * twinkle twice as the page opens and then rest, and stay still for
 * visitors who ask for less motion. A card on them keeps its own fill.
 */
export const Stars: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <Page label="Stars, light" theme={{ background: STARS }} />
      <Page label="Stars, dark" theme={{ scheme: 'dark', background: STARS }} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const pages = [
      ...canvasElement.querySelectorAll<HTMLElement>('[data-page]'),
    ];
    await expect(pages).toHaveLength(2);
    for (const page of pages) {
      await expect(page.dataset.pagePattern).toBe('stars');
      await expect(page.dataset.pageBackgroundMove).toBe('true');
      // Drawn as a mask over a layer of the ink, under the words.
      const layer = getComputedStyle(page, '::before');
      await expect(layer.maskImage || layer.webkitMaskImage).toContain(
        'data:image/svg+xml'
      );
      await expect(layer.zIndex).toBe('-1');
      const card = page.querySelector<HTMLElement>('[data-block]')!;
      await expect(getComputedStyle(card, '::before').content).toBe('none');
    }
    await expect(pageBackgroundIssues({ background: STARS })).toEqual([]);
    await expect(
      pageBackgroundIssues({ scheme: 'dark', background: STARS })
    ).toEqual([]);
  },
};
