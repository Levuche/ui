import { cn } from '../system/cn';
import { EDIT_START_ATTR, editable, type EditPaths } from '../system/edit';
import { usePageWords } from '../system/page-words';
import { filled } from '../system/filled';
import { cleanPeriod } from '../system/period';
import { savingLine } from '../system/saving';

export {
  priceSaving,
  percentSaving,
  yearlySaving,
  yearlySavingFromAmounts,
} from '../system/saving';

/**
 * Whether a price is written in words, as a pay-what-you-want line ("Pay
 * what you want, from $1", "$12 or more"), not an amount ("$1,299", "Rs.
 * 499", "From $5"): two words of two letters or more. Words wrap between
 * them in a narrow card; an amount stays on one line. Kept on one line, a
 * long line of words held the width of a Product in a list row and left its
 * title a letter a line (ui#514).
 */
function isWords(value: unknown) {
  if (typeof value !== 'string') return false;
  return (value.match(/[\p{L}\p{M}]{2,}/gu) ?? []).length >= 2;
}

/**
 * A price as the creator wrote it ("$40", "Free", "₹499"), with an optional
 * period ("/ month", none when it's empty) and an old price struck through. With `locked` (the
 * block sells a product) the price and the old price come from the product:
 * they aren't typed in place, and a click in edit mode opens the product.
 */
export function Price({
  value,
  period,
  was,
  note,
  from,
  saveLabel: saveLabelProp,
  size = 'md',
  edit = {},
  locked,
  className,
}: {
  value: string;
  /**
   * For a price that repeats, as "month": shown as "/ month". A typed
   * leading slash isn't doubled, and left out or empty, no period shows.
   */
  period?: string;
  /** The price before a discount. */
  was?: string;
  /** Words after the price and its period, as "one-time" or "bundle". */
  note?: string;
  /**
   * Words around the lowest of several prices, as "From {price}": the
   * price goes where {price} is. Words without it are left out.
   */
  from?: string;
  /**
   * With `was`, the line saying what the visitor saves. Left out, the page's
   * "Save {amount}". {amount} is the money saved and {percent} the whole
   * percent, both worked out from the two prices; words with neither show
   * as written. Null hides it, and so do prices that can't be compared.
   */
  saveLabel?: string | null;
  size?: 'sm' | 'md' | 'lg';
  /** Each part's setting path, for edit mode (see edit.ts). */
  edit?: EditPaths<'value' | 'period' | 'was' | 'save' | 'note'>;
  /**
   * The path of the product the price comes from, as "sell": the price and
   * the old price are marked as that setting, not as words to type.
   */
  locked?: string;
  className?: string;
}) {
  const own = usePageWords('props');
  const saveLabel = saveLabelProp === undefined ? own.save : saveLabelProp;
  const sizes = { sm: 'text-sm', md: 'text-base', lg: 'text-2xl' };
  const saving = savingLine({ label: saveLabel, value, was });
  const shownPeriod = cleanPeriod(period);
  const fromParts =
    typeof from === 'string' && from.includes('{price}')
      ? from.split('{price}')
      : null;
  const fromWords = fromParts
    ? [fromParts[0].trim(), fromParts.slice(1).join('').trim()]
    : null;
  const valuePath = locked ? undefined : edit.value;
  const words = isWords(value);
  const wasPath = locked ? undefined : edit.was;
  return (
    <span
      {...editable(locked, 'setting')}
      data-part="price"
      className={cn(
        'inline-flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5',
        className
      )}
    >
      {filled(was) ? (
        <s className="text-site-text-2 text-sm whitespace-nowrap tabular-nums">
          <span className="sr-only">{own.was} </span>
          <span {...editable(wasPath)}>{was}</span>
        </s>
      ) : null}
      {fromWords && fromWords[0] ? (
        <span data-price-from="" className="text-site-text-2 text-sm">
          {fromWords[0]}
        </span>
      ) : null}
      <span
        {...(words ? { 'data-price-words': '' } : {})}
        className={cn(
          'font-bold',
          !words && 'whitespace-nowrap',
          'tabular-nums',
          sizes[size] ?? sizes.md
        )}
      >
        <span {...editable(valuePath)}>{value}</span>
      </span>
      {fromWords && fromWords[1] ? (
        <span data-price-from="" className="text-site-text-2 text-sm">
          {fromWords[1]}
        </span>
      ) : null}
      {shownPeriod ? (
        <span className="text-site-text-2 text-sm">
          / <span {...editable(edit.period)}>{shownPeriod}</span>
        </span>
      ) : null}
      {filled(note) ? (
        <span {...editable(edit.note)} className="text-site-text-2 text-sm">
          {note}
        </span>
      ) : null}
      {saving ? (
        <span
          {...editable(edit.save)}
          {...(edit.save ? { [EDIT_START_ATTR]: saveLabel } : {})}
          data-price-save=""
          className="text-site-link text-sm font-semibold"
        >
          {saving}
        </span>
      ) : null}
    </span>
  );
}
