import type { Meta, StoryObj } from '@storybook/react-vite';
import { useRef } from 'react';
import { expect, userEvent, waitFor } from 'storybook/test';
import {
  ActionCard,
  BLOCK_EFFECTS,
  BookingCard,
  CreatorTheme,
  SITE_ENTRANCES,
  SitePage,
  TextBlock,
  LinkList,
  TextStrip,
  useBlockEffects,
  type BlockEffect,
  type SiteEntrance,
} from '../src';
import { expectTapSize } from './expect-tap-size';

/*
 * Motion inside blocks: small loops on any block (`effect`), a band of
 * words that scrolls across (TextStrip), and how a whole page's sections
 * appear (SiteTheme.entrance). Loops play for under five seconds;
 * anything that moves for longer has a pause button. Nothing moves for
 * visitors who ask for less motion, so each play function checks what it
 * can when motion is on and that nothing moves when it's off.
 */
const meta = {
  title: 'Blocks/Motion',
  component: TextStrip,
  tags: ['autodocs'],
  args: {
    items: ['New drop', 'Free shipping over ₹999', 'Made in Pune'],
    label: 'Shop news',
  },
  argTypes: {
    direction: { control: 'inline-radio', options: ['start', 'end'] },
    speed: { control: { type: 'number', min: 5, max: 60 } },
  },
} satisfies Meta<typeof TextStrip>;

export default meta;
type Story = StoryObj<typeof meta>;

const lessMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The theme's page inside the story, where the blocks are. */
const page = (canvasElement: HTMLElement) =>
  canvasElement.querySelector<HTMLElement>('[data-testid="story-theme"]') ??
  canvasElement;

/** The scrolling row's animation, or undefined when nothing moves. */
const rowMotion = (canvasElement: HTMLElement) =>
  page(canvasElement)
    .querySelector('[data-block="text-strip"] ul')
    ?.getAnimations()[0];

/**
 * The words scroll by. Screen readers hear each phrase once, in order; the
 * copies that make the loop seamless are hidden from them.
 */
export const ScrollingWords: Story = {
  play: async ({ canvas, canvasElement }) => {
    const strip = canvas.getByRole('region', { name: 'Shop news' });
    await expect(strip).toHaveAttribute('data-block', 'text-strip');
    await expect(strip).toHaveAttribute('data-tone', 'band');
    const read = canvas.getAllByRole('listitem').map((li) => li.textContent);
    await expect(read).toEqual([
      'New drop✦',
      'Free shipping over ₹999✦',
      'Made in Pune✦',
    ]);
    const motion = rowMotion(canvasElement);
    if (lessMotion()) {
      await expect(motion).toBeUndefined();
      return;
    }
    await expect(motion).toBeDefined();
    // At least one copy of the words is hidden from screen readers.
    await expect(
      strip.querySelectorAll('li[aria-hidden="true"]').length
    ).toBeGreaterThanOrEqual(3);
  },
};

/** The pause button stops the words, and plays them again. */
export const PauseButton: Story = {
  play: async ({ canvas, canvasElement }) => {
    if (lessMotion()) {
      // Nothing moves, so there's nothing to pause.
      await expect(canvas.queryByRole('button')).toBeNull();
      return;
    }
    const pause = canvas.getByRole('button', {
      name: 'Stop the moving words',
    });
    await expectTapSize(pause, 'pause button');
    await userEvent.click(pause);
    await waitFor(() =>
      expect(rowMotion(canvasElement)?.playState).toBe('paused')
    );
    await userEvent.click(
      canvas.getByRole('button', { name: 'Move the words again' })
    );
    await waitFor(() =>
      expect(rowMotion(canvasElement)?.playState).toBe('running')
    );
  },
};

/** Moving towards the end of the line, slower, with a different separator. */
export const OtherWay: Story = {
  args: { direction: 'end', speed: 30, separator: '/', tone: 'accent' },
  play: async ({ canvasElement, canvas }) => {
    await expect(canvas.getAllByRole('listitem')[0]).toHaveTextContent(
      'New drop/'
    );
    const motion = rowMotion(canvasElement);
    if (!motion) return;
    const timing = motion.effect?.getComputedTiming();
    await expect(timing?.direction).toBe('reverse');
    await expect(Number(timing?.duration)).toBeGreaterThanOrEqual(30_000);
  },
};

/** A speed under five seconds a pass is slowed to five. */
export const NeverRaces: Story = {
  args: { speed: 1 },
  play: async ({ canvasElement }) => {
    const motion = rowMotion(canvasElement);
    if (!motion) return;
    await expect(
      Number(motion.effect?.getComputedTiming().duration)
    ).toBeGreaterThanOrEqual(5_000);
  },
};

function EffectCards({ effects }: { effects: readonly BlockEffect[] }) {
  const root = useRef<HTMLDivElement>(null);
  useBlockEffects(root);
  return (
    <div ref={root} className="flex flex-col gap-4">
      {effects.map((effect) => (
        <BookingCard
          key={effect}
          title={`Effect: ${effect}`}
          detail="I watch your draft and send notes."
          duration="30 min"
          price="$40"
          href="https://example.com/book"
          effect={effect}
          motion={effect === 'pulse' ? 'rise' : undefined}
        />
      ))}
    </div>
  );
}

/**
 * Small loops on any block: float, pulse and shimmer each play for under five
 * seconds, so they need no pause button; tilt leans towards the mouse.
 */
export const Effects: StoryObj<typeof EffectCards> = {
  render: () => <EffectCards effects={BLOCK_EFFECTS} />,
  play: async ({ canvasElement }) => {
    const cards = [
      ...page(canvasElement).querySelectorAll<HTMLElement>('[data-block]'),
    ];
    await expect(cards.map((card) => card.dataset.effect)).toEqual([
      undefined,
      'float',
      'pulse',
      'shimmer',
      'tilt',
    ]);
    for (const card of cards) {
      for (const motion of card.getAnimations()) {
        // Every loop is over within five seconds (WCAG 2.2.2).
        await expect(
          Number(motion.effect?.getComputedTiming().endTime)
        ).toBeLessThanOrEqual(5_000);
      }
      if (lessMotion()) await expect(card.getAnimations()).toHaveLength(0);
    }
    if (!lessMotion()) {
      // Pulse runs after the block rises into place, not instead of it.
      const pulse = cards[2]!.getAnimations() as CSSAnimation[];
      await expect(pulse.map((a) => a.animationName)).toEqual([
        'levuche-rise',
        'levuche-pulse',
      ]);
    }
  },
};

/** Tilt follows the mouse a little and settles when it leaves. */
export const Tilt: StoryObj<typeof EffectCards> = {
  render: () => <EffectCards effects={['tilt']} />,
  play: async ({ canvasElement }) => {
    const card = page(canvasElement).querySelector<HTMLElement>(
      '[data-effect="tilt"]'
    )!;
    const box = card.getBoundingClientRect();
    card.dispatchEvent(
      new PointerEvent('pointermove', {
        bubbles: true,
        pointerType: 'mouse',
        clientX: box.right - 2,
        clientY: box.top + 2,
      })
    );
    if (lessMotion()) {
      await expect(card.style.getPropertyValue('--tilt-x')).toBe('');
      return;
    }
    await expect(
      parseFloat(card.style.getPropertyValue('--tilt-x'))
    ).toBeGreaterThan(3);
    await expect(
      parseFloat(card.style.getPropertyValue('--tilt-y'))
    ).toBeGreaterThan(3);
    card.dispatchEvent(
      new PointerEvent('pointerout', {
        bubbles: true,
        pointerType: 'mouse',
        relatedTarget: document.body,
      })
    );
    await expect(card.style.getPropertyValue('--tilt-x')).toBe('');
  },
};

function AttentionCards({ off = false }: { off?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  useBlockEffects(root);
  return (
    <CreatorTheme theme={{ attention: off ? 'off' : undefined }}>
      <div ref={root} className="flex flex-col gap-4">
        <BookingCard
          title="Bundle offer: three calls"
          detail="Shines across twice."
          duration="3 × 30 min"
          price="$100"
          href="https://example.com/bundle"
          attention={{ effect: 'shine' }}
        />
        <BookingCard
          title="One call"
          detail="Wiggles three times."
          duration="30 min"
          price="$40"
          href="https://example.com/book"
          attention={{ effect: 'wiggle', plays: 3 }}
          motion="rise"
        />
      </div>
    </CreatorTheme>
  );
}

const attentionMotion = (el: Element) =>
  [
    ...el.getAnimations(),
    ...(el.ownerDocument.getAnimations() as CSSAnimation[]).filter(
      (a) =>
        (a.effect as KeyframeEffect | null)?.pseudoElement === '::before' &&
        (a.effect as KeyframeEffect | null)?.target === el
    ),
  ] as CSSAnimation[];

/**
 * Catch the eye (ui#319): a shine across one card, or a short wiggle, that
 * plays a few times and then stays still, all within five seconds. A page
 * keeps it on one section; here both show side by side.
 */
export const Attention: StoryObj<typeof AttentionCards> = {
  render: () => <AttentionCards />,
  play: async ({ canvasElement }) => {
    const [shine, wiggle] = [
      ...canvasElement.querySelectorAll<HTMLElement>('[data-attention]'),
    ];
    await expect(shine?.dataset.attention).toBe('shine');
    await expect(wiggle?.dataset.attention).toBe('wiggle');
    for (const card of [shine!, wiggle!]) {
      const motion = attentionMotion(card);
      if (lessMotion()) {
        await expect(motion).toHaveLength(0);
        continue;
      }
      for (const one of motion) {
        await expect(
          Number(one.effect?.getComputedTiming().endTime)
        ).toBeLessThanOrEqual(5_000);
      }
    }
    if (!lessMotion()) {
      await expect(attentionMotion(shine!).map((a) => a.animationName)).toEqual(
        ['levuche-shine']
      );
      // The wiggle comes after the card rises into place, not instead of it.
      await expect(
        attentionMotion(wiggle!).map((a) => a.animationName)
      ).toEqual(['levuche-rise', 'levuche-wiggle']);
    }
  },
};

/** The page switched off: every section stays still. */
export const AttentionOff: StoryObj<typeof AttentionCards> = {
  render: () => <AttentionCards off />,
  play: async ({ canvasElement }) => {
    for (const card of canvasElement.querySelectorAll('[data-attention]')) {
      const names = attentionMotion(card).map((a) => a.animationName);
      await expect(names).not.toContain('levuche-shine');
      await expect(names).not.toContain('levuche-wiggle');
    }
  },
};

function EntrancePages({ entrances }: { entrances: readonly SiteEntrance[] }) {
  return (
    <div className="flex flex-col gap-8">
      {entrances.map((entrance) => (
        <CreatorTheme
          key={entrance}
          theme={{ entrance }}
          data-entrance-page={entrance}
          className="p-4"
        >
          <SitePage gap="sm">
            {['One', 'Two', 'Three', 'Four'].map((word) => (
              <div key={word}>
                <TextBlock text={`${word}: sections appear as ${entrance}.`} />
              </div>
            ))}
            <div>
              <TextBlock text="This one grows in on its own." motion="scale" />
            </div>
          </SitePage>
        </CreatorTheme>
      ))}
    </div>
  );
}

/** The sections of a page, as SitePage holds them, for one entrance. */
const sections = (canvasElement: HTMLElement, entrance: SiteEntrance) => [
  ...canvasElement.querySelectorAll<HTMLElement>(
    `[data-entrance-page="${entrance}"] [data-site-page] > *`
  ),
];

/** The names of a section's own animations, not its block's. */
const names = (section: HTMLElement) =>
  (section.getAnimations() as CSSAnimation[]).map((one) => one.animationName);

/**
 * A whole page's entrance: none, fade, rise, or one after another. It plays
 * once, in under a second and a half, and a section whose block has its own
 * entrance keeps that one.
 */
export const PageEntrance: StoryObj<typeof EntrancePages> = {
  render: () => <EntrancePages entrances={SITE_ENTRANCES} />,
  play: async ({ canvasElement }) => {
    for (const entrance of SITE_ENTRANCES) {
      const all = sections(canvasElement, entrance);
      await expect(all).toHaveLength(5);
      // The last section's block grows in on its own, so the section waits.
      await expect(names(all[4]!)).toEqual([]);
      const firstFour = all.slice(0, 4);
      if (lessMotion() || entrance === 'none') {
        for (const section of firstFour)
          await expect(names(section)).toEqual([]);
        continue;
      }
      for (const section of firstFour) {
        await expect(names(section)).toEqual([`levuche-page-${entrance}`]);
        const timing = section.getAnimations()[0]!.effect!.getComputedTiming();
        await expect(Number(timing.endTime)).toBeLessThanOrEqual(1_500);
        // Nothing stays moved or see-through once it ends.
        await expect(timing.fill).toBe('backwards');
      }
      const delays = firstFour.map((section) =>
        Number(section.getAnimations()[0]!.effect!.getTiming().delay)
      );
      if (entrance === 'stagger') {
        await expect(delays[0]).toBe(0);
        for (let i = 1; i < delays.length; i++) {
          await expect(delays[i]!).toBeGreaterThan(delays[i - 1]!);
        }
      } else {
        await expect(delays).toEqual([0, 0, 0, 0]);
      }
    }
  },
};

/**
 * A list's links one after another (ui#317): each a short step after the
 * one above, all in place within a second, and a section kept still
 * whatever the page does.
 */
export const ItemsOneByOne: Story = {
  render: () => (
    <CreatorTheme theme={{ entrance: 'rise' }} className="p-4">
      <SitePage gap="sm">
        <div>
          <TextBlock text="Already there." motion="still" />
        </div>
        <div>
          <LinkList
            itemEntrance="one-by-one"
            links={['Portfolio', 'Shop', 'Newsletter', 'Book a call'].map(
              (label) => ({ label, href: `#${label}` })
            )}
          />
        </div>
      </SitePage>
    </CreatorTheme>
  ),
  play: async ({ canvasElement, canvas }) => {
    const [still] = [
      ...canvasElement.querySelectorAll<HTMLElement>('[data-site-page] > *'),
    ];
    await expect(names(still!)).toEqual([]);
    const rows = [...canvasElement.querySelectorAll<HTMLElement>('li')];
    await expect(rows).toHaveLength(4);
    if (lessMotion()) {
      for (const row of rows) await expect(names(row)).toEqual([]);
      return;
    }
    const timings = rows.map((row) =>
      row.getAnimations()[0]!.effect!.getComputedTiming()
    );
    for (let i = 1; i < timings.length; i++) {
      await expect(Number(timings[i]!.delay)).toBeGreaterThan(
        Number(timings[i - 1]!.delay)
      );
    }
    for (const timing of timings) {
      await expect(Number(timing.endTime)).toBeLessThanOrEqual(1_000);
    }
    // The links still work with a keyboard as they come in.
    await userEvent.tab();
    await expect(canvas.getByRole('link', { name: 'Portfolio' })).toHaveFocus();
  },
};

/**
 * Tap and hover per part (ui#318): the page presses down on tap, a list's
 * rows deepen while its section lifts, a card's button glows, and every
 * link still shows a keyboard ring.
 */
export const TapAndPartHovers: Story = {
  render: () => (
    <CreatorTheme theme={{ tap: 'press' }} className="p-4">
      <SitePage gap="sm">
        <LinkList
          rowHover="tint"
          links={[
            { label: 'Portfolio', href: '#portfolio' },
            { label: 'Shop', href: '#shop' },
          ]}
        />
        <ActionCard
          buttonHover="glow"
          title="Book a free call"
          buttonLabel="Book a call"
          href="#book"
        />
      </SitePage>
    </CreatorTheme>
  ),
  play: async ({ canvas, canvasElement }) => {
    const row = canvas.getByRole('link', { name: 'Portfolio' });
    const style = (el: Element, name: string) =>
      getComputedStyle(el).getPropertyValue(name).trim();
    await expect(style(row, '--block-hover-tint')).toBe('8%');
    const button = canvasElement.querySelector('[data-part="button"]')!;
    await expect(style(button, '--block-hover-line')).toBe('2px');
    await expect(style(row, '--block-tap-press')).toBe('0.96');
    await userEvent.tab();
    await expect(row).toHaveFocus();
    await expect(getComputedStyle(row).outlineStyle).toBe('solid');
    await expectTapSize(row, 'Portfolio');
  },
};
