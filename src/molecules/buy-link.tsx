import type { ReactNode } from 'react';
import {
  SiteLinkButton,
  type SiteButtonSize,
  type SiteButtonVariant,
} from '../atoms/button';
import { cn } from '../system/cn';
import { editable, editPath } from '../system/edit';
import { sameSitePath } from '../system/href';
import { usePageWords } from '../system/page-words';
import type { SellLabels, SellState } from '../system/sell';

type Closed = Exclude<SellState, 'idle'>;

/** Each closed state's words. */
const CLOSED = {
  sold_out: 'soldOut',
  unavailable: 'unavailable',
  not_taking_orders: 'notTakingOrders',
} as const satisfies Record<Closed, keyof SellLabels>;

/**
 * The buy control of a creator's page: a plain link to the app's buy page
 * (`/buy/<section>` on the creator's own address), in the site's button
 * look. A creator's page runs no script, so it is never a button.
 *
 * When the item can't be bought it is a label, not a link: "Sold out",
 * "Not on sale right now" or "Not taking orders right now". With no
 * `href` (the app gave none, or it isn't a path on this site) it says it
 * isn't on sale, so a page never shows a press that goes nowhere.
 * `waiting` shows the words as a hint, for a block where the visitor still
 * has to choose, such as a time.
 */
export function BuyLink({
  href,
  state = 'idle',
  labels,
  action = 'buy',
  variant,
  size,
  fullWidth = true,
  arrow = false,
  waiting = false,
  className,
  edit = {},
  children,
}: {
  /** The buy page, a path on this site such as "/buy/b1". */
  href?: string | null;
  state?: SellState;
  labels?: Partial<SellLabels>;
  /** The press's name in tracking, such as "buy" or "book". */
  action?: string;
  variant?: SiteButtonVariant;
  size?: SiteButtonSize;
  fullWidth?: boolean;
  /** Ends the live link with an arrow (see ButtonLook). */
  arrow?: boolean;
  /** The visitor has to choose first: the words show as a hint. */
  waiting?: boolean;
  className?: string;
  /**
   * Edit mode paths (see edit.ts): `sell`, what it sells, on the link and
   * the label; `labels`, the base path of the words, as "sellLabels".
   */
  edit?: { sell?: string; labels?: string };
  /** The words on the link, as "Buy". */
  children: ReactNode;
}) {
  const words = usePageWords('sell', labels);
  const path = sameSitePath(href);
  // A state the page doesn't know (an old one, as "error") reads as not on
  // sale, never as a live press.
  const closed: Closed | null =
    state === 'idle'
      ? path
        ? null
        : 'unavailable'
      : Object.hasOwn(CLOSED, state)
        ? state
        : 'unavailable';
  if (closed) {
    const key = CLOSED[closed];
    return (
      <span
        {...editable(edit.sell, 'setting')}
        data-sell-state={closed}
        data-part="button"
        className={cn(
          'border-site-border text-site-text-2 rounded-site-button min-h-control inline-flex items-center justify-center border-2 border-dashed px-4 text-center text-sm font-semibold',
          fullWidth && 'w-full',
          className
        )}
      >
        <span {...editable(editPath(edit.labels ?? null, key))}>
          {words[key]}
        </span>
      </span>
    );
  }
  if (waiting) {
    return (
      <span
        {...editable(edit.sell, 'setting')}
        className={cn(
          'text-site-text-2 min-h-control inline-flex items-center justify-center text-center text-sm',
          fullWidth && 'w-full',
          className
        )}
      >
        {children}
      </span>
    );
  }
  return (
    <SiteLinkButton
      {...editable(edit.sell, 'setting')}
      href={path}
      newTab={false}
      variant={variant}
      size={size}
      fullWidth={fullWidth}
      arrow={arrow}
      action={action}
      className={className}
    >
      {children}
    </SiteLinkButton>
  );
}
