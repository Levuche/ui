import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, userEvent, waitFor } from 'storybook/test';
import {
  AudioPlayer,
  BeforeAfter,
  BLOCKS,
  Countdown,
  DiscountCode,
  ImageCarousel,
  LocalTime,
  LockedLink,
  LogoStrip,
  NewsletterBand,
  noScriptProblems,
  PricingTable,
  TextStrip,
  VideoTile,
  YouTubeVideo,
} from '../src';
import type { BlockInfo } from '../src/system/registry';

/*
 * A live creator page runs no script (ui#149). These stories draw sections
 * the way such a page does: as plain HTML that never wakes up. What you see
 * here is what a visitor sees there.
 */

/** Draws `children` as HTML only, with no script behind it. */
function AsLivePage({ children }: { children: ReactElement }) {
  return (
    <div
      data-live-page=""
      // The HTML is ours: a block drawn to a string a moment ago.
      dangerouslySetInnerHTML={{ __html: renderToStaticMarkup(children) }}
    />
  );
}

const meta = {
  title: 'Pages/With no script',
  parameters: { layout: 'padded' },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** A countdown shows the date and time it ends, not numbers that can't move. */
export const CountdownEnds: Story = {
  render: () => (
    <AsLivePage>
      <Countdown to="2026-12-31T18:00:00+05:30" title="The sale ends" />
    </AsLivePage>
  ),
  play: async ({ canvasElement }) => {
    const time = canvasElement.querySelector('time')!;
    await expect(time.textContent).toBe(
      'December 31, 2026 at 6:00 PM GMT+5:30'
    );
    await expect(time.getAttribute('datetime')).toBe(
      '2026-12-31T12:30:00.000Z'
    );
    await expect(canvasElement.querySelector('[role="timer"]')).toBeNull();
  },
};

/** A discount code is the code to select; the Copy button stays out of sight. */
export const DiscountCodeToSelect: Story = {
  render: () => (
    <AsLivePage>
      <DiscountCode code="ORIGINS10" detail="10% off the reel pack" />
    </AsLivePage>
  ),
  play: async ({ canvasElement }) => {
    const button = canvasElement.querySelector('button')!;
    await expect(button).not.toBeVisible();
    const code = canvasElement.querySelector('code')!;
    await expect(code).toBeVisible();
    await expect(getComputedStyle(code).userSelect).toBe('all');
    await expect(
      noScriptProblems(
        canvasElement.querySelector('[data-live-page]')!.innerHTML
      )
    ).toEqual([]);
  },
};

/** A plain picture in one colour with a word on it, for the stories. */
const picture = (fill: string, word: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><rect width="320" height="180" fill="${fill}"/><text x="160" y="100" font-family="sans-serif" font-size="28" text-anchor="middle" fill="#fff">${word}</text></svg>`
  )}`;

/** Nothing on the drawn page would do nothing when pressed. */
const expectNothingDead = async (canvasElement: HTMLElement) =>
  expect(
    noScriptProblems(canvasElement.querySelector('[data-live-page]')!.innerHTML)
  ).toEqual([]);

/** A video plays on the browser's own player; its play button stays hidden. */
export const VideoOnTheBrowsersPlayer: Story = {
  render: () => (
    <AsLivePage>
      <VideoTile
        src="/videos/pouring-chai.mp4"
        title="Pouring chai"
        poster={picture('#0f766e', 'Chai')}
        caption="How I pour it"
      />
    </AsLivePage>
  ),
  play: async ({ canvasElement }) => {
    const video = canvasElement.querySelector('video')!;
    await expect(video.controls).toBe(true);
    await expect(video.autoplay).toBe(false);
    await expect(canvasElement.querySelector('button')).not.toBeVisible();
    await expectNothingDead(canvasElement);
  },
};

/** A track plays on the browser's own player, and nothing loads before. */
export const TrackOnTheBrowsersPlayer: Story = {
  render: () => (
    <AsLivePage>
      <AudioPlayer
        src="/audio/monsoon.mp3"
        title="Monsoon"
        detail="Asha Rao"
        transcriptHref="/monsoon-words"
      />
    </AsLivePage>
  ),
  play: async ({ canvasElement }) => {
    const audio = canvasElement.querySelector('audio')!;
    await expect(audio.controls).toBe(true);
    await expect(audio.preload).toBe('none');
    await expect(audio).toBeVisible();
    await expect(canvasElement.querySelector('button')).not.toBeVisible();
    await expect(canvasElement.querySelector('input')).toBeNull();
    await expectNothingDead(canvasElement);
  },
};

/** A carousel is a row to scroll: every slide and its button can be reached. */
export const CarouselScrollsByHand: Story = {
  render: () => (
    <AsLivePage>
      <ImageCarousel
        title="Where tea comes from"
        autoplay={4}
        counter
        slides={[
          { src: picture('#9a3412', 'Assam'), alt: 'Assam' },
          {
            src: picture('#0f766e', 'Nilgiri'),
            alt: 'Nilgiri',
            button: { label: 'Shop the tea', href: 'https://example.com/tea' },
          },
          { src: picture('#1d4ed8', 'Darjeeling'), alt: 'Darjeeling' },
        ]}
      />
    </AsLivePage>
  ),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll('button')).toHaveLength(0);
    await expect(canvasElement.querySelectorAll('[inert]')).toHaveLength(0);
    const track = canvasElement.querySelector<HTMLElement>('[id$="-track"]')!;
    await expect(track.scrollWidth).toBeGreaterThan(track.clientWidth * 2);
    // Scrolled to by hand, the second slide's button is a link to press.
    track.scrollTo({ left: track.clientWidth });
    const link = canvasElement.querySelector<HTMLAnchorElement>(
      'a[href="https://example.com/tea"]'
    )!;
    await waitFor(() => expect(link).toBeVisible());
    await expectNothingDead(canvasElement);
  },
};

/** Before and after stand side by side, each under its name. */
export const BeforeAndAfterSideBySide: Story = {
  render: () => (
    <AsLivePage>
      <BeforeAfter
        before={{
          src: picture('#6b7280', 'Before'),
          alt: 'The kitchen before',
        }}
        after={{ src: picture('#c2410c', 'After'), alt: 'The kitchen after' }}
        caption="Kitchen refresh, two weekends"
      />
    </AsLivePage>
  ),
  play: async ({ canvasElement }) => {
    const [before, after] = Array.from(canvasElement.querySelectorAll('img'));
    await expect(before).toHaveAttribute('alt', 'The kitchen before');
    await expect(after).toHaveAttribute('alt', 'The kitchen after');
    // Beside each other, not one over the other.
    await expect(after!.getBoundingClientRect().left).toBeGreaterThan(
      before!.getBoundingClientRect().right - 1
    );
    await expect(canvasElement.querySelector('input')).toBeNull();
    await expectNothingDead(canvasElement);
  },
};

/** The row's own motion, or none when nothing moves. */
const motionOf = (root: HTMLElement, block: string) =>
  root
    .querySelector<HTMLElement>(`[data-block="${block}"] ul`)
    ?.getAnimations()[0];

/**
 * Words and logos that keep moving, on a page with no script: no pause
 * button or tick box (ui#482), and they keep moving.
 */
export const MovingStripsKeepMoving: Story = {
  render: () => (
    <AsLivePage>
      <div className="flex flex-col gap-6">
        <TextStrip items={['Slow mornings', 'Small batches', 'Real spice']} />
        <LogoStrip
          title="As seen in"
          mode="scroll"
          logos={[
            { src: picture('#111827', 'Acme'), alt: 'Acme' },
            { src: picture('#7c2d12', 'Birch'), alt: 'Birch' },
            { src: picture('#1e3a8a', 'Cobalt'), alt: 'Cobalt' },
          ]}
        />
      </div>
    </AsLivePage>
  ),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll('button')).toHaveLength(0);
    await expect(
      canvasElement.querySelectorAll('input[type="checkbox"]')
    ).toHaveLength(0);
    for (const block of ['text-strip', 'logo-strip']) {
      const motion = motionOf(canvasElement, block);
      // Nothing moves for visitors who ask for less motion.
      if (!motion) continue;
      await expect(motion.playState).toBe('running');
    }
    await expectNothingDead(canvasElement);
  },
};

/** A newsletter tile opens its form under the button, in the page. */
export const NewsletterTileOpensInThePage: Story = {
  render: () => (
    <AsLivePage>
      <NewsletterBand
        title="Letters from the kitchen"
        detail="One email a month."
        display="tile"
        action="?form=b1"
      />
    </AsLivePage>
  ),
  play: async ({ canvasElement }) => {
    const email = canvasElement.querySelector<HTMLInputElement>(
      'input[name="email"]'
    )!;
    await expect(email).not.toBeVisible();
    await userEvent.click(canvasElement.querySelector('summary')!);
    await expect(email).toBeVisible();
    const form = email.closest('form')!;
    await expect(form.method).toBe('post');
    await expect(form.getAttribute('action')).toBe('?form=b1');
    await expectNothingDead(canvasElement);
  },
};

/**
 * Another site's player plays in place (ui#495): the cover is the summary of
 * a `<details>`, and the press that opens it puts the player where the cover
 * was. Nothing loads from the other site before the press.
 */
export const PlayerPlaysInPlace: Story = {
  render: () => (
    <AsLivePage>
      <YouTubeVideo
        video="https://www.youtube.com/watch?v=M7lc1UVf-VE"
        title="How tea came to India"
        poster={picture('#0f766e', 'Tea')}
      />
    </AsLivePage>
  ),
  play: async ({ canvasElement }) => {
    const frame = canvasElement.querySelector<HTMLDetailsElement>(
      'details[data-player="in-place"]'
    )!;
    const cover = frame.querySelector('summary')!;
    const player = frame.querySelector('object')!;
    await expect(frame.open).toBe(false);
    await expect(cover).toBeVisible();
    await expect(cover.getAttribute('aria-label')).toBe(
      'Play: How tea came to India'
    );
    await expect(player).not.toBeVisible();
    await expect(canvasElement.querySelector('iframe')).toBeNull();
    await expectNothingDead(canvasElement);
    const before = frame.getBoundingClientRect();
    await userEvent.click(cover);
    await expect(frame.open).toBe(true);
    await waitFor(() => expect(player).toBeVisible());
    await expect(cover).not.toBeVisible();
    await expect(player.data).toContain(
      'https://www.youtube-nocookie.com/embed/M7lc1UVf-VE'
    );
    // The player has the cover's place: the frame didn't change size.
    const after = frame.getBoundingClientRect();
    await expect(Math.round(after.height)).toBe(Math.round(before.height));
    await expect(Math.round(player.getBoundingClientRect().width)).toBe(
      Math.round(after.width)
    );
  },
};

/** An age check opens under its button, and "Yes" is the link itself. */
export const AgeCheckOpensInThePage: Story = {
  render: () => (
    <AsLivePage>
      <LockedLink
        label="The tasting notes"
        mode="age"
        minAge={21}
        href="https://example.com/notes"
      />
    </AsLivePage>
  ),
  play: async ({ canvasElement }) => {
    const link = canvasElement.querySelector<HTMLAnchorElement>('a')!;
    await expect(link).not.toBeVisible();
    await userEvent.click(canvasElement.querySelector('summary')!);
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', 'https://example.com/notes');
    await expect(canvasElement.querySelector('dialog')).toBeNull();
    await expectNothingDead(canvasElement);
  },
};

/** A code is posted to the app, which checks it; the link is never in the page. */
export const CodePostsToTheApp: Story = {
  render: () => (
    <AsLivePage>
      <LockedLink
        label="Early access: the reel pack"
        mode="code"
        unlockAction="?unlock=b1"
        unlockFailed
      />
    </AsLivePage>
  ),
  play: async ({ canvasElement }) => {
    // Sent back with a wrong code: the box is open, with the words for it.
    const code =
      canvasElement.querySelector<HTMLInputElement>('input[name="code"]')!;
    await expect(code).toBeVisible();
    await expect(code.closest('form')!.getAttribute('action')).toBe(
      '?unlock=b1'
    );
    await expect(canvasElement.textContent).toContain('That code didn’t work');
    await expectNothingDead(canvasElement);
  },
};

/** A clock with no script shows the place, never dashes. */
export const LocalTimeShowsThePlace: Story = {
  render: () => (
    <AsLivePage>
      <LocalTime city="mumbai" />
    </AsLivePage>
  ),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.textContent).toContain('Mumbai');
    await expect(canvasElement.textContent).not.toContain('--:--');
    await expectNothingDead(canvasElement);
  },
};

/**
 * The pricing table's Monthly and Yearly switch is two radios CSS reads:
 * both periods are in the page and the one picked shows, price, lines and
 * buy link together (ui#199).
 */
export const PricingSwitchesWithNoScript: Story = {
  render: () => (
    <AsLivePage>
      <PricingTable
        plans={[
          {
            name: 'Member',
            price: '₹299',
            yearlyPrice: '₹2,999',
            perks: ['Every recipe'],
            href: '/join/month',
            yearlyHref: '/join/year',
            trialLine: 'Free for 7 days',
          },
          {
            name: 'Patron',
            price: '₹999',
            perks: ['Everything'],
            href: '/join/patron',
          },
        ]}
      />
    </AsLivePage>
  ),
  play: async ({ canvasElement }) => {
    const shownLinks = () =>
      [...canvasElement.querySelectorAll<HTMLAnchorElement>('a')]
        .filter((link) => link.checkVisibility())
        .map((link) => link.getAttribute('href'));
    const trial = [...canvasElement.querySelectorAll('p')].find(
      (p) => p.textContent === 'Free for 7 days'
    )!;
    await expect(shownLinks()).toEqual(['/join/month', '/join/patron']);
    await expect(trial).toBeVisible();
    const yearly = canvasElement.querySelector<HTMLInputElement>(
      'input[value="yearly"]'
    )!;
    await userEvent.click(yearly);
    await waitFor(() =>
      expect(shownLinks()).toEqual(['/join/year', '/join/patron'])
    );
    await expect(trial).not.toBeVisible();
    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() =>
      expect(shownLinks()).toEqual(['/join/month', '/join/patron'])
    );
    await expectNothingDead(canvasElement);
  },
};

const WAITING: readonly BlockInfo[] = (BLOCKS as readonly BlockInfo[]).filter(
  (block) => block.needsScript
);

/** The sections an app keeps off live pages for now, and why. */
export const StillNeedAScript: Story = {
  render: () => (
    <table className="text-site-text w-full border-collapse text-start text-sm">
      <caption className="mb-2 text-start font-semibold">
        Sections that need a script ({WAITING.length})
      </caption>
      <thead>
        <tr>
          <th
            scope="col"
            className="border-site-border border-b p-2 text-start"
          >
            Section
          </th>
          <th
            scope="col"
            className="border-site-border border-b p-2 text-start"
          >
            What stays dead with no script
          </th>
        </tr>
      </thead>
      <tbody>
        {WAITING.map((block) => (
          <tr key={block.id}>
            <th
              scope="row"
              className="border-site-border border-b p-2 text-start align-top font-medium"
            >
              {block.id}
            </th>
            <td className="border-site-border border-b p-2">
              {block.needsScript}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  ),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll('tbody tr')).toHaveLength(
      WAITING.length
    );
    await expect(WAITING.length).toBeGreaterThan(0);
  },
};
