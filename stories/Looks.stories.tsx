import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import {
  BookingCard,
  CreatorTheme,
  SITE_LOOKS,
  SITE_LOOK_NAMES,
  SiteHeading,
  SiteLinkButton,
  SiteText,
  lookTheme,
  type SiteLookName,
} from '../src';
import { SamplePage } from './sample-page';

/*
 * Ready-made looks (SITE_LOOKS): a whole theme a creator picks in one tap,
 * setting colours, cards, corners, buttons and fonts together. Pick one for
 * any story from the toolbar's Look menu. Each story checks the look reached
 * the page; the accessibility check checks it can be read.
 */
const meta = {
  title: 'Pages/Ready-made looks',
  component: SamplePage,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof SamplePage>;

export default meta;
type Story = StoryObj<typeof meta>;

const lookStory = (name: SiteLookName): Story => ({
  name: SITE_LOOKS[name].title,
  globals: { look: name },
  play: async ({ canvasElement }) => {
    const { theme } = SITE_LOOKS[name];
    const page = canvasElement.querySelector<HTMLElement>(
      '[data-testid="story-theme"]'
    )!;
    await expect(page).toHaveAttribute('data-site', theme.scheme ?? 'light');
    await expect(page.style.getPropertyValue('--site-accent')).toBe(
      theme.colors?.accent
    );
    if (theme.cards && theme.cards !== 'flat') {
      await expect(page).toHaveAttribute('data-cards', theme.cards);
    } else {
      await expect(page).not.toHaveAttribute('data-cards');
    }
    if (theme.hover === 'none') {
      await expect(page).toHaveAttribute('data-hover', 'none');
    }
  },
});

export const Clean = lookStory('clean');
export const Soft = lookStory('soft');
export const Bold = lookStory('bold');
export const Night = lookStory('night');
export const Paper = lookStory('paper');
export const Terminal = lookStory('terminal');

/**
 * Every look in its light and its dark version (SiteLook.versions). With
 * scheme 'auto', a visitor sees the one their device is set to; here each
 * is shown on its own, as an editor previews it. The accessibility check
 * reads every one.
 */
export const LightAndDark: Story = {
  name: 'Light and dark versions',
  render: () => (
    <div className="grid gap-4 p-4 sm:grid-cols-2">
      {SITE_LOOK_NAMES.flatMap((name) =>
        (['light', 'dark'] as const).map((scheme) => (
          <CreatorTheme
            key={`${name}-${scheme}`}
            theme={lookTheme(name, 'auto')}
            scheme={scheme}
            data-version={`${name}-${scheme}`}
            className="flex flex-col gap-3 p-5"
          >
            <SiteHeading as="h2" size="sm">
              {SITE_LOOKS[name].title}, {scheme}
            </SiteHeading>
            <SiteText>Words on the page, and a card below.</SiteText>
            <BookingCard
              title="Origin story review"
              detail="Cards keep their own fill."
              duration="30 min"
              price="$40"
              href="https://example.com/book"
            />
            <SiteLinkButton href="https://example.com">
              Say hello
            </SiteLinkButton>
          </CreatorTheme>
        ))
      )}
    </div>
  ),
  play: async ({ canvasElement }) => {
    for (const name of SITE_LOOK_NAMES) {
      for (const scheme of ['light', 'dark'] as const) {
        const page = canvasElement.querySelector<HTMLElement>(
          `[data-version="${name}-${scheme}"]`
        )!;
        // One version alone: its own scheme and colours, nothing of the other.
        await expect(page).toHaveAttribute('data-site', scheme);
        await expect(page.style.getPropertyValue('--site-bg')).toBe(
          SITE_LOOKS[name].versions[scheme].bg
        );
        await expect(page.style.getPropertyValue('--site-dark-bg')).toBe('');
      }
    }
  },
};

/**
 * A section with its own colours, and its own dark ones (ui#324), on an
 * Auto page: each version as an editor previews it. The dark version takes
 * the section's dark background and keeps its light text colour, which has
 * no dark one. On a live page the visitor's device picks.
 */
export const SectionInDarkMode: Story = {
  name: 'A section’s own dark colours',
  render: () => (
    <div className="grid gap-4 p-4 sm:grid-cols-2">
      {(['light', 'dark'] as const).map((scheme) => (
        <CreatorTheme
          key={scheme}
          theme={lookTheme('clean', 'auto')}
          scheme={scheme}
          data-version={scheme}
          className="flex flex-col gap-3 p-5"
        >
          <BookingCard
            title="Clay workshop"
            detail="Saturdays, 10 to 1."
            duration="3 hours"
            price="$60"
            href="https://example.com/book"
            colors={{ surface: '#fdf6ec', text: '#3b2a1a' }}
            darkColors={{ surface: '#2b1d14', text: '#f5e9dc' }}
          />
        </CreatorTheme>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const card = (scheme: string) =>
      canvasElement.querySelector<HTMLElement>(
        `[data-version="${scheme}"] [data-block]`
      )!;
    await expect(
      getComputedStyle(card('light')).getPropertyValue('--site-surface').trim()
    ).toBe('#fdf6ec');
    await expect(
      getComputedStyle(card('dark')).getPropertyValue('--site-surface').trim()
    ).toBe('#2b1d14');
    await expect(card('light')).toHaveAttribute(
      'data-dark-colors',
      'surface text'
    );
  },
};
