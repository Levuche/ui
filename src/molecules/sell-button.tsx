import type { ReactNode } from 'react';
import {
  SiteLinkButton,
  type SiteButtonSize,
  type SiteButtonVariant,
} from '../atoms/button';
import { editable, type EditPaths } from '../system/edit';
import type { LinkBehavior } from '../system/href';
import {
  cleanItemSell,
  sellJson,
  type ItemSell,
  type SellLabels,
  type SellState,
} from '../system/sell';
import { BuyLink } from './buy-link';

/** What `renderBuy` gets, to draw the app's own buy control in its place. */
export type BuyRender = {
  sell: ItemSell;
  state: SellState;
  /** The words the block's own link would show. */
  label: ReactNode;
  /** The press's name, such as "buy" or "book". */
  action: string;
  /** The buy page the block would link to (`buyHref`), if the app gave one. */
  href?: string;
  /**
   * True until the visitor has chosen what the press needs, such as a time.
   * The app's control should be off while it is.
   */
  disabled: boolean;
};

/** The props every selling block shares. */
export type SellProps = {
  /**
   * The creator's own item, from this page's products. Plans and credit
   * packs (Levuche's own catalog) are refused: the block then shows its
   * `href` link, or nothing to buy.
   */
  sell?: ItemSell;
  /** Where the sale stands, from the app. */
  sellState?: SellState;
  sellLabels?: Partial<SellLabels>;
  /**
   * The buy page the press links to, from the app: a path on the creator's
   * own address, such as "/buy/<section id>". Without it the block says the
   * item isn't on sale, never a press that goes nowhere.
   */
  buyHref?: string;
  /** Draws the app's own buy control instead of the block's link. */
  renderBuy?: (buy: BuyRender) => ReactNode;
};

/**
 * The buy control of a selling block. With `sell`, a plain link to the
 * app's buy page (`buyHref`, see BuyLink): no script, no data on the page
 * about what it sells. `sellState` turns it into a label when the item is
 * sold out or not on sale. Without `sell`, a link to `href`.
 */
export function SellButton({
  sell,
  sellState = 'idle',
  sellLabels,
  buyHref,
  renderBuy,
  href,
  action = 'buy',
  variant,
  size,
  fullWidth = true,
  arrow = false,
  className,
  disabled = false,
  edit = {},
  children,
  newTab,
  sponsored,
  nofollow,
  opens,
}: SellProps &
  LinkBehavior & {
    href?: string | null;
    action?: string;
    variant?: SiteButtonVariant;
    size?: SiteButtonSize;
    fullWidth?: boolean;
    /** Ends the button with an arrow (see ButtonLook). */
    arrow?: boolean;
    className?: string;
    /** Off until the visitor has chosen, such as a time. */
    disabled?: boolean;
    /**
     * The setting paths of the link and of what it sells, for edit mode
     * (see edit.ts). Mark the button's words where they're passed in.
     */
    edit?: EditPaths<'href' | 'sell'>;
    children: ReactNode;
  }) {
  const item = sell ? cleanItemSell(sell) : null;
  if (item) {
    if (renderBuy) {
      return (
        <>
          {renderBuy({
            sell: item,
            state: sellState,
            label: children,
            action,
            href: buyHref,
            disabled,
          })}
        </>
      );
    }
    return (
      <BuyLink
        href={buyHref}
        state={sellState}
        labels={sellLabels}
        action={action}
        variant={variant}
        size={size}
        fullWidth={fullWidth}
        arrow={arrow}
        waiting={disabled}
        className={className}
        edit={{ sell: edit.sell, labels: 'sellLabels' }}
      >
        {children}
      </BuyLink>
    );
  }
  if (!href) return null;
  return (
    <SiteLinkButton
      {...editable(edit.href, 'link')}
      href={href}
      variant={variant}
      size={size}
      fullWidth={fullWidth}
      arrow={arrow}
      action={action}
      newTab={newTab}
      sponsored={sponsored}
      nofollow={nofollow}
      opens={opens}
      className={className}
    >
      {children}
    </SiteLinkButton>
  );
}

/** A hidden field that carries what a form sells, for its server action. */
export function SellField({ sell }: { sell?: ItemSell }) {
  const json = sellJson(sell);
  return json ? <input type="hidden" name="sell" value={json} /> : null;
}
