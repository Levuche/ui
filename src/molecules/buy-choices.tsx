import { useId, type ReactNode } from 'react';
import { Field } from './field';
import { cn } from '../system/cn';
import { filled } from '../system/filled';
import { usePageLocale, usePageWords } from '../system/page-words';
import { WORDS_EN, type PageWords } from '../system/words/en';

/*
 * The buy page's choices, with no script: which one (a ticket tier, a
 * service package, a size) as radio buttons, and how many as a number box.
 * They sit above the terms, as the price does, and join the buy form by its
 * id. The app writes every price and count; nothing here works one out.
 */

/** One thing to pick on the buy page, such as a tier or a package. */
export interface BuyChoice {
  /** What the form posts for it: letters, digits, `_`, `-`, `.` or `:`. */
  value: string;
  /** Its name, as "Standard" or "Full review". */
  name: string;
  /** Its price as it will be charged, written by the app, as "$40". */
  price?: string;
  /** A second line, written by the app: "2 seats", "Only 3 left". */
  detail?: string;
  /** Can't be picked: drawn turned off, with "Sold out". */
  soldOut?: boolean;
}

/** The buy page's pick-one list, posted as `variant`. */
export interface BuyChoices {
  /** What's being picked, as "Pick a ticket"; "Choose one" when left out. */
  label?: string;
  options: readonly BuyChoice[];
  /** The value picked, to draw the form again or start on one. */
  selected?: string;
}

/** The buy page's number box, posted as `quantity`. */
export interface BuyQuantity {
  /** What's being counted, as "Tickets"; "How many" when left out. */
  label?: string;
  /** The least, 1 when left out. */
  min?: number;
  /** The most the app sells at once. No box unless it's over `min`. */
  max: number;
  /** The number to draw, as typed or the box's start. */
  value?: number;
}

/** The buy options' words: choices, quantity and their errors. */
export type BuyOptionsLabels = PageWords['buyOptions'];

export const BUY_OPTIONS_LABELS: BuyOptionsLabels = WORDS_EN.buyOptions;

/** The most choices drawn: more reads as a mistake. */
export const MOST_BUY_CHOICES = 12;

/** The most a quantity box goes to, as a sell reference takes. */
export const MOST_BUY_QUANTITY = 999;

const VALUE = /^[\w.:-]{1,64}$/;

/**
 * The choices a buyer can see: each needs a value the form can post and a
 * name, the values differ, and at most `MOST_BUY_CHOICES` are kept.
 */
export function cleanBuyChoices(options: unknown): BuyChoice[] {
  if (!Array.isArray(options)) return [];
  const seen = new Set<string>();
  const kept: BuyChoice[] = [];
  for (const item of options) {
    if (!item || typeof item !== 'object') continue;
    const choice = item as Partial<Record<keyof BuyChoice, unknown>>;
    if (typeof choice.value !== 'string' || !VALUE.test(choice.value)) continue;
    if (typeof choice.name !== 'string' || !filled(choice.name)) continue;
    if (seen.has(choice.value)) continue;
    seen.add(choice.value);
    kept.push(item as BuyChoice);
    if (kept.length === MOST_BUY_CHOICES) break;
  }
  return kept;
}

const whole = (value: unknown) =>
  typeof value === 'number' && Number.isInteger(value) ? value : undefined;

/**
 * The quantity box's least, most and start, or null when there's nothing
 * to pick: whole numbers, the least 1 or more, the most over the least and
 * no more than `MOST_BUY_QUANTITY`, the start between them.
 */
export function cleanBuyQuantity(
  quantity: unknown
): { min: number; max: number; value: number } | null {
  if (!quantity || typeof quantity !== 'object') return null;
  const q = quantity as Partial<Record<keyof BuyQuantity, unknown>>;
  const min = Math.max(whole(q.min) ?? 1, 1);
  const max = whole(q.max);
  if (max === undefined || max <= min || max > MOST_BUY_QUANTITY) return null;
  const typed = whole(q.value);
  const value = typed === undefined ? min : Math.min(Math.max(typed, min), max);
  return { min, max, value };
}

/** A sentence with its {n}-style words filled in. */
const fill = (words: string, values: Record<string, string>) =>
  words.replace(/\{(\w+)\}/g, (part, key: string) =>
    Object.hasOwn(values, key) ? String(values[key]) : part
  );

/**
 * Radio buttons in a named fieldset, each a whole-row target with its name,
 * price and second line. A sold out one is turned off and says so in words,
 * so it isn't told by its look alone. With nothing picked the group is
 * required, so the browser asks before the form posts.
 */
export function BuyRadioGroup({
  legend,
  name,
  options,
  selected,
  error,
  form,
  soldOutLabel,
  required = true,
}: {
  legend: ReactNode;
  /** The field's name in the form. */
  name: string;
  options: readonly BuyChoice[];
  selected?: string;
  error?: ReactNode;
  /** The buy form's id, when the group sits outside it. */
  form?: string;
  soldOutLabel: string;
  /** False when the group can be left blank, as an optional question. */
  required?: boolean;
}) {
  const id = useId();
  const errorId = error ? `${id}-error` : undefined;
  const picked = options.some((o) => o.value === selected && !o.soldOut)
    ? selected
    : undefined;
  return (
    <fieldset
      className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0"
      aria-describedby={errorId}
      data-buy-choices={name}
      data-invalid={error ? '' : undefined}
    >
      <legend className="mb-1 p-0 text-sm font-semibold">{legend}</legend>
      {options.map((option) => {
        const detail = [
          filled(option.detail) ? option.detail : undefined,
          option.soldOut ? soldOutLabel : undefined,
        ].filter(Boolean);
        return (
          <label
            key={option.value}
            data-option={option.value}
            data-sold-out={option.soldOut ? '' : undefined}
            className={cn(
              'border-site-border has-checked:border-site-button has-focus-visible:outline-site-button rounded-block-inner min-h-control-md flex items-center gap-3 border-2 px-3.5 py-2 has-focus-visible:outline-2 has-focus-visible:outline-offset-2',
              option.soldOut ? 'cursor-not-allowed' : 'cursor-pointer'
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              form={form}
              required={required && !picked ? true : undefined}
              defaultChecked={option.value === picked || undefined}
              disabled={option.soldOut || undefined}
              className="accent-site-button size-5 shrink-0"
            />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="font-semibold [overflow-wrap:anywhere]">
                {option.name}
              </span>
              {detail.length > 0 ? (
                <span
                  className="text-site-text-2 text-xs [overflow-wrap:anywhere]"
                  data-part="detail"
                >
                  {detail.join(' · ')}
                </span>
              ) : null}
            </span>
            {filled(option.price) ? (
              <span className="shrink-0 font-semibold tabular-nums">
                {option.price}
              </span>
            ) : null}
          </label>
        );
      })}
      {error ? (
        <p id={errorId} className="m-0 text-sm font-semibold">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

/**
 * The buy page's pick-one list (a tier, a package), posted as `variant`.
 * Nothing when no choice can be shown.
 */
export function BuyChoicesField({
  choices,
  invalid,
  form,
  labels,
}: {
  choices: BuyChoices;
  /** The app's check found nothing picked, or a value it can't sell. */
  invalid?: boolean;
  form?: string;
  labels?: Partial<BuyOptionsLabels>;
}) {
  const words = usePageWords('buyOptions', labels);
  const options = cleanBuyChoices(choices?.options);
  if (options.length === 0) return null;
  return (
    <BuyRadioGroup
      legend={filled(choices.label) ? choices.label : words.choose}
      name="variant"
      options={options}
      selected={choices.selected}
      error={invalid ? words.chooseError : undefined}
      form={form}
      soldOutLabel={words.soldOut}
    />
  );
}

/**
 * The buy page's number box, posted as `quantity`, with the most under it.
 * Nothing when there's only one number to pick.
 */
export function BuyQuantityField({
  quantity,
  invalid,
  form,
  labels,
}: {
  quantity: BuyQuantity;
  /** The app's check refused the number. */
  invalid?: boolean;
  form?: string;
  labels?: Partial<BuyOptionsLabels>;
}) {
  const words = usePageWords('buyOptions', labels);
  const count = new Intl.NumberFormat(usePageLocale());
  const clean = cleanBuyQuantity(quantity);
  if (!clean) return null;
  const min = count.format(clean.min);
  const max = count.format(clean.max);
  return (
    <div data-buy-quantity="">
      <Field
        label={filled(quantity.label) ? quantity.label : words.quantity}
        name="quantity"
        type="number"
        inputMode="numeric"
        step="1"
        min={String(clean.min)}
        max={String(clean.max)}
        required
        form={form}
        defaultValue={String(clean.value)}
        hint={fill(words.quantityUpTo, { max })}
        error={invalid ? fill(words.quantityError, { min, max }) : undefined}
        className="max-w-48"
      />
    </div>
  );
}
