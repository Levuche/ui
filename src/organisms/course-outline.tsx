import type { ReactNode } from 'react';
import { ProgressBar } from '../atoms/progress-bar';
import {
  CheckIcon,
  ChevronDownIcon,
  ClockIcon,
  LockIcon,
  PenIcon,
  PlayIcon,
  RetryIcon,
  SparkIcon,
  StarIcon,
} from '../atoms/icons';
import { SiteLinkButton } from '../atoms/button';
import { SiteLink } from '../atoms/link';
import { SiteHeading, SiteText } from '../atoms/text';
import {
  CourseBackLink,
  CoursePanel,
  courseTime,
  fillWords,
} from '../molecules/course-bits';
import { NO_MARKER } from '../molecules/dialog-button';
import { cn } from '../system/cn';
import { courseNumber } from '../system/course-dates';
import {
  cleanOutlineItems,
  cleanOutlineModules,
  cleanProgress,
  isClosedState,
  isSection,
  lessonState,
  modulesToItems,
  outlineGroups,
  outlineLessons,
  outlineProgress,
  OUTLINE_OPEN_LESSONS,
  type CourseLesson,
  type CourseOutlineItem,
  type CourseOutlineModule,
  type CourseOutlineSection,
  type CourseProgress,
  type LessonState,
  type OutlineLock,
} from '../system/course-outline';
import { filled } from '../system/filled';
import { safeHref, sameSitePath } from '../system/href';
import { usePageLocale, usePageWords } from '../system/page-words';
import { WORDS_EN } from '../system/words/en';

/*
 * A course's outline for a buyer (ui#202), drawn by the app on the creator's
 * own address in the creator's theme. It runs no script: lessons are links
 * and long sections fold away in <details>. It shows what the app gives it
 * and decides nothing.
 *
 * It isn't a block a creator adds, so it writes no data-block and has no
 * settings or edit marks.
 */

/** The outline page's words. */
export type CourseOutlineLabels = typeof WORDS_EN.courseOutline;

export const COURSE_OUTLINE_LABELS: CourseOutlineLabels =
  WORDS_EN.courseOutline;

/** The lesson to go on with. */
export interface CourseGoOn {
  title: string;
  /** Its page: a path on this same site. */
  href: string;
  /** Where they stopped, written by the app, as "At 4:05 of 12:30". */
  detail?: string;
}

/** What the creator added or changed since the learner was last here. */
export interface CourseNews {
  /** The creator's own line, as "Two new lessons on grinding". */
  note?: string;
  /** When it went live, as an ISO date. */
  on?: string;
}

/** The learner finished the course. */
export interface CourseFinished {
  /** When, as an ISO date. */
  on?: string;
  /** The certificate's page: a path on this same site. */
  certificateHref?: string;
}

/** Until when a refund can still be asked for. */
export interface CourseRefund {
  /** Whole days left after today; 0 on the last day. */
  daysLeft: number;
  /** The last day, as an ISO date. */
  until: string;
  /** Where to ask: a path on this same site. */
  href?: string;
}

/** How long the course stays open to this learner. */
export type CourseAccess = { kind: 'no-end' } | { kind: 'until'; on: string };

/** The small mark before a lesson. Each state has a shape of its own. */
function StateMark({ state }: { state: LessonState }) {
  const box =
    'flex size-6 flex-none items-center justify-center rounded-full border-2';
  if (state === 'done')
    return (
      <span
        aria-hidden="true"
        className={cn(
          box,
          'bg-site-button text-site-on-button border-transparent'
        )}
      >
        <CheckIcon size={14} />
      </span>
    );
  if (isClosedState(state))
    return (
      <span
        aria-hidden="true"
        className={cn(box, 'text-site-text-2 border-transparent')}
      >
        <LockIcon size={16} />
      </span>
    );
  const icon =
    state === 'preview' ? (
      <PlayIcon size={12} />
    ) : state === 'waiting' ? (
      <ClockIcon size={14} />
    ) : state === 'sent-back' ? (
      <PenIcon size={12} />
    ) : state === 'failed' ? (
      <RetryIcon size={13} />
    ) : state === 'started' ? (
      <span className="size-2 rounded-full bg-current" />
    ) : null;
  return (
    <span
      aria-hidden="true"
      className={cn(
        box,
        icon ? 'text-site-link border-current' : 'border-site-text-2'
      )}
    >
      {icon}
    </span>
  );
}

type Shown = {
  words: CourseOutlineLabels;
  locale?: string;
  timeZone?: string;
};

/** Why a lesson or a section is shut, in a few words. */
function lockLine(lock: OutlineLock, { words, locale, timeZone }: Shown) {
  const date = courseTime(lock.opensOn, locale, timeZone, words.zone);
  switch (lock.why) {
    case 'after-item':
      if (lock.after) return fillWords(words.after, { title: lock.after });
      break;
    case 'pass-item':
      if (lock.after) return fillWords(words.pass, { title: lock.after });
      break;
    case 'after-finish':
      return words.finish;
    case 'by-hand':
      return words.byHand;
    case 'other-tier':
      return words.tier;
    case 'taken-down':
      return words.takenDown;
    case 'access-ended':
    case 'course-closed':
      return words.ended;
    case 'payment-late':
    case 'paused':
      return words.paused;
  }
  return date ? fillWords(words.opensOn, { date }) : words.locked;
}

/** What a lesson's state says beside it; nothing for one that's just open. */
function stateLine(lesson: CourseLesson, state: LessonState, shown: Shown) {
  const { words } = shown;
  switch (state) {
    case 'locked':
      return lockLine(lesson, shown);
    case 'done':
      return words.done;
    case 'preview':
      return words.preview;
    case 'started':
      return words.started;
    case 'waiting':
      return words.waiting;
    case 'sent-back':
      return words.sentBack;
    case 'failed':
      return words.failed;
    case 'ended':
      return words.ended;
    default:
      return null;
  }
}

/** One lesson's row: its mark, its title (a link when it opens) and notes. */
function OutlineLesson({
  lesson,
  shown,
  quiet = false,
}: {
  lesson: CourseLesson;
  shown: Shown;
  /** Its section says why it's shut, so the row doesn't say it again. */
  quiet?: boolean;
}) {
  const { words, locale } = shown;
  const state = lessonState(lesson.state);
  const closed = isClosedState(state);
  const href = closed ? undefined : sameSitePath(lesson.href);
  const note =
    quiet && state === 'locked' && !lesson.opensOn && !lesson.why
      ? null
      : stateLine(lesson, state, shown);
  const name = <span className="min-w-0 break-words">{lesson.title}</span>;
  const kind =
    lesson.kind === 'quiz'
      ? words.quiz
      : lesson.kind === 'assignment'
        ? words.assignment
        : null;
  const notes = [
    note ? (
      <span key="note" data-lesson-note="">
        {note}
      </span>
    ) : null,
    // The state already says it for a preview.
    lesson.preview && state !== 'preview' ? (
      <span key="preview">{words.preview}</span>
    ) : null,
    kind ? <span key="kind">{kind}</span> : null,
    filled(lesson.label) ? <span key="label">{lesson.label}</span> : null,
    lesson.optional ? <span key="optional">{words.optional}</span> : null,
    lesson.day ? (
      <span key="day">
        {words.day.replace('{n}', courseNumber(lesson.day, locale))}
      </span>
    ) : null,
    filled(lesson.length) ? (
      <span key="length" className="tabular-nums">
        {lesson.length}
      </span>
    ) : null,
  ].filter(Boolean);
  return (
    <li
      data-lesson-state={state}
      className={cn(
        'rounded-block-inner flex items-start gap-3 px-2 py-2',
        lesson.current && 'bg-site-surface-2'
      )}
    >
      <StateMark state={state} />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="flex flex-wrap items-center gap-x-2">
          {href ? (
            <SiteLink
              href={href}
              newTab={false}
              aria-current={lesson.current ? 'page' : undefined}
              className="text-site-text min-h-control -my-2 inline-flex min-w-0 items-center font-semibold underline-offset-2 hover:underline"
            >
              {name}
            </SiteLink>
          ) : (
            <span
              className={cn(
                'min-h-control -my-2 inline-flex min-w-0 items-center font-semibold',
                closed && 'text-site-text-2'
              )}
            >
              {name}
            </span>
          )}
          {lesson.isNew ? (
            <span
              data-lesson-new=""
              className="bg-site-button text-site-on-button rounded-full px-2 py-0.5 text-xs font-bold"
            >
              {words.isNew}
            </span>
          ) : null}
        </span>
        {notes.length ? (
          <span className="text-site-text-2 flex flex-wrap gap-x-3 text-sm">
            {notes}
          </span>
        ) : null}
      </div>
    </li>
  );
}

/** A list of lessons, one row each. */
function LessonList({
  lessons,
  shown,
  quiet,
}: {
  lessons: readonly CourseLesson[];
  shown: Shown;
  quiet?: boolean;
}) {
  return (
    <ol className="m-0 flex list-none flex-col gap-1 p-0">
      {lessons.map((lesson, l) => (
        <OutlineLesson key={l} lesson={lesson} shown={shown} quiet={quiet} />
      ))}
    </ol>
  );
}

const HEADINGS = ['h2', 'h3', 'h4'] as const;

type Level = {
  /** Its place in HEADINGS. */
  heading: number;
  /** Its name for a level, as "Week", from the creator. */
  names: readonly (string | undefined)[];
  /** How deep it is, from 0. */
  depth: number;
  quiet?: boolean;
};

/**
 * A section's own number, as "Week 2", when the creator named the level and
 * the title doesn't start with it already.
 */
function levelName(
  name: string | undefined,
  n: number,
  title: string,
  locale?: string
) {
  if (!filled(name)) return undefined;
  const words = `${name.trim()} ${courseNumber(n, locale)}`;
  return title.toLocaleLowerCase().startsWith(words.toLocaleLowerCase())
    ? undefined
    : words;
}

/** How far a folded part is, and why it's shut. */
function PartNote({
  progress,
  lock,
  shown,
}: {
  progress: CourseProgress;
  lock?: ReactNode;
  shown: Shown;
}) {
  const { words, locale } = shown;
  if (!lock && progress.total === 0) return null;
  return (
    <span className="text-site-text-2 flex flex-wrap gap-x-3 text-sm">
      {lock ? (
        <span
          data-section-locked=""
          className="inline-flex min-w-0 items-start gap-1.5"
        >
          <LockIcon size={14} className="mt-0.5 flex-none" />
          <span className="min-w-0">{lock}</span>
        </span>
      ) : (
        <span className="tabular-nums">
          {words.progress
            .replace('{done}', courseNumber(progress.done, locale))
            .replace('{total}', courseNumber(progress.total, locale))}
        </span>
      )}
    </span>
  );
}

/** A part that folds away, with no script. */
function Fold({
  open,
  title,
  note,
  children,
}: {
  open: boolean;
  title: ReactNode;
  note: ReactNode;
  children: ReactNode;
}) {
  return (
    <details
      open={open}
      data-course-module=""
      className="group/fold border-site-border rounded-block-inner min-w-0 border"
    >
      <summary
        className={cn(
          'min-h-control-lg rounded-block-inner flex cursor-pointer items-center gap-3 px-4 py-2.5',
          NO_MARKER
        )}
      >
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          {title}
          {note}
        </span>
        <ChevronDownIcon
          size={20}
          className="text-site-text-2 flex-none group-open/fold:rotate-180 motion-safe:transition-transform"
        />
      </summary>
      <div className="border-site-border flex flex-col gap-4 border-t px-2 py-3">
        {children}
      </div>
    </details>
  );
}

/** Whether any of these lessons is the one to show first. */
const holds = (
  items: readonly CourseOutlineItem[],
  is: (lesson: CourseLesson) => boolean
) => outlineLessons(items).some(is);

/** The steps at one level: sections, and the lessons between them. */
function OutlineSteps({
  items,
  shown,
  level,
  fold,
  here,
}: {
  items: readonly CourseOutlineItem[];
  shown: Shown;
  level: Level;
  /** Sections fold away: the outline is long. */
  fold: boolean;
  /** Finds the lesson whose part starts open. */
  here: (lesson: CourseLesson) => boolean;
}) {
  const { words, locale } = shown;
  const groups = outlineGroups(items);
  let number = 0;
  return groups.map((group, g) => {
    if (!('section' in group)) {
      const list = (
        <LessonList lessons={group.lessons} shown={shown} quiet={level.quiet} />
      );
      if (!group.split) return <div key={g}>{list}</div>;
      return (
        <Fold
          key={g}
          open={group.lessons.some(here)}
          title={
            <span className="font-bold">
              {words.range
                .replace('{from}', courseNumber(group.from, locale))
                .replace('{to}', courseNumber(group.to, locale))}
            </span>
          }
          note={
            <PartNote progress={outlineProgress(group.lessons)} shown={shown} />
          }
        >
          {list}
        </Fold>
      );
    }
    const { section } = group;
    number += 1;
    const name = levelName(
      level.names[level.depth],
      number,
      section.title,
      locale
    );
    const heading = (
      <SiteHeading
        as={HEADINGS[Math.min(level.heading, HEADINGS.length - 1)]}
        size="sm"
        className="flex min-w-0 flex-col break-words"
      >
        {name ? (
          <span className="text-site-text-2 text-xs font-semibold">
            {name}
            <span className="sr-only">: </span>
          </span>
        ) : null}
        {section.title}
      </SiteHeading>
    );
    const lock = section.locked ? lockLine(section, shown) : undefined;
    const inside = (
      <OutlineSteps
        items={section.items}
        shown={shown}
        level={{
          ...level,
          heading: level.heading + 1,
          depth: level.depth + 1,
          quiet: level.quiet || section.locked,
        }}
        fold={false}
        here={here}
      />
    );
    if (fold)
      return (
        <Fold
          key={g}
          open={holds(section.items, here)}
          title={heading}
          note={
            <PartNote
              progress={outlineProgress(section.items)}
              lock={lock}
              shown={shown}
            />
          }
        >
          {inside}
        </Fold>
      );
    return (
      <div
        key={g}
        className={cn(
          'flex min-w-0 flex-col gap-2',
          // A section inside a section sits a little in, with a line.
          level.depth > 0 && 'border-site-border border-s-2 ps-3'
        )}
        data-course-module=""
      >
        {heading}
        {lock ? (
          <PartNote
            progress={{ done: 0, total: 0 }}
            lock={lock}
            shown={shown}
          />
        ) : null}
        {inside}
      </div>
    );
  });
}

/** The big link to the lesson they stopped at. */
function GoOn({ goOn, label }: { goOn: CourseGoOn; label: string }) {
  const href = sameSitePath(goOn.href);
  if (!href || !filled(goOn.title)) return null;
  return (
    <SiteLink
      href={href}
      newTab={false}
      action="go_on_with_course"
      data-course-go-on=""
      className="bg-site-button text-site-on-button rounded-block-inner flex min-w-0 items-center gap-4 p-4 no-underline transition-opacity hover:opacity-90 motion-reduce:transition-none"
    >
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-sm">{label}</span>{' '}
        <span className="text-lg leading-tight font-bold break-words">
          {goOn.title}
        </span>{' '}
        {filled(goOn.detail) ? (
          <span className="text-sm tabular-nums">{goOn.detail}</span>
        ) : null}
      </span>
      <span
        aria-hidden="true"
        className="flex size-11 flex-none items-center justify-center rounded-full border-2 border-current"
      >
        <PlayIcon size={20} />
      </span>
    </SiteLink>
  );
}

/** What the refund line says for the days left, or null once they're over. */
function refundLine(refund: CourseRefund | undefined, shown: Shown) {
  const days = refund?.daysLeft;
  if (typeof days !== 'number' || !Number.isInteger(days) || days < 0)
    return null;
  const { words, locale, timeZone } = shown;
  if (days === 0) return words.refundToday;
  const date = courseTime(refund?.until, locale, timeZone, words.zone);
  if (!date) return null;
  return fillWords(days === 1 ? words.refundOne : words.refundDays, {
    n: courseNumber(days, locale),
    date,
  });
}

/**
 * A course's outline for a buyer: its sections and lessons on up to three
 * levels, each lesson's state in words and a mark, and how far they are.
 * Over them, the lesson to go on with, a finished course's certificate and
 * what's new; under them, how long it stays open and until when a refund can
 * be asked for. Each lesson they can open is a link to its page; a locked
 * one is words only, and a locked section locks everything in it.
 *
 * An outline of more than OUTLINE_OPEN_LESSONS lessons folds its sections
 * away and opens the one the learner is in, so 600 lessons read as a short
 * list. `side` draws it small, to sit beside a lesson.
 */
export function CourseOutline({
  title,
  modules,
  items,
  levelNames = [],
  progress,
  goOn,
  finished,
  news,
  refund,
  access,
  closesOn,
  side = false,
  backHref,
  headingAs = 'h1',
  labels,
  locale,
  timeZone,
  className,
}: {
  /** The course's name. */
  title: string;
  /**
   * Its modules and lessons, with each lesson's state, from the app: two
   * levels. `items` holds more and is read first.
   */
  modules?: readonly CourseOutlineModule[];
  /** Its sections, lessons, quizzes and assignments, on up to three levels. */
  items?: readonly CourseOutlineItem[];
  /** The creator's own names for each level, as ['Week', 'Day']. */
  levelNames?: readonly (string | undefined)[];
  /** The app's own count; worked out from the lessons when left out. */
  progress?: CourseProgress;
  /** The lesson to go on with, or to start with when nothing is done. */
  goOn?: CourseGoOn;
  finished?: CourseFinished;
  news?: CourseNews;
  refund?: CourseRefund;
  access?: CourseAccess;
  /** The day the whole course closes, as an ISO date. */
  closesOn?: string;
  /** Small, for beside a lesson: the title, progress and lessons alone. */
  side?: boolean;
  /** The creator's page, for Back to the page. */
  backHref?: string;
  /** The page heading's level: `h1` on a page of its own. */
  headingAs?: 'h1' | 'h2';
  labels?: Partial<CourseOutlineLabels>;
  /** The locale for open dates; the page's language when unset. */
  locale?: string;
  /** The course's time zone: a day with an hour is said on its clock. */
  timeZone?: string;
  className?: string;
}) {
  const words = usePageWords('courseOutline', labels);
  const shownLocale = usePageLocale(locale);
  const shown: Shown = { words, locale: shownLocale, timeZone };
  const steps: readonly CourseOutlineItem[] = items
    ? cleanOutlineItems(items)
    : modulesToItems(cleanOutlineModules(modules));
  const { done, total } = cleanProgress(progress) ?? outlineProgress(steps);
  const lessons = outlineLessons(steps);
  const goOnHref = sameSitePath(goOn?.href);
  // The part that starts open: where they are, or the first lesson to do.
  const first =
    lessons.find((lesson) => lesson.current) ??
    lessons.find((lesson) => goOnHref && lesson.href === goOnHref) ??
    lessons.find((lesson) => lesson.href && lesson.state !== 'done') ??
    lessons[0];
  const closing = side
    ? null
    : courseTime(closesOn, shownLocale, timeZone, words.zone);
  const until =
    access?.kind === 'until'
      ? courseTime(access.on, shownLocale, timeZone, words.zone)
      : null;
  const open =
    access?.kind === 'no-end'
      ? words.accessNoEnd
      : until
        ? fillWords(words.accessUntil, { date: until })
        : null;
  const refundText = refundLine(refund, shown);
  const refundHref = safeHref(refund?.href);
  const finishedOn = courseTime(
    finished?.on,
    shownLocale,
    timeZone,
    words.zone
  );
  const certificateHref = sameSitePath(finished?.certificateHref);
  const newsOn = courseTime(news?.on, shownLocale, timeZone, words.zone);
  const top = headingAs === 'h1' ? 0 : 1;
  const subHeading = HEADINGS[top];
  return (
    <section
      data-course="outline"
      className={cn(
        'text-site-text flex min-w-0 flex-col',
        side ? 'gap-3' : 'gap-5',
        className
      )}
    >
      <div className="flex flex-col gap-2">
        <SiteHeading
          as={headingAs}
          size={side ? 'sm' : 'lg'}
          className="break-words"
        >
          {title}
        </SiteHeading>
        {total > 0 ? (
          <div className="flex flex-col gap-1.5" data-course-progress="">
            <SiteText muted className="text-sm tabular-nums">
              {fillWords(words.progress, {
                done: courseNumber(done, shownLocale),
                total: courseNumber(total, shownLocale),
              })}
            </SiteText>
            {/* The line above says it in words. */}
            <div aria-hidden="true">
              <ProgressBar value={done} max={total} size="sm" />
            </div>
          </div>
        ) : null}
      </div>
      {closing ? (
        <CoursePanel
          icon={<ClockIcon size={22} />}
          title={fillWords(words.closing, { date: closing })}
          strong
          data-course-closing=""
        />
      ) : null}
      {!side && finished ? (
        <CoursePanel
          icon={<StarIcon size={22} />}
          title={words.finished}
          titleAs={subHeading}
          data-course-finished=""
        >
          {finishedOn ? (
            <SiteText muted className="text-sm">
              {fillWords(words.finishedOn, { date: finishedOn })}
            </SiteText>
          ) : null}
          {certificateHref ? (
            <SiteLinkButton
              href={certificateHref}
              newTab={false}
              action="open_certificate"
              className="mt-2 max-w-full self-start text-center"
            >
              {words.certificate}
            </SiteLinkButton>
          ) : null}
        </CoursePanel>
      ) : null}
      {!side && goOn ? (
        <GoOn goOn={goOn} label={done > 0 ? words.goOn : words.start} />
      ) : null}
      {!side && (filled(news?.note) || newsOn) ? (
        <CoursePanel
          icon={<SparkIcon size={22} />}
          title={words.whatsNew}
          titleAs={subHeading}
          data-course-news=""
        >
          {newsOn ? (
            <SiteText muted className="text-sm">
              {newsOn}
            </SiteText>
          ) : null}
          {filled(news?.note) ? (
            <SiteText className="text-sm break-words">{news.note}</SiteText>
          ) : null}
        </CoursePanel>
      ) : null}
      {steps.length === 0 ? (
        <SiteText muted className="text-sm" data-course-empty="">
          {words.empty}
        </SiteText>
      ) : (
        <OutlineSteps
          items={steps}
          shown={shown}
          level={{ heading: top, names: levelNames, depth: 0 }}
          fold={
            lessons.length > OUTLINE_OPEN_LESSONS &&
            steps.some((step: CourseOutlineItem | CourseOutlineSection) =>
              isSection(step)
            )
          }
          here={(lesson) => lesson === first}
        />
      )}
      {!side && (open || refundText) ? (
        <div
          className="border-site-border text-site-text-2 flex flex-col gap-2 border-t pt-4 text-sm"
          data-course-terms=""
        >
          {open ? <p className="m-0">{open}</p> : null}
          {refundText ? (
            <p className="m-0">
              {refundText}
              {refundHref ? (
                <>
                  {' '}
                  <SiteLink
                    href={refundHref}
                    newTab={false}
                    className="text-site-link font-semibold underline underline-offset-2"
                  >
                    {words.refundLink}
                  </SiteLink>
                </>
              ) : null}
            </p>
          ) : null}
        </div>
      ) : null}
      {side ? null : (
        <CourseBackLink href={backHref}>{words.back}</CourseBackLink>
      )}
    </section>
  );
}
