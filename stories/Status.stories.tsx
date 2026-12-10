import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import {
  BookingCard,
  CreatorHeader,
  LinkCard,
  PLACE_ANCHORS,
  STATUS_STATES,
  TextBlock,
} from '../src';

/*
 * A live status on a picture or a card (BlockLook.presence): a dot, or a
 * dot with words, set by hand or worked out from opening hours in a time
 * zone. Each state has its own shape as well as its colour, and a dot
 * keeps its words for screen readers.
 */
const meta = {
  title: 'System/Live status',
  component: LinkCard,
  args: {
    href: 'https://example.com/call',
    title: 'Book a call',
    detail: 'Fifteen minutes, free.',
  },
} satisfies Meta<typeof LinkCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Every state, as a dot and as a dot with words, on the card. */
export const EveryState: Story = {
  render: (args) => (
    <div className="grid grid-cols-1 gap-6 p-6 sm:grid-cols-2">
      {STATUS_STATES.flatMap((state) =>
        (['dot', 'pill'] as const).map((style) => (
          <LinkCard
            key={`${state}-${style}`}
            {...args}
            title={`${state}, ${style}`}
            presence={{ state, style, on: 'card' }}
          />
        ))
      )}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const marks = [
      ...canvasElement.querySelectorAll<HTMLElement>('[data-status]'),
    ];
    await expect(marks).toHaveLength(STATUS_STATES.length * 2);
    // A dot keeps its words for screen readers; a pill shows them.
    const dot = canvasElement.querySelector<HTMLElement>(
      '[data-status="online"][data-status-style="dot"]'
    )!;
    await expect(dot.querySelector('.sr-only')?.textContent).toBe('Online');
    const pill = canvasElement.querySelector<HTMLElement>(
      '[data-status="busy"][data-status-style="pill"]'
    )!;
    await expect(pill.textContent).toContain('Busy');
    // Not by colour alone: away is a hollow ring, online a filled dot.
    const shape = (state: string) =>
      getComputedStyle(
        canvasElement.querySelector<HTMLElement>(
          `[data-status="${state}"][data-status-style="dot"] [data-status-dot]`
        )!
      );
    await expect(shape('away').boxShadow).toMatch(/inset/);
    await expect(shape('online').boxShadow).not.toMatch(/inset/);
  },
};

/** Every corner, inside the card and across its edge. */
export const EveryCorner: Story = {
  render: (args) => (
    <div className="grid grid-cols-1 gap-10 p-6 sm:grid-cols-2">
      {PLACE_ANCHORS.flatMap((corner) =>
        (['inside', 'edge'] as const).map((overlap) => (
          <LinkCard
            key={`${corner}-${overlap}`}
            {...args}
            title={`${corner}, ${overlap}`}
            presence={{
              state: 'live',
              style: 'pill',
              on: 'card',
              corner,
              overlap,
            }}
          />
        ))
      )}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const marks = [
      ...canvasElement.querySelectorAll<HTMLElement>('[data-status]'),
    ];
    await expect(getComputedStyle(marks[0]!).position).toBe('absolute');
  },
};

/** On the profile photo and on a booking card's photo, as on the page. */
export const OnAPicture: Story = {
  render: () => (
    <div className="flex flex-col gap-10 p-6">
      <CreatorHeader name="Gui Paulino" presence={{ state: 'online' }} />
      <BookingCard
        title="Book a free call"
        price="Free"
        duration="15 min"
        href="https://example.com/book"
        media={{ type: 'photo', name: 'Gui Paulino' }}
        presence={{ state: 'online', label: 'Here now' }}
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const marks = [
      ...canvasElement.querySelectorAll<HTMLElement>('[data-status]'),
    ];
    await expect(marks).toHaveLength(2);
    for (const mark of marks) {
      await expect(mark.dataset.place).toBe('bottom-end');
      await expect(mark.hasAttribute('data-place-round')).toBe(true);
    }
    await expect(marks[1]!.title).toBe('Here now');
  },
};

/**
 * A dot's ring (ui#312): the card's colour (as before), its own colour to
 * match a picture's border, or none. Each state keeps its shape without it.
 */
export const DotRing: Story = {
  render: () => (
    <div className="flex flex-col gap-10 p-6">
      <CreatorHeader name="Card colour" presence={{ state: 'online' }} />
      <CreatorHeader
        name="Own colour"
        presence={{
          state: 'live',
          ring: 'color',
          ringColor: '#ea580c',
          ringWidth: 3,
        }}
      />
      <CreatorHeader
        name="No ring"
        presence={{ state: 'away', ring: 'none' }}
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const dots = [
      ...canvasElement.querySelectorAll<HTMLElement>('[data-status-dot]'),
    ].map((dot) => getComputedStyle(dot).boxShadow);
    await expect(dots).toHaveLength(3);
    await expect(dots[0]).toContain('0px 0px 0px 2px');
    await expect(dots[1]).toContain('rgb(234, 88, 12) 0px 0px 0px 3px');
    // Away keeps its hollow ring inside, with nothing around it.
    await expect(dots[2]).toContain('inset');
    await expect(dots[2]).toContain('0px 0px 0px 0px');
  },
};

/**
 * A dot's pulse (ui#322): as its state (only live pulses), none, or a few
 * times for any state. A live dot that stays still has a hole in its middle.
 */
export const DotPulse: Story = {
  render: () => (
    <div className="flex flex-col gap-10 p-6">
      <CreatorHeader
        name="Online, a few times"
        presence={{ state: 'online', pulse: 'few' }}
      />
      <CreatorHeader name="Live, as before" presence={{ state: 'live' }} />
      <CreatorHeader
        name="Live, still"
        presence={{ state: 'live', pulse: 'none' }}
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const dots = [
      ...canvasElement.querySelectorAll<HTMLElement>('[data-status-dot]'),
    ];
    await expect(dots).toHaveLength(3);
    const less = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const spread = getComputedStyle(dots[0]!, '::before').animationName;
    await expect(spread).toBe(less ? 'none' : 'levuche-status-ring');
    // Still live keeps a shape of its own: a hole in its middle.
    await expect(getComputedStyle(dots[2]!).backgroundImage).toContain(
      'radial-gradient'
    );
    await expect(getComputedStyle(dots[1]!).backgroundImage).toBe('none');
  },
};

/** Worked out from opening hours in a time zone. */
export const FromHours: Story = {
  render: () => (
    <div className="flex flex-col gap-6 p-6">
      <TextBlock
        text="Open every day, all day."
        presence={{
          source: 'hours',
          state: 'open',
          style: 'pill',
          on: 'card',
          zone: 'UTC',
          hours: [
            {
              from: '00:00',
              to: '24:00',
              days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
            },
          ],
        }}
      />
      <TextBlock
        text="Hours it can't read show nothing."
        presence={{
          source: 'hours',
          state: 'open',
          style: 'pill',
          on: 'card',
          zone: 'UTC',
          hours: [
            { from: '09:00', to: '09:00' },
            { from: '25:00', to: '26:00' },
          ],
          offLabel: 'Back Monday',
        }}
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const marks = [
      ...canvasElement.querySelectorAll<HTMLElement>('[data-status]'),
    ];
    // The second has no readable hours, so it shows nothing at all.
    await expect(marks).toHaveLength(1);
    await expect(marks[0]!.textContent).toContain('Open now');
  },
};
