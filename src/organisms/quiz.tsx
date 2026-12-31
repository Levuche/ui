import type { ReactNode } from 'react';
import { ProgressBar } from '../atoms/progress-bar';
import { SiteButton, SiteLinkButton } from '../atoms/button';
import {
  CheckIcon,
  ChevronDownIcon,
  ClockIcon,
  PenIcon,
  RetryIcon,
} from '../atoms/icons';
import { SiteLink } from '../atoms/link';
import { SiteHeading, SiteText } from '../atoms/text';
import {
  ClosedPanel,
  CourseBackLink,
  CourseForm,
  CourseNeighbours,
  CoursePanel,
  courseTime,
  fillWords,
  SendAndSave,
  type ClosedInfo,
  type LessonLink,
} from '../molecules/course-bits';
import { NO_MARKER } from '../molecules/dialog-button';
import { Field } from '../molecules/field';
import { QuestionField, QuestionResult } from '../molecules/quiz-question';
import { RichText } from '../molecules/rich-text';
import { cn } from '../system/cn';
import { courseNumber, coursePercent } from '../system/course-dates';
import { filled } from '../system/filled';
import { sameSitePath, safeHref } from '../system/href';
import type { LessonFields, LessonFilePart } from '../system/lesson';
import { usePageLocale, usePageWords } from '../system/page-words';
import {
  cleanMark,
  cleanQuestions,
  LONG_ANSWER_MAX,
  type QuizMark,
  type QuizQuestion,
  type QuizTries,
  type QuizValues,
} from '../system/quiz';
import { WORDS_EN } from '../system/words/en';
import { LessonParts } from './lesson-parts';

/*
 * A quiz and an assignment of a course, each one page and one form, drawn by
 * the app on the creator's own address (ui#202). No script: the form posts,
 * the app marks or keeps the answers and draws the page again with what
 * happened. Nothing here decides if an answer is right.
 */

export type QuizPageLabels = typeof WORDS_EN.quizPage;

export const QUIZ_PAGE_LABELS: QuizPageLabels = WORDS_EN.quizPage;

export type AssignmentPageLabels = typeof WORDS_EN.assignmentPage;

export const ASSIGNMENT_PAGE_LABELS: AssignmentPageLabels =
  WORDS_EN.assignmentPage;

/** What both pages take around their form. */
type CourseStepProps = {
  /** The course's name, over the page's. */
  courseTitle?: string;
  title: string;
  /** Its place in the course, as step 3 of 24. */
  position?: { n: number; total: number };
  /** Why it can't be opened: shown in place of the page. */
  closed?: ClosedInfo;
  previous?: LessonLink;
  next?: LessonLink;
  /** The course's outline, for Back to the course. */
  outlineHref?: string;
  headingAs?: 'h1' | 'h2';
  /** The locale for dates and numbers; the page's language when unset. */
  locale?: string;
  /** The course's time zone: a day with an hour is said on its clock. */
  timeZone?: string;
  className?: string;
};

/** The names, place and kind over a quiz or an assignment, and what's under. */
function CourseStep({
  kind,
  name,
  courseTitle,
  title,
  position,
  closed,
  previous,
  next,
  outlineHref,
  headingAs = 'h1',
  locale,
  timeZone,
  className,
  children,
}: CourseStepProps & {
  /** What `data-course` says. */
  kind: 'quiz' | 'assignment';
  /** What it is in words, as "Quiz". */
  name: string;
  children: ReactNode;
}) {
  const lesson = usePageWords('lessonPage');
  const facts = [
    name,
    position && position.n > 0 && position.total >= position.n
      ? lesson.position
          .replace('{n}', courseNumber(position.n, locale))
          .replace('{total}', courseNumber(position.total, locale))
      : null,
  ].filter(Boolean);
  return (
    <article
      data-course={kind}
      className={cn('text-site-text flex min-w-0 flex-col gap-5', className)}
    >
      <div className="flex flex-col gap-1">
        {filled(courseTitle) ? (
          <SiteText muted className="text-sm break-words">
            {courseTitle}
          </SiteText>
        ) : null}
        <SiteHeading as={headingAs} size="lg" className="break-words">
          {title}
        </SiteHeading>
        <div className="text-site-text-2 flex flex-wrap gap-x-3 text-sm tabular-nums">
          {facts.map((fact) => (
            <span key={fact}>{fact}</span>
          ))}
        </div>
      </div>
      {closed ? (
        <ClosedPanel closed={closed} locale={locale} timeZone={timeZone} />
      ) : (
        children
      )}
      <CourseNeighbours previous={previous} next={next} words={lesson} />
      <CourseBackLink href={outlineHref}>{lesson.back}</CourseBackLink>
    </article>
  );
}

/* Quiz ------------------------------------------------------------------- */

/** What came of a quiz that was sent. */
export interface QuizResult {
  /**
   * - passed, failed: with a pass mark
   * - sent: no pass mark, or the creator shows no result
   * - waiting: the creator must read some answers first
   */
  state: 'passed' | 'failed' | 'sent' | 'waiting';
  /** Out of 100, when the learner may see it. */
  percent?: number;
  points?: number;
  pointsTotal?: number;
  /** The best try so far, out of 100. */
  best?: number;
  /** Each question's mark, by question id. */
  marks?: Readonly<Record<string, QuizMark>>;
}

const RESULT_ICON = {
  passed: CheckIcon,
  failed: RetryIcon,
  sent: CheckIcon,
  waiting: ClockIcon,
} as const;

/** The score as a number, words and a bar with the pass mark's place. */
function Score({
  result,
  words,
  locale,
}: {
  result: QuizResult;
  words: QuizPageLabels;
  locale?: string;
}) {
  const { percent, points, pointsTotal } = result;
  if (typeof percent !== 'number' || !Number.isFinite(percent)) return null;
  return (
    <div className="flex flex-col gap-2" data-quiz-score={percent}>
      <p className="m-0 flex flex-wrap items-baseline gap-x-3">
        <span className="sr-only">{words.score}: </span>
        <span className="text-4xl font-bold tabular-nums">
          {coursePercent(percent, locale)}
        </span>{' '}
        {typeof points === 'number' && typeof pointsTotal === 'number' ? (
          <span className="text-sm tabular-nums">
            {words.points
              .replace('{n}', courseNumber(points, locale))
              .replace('{total}', courseNumber(pointsTotal, locale))}
          </span>
        ) : null}
      </p>
    </div>
  );
}

/** How many tries are left and when the next one opens. */
function TriesLine({
  tries,
  words,
  locale,
  timeZone,
  zone,
}: {
  tries: QuizTries | undefined;
  words: QuizPageLabels;
  locale?: string;
  timeZone?: string;
  zone: string;
}) {
  if (!tries) return null;
  const { left } = tries;
  const next = courseTime(tries.nextOn, locale, timeZone, zone);
  return (
    <>
      <span>
        {typeof left !== 'number'
          ? words.triesFree
          : left > 0
            ? words.triesLeft.replace('{n}', courseNumber(left, locale))
            : words.triesNone}
      </span>
      {next && left !== 0 ? (
        <span>{fillWords(words.nextOn, { date: next })}</span>
      ) : null}
    </>
  );
}

/**
 * A quiz: every question on one page, sent as one form, then the result. The
 * form posts each answer as `q.<question id>`; the app marks it and draws the
 * page again, with `result` once it's sent, or with `values` and `missing`
 * when an answer is missing. A result shows the score, passed or not in
 * words, each answer with its mark, the right answers only when the app sends
 * them, and what's left to try.
 */
export function QuizPage({
  intro,
  questions,
  action,
  fields,
  values,
  missing = [],
  canSave = false,
  saved = false,
  passMark,
  tries,
  result,
  retryHref,
  retryAction,
  labels,
  locale,
  ...step
}: CourseStepProps & {
  /** Words over the questions, as a lesson's text. */
  intro?: string;
  questions: readonly QuizQuestion[];
  /** Where the answers post: a path on this same site. */
  action?: string;
  fields?: LessonFields;
  /** What was typed or picked, by question id. */
  values?: QuizValues;
  /** Ids of the questions the app found no answer for. */
  missing?: readonly string[];
  /** Offers Save for later, which posts `save` as "1" with the answers. */
  canSave?: boolean;
  /** The page is drawn after a save: says so. */
  saved?: boolean;
  /** Out of 100. Left out, there's nothing to pass. */
  passMark?: number;
  /** Left out, nothing is said about tries. */
  tries?: QuizTries;
  /** Once it's sent: the result in place of the form. */
  result?: QuizResult;
  /** Where Try again goes: a path on this same site. */
  retryHref?: string;
  /** Or where it posts, with `fields`. */
  retryAction?: string;
  labels?: Partial<QuizPageLabels>;
}) {
  const words = usePageWords('quizPage', labels);
  const { zone } = usePageWords('courseOutline');
  const shownLocale = usePageLocale(locale);
  const { headingAs = 'h1', timeZone } = step;
  const shown = cleanQuestions(questions);
  const subHeading = headingAs === 'h1' ? 'h2' : 'h3';
  const pass =
    typeof passMark === 'number' && passMark > 0 ? (
      <span>
        {words.passMark.replace(
          '{percent}',
          coursePercent(passMark, shownLocale)
        )}
      </span>
    ) : null;
  const rules =
    pass || tries ? (
      <p
        data-quiz-rules=""
        className="text-site-text-2 m-0 flex flex-wrap gap-x-4 gap-y-1 text-sm tabular-nums"
      >
        {pass}
        <TriesLine
          tries={tries}
          words={words}
          locale={shownLocale}
          timeZone={timeZone}
          zone={zone}
        />
      </p>
    ) : null;
  const mayRetry =
    tries?.left !== 0 && !tries?.nextOn && result?.state !== 'waiting';
  const retryTo = mayRetry ? sameSitePath(retryHref) : undefined;
  const retryPost = mayRetry ? sameSitePath(retryAction) : undefined;
  const retryLook = {
    size: 'lg',
    variant: result?.state === 'failed' ? 'solid' : 'outline',
    action: 'retry_quiz',
  } as const;
  const Icon = result ? (RESULT_ICON[result.state] ?? CheckIcon) : CheckIcon;
  const absent = new Set(missing);
  return (
    <CourseStep kind="quiz" name={words.kind} {...step} locale={shownLocale}>
      {result ? (
        <>
          <CoursePanel
            icon={<Icon size={24} />}
            title={words[result.state] ?? words.sent}
            titleAs={subHeading}
            data-quiz-result={result.state}
          >
            {result.state === 'waiting' ? (
              <SiteText muted className="text-sm">
                {words.waitingText}
              </SiteText>
            ) : null}
            <Score result={result} words={words} locale={shownLocale} />
            {typeof result.percent === 'number' ? (
              <div aria-hidden="true" className="max-w-96">
                <ProgressBar
                  value={result.percent}
                  max={100}
                  className="bg-site-bg"
                />
              </div>
            ) : null}
            {rules}
            {typeof result.best === 'number' ? (
              <SiteText muted className="text-sm tabular-nums">
                {words.best.replace(
                  '{percent}',
                  coursePercent(result.best, shownLocale)
                )}
              </SiteText>
            ) : null}
          </CoursePanel>
          {retryTo ? (
            <SiteLinkButton href={retryTo} newTab={false} {...retryLook}>
              {words.retry}
            </SiteLinkButton>
          ) : retryPost ? (
            <CourseForm action={retryPost} fields={fields}>
              <SiteButton type="submit" fullWidth {...retryLook}>
                {words.retry}
              </SiteButton>
            </CourseForm>
          ) : null}
          {shown.length ? (
            <section className="flex min-w-0 flex-col gap-3">
              <SiteHeading as={subHeading} size="md">
                {words.answers}
              </SiteHeading>
              <ol className="m-0 flex list-none flex-col gap-3 p-0">
                {shown.map((question, i) => (
                  <QuestionResult
                    key={question.id}
                    question={question}
                    place={{ n: i + 1, total: shown.length }}
                    values={values}
                    mark={cleanMark(result.marks?.[question.id])}
                    locale={shownLocale}
                  />
                ))}
              </ol>
            </section>
          ) : null}
        </>
      ) : (
        <>
          {filled(intro) ? <RichText text={intro} lesson headings /> : null}
          {rules}
          {shown.length === 0 ? (
            <SiteText muted className="text-sm" data-quiz-empty="">
              {words.empty}
            </SiteText>
          ) : (
            <CourseForm
              action={action}
              fields={fields}
              className="flex min-w-0 flex-col gap-4"
              data-quiz-form=""
            >
              <p
                role="status"
                className="bg-site-surface-2 rounded-block-inner m-0 p-3 text-sm font-semibold empty:sr-only"
              >
                {absent.size ? words.missing : saved ? words.saved : null}
              </p>
              {shown.map((question, i) => (
                <QuestionField
                  key={question.id}
                  question={question}
                  place={{ n: i + 1, total: shown.length }}
                  values={values}
                  missing={absent.has(question.id)}
                  locale={shownLocale}
                />
              ))}
              <SendAndSave
                send={words.send}
                save={canSave ? words.save : undefined}
                action="send_quiz"
              />
            </CourseForm>
          )}
        </>
      )}
    </CourseStep>
  );
}

/* Assignment ------------------------------------------------------------- */

/**
 * Where an assignment stands:
 * - open: nothing handed in yet
 * - sent: handed in, and nobody has to approve it
 * - waiting: handed in, waiting for the creator
 * - sent-back: the creator asks for a change
 * - approved: the creator said yes
 */
export type AssignmentState =
  'open' | 'sent' | 'waiting' | 'sent-back' | 'approved';

export const ASSIGNMENT_STATES: readonly AssignmentState[] = [
  'open',
  'sent',
  'waiting',
  'sent-back',
  'approved',
];

/** What a learner handed in, once. */
export interface AssignmentWork {
  /** When, as an ISO date. */
  on?: string;
  text?: string;
  /** A link to it, https only. */
  link?: string;
  /** What the creator wrote back. */
  note?: string;
}

/** A learner's link: https only, opened in a new tab. */
const workLink = (link: string | undefined) => {
  const href = safeHref(link);
  return href && /^https:\/\//i.test(href) ? href : undefined;
};

/** What was handed in, as its words and its link, never as HTML. */
function Work({ work }: { work: AssignmentWork }) {
  const link = workLink(work.link);
  return (
    <>
      {filled(work.text) ? (
        <p className="m-0 break-words whitespace-pre-line" dir="auto">
          {work.text}
        </p>
      ) : null}
      {link ? (
        <SiteLink
          href={link}
          newTab
          nofollow
          className="text-site-link min-h-control inline-flex items-center self-start font-semibold [overflow-wrap:anywhere] underline underline-offset-2"
        >
          {link}
        </SiteLink>
      ) : null}
    </>
  );
}

function Note({ note, title }: { note: string; title: string }) {
  return (
    <blockquote
      className="border-site-button m-0 flex flex-col gap-1 border-s-4 ps-4"
      data-assignment-note=""
    >
      <p className="m-0 text-sm font-bold">{title}</p>
      <p className="m-0 break-words whitespace-pre-line" dir="auto">
        {note}
      </p>
    </blockquote>
  );
}

const WORK_ICON = {
  sent: CheckIcon,
  waiting: ClockIcon,
  'sent-back': PenIcon,
  approved: CheckIcon,
} as const;

/**
 * An assignment: what to do, example files, and a form to hand it in as
 * words, a link or both. Once it's handed in it says where it stands: with
 * the creator, sent back with a note and the form ready to change, or
 * approved. Earlier versions fold away under it.
 */
export function AssignmentPage({
  task,
  examples = [],
  state = 'open',
  answers = ['text', 'link'],
  work,
  earlier = [],
  action,
  fields,
  values = {},
  problem,
  canSave = false,
  saved = false,
  labels,
  locale,
  ...step
}: CourseStepProps & {
  /** What to do, as a lesson's text. */
  task?: string;
  /** Files to look at or start from. */
  examples?: readonly Omit<LessonFilePart, 'kind'>[];
  state?: AssignmentState;
  /** What can be handed in. */
  answers?: readonly ('text' | 'link')[];
  /** The newest version handed in. */
  work?: AssignmentWork;
  /** The ones before it, newest first. */
  earlier?: readonly AssignmentWork[];
  /** Where it's handed in: a path on this same site. Left out, no form. */
  action?: string;
  fields?: LessonFields;
  /** What was typed, to draw the form again. */
  values?: { text?: string; link?: string };
  /** What the app's check found. */
  problem?: 'empty' | 'link';
  /** Offers Save for later, which posts `save` as "1" with the work. */
  canSave?: boolean;
  /** The page is drawn after a save: says so. */
  saved?: boolean;
  labels?: Partial<AssignmentPageLabels>;
}) {
  const words = usePageWords('assignmentPage', labels);
  const { zone } = usePageWords('courseOutline');
  const shownLocale = usePageLocale(locale);
  const { headingAs = 'h1', timeZone } = step;
  const shown = ASSIGNMENT_STATES.includes(state) ? state : 'open';
  const subHeading = headingAs === 'h1' ? 'h2' : 'h3';
  const when = (iso?: string) => courseTime(iso, shownLocale, timeZone, zone);
  const sentOn = when(work?.on);
  const takesText = answers.includes('text');
  const takesLink = answers.includes('link');
  const canSend =
    (shown === 'open' || shown === 'sent-back') &&
    (takesText || takesLink) &&
    !!sameSitePath(action);
  const again = shown === 'sent-back';
  const title =
    shown === 'sent-back'
      ? words.sentBackTitle
      : shown === 'approved'
        ? words.approvedTitle
        : words.sentTitle;
  const Icon = shown === 'open' ? CheckIcon : WORK_ICON[shown];
  const versions = earlier.filter(
    (one) => one && (filled(one.text) || workLink(one.link))
  );
  // Sent back, the form starts from what was handed in.
  const typed = again ? { ...work, ...values } : values;
  return (
    <CourseStep
      kind="assignment"
      name={words.kind}
      {...step}
      locale={shownLocale}
    >
      {shown !== 'open' ? (
        <CoursePanel
          icon={<Icon size={24} />}
          title={title}
          titleAs={subHeading}
          strong={again}
          data-assignment-state={shown}
        >
          {sentOn ? (
            <p className="m-0 text-sm">
              {fillWords(words.sentOn, { date: sentOn })}
            </p>
          ) : null}
          {shown === 'waiting' || again ? (
            <p className="m-0 text-sm">
              {again ? words.sentBack : words.waiting}
            </p>
          ) : null}
        </CoursePanel>
      ) : null}
      {shown !== 'open' && filled(work?.note) ? (
        <Note note={work.note} title={words.note} />
      ) : null}
      {filled(task) ? (
        <section className="flex min-w-0 flex-col gap-3">
          <SiteHeading as={subHeading} size="md">
            {words.task}
          </SiteHeading>
          <RichText text={task} lesson />
        </section>
      ) : null}
      <LessonParts
        parts={examples.map((file) => ({ ...file, kind: 'file' as const }))}
        headingAs={subHeading}
      />
      {canSend ? (
        <CourseForm
          action={action}
          fields={fields}
          className="flex min-w-0 flex-col gap-4"
          data-assignment-form=""
        >
          <p
            role="status"
            className="bg-site-surface-2 rounded-block-inner m-0 p-3 text-sm font-semibold empty:sr-only"
          >
            {problem === 'empty' ? words.empty : saved ? words.saved : null}
          </p>
          {takesText ? (
            <Field
              label={words.text}
              name="text"
              multiline
              rows={10}
              maxLength={LONG_ANSWER_MAX}
              required={!takesLink || undefined}
              defaultValue={typed.text}
            />
          ) : null}
          {takesLink ? (
            <Field
              label={words.link}
              name="link"
              type="url"
              inputMode="url"
              maxLength={2000}
              required={!takesText || undefined}
              hint={words.linkHint}
              defaultValue={typed.link}
              error={problem === 'link' ? words.linkError : undefined}
            />
          ) : null}
          <SendAndSave
            send={again ? words.sendAgain : words.send}
            save={canSave ? words.save : undefined}
            action="hand_in"
          />
        </CourseForm>
      ) : null}
      {work && !canSend && shown !== 'open' ? (
        <section
          className="flex min-w-0 flex-col gap-2"
          data-assignment-work=""
        >
          <SiteHeading as={subHeading} size="sm">
            {words.yours}
          </SiteHeading>
          <Work work={work} />
        </section>
      ) : null}
      {versions.length ? (
        <details
          className="group/earlier border-site-border rounded-block-inner min-w-0 border"
          data-assignment-earlier=""
        >
          <summary
            className={cn(
              'min-h-control-md rounded-block-inner flex cursor-pointer items-center justify-between gap-2 px-4 font-semibold',
              NO_MARKER
            )}
          >
            {words.earlier}
            <ChevronDownIcon
              size={18}
              className="flex-none group-open/earlier:rotate-180 motion-safe:transition-transform"
            />
          </summary>
          <ol className="m-0 flex list-none flex-col gap-4 px-4 pt-1 pb-4">
            {versions.map((one, i) => {
              const on = when(one.on);
              return (
                <li key={i} className="flex min-w-0 flex-col gap-2">
                  <p className="text-site-text-2 m-0 flex flex-wrap gap-x-3 text-sm font-semibold">
                    <span>
                      {words.version.replace(
                        '{n}',
                        courseNumber(versions.length - i, shownLocale)
                      )}
                    </span>
                    {on ? <span className="font-normal">{on}</span> : null}
                  </p>
                  <Work work={one} />
                  {filled(one.note) ? (
                    <Note note={one.note} title={words.note} />
                  ) : null}
                </li>
              );
            })}
          </ol>
        </details>
      ) : null}
    </CourseStep>
  );
}
