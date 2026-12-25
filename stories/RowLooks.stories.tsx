import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import {
  ActionCard,
  GlobeIcon,
  LinkList,
  type EdgeShape,
  type RowStyle,
} from '../src';
import { expectTapSize } from './expect-tap-size';
import { onScreen } from './screens';

/*
 * A link row's and a button's shadow, see-through or frosted fill (ui#365)
 * and shaped top and bottom edges (ui#366). Each is a setting of the row
 * style (`rowStyle`) or the button style (`buttonStyle`); left out, a
 * section draws as it did.
 */

const LINKS = [
  { label: 'My site', href: '/site', icon: <GlobeIcon /> },
  { label: 'Book a call', href: '/call', icon: <GlobeIcon /> },
  { label: 'Shop', href: '/shop', icon: <GlobeIcon /> },
];

/** White pills with a black line and a hard black shadow. */
const HARD: RowStyle = {
  fill: '#FFFFFF',
  line: '#000000',
  lineWidth: 2,
  radius: 32,
  shadowColor: '#000000',
  shadowX: 4,
  shadowY: 4,
};

/** A photo-like backdrop, so a see-through fill shows something. */
const PHOTO =
  'radial-gradient(circle at 20% 20%, #ff9a62 0, transparent 45%), radial-gradient(circle at 80% 70%, #5b5bd6 0, transparent 50%), linear-gradient(135deg, #1d1b2f, #3c2a4d)';

const meta = {
  title: 'System/Row and button looks',
  component: LinkList,
  args: { marker: 'arrow', links: LINKS },
} satisfies Meta<typeof LinkList>;

export default meta;
type Story = StoryObj<typeof meta>;

const firstRow = (root: HTMLElement) =>
  root.querySelector<HTMLElement>('a[data-variant="row"]')!;

/** A hard black shadow, down and right: it moves in as a row is pressed. */
export const HardShadow: Story = {
  args: { rowStyle: HARD },
  play: async ({ canvasElement }) => {
    const row = firstRow(canvasElement);
    await expect(getComputedStyle(row).boxShadow).toBe(
      'rgb(0, 0, 0) 4px 4px 0px 0px'
    );
    await expectTapSize(row, 'row');
  },
};

/** A soft, spread shadow in the brand colour. */
export const SoftShadow: Story = {
  args: {
    rowStyle: {
      fill: '#FFF8F1',
      radius: 16,
      shadowColor: '#7B2CBF',
      shadowOpacity: 35,
      shadowBlur: 24,
      shadowY: 10,
    },
  },
  play: async ({ canvasElement }) => {
    await expect(getComputedStyle(firstRow(canvasElement)).boxShadow).toMatch(
      /0px 10px 24px/
    );
  },
};

/** Frosted dark glass over a photo: the words keep the page's own colours. */
export const FrostedGlass: Story = {
  globals: { theme: 'dark' },
  args: { rowStyle: { fill: '#14121C', fillOpacity: 45, frost: 12 } },
  decorators: [
    (Story) => (
      <div style={{ background: PHOTO, padding: 24, borderRadius: 16 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const row = firstRow(canvasElement);
    await expect(getComputedStyle(row).backdropFilter).toContain('blur(12px)');
    await expect(
      row.closest('[data-row-style]')!.getAttribute('data-row-style')
    ).toBe('see-through frost');
  },
};

const SHAPES: EdgeShape[] = ['wavy', 'scalloped', 'zigzag', 'torn'];

/**
 * Each edge shape, with a line and a hard shadow that follow it. The rows
 * are as tall as plain ones, and their words and focus ring aren't cut.
 */
export const Edges: Story = {
  render: (args) => (
    <div style={{ display: 'grid', gap: 24 }}>
      {SHAPES.map((edge) => (
        <LinkList
          key={edge}
          {...args}
          label={`${edge} rows`}
          rowStyle={{ ...HARD, radius: 6, edge, edgeDepth: 7 }}
        />
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const rows = canvasElement.querySelectorAll<HTMLElement>(
      'a[data-variant="row"]'
    );
    await expect(rows.length).toBe(SHAPES.length * LINKS.length);
    for (const row of rows) {
      const before = getComputedStyle(row, '::before');
      await expect(before.maskImage || before.webkitMaskImage).toContain(
        'data:image/svg+xml'
      );
      // On the row: on the masked ::before the mask would cut it off (#560).
      await expect(getComputedStyle(row).filter).toContain('drop-shadow');
      await expect(before.filter).toBe('none');
      await expect(getComputedStyle(row).maskImage).toBe('none');
      await expectTapSize(row, 'row');
    }
    // The focus ring is the row's own, and nothing masks it.
    rows[0]!.focus();
    await expect(document.activeElement).toBe(rows[0]);
  },
};

/** The longest words on the narrowest phone, with torn edges and glass. */
export const SmallPhone: Story = {
  globals: onScreen('small'),
  args: {
    links: [
      {
        label: 'Antidisestablishmentarianismexplainedinonebreath',
        href: '/long',
        icon: <GlobeIcon />,
      },
      {
        label: 'Write to hello.longaddress@example-creator-studio.com',
        href: '/mail',
        icon: <GlobeIcon />,
      },
    ],
    rowStyle: {
      fill: '#FFFFFF',
      fillOpacity: 70,
      frost: 8,
      edge: 'torn',
      edgeDepth: 10,
      shadowColor: '#000000',
      shadowOpacity: 30,
      shadowBlur: 12,
      shadowY: 6,
    },
  },
  play: async ({ canvasElement }) => {
    const root = document.documentElement;
    await expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth);
    for (const row of canvasElement.querySelectorAll('a[data-variant="row"]'))
      await expectTapSize(row, 'row');
  },
};

/** Buttons take the same: a frosted button with a torn edge and a shadow. */
export const Buttons: Story = {
  globals: onScreen('tablet'),
  render: () => (
    <div style={{ background: PHOTO, padding: 24, borderRadius: 16 }}>
      <ActionCard
        title="Book a call"
        detail="Thirty minutes, on video."
        buttonLabel="Pick a time"
        href="/book"
        buttonStyle={{
          fill: '#FFFFFF',
          ink: '#14121C',
          fillOpacity: 85,
          frost: 10,
          shadowColor: '#000000',
          shadowX: 3,
          shadowY: 3,
          edge: 'scalloped',
          edgeDepth: 5,
        }}
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const button = canvasElement.querySelector<HTMLElement>(
      'a.rounded-site-button'
    )!;
    await expect(getComputedStyle(button, '::before').maskImage).toContain(
      'data:image/svg+xml'
    );
    await expectTapSize(button, 'button');
  },
};

/** Right to left: the shapes and shadows read the same way round. */
export const RightToLeft: Story = {
  ...Edges,
  globals: { direction: 'rtl' },
};

/** On a creator's own theme, with the strongest settings. */
export const CreatorTheme: Story = {
  ...HardShadow,
  globals: { theme: 'custom' },
  args: {
    rowStyle: {
      ...HARD,
      shadowColor: '#DC6530',
      shadowX: -32,
      shadowY: 64,
      edge: 'zigzag',
      edgeDepth: 12,
    },
  },
  play: async ({ canvasElement }) => {
    await expectTapSize(firstRow(canvasElement), 'row');
  },
};
