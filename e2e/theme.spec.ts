import { expect, test } from '@playwright/test';
import { youtubeId } from '../src/organisms/media';
import {
  isSafeColor,
  schemeTheme,
  siteThemeAttributes,
  siteThemeStyle,
  type SiteTheme,
} from '../src/system/theme';

/* Plain checks of the helpers the page editor relies on. No browser. */

test('reads the video id from the YouTube addresses creators paste', () => {
  const id = 'M7lc1UVf-VE';
  for (const input of [
    id,
    `https://www.youtube.com/watch?v=${id}`,
    `https://youtube.com/watch?v=${id}&t=30s`,
    `https://m.youtube.com/watch?v=${id}`,
    `https://youtu.be/${id}`,
    `https://www.youtube.com/shorts/${id}`,
    `https://www.youtube.com/embed/${id}`,
    `https://www.youtube.com/live/${id}`,
  ]) {
    expect(youtubeId(input), input).toBe(id);
  }
  for (const input of [
    '',
    'not a video',
    'https://example.com/watch?v=M7lc1UVf-VE',
    'https://www.youtube.com/@channel',
    'https://youtu.be/short',
  ]) {
    expect(youtubeId(input), input).toBeNull();
  }
});

test('a theme only puts plain colours, shapes and fonts into CSS', () => {
  expect(isSafeColor('#0f766e')).toBe(true);
  expect(isSafeColor('rgb(15, 118, 110)')).toBe(true);
  expect(isSafeColor('oklch(0.6 0.1 180)')).toBe(true);
  expect(isSafeColor('red; background: url(x)')).toBe(false);
  expect(isSafeColor('url(https://example.com/x.png)')).toBe(false);

  const style = siteThemeStyle({
    colors: { accent: '#0f766e', text: 'expression(alert(1))' },
    corners: 'square',
    buttonShape: 'pill',
    font: "'Sora', sans-serif",
  }) as Record<string, string>;
  expect(style).toEqual({
    '--site-accent': '#0f766e',
    '--site-radius': '4px',
    '--site-button-radius': '9999px',
    '--site-font': "'Sora', sans-serif",
  });
  expect(
    siteThemeStyle({ font: 'x; } body { display: none' }) as Record<
      string,
      string
    >
  ).toEqual({});
});

test('a theme writes only known card styles and hovers', () => {
  expect(siteThemeAttributes({ cards: 'glass', hover: 'none' })).toEqual({
    'data-cards': 'glass',
    'data-hover': 'none',
  });
  // The defaults need no attribute.
  expect(siteThemeAttributes({ cards: 'flat', hover: 'lift' })).toEqual({});
  expect(siteThemeAttributes()).toEqual({});
  // Anything else a saved theme holds is dropped.
  const saved = { cards: 'url(x)', hover: '"><b>' } as unknown as SiteTheme;
  expect(siteThemeAttributes(saved)).toEqual({});
});

test('an auto theme writes each version’s colours for the device to pick', () => {
  const theme: SiteTheme = {
    scheme: 'auto',
    colors: { bg: '#ffffff', accent: '#2563eb' },
    darkColors: { bg: '#0b1120', accent: 'url(x)' },
    corners: 'round',
  };
  expect(siteThemeStyle(theme)).toEqual({
    '--site-light-bg': '#ffffff',
    '--site-light-accent': '#2563eb',
    '--site-dark-bg': '#0b1120',
    '--site-radius': '28px',
  });
  // Light and dark themes have no second version.
  expect(
    siteThemeStyle({ scheme: 'dark', darkColors: { bg: '#000000' } })
  ).toEqual({});
  // Each version alone, as an editor previews it.
  expect(schemeTheme(theme, 'light')).toEqual({
    scheme: 'light',
    colors: { bg: '#ffffff', accent: '#2563eb' },
    corners: 'round',
  });
  expect(schemeTheme(theme, 'dark')).toEqual({
    scheme: 'dark',
    colors: { bg: '#0b1120', accent: 'url(x)' },
    corners: 'round',
  });
  const light: SiteTheme = { scheme: 'light', colors: { bg: '#fff' } };
  expect(schemeTheme(light, 'dark')).toBe(light);
});

test("a colour is refused when it can't be used", () => {
  for (const good of [
    '#abc',
    '#abcd',
    '#a1b2c3',
    '#a1b2c3d4',
    ' #0F766E ',
    'rgb(15, 118, 110)',
    'rgba(0, 0, 0, 0)',
    'rgba(255,0,0,1)',
    'rgb(255 0 0 / 1)',
    'rgb(255 255 255 / 0.16)',
    'rgb(100% 0% 50% / 50%)',
    'hsl(0, 100%, 50%)',
    'hsl(0 100% 50%)',
    'hsla(210deg, 40%, 30%, 0.5)',
    'hsl(-30 50% 50%)',
    'oklch(0.628 0.2577 29.23)',
    'oklch(62.8% 0.25 29.23 / 0.9)',
    'oklch(.5 .2 260deg)',
  ]) {
    expect(isSafeColor(good), good).toBe(true);
  }
  for (const bad of [
    '#12345',
    '#1234567',
    '#ab',
    '#abcdefgh',
    '#',
    'rgb(,,,)',
    'rgb()',
    'rgb(1, 2)',
    'rgb(1, 2, 3, 4, 5)',
    'rgb(1 2 3 4)',
    'rgb(1, , 3)',
    'rgb(256, 0, 0)',
    'rgb(-1, 0, 0)',
    'rgb(101%, 0%, 0%)',
    'rgba(0,0,0,-5)',
    'rgba(0, 0, 0, 2)',
    'rgba(0, 0, 0, 150%)',
    'rgb(1, 2, 3 / 0.5)',
    'rgb(1 2 3 /)',
    'rgb(1 2 3 / 0.5 / 0.5)',
    'rgb(1deg 2 3)',
    'rgb(1e999, 0, 0)',
    'hsl(0, 120%, 50%)',
    'hsl(10%, 50%, 50%)',
    'oklch(2 0.1 180)',
    'oklch(0.5 -0.1 180)',
    'oklch(0.5 0.1 50%)',
    'oklch(0.5 0.1)',
    'rgb(1, 2, 3) red',
    'rgb(calc(1), 2, 3)',
    'red',
    '',
  ]) {
    expect(isSafeColor(bad), bad).toBe(false);
  }
});
