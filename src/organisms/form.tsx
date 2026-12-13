import { TitleWords } from '../molecules/highlighted-text';
import { useId, type FormEventHandler, type ReactNode } from 'react';
import { Block, type BlockRootProps } from '../atoms/block';
import { SiteButton, type SiteButtonVariant } from '../atoms/button';
import { editable } from '../system/edit';
import { filled } from '../system/filled';
import {
  cleanFormFields,
  formRows,
  FORM_LONG_MAX,
  FORM_SHORT_MAX,
  FORM_TRAP,
  type FormAnswerProblem,
  type FormField,
  type FormQuestionStyle,
  type FormSendTo,
  type ShownFormField,
} from '../system/form';
import type { FormStatus } from '../system/state';
import { usePageWords } from '../system/page-words';
import { WORDS_EN } from '../system/words/en';
import { Field } from '../molecules/field';
import { FormNotice } from '../molecules/form-notice';
import { ItemHead, type HeadingTag } from '../molecules/item-head';

export type FormSectionLabels = {
  button: string;
  sent: ReactNode;
  error: ReactNode;
  /** Beside a question that must be answered. */
  required: string;
  /** Under a required question left empty. */
  missing: string;
  /** Under an email that isn't one. */
  email: string;
  /** Under a phone number that isn't one. */
  phone: string;
  /** Under a pick that isn't among the options. */
  choice: string;
  /** Under an answer that's too long. */
  tooLong: string;
};

export const FORM_SECTION_LABELS: FormSectionLabels = WORDS_EN.formSection;

const PROBLEM_WORDS: Record<
  FormAnswerProblem,
  keyof Pick<
    FormSectionLabels,
    'missing' | 'email' | 'phone' | 'choice' | 'tooLong'
  >
> = {
  missing: 'missing',
  email: 'email',
  phone: 'phone',
  choice: 'choice',
  'too-long': 'tooLong',
};

/** The browser's own fill-in for a question, from its kind or its key. */
function autoCompleteFor(field: ShownFormField) {
  if (field.type === 'email') return 'email';
  if (field.type === 'phone') return 'tel';
  if (field.key === 'name') return 'name';
  return undefined;
}

/**
 * A form of the creator's own questions: short and long answers, an email,
 * a phone number, pick one and pick any (with options in named groups),
 * some required. It works with no script: the browser checks required
 * questions, emails and lengths before it sends, and outlines what's
 * missing; the server checks again with checkFormAnswers and, when
 * something's wrong, draws the form with `values` and `problems`. It
 * posts to `action` (a URL or a server action) or hands the send to
 * `onSubmit`, with each answer as `q<n>` by the question's place and
 * `website`, a box only bots fill in. Where the answers go (`sendTo`), what
 * opens after (`next`, `passAnswers`) and the page state it turns on
 * (`setsState`) are read by the app, not drawn.
 */
export function FormSection({
  title,
  highlight,
  detail,
  fields,
  labels,
  buttonVariant,
  buttonLabel,
  buttonArrow = false,
  buttonNote,
  questionStyle = 'plain',
  hideWhenSent = true,
  /* eslint-disable @typescript-eslint/no-unused-vars -- read by the app's server, never drawn: kept off the form's element */
  sendTo,
  next,
  passAnswers,
  setsState,
  /* eslint-enable @typescript-eslint/no-unused-vars */
  status = 'idle',
  values,
  problems,
  onSubmit,
  action,
  headingAs = 'h3',
  ...root
}: BlockRootProps & {
  title?: ReactNode;
  /** Words of the title to set apart (see HIGHLIGHT_SETTING). */
  highlight?: string;
  detail?: ReactNode;
  /** The questions, in order. */
  fields: FormField[];
  labels?: Partial<FormSectionLabels>;
  buttonVariant?: SiteButtonVariant;
  /**
   * The button's words, as "Pick a time" (gap 6 of the Gui Paulino
   * rebuild). Left out or blank, the page's "Send" (`labels.button`).
   */
  buttonLabel?: string;
  /** Ends the button with an arrow (see BUTTON_ARROW_SETTING). */
  buttonArrow?: boolean;
  /** A small line under the button, as what happens to the answers. */
  buttonNote?: string;
  /** Questions as typed, or in small capitals spaced apart. */
  questionStyle?: FormQuestionStyle;
  /** Show only the thank-you once sent. */
  hideWhenSent?: boolean;
  /** Read by the app: where the answers go. */
  sendTo?: FormSendTo;
  /** Read by the app: a link, booking page or download to open once sent. */
  next?: string;
  /** Read by the app: add answers with a key to `next`'s address. */
  passAnswers?: boolean;
  /** Read by the app: the page state turned on once sent (see page-state.ts). */
  setsState?: string;
  status?: FormStatus;
  /** What the visitor sent, by question name, to show again after a problem. */
  values?: Record<string, string | string[]>;
  /** What the server found wrong, by question name (see checkFormAnswers). */
  problems?: Record<string, FormAnswerProblem>;
  onSubmit?: FormEventHandler<HTMLFormElement>;
  action?: string | ((data: FormData) => void | Promise<void>);
  headingAs?: HeadingTag;
}) {
  const words = usePageWords('formSection', labels);
  const questions = cleanFormFields(fields);
  const sent = status === 'sent' && hideWhenSent;
  const busy = status === 'sending';
  const shownProblem = (field: ShownFormField) => {
    const problem = problems?.[field.name];
    return problem && PROBLEM_WORDS[problem] ? (
      <span
        data-part="message"
        {...editable(`labels.${PROBLEM_WORDS[problem]}`)}
      >
        {words[PROBLEM_WORDS[problem]]}
      </span>
    ) : undefined;
  };
  const given = (field: ShownFormField) => {
    const value = values?.[field.name];
    return Array.isArray(value)
      ? value
      : typeof value === 'string'
        ? [value]
        : [];
  };
  const caps = questionStyle === 'caps';
  const label = (field: ShownFormField) => (
    <>
      <span
        {...editable(`fields.${field.index}.label`)}
        // Small capitals only where the creator picks them (gap 8).
        className={
          caps ? 'text-xs font-bold tracking-[0.08em] uppercase' : undefined
        }
      >
        {field.label}
      </span>
      {field.required ? (
        // The space keeps "Required" a word of its own in the field's
        // accessible name ("Your email Required", not "Your emailRequired",
        // ui#297); a margin alone doesn't count as one.
        <>
          {' '}
          <span className="text-site-text-2 ms-1 text-xs font-normal">
            <span {...editable('labels.required')}>{words.required}</span>
          </span>
        </>
      ) : null}
    </>
  );
  /** One question, drawn on its own or as one of a row’s two halves. */
  const question = (field: ShownFormField) => {
    const problem = shownProblem(field);
    const help = field.help ? (
      <span {...editable(`fields.${field.index}.help`)}>{field.help}</span>
    ) : undefined;
    if (field.type === 'choice' || field.type === 'choices') {
      return (
        <PickQuestion
          key={field.index}
          field={field}
          legend={label(field)}
          help={help}
          problem={problem}
          picked={given(field)}
          busy={busy}
        />
      );
    }
    return (
      <Field
        key={field.index}
        label={label(field)}
        hint={help}
        error={problem}
        name={field.name}
        type={
          field.type === 'email'
            ? 'email'
            : field.type === 'phone'
              ? 'tel'
              : undefined
        }
        multiline={field.type === 'longText'}
        rows={field.type === 'longText' ? 4 : undefined}
        maxLength={field.type === 'longText' ? FORM_LONG_MAX : FORM_SHORT_MAX}
        autoComplete={autoCompleteFor(field)}
        placeholder={field.placeholder}
        required={field.required}
        defaultValue={given(field)[0]}
        readOnly={busy}
      />
    );
  };

  return (
    <Block
      as="form"
      name="form-section"
      // A submit is reported from the form, not its button.
      data-action="form"
      action={action}
      method={typeof action === 'string' ? 'post' : undefined}
      onSubmit={onSubmit}
      {...root}
    >
      {filled(title) ? (
        <ItemHead
          title={<TitleWords text={title} highlight={highlight} />}
          detail={detail}
          headingAs={headingAs}
          edit={{ title: 'title', detail: 'detail' }}
        />
      ) : null}
      {sent ? null : (
        <>
          {formRows(questions).map((row) =>
            row.length === 1 ? (
              question(row[0])
            ) : (
              // Two half questions (ui#315): side by side once the form is
              // 28rem wide, stacked on a phone. Order and tab order are the
              // list's; with no half questions this wrapper is never drawn.
              <div key={row[0].index} data-field-row className="@container">
                <div className="gap-block-gap grid items-start @md:grid-cols-2 [&>*]:min-w-0">
                  {row.map(question)}
                </div>
              </div>
            )
          )}
          {/* Only bots see and fill this. */}
          <input
            type="text"
            name={FORM_TRAP}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden
            className="absolute -start-[9999px] size-px opacity-0"
          />
          <SiteButton
            type="submit"
            variant={buttonVariant}
            loading={busy}
            action="form"
            fullWidth
            arrow={buttonArrow}
          >
            {filled(buttonLabel) ? (
              <span {...editable('buttonLabel')}>{buttonLabel}</span>
            ) : (
              <span {...editable('labels.button')}>{words.button}</span>
            )}
          </SiteButton>
          {filled(buttonNote) ? (
            <p
              data-part="detail"
              {...editable('buttonNote')}
              className="text-site-text-2 m-0 text-center text-xs"
            >
              {buttonNote}
            </p>
          ) : null}
        </>
      )}
      <FormNotice
        status={status}
        sent={
          <span data-part="message" {...editable('labels.sent')}>
            {words.sent}
          </span>
        }
        error={
          <span data-part="message" {...editable('labels.error')}>
            {words.error}
          </span>
        }
      />
    </Block>
  );
}

/**
 * A pick-one (radio buttons) or pick-any (tick boxes) question: a fieldset
 * named by the question, with options in a fieldset of their own for each
 * named group. The arrow keys move between radio buttons.
 */
function PickQuestion({
  field,
  legend,
  help,
  problem,
  picked,
  busy,
}: {
  field: ShownFormField;
  legend: ReactNode;
  help?: ReactNode;
  problem?: ReactNode;
  picked: string[];
  busy: boolean;
}) {
  const many = field.type === 'choices';
  const id = useId();
  const helpId = help ? `${id}-hint` : undefined;
  const errorId = problem ? `${id}-error` : undefined;
  const option = (
    item: ShownFormField['groups'][number]['options'][number]
  ) => (
    <label
      key={item.index}
      data-option
      className="border-site-border has-checked:border-site-button has-focus-visible:outline-site-button rounded-site-button min-h-control-md flex cursor-pointer items-center gap-3 border-2 px-3.5 py-2 has-focus-visible:outline-2 has-focus-visible:outline-offset-2"
    >
      <input
        type={many ? 'checkbox' : 'radio'}
        name={field.name}
        value={item.value}
        // A pick-any question can't be required by the browser: the server checks it.
        required={!many && field.required ? true : undefined}
        defaultChecked={picked.includes(item.value) || undefined}
        disabled={busy || undefined}
        className="accent-site-button size-5 shrink-0"
      />
      {item.hint ? (
        // A second, smaller line (gap 7), read with the option.
        <span className="flex min-w-0 flex-col">
          <span
            data-part="label"
            {...editable(`fields.${field.index}.options.${item.index}.label`)}
            className="[overflow-wrap:anywhere]"
          >
            {item.label}
          </span>
          <span
            data-part="detail"
            {...editable(`fields.${field.index}.options.${item.index}.hint`)}
            className="text-site-text-2 text-xs [overflow-wrap:anywhere]"
          >
            {item.hint}
          </span>
        </span>
      ) : (
        <span
          data-part="label"
          {...editable(`fields.${field.index}.options.${item.index}.label`)}
          className="[overflow-wrap:anywhere]"
        >
          {item.label}
        </span>
      )}
    </label>
  );
  return (
    <fieldset
      className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0"
      aria-describedby={
        [helpId, errorId].filter(Boolean).join(' ') || undefined
      }
      aria-invalid={problem ? true : undefined}
      data-invalid={problem ? '' : undefined}
    >
      <legend className="mb-1 p-0 text-sm font-semibold">{legend}</legend>
      {help ? (
        <p id={helpId} className="text-site-text-2 m-0 text-xs">
          {help}
        </p>
      ) : null}
      {field.groups.map((group) =>
        group.group ? (
          <fieldset
            key={group.options[0].index}
            className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0"
          >
            <legend
              data-part="label"
              {...editable(
                `fields.${field.index}.options.${group.options[0].index}.group`
              )}
              className="text-site-text-2 mt-1 mb-1 p-0 text-xs font-semibold"
            >
              {group.group}
            </legend>
            {group.options.map(option)}
          </fieldset>
        ) : (
          <div
            key={`plain-${group.options[0].index}`}
            className="flex flex-col gap-2"
          >
            {group.options.map(option)}
          </div>
        )
      )}
      {problem ? (
        <p id={errorId} className="m-0 text-sm font-semibold">
          {problem}
        </p>
      ) : null}
    </fieldset>
  );
}
