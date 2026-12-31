import { useId, type ReactNode } from 'react';
import {
  CheckIcon,
  ClockIcon,
  CloseIcon,
  ChevronDownIcon,
} from '../atoms/icons';
import { SiteInput, SiteTextarea } from '../atoms/input';
import { cn } from '../system/cn';
import { courseNumber } from '../system/course-dates';
import { filled } from '../system/filled';
import {
  columnSizes,
  imageAttrs,
  toImageSource,
  type ImageSrc,
} from '../system/image';
import { autoDir } from '../system/language';
import { usePageLocale, usePageWords } from '../system/page-words';
import {
  givenAnswers,
  LONG_ANSWER_MAX,
  questionName,
  SHORT_ANSWER_MAX,
  type QuizMark,
  type QuizOption,
  type QuizQuestion,
  type QuizValues,
  type QuizVerdict,
} from '../system/quiz';
import { WORDS_EN } from '../system/words/en';
import { NO_MARKER } from './dialog-button';

/*
 * One question, to answer and with its mark: used by a quiz and by a
 * question inside a lesson. Plain form fields, so it works with no script;
 * the app marks the answer and draws the page again.
 */

export type QuizQuestionLabels = typeof WORDS_EN.quizQuestion;

export const QUIZ_QUESTION_LABELS: QuizQuestionLabels = WORDS_EN.quizQuestion;

/** Points as "1 point" or "2.5 points". */
const pointsLine = (
  points: number,
  words: QuizQuestionLabels,
  locale?: string
) =>
  points === 1
    ? words.onePoint
    : words.points.replace('{n}', courseNumber(points, locale));

/** The answers to pick from; true or false brings its own two. */
const optionsOf = (
  question: QuizQuestion,
  words: QuizQuestionLabels
): readonly QuizOption[] | null =>
  question.kind === 'true_false'
    ? [
        { id: 'true', text: words.yes },
        { id: 'false', text: words.no },
      ]
    : question.kind === 'one_answer' || question.kind === 'several_answers'
      ? (question.options ?? [])
      : null;

function QuestionPicture({
  src,
  alt,
  small = false,
}: {
  src: ImageSrc | null | undefined;
  alt?: string;
  small?: boolean;
}) {
  const source = toImageSource(src);
  if (!source) return null;
  return (
    <img
      {...imageAttrs(source, small ? '96px' : columnSizes())}
      alt={alt ?? ''}
      className={cn(
        'rounded-block-inner bg-site-surface-2',
        small
          ? 'size-16 flex-none object-cover @md:size-20'
          : 'max-h-96 w-full object-contain'
      )}
    />
  );
}

/** "Question 2 of 10 · 2 points", then the question in its own words. */
function QuestionHead({
  question,
  place,
  words,
  locale,
  points,
}: {
  question: QuizQuestion;
  place?: { n: number; total: number };
  words: QuizQuestionLabels;
  locale?: string;
  /** In place of what the question is worth, as "1 of 2 points". */
  points?: string;
}) {
  const facts = [
    place
      ? words.number
          .replace('{n}', courseNumber(place.n, locale))
          .replace('{total}', courseNumber(place.total, locale))
      : null,
    points ??
      (question.points ? pointsLine(question.points, words, locale) : null),
  ].filter(Boolean);
  return (
    <span className="flex min-w-0 flex-col gap-1">
      {facts.length ? (
        <span className="text-site-text-2 text-sm font-normal tabular-nums">
          {facts.join(' · ')}{' '}
        </span>
      ) : null}
      <span
        className="text-base leading-snug font-bold break-words whitespace-pre-line"
        {...autoDir(question.text)}
      >
        {question.text}
      </span>
      {question.required && !points ? (
        <span className="text-site-text-2 text-xs font-normal">
          {' '}
          {words.required}
        </span>
      ) : null}
    </span>
  );
}

const CARD =
  '@container border-site-border rounded-block-inner flex min-w-0 flex-col gap-3 border p-4';

/** One question to answer, in a box of its own. */
export function QuestionField({
  question,
  place,
  values,
  missing = false,
  disabled = false,
  labels,
  locale,
  children,
}: {
  question: QuizQuestion;
  /** Its place in the quiz, as question 2 of 10. */
  place?: { n: number; total: number };
  /** What was typed or picked before, to draw it again. */
  values?: QuizValues;
  /** The app's check found no answer. */
  missing?: boolean;
  disabled?: boolean;
  labels?: Partial<QuizQuestionLabels>;
  locale?: string;
  /** Under the answer, inside the same box. */
  children?: ReactNode;
}) {
  const words = usePageWords('quizQuestion', labels);
  const shownLocale = usePageLocale(locale);
  const id = useId();
  const name = questionName(question.id);
  const given = givenAnswers(values, question.id);
  const options = optionsOf(question, words);
  const several = question.kind === 'several_answers';
  const errorId = missing ? `${id}-error` : undefined;
  const severalId = several ? `${id}-several` : undefined;
  const described = [severalId, errorId].filter(Boolean).join(' ') || undefined;
  const head = (
    <QuestionHead
      question={question}
      place={place}
      words={words}
      locale={shownLocale}
    />
  );
  const hint = filled(question.hint) ? (
    <details className="group/hint text-sm">
      <summary
        className={cn(
          'text-site-link min-h-control inline-flex cursor-pointer items-center gap-1 font-semibold',
          NO_MARKER
        )}
      >
        {words.hint}
        <ChevronDownIcon
          size={16}
          className="group-open/hint:rotate-180 motion-safe:transition-transform"
        />
      </summary>
      <p
        className="text-site-text-2 m-0 break-words"
        {...autoDir(question.hint)}
      >
        {question.hint}
      </p>
    </details>
  ) : null;
  const error = missing ? (
    <p id={errorId} className="m-0 text-sm font-semibold">
      {words.missing}
    </p>
  ) : null;
  const picture = (
    <QuestionPicture src={question.picture} alt={question.pictureAlt} />
  );
  const data = {
    'data-question': question.id,
    'data-question-kind': question.kind,
    ...(missing ? { 'data-invalid': '' } : {}),
  };
  if (options)
    return (
      <div className={cn(CARD, missing && 'border-site-text-2')} {...data}>
        <fieldset
          disabled={disabled || undefined}
          aria-describedby={described}
          className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0"
        >
          <legend className="mb-3 w-full p-0">{head}</legend>
          {picture}
          {several ? (
            <p id={severalId} className="text-site-text-2 m-0 text-sm">
              {words.several}
            </p>
          ) : null}
          {options.map((option) => (
            <label
              key={option.id}
              data-option={option.id}
              className="border-site-border has-checked:border-site-button has-focus-visible:outline-site-button rounded-block-inner min-h-control-md flex cursor-pointer items-center gap-3 border-2 px-3.5 py-2 has-focus-visible:outline-2 has-focus-visible:outline-offset-2"
            >
              <input
                type={several ? 'checkbox' : 'radio'}
                name={name}
                value={option.id}
                // The browser can't ask for "at least one" of several.
                required={(question.required && !several) || undefined}
                defaultChecked={given.includes(option.id) || undefined}
                className="accent-site-button size-5 shrink-0"
              />
              <QuestionPicture
                src={option.picture}
                alt={option.pictureAlt}
                small
              />
              <span
                className="min-w-0 flex-1 break-words"
                {...autoDir(option.text)}
              >
                {option.text}
              </span>
            </label>
          ))}
        </fieldset>
        {error}
        {hint}
        {children}
      </div>
    );
  const input = {
    id,
    name,
    disabled: disabled || undefined,
    required: question.required || undefined,
    defaultValue: given[0],
    'aria-invalid': missing || undefined,
    'aria-describedby': described,
  };
  return (
    <div className={cn(CARD, missing && 'border-site-text-2')} {...data}>
      <label htmlFor={id}>{head}</label>
      {picture}
      {question.kind === 'long_text' ? (
        <SiteTextarea rows={6} maxLength={LONG_ANSWER_MAX} {...input} />
      ) : question.kind === 'number' ? (
        <span className="flex max-w-72 items-center gap-2">
          {/* A text box: a number box refuses "3,5" in half of Europe. */}
          <SiteInput
            type="text"
            inputMode="decimal"
            maxLength={40}
            {...input}
          />
          {filled(question.unit) ? (
            <span className="flex-none text-sm">{question.unit}</span>
          ) : null}
        </span>
      ) : (
        <SiteInput type="text" maxLength={SHORT_ANSWER_MAX} {...input} />
      )}
      {error}
      {hint}
      {children}
    </div>
  );
}

const VERDICT_ICON: Record<QuizVerdict, typeof CheckIcon> = {
  right: CheckIcon,
  part: CheckIcon,
  wrong: CloseIcon,
  waiting: ClockIcon,
};

/** "Right", "Not right": a mark and a word, never a colour alone. */
export function VerdictMark({
  verdict,
  labels,
}: {
  verdict: QuizVerdict;
  labels?: Partial<QuizQuestionLabels>;
}) {
  const words = usePageWords('quizQuestion', labels);
  const Icon = VERDICT_ICON[verdict];
  return (
    <span
      data-verdict={verdict}
      className="inline-flex items-center gap-1.5 text-sm font-bold"
    >
      <span
        aria-hidden="true"
        className={cn(
          'flex size-6 flex-none items-center justify-center rounded-full',
          verdict === 'right'
            ? 'bg-site-button text-site-on-button'
            : 'border-site-text-2 text-site-text border-2'
        )}
      >
        <Icon size={14} />
      </span>
      {words[verdict]}
    </span>
  );
}

/** What the mark says under an answer: the right one, why, and a note. */
export function QuestionFeedback({
  question,
  mark,
  labels,
}: {
  question: QuizQuestion;
  mark: QuizMark;
  labels?: Partial<QuizQuestionLabels>;
}) {
  const words = usePageWords('quizQuestion', labels);
  const options = optionsOf(question, words);
  const right = (mark.answers ?? [])
    .map((answer) =>
      options
        ? options.find((option) => option.id === answer)?.text
        : filled(question.unit)
          ? `${answer} ${question.unit}`
          : answer
    )
    .filter(filled);
  const rows: [string, string, string][] = [];
  // Someone who was right doesn't need the answer again.
  if (right.length && mark.verdict !== 'right')
    rows.push(['answer', words.rightAnswer, right.join(', ')]);
  if (mark.explanation) rows.push(['why', words.why, mark.explanation]);
  if (mark.note) rows.push(['note', words.note, mark.note]);
  if (!rows.length) return null;
  return (
    <dl className="bg-site-surface-2 rounded-block-inner m-0 flex flex-col gap-2 p-3 text-sm">
      {rows.map(([key, label, text]) => (
        <div key={key} data-feedback={key} className="flex flex-col">
          <dt className="font-bold">{label}</dt>
          <dd
            className="m-0 break-words whitespace-pre-line"
            {...autoDir(text)}
          >
            {text}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** A question after it's sent: what was answered, and its mark. */
export function QuestionResult({
  question,
  place,
  values,
  mark,
  labels,
  locale,
}: {
  question: QuizQuestion;
  place?: { n: number; total: number };
  values?: QuizValues;
  mark?: QuizMark | null;
  labels?: Partial<QuizQuestionLabels>;
  locale?: string;
}) {
  const words = usePageWords('quizQuestion', labels);
  const shownLocale = usePageLocale(locale);
  const given = givenAnswers(values, question.id);
  const options = optionsOf(question, words);
  const answers: readonly QuizOption[] = options
    ? options.filter((option) => given.includes(option.id))
    : given.map((text) => ({
        id: text,
        text: filled(question.unit) ? `${text} ${question.unit}` : text,
      }));
  const got =
    mark?.points !== undefined && question.points
      ? words.got
          .replace('{n}', courseNumber(mark.points, shownLocale))
          .replace('{total}', courseNumber(question.points, shownLocale))
      : undefined;
  return (
    <li
      className={CARD}
      data-question={question.id}
      data-question-kind={question.kind}
    >
      <QuestionHead
        question={question}
        place={place}
        words={words}
        locale={shownLocale}
        points={got}
      />
      <QuestionPicture src={question.picture} alt={question.pictureAlt} />
      <div className="flex flex-col gap-1">
        <span className="text-site-text-2 text-sm">{words.answer}</span>
        {answers.length ? (
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {answers.map((answer) => (
              <li
                key={answer.id}
                className="flex items-center gap-2 font-semibold break-words whitespace-pre-line"
              >
                <QuestionPicture
                  src={answer.picture}
                  alt={answer.pictureAlt}
                  small
                />
                <span className="min-w-0" {...autoDir(answer.text)}>
                  {answer.text}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <span className="font-semibold">{words.noAnswer}</span>
        )}
      </div>
      {mark?.verdict ? (
        <VerdictMark verdict={mark.verdict} labels={labels} />
      ) : null}
      {mark ? (
        <QuestionFeedback question={question} mark={mark} labels={labels} />
      ) : null}
    </li>
  );
}
