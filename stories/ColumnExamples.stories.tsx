import type { Meta, StoryObj } from '@storybook/react-vite';
import { createElement } from 'react';
import { expect } from 'storybook/test';
import {
  COLUMN_EXAMPLES,
  CreatorTheme,
  PreviewMode,
  SiteGrid,
  blockGridSize,
  blockInfo,
  examplePicturesFrom,
  exampleTheme,
  type Example,
  type PageLayouts,
} from '../src';
import { blockComponent } from './block-samples';
import { SCREENS, onScreen, type ScreenName } from './screens';

/*
 * The example pages in columns (COLUMN_EXAMPLES): two equal columns, three
 * columns of different widths, five small tiles across, a wide column
 * beside a narrow one, and a mixed grid. Each is drawn as levuche.com and a
 * copied page draw it, on the grid with even rows and its own arrangement
 * for each screen, with levuche.com's illustrations.
 */

const ALL: Example[] = Object.values(COLUMN_EXAMPLES).flat();

function ColumnExample({ example }: { example: Example }) {
  const blocks = examplePicturesFrom(example.blocks, 'https://levuche.com');
  const layouts: PageLayouts = {
    phone: example.grid!.phone.map((at, index) => ({ i: `s${index}`, ...at })),
    tablet: example.grid!.tablet.map((at, index) => ({
      i: `s${index}`,
      ...at,
    })),
    desktop: example.grid!.desktop.map((at, index) => ({
      i: `s${index}`,
      ...at,
    })),
  };
  return (
    <CreatorTheme
      theme={exampleTheme(example)}
      data-testid="example"
      className="min-h-dvh px-4 py-6 sm:px-6 sm:py-10"
    >
      <PreviewMode>
        <SiteGrid
          as="main"
          rows="even"
          layouts={layouts}
          blocks={blocks.map((block, index) => {
            const info = blockInfo(block.type)!;
            const component = blockComponent(info);
            return {
              id: `s${index}`,
              kind: info.kind,
              size: blockGridSize(block.type, block.props),
              children: component
                ? createElement(component, block.props)
                : null,
            };
          })}
        />
      </PreviewMode>
    </CreatorTheme>
  );
}

const meta = {
  title: 'Pages/Example pages in columns',
  component: ColumnExample,
  parameters: { layout: 'fullscreen', frame: 'wide' },
} satisfies Meta<typeof ColumnExample>;

export default meta;
type Story = StoryObj<typeof meta>;

type Box = { left: number; right: number; top: number; bottom: number };

/*
 * On its screen: nothing scrolls sideways, no two sections cover each
 * other, the profile's name is the page's heading, and each section's
 * columns are the ones its arrangement gives it.
 */
async function expectDrawn(
  root: HTMLElement,
  example: Example,
  screen: ScreenName,
  arrangement: 'phone' | 'tablet' | 'desktop'
) {
  await expect(window.innerWidth).toBe(
    Number.parseInt(SCREENS[screen].styles.width, 10)
  );
  const page = document.documentElement;
  await expect(page.scrollWidth).toBeLessThanOrEqual(page.clientWidth);
  const cells = example.blocks.map((_, index) => {
    const cell = root.querySelector(`[data-grid-block="s${index}"]`);
    if (!cell) throw new Error(`No section ${index}`);
    return cell.getBoundingClientRect() as Box;
  });
  const covered: string[] = [];
  cells.forEach((a, index) => {
    cells.slice(index + 1).forEach((b, after) => {
      const across = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const down = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (across > 1 && down > 1)
        covered.push(`${index} and ${index + after + 1}`);
    });
  });
  await expect(covered).toEqual([]);
  const [heading] = [...root.querySelectorAll('h1')];
  await expect(heading).toHaveTextContent(example.name);
  // Sections side by side in the arrangement sit side by side on the page.
  const places = example.grid![arrangement];
  const gridElement = root.querySelector<HTMLElement>('[data-site-grid]')!;
  const grid = gridElement.getBoundingClientRect();
  const gap = Number.parseFloat(getComputedStyle(gridElement).columnGap) || 0;
  const column = (grid.width + gap) / 10;
  places.forEach((at, index) => {
    const left = grid.left + at.x * column;
    if (Math.abs(cells[index].left - left) > 2) {
      throw new Error(
        `Section ${index} starts at ${Math.round(cells[index].left)}, not ${Math.round(left)}`
      );
    }
  });
}

const story = (
  slug: string,
  screen: ScreenName,
  arrangement: 'phone' | 'tablet' | 'desktop',
  theme: 'light' | 'dark' = 'light'
): Story => {
  const example = ALL.find((one) => one.slug === slug)!;
  return {
    name: `${example.name} on a ${arrangement === 'desktop' ? 'computer' : arrangement}`,
    args: { example },
    globals: { theme, ...onScreen(screen) },
    play: async ({ canvasElement }) => {
      await expectDrawn(canvasElement, example, screen, arrangement);
    },
  };
};

export const TwoColumnsOnComputer = story(
  'lantern-letters',
  'desktop',
  'desktop'
);
export const TwoColumnsOnTablet = story('lantern-letters', 'tablet', 'tablet');
export const TwoColumnsOnPhone = story('lantern-letters', 'phone', 'phone');
export const ThreeColumnsOnComputer = story(
  'basil-and-brass',
  'desktop',
  'desktop'
);
export const ThreeColumnsOnTablet = story(
  'basil-and-brass',
  'tablet',
  'tablet'
);
export const ThreeColumnsOnPhone = story('basil-and-brass', 'phone', 'phone');
export const FiveAcrossOnComputer = story('quarry-press', 'desktop', 'desktop');
export const FiveAcrossOnTablet = story('quarry-press', 'tablet', 'tablet');
export const FiveAcrossOnPhone = story('quarry-press', 'phone', 'phone');
export const WideAndNarrowOnComputer = story(
  'clearwater-coaching',
  'desktop',
  'desktop'
);
export const WideAndNarrowOnTablet = story(
  'clearwater-coaching',
  'tablet',
  'tablet'
);
export const WideAndNarrowOnPhone = story(
  'clearwater-coaching',
  'phone',
  'phone'
);
export const MixedOnComputer = story(
  'night-tram-sound',
  'desktop',
  'desktop',
  'dark'
);
export const MixedOnTablet = story(
  'night-tram-sound',
  'tablet',
  'tablet',
  'dark'
);
export const MixedOnPhone = story('night-tram-sound', 'phone', 'phone', 'dark');
