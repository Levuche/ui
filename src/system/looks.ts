import type { SiteColors, SiteScheme, SiteTheme } from './theme';

/*
 * Ready-made looks: a starting theme a creator picks in one tap, which sets
 * colours, card style, corners, buttons and fonts together. Each is a plain
 * SiteTheme, so a look saves and loads like any theme, and a creator can
 * change any part of it afterwards. A test checks every look passes
 * contrastIssues, so a creator never starts from a page that's hard to read.
 *
 * Fonts are lists the visitor's device already has, so a look loads nothing.
 *
 * Each look has a light and a dark version of its colours (`versions`), so a
 * creator can pick light, dark or the visitor's device (lookTheme). `theme`
 * is the look as first drawn, in the version it was made for.
 */

export const SITE_LOOK_NAMES = [
  'clean',
  'soft',
  'bold',
  'night',
  'paper',
  'terminal',
] as const;
export type SiteLookName = (typeof SITE_LOOK_NAMES)[number];

export type SiteLook = {
  /** The look's name, as shown in the editor. */
  title: string;
  /** One line on who it suits, for the editor's picker. */
  summary: string;
  theme: SiteTheme;
  /** The look's colours in each scheme; one of them is theme.colors. */
  versions: { light: SiteColors; dark: SiteColors };
};

const SANS = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const ROUNDED = "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif";
const SERIF = "'Iowan Old Style', 'Palatino Linotype', Georgia, serif";
const MONO = "ui-monospace, 'SF Mono', 'Cascadia Code', Menlo, monospace";

/* Each look's colours, light and dark. */
const CLEAN_LIGHT: SiteColors = {
  bg: '#ffffff',
  surface: '#f8fafc',
  surface2: '#f1f5f9',
  border: '#e2e8f0',
  text: '#0f172a',
  text2: '#475569',
  link: '#1d4ed8',
  accent: '#2563eb',
  onAccent: '#ffffff',
  band: '#0f172a',
  onBand: '#ffffff',
};

const CLEAN_DARK: SiteColors = {
  bg: '#0b1120',
  surface: '#111a2e',
  surface2: '#1a2540',
  border: '#2a3756',
  text: '#f1f5f9',
  text2: '#b6c2d4',
  link: '#93c5fd',
  accent: '#60a5fa',
  onAccent: '#0b1120',
  band: '#f1f5f9',
  onBand: '#0b1120',
};

const SOFT_LIGHT: SiteColors = {
  bg: '#faf7ff',
  surface: '#ffffff',
  surface2: '#f1eafe',
  border: '#e4d8fb',
  text: '#2a1f3d',
  text2: '#5b4f70',
  link: '#6d28d9',
  accent: '#7c3aed',
  onAccent: '#ffffff',
  band: '#ede4ff',
  onBand: '#3b1a78',
};

const SOFT_DARK: SiteColors = {
  bg: '#17111f',
  surface: '#21182e',
  surface2: '#2c2140',
  border: '#3d2e58',
  text: '#f5f0ff',
  text2: '#cdbfe6',
  link: '#d8b4fe',
  accent: '#c4a1ff',
  onAccent: '#1e0f3a',
  band: '#c4a1ff',
  onBand: '#1e0f3a',
};

const BOLD_LIGHT: SiteColors = {
  bg: '#ffffff',
  surface: '#fff1f2',
  surface2: '#ffe4e6',
  border: '#111111',
  text: '#111111',
  text2: '#3f3f46',
  link: '#be123c',
  accent: '#e11d48',
  onAccent: '#ffffff',
  band: '#111111',
  onBand: '#ffffff',
};

const BOLD_DARK: SiteColors = {
  bg: '#0a0a0a',
  surface: '#1c0b11',
  surface2: '#2b0f19',
  border: '#f5f5f5',
  text: '#fafafa',
  text2: '#d4d4d8',
  link: '#fb7185',
  accent: '#f43f5e',
  onAccent: '#0a0a0a',
  band: '#fafafa',
  onBand: '#0a0a0a',
};

const NIGHT_DARK: SiteColors = {
  bg: '#0b1020',
  surface: '#151b33',
  surface2: '#1f2747',
  border: '#2b3560',
  text: '#f5f7ff',
  text2: '#c3c9e6',
  link: '#c4b5fd',
  accent: '#a78bfa',
  onAccent: '#140b2e',
  band: '#a78bfa',
  onBand: '#140b2e',
};

const NIGHT_LIGHT: SiteColors = {
  bg: '#f5f6ff',
  surface: '#ffffff',
  surface2: '#eceefe',
  border: '#d5d9f2',
  text: '#0b1020',
  text2: '#3f4668',
  link: '#5b21b6',
  accent: '#6d28d9',
  onAccent: '#ffffff',
  band: '#1f2747',
  onBand: '#f5f7ff',
};

const PAPER_LIGHT: SiteColors = {
  bg: '#fbf7ef',
  surface: '#f4ecdc',
  surface2: '#ebdfc7',
  border: '#ddcfb3',
  text: '#2b2118',
  text2: '#5c4d3c',
  link: '#7c2d12',
  accent: '#9a3412',
  onAccent: '#ffffff',
  band: '#3b2f22',
  onBand: '#fbf7ef',
};

const PAPER_DARK: SiteColors = {
  bg: '#1c1712',
  surface: '#261f18',
  surface2: '#322920',
  border: '#4a3d2e',
  text: '#f4ecdc',
  text2: '#cdbfa6',
  link: '#fdba74',
  accent: '#fb923c',
  onAccent: '#1c1712',
  band: '#f4ecdc',
  onBand: '#2b2118',
};

const TERMINAL_DARK: SiteColors = {
  bg: '#0a0f0a',
  surface: '#111a12',
  surface2: '#18261a',
  border: '#244a2a',
  text: '#e6f4e8',
  text2: '#a8c4ac',
  link: '#4ade80',
  accent: '#22c55e',
  onAccent: '#04140a',
  band: '#22c55e',
  onBand: '#04140a',
};

const TERMINAL_LIGHT: SiteColors = {
  bg: '#f4fbf5',
  surface: '#ffffff',
  surface2: '#e6f4e8',
  border: '#b7dcbd',
  text: '#0a1f0e',
  text2: '#2f4a34',
  link: '#15803d',
  accent: '#15803d',
  onAccent: '#ffffff',
  band: '#0a1f0e',
  onBand: '#e6f4e8',
};

export const SITE_LOOKS: Record<SiteLookName, SiteLook> = {
  clean: {
    title: 'Clean',
    summary: 'White page, thin outlines and pill buttons. Suits anyone.',
    theme: {
      scheme: 'light',
      colors: CLEAN_LIGHT,
      cards: 'outline',
      corners: 'soft',
      buttonShape: 'pill',
      font: SANS,
      hover: 'lift',
    },
    versions: { light: CLEAN_LIGHT, dark: CLEAN_DARK },
  },
  soft: {
    title: 'Soft',
    summary:
      'Pastel lilac, rounded type and cards that float. Suits makers and coaches.',
    theme: {
      scheme: 'light',
      colors: SOFT_LIGHT,
      cards: 'raised',
      corners: 'round',
      buttonShape: 'pill',
      font: ROUNDED,
      hover: 'lift',
    },
    versions: { light: SOFT_LIGHT, dark: SOFT_DARK },
  },
  bold: {
    title: 'Bold',
    summary:
      'Black on white, square corners and one loud colour. Suits brands and shops.',
    theme: {
      scheme: 'light',
      colors: BOLD_LIGHT,
      cards: 'outline',
      corners: 'square',
      buttonShape: 'square',
      font: SANS,
      displayFont: "'Arial Black', 'Helvetica Neue', Impact, sans-serif",
      hover: 'lift',
    },
    versions: { light: BOLD_LIGHT, dark: BOLD_DARK },
  },
  night: {
    title: 'Night',
    summary:
      'Deep blue page with glass cards and a violet glow. Suits music and gaming.',
    theme: {
      scheme: 'dark',
      colors: NIGHT_DARK,
      cards: 'glass',
      corners: 'round',
      buttonShape: 'pill',
      font: SANS,
      hover: 'lift',
    },
    versions: { light: NIGHT_LIGHT, dark: NIGHT_DARK },
  },
  paper: {
    title: 'Paper',
    summary:
      'Warm cream page and book type, nothing moving. Suits writers and teachers.',
    theme: {
      scheme: 'light',
      colors: PAPER_LIGHT,
      cards: 'flat',
      corners: 'square',
      buttonShape: 'rounded',
      font: SERIF,
      hover: 'none',
    },
    versions: { light: PAPER_LIGHT, dark: PAPER_DARK },
  },
  terminal: {
    title: 'Terminal',
    summary: 'Dark page, code type and green highlights. Suits developers.',
    theme: {
      scheme: 'dark',
      colors: TERMINAL_DARK,
      cards: 'outline',
      corners: 'square',
      buttonShape: 'square',
      font: MONO,
      hover: 'lift',
    },
    versions: { light: TERMINAL_LIGHT, dark: TERMINAL_DARK },
  },
};

/**
 * A look in light, dark or the visitor's device's scheme: the look's theme
 * with that version's colours, or for 'auto' the light colours as `colors`
 * and the dark as `darkColors`. Left out, the look's own scheme.
 */
export function lookTheme(name: SiteLookName, scheme?: SiteScheme): SiteTheme {
  const look = SITE_LOOKS[name];
  if (!look) return {};
  const { light, dark } = look.versions;
  const wanted = scheme ?? look.theme.scheme ?? 'light';
  if (wanted === 'auto') {
    return {
      ...look.theme,
      scheme: 'auto',
      colors: { ...light },
      darkColors: { ...dark },
    };
  }
  return {
    ...look.theme,
    scheme: wanted,
    colors: { ...(wanted === 'dark' ? dark : light) },
  };
}

/**
 * A look's theme with a creator's own changes laid over it. Colours merge one
 * by one, so changing the accent keeps the rest of the look's colours.
 * Unknown names give back the creator's theme alone.
 */
export function siteLook(
  name: SiteLookName,
  changes: SiteTheme = {}
): SiteTheme {
  const look = SITE_LOOKS[name]?.theme ?? {};
  const colors: SiteColors = { ...look.colors, ...changes.colors };
  return {
    ...look,
    ...changes,
    ...(Object.keys(colors).length ? { colors } : {}),
  };
}
