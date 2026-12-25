import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import {
  CreatorTheme,
  LinkCard,
  SiteHeading,
  SiteText,
  backgroundIssues,
  type BlockBackground,
  type PageBackground,
  type SiteTheme,
} from '../src';

/*
 * Backgrounds with texture or a little movement: grain (ui#368), dots or a
 * glow that drift slowly (ui#321) and a looping video over its still
 * (ui#367). Anything that keeps moving has no pause button (ui#482), and
 * stays still for visitors who ask for less motion. The clip below points
 * at a sample address, so the still shows in its place here.
 */
const meta = {
  title: 'System/Moving backgrounds',
  component: CreatorTheme,
  tags: ['autodocs'],
} satisfies Meta<typeof CreatorTheme>;

export default meta;
type Story = StoryObj<typeof meta>;

const GRAIN: BlockBackground = {
  type: 'pattern',
  pattern: 'grain',
  opacity: 18,
};
const DRIFTING_DOTS: BlockBackground = {
  type: 'pattern',
  pattern: 'dots',
  color: 'text',
  opacity: 12,
  drift: 'up',
};
const DRIFTING_GLOW: PageBackground = {
  type: 'glow',
  drift: 'start',
  driftSpeed: 'slower',
};
const VIDEO: BlockBackground = {
  type: 'video',
  src: 'https://example.com/pouring-chai.jpg',
  video: 'https://example.com/pouring-chai.mp4',
  dim: 70,
};

function Page({
  label,
  theme,
  card,
  dir,
}: {
  label: string;
  theme: SiteTheme;
  card?: BlockBackground;
  dir?: 'rtl';
}) {
  return (
    <div dir={dir} className="relative">
      <CreatorTheme
        theme={theme}
        data-page={label}
        className="flex min-h-72 flex-col gap-3 p-6"
      >
        <SiteHeading>{label}</SiteHeading>
        <SiteText>Words sit above the texture and the movement.</SiteText>
        <LinkCard
          title="Book a session"
          href="https://example.com/book"
          background={card}
        />
      </CreatorTheme>
    </div>
  );
}

/** Grain on the page and on a card, light and dark, at the default size. */
export const Grain: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <Page label="Light grain" theme={{ background: GRAIN }} card={GRAIN} />
      <Page
        label="Dark grain"
        theme={{ scheme: 'dark', background: GRAIN }}
        card={{ ...GRAIN, grainSize: 60 } as BlockBackground}
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const pages = [
      ...canvasElement.querySelectorAll<HTMLElement>('[data-page]'),
    ];
    for (const page of pages) {
      await expect(page.dataset.pagePattern).toBe('grain');
      await expect(getComputedStyle(page).backgroundImage).toContain(
        'feTurbulence'
      );
      // Still: nothing on the page moves, so there's no marker.
      await expect(page.querySelector('[data-background-pause]')).toBeNull();
    }
    const small = pages[1]!.querySelector<HTMLElement>('[data-pattern]')!;
    await expect(getComputedStyle(small).backgroundSize).toBe('60px 60px');
    await expect(backgroundIssues({ background: GRAIN })).toEqual([]);
  },
};

/** Dots drift up on a card; a glow drifts toward the start on the page. */
export const Drift: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <Page
        label="A drifting glow"
        theme={{ background: DRIFTING_GLOW }}
        card={DRIFTING_DOTS}
      />
      <Page
        label="Right to left"
        theme={{ scheme: 'dark', background: DRIFTING_GLOW }}
        card={DRIFTING_DOTS}
        dir="rtl"
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const [ltr, rtl] = [
      ...canvasElement.querySelectorAll<HTMLElement>('[data-page]'),
    ];
    for (const page of [ltr!, rtl!]) {
      await expect(page.dataset.pageBackgroundDrift).toBe('');
      const layer = page.querySelector('[data-background-drift-layer]')!;
      await expect(layer).not.toBeNull();
      // One marker for the card, one for the page, and no buttons.
      await expect(
        page.querySelectorAll('[data-background-pause]')
      ).toHaveLength(2);
      await expect(page.querySelectorAll('button')).toHaveLength(0);
    }
    await expect(
      getComputedStyle(rtl!).getPropertyValue('--drift-sign').trim()
    ).toBe('-1');
  },
};

/** A card with a looping clip over its still, with no pause button. */
export const Video: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <Page label="A clip on a card" theme={{}} card={VIDEO} />
      <Page
        label="A clip behind the page"
        theme={{ scheme: 'dark', background: VIDEO as PageBackground }}
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const clips = [...canvasElement.querySelectorAll('video')];
    await expect(clips).toHaveLength(2);
    for (const clip of clips) {
      await expect(clip.muted).toBe(true);
      await expect(clip.loop).toBe(true);
      await expect(clip.hasAttribute('playsinline')).toBe(true);
      await expect(clip.poster).toBe('https://example.com/pouring-chai.jpg');
      await expect(clip.closest('[aria-hidden="true"]')).not.toBeNull();
    }
    const card = canvasElement.querySelector<HTMLElement>(
      '[data-background-video]'
    )!;
    await expect(card.dataset.background).toBe('image');
    await expect(card.querySelector('[data-background-pause]')).not.toBeNull();
    await expect(card.querySelector('button')).toBeNull();

    // A hidden tab stops the clips that were playing, and coming back
    // plays them again; a clip already paused stays paused.
    const [playing, stopped] = clips;
    const calls: string[] = [];
    Object.defineProperty(playing, 'paused', {
      configurable: true,
      get: () => calls.at(-1) === 'pause playing',
    });
    Object.defineProperty(stopped, 'paused', {
      configurable: true,
      get: () => true,
    });
    for (const [clip, name] of [
      [playing!, 'playing'],
      [stopped!, 'stopped'],
    ] as const) {
      clip.pause = () => void calls.push(`pause ${name}`);
      clip.play = () => (calls.push(`play ${name}`), Promise.resolve());
    }
    const tab = (state: 'hidden' | 'visible') => {
      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        get: () => state,
      });
      document.dispatchEvent(new Event('visibilitychange'));
    };
    try {
      tab('hidden');
      await expect(calls).toEqual(['pause playing']);
      tab('visible');
      await expect(calls).toEqual(['pause playing', 'play playing']);
      await expect(playing!.dataset.hiddenPause).toBeUndefined();
    } finally {
      delete (document as { visibilityState?: unknown }).visibilityState;
      for (const clip of clips) {
        delete (clip as { paused?: unknown }).paused;
        delete (clip as { pause?: unknown }).pause;
        delete (clip as { play?: unknown }).play;
      }
    }
  },
};
