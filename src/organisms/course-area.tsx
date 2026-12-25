import { Fragment, type ReactNode } from 'react';
import { SiteButton, SiteLinkButton } from '../atoms/button';
import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  LockIcon,
  PlayIcon,
} from '../atoms/icons';
import { SiteLink } from '../atoms/link';
import { SiteHeading, SiteText } from '../atoms/text';
import { RichText } from '../molecules/rich-text';
import type { VideoTrack } from '../molecules/video-frame';
import { cn } from '../system/cn';
import { filled } from '../system/filled';
import {
  isSafeHref,
  isSafeMediaSrc,
  safeHref,
  sameSitePath,
} from '../system/href';
import { safeImageSource, type ImageSrc } from '../system/image';
import { usePageLocale, usePageWords } from '../system/page-words';
import { WORDS_EN } from '../system/words/en';
import { policyDate } from './policy';

/*
 * The two pages a buyer reads a course on, drawn by the app on the
 * creator's own address in the creator's theme (ui#202): the course's
 * outline and one lesson. Like the order page they run no script: lessons
 * are links, the video is the browser's own player and "Mark as done" is a
 * small form that posts to the app. They show what the app gives them and
 * decide nothing: the app checks the buyer, picks each lesson's state and
 * keeps the progress.
 *
 * They aren't blocks a creator adds, so they write no data-block and have
 * no settings or edit marks.
 */

/** The outline page's words. */
export type CourseOutlineLabels = typeof WORDS_EN.courseOutline;

export const COURSE_OUTLINE_LABELS: CourseOutlineLabels =
  WORDS_EN.courseOutline;

/** The lesson page's words. */
export type LessonPageLabels = typeof WORDS_EN.lessonPage;

export const LESSON_PAGE_LABELS: LessonPageLabels = WORDS_EN.lessonPage;

/**
 * Where a lesson stands for this buyer:
 * - open: theirs to watch
 * - done: watched and marked as done
 * - locked: not open yet, on `opensOn` when the course drips
 * - preview: free to watch before buying
 */
export type LessonState = 'open' | 'done' | 'locked' | 'preview';

/** Every lesson state, in the order the stories show them. */
export const LESSON_STATES: readonly LessonState[] = [
  'open',
  'done',
  'locked',
  'preview',
];

/** One lesson in the outline. */
export interface CourseLesson {
  title: string;
  /** The lesson's page: a path on this same site. Locked lessons have none. */
  href?: string;
  state?: LessonState;
  /** When a locked lesson opens, as an ISO date. */
  opensOn?: string;
  /** How long it is, written by the app, as "12 min". */
  length?: string;
  /** The lesson the buyer is on, marked for a screen reader. */
  current?: boolean;
}

/** A module of the course and its lessons. */
export interface CourseOutlineModule {
  title: string;
  lessons: CourseLesson[];
}

/** A lesson's state, or open when the app gave none it knows. */
export const lessonState = (state: unknown): LessonState =>
  LESSON_STATES.includes(state as LessonState)
    ? (state as LessonState)
    : 'open';

/**
 * The modules a buyer can read, in the order given: each needs a title and
 * at least one lesson with a title. Lessons are trimmed, given a known
 * state, and keep `href` only as a path on this site and only when they
 * aren't locked, so a locked lesson can never be a link.
 */
export function cleanOutlineModules(modules: unknown): CourseOutlineModule[] {
  if (!Array.isArray(modules)) return [];
  const out: CourseOutlineModule[] = [];
  for (const raw of modules) {
    if (!raw || typeof raw !== 'object') continue;
    const m = raw as Partial<Record<string, unknown>>;
    if (typeof m.title !== 'string' || !filled(m.title)) continue;
    const lessons: CourseLesson[] = [];
    for (const item of Array.isArray(m.lessons) ? m.lessons : []) {
      if (!item || typeof item !== 'object') continue;
      const l = item as Partial<Record<string, unknown>>;
      if (typeof l.title !== 'string' || !filled(l.title)) continue;
      const state = lessonState(l.state);
      const href =
        state === 'locked' ? undefined : sameSitePath(l.href as string);
      lessons.push({
        title: l.title.trim(),
        state,
        ...(href ? { href } : {}),
        ...(typeof l.opensOn === 'string' && filled(l.opensOn)
          ? { opensOn: l.opensOn }
          : {}),
        ...(typeof l.length === 'string' && filled(l.length)
          ? { length: l.length.trim() }
          : {}),
        ...(l.current === true ? { current: true } : {}),
      });
    }
    if (lessons.length) out.push({ title: m.title.trim(), lessons });
  }
  return out;
}

/**
 * How far the buyer is: lessons done of every lesson that isn't a free
 * preview (a preview isn't part of what they're working through).
 */
export function courseProgress(modules: readonly CourseOutlineModule[]): {
  done: number;
  total: number;
} {
  let done = 0;
  let total = 0;
  for (const module of modules)
    for (const lesson of module.lessons) {
      if (lesson.state === 'preview') continue;
      total += 1;
      if (lesson.state === 'done') done += 1;
    }
  return { done, total };
}

/** A sentence with its {words} filled in, where a filling can be a node. */
function fill(words: string, values: Record<string, ReactNode>): ReactNode {
  return words.split(/(\{\w+\})/).map((part, i) => {
    const key = /^\{(\w+)\}$/.exec(part)?.[1];
    return (
      <Fragment key={i}>
        {key && Object.hasOwn(values, key) ? values[key] : part}
      </Fragment>
    );
  });
}

/** "Opens on {date}", with the date as a <time>, or "Locked" with none. */
function opensLine(
  opensOn: string | undefined,
  locale: string | undefined,
  words: { opensOn: string; locked: string }
): ReactNode {
  const date = policyDate(opensOn, locale);
  return date
    ? fill(words.opensOn, {
        date: <time dateTime={opensOn}>{date}</time>,
      })
    : words.locked;
}

/** The small mark before a lesson: a tick, a lock, a play or a ring. */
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
  if (state === 'locked')
    return (
      <span
        aria-hidden="true"
        className={cn(box, 'text-site-text-2 border-transparent')}
      >
        <LockIcon size={16} />
      </span>
    );
  if (state === 'preview')
    return (
      <span
        aria-hidden="true"
        className={cn(box, 'text-site-link border-current')}
      >
        <PlayIcon size={12} />
      </span>
    );
  return <span aria-hidden="true" className={cn(box, 'border-site-text-2')} />;
}

/** "← Back to …", or nothing without a page to go back to. */
function BackLink({ href, children }: { href?: string; children: ReactNode }) {
  const path = safeHref(href);
  if (!path) return null;
  return (
    <SiteLink
      href={path}
      newTab={false}
      className="text-site-link min-h-control inline-flex items-center gap-1 self-start text-sm font-semibold"
      data-course-back=""
    >
      <span aria-hidden="true">←</span>
      {children}
    </SiteLink>
  );
}

/**
 * A course's outline for a buyer: its modules, each lesson's state (done,
 * open, a free preview, or locked with the day it opens) and how far they
 * are, "3 of 12 done". Each lesson they can open is a link to its page; a
 * locked lesson is words only.
 */
export function CourseOutline({
  title,
  modules,
  backHref,
  headingAs = 'h1',
  labels,
  locale,
  className,
}: {
  /** The course's name. */
  title: string;
  /** Its modules and lessons, with each lesson's state, from the app. */
  modules: readonly CourseOutlineModule[];
  /** The creator's page, for Back to the page. */
  backHref?: string;
  /** The page heading's level: `h1` on a page of its own. */
  headingAs?: 'h1' | 'h2';
  labels?: Partial<CourseOutlineLabels>;
  /** The locale for open dates; the page's language when unset. */
  locale?: string;
  className?: string;
}) {
  const words = usePageWords('courseOutline', labels);
  const shownLocale = usePageLocale(locale);
  const shown = cleanOutlineModules(modules);
  const { done, total } = courseProgress(shown);
  const subHeading = headingAs === 'h1' ? 'h2' : 'h3';
  const percent = total ? Math.round((done / total) * 100) : 0;
  return (
    <section
      data-course="outline"
      className={cn('text-site-text flex flex-col gap-5', className)}
    >
      <div className="flex flex-col gap-2">
        <SiteHeading as={headingAs} size="lg" className="break-words">
          {title}
        </SiteHeading>
        {total > 0 ? (
          <div className="flex flex-col gap-1.5" data-course-progress="">
            <SiteText muted className="text-sm tabular-nums">
              {fill(words.progress, { done, total })}
            </SiteText>
            <div
              aria-hidden="true"
              className="bg-site-surface-2 h-2 overflow-hidden rounded-full"
            >
              <div
                className="bg-site-button h-full rounded-full"
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>
        ) : null}
      </div>
      {shown.length === 0 ? (
        <SiteText muted className="text-sm" data-course-empty="">
          {words.empty}
        </SiteText>
      ) : (
        shown.map((module, m) => (
          <div key={m} className="flex flex-col gap-2" data-course-module="">
            <SiteHeading as={subHeading} size="sm" className="break-words">
              {module.title}
            </SiteHeading>
            <ol className="m-0 flex list-none flex-col gap-1 p-0">
              {module.lessons.map((lesson, l) => (
                <OutlineLesson
                  key={l}
                  lesson={lesson}
                  words={words}
                  locale={shownLocale}
                />
              ))}
            </ol>
          </div>
        ))
      )}
      <BackLink href={backHref}>{words.back}</BackLink>
    </section>
  );
}

/** One lesson's row: its mark, its title (a link when it opens) and a note. */
function OutlineLesson({
  lesson,
  words,
  locale,
}: {
  lesson: CourseLesson;
  words: CourseOutlineLabels;
  locale?: string;
}) {
  const state = lessonState(lesson.state);
  const href = state === 'locked' ? undefined : sameSitePath(lesson.href);
  const note =
    state === 'locked'
      ? opensLine(lesson.opensOn, locale, words)
      : state === 'done'
        ? words.done
        : state === 'preview'
          ? words.preview
          : null;
  const name = <span className="min-w-0 break-words">{lesson.title}</span>;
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
        {href ? (
          <SiteLink
            href={href}
            newTab={false}
            aria-current={lesson.current ? 'page' : undefined}
            className="text-site-text min-h-control -my-2 inline-flex items-center font-semibold underline-offset-2 hover:underline"
          >
            {name}
          </SiteLink>
        ) : (
          <span
            className={cn(
              'min-h-control -my-2 inline-flex items-center font-semibold',
              state === 'locked' && 'text-site-text-2'
            )}
          >
            {name}
          </span>
        )}
        {note || filled(lesson.length) ? (
          <span className="text-site-text-2 flex flex-wrap gap-x-2 text-sm">
            {note ? <span data-lesson-note="">{note}</span> : null}
            {filled(lesson.length) ? (
              <span className="tabular-nums">{lesson.length}</span>
            ) : null}
          </span>
        ) : null}
      </div>
    </li>
  );
}

/** The lesson's video: a file the browser plays, or a link to another site. */
export type LessonVideo =
  | {
      kind: 'file';
      /** The video file's address. */
      src: string;
      /** A still to show before it plays. */
      poster?: ImageSrc | null;
      /** Captions or subtitles (WebVTT). */
      tracks?: readonly VideoTrack[];
    }
  | {
      kind: 'link';
      /** Where the video is watched, as a page on a video site. */
      href: string;
    };

/** A file to download with the lesson, as a small form like the order page's. */
export interface LessonFile {
  /** The file's name, as "Spice chart.pdf". */
  name: string;
  /** Its size, written by the app, as "2 MB". */
  size?: string;
  /** Where the form goes: a path on this same site. */
  action: string;
  /** Hidden inputs the form sends, such as the file's id. */
  fields?: Readonly<Record<string, string>>;
  /** `post` (the default), or `get` for an app that serves files by link. */
  method?: 'post' | 'get';
}

/** A lesson next to this one, for the previous and next links. */
export interface LessonLink {
  title: string;
  /** Its page: a path on this same site. */
  href: string;
}

const FIELD_NAME = /^[\w.-]{1,64}$/;

/** Hidden inputs with a safe name and a string value. */
function HiddenFields({
  fields,
}: {
  fields?: Readonly<Record<string, string>>;
}) {
  return (
    <>
      {Object.entries(fields ?? {})
        .filter(
          ([name, value]) => FIELD_NAME.test(name) && typeof value === 'string'
        )
        .map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
    </>
  );
}

/** The video files and captions that can play: safe addresses only. */
function playable(video: LessonVideo | undefined) {
  if (!video || typeof video !== 'object') return null;
  if (video.kind === 'link')
    return isSafeHref(video.href) && !/^(mailto|tel|sms):/i.test(video.href)
      ? video
      : null;
  if (video.kind !== 'file' || !isSafeMediaSrc(video.src, 'video')) return null;
  const tracks = (Array.isArray(video.tracks) ? video.tracks : []).filter(
    (track) =>
      track &&
      isSafeHref(track.src) &&
      filled(track.lang) &&
      filled(track.label)
  );
  return { ...video, tracks };
}

/**
 * One lesson for a buyer: its title, the video on the browser's own player
 * (with captions when given) or a link to watch it on another site, its
 * text, files to download, a Mark as done form, and links to the previous
 * and next lessons and back to the outline.
 *
 * A locked lesson shows only its title and the day it opens: nothing of
 * the lesson reaches the page. A free preview has no progress form.
 */
export function LessonPage({
  courseTitle,
  title,
  state = 'open',
  opensOn,
  video,
  text,
  files = [],
  doneAction,
  doneFields,
  previous,
  next,
  outlineHref,
  headingAs = 'h1',
  labels,
  locale,
  className,
}: {
  /** The course's name, above the lesson's. */
  courseTitle?: string;
  /** The lesson's name. */
  title: string;
  state?: LessonState;
  /** When a locked lesson opens, as an ISO date. */
  opensOn?: string;
  video?: LessonVideo;
  /** The lesson's text, as rich text. */
  text?: string;
  files?: readonly LessonFile[];
  /**
   * Where Mark as done posts: a path on this same site. The form sends
   * `done` as "1" or "0" with `doneFields`. Without it there's no form.
   */
  doneAction?: string;
  doneFields?: Readonly<Record<string, string>>;
  previous?: LessonLink;
  next?: LessonLink;
  /** The course's outline, for Back to the course. */
  outlineHref?: string;
  /** The page heading's level: `h1` on a page of its own. */
  headingAs?: 'h1' | 'h2';
  labels?: Partial<LessonPageLabels>;
  /** The locale for the open date; the page's language when unset. */
  locale?: string;
  className?: string;
}) {
  const words = usePageWords('lessonPage', labels);
  const shownLocale = usePageLocale(locale);
  const shown = lessonState(state);
  const locked = shown === 'locked';
  const media = locked ? null : playable(video);
  const poster =
    media?.kind === 'file' ? safeImageSource(media.poster ?? null) : null;
  const shownFiles = locked
    ? []
    : (Array.isArray(files) ? files : []).filter(
        (file) => filled(file?.name) && !!sameSitePath(file.action)
      );
  const doneTo =
    locked || shown === 'preview' ? undefined : sameSitePath(doneAction);
  const isDone = shown === 'done';
  const prev =
    previous && filled(previous.title)
      ? sameSitePath(previous.href)
      : undefined;
  const after =
    next && filled(next.title) ? sameSitePath(next.href) : undefined;
  const subHeading = headingAs === 'h1' ? 'h2' : 'h3';
  return (
    <article
      data-course="lesson"
      data-lesson-state={shown}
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
        {isDone ? (
          <span
            className="text-site-text-2 inline-flex items-center gap-1.5 text-sm font-semibold"
            data-lesson-done=""
          >
            <CheckIcon size={16} />
            {words.done}
          </span>
        ) : shown === 'preview' ? (
          <span className="text-site-link text-sm font-semibold">
            {words.preview}
          </span>
        ) : null}
      </div>
      {locked ? (
        <div
          className="bg-site-surface-2 rounded-block-inner flex items-start gap-3 p-4"
          data-lesson-locked=""
        >
          <LockIcon size={20} className="text-site-text-2 mt-0.5 flex-none" />
          <div className="flex flex-col gap-1">
            <p className="m-0 font-semibold">{words.lockedTitle}</p>
            <SiteText muted className="text-sm">
              {opensLine(opensOn, shownLocale, {
                opensOn: words.opensOn,
                locked: words.opensLater,
              })}
            </SiteText>
          </div>
        </div>
      ) : null}
      {media?.kind === 'file' ? (
        <div className="bg-site-surface-2 rounded-block-inner aspect-video overflow-hidden">
          {/* Captions come from `tracks`; a creator may have none to give. */}
          {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
          <video
            src={media.src}
            poster={poster?.src}
            controls
            playsInline
            preload="metadata"
            crossOrigin={media.tracks.length ? 'anonymous' : undefined}
            aria-label={title}
            className="size-full object-contain"
            data-lesson-video=""
          >
            {media.tracks.map((track) => (
              <track
                key={`${track.lang}-${track.src}`}
                src={track.src}
                srcLang={track.lang}
                label={track.label}
                kind={track.kind ?? 'captions'}
                default={track.default}
              />
            ))}
          </video>
        </div>
      ) : media?.kind === 'link' ? (
        <SiteLinkButton
          href={media.href}
          variant="outline"
          fullWidth
          action="watch_lesson"
          icon={<PlayIcon size={16} />}
          data-lesson-video-link=""
        >
          {words.watch}
        </SiteLinkButton>
      ) : null}
      {!locked && filled(text) ? <RichText text={text} headings /> : null}
      {shownFiles.length ? (
        <div className="flex flex-col gap-2" data-lesson-files="">
          <SiteHeading as={subHeading} size="sm">
            {words.files}
          </SiteHeading>
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {shownFiles.map((file, i) => (
              <li key={i} className="flex flex-col gap-1">
                <form
                  method={file.method === 'get' ? 'get' : 'post'}
                  action={sameSitePath(file.action)}
                  data-lesson-file=""
                >
                  <HiddenFields fields={file.fields} />
                  <SiteButton
                    type="submit"
                    variant="outline"
                    fullWidth
                    action="download"
                  >
                    {fill(words.download, { name: file.name })}
                  </SiteButton>
                </form>
                {filled(file.size) ? (
                  <SiteText muted className="text-sm tabular-nums">
                    {file.size}
                  </SiteText>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {doneTo ? (
        <form method="post" action={doneTo} data-lesson-progress="">
          <HiddenFields fields={doneFields} />
          <input type="hidden" name="done" value={isDone ? '0' : '1'} />
          <SiteButton
            type="submit"
            variant={isDone ? 'outline' : 'solid'}
            fullWidth
            action={isDone ? 'lesson_not_done' : 'lesson_done'}
          >
            {isDone ? words.markNotDone : words.markDone}
          </SiteButton>
        </form>
      ) : null}
      {prev || after ? (
        <nav
          aria-label={words.lessons}
          className="grid grid-cols-1 gap-2 sm:grid-cols-2"
          data-lesson-nav=""
        >
          {prev ? (
            <SiteLink
              href={prev}
              newTab={false}
              rel="prev"
              className="border-site-border rounded-block-inner text-site-text min-h-control flex min-w-0 items-center gap-2 border px-3 py-2 no-underline"
            >
              <ChevronLeftIcon
                size={18}
                className="flex-none rtl:-scale-x-100"
              />
              <span className="flex min-w-0 flex-col">
                <span className="text-site-text-2 text-xs">
                  {words.previous}
                </span>
                <span className="font-semibold break-words">
                  {previous!.title}
                </span>
              </span>
            </SiteLink>
          ) : null}
          {after ? (
            <SiteLink
              href={after}
              newTab={false}
              rel="next"
              className="border-site-border rounded-block-inner text-site-text min-h-control flex min-w-0 items-center justify-end gap-2 border px-3 py-2 text-end no-underline sm:col-start-2"
            >
              <span className="flex min-w-0 flex-col">
                <span className="text-site-text-2 text-xs">{words.next}</span>
                <span className="font-semibold break-words">{next!.title}</span>
              </span>
              <ChevronRightIcon
                size={18}
                className="flex-none rtl:-scale-x-100"
              />
            </SiteLink>
          ) : null}
        </nav>
      ) : null}
      <BackLink href={outlineHref}>{words.back}</BackLink>
    </article>
  );
}
