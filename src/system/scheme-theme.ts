import { isSafeColor } from './safe-color';
import type { SiteTheme } from './theme';

/*
 * The light and the dark version of a theme. Apart from the theme's own file,
 * as safe-color.ts is, so the contrast checks don't bring the font catalogue.
 */

/**
 * One version of a theme: for scheme `auto`, the light or the dark one, with
 * that version's colours as `colors`. A light or dark theme has only one
 * version, so it comes back as it is. Contrast checks and an editor's
 * preview of each version use it.
 */
export function schemeTheme(
  theme: SiteTheme,
  scheme: 'light' | 'dark'
): SiteTheme {
  if (theme.scheme !== 'auto') return theme;
  const version: SiteTheme = { ...theme, scheme };
  delete version.darkColors;
  delete version.colors;
  delete version.darkHeadingColor;
  delete version.darkSubheadingColor;
  const colors = scheme === 'dark' ? theme.darkColors : theme.colors;
  if (colors) version.colors = colors;
  if (scheme === 'dark') {
    const heading = darkHeadingColors(theme);
    if (heading.heading) version.headingColor = heading.heading;
    if (heading.subheading) version.subheadingColor = heading.subheading;
  }
  return version;
}

/** A plain colour (isSafeColor), trimmed, or nothing. */
export function ownColor(value: unknown): string | undefined {
  return typeof value === 'string' && isSafeColor(value)
    ? value.trim()
    : undefined;
}

/**
 * The heading colours of an Auto page's dark version: its own, or the light
 * version's when it has none of its own.
 */
export function darkHeadingColors(theme: SiteTheme) {
  return {
    heading: ownColor(theme.darkHeadingColor) ?? ownColor(theme.headingColor),
    subheading:
      ownColor(theme.darkSubheadingColor) ?? ownColor(theme.subheadingColor),
  };
}
