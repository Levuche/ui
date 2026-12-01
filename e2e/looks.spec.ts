import { expect, test } from '@playwright/test';
import { contrastIssues, fixContrast } from '../src/system/contrast';
import {
  SITE_LOOKS,
  SITE_LOOK_NAMES,
  lookTheme,
  siteLook,
} from '../src/system/looks';
import {
  SITE_CARD_STYLES,
  SITE_HOVERS,
  isSafeColor,
  isSafeFont,
  schemeTheme,
  siteThemeStyle,
} from '../src/system/theme';

/* Plain checks of the ready-made looks. No browser. */

test('every look can be read and uses only safe values', () => {
  expect(SITE_LOOK_NAMES).toEqual(Object.keys(SITE_LOOKS));
  for (const name of SITE_LOOK_NAMES) {
    const { theme, title, summary } = SITE_LOOKS[name];
    expect(contrastIssues(theme), name).toEqual([]);
    expect(title.length, name).toBeGreaterThan(0);
    expect(summary.length, name).toBeGreaterThan(0);
    for (const [key, value] of Object.entries(theme.colors ?? {})) {
      expect(isSafeColor(value), `${name} ${key}`).toBe(true);
    }
    for (const font of [theme.font, theme.displayFont]) {
      if (font) expect(isSafeFont(font), `${name} font`).toBe(true);
    }
    expect(SITE_CARD_STYLES).toContain(theme.cards);
    expect(SITE_HOVERS).toContain(theme.hover);
    // Every colour gets through to the page as a variable.
    const style = siteThemeStyle(theme) as Record<string, string>;
    expect(
      Object.keys(style).filter((key) => key.startsWith('--site-')).length,
      name
    ).toBeGreaterThanOrEqual(Object.keys(theme.colors ?? {}).length);
  }
});

test('siteLook lays a creator’s changes over a look, colour by colour', () => {
  const night = SITE_LOOKS.night.theme;
  const mine = siteLook('night', {
    colors: { accent: '#f472b6' },
    corners: 'square',
  });
  expect(mine.colors?.accent).toBe('#f472b6');
  expect(mine.colors?.bg).toBe(night.colors?.bg);
  expect(mine.corners).toBe('square');
  expect(mine.cards).toBe(night.cards);
  expect(mine.scheme).toBe('dark');
  // The look itself is left as it was.
  expect(SITE_LOOKS.night.theme.colors?.accent).toBe('#a78bfa');
  expect(siteLook('clean')).toEqual(SITE_LOOKS.clean.theme);
});

test('every look has a light and a dark version, and both can be read', () => {
  for (const name of SITE_LOOK_NAMES) {
    const { theme, versions } = SITE_LOOKS[name];
    // The look as first drawn is one of its versions.
    expect(theme.colors, name).toEqual(versions[theme.scheme as 'light']);
    for (const scheme of ['light', 'dark'] as const) {
      const version = lookTheme(name, scheme);
      expect(version.scheme).toBe(scheme);
      expect(version.colors, `${name} ${scheme}`).toEqual(versions[scheme]);
      expect(version.cards).toBe(theme.cards);
      expect(version.font).toBe(theme.font);
      expect(contrastIssues(version), `${name} ${scheme}`).toEqual([]);
      for (const [key, value] of Object.entries(versions[scheme])) {
        expect(isSafeColor(value), `${name} ${scheme} ${key}`).toBe(true);
      }
    }
    const auto = lookTheme(name, 'auto');
    expect(auto).toMatchObject({
      scheme: 'auto',
      colors: versions.light,
      darkColors: versions.dark,
    });
    expect(contrastIssues(auto), name).toEqual([]);
    expect(schemeTheme(auto, 'dark').colors).toEqual(versions.dark);
    // Left out, the look's own scheme.
    expect(lookTheme(name)).toEqual({ ...theme, colors: theme.colors });
  }
  // A copy each time, so a change never reaches the look itself.
  const mine = lookTheme('clean', 'auto');
  mine.darkColors!.accent = '#000000';
  expect(SITE_LOOKS.clean.versions.dark.accent).not.toBe('#000000');
});

test('an auto theme is checked and fixed in both versions', () => {
  const theme = {
    ...lookTheme('clean', 'auto'),
    darkColors: { ...SITE_LOOKS.clean.versions.dark, text2: '#334155' },
  };
  const issues = contrastIssues(theme);
  expect(issues.length).toBeGreaterThan(0);
  for (const issue of issues) {
    expect(issue.inDark).toBe(true);
    expect(issue.label).toMatch(/ in dark mode$/);
    expect(issue.change).toBe('text2');
  }
  const fixed = fixContrast(theme);
  expect(fixed.scheme).toBe('auto');
  expect(fixed.colors).toEqual(SITE_LOOKS.clean.versions.light);
  expect(fixed.darkColors?.text2).not.toBe('#334155');
  expect(contrastIssues(fixed)).toEqual([]);
});
