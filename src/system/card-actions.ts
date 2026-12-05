import { filled } from './filled';
import type { LinkBehavior } from './href';

/*
 * Buttons inside a card (C2 of the Gui Paulino clone test, 5 Dec 2026): a
 * card can carry up to two buttons of its own under its words, as "Watch
 * trailer" and "Buy ticket" on an event, or "Read more" under a text. One
 * shared setting (CARD_ACTIONS_SETTINGS in settings.ts) on every card that
 * takes them, drawn by the CardActions molecule. No buttons set, nothing is
 * drawn, so pages that have none look as they did.
 */

/** How a card's button looks: the same styles as every button on a page. */
export const CARD_BUTTON_STYLES = ['solid', 'outline', 'soft', 'text'] as const;
export type CardButtonStyle = (typeof CARD_BUTTON_STYLES)[number];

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
