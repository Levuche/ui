import { Block } from '../atoms/block';
import { HeartIcon } from '../atoms/icons';
import { BuyLink } from '../molecules/buy-link';
import { editable, editPath } from '../system/edit';
import { filled } from '../system/filled';
import { sameSitePath } from '../system/href';
import { usePageWords } from '../system/page-words';
import {
  minorDigits,
  tipAmounts,
  type SellLabels,
  type SellState,
  type TipAmount,
} from '../system/sell';
import { WORDS_EN } from '../system/words/en';
import {
  TipJarForm,
  type TipJarFormProps,
  type TipJarLabels,
} from './tip-jar-form';

export type { TipJarLabels } from './tip-jar-form';
export type { TipAmount } from '../system/sell';

export const TIP_JAR_LABELS: TipJarLabels = WORDS_EN.tipJar;

/** Amounts a new tip jar starts with, in minor units: $3, $5 and $10. */
const MINOR_AMOUNTS = [300, 500, 1000];

/**
 * The currency's sign ("$", "¥", "€") and how many minor units make one
 * (100, or 1 for JPY), or undefined for a code Intl doesn't know.
 */
function currencyOf(currency: string, locale?: string) {
  try {
    const format = new Intl.NumberFormat(locale ?? 'en-US', {
      style: 'currency',
      currency: currency.trim().toUpperCase(),
      currencyDisplay: 'narrowSymbol',
    });
    const sign = format
      .formatToParts(0)
      .find((part) => part.type === 'currency')?.value;
    return sign ? { sign, unit: 10 ** minorDigits(currency) } : undefined;
  } catch {
    return undefined;
  }
}

/**
 * A tip jar: a few amounts to tip, and a link to pick any other amount.
 *
 * On a creator's page, which runs no script and posts no form, each amount
 * is a plain link to the item's buy page (BuyLink), where the fan confirms
 * the amount or types their own. The app gives the amounts as links
 * (`{ label, buyHref }`, see `tipAmounts`), or gives `buyHref` and
 * `currencyCode` with the amounts in minor units and the block writes them.
 * "Other amount" links to `otherHref`, or to the buy page itself. When the
 * item can't be bought (`sellState`), the block says so in BuyLink's words
 * instead of the amounts.
 *
 * With none of those (no links, no buy page and no closed state), as in the
 * editor's preview of a page saved before, it shows the amounts as the old
 * form drew them: whole numbers after the typed `currency`, or minor units
 * of the product's `currencyCode`, which wins over a typed sign. A page
 * that takes the tip itself, with a script, uses TipJarForm.
 */
export function TipJar({
  title: titleProp,
  detail,
  icon,
  amounts: amountsProp,
  buyHref,
  otherHref,
  currencyCode,
  locale,
  sellState = 'idle',
  sellLabels,
  allowOther = true,
  buttonLabel: buttonLabelProp,
  labels,
  currency,
  sell,
  ...root
}: Omit<
  TipJarFormProps,
  'amounts' | 'defaultAmount' | 'status' | 'onSubmit' | 'action'
> & {
  /**
   * The amounts: links the app drew (`{ label, buyHref }`), or numbers. With
   * a buy page they are minor units of `currencyCode`; in the form they are
   * whole numbers in `currency`.
   */
  amounts?: readonly (number | TipAmount)[];
  /** The item's buy page, a path on this site such as "/buy/b1". */
  buyHref?: string | null;
  /** Where "Other amount" goes; the buy page when left out. */
  otherHref?: string | null;
  /**
   * The sign typed on pages saved before the currency came from the
   * product; only shown with no `currencyCode`.
   */
  currency?: string;
  /** The item's currency as a code, "USD" or "JPY", from the product. */
  currencyCode?: string;
  /** How amounts are written, as "en-US"; the visitor's language. */
  locale?: string;
  sellState?: SellState;
  sellLabels?: Partial<SellLabels>;
}) {
  const own = usePageWords('props');
  const words = usePageWords('tipJar', labels);
  const title = titleProp === undefined ? own.leaveTip : titleProp;
  const buttonLabel = buttonLabelProp === undefined ? own.tip : buttonLabelProp;
  const drawn = (amountsProp ?? []).some(
    (amount) => typeof amount === 'object'
  );
  const links =
    drawn ||
    buyHref != null ||
    otherHref != null ||
    (sellState !== undefined && sellState !== 'idle');
  // The product's currency, when there is one: then the amounts are in its
  // minor units, as the registry's setting holds them.
  const money = currencyCode ? currencyOf(currencyCode, locale) : undefined;
  const amounts = amountsProp ?? (links || money ? MINOR_AMOUNTS : [3, 5, 10]);
  if (!links) {
    const whole = (minor: number) => (money ? minor / money.unit : minor);
    return (
      <TipJarForm
        title={title}
        detail={detail}
        icon={icon}
        amounts={amounts
          .filter((amount) => typeof amount === 'number')
          .map(whole)}
        currency={money?.sign ?? currency}
        allowOther={allowOther}
        buttonLabel={buttonLabel}
        labels={labels}
        sell={sell}
        {...root}
      />
    );
  }
  const shown: TipAmount[] = drawn
    ? amounts.filter(
        (amount): amount is TipAmount =>
          typeof amount === 'object' && amount !== null && filled(amount.label)
      )
    : currencyCode
      ? tipAmounts(amounts, { currency: currencyCode, buyHref, locale })
      : // Never an amount in a currency nobody named: only "Other amount".
        [];
  const live = shown.filter((amount) => sameSitePath(amount.buyHref));
  const other = sameSitePath(otherHref ?? buyHref);
  const closed = sellState !== 'idle';
  return (
    <Block name="tip-jar" {...root}>
      <div className="flex flex-col gap-3">
        <p className="text-block-title m-0 flex items-center gap-2 font-bold">
          {icon === undefined ? (
            <HeartIcon size={20} className="text-site-link" />
          ) : (
            icon
          )}
          <span data-part="title" {...editable('title')}>
            {title}
          </span>
        </p>
        {filled(detail) ? (
          <p
            data-part="detail"
            {...editable('detail', 'longText')}
            className="text-site-text-2 m-0 text-sm whitespace-pre-line"
          >
            {detail}
          </p>
        ) : null}
        {closed || (live.length === 0 && !(allowOther && other)) ? (
          // One label, not one per amount: the item can't be bought.
          <BuyLink
            state={closed ? sellState : 'idle'}
            labels={sellLabels}
            edit={{ sell: 'sell', labels: 'sellLabels' }}
          >
            {words.other}
          </BuyLink>
        ) : (
          <>
            {live.length ? (
              <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(5.5rem,1fr))] gap-2 p-0">
                {live.map((amount, i) => (
                  <li key={i} className="flex">
                    <BuyLink
                      href={amount.buyHref}
                      action="tip"
                      variant="outline"
                      labels={sellLabels}
                      edit={{ sell: 'sell' }}
                    >
                      <span>
                        <span className="sr-only">{buttonLabel} </span>
                        <span {...editable(editPath('amounts', i), 'setting')}>
                          {amount.label}
                        </span>
                      </span>
                    </BuyLink>
                  </li>
                ))}
              </ul>
            ) : null}
            {allowOther && other ? (
              <BuyLink
                href={other}
                action="tip"
                variant={live.length ? 'text' : undefined}
                labels={sellLabels}
                edit={{ sell: 'sell' }}
              >
                <span {...editable('labels.other')}>{words.other}</span>
              </BuyLink>
            ) : null}
          </>
        )}
      </div>
    </Block>
  );
}
