import type { PageBackground } from '../background';
import { fixContrast } from '../contrast';
import type {
  SiteButtonShape,
  SiteCardStyle,
  SiteColors,
  SiteCorners,
  SiteHover,
  SiteTheme,
} from '../theme';

/*
 * The brand themes the example pages use: each a whole SiteTheme a creator
 * can set in the editor's Brand tab (colours, font, cards, corners, buttons,
 * hover and page background). Fonts are ones the visitor's device has, as
 * the ready-made looks use, so a page loads nothing. Every theme goes
 * through fixContrast, so an example never shows words that are hard to
 * read; stories/Examples.stories.tsx checks they pass contrastIssues as
 * written.
 */

export const FONTS = {
  sans: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  rounded: "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif",
  serif: "'Iowan Old Style', 'Palatino Linotype', Georgia, serif",
  mono: "ui-monospace, 'SF Mono', 'Cascadia Code', Menlo, monospace",
  geometric:
    "'Avenir Next', Avenir, Montserrat, 'Century Gothic', system-ui, sans-serif",
  didone: "Didot, 'Bodoni 72', 'Bodoni MT', 'Playfair Display', Georgia, serif",
} as const;

export type FontName = keyof typeof FONTS;

export const FONT_NAMES: Record<FontName, string> = {
  sans: 'a clean sans',
  rounded: 'a rounded sans',
  serif: 'a book serif',
  mono: 'a typewriter mono',
  geometric: 'a geometric sans',
  didone: 'a high-contrast fashion serif',
};

export type ExampleTheme = {
  id: string;
  /** The theme's name, as an example page names it. */
  name: string;
  /** One line on the feel, for the example's page. */
  feel: string;
  scheme: 'light' | 'dark';
  colors: SiteColors;
  font: FontName;
  /** The font for the few words set apart (the tagline's highlight). */
  display?: FontName;
  cards: SiteCardStyle;
  corners: SiteCorners;
  buttonShape: SiteButtonShape;
  hover: SiteHover;
  background?: PageBackground;
};

/** A full set of colours from the few that make a theme. */
function colors(
  bg: string,
  surface: string,
  surface2: string,
  border: string,
  text: string,
  text2: string,
  link: string,
  accent: string,
  onAccent: string
): SiteColors {
  return {
    bg,
    surface,
    surface2,
    border,
    text,
    text2,
    link,
    accent,
    onAccent,
    band: text,
    onBand: bg,
  };
}

export const THEMES: ExampleTheme[] = [
  {
    id: 'saffron',
    name: 'Saffron',
    feel: 'Warm cream and spice orange, like a well-loved kitchen.',
    scheme: 'light',
    colors: colors(
      '#fff8ef',
      '#ffffff',
      '#fdecd6',
      '#efd6b4',
      '#3b2412',
      '#6b4a2e',
      '#a83f17',
      '#c2410c',
      '#ffffff'
    ),
    font: 'serif',
    cards: 'raised',
    corners: 'soft',
    buttonShape: 'pill',
    hover: 'lift',
    background: { type: 'glow', corner: 'top-right', color: 'accent' },
  },
  {
    id: 'matcha',
    name: 'Matcha',
    feel: 'Calm greens and soft dots, fresh and unhurried.',
    scheme: 'light',
    colors: colors(
      '#f3f7ef',
      '#ffffff',
      '#e3eedb',
      '#cadcbd',
      '#1f2d1a',
      '#465a3e',
      '#356b24',
      '#3f7f2c',
      '#ffffff'
    ),
    font: 'rounded',
    cards: 'flat',
    corners: 'round',
    buttonShape: 'pill',
    hover: 'tint',
    background: { type: 'pattern', pattern: 'dots', color: 'accent' },
  },
  {
    id: 'neon-night',
    name: 'Neon night',
    feel: 'Deep night with a violet glow and glassy cards.',
    scheme: 'dark',
    colors: colors(
      '#0a0a14',
      '#15152b',
      '#1e1e3b',
      '#2f2f5a',
      '#f4f2ff',
      '#bcb8de',
      '#c4b5fd',
      '#a78bfa',
      '#0a0a14'
    ),
    font: 'geometric',
    cards: 'glass',
    corners: 'soft',
    buttonShape: 'pill',
    hover: 'glow',
    background: { type: 'glow', corner: 'top', color: 'accent', strength: 34 },
  },
  {
    id: 'ink-paper',
    name: 'Ink and paper',
    feel: 'Black ink on warm paper, sharp edges, an editorial feel.',
    scheme: 'light',
    colors: colors(
      '#faf8f3',
      '#ffffff',
      '#f0ece2',
      '#d9d1bf',
      '#1c1a17',
      '#57524a',
      '#8a3b12',
      '#1c1a17',
      '#faf8f3'
    ),
    font: 'serif',
    cards: 'outline',
    corners: 'square',
    buttonShape: 'square',
    hover: 'none',
  },
  {
    id: 'bubblegum',
    name: 'Bubblegum',
    feel: 'Playful pinks in a soft gradient, rounded everything.',
    scheme: 'light',
    colors: colors(
      '#fff0f6',
      '#ffffff',
      '#ffdcec',
      '#f7bcd6',
      '#3a0d24',
      '#733654',
      '#b3134f',
      '#c8175f',
      '#ffffff'
    ),
    font: 'rounded',
    cards: 'raised',
    corners: 'round',
    buttonShape: 'pill',
    hover: 'lift',
    background: { type: 'gradient', stops: ['bg', 'surface2'], angle: 170 },
  },
  {
    id: 'harbour',
    name: 'Harbour',
    feel: 'Sea blues and gentle waves, clear and trustworthy.',
    scheme: 'light',
    colors: colors(
      '#eef6fb',
      '#ffffff',
      '#dcecf7',
      '#bfd8eb',
      '#0c2a3e',
      '#3c5b70',
      '#0a5f96',
      '#0a6aa6',
      '#ffffff'
    ),
    font: 'sans',
    cards: 'flat',
    corners: 'soft',
    buttonShape: 'rounded',
    hover: 'tint',
    background: { type: 'pattern', pattern: 'waves', color: 'accent' },
  },
  {
    id: 'forest-night',
    name: 'Forest night',
    feel: 'Dark pine green with a bright leaf accent.',
    scheme: 'dark',
    colors: colors(
      '#0e1a14',
      '#15251d',
      '#1d3127',
      '#2d4a3a',
      '#eef6f0',
      '#a9c3b3',
      '#86efac',
      '#4ade80',
      '#0e1a14'
    ),
    font: 'sans',
    cards: 'raised',
    corners: 'soft',
    buttonShape: 'rounded',
    hover: 'lift',
    background: { type: 'glow', corner: 'bottom-left', color: 'accent' },
  },
  {
    id: 'sunset',
    name: 'Sunset',
    feel: 'Peach to coral, like the last hour of light.',
    scheme: 'light',
    colors: colors(
      '#fff5ee',
      '#ffffff',
      '#ffdfcc',
      '#f6c6aa',
      '#2d1408',
      '#683e2c',
      '#b53b09',
      '#c2410c',
      '#ffffff'
    ),
    font: 'geometric',
    cards: 'glass',
    corners: 'round',
    buttonShape: 'pill',
    hover: 'zoom',
    background: {
      type: 'gradient',
      stops: ['bg', 'surface2', 'bg'],
      angle: 160,
    },
  },
  {
    id: 'terminal',
    name: 'Terminal',
    feel: 'Green on black and a typewriter font, for builders.',
    scheme: 'dark',
    colors: colors(
      '#0b0f0c',
      '#111813',
      '#17221a',
      '#27392d',
      '#d8f5dd',
      '#93b99d',
      '#5eea83',
      '#22c55e',
      '#0b0f0c'
    ),
    font: 'mono',
    cards: 'outline',
    corners: 'square',
    buttonShape: 'square',
    hover: 'glow',
    background: { type: 'pattern', pattern: 'grid', color: 'accent' },
  },
  {
    id: 'lavender',
    name: 'Lavender',
    feel: 'Soft violet, friendly rounded type and a gentle glow.',
    scheme: 'light',
    colors: colors(
      '#f7f5ff',
      '#ffffff',
      '#ece8ff',
      '#d6cefa',
      '#231a4a',
      '#564d80',
      '#5233c9',
      '#5b3fd6',
      '#ffffff'
    ),
    font: 'rounded',
    cards: 'raised',
    corners: 'round',
    buttonShape: 'pill',
    hover: 'lift',
    background: { type: 'glow', corner: 'top', color: 'accent' },
  },
  {
    id: 'noir-gold',
    name: 'Noir and gold',
    feel: 'Charcoal and gold with a fashion serif. Quietly luxe.',
    scheme: 'dark',
    colors: colors(
      '#121110',
      '#1b1a18',
      '#252321',
      '#3d3934',
      '#f5efe4',
      '#c4b9a6',
      '#e9c46a',
      '#d4a72c',
      '#121110'
    ),
    font: 'sans',
    display: 'didone',
    cards: 'outline',
    corners: 'square',
    buttonShape: 'square',
    hover: 'tint',
  },
  {
    id: 'coral-pop',
    name: 'Coral pop',
    feel: 'White page, bright coral and bold rings. Loud in a good way.',
    scheme: 'light',
    colors: colors(
      '#ffffff',
      '#fff7f4',
      '#ffe9e2',
      '#ffcfc0',
      '#1f1312',
      '#5b4442',
      '#c2321b',
      '#d63a1f',
      '#ffffff'
    ),
    font: 'geometric',
    cards: 'flat',
    corners: 'round',
    buttonShape: 'pill',
    hover: 'lift',
    background: { type: 'pattern', pattern: 'rings', color: 'accent' },
  },
  {
    id: 'deep-sky',
    name: 'Deep sky',
    feel: 'Night blue fading to indigo, with sky-blue buttons.',
    scheme: 'dark',
    colors: colors(
      '#0b1736',
      '#12224a',
      '#1b2f60',
      '#2b4278',
      '#eef3ff',
      '#b3c2e6',
      '#93c5fd',
      '#60a5fa',
      '#0b1736'
    ),
    font: 'sans',
    cards: 'glass',
    corners: 'soft',
    buttonShape: 'pill',
    hover: 'glow',
    background: { type: 'gradient', stops: ['bg', 'surface2'], angle: 180 },
  },
  {
    id: 'sand',
    name: 'Sand',
    feel: 'Linen and bronze, the calm of a slow morning.',
    scheme: 'light',
    colors: colors(
      '#f6f1ea',
      '#fffdf9',
      '#ece3d6',
      '#d8c9b4',
      '#2e261d',
      '#62574a',
      '#7a5523',
      '#8a5d22',
      '#ffffff'
    ),
    font: 'serif',
    cards: 'flat',
    corners: 'soft',
    buttonShape: 'rounded',
    hover: 'tint',
  },
  {
    id: 'mint',
    name: 'Mint',
    feel: 'Fresh mint and clean dots, bright and healthy.',
    scheme: 'light',
    colors: colors(
      '#effcf7',
      '#ffffff',
      '#d9f6ea',
      '#b5e5d0',
      '#0f2e24',
      '#3c5f53',
      '#046c4e',
      '#047857',
      '#ffffff'
    ),
    font: 'rounded',
    cards: 'raised',
    corners: 'round',
    buttonShape: 'pill',
    hover: 'lift',
    background: { type: 'pattern', pattern: 'dots', color: 'accent' },
  },
  {
    id: 'highlighter',
    name: 'Highlighter',
    feel: 'Yellow paper, black outlines, square buttons. Bold and blunt.',
    scheme: 'light',
    colors: colors(
      '#fff9d6',
      '#ffffff',
      '#fff0a3',
      '#1a1600',
      '#1a1600',
      '#4d4720',
      '#5c4d00',
      '#1a1600',
      '#ffe14d'
    ),
    font: 'geometric',
    cards: 'outline',
    corners: 'square',
    buttonShape: 'square',
    hover: 'lift',
  },
  {
    id: 'rose-wine',
    name: 'Rosé',
    feel: 'Blush pink and wine red with an elegant serif.',
    scheme: 'light',
    colors: colors(
      '#fbf3f4',
      '#ffffff',
      '#f4e1e4',
      '#e5c1c8',
      '#3a1219',
      '#703e47',
      '#9f1239',
      '#be123c',
      '#ffffff'
    ),
    font: 'serif',
    display: 'didone',
    cards: 'raised',
    corners: 'soft',
    buttonShape: 'pill',
    hover: 'zoom',
    background: { type: 'glow', corner: 'top-left', color: 'accent' },
  },
  {
    id: 'gallery-white',
    name: 'Gallery white',
    feel: 'Near-white walls and black type. The work does the talking.',
    scheme: 'light',
    colors: colors(
      '#f6f6f7',
      '#ffffff',
      '#e8e8eb',
      '#d4d4d8',
      '#09090b',
      '#52525b',
      '#18181b',
      '#18181b',
      '#ffffff'
    ),
    font: 'geometric',
    cards: 'flat',
    corners: 'square',
    buttonShape: 'rounded',
    hover: 'zoom',
  },
  {
    id: 'aurora',
    name: 'Aurora',
    feel: 'Midnight purple shifting slowly, with orchid buttons.',
    scheme: 'dark',
    colors: colors(
      '#0c0a1d',
      '#17132f',
      '#221c44',
      '#3a3168',
      '#f3f0ff',
      '#bdb5e6',
      '#f0abfc',
      '#e879f9',
      '#0c0a1d'
    ),
    font: 'geometric',
    cards: 'glass',
    corners: 'round',
    buttonShape: 'pill',
    hover: 'glow',
    background: {
      type: 'gradient',
      stops: ['bg', 'surface2', 'bg'],
      angle: 135,
      move: true,
    },
  },
  {
    id: 'terracotta',
    name: 'Terracotta',
    feel: 'Baked clay and cream, handmade and warm.',
    scheme: 'light',
    colors: colors(
      '#fbf2ec',
      '#fffaf6',
      '#f3dfd2',
      '#e3c2ad',
      '#3a1f14',
      '#6b4637',
      '#963c1b',
      '#a8481f',
      '#ffffff'
    ),
    font: 'rounded',
    cards: 'flat',
    corners: 'round',
    buttonShape: 'pill',
    hover: 'tint',
    background: { type: 'pattern', pattern: 'waves', color: 'accent' },
  },
  // Two Christmas themes (17 Dec 2026), for the Christmas example pages.
  // They're in no category's rotation, so no earlier example's theme moves.
  {
    id: 'christmas-eve',
    name: 'Christmas Eve',
    feel: 'Deep pine green with cranberry and gold, under twinkling stars.',
    scheme: 'dark',
    colors: colors(
      '#0f1f17',
      '#16291f',
      '#1f3a2c',
      '#2f5240',
      '#fbf5e9',
      '#d8cbb0',
      '#f3c969',
      '#d12f42',
      '#ffffff'
    ),
    font: 'serif',
    cards: 'raised',
    corners: 'soft',
    buttonShape: 'pill',
    hover: 'glow',
    background: {
      type: 'pattern',
      pattern: 'stars',
      color: 'link',
      opacity: 18,
      move: true,
    },
  },
  {
    id: 'snowfall',
    name: 'Snowfall',
    feel: 'Snowy white with berry red and pine, and snow drifting down.',
    scheme: 'light',
    colors: colors(
      '#fbfaf7',
      '#ffffff',
      '#f1ece4',
      '#e2d9cc',
      '#1f2b24',
      '#4c5a51',
      '#1f6b45',
      '#b3122e',
      '#ffffff'
    ),
    font: 'rounded',
    display: 'serif',
    cards: 'raised',
    corners: 'round',
    buttonShape: 'pill',
    hover: 'lift',
    background: {
      type: 'pattern',
      pattern: 'dots',
      color: 'accent',
      opacity: 10,
      drift: 'down',
      driftSpeed: 'slowest',
    },
  },
];

/** The SiteTheme a creator would set for an example's theme. */
export function siteThemeOf(theme: ExampleTheme): SiteTheme {
  return fixContrast({
    scheme: theme.scheme,
    colors: theme.colors,
    font: FONTS[theme.font],
    displayFont: FONTS[theme.display ?? theme.font],
    cards: theme.cards,
    corners: theme.corners,
    buttonShape: theme.buttonShape,
    hover: theme.hover,
    ...(theme.background ? { background: theme.background } : {}),
  });
}

export function themeById(id: string): ExampleTheme {
  return THEMES.find((theme) => theme.id === id) ?? THEMES[0];
}

const CARD_WORDS: Record<SiteCardStyle, string> = {
  flat: 'flat cards',
  outline: 'outlined cards',
  raised: 'raised cards with a soft shadow',
  glass: 'see-through glass cards',
};
const CORNER_WORDS: Record<SiteCorners, string> = {
  square: 'square corners',
  soft: 'soft corners',
  round: 'round corners',
};
const BUTTON_WORDS: Record<SiteButtonShape, string> = {
  square: 'square buttons',
  rounded: 'rounded buttons',
  pill: 'pill buttons',
};

/** The page background in a few words, or null for a plain page. */
export function backgroundWords(theme: ExampleTheme): string | null {
  const background = theme.background;
  if (!background) return null;
  if (background.type === 'glow') return 'a glow of the accent colour';
  if (background.type === 'gradient')
    return background.move ? 'a slowly moving gradient' : 'a soft gradient';
  if (background.type === 'pattern')
    return `a faint ${background.pattern} pattern`;
  return 'a dimmed picture';
}

/** The parts of a theme a creator sets, as short facts. */
export function themeFacts(theme: ExampleTheme): string[] {
  return [
    `${theme.scheme === 'dark' ? 'Dark' : 'Light'} page`,
    `${FONT_NAMES[theme.font].replace(/^an? /, '')}${theme.display ? `, with ${FONT_NAMES[theme.display]} for highlights` : ''}`,
    CARD_WORDS[theme.cards],
    CORNER_WORDS[theme.corners],
    BUTTON_WORDS[theme.buttonShape],
    backgroundWords(theme) ?? 'plain background',
  ].map((fact) => fact.charAt(0).toUpperCase() + fact.slice(1));
}
