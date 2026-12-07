import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import {
  SiteGrid,
  SiteImage,
  TextBlock,
  blockGridSize,
  type PageLayouts,
  type SiteGridBlock,
} from '../src';
import { onScreen } from './screens';

/*
 * A picture that fills its tile (ui#250): with `fill`, a picture beside a
 * taller section grows to the row's height, cropped from the middle, so the
 * row ends level. Alone in its row it keeps its shape.
 */

const picture = (fill: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="${fill}"/><circle cx="200" cy="200" r="120" fill="#ffffff" fill-opacity="0.35"/></svg>`
  )}`;

const LONG = [
  '**How it works**',
  '- **Paste a link or upload.** Any long video you already have.',
  '- **It finds the hooks.** A score on every clip, best first.',
  '- **It edits.** Captions, cutaways and the speaker kept in frame.',
  '- **It posts.** To every feed you use, on the days you pick.',
  'Most people are set up in an afternoon and never open an editor again.',
].join('\n\n');

function blocks(fill: boolean): SiteGridBlock[] {
  const image = { kind: 'media', size: blockGridSize('site-image') } as const;
  const text = (id: string): SiteGridBlock => ({
    id,
    kind: 'text',
    children: <TextBlock text={LONG} tone="surface" />,
  });
  return [
    {
      id: 'plain',
      ...image,
      children: (
        <SiteImage
          src={picture('#9a3412')}
          alt="A glass of chai"
          ratio="wide"
          fill={fill}
        />
      ),
    },
    text('text-1'),
    {
      id: 'linked',
      ...image,
      children: (
        <SiteImage
          src={picture('#1e3a8a')}
          alt="A handloom"
          ratio="wide"
          caption="The loom"
          captionStyle="chip"
          href="https://example.com/loom"
          fill={fill}
        />
      ),
    },
    text('text-2'),
    {
      id: 'captioned',
      ...image,
      children: (
        <SiteImage
          src={picture('#166534')}
          alt="A paper kite"
          ratio="wide"
          caption="Kites over the old city"
          fill={fill}
        />
      ),
    },
    text('text-3'),
    {
      id: 'alone',
      ...image,
      children: (
        <SiteImage
          src={picture('#6b21a8')}
          alt="A clay lamp"
          ratio="square"
          fill={fill}
        />
      ),
    },
  ];
}

const pair = (image: string, text: string, y: number) => [
  { i: image, x: 0, y, w: 3, h: 4 },
  { i: text, x: 3, y, w: 7, h: 4 },
];

const LAYOUTS: PageLayouts = {
  desktop: [
    ...pair('plain', 'text-1', 0),
    ...pair('linked', 'text-2', 4),
    ...pair('captioned', 'text-3', 8),
    { i: 'alone', x: 0, y: 12, w: 4, h: 4 },
  ],
};

function FillPage({ fill }: { fill: boolean }) {
  return <SiteGrid as="main" blocks={blocks(fill)} layouts={LAYOUTS} />;
}

const meta = {
  title: 'Pages/Grid page/Pictures that fill their tile',
  component: FillPage,
  parameters: { layout: 'fullscreen', frame: 'wide' },
} satisfies Meta<typeof FillPage>;

export default meta;
type Story = StoryObj<typeof meta>;

const tile = (root: HTMLElement, id: string) => {
  const element = root.querySelector<HTMLElement>(`[data-grid-block="${id}"]`);
  if (!element) throw new Error(`No block ${id}`);
  return element;
};
const bottomOf = (element: Element) =>
  Math.round(element.getBoundingClientRect().bottom);

/** Each picture ends level with the taller text card beside it. */
export const Filled: Story = {
  args: { fill: true },
  globals: { theme: 'dark', ...onScreen('desktop') },
  play: async ({ canvasElement }) => {
    for (const [image, text] of [
      ['plain', 'text-1'],
      ['linked', 'text-2'],
    ] as const) {
      const img = tile(canvasElement, image).querySelector('img')!;
      const card = tile(canvasElement, text).firstElementChild!;
      await expect(bottomOf(img)).toBe(bottomOf(card));
      // Taller than its 21 by 9 shape now, and still covering, not squashed.
      const box = img.getBoundingClientRect();
      await expect(box.height).toBeGreaterThan((box.width * 9) / 21 + 8);
      await expect(getComputedStyle(img).objectFit).toBe('cover');
    }
    // A caption under the picture stays under it; the figure ends level.
    const captioned = tile(canvasElement, 'captioned');
    const figure = captioned.querySelector('figure')!;
    const caption = captioned.querySelector('figcaption')!;
    await expect(bottomOf(figure)).toBe(
      bottomOf(tile(canvasElement, 'text-3').firstElementChild!)
    );
    await expect(bottomOf(caption)).toBeLessThanOrEqual(bottomOf(figure));
    await expect(
      captioned.querySelector('img')!.getBoundingClientRect().bottom
    ).toBeLessThanOrEqual(caption.getBoundingClientRect().top + 1);
    // Alone in its row, it keeps its square.
    const alone = tile(canvasElement, 'alone')
      .querySelector('img')!
      .getBoundingClientRect();
    await expect(Math.round(alone.height)).toBe(Math.round(alone.width));
  },
};

/** Without `fill`, as before: each picture keeps its shape and leaves a gap. */
export const NotFilled: Story = {
  args: { fill: false },
  globals: { theme: 'dark', ...onScreen('desktop') },
  play: async ({ canvasElement }) => {
    const img = tile(canvasElement, 'plain')
      .querySelector('img')!
      .getBoundingClientRect();
    await expect(Math.round(img.height)).toBe(Math.round((img.width * 9) / 21));
  },
};
