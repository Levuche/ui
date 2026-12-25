import { expect, test } from '@playwright/test';
import { lookProps, splitLook } from '../src/system/look';
import { PAGE_MOTION_SETTINGS, LOOK_SETTINGS } from '../src/system/settings';
import {
  SITE_HOVERS,
  SITE_TAPS,
  siteThemeAttributes,
} from '../src/system/theme';

/* Plain checks of the hover choices, for the page and one block. No browser. */

test('the page can pick any hover, and only a known one', () => {
  expect(SITE_HOVERS).toEqual(['lift', 'tint', 'zoom', 'glow', 'none']);
  for (const hover of SITE_HOVERS) {
    // Lift is the default, so it needs no attribute.
    expect(siteThemeAttributes({ hover })).toEqual(
      hover === 'lift' ? {} : { 'data-hover': hover }
    );
  }
});

test('a block can pick its own hover over the page’s', () => {
  const [look, rest] = splitLook({ hover: 'zoom', id: 'tea' } as const);
  expect(look).toEqual({ hover: 'zoom' });
  expect(rest).toEqual({ id: 'tea' });
  expect(lookProps('featured-link', look)['data-hover']).toBe('zoom');
  // Lift is written too: on a block it overrides a page that tints.
  expect(lookProps('link-list', { hover: 'lift' })['data-hover']).toBe('lift');
  // The block's own default applies where the creator picked none.
  expect(lookProps('link-list', {}, { hover: 'glow' })['data-hover']).toBe(
    'glow'
  );
  // No choice, no attribute: the block follows the page.
  expect(lookProps('link-list', {})).not.toHaveProperty('data-hover');
  // Anything else a saved page holds is dropped.
  const saved = { hover: '"><b>' } as unknown as Parameters<
    typeof lookProps
  >[1];
  expect(lookProps('link-list', saved)).not.toHaveProperty('data-hover');
});

test('the page and a block can pick a tap, and only a known one (ui#318)', () => {
  expect(SITE_TAPS).toEqual(['auto', 'press', 'none']);
  expect(siteThemeAttributes({ tap: 'press' })).toEqual({
    'data-tap': 'press',
  });
  expect(siteThemeAttributes({ tap: 'auto' })).toEqual({});
  const odd = { tap: 'spin' } as unknown as Parameters<
    typeof siteThemeAttributes
  >[0];
  expect(siteThemeAttributes(odd)).toEqual({});
  expect(lookProps('link-list', { tap: 'none' })['data-tap']).toBe('none');
  expect(lookProps('link-list', { tap: 'auto' })).not.toHaveProperty(
    'data-tap'
  );
});

test('a section can pick its card, buttons and rows apart (ui#318)', () => {
  const props = lookProps('link-list', {
    cardHover: 'zoom',
    buttonHover: 'glow',
    rowHover: 'tint',
  });
  expect(props['data-card-hover']).toBe('zoom');
  expect(props['data-button-hover']).toBe('glow');
  expect(props['data-row-hover']).toBe('tint');
  const none = lookProps('link-list', {});
  for (const key of [
    'data-card-hover',
    'data-button-hover',
    'data-row-hover',
    'data-tap',
  ]) {
    expect(none).not.toHaveProperty(key);
  }
  const saved = { rowHover: '"><b>' } as unknown as Parameters<
    typeof lookProps
  >[1];
  expect(lookProps('link-list', saved)).not.toHaveProperty('data-row-hover');
  for (const name of ['cardHover', 'buttonHover', 'rowHover']) {
    const field = LOOK_SETTINGS.find((one) => one.name === name) as
      { options?: readonly string[] } | undefined;
    expect(field?.options, name).toEqual(SITE_HOVERS);
  }
  const page = PAGE_MOTION_SETTINGS.find((one) => one.name === 'tap');
  expect(page?.options).toEqual(SITE_TAPS);
  expect(page?.default).toBe('auto');
});
