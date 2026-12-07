import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import {
  ActionCard,
  FeaturedLink,
  LinkCard,
  LinkList,
  SiteImage,
  TopPicks,
} from '../src';

/*
 * Paid and affiliate links (ui#156): a link a creator earns from shows
 * visitors a small label beside its words, "Ad" or "Affiliate", in the
 * page's language. Advertising rules ask for it where the link is;
 * rel="sponsored" alone is only read by search engines. A creator who
 * already says so beside the link can hide the label.
 */

/** A plain picture in one colour, for the stories. */
const picture = (fill: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240"><rect width="400" height="240" fill="${fill}"/></svg>`
  )}`;

const meta = {
  title: 'System/Paid links',
  component: LinkList,
  args: {
    links: [
      { label: 'The camera I use', href: 'https://example.com/camera' },
      { label: 'My newsletter', href: 'https://example.com/news' },
    ],
  },
} satisfies Meta<typeof LinkList>;

export default meta;
type Story = StoryObj<typeof meta>;

const labels = (root: HTMLElement) =>
  [...root.querySelectorAll<HTMLElement>('[data-paid-link]')].map(
    (label) => label.textContent
  );

/** One paid link in a list: it alone is labelled, and read with its words. */
export const Ad: Story = {
  args: {
    links: [
      {
        label: 'The camera I use',
        href: 'https://example.com/camera',
        sponsored: true,
      },
      { label: 'My newsletter', href: 'https://example.com/news' },
    ],
  },
  play: async ({ canvasElement }) => {
    await expect(labels(canvasElement)).toEqual(['Ad']);
    const label = canvasElement.querySelector<HTMLElement>('[data-paid-link]')!;
    const link = label.closest('a')!;
    await expect(link.getAttribute('rel')).toMatch(/sponsored/);
    // Seen, not only read out: it takes room on the row.
    await expect(label.getBoundingClientRect().width).toBeGreaterThan(10);
    await expect(getComputedStyle(label).visibility).toBe('visible');
  },
};

/** The same link labelled "Affiliate". */
export const Affiliate: Story = {
  args: {
    links: [
      {
        label: 'The camera I use',
        href: 'https://example.com/camera',
        sponsored: 'affiliate',
      },
    ],
  },
  play: async ({ canvasElement }) => {
    await expect(labels(canvasElement)).toEqual(['Affiliate']);
  },
};

/** A creator who says so beside the link hides the label; rel stays. */
export const NoLabel: Story = {
  args: {
    links: [
      {
        label: 'The camera I use (affiliate link)',
        href: 'https://example.com/camera',
        sponsored: 'hidden',
      },
    ],
  },
  play: async ({ canvasElement }) => {
    await expect(labels(canvasElement)).toEqual([]);
    await expect(canvasElement.querySelector('a')!.getAttribute('rel')).toMatch(
      /sponsored/
    );
  },
};

/** Cards, a picture, buttons and top picks, each with a paid link. */
export const EverySection: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <LinkCard
        href="https://example.com/mic"
        title="The mic I record with"
        detail="Clear sound for under $100"
        sponsored
      />
      <FeaturedLink
        href="https://example.com/course"
        title="The editing course I took"
        sponsored="affiliate"
      />
      <ActionCard
        title="Get 20% off the editor"
        detail="With my code at checkout"
        buttonLabel="Try it"
        href="https://example.com/editor"
        sponsored
      />
      <SiteImage
        src={picture('#7c5cff')}
        alt="A desk with a camera and a light"
        href="https://example.com/desk"
        sponsored
        actions={[
          {
            label: 'Shop the desk',
            href: 'https://example.com/desk',
            sponsored: 'affiliate',
          },
        ]}
      />
      <TopPicks
        title="What I use"
        picks={[
          {
            name: 'Tawa pan',
            href: 'https://example.com/tawa',
            affiliate: true,
          },
        ]}
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    // Top picks keep their own mark, so their link adds no second label.
    await expect(labels(canvasElement)).toEqual([
      'Ad',
      'Affiliate',
      'Ad',
      'Ad',
      'Affiliate',
    ]);
    for (const label of canvasElement.querySelectorAll<HTMLElement>(
      '[data-paid-link]'
    )) {
      const box = label.getBoundingClientRect();
      await expect(box.width).toBeGreaterThan(10);
      await expect(box.height).toBeGreaterThan(10);
    }
  },
};
