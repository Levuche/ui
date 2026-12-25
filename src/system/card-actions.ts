import { filled } from './filled';
import type { LinkBehavior } from './href';
import type { SiteIconName } from './site-icons';

/*
 * Buttons inside a card (C2 of the reference page rebuild test, 5 Dec 2026): a
 * card can carry up to two buttons of its own under its words, as "Watch
 * trailer" and "Buy ticket" on an event, or "Read more" under a text. One
 * shared setting (CARD_ACTIONS_SETTINGS in settings.ts) on every card that
 * takes them, drawn by the CardActions molecule. No buttons set, nothing is
 * drawn, so pages that have none look as they did.
 */

/** How a card's button looks: the same styles as every button on a page. */
export const CARD_BUTTON_STYLES = ['solid', 'outline', 'soft', 'text'] as const;
export type CardButtonStyle = (typeof CARD_BUTTON_STYLES)[number];

/**
 * How wide a card's button is: as wide as its words, or across the card
 * (gap 1 of the reference page rebuild, 6 Dec 2026). Left out, as its words.
 */
export const CARD_BUTTON_WIDTHS = ['fit', 'full'] as const;
export type CardButtonWidth = (typeof CARD_BUTTON_WIDTHS)[number];

/** The most buttons a card takes: a main one and a second. */
export const MAX_CARD_ACTIONS = 2;

/** One button in a card, as the creator sets it. */
export type CardAction = LinkBehavior & {
  /** The button's words, as "Buy ticket". */
  label: string;
  /** Where it goes. */
  href: string;
  /** Left out, the first button is filled and the second an outline. */
  style?: CardButtonStyle;
  /** Left out, as wide as its words. */
  width?: CardButtonWidth;
  /**
   * Ends the button with an arrow; across the card, the words go to the
   * start and the arrow to the far end.
   */
  arrow?: boolean;
  /**
   * An icon from the set before the words (ui#325), in the button's own
   * text colour. Left out, or a name not in the set, the button has none.
   */
  icon?: SiteIconName;
  /**
   * The creator's own icon before the words (ui#325): an SVG cleanOwnIcon
   * wrote, in the button's own text colour. It wins over `icon`; anything
   * that isn't a clean icon draws nothing.
   */
  iconSvg?: string;
};

/** A button ready to draw, with its place in the list kept for edit marks. */
export type ShownCardAction = CardAction & {
  style: CardButtonStyle;
  /** Its place in the creator's list, for `actions.<index>.label`. */
  index: number;
};

/**
 * The buttons a card draws: those with words, at most two, each with its
 * style worked out. The first one shown is the main button. Anything that
 * isn't a list of buttons (a saved page could hold anything) shows none.
 */
export function cardActions(actions: unknown): ShownCardAction[] {
  if (!Array.isArray(actions)) return [];
  const shown: ShownCardAction[] = [];
  actions.forEach((item: unknown, index) => {
    if (shown.length >= MAX_CARD_ACTIONS) return;
    if (!item || typeof item !== 'object') return;
    const action = item as Partial<CardAction>;
    if (typeof action.label !== 'string' || !filled(action.label)) return;
    if (typeof action.href !== 'string' || !filled(action.href)) return;
    const style = CARD_BUTTON_STYLES.includes(action.style as CardButtonStyle)
      ? (action.style as CardButtonStyle)
      : shown.length === 0
        ? 'solid'
        : 'outline';
    shown.push({
      ...action,
      label: action.label,
      href: action.href,
      style,
      index,
    });
  });
  return shown;
}
