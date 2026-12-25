import { mixHex } from './contrast';
import { isSafeColor } from './safe-color';

/*
 * A shadow, a see-through or frosted fill and a shaped edge (ui#365,
 * ui#366), shared by a link row's style (`rowStyle`, row-style.ts) and a
 * section's button style (`buttonStyle`, button-style.ts):
 *
 *   <LinkList rowStyle={{ fill: '#ffffff', shadowColor: '#000000',
 *     shadowX: 4, shadowY: 4, edge: 'torn', edgeDepth: 6 }} />
 *
 * - Shadow: colour, strength, blur and X and Y offset, as a section's own
 *   surface shadow takes them. Blur 0 is a hard shadow, which shrinks
 *   toward the row as it's pressed, so a tap still reads.
 * - See-through and frosted: the fill drawn at a strength under 100%, and a
 *   blur of whatever is behind it. Both need a fill colour.
 * - Edge: the top and bottom edges drawn wavy, scalloped, zigzag or torn,
 *   to a depth in px. The fill, the line and the shadow are drawn on the
 *   row's own ::before, masked to the shape, so the row keeps its HTML, its
 *   tap size, its words and its focus ring. Torn edges come from one fixed
 *   outline, so they draw the same on every visit.
 *
 * Each field set becomes a CSS variable (`--row-…` or `--button-…`) and a
 * word in the style's data attribute; tokens.css applies only the words it
 * finds. With none of these set, nothing is written, so a page saved before
 * draws exactly as it did.
 */

export const EDGE_SHAPES = [
  'straight',
  'wavy',
  'scalloped',
  'zigzag',
  'torn',
] as const;
export type EdgeShape = (typeof EDGE_SHAPES)[number];

/** The limits of each number, as a section's surface shadow has them. */
export const FILL_EFFECT_LIMITS = {
  shadowOpacity: { min: 0, max: 100 },
  shadowBlur: { min: 0, max: 64 },
  shadowX: { min: -32, max: 32 },
  shadowY: { min: -32, max: 64 },
  fillOpacity: { min: 10, max: 100 },
  frost: { min: 0, max: 24 },
  edgeDepth: { min: 2, max: 12 },
} as const;

/** The depth of an edge with none given, in px. */
export const DEFAULT_EDGE_DEPTH = 6;

/**
 * Under this strength a see-through fill shows more of what's behind it
 * than of itself, so the words keep the page's own colours (which are made
 * to read on the page) instead of the ink picked for the fill.
 */
export const SEE_THROUGH_INK_FROM = 60;

export type FillEffects = {
  /** A shadow in this colour. */
  shadowColor?: string;
  /** The shadow's strength, in percent; 100 if a colour is set and this isn't. */
  shadowOpacity?: number;
  /** In px; 0 is a hard shadow. */
  shadowBlur?: number;
  /** In px, to the right (negative: to the left). */
  shadowX?: number;
  /** In px, down (negative: up). */
  shadowY?: number;
  /** The fill's strength in percent: under 100 shows what's behind it. */
  fillOpacity?: number;
  /** A blur of what's behind a see-through fill, in px. */
  frost?: number;
  /** The shape of the top and bottom edges. */
  edge?: EdgeShape;
  /** How deep the edge's shape is, in px. */
  edgeDepth?: number;
};

/** The fields of the effects, in the order an editor shows them. */
export function fillEffectFields(of: 'row' | 'button') {
  const thing = of === 'row' ? 'rows' : 'buttons';
  return [
    {
      name: 'fillOpacity',
      label: 'Fill strength',
      type: 'number',
      min: FILL_EFFECT_LIMITS.fillOpacity.min,
      max: FILL_EFFECT_LIMITS.fillOpacity.max,
      step: 5,
      unit: '%',
      control: 'slider',
      help: `Under 100% the ${thing} show what’s behind them. Blank is a solid fill.`,
      when: { field: 'fill', filled: true },
    },
    {
      name: 'frost',
      label: 'Frosted blur',
      type: 'number',
      min: FILL_EFFECT_LIMITS.frost.min,
      max: FILL_EFFECT_LIMITS.frost.max,
      step: 1,
      unit: 'px',
      control: 'slider',
      help: 'Blurs whatever is behind a see-through fill, like frosted glass.',
      when: { field: 'fill', filled: true },
    },
    {
      name: 'shadowColor',
      label: 'Shadow colour',
      type: 'colour',
      help: 'A shadow under the ' + thing + '. Blank is no shadow.',
    },
    {
      name: 'shadowOpacity',
      label: 'Shadow strength',
      type: 'number',
      min: FILL_EFFECT_LIMITS.shadowOpacity.min,
      max: FILL_EFFECT_LIMITS.shadowOpacity.max,
      step: 5,
      unit: '%',
      control: 'slider',
      when: { field: 'shadowColor', filled: true },
    },
    {
      name: 'shadowBlur',
      label: 'Shadow blur',
      type: 'number',
      min: FILL_EFFECT_LIMITS.shadowBlur.min,
      max: FILL_EFFECT_LIMITS.shadowBlur.max,
      step: 1,
      unit: 'px',
      control: 'slider',
      help: '0 is a hard shadow, which moves in a little as it’s pressed.',
      when: { field: 'shadowColor', filled: true },
    },
    {
      name: 'shadowX',
      label: 'Shadow across',
      type: 'number',
      min: FILL_EFFECT_LIMITS.shadowX.min,
      max: FILL_EFFECT_LIMITS.shadowX.max,
      step: 1,
      unit: 'px',
      control: 'slider',
      when: { field: 'shadowColor', filled: true },
    },
    {
      name: 'shadowY',
      label: 'Shadow down',
      type: 'number',
      min: FILL_EFFECT_LIMITS.shadowY.min,
      max: FILL_EFFECT_LIMITS.shadowY.max,
      step: 1,
      unit: 'px',
      control: 'slider',
      when: { field: 'shadowColor', filled: true },
    },
    {
      name: 'edge',
      label: 'Edge shape',
      type: 'choice',
      options: EDGE_SHAPES,
      optionLabels: {
        straight: 'Straight',
        wavy: 'Wavy',
        scalloped: 'Scalloped',
        zigzag: 'Zigzag',
        torn: 'Torn paper',
      },
      control: 'tiles',
      help:
        of === 'row'
          ? 'The top and bottom edges. The fill, line and shadow follow the shape.'
          : 'The top and bottom edges of filled buttons. The fill and shadow follow the shape.',
    },
    {
      name: 'edgeDepth',
      label: 'Edge depth',
      type: 'number',
      min: FILL_EFFECT_LIMITS.edgeDepth.min,
      max: FILL_EFFECT_LIMITS.edgeDepth.max,
      step: 1,
      unit: 'px',
      control: 'slider',
      help: `How deep the shape cuts in. Blank is ${DEFAULT_EDGE_DEPTH} px.`,
      when: { field: 'edge', is: ['wavy', 'scalloped', 'zigzag', 'torn'] },
    },
  ] as const;
}

function within(value: unknown, { min, max }: { min: number; max: number }) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
  return Math.min(max, Math.max(min, Math.round(value)));
}

/**
 * The effects with only what a page can use: every field checked. A shadow
 * needs its colour, and a see-through or frosted fill a fill colour (given
 * as `hasFill`); a straight edge is what a row has unset, so it's left out.
 */
export function cleanFillEffects(
  raw: Record<string, unknown>,
  { hasFill }: { hasFill: boolean }
): FillEffects {
  const clean: FillEffects = {};
  const shadowColor = raw.shadowColor;
  if (typeof shadowColor === 'string' && isSafeColor(shadowColor)) {
    clean.shadowColor = shadowColor.trim();
    clean.shadowOpacity =
      within(raw.shadowOpacity, FILL_EFFECT_LIMITS.shadowOpacity) ?? 100;
    clean.shadowBlur =
      within(raw.shadowBlur, FILL_EFFECT_LIMITS.shadowBlur) ?? 0;
    clean.shadowX = within(raw.shadowX, FILL_EFFECT_LIMITS.shadowX) ?? 0;
    clean.shadowY = within(raw.shadowY, FILL_EFFECT_LIMITS.shadowY) ?? 0;
  }
  if (hasFill) {
    const opacity = within(raw.fillOpacity, FILL_EFFECT_LIMITS.fillOpacity);
    if (opacity !== undefined && opacity < 100) clean.fillOpacity = opacity;
    const frost = within(raw.frost, FILL_EFFECT_LIMITS.frost);
    if (frost) clean.frost = frost;
  }
  if (EDGE_SHAPES.includes(raw.edge as EdgeShape) && raw.edge !== 'straight') {
    clean.edge = raw.edge as EdgeShape;
    clean.edgeDepth =
      within(raw.edgeDepth, FILL_EFFECT_LIMITS.edgeDepth) ?? DEFAULT_EDGE_DEPTH;
  }
  return clean;
}

/** A colour at a strength in percent, as CSS: exactly the colour at 100. */
export function atStrength(color: string, percent: number | undefined) {
  return percent === undefined || percent >= 100
    ? color
    : `color-mix(in srgb, ${color} ${percent}%, transparent)`;
}

/**
 * The colour a see-through fill reads as over what's behind it, as
 * #rrggbb, for a contrast check. Exactly the fill when it's solid or
 * nothing behind is known.
 */
export function fillAsSeen(
  fill: string,
  percent: number | undefined,
  behind: string | undefined
): string {
  if (percent === undefined || percent >= 100 || !behind) return fill;
  return mixHex(fill, percent / 100, behind) ?? fill;
}

/**
 * The CSS variables and the words for the effects, with the variables
 * named for the row or the button (`--row-shadow`, `--button-shadow`).
 * The fill's own strength is written by the style itself, with its fill.
 */
export function fillEffectVars(
  clean: FillEffects,
  prefix: '--row' | '--button'
): { vars: Record<string, string>; words: string[] } {
  const vars: Record<string, string> = {};
  const words: string[] = [];
  if (clean.shadowColor) {
    const color = atStrength(clean.shadowColor, clean.shadowOpacity);
    const x = clean.shadowX ?? 0;
    const y = clean.shadowY ?? 0;
    const blur = clean.shadowBlur ?? 0;
    vars[`${prefix}-shadow`] = `${x}px ${y}px ${blur}px ${color}`;
    words.push('shadow');
    // A hard shadow is the row lifted off the page: pressing it moves the
    // row half way down onto its shadow, so a tap reads without the hover.
    if (blur === 0 && (x || y)) {
      const half = (n: number) => Math.round(n / 2);
      vars[`${prefix}-shadow-pressed`] =
        `${x - half(x)}px ${y - half(y)}px 0px ${color}`;
      vars[`${prefix}-press`] = `${half(x)}px ${half(y)}px`;
      words.push('shadow-hard');
    }
  }
  if (clean.frost) {
    vars[`${prefix}-frost`] = `${clean.frost}px`;
    words.push('frost');
  }
  if (clean.edge) {
    vars[`${prefix}-edge-depth`] = `${clean.edgeDepth ?? DEFAULT_EDGE_DEPTH}px`;
    words.push('edge', `edge-${clean.edge}`);
    // tokens.css draws the line and the shadow around the row only when its
    // fill hides them inside the shape (ui#560).
    if (clean.fillOpacity !== undefined || clean.frost)
      words.push('edge-glass');
  }
  return { vars, words };
}
