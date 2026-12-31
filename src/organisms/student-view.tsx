import { useId, type ReactNode } from 'react';
import { SiteButton, SiteLinkButton } from '../atoms/button';
import { BookIcon, CheckIcon } from '../atoms/icons';
import { siteInputClasses, SiteInput } from '../atoms/input';
import { SiteLink } from '../atoms/link';
import { ProgressBar } from '../atoms/progress-bar';
import { SiteHeading, SiteText } from '../atoms/text';
import { Thumb } from '../atoms/thumb';
import {
  CourseBackLink,
  courseTime,
  fillWords,
  HiddenFields,
} from '../molecules/course-bits';
import { cn } from '../system/cn';
import { courseNumber } from '../system/course-dates';
import { cleanProgress, type CourseProgress } from '../system/course-outline';
import { filled } from '../system/filled';
import { safeHref, sameSitePath } from '../system/href';
import { safeImageSource, type ImageSrc } from '../system/image';
import { usePageLocale, usePageWords } from '../system/page-words';
import { WORDS_EN } from '../system/words/en';

/*
 * Two small pages around a course: the bar a creator sees while they look at
 * their own course as a student, and the list of a buyer's courses. Drawn by
 * the app on the creator's own address, with no script.
 */

/* The creator's view as a student --------------------------------------- */

export type StudentViewLabels = typeof WORDS_EN.studentView;

export const STUDENT_VIEW_LABELS: StudentViewLabels = WORDS_EN.studentView;

/** The most days after buying a creator can look ahead: ten years. */
export const STUDENT_VIEW_MOST_DAYS = 3650;

/** A version of the course to look at it as. */
export interface StudentTier {
  /** What the form posts as `tier`. */
  id: string;
  name: string;
}

/**
 * The bar over a course while its creator looks at it as a student: which
 * version and which day, both changed with a plain form that opens the same
 * page again (`tier` and `day` in its address), and the way out. The app
 * draws the page under it by those two alone and saves nothing.
 */
export function StudentView({
  tiers = [],
  tier,
  day,
  date,
  action,
  fields,
  exitHref,
  labels,
  locale,
  timeZone,
  className,
}: {
  /** The versions to pick from; with fewer than two there's no choice. */
  tiers?: readonly StudentTier[];
  /** The id of the one shown. */
  tier?: string;
  /** Days after buying: 0 on the day itself. */
  day: number;
  /** That day, as an ISO date. */
  date?: string;
  /** This same page: a path on this same site, opened with GET. */
  action: string;
  fields?: Readonly<Record<string, string>>;
  /** Back to editing: a path on this same site, or the app's own address. */
  exitHref: string;
  labels?: Partial<StudentViewLabels>;
  locale?: string;
  timeZone?: string;
  className?: string;
}) {
  const words = usePageWords('studentView', labels);
  const { zone } = usePageWords('courseOutline');
  const shownLocale = usePageLocale(locale);
  const id = useId();
  const kept = tiers.filter((one) => filled(one?.id) && filled(one.name));
  const shown = kept.find((one) => one.id === tier);
  const at =
    Number.isInteger(day) && day >= 0
      ? Math.min(day, STUDENT_VIEW_MOST_DAYS)
      : 0;
  const on = courseTime(date, shownLocale, timeZone, zone);
  const dayWords: ReactNode = (
    <>
      {words.day.replace('{n}', courseNumber(at, shownLocale))}
      {on ? <> ({on})</> : null}
    </>
  );
  const to = sameSitePath(action);
  const exit = safeHref(exitHref);
  return (
    <aside
      aria-label={words.region}
      data-course="student-view"
      className={cn(
        'bg-site-notice text-site-on-notice @container min-w-0 p-4 [--site-button:var(--site-on-notice)] [--site-link:currentColor] [--site-on-button:var(--site-notice)] print:hidden',
        className
      )}
    >
      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="m-0 font-semibold break-words">
            {fillWords(shown ? words.of : words.plain, {
              tier: shown?.name,
              day: dayWords,
            })}
          </p>
          <p className="m-0 text-sm">{words.nothing}</p>
        </div>
        <div className="flex min-w-0 flex-wrap items-end gap-3">
          {to ? (
            <form
              method="get"
              action={to}
              className="flex min-w-0 flex-[1_1_16rem] flex-wrap items-end gap-3"
            >
              <HiddenFields fields={fields} />
              {kept.length > 1 ? (
                <div className="flex min-w-0 flex-[1_1_9rem] flex-col gap-1">
                  <label
                    htmlFor={`${id}-tier`}
                    className="text-sm font-semibold"
                  >
                    {words.tier}
                  </label>
                  <select
                    id={`${id}-tier`}
                    name="tier"
                    defaultValue={shown?.id}
                    className={siteInputClasses()}
                  >
                    {kept.map((one) => (
                      <option key={one.id} value={one.id}>
                        {one.name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
              <div className="flex min-w-0 flex-[1_1_9rem] flex-col gap-1">
                <label htmlFor={`${id}-day`} className="text-sm font-semibold">
                  {words.dayLabel}
                </label>
                <SiteInput
                  id={`${id}-day`}
                  name="day"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={STUDENT_VIEW_MOST_DAYS}
                  step={1}
                  required
                  defaultValue={at}
                />
              </div>
              <SiteButton type="submit" action="student_view">
                {words.show}
              </SiteButton>
            </form>
          ) : null}
          {exit ? (
            <SiteLinkButton
              href={exit}
              newTab={false}
              variant="outline"
              action="leave_student_view"
              className="max-w-full text-center"
            >
              {words.exit}
            </SiteLinkButton>
          ) : null}
        </div>
      </div>
    </aside>
  );
}

/* A buyer's courses ------------------------------------------------------- */

export type CourseListLabels = typeof WORDS_EN.courseList;

export const COURSE_LIST_LABELS: CourseListLabels = WORDS_EN.courseList;

/** Where a course stands for its buyer. */
export type CourseListState =
  'not-started' | 'started' | 'finished' | 'ended' | 'paused';

export const COURSE_LIST_STATES: readonly CourseListState[] = [
  'not-started',
  'started',
  'finished',
  'ended',
  'paused',
];

/** One course a buyer has. */
export interface CourseListItem {
  title: string;
  /** Its outline: a path on this same site. */
  href: string;
  state?: CourseListState;
  progress?: CourseProgress;
  picture?: ImageSrc | null;
  /** The lesson to go on with. */
  next?: string;
  /** When their access ends, as an ISO date. */
  until?: string;
  /** Its certificate's page, once there is one. */
  certificateHref?: string;
}

/**
 * The courses that can be listed: each needs a title and a page on this
 * site. A state it doesn't know is left out rather than guessed.
 */
export function cleanCourseList(courses: unknown): CourseListItem[] {
  if (!Array.isArray(courses)) return [];
  return courses.flatMap((item): CourseListItem[] => {
    if (!item || typeof item !== 'object') return [];
    const raw = item as Partial<Record<keyof CourseListItem, unknown>>;
    const href = sameSitePath(raw.href as string);
    if (typeof raw.title !== 'string' || !filled(raw.title) || !href) return [];
    const state = COURSE_LIST_STATES.find((one) => one === raw.state);
    const progress = cleanProgress(raw.progress);
    const picture = safeImageSource(raw.picture as ImageSrc);
    const certificateHref = sameSitePath(raw.certificateHref as string);
    return [
      {
        title: raw.title.trim(),
        href,
        ...(state ? { state } : {}),
        ...(progress ? { progress } : {}),
        ...(picture ? { picture } : {}),
        ...(typeof raw.next === 'string' && filled(raw.next)
          ? { next: raw.next.trim() }
          : {}),
        ...(typeof raw.until === 'string' && filled(raw.until)
          ? { until: raw.until }
          : {}),
        ...(certificateHref ? { certificateHref } : {}),
      },
    ];
  });
}

/**
 * A buyer's courses from one creator: each with its picture, how far they
 * are, the lesson to go on with, until when it's open, and its certificate
 * once it's finished. The whole card opens the course; the certificate is a
 * link of its own.
 */
export function CourseList({
  courses,
  title,
  backHref,
  headingAs = 'h1',
  labels,
  locale,
  timeZone,
  className,
}: {
  courses: readonly CourseListItem[];
  /** The page's title; "Your courses" when left out. */
  title?: string;
  /** The creator's page, for Back to the page. */
  backHref?: string;
  headingAs?: 'h1' | 'h2';
  labels?: Partial<CourseListLabels>;
  locale?: string;
  timeZone?: string;
  className?: string;
}) {
  const words = usePageWords('courseList', labels);
  const { zone } = usePageWords('courseOutline');
  const shownLocale = usePageLocale(locale);
  const list = cleanCourseList(courses);
  const subHeading = headingAs === 'h1' ? 'h2' : 'h3';
  return (
    <section
      data-course="list"
      className={cn('text-site-text flex min-w-0 flex-col gap-5', className)}
    >
      <SiteHeading as={headingAs} size="lg" className="break-words">
        {filled(title) ? title : words.title}
      </SiteHeading>
      {list.length ? (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {list.map((course, i) => {
            const { state, progress } = course;
            const over = state === 'ended' || state === 'paused';
            const until = over
              ? null
              : courseTime(course.until, shownLocale, timeZone, zone);
            const status =
              state === 'not-started'
                ? words.notStarted
                : state === 'finished'
                  ? words.finished
                  : state === 'ended'
                    ? words.ended
                    : state === 'paused'
                      ? words.paused
                      : null;
            return (
              <li
                key={i}
                {...(state ? { 'data-course-state': state } : {})}
                className="bg-site-surface rounded-block-inner relative flex min-w-0 flex-col gap-3 p-4"
              >
                <div className="flex min-w-0 items-start gap-4">
                  {course.picture ? (
                    <Thumb
                      src={course.picture}
                      alt=""
                      ratio="square"
                      sizes="80px"
                      className="w-20 flex-none"
                    />
                  ) : (
                    <span className="bg-site-surface-2 text-site-link rounded-block-inner flex size-20 flex-none items-center justify-center">
                      <BookIcon size={28} />
                    </span>
                  )}
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <SiteHeading as={subHeading} size="sm">
                      {/* The card's whole face opens it. */}
                      <SiteLink
                        href={course.href}
                        newTab={false}
                        action="open_course"
                        className="text-site-text min-h-control rounded-block-inner -my-2 inline-flex max-w-full items-center break-words no-underline after:absolute after:inset-0 after:content-[''] hover:underline"
                      >
                        <span className="min-w-0 break-words">
                          {course.title}
                        </span>
                      </SiteLink>
                    </SiteHeading>
                    {status ? (
                      <span className="text-site-text-2 inline-flex items-center gap-1.5 text-sm font-semibold">
                        {state === 'finished' ? <CheckIcon size={16} /> : null}
                        {status}
                      </span>
                    ) : null}
                    {progress ? (
                      <div className="flex flex-col gap-1.5">
                        <span className="text-site-text-2 text-sm tabular-nums">
                          {words.progress
                            .replace(
                              '{done}',
                              courseNumber(progress.done, shownLocale)
                            )
                            .replace(
                              '{total}',
                              courseNumber(progress.total, shownLocale)
                            )}
                        </span>
                        {/* The line above says it in words. */}
                        <div aria-hidden="true">
                          <ProgressBar
                            value={progress.done}
                            max={progress.total}
                            size="sm"
                          />
                        </div>
                      </div>
                    ) : null}
                    {course.next && !over && state !== 'finished' ? (
                      <SiteText className="text-sm break-words">
                        {fillWords(words.next, { title: course.next })}
                      </SiteText>
                    ) : null}
                    {until ? (
                      <SiteText muted className="text-sm">
                        {fillWords(words.until, { date: until })}
                      </SiteText>
                    ) : null}
                  </div>
                </div>
                {course.certificateHref ? (
                  <SiteLinkButton
                    href={course.certificateHref}
                    newTab={false}
                    variant="outline"
                    action="open_certificate"
                    className="relative z-1 max-w-full self-start text-center"
                  >
                    {words.certificate}
                    <span className="sr-only">: {course.title}</span>
                  </SiteLinkButton>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : (
        <SiteText muted className="text-sm">
          {words.empty}
        </SiteText>
      )}
      <CourseBackLink href={backHref}>{words.back}</CourseBackLink>
    </section>
  );
}
