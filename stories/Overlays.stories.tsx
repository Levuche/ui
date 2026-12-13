import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import {
  CreatorTheme,
  LinkCard,
  SiteOverlay,
  SitePage,
  TextBlock,
  YouTubeVideo,
  pageOverlays,
  type LinkOpens,
} from '../src';
import type { ComponentProps } from 'react';

type LinkCardProps = ComponentProps<typeof LinkCard>;
type TextBlockProps = ComponentProps<typeof TextBlock>;

/*
 * Sheets and pop-ups over the page (C6): any link opens a group of sections
 * over the page, as "Pick your guide" or "Book a free call". The link's
 * address names the group (#guides) and its `opens` setting how it opens;
 * sections set to show in it (`overlay: 'guides'`) leave the page and show
 * only there. It's the browser's own dialog, with no script: focus stays
 * inside, Escape and the close button close it, and focus goes back to the
 * link.
 */

const guidesSheet: LinkOpens = {
  as: 'sheet',
  title: 'Pick your guide',
  subtitle: 'Each one is a PDF you keep.',
};

type Block = { id: string; props: Record<string, unknown> };

/** A page's sections as the app keeps them: two on the page, three in pop-ups. */
const BLOCKS: Block[] = [
  {
    id: 'guides-card',
    props: {
      href: '#guides',
      title: 'Guides from $12',
      detail: 'Thirteen short guides on branding.',
      opens: guidesSheet,
    },
  },
  {
    id: 'call',
    props: {
      text: '**Book a free call.** Fifteen minutes to talk about your brand.',
      actions: [{ label: 'Book now', href: '#book', opens: { as: 'popup' } }],
    },
  },
  {
    id: 'guide-1',
    props: {
      href: 'https://example.com/guides/naming',
      title: 'Naming your brand',
      overlay: 'guides',
    },
  },
  {
    id: 'guide-2',
    props: {
      href: 'https://example.com/guides/colour',
      title: 'Choosing colours',
      overlay: 'guides',
    },
  },
  {
    id: 'book',
    props: {
      text: 'Pick a time on my calendar, and I’ll send a link the day before.',
      overlay: 'book',
    },
  },
];

const meta = {
  title: 'System/Overlays',
  render: () => {
    const overlays = pageOverlays(BLOCKS);
    const inOverlay = (name: string) =>
      BLOCKS.filter((block) => block.props.overlay === name.slice(1));
    return (
      <SitePage>
        <LinkCard {...(BLOCKS[0].props as unknown as LinkCardProps)} />
        <TextBlock {...(BLOCKS[1].props as unknown as TextBlockProps)} />
        {overlays.map((overlay) => (
          <SiteOverlay key={overlay.id} overlay={overlay}>
            {inOverlay(overlay.target).map((block) =>
              'href' in block.props ? (
                <LinkCard
                  key={block.id}
                  {...(block.props as unknown as LinkCardProps)}
                />
              ) : (
                <TextBlock
                  key={block.id}
                  {...(block.props as unknown as TextBlockProps)}
                />
              )
            )}
          </SiteOverlay>
        ))}
      </SitePage>
    );
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const dialogs = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLDialogElement>('dialog[data-overlay-kind]'),
];

/**
 * The card opens a sheet, a modal; closed, focus goes back to the card.
 * Escape is a real key press, so it's tested in e2e/overlay-browser.spec.ts.
 */
export const SheetFromACard: Story = {
  play: async ({ canvasElement }) => {
    const [sheet, popup] = dialogs(canvasElement);
    await expect(sheet.dataset.overlayKind).toBe('sheet');
    await expect(popup.dataset.overlayKind).toBe('popup');
    await expect(sheet.open).toBe(false);
    const card = canvasElement.querySelector<HTMLButtonElement>(
      'button[data-opens="sheet"]'
    )!;
    await expect(card.textContent).toContain('Guides from $12');
    await userEvent.click(card);
    await waitFor(() => expect(sheet.open).toBe(true));
    // Named by its heading, described by the line under it.
    await expect(sheet).toHaveAccessibleName('Pick your guide');
    await expect(sheet).toHaveAccessibleDescription(
      'Each one is a PDF you keep.'
    );
    // A modal: the page behind can't be reached, and focus is inside.
    await expect(sheet.matches(':modal')).toBe(true);
    await expect(sheet.contains(document.activeElement)).toBe(true);
    await expect(sheet.textContent).toContain('Naming your brand');
    sheet.requestClose();
    await waitFor(() => expect(sheet.open).toBe(false));
    await expect(document.activeElement).toBe(card);
  },
};

/** A card's own button (C2) opens a pop-up; its close button closes it. */
export const PopupFromACardButton: Story = {
  play: async ({ canvasElement }) => {
    const [, popup] = dialogs(canvasElement);
    const button = canvasElement.querySelector<HTMLButtonElement>(
      '[data-card-actions] button[data-opens="popup"]'
    )!;
    await expect(button.textContent).toBe('Book now');
    await expect(button.getAttribute('aria-haspopup')).toBe('dialog');
    await userEvent.click(button);
    await waitFor(() => expect(popup.open).toBe(true));
    // No heading of its own: it takes the button's words.
    await expect(popup).toHaveAccessibleName('Book now');
    await expect(popup.textContent).toContain('Pick a time');
    const close = popup.querySelector<HTMLButtonElement>(
      'button[data-action="overlay_close"]'
    )!;
    await expect(close).toHaveAccessibleName('Close');
    await userEvent.click(close);
    await waitFor(() => expect(popup.open).toBe(false));
    await expect(document.activeElement).toBe(button);
  },
};

/** While it's open, the page behind can't take focus: it stays in the sheet. */
export const FocusStaysInside: Story = {
  play: async ({ canvasElement }) => {
    const [sheet] = dialogs(canvasElement);
    const card = canvasElement.querySelector<HTMLButtonElement>(
      'button[data-opens="sheet"]'
    )!;
    await userEvent.click(card);
    await waitFor(() => expect(sheet.open).toBe(true));
    await userEvent.tab();
    await expect(sheet.contains(document.activeElement)).toBe(true);
    // Everything outside a modal dialog is inert.
    card.focus();
    await expect(sheet.contains(document.activeElement)).toBe(true);
    await expect(card.matches(':focus')).toBe(false);
    sheet.requestClose();
    await waitFor(() => expect(sheet.open).toBe(false));
  },
};

const trailer = {
  href: '#trailer',
  title: 'Watch the trailer',
  opens: { as: 'sheet', title: 'The trailer' } satisfies LinkOpens,
};

/**
 * A video in a sheet (ui#364) plays in the page with no script: the player
 * is in the page's HTML, but a closed sheet isn't drawn, so nothing loads
 * from YouTube until the visitor opens it. Closing it doesn't stop the video
 * (see PlayFrame). Loading and closing are tested in e2e/player-sheet-browser.spec.ts, away
 * from the real YouTube.
 */
export const PlayerInASheet: Story = {
  render: () => {
    const [sheet] = pageOverlays([{ props: trailer }]);
    return (
      <SitePage>
        <LinkCard {...trailer} />
        <SiteOverlay overlay={sheet}>
          <YouTubeVideo
            video="https://www.youtube.com/watch?v=M7lc1UVf-VE"
            title="How tea came to India"
            poster={null}
          />
        </SiteOverlay>
      </SitePage>
    );
  },
  play: async ({ canvasElement }) => {
    const [sheet] = dialogs(canvasElement);
    await expect(sheet.open).toBe(false);
    const player = sheet.querySelector('object')!;
    await expect(player.getAttribute('data')).toContain(
      'https://www.youtube-nocookie.com/embed/M7lc1UVf-VE'
    );
    await expect(player).toHaveAccessibleName('How tea came to India');
    // Closed, it isn't drawn, so it hasn't loaded.
    await expect(player.getBoundingClientRect().width).toBe(0);
    await expect(sheet.querySelector('iframe')).toBeNull();
    // A link to the video on YouTube is inside, for a browser that can't load it.
    await expect(player.querySelector('a')?.getAttribute('href')).toBe(
      'https://www.youtube.com/watch?v=M7lc1UVf-VE'
    );
  },
};

/**
 * Slide in and out (ui#320): the page's `sheetMotion` slides the sheet down
 * as it closes, with no script. Left out, a sheet goes at once, as before;
 * `none` keeps it still. Always still for visitors who ask for less motion.
 */
export const SlidesInAndOut: Story = {
  render: () => {
    const card = {
      href: '#motion-guides',
      title: 'Guides from $12',
      opens: { as: 'sheet' as const, title: 'Pick your guide' },
    };
    const [sheet] = pageOverlays([{ props: card }]);
    return (
      <CreatorTheme theme={{ sheetMotion: 'in-out' }}>
        <LinkCard {...card} />
        <SiteOverlay overlay={sheet}>
          <TextBlock text="Thirteen short guides on where things began." />
        </SiteOverlay>
      </CreatorTheme>
    );
  },
  play: async ({ canvasElement }) => {
    const [sheet] = dialogs(canvasElement);
    const card = canvasElement.querySelector<HTMLButtonElement>(
      'button[data-opens="sheet"]'
    )!;
    // The story's own page frame: it sits inside the gallery's.
    await expect(
      card.closest('[data-site]')?.getAttribute('data-overlay-motion')
    ).toBe('in-out');
    await userEvent.click(card);
    await waitFor(() => expect(sheet.open).toBe(true));
    sheet.requestClose();
    await waitFor(() => expect(sheet.open).toBe(false));
    // Closed, and gone once it has slid away.
    await waitFor(() => expect(getComputedStyle(sheet).display).toBe('none'));
    await expect(document.activeElement).toBe(card);
  },
};
