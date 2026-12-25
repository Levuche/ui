import type { BlockBadge } from './badge';
import type { ButtonStyle } from './button-style';
import type { BlockShadow } from './look';
import type { BlockSurface } from './surface';

/*
 * What every section takes from the page unless it sets its own (ui#323):
 * a shadow, a card style, a button style and a badge style, set once in
 * SiteTheme.sectionDefaults instead of on each section.
 *
 * <CreatorTheme> hands them to the blocks inside through the page's
 * settings (page-context.tsx), and <Block> draws each section with its own
 * look over the page's, over the block's own defaults (withSectionDefaults
 * in look.ts):
 *
 * - shadow: on every section that's a card (any tone but plain)
 * - surface (the card style): on every section in the usual card colour
 *   (tone `surface`, the default); a section with its own card style keeps
 *   it whole, since its fill decides which of the rest apply
 * - buttonStyle: on every section's buttons, field by field, so a section
 *   that changes only its corners keeps the page's colours
 * - badge: the look of every badge (colour, style, place, tilt, line,
 *   size, spacing, capitals), field by field; the words and the date stay
 *   each badge's own
 *
 * Each value goes through the same checks as a section's own (lookProps,
 * cleanBadge), so a saved page holding anything draws safely. Nothing set,
 * nothing changes: every section draws exactly as before.
 */

/** The parts of a badge that are its look, not its words or its date. */
export const BADGE_LOOK_KEYS = [
  'color',
  'darkColor',
  'style',
  'place',
  'corner',
  'tilt',
  'line',
  'lineWidth',
  'size',
  'spacing',
  'caps',
  'x',
  'y',
] as const satisfies readonly (keyof BlockBadge)[];

/** A badge's look, for every badge on the page. */
export type BadgeLook = Partial<
  Pick<BlockBadge, (typeof BADGE_LOOK_KEYS)[number]>
>;

/** What every section takes from the page unless it sets its own. */
export type SectionDefaults = {
  shadow?: BlockShadow;
  surface?: BlockSurface;
  buttonStyle?: ButtonStyle;
  badge?: BadgeLook;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The keys of `value` that hold something, so they can be laid over others. */
export const given = (value: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(value).filter(
      ([, entry]) => entry !== undefined && entry !== null && entry !== ''
    )
  );

/** Whether the page sets anything for its sections. */
export function hasSectionDefaults(value: unknown): value is SectionDefaults {
  return (
    isRecord(value) &&
    (['shadow', 'surface', 'buttonStyle', 'badge'] as const).some(
      (key) => value[key] !== undefined && value[key] !== null
    )
  );
}

/**
 * A badge with the page's badge look under its own: its words and date as
 * they are, each look field its own where set, else the page's. Anything
 * that isn't a badge comes back as it is, for cleanBadge to turn away.
 */
export function withBadgeLook(badge: unknown, page: unknown): unknown {
  if (!isRecord(badge) || !hasSectionDefaults(page) || !isRecord(page.badge)) {
    return badge;
  }
  const look = Object.fromEntries(
    BADGE_LOOK_KEYS.filter((key) => page.badge![key] !== undefined).map(
      (key) => [key, page.badge![key]]
    )
  );
  return { ...look, ...given(badge) };
}
