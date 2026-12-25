import { useId } from 'react';
import { SiteButton } from '../atoms/button';
import { siteInputClasses } from '../atoms/input';
import { BuyRadioGroup, type BuyChoice } from './buy-choices';
import { Field } from './field';
import { cn } from '../system/cn';
import { filled } from '../system/filled';
import { usePageLocale, usePageWords } from '../system/page-words';
import { WORDS_EN, type PageWords } from '../system/words/en';

/*
 * What a buy page asks before it sends the buyer on to pay, with no
 * script: a service's questions (ui#204), a product's size and colour,
 * where it ships and how (ui#206). Each is a plain field inside the buy
 * form. The app writes every price, day count and country name, and
 * checks every answer again; nothing here works one out.
 */

/** How a question is answered. */
export type BuyQuestionKind = 'text' | 'longText' | 'choice' | 'link';

/** One question a seller asks before the buyer pays. */
export interface BuyQuestion {
  /** Posted as `q.<key>`: a lower-case letter, then letters, digits or `_`. */
  key: string;
  /** The question, as "What's your portfolio about?". */
  label: string;
  /** A line under it, as "A sentence or two is enough." */
  help?: string;
  kind: BuyQuestionKind;
  /** For `choice`: the answers to pick from, up to 12. */
  options?: readonly string[];
  /** It must be answered. Left out, it can be skipped. */
  required?: boolean;
  /** The most characters, for `text` and `longText`. */
  maxLength?: number;
}

/** A deposit: what's paid now and what's left, written by the app. */
export interface BuyDeposit {
  now: string;
  later: string;
}

/** One value of a product option, as "M" of Size. */
export interface BuyAxisValue {
  /** What the form posts: 1 to 16 letters, digits, `_` or `-`. */
  value: string;
  /** What the buyer reads, as "Medium". */
  label: string;
  /** Can't be picked: turned off, and says "Sold out". */
  soldOut?: boolean;
}

/** One way a product comes, as Size or Colour, posted as `option.<name>`. */
export interface BuyAxis {
  /** What the form posts it as: 1 to 16 letters, digits, `_` or `-`. */
  name: string;
  /** What the buyer reads, as "Size". */
  label: string;
  values: readonly BuyAxisValue[];
  /** The value picked, to draw the form again. */
  selected?: string;
}

/** One country the seller ships to. */
export interface BuyCountryOption {
  /** Its two-letter code, as "DE". */
  code: string;
  /** Its name in the page's language, written by the app. */
  name: string;
}

/** Where the order ships, a list posted as `country`. */
export interface BuyCountry {
  /** "Country" when left out. */
  label?: string;
  options: readonly BuyCountryOption[];
  /** The code picked. */
  selected?: string;
}

/** One way to ship, as Standard or Express. */
export interface BuyShippingOption {
  /** What the form posts as `shipping`. */
  value: string;
  name: string;
  /** Its price, written by the app, as "$6" or "Free". */
  amount?: string;
  /** How long it takes, written by the app, as "3 to 5 days". */
  days?: string;
}

/**
 * How the order ships, posted as `shipping`. With `none`, the seller
 * doesn't ship to the picked country and the page says so.
 */
export interface BuyShipping {
  options?: readonly BuyShippingOption[];
  selected?: string;
  /** The seller doesn't ship to the picked country. */
  none?: boolean;
}

/** The words for questions, deposits, options and shipping. */
export type BuyDetailsLabels = PageWords['buyDetails'];

export const BUY_DETAILS_LABELS: BuyDetailsLabels = WORDS_EN.buyDetails;

export const MOST_BUY_QUESTIONS = 5;
export const MOST_QUESTION_OPTIONS = 12;
export const MOST_BUY_AXES = 3;
export const MOST_AXIS_VALUES = 24;
export const MOST_SHIP_COUNTRIES = 250;
export const MOST_SHIPPING_OPTIONS = 6;

/** A question's key, as it's posted after `q.`. */
export const BUY_QUESTION_KEY = /^[a-z][a-z0-9_]{0,31}$/;

/** An option's name and value, the same rule a sell reference keeps. */
const OPTION = /^[A-Za-z0-9_-]{1,16}$/;
const COUNTRY = /^[A-Z]{2}$/;
const SHIPPING = /^[\w.:-]{1,64}$/;

/** The longest answer of each kind, when the seller sets none. */
const LONGEST: Record<BuyQuestionKind, number> = {
  text: 200,
  longText: 2000,
  choice: 200,
  link: 2000,
};

const KINDS = new Set<string>(['text', 'longText', 'choice', 'link']);

const text = (value: unknown): value is string =>
  typeof value === 'string' && filled(value);

/** A sentence with its {n}-style words filled in. */
const fill = (words: string, values: Record<string, string>) =>
  words.replace(/\{(\w+)\}/g, (part, key: string) =>
    Object.hasOwn(values, key) ? String(values[key]) : part
  );

/**
 * The questions a buyer can see: a valid key and kind, a label, `choice`
 * with at least two answers, keys that differ, up to `MOST_BUY_QUESTIONS`.
 */
export function cleanBuyQuestions(questions: unknown): BuyQuestion[] {
  if (!Array.isArray(questions)) return [];
  const seen = new Set<string>();
  const kept: BuyQuestion[] = [];
  for (const item of questions) {
    if (!item || typeof item !== 'object') continue;
    const q = item as Partial<Record<keyof BuyQuestion, unknown>>;
    if (typeof q.key !== 'string' || !BUY_QUESTION_KEY.test(q.key)) continue;
    if (!text(q.label) || typeof q.kind !== 'string' || !KINDS.has(q.kind))
      continue;
    if (seen.has(q.key)) continue;
    const kind = q.kind as BuyQuestionKind;
    const options =
      kind === 'choice' && Array.isArray(q.options)
        ? [...new Set(q.options.filter(text))].slice(0, MOST_QUESTION_OPTIONS)
        : undefined;
    if (kind === 'choice' && (!options || options.length < 2)) continue;
    const most =
      typeof q.maxLength === 'number' &&
      Number.isInteger(q.maxLength) &&
      q.maxLength > 0
        ? Math.min(q.maxLength, LONGEST[kind])
        : LONGEST[kind];
    seen.add(q.key);
    kept.push({
      key: q.key,
      label: q.label,
      help: text(q.help) ? q.help : undefined,
      kind,
      options,
      required: q.required === true,
      maxLength: most,
    });
    if (kept.length === MOST_BUY_QUESTIONS) break;
  }
  return kept;
}

/**
 * The options a buyer can pick: a valid name and label, at least one value
 * with a valid value and label, names and values that differ.
 */
export function cleanBuyAxes(axes: unknown): BuyAxis[] {
  if (!Array.isArray(axes)) return [];
  const seen = new Set<string>();
  const kept: BuyAxis[] = [];
  for (const item of axes) {
    if (!item || typeof item !== 'object') continue;
    const axis = item as Partial<Record<keyof BuyAxis, unknown>>;
    if (typeof axis.name !== 'string' || !OPTION.test(axis.name)) continue;
    if (!text(axis.label) || !Array.isArray(axis.values)) continue;
    if (seen.has(axis.name)) continue;
    const values: BuyAxisValue[] = [];
    const taken = new Set<string>();
    for (const v of axis.values as unknown[]) {
      if (!v || typeof v !== 'object') continue;
      const value = v as Partial<Record<keyof BuyAxisValue, unknown>>;
      if (typeof value.value !== 'string' || !OPTION.test(value.value))
        continue;
      if (!text(value.label) || taken.has(value.value)) continue;
      taken.add(value.value);
      values.push({
        value: value.value,
        label: value.label,
        soldOut: value.soldOut === true || undefined,
      });
      if (values.length === MOST_AXIS_VALUES) break;
    }
    if (values.length === 0) continue;
    seen.add(axis.name);
    kept.push({
      name: axis.name,
      label: axis.label,
      values,
      selected: typeof axis.selected === 'string' ? axis.selected : undefined,
    });
    if (kept.length === MOST_BUY_AXES) break;
  }
  return kept;
}

/** The countries a buyer can pick: a two-letter code and a name each. */
export function cleanBuyCountries(options: unknown): BuyCountryOption[] {
  if (!Array.isArray(options)) return [];
  const seen = new Set<string>();
  const kept: BuyCountryOption[] = [];
  for (const item of options) {
    if (!item || typeof item !== 'object') continue;
    const c = item as Partial<Record<keyof BuyCountryOption, unknown>>;
    if (typeof c.code !== 'string' || !COUNTRY.test(c.code)) continue;
    if (!text(c.name) || seen.has(c.code)) continue;
    seen.add(c.code);
    kept.push({ code: c.code, name: c.name });
    if (kept.length === MOST_SHIP_COUNTRIES) break;
  }
  return kept;
}

/** The ways to ship a buyer can pick, as radio choices. */
export function cleanBuyShipping(options: unknown): BuyChoice[] {
  if (!Array.isArray(options)) return [];
  const seen = new Set<string>();
  const kept: BuyChoice[] = [];
  for (const item of options) {
    if (!item || typeof item !== 'object') continue;
    const o = item as Partial<Record<keyof BuyShippingOption, unknown>>;
    if (typeof o.value !== 'string' || !SHIPPING.test(o.value)) continue;
    if (!text(o.name) || seen.has(o.value)) continue;
    seen.add(o.value);
    kept.push({
      value: o.value,
      name: o.name,
      price: text(o.amount) ? o.amount : undefined,
      detail: text(o.days) ? o.days : undefined,
    });
    if (kept.length === MOST_SHIPPING_OPTIONS) break;
  }
  return kept;
}

/**
 * The seller's questions, each a plain field named `q.<key>`: a line, a
 * box, radio buttons or a link. A question that can be skipped says so in
 * its label; the app's check marks the ones it refused in `invalid`.
 */
export function BuyQuestionsField({
  questions,
  values = {},
  invalid = {},
  seller,
  labels,
}: {
  questions: readonly BuyQuestion[];
  /** What the buyer answered, by key, to draw the form again. */
  values?: Readonly<Record<string, string>>;
  /** The keys the app's check refused. */
  invalid?: Readonly<Record<string, boolean>>;
  seller: string;
  labels?: Partial<BuyDetailsLabels>;
}) {
  const words = usePageWords('buyDetails', labels);
  const count = new Intl.NumberFormat(usePageLocale());
  const list = cleanBuyQuestions(questions);
  if (list.length === 0) return null;
  return (
    <fieldset
      className="m-0 flex min-w-0 flex-col gap-4 border-0 p-0"
      data-buy-questions={list.length}
    >
      <legend className="mb-1 p-0 font-semibold">
        {fill(words.questions, { seller })}
      </legend>
      {list.map((q) => {
        const label = q.required
          ? q.label
          : fill(words.optional, { label: q.label });
        const answer = values[q.key];
        const error = invalid[q.key]
          ? q.kind === 'link'
            ? words.linkError
            : words.answerError
          : undefined;
        if (q.kind === 'choice')
          return (
            <div key={q.key} data-question={q.key} className="flex flex-col">
              <BuyRadioGroup
                legend={label}
                name={`q.${q.key}`}
                options={(q.options ?? []).map((option) => ({
                  value: option,
                  name: option,
                }))}
                selected={answer}
                error={error}
                required={q.required}
                soldOutLabel=""
              />
              {q.help ? (
                <p className="text-site-text-2 m-0 mt-1 text-xs">{q.help}</p>
              ) : null}
            </div>
          );
        const hint = [
          q.help,
          q.kind === 'longText'
            ? fill(words.charactersUpTo, {
                max: count.format(q.maxLength ?? LONGEST.longText),
              })
            : undefined,
        ].filter(Boolean);
        return (
          <div key={q.key} data-question={q.key}>
            <Field
              label={label}
              name={`q.${q.key}`}
              type={
                q.kind === 'link'
                  ? 'url'
                  : q.kind === 'text'
                    ? 'text'
                    : undefined
              }
              inputMode={q.kind === 'link' ? 'url' : undefined}
              placeholder={q.kind === 'link' ? 'https://' : undefined}
              multiline={q.kind === 'longText'}
              rows={q.kind === 'longText' ? 5 : undefined}
              required={q.required || undefined}
              maxLength={q.maxLength}
              defaultValue={typeof answer === 'string' ? answer : undefined}
              hint={hint.length ? hint.join(' ') : undefined}
              error={error}
            />
          </div>
        );
      })}
    </fieldset>
  );
}

/** "Pay $40 now and $40 when it's delivered." Nothing without both. */
export function BuyDepositLine({
  deposit,
  labels,
  className,
}: {
  deposit: BuyDeposit;
  labels?: Partial<BuyDetailsLabels>;
  className?: string;
}) {
  const words = usePageWords('buyDetails', labels);
  if (!text(deposit?.now) || !text(deposit?.later)) return null;
  return (
    <p className={cn('m-0 font-semibold', className)} data-buy-deposit="">
      {fill(words.deposit, { now: deposit.now, later: deposit.later })}
    </p>
  );
}

/**
 * A product's options as radio groups, each posted as `option.<name>`. A
 * sold out value is turned off and says "Sold out" in words.
 */
export function BuyAxesField({
  axes,
  invalid = {},
  soldOutLabel,
  errorLabel,
}: {
  axes: readonly BuyAxis[];
  /** The option names the app's check refused. */
  invalid?: Readonly<Record<string, boolean>>;
  soldOutLabel: string;
  errorLabel: string;
}) {
  const list = cleanBuyAxes(axes);
  if (list.length === 0) return null;
  return (
    <div className="flex flex-col gap-4" data-buy-axes={list.length}>
      {list.map((axis) => (
        <BuyRadioGroup
          key={axis.name}
          legend={axis.label}
          name={`option.${axis.name}`}
          options={axis.values.map((v) => ({
            value: v.value,
            name: v.label,
            soldOut: v.soldOut,
          }))}
          selected={axis.selected}
          error={invalid[axis.name] ? errorLabel : undefined}
          soldOutLabel={soldOutLabel}
        />
      ))}
    </div>
  );
}

/**
 * Where it ships, how, and a button that asks the app again: a country
 * list posted as `country`, the ways to ship posted as `shipping` (or
 * "{seller} doesn't ship to {country}"), and Update, which posts the form
 * with `refresh=1` and no checks so the app can draw the shipping for a
 * new country. A live page runs no script, so the list can't do it alone.
 */
export function BuyShippingFields({
  country,
  shipping,
  seller,
  invalid = {},
  labels,
}: {
  country?: BuyCountry;
  shipping?: BuyShipping;
  seller: string;
  invalid?: { country?: boolean; shipping?: boolean };
  labels?: Partial<BuyDetailsLabels>;
}) {
  const words = usePageWords('buyDetails', labels);
  const id = useId();
  const countries = cleanBuyCountries(country?.options);
  const picked = countries.find((c) => c.code === country?.selected);
  const ways = cleanBuyShipping(shipping?.options);
  const none = shipping?.none === true && Boolean(picked);
  if (countries.length === 0 && ways.length === 0) return null;
  const errorId = invalid.country ? `${id}-error` : undefined;
  return (
    <div className="flex flex-col gap-4" data-buy-shipping="">
      {countries.length ? (
        <div data-part="field" className="flex flex-col gap-1">
          <label
            htmlFor={id}
            data-part="label"
            className="text-sm font-semibold"
          >
            {filled(country?.label) ? country.label : words.country}
          </label>
          <div className="flex flex-wrap items-stretch gap-2">
            <select
              id={id}
              name="country"
              autoComplete="country"
              required
              defaultValue={picked?.code ?? ''}
              aria-invalid={invalid.country || undefined}
              aria-describedby={errorId}
              className={siteInputClasses('min-w-48 flex-1 basis-48')}
            >
              {picked ? null : (
                <option value="" disabled>
                  {words.countryPick}
                </option>
              )}
              {countries.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
            <SiteButton
              type="submit"
              name="refresh"
              value="1"
              formNoValidate
              variant="outline"
              data-buy-refresh=""
            >
              {words.update}
            </SiteButton>
          </div>
          <p data-part="detail" className="text-site-text-2 m-0 text-xs">
            {words.updateHint}
          </p>
          {invalid.country ? (
            <p id={errorId} className="m-0 text-sm font-semibold">
              {words.countryError}
            </p>
          ) : null}
        </div>
      ) : null}
      {none ? (
        <p className="m-0 font-semibold" data-buy-no-shipping="">
          {fill(words.noShipping, {
            seller,
            country: picked!.name,
          })}
        </p>
      ) : ways.length ? (
        <BuyRadioGroup
          legend={words.shipping}
          name="shipping"
          options={ways}
          selected={shipping?.selected}
          error={invalid.shipping ? words.shippingError : undefined}
          soldOutLabel=""
        />
      ) : null}
      {!none && (ways.length || picked) ? (
        <p className="text-site-text-2 m-0 text-sm" data-buy-shipping-next="">
          {words.shippingNext}
        </p>
      ) : null}
    </div>
  );
}
