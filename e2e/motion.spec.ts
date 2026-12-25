import { expect, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CreatorHeader } from '../src/organisms/profile';
import { BLOCK_EFFECTS, lookProps, splitLook } from '../src/system/look';
import {
  MAX_STRIP_REPEATS,
  MIN_MOTION_SECONDS,
  motionSeconds,
  NO_SCRIPT_MOTION_SECONDS,
  noScriptTurnSeconds,
  stripRepeats,
  wordRingShape,
  WORD_RING_GAP,
} from '../src/system/motion';
import { BLOCKS } from '../src/system/registry';

/* Plain checks of motion inside blocks. No browser. */

test('a block’s effect is written on it, and an unknown one is dropped', () => {
  for (const effect of BLOCK_EFFECTS) {
    const props = lookProps('booking-card', { effect });
    expect(props['data-effect']).toBe(effect === 'none' ? undefined : effect);
  }
  const typed = { effect: 'spin' } as unknown as { effect: 'float' };
  expect(lookProps('booking-card', typed)['data-effect']).toBeUndefined();
  expect(
    lookProps('booking-card', {}, { effect: 'pulse' })['data-effect']
  ).toBe('pulse');
  // effect is part of the look, so a block doesn't pass it to its element.
  const [look, rest] = splitLook({ effect: 'float', id: 'x' } as const);
  expect(look).toEqual({ effect: 'float' });
  expect(rest).toEqual({ id: 'x' });
});

test('speeds are kept to at least five seconds', () => {
  expect(MIN_MOTION_SECONDS).toBe(5);
  expect(motionSeconds(undefined, 16)).toBe(16);
  expect(motionSeconds('fast', 16)).toBe(16);
  expect(motionSeconds(Number.NaN, 16)).toBe(16);
  expect(motionSeconds(1, 16)).toBe(5);
  expect(motionSeconds(-3, 16)).toBe(5);
  expect(motionSeconds(30, 16)).toBe(30);
  expect(motionSeconds('12', 16)).toBe(12);
});

test('a scrolling strip repeats its words to fill its width', () => {
  expect(stripRepeats(300, 300)).toBe(1);
  expect(stripRepeats(400, 300)).toBe(1);
  expect(stripRepeats(100, 350)).toBe(4);
  expect(stripRepeats(1, 10_000)).toBe(MAX_STRIP_REPEATS);
  // Not measured yet, as on the server: once.
  expect(stripRepeats(0, 300)).toBe(1);
  expect(stripRepeats(300, 0)).toBe(1);
});

test('the separator where the ring closes has a space after it too (ui#490)', () => {
  for (const [picture, words] of [
    [76, 'Chai • Stories • Since 2019'],
    [120, 'Chai'],
    [190, 'Chai • Stories'],
  ] as const) {
    const { text } = wordRingShape(picture, words);
    // Read round the circle: the end runs on into the start.
    const round = `${text}${text}`;
    expect(text.endsWith('•\u00a0')).toBe(true);
    expect(round).not.toMatch(/•\S/);
    expect(round).not.toMatch(/\S•/);
  }
});

test('a separator the creator typed at the ends is not shown twice (#502)', () => {
  const plain = wordRingShape(76, '401k • Tax • Raises • Roth');
  for (const typed of [
    '401k • Tax • Raises • Roth •',
    '• 401k • Tax • Raises • Roth',
    ' •  401k • Tax • • Raises •• Roth • • ',
    '401k • Tax • Raises • Roth·',
  ])
    expect(wordRingShape(76, typed), typed).toEqual(plain);
  // The ring's seam still has one separator, and none are side by side.
  const { text } = wordRingShape(76, '• 401k • Tax •');
  expect(`${text}${text}`).not.toMatch(/•\s*•/);
  expect(text.startsWith('401k • Tax • ')).toBe(true);
  expect(text.endsWith('•\u00a0')).toBe(true);

  // A mark typed between words stays as typed, whatever the ring's own is.
  expect(wordRingShape(76, 'cook · write · share · ').text).toMatch(
    /^cook · write · share •/
  );
  expect(wordRingShape(76, 'Chai * Stories *', '*').text).toMatch(
    /^Chai \* Stories \*(?! \*)/
  );
  // Other marks belong to the words.
  expect(wordRingShape(76, 'Open 24/7!').text).toMatch(/^Open 24\/7! •/);
  // Only separators: a ring of the separator, never an empty or broken one.
  for (const typed of ['•', '• • •', '|'])
    expect(wordRingShape(76, typed).text, typed).toMatch(/^• • /);
});

test('a ring of words goes round the picture, outside it', () => {
  const ring = wordRingShape(76, 'Chai • Stories • Since 2019');
  expect(ring.radius).toBeGreaterThan(76 / 2);
  expect(ring.size).toBeGreaterThan(76 + 2 * ring.fontSize);
  expect(ring.fontSize).toBeGreaterThanOrEqual(10);
  expect(ring.length).toBeCloseTo(2 * Math.PI * ring.radius, 1);
  expect(ring.text.startsWith('Chai • Stories • Since 2019 •')).toBe(true);
  // The path is a circle round the middle of the ring's box.
  expect(ring.path).toMatch(/^M [\d.]+ [\d.]+ a [\d.]+ [\d.]+ 0 1 1 /);
  expect(ring.size / 2 - ring.radius).toBeCloseTo(
    Number(ring.path.split(' ')[1]),
    1
  );

  // Short words repeat to fill the circle; long ones get smaller to fit.
  const short = wordRingShape(120, 'Chai');
  expect(short.text.split('Chai').length - 1).toBeGreaterThan(2);
  const long = wordRingShape(48, 'A very long line of words '.repeat(6));
  expect(long.fontSize).toBeLessThan(10);
  expect(long.fontSize).toBeGreaterThanOrEqual(7);
  expect(long.text.split('A very long').length - 1).toBe(6);

  // The same words always draw the same ring, on the server and in a browser.
  expect(wordRingShape(76, 'Chai')).toEqual(wordRingShape(76, 'Chai'));
  // A picture size that makes no sense falls back to something sensible.
  expect(wordRingShape(Number.NaN, 'Chai').size).toBeGreaterThan(76);
});

test('the ring of words clears the photo’s own ring by a small gap', () => {
  // ui#482: the words' line sits WORD_RING_GAP past whatever ring the photo
  // has, so the two never overlap, and no further, so they stay close.
  for (const reach of [0, 4, 7]) {
    const ring = wordRingShape(190, 'Chai • Stories', '•', reach);
    expect(ring.radius).toBeCloseTo(190 / 2 + reach + WORD_RING_GAP, 1);
    // The letters' tails (about a quarter of the font size) clear the ring.
    expect(ring.radius - ring.fontSize * 0.25).toBeGreaterThan(190 / 2 + reach);
  }
  expect(WORD_RING_GAP).toBeLessThanOrEqual(8);
  // A reach that makes no sense counts as none.
  expect(wordRingShape(190, 'Chai', '•', Number.NaN)).toEqual(
    wordRingShape(190, 'Chai')
  );
});

test('the scrolling text strip is in the registry', () => {
  expect(BLOCKS.find((block) => block.id === 'text-strip')).toMatchObject({
    component: 'TextStrip',
    kind: 'band',
    client: true,
  });
});

test('with no script, the ring of words turns once and stops', () => {
  expect(NO_SCRIPT_MOTION_SECONDS).toBeLessThan(5);
  expect(noScriptTurnSeconds(undefined, 24)).toBe(NO_SCRIPT_MOTION_SECONDS);
  expect(noScriptTurnSeconds(60, 24)).toBe(NO_SCRIPT_MOTION_SECONDS);
  expect(noScriptTurnSeconds(1, 24)).toBe(NO_SCRIPT_MOTION_SECONDS);
  // A published page runs no script: no endless turn, and no button that
  // would need one.
  for (const wordRingSpeed of [undefined, 5, 40]) {
    const html = renderToStaticMarkup(
      createElement(CreatorHeader, {
        name: 'Desi Origins',
        wordRing: 'Chai • Stories • Since 2019',
        wordRingSpeed,
      })
    );
    expect(html).toContain('data-word-ring');
    expect(html).toContain('data-turns="once"');
    expect(html).not.toContain('infinite');
    expect(html).toMatch(/levuche-turn_var\(--ring-once\)_ease-in-out_1/);
    expect(html).toContain(`--ring-once:${NO_SCRIPT_MOTION_SECONDS}s`);
    expect(html).not.toContain('motion_pause');
    expect(html).not.toContain('motion_play');
    expect(html).not.toContain('<button');
    // The words are still read once.
    expect(html).toContain('Chai • Stories • Since 2019</span>');
  }
});

test('the header’s ring of words sits past the photo’s outline or own ring', () => {
  const ringBox = (props: Record<string, unknown>) => {
    const html = renderToStaticMarkup(
      createElement(CreatorHeader, {
        name: 'Desi Origins',
        avatarSize: 120,
        wordRing: 'Chai • Stories',
        ...props,
      })
    );
    return Number(/data-word-ring=""[^>]*width:(\d+)px/.exec(html)?.[1]);
  };
  const bare = ringBox({});
  const outlined = ringBox({ avatarRing: true });
  const ringed = ringBox({ headerStyle: { ringWidth: 4, gap: 3 } });
  expect(bare).toBe(wordRingShape(120, 'Chai • Stories').size);
  // The outline reaches 4px out (2px wide, 2px off), so the words move out.
  expect(outlined).toBe(wordRingShape(120, 'Chai • Stories', '•', 4).size);
  // The photo's own ring and gap take the outline's place.
  expect(ringed).toBe(wordRingShape(120, 'Chai • Stories', '•', 7).size);
});
