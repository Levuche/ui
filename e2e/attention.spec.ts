import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  ATTENTION_EFFECTS,
  attentionKeeper,
  attentionPlays,
  attentionProps,
  cleanAttention,
  CreatorTheme,
  LinkCard,
  lookProps,
  MAX_ATTENTION_PLAYS,
  settingsToJsonSchema,
  SITE_ATTENTIONS,
  siteThemeAttributes,
} from '../src';
import { LOOK_SETTINGS, PAGE_MOTION_SETTINGS } from '../src/system/settings';

/*
 * The attention effect (ui#319): a shine or a short wiggle that plays a few
 * times on one section, stays still for visitors who ask for less motion,
 * and can be switched off for the whole page. A page saved before draws the
 * same.
 */

const css = readFileSync(new URL('../src/tokens.css', import.meta.url), 'utf8');
const card = (props: Record<string, unknown> = {}) =>
  renderToStaticMarkup(
    h(LinkCard, {
      href: 'https://example.com',
      title: 'Bundle offer',
      ...props,
    } as never)
  );

test('a section without an attention effect draws exactly as before', () => {
  expect(attentionProps(undefined)).toEqual({ style: {} });
  expect(attentionProps({ effect: 'none', plays: 3 })).toEqual({ style: {} });
  expect(attentionProps({ effect: 'sparkle' })).toEqual({ style: {} });
  expect(attentionProps('wiggle')).toEqual({ style: {} });
  const html = card();
  expect(html).not.toContain('attention');
  expect(card({ attention: { effect: 'none', plays: 3 } })).toBe(html);
  expect(card({ attention: {} })).toBe(html);
  expect(siteThemeAttributes({})).not.toHaveProperty('data-attention-off');
  expect(siteThemeAttributes({ attention: 'on' })).not.toHaveProperty(
    'data-attention-off'
  );
});

test('shine and wiggle play 1 to 3 times, 2 when left out', () => {
  expect(attentionProps({ effect: 'wiggle' })).toEqual({
    style: {},
    'data-attention': 'wiggle',
  });
  expect(cleanAttention({ effect: 'shine', plays: 7, extra: 1 })).toEqual({
    effect: 'shine',
    plays: MAX_ATTENTION_PLAYS,
  });
  expect(attentionProps({ effect: 'shine', plays: 3 })).toEqual({
    style: { '--attention-plays': '3' },
    'data-attention': 'shine',
  });
  expect(attentionPlays(0)).toBe(1);
  expect(attentionPlays(9)).toBe(MAX_ATTENTION_PLAYS);
  expect(attentionPlays(2.4)).toBe(2);
  expect(attentionPlays('3')).toBeUndefined();
  const html = card({ attention: { effect: 'shine', plays: 1 } });
  expect(html).toContain('data-attention="shine"');
  expect(html).toContain('--attention-plays:1');
  // 0.6s in, 1.4s a play, at most 3: over in five seconds (WCAG 2.2.2).
  for (const name of ['wiggle', 'shine', 'twinkle']) {
    expect(css).toContain(`levuche-${name} 1.4s ease-in-out 0.6s`);
  }
  expect(0.6 + 1.4 * MAX_ATTENTION_PLAYS).toBeLessThan(5);
});

test('it takes the place of the gentle movement', () => {
  const both = lookProps('link-card', {
    effect: 'float',
    attention: { effect: 'wiggle' },
  });
  expect(both['data-attention']).toBe('wiggle');
  expect(both['data-effect']).toBeUndefined();
  expect(lookProps('link-card', { effect: 'float' })['data-effect']).toBe(
    'float'
  );
});

test('a page keeps it on one section, the one just picked', () => {
  const looks = [
    {},
    { attention: { effect: 'shine' } },
    undefined,
    { attention: { effect: 'wiggle', plays: 1 } },
    { attention: { effect: 'none' } },
  ];
  expect(attentionKeeper(looks)).toBe(1);
  expect(attentionKeeper(looks, 3)).toBe(3);
  // Picking a section without it falls back to the first that has it.
  expect(attentionKeeper(looks, 0)).toBe(1);
  expect(attentionKeeper([{}, { attention: { effect: 'none' } }])).toBe(-1);
});

test('the page can switch every one off', () => {
  expect(siteThemeAttributes({ attention: 'off' })).toMatchObject({
    'data-attention-off': '',
  });
  const html = renderToStaticMarkup(
    h(CreatorTheme, { theme: { attention: 'off' } } as never, card({}))
  );
  expect(html).toContain('data-attention-off');
  expect(css).toMatch(
    /\[data-attention-off\] \[data-attention='wiggle'\] \{\s*animation: none;/
  );
  expect(css).toMatch(
    /\[data-attention-off\] \[data-attention='shine'\]::before \{\s*animation: none;\s*opacity: 0;/
  );
});

test('it moves only by transform, plays only without reduced motion, and waits off screen', () => {
  const start = css.indexOf('The attention effect (BlockLook.attention');
  const end = css.indexOf('@keyframes levuche-float');
  const block = css.slice(start, end);
  expect(start).toBeGreaterThan(0);
  // Every animation sits inside the no-preference media query.
  const motion = block.slice(block.indexOf('@media'));
  expect(
    motion.startsWith('@media (prefers-reduced-motion: no-preference)')
  ).toBe(true);
  const before = block.slice(0, block.indexOf('@media'));
  expect(before).not.toContain('animation');
  for (const name of ['wiggle', 'shine', 'glint', 'twinkle']) {
    const frames = block.slice(block.indexOf(`@keyframes levuche-${name}`));
    const body = frames.slice(0, frames.indexOf('\n}\n'));
    const props = [...body.matchAll(/^\s+([a-z-]+):/gm)].map((m) => m[1]);
    expect(props.length).toBeGreaterThan(0);
    for (const prop of props) {
      expect(['rotate', 'transform', 'opacity']).toContain(prop);
    }
  }
  expect(block).toContain('[data-attention][data-offscreen]');
  expect(block).toContain('animation-play-state: paused');
  const effects = readFileSync(
    new URL('../src/system/effects.ts', import.meta.url),
    'utf8'
  );
  expect(effects).toContain("'[data-effect], [data-attention]'");
});

test('the settings reach the editor and agents', () => {
  const field = LOOK_SETTINGS.find((setting) => setting.name === 'attention');
  expect(field?.type).toBe('group');
  const [effect, plays] = field?.type === 'group' ? field.fields : [];
  expect(effect?.type === 'choice' && effect.options).toBe(ATTENTION_EFFECTS);
  expect(plays).toMatchObject({
    name: 'plays',
    type: 'number',
    min: 1,
    max: MAX_ATTENTION_PLAYS,
    when: { field: 'effect', is: ['shine', 'wiggle'] },
  });
  const schema = settingsToJsonSchema([field!] as never) as {
    properties: {
      attention: {
        properties: Record<string, { enum?: string[]; maximum?: number }>;
      };
    };
  };
  const inner = schema.properties.attention.properties;
  expect(inner.effect?.enum).toEqual([...ATTENTION_EFFECTS]);
  expect(inner.plays?.maximum).toBe(MAX_ATTENTION_PLAYS);
  const page = PAGE_MOTION_SETTINGS.find(
    (setting) => setting.name === 'attention'
  );
  expect(page?.type === 'choice' && page.options).toBe(SITE_ATTENTIONS);
  expect(page?.default).toBe('on');
});
