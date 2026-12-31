import type { ReactNode } from 'react';
import { SiteButton, SiteLinkButton } from '../atoms/button';
import {
  CheckIcon,
  ChevronDownIcon,
  ClockIcon,
  PlayIcon,
} from '../atoms/icons';
import { SiteHeading, SiteText } from '../atoms/text';
import {
  ClosedPanel,
  CourseBackLink,
  CourseForm,
  CourseNeighbours,
  CoursePanel,
  courseTime,
  fillWords,
  HiddenFields,
  type ClosedInfo,
  type CourseClosedLabels,
  type LessonLink,
} from '../molecules/course-bits';
import { NO_MARKER } from '../molecules/dialog-button';
import { Field } from '../molecules/field';
import { RichText } from '../molecules/rich-text';
import type { VideoTrack } from '../molecules/video-frame';
import { cn } from '../system/cn';
import { courseNumber, coursePercent } from '../system/course-dates';
import { lessonState, type LessonState } from '../system/course-outline';
import { filled } from '../system/filled';
import { isSafeHref, isSafeMediaSrc, sameSitePath } from '../system/href';
import { safeImageSource, type ImageSrc } from '../system/image';
import type { LessonPart } from '../system/lesson';
import { usePageLocale, usePageWords } from '../system/page-words';
import { WORDS_EN } from '../system/words/en';
import { LessonParts, type LessonPartsLabels } from './lesson-parts';

/*
 * One lesson as a buyer reads it, drawn by the app on the creator's own
 * address in the creator's theme (ui#202). Like the order page it runs no
 * script: the player is a frame the app hands in, or the browser's own, and
 * "Mark as done" is a small form that posts to the app. It shows what the
 * app gives it and decides nothing: the app checks the buyer, picks the
 * lesson's state and keeps the progress. The outline is in
 * course-outline.tsx, a quiz and an assignment in quiz.tsx.
 *
 * It isn't a block a creator adds, so it writes no data-block and has no
 * settings or edit marks.
 */

export type { LessonLink } from '../molecules/course-bits';

/** The lesson page's words. */
export type LessonPageLabels = typeof WORDS_EN.lessonPage;

export const LESSON_PAGE_LABELS: LessonPageLabels = WORDS_EN.lessonPage;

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

/** Ask the creator: a link to where it's asked, or a small form right here. */
export type LessonAsk =
  | {
      /** The page to ask on: a path on this same site, or an email link. */
      href: string;
    }
  | {
      /** Where the question posts as `question`: a path on this same site. */
      action: string;
      fields?: Readonly<Record<string, string>>;
      /** What the app did with the last one. */
      status?: 'idle' | 'sent' | 'error';
      /** What was typed, to draw it again after an error. */
      value?: string;
    };

/** The most letters of a question to the creator. */
export const LESSON_ASK_MAX = 2000;

function AskCreator({
  ask,
  words,
}: {
  ask: LessonAsk;
  words: LessonPageLabels;
}) {
  if ('href' in ask)
    return isSafeHref(ask.href) ? (
      <SiteLinkButton
        href={ask.href}
        newTab={false}
        variant="outline"
        action="ask_creator"
        className="max-w-full self-start"
        data-lesson-ask=""
      >
        {words.ask}
      </SiteLinkButton>
    ) : null;
  if (!sameSitePath(ask.action)) return null;
  const status = ask.status ?? 'idle';
  return (
    <details
      open={status !== 'idle'}
      className="group/ask border-site-border rounded-block-inner min-w-0 border"
      data-lesson-ask=""
    >
      <summary
        className={cn(
          'min-h-control-md rounded-block-inner flex cursor-pointer items-center justify-between gap-2 px-4 font-semibold',
          NO_MARKER
        )}
      >
        {words.ask}
        <ChevronDownIcon
          size={18}
          className="flex-none group-open/ask:rotate-180 motion-safe:transition-transform"
        />
      </summary>
      <div className="flex flex-col gap-3 px-4 pb-4">
        <p role="status" className="m-0 text-sm font-semibold empty:sr-only">
          {status === 'sent' ? words.askSent : null}
        </p>
        <CourseForm
          action={ask.action}
          fields={ask.fields}
          className="flex flex-col gap-3"
        >
          <Field
            label={words.askLabel}
            name="question"
            multiline
            rows={4}
            required
            maxLength={LESSON_ASK_MAX}
            hint={words.askHint}
            defaultValue={status === 'sent' ? undefined : ask.value}
            error={status === 'error' ? words.askError : undefined}
          />
          <SiteButton
            type="submit"
            variant="outline"
            action="ask_creator"
            className="self-start"
          >
            {words.askSend}
          </SiteButton>
        </CourseForm>
      </div>
    </details>
  );
}

/** Old props of a locked lesson as the panel's reason. */
const lockedInfo = (state: LessonState, opensOn?: string): ClosedInfo =>
  state === 'ended'
    ? { reason: 'access-ended' }
    : { reason: 'opens', ...(opensOn ? { on: opensOn } : {}) };

/**
 * One lesson for a buyer: its place in the course, its parts in the
 * creator's order (text, video or sound, files, pictures, lines to tick, a
 * question to check yourself, links), a Mark as done form, a way to ask the
 * creator, and links to the previous and next lessons and back to the
 * outline. `aside` holds the outline beside it on a wide screen, and under it
 * on a phone.
 *
 * A closed lesson (`closed`, or `state` locked or ended) shows only its
 * title and why, with the one step that helps: nothing of the lesson reaches
 * the page. A state it doesn't know is closed too. A free preview has no
 * progress form, and with `buyHref` a way to get the whole course.
 */
export function LessonPage({
  courseTitle,
  title,
  position,
  length,
  optional = false,
  state = 'open',
  closed,
  opensOn,
  closesOn,
  parts,
  video,
  text,
  files = [],
  buyHref,
  doneAction,
  doneFields,
  doneGoesOn = false,
  doneAfterWatched,
  ask,
  previous,
  next,
  outlineHref,
  aside,
  headingAs = 'h1',
  labels,
  closedLabels,
  partsLabels,
  locale,
  timeZone,
  className,
}: {
  /** The course's name, above the lesson's. */
  courseTitle?: string;
  /** The lesson's name. */
  title: string;
  /** Its place in the course, as lesson 3 of 24. */
  position?: { n: number; total: number };
  /** Written by the app, as "12 min". */
  length?: string;
  /** Doesn't count towards finishing the course. */
  optional?: boolean;
  state?: LessonState;
  /** Why it can't be opened: shown in place of the lesson. */
  closed?: ClosedInfo;
  /** When a locked lesson opens, as an ISO date. */
  opensOn?: string;
  /** The day the whole course closes, as an ISO date. */
  closesOn?: string;
  /** What's in it, in order. */
  parts?: readonly LessonPart[];
  /** One video over everything else; `parts` holds any number. */
  video?: LessonVideo;
  /** The lesson's text, as rich text; `parts` holds any number. */
  text?: string;
  files?: readonly LessonFile[];
  /** On a free preview, where to get the whole course. */
  buyHref?: string;
  /**
   * Where Mark as done posts: a path on this same site. The form sends
   * `done` as "1" or "0" with `doneFields`. Without it there's no form.
   */
  doneAction?: string;
  doneFields?: Readonly<Record<string, string>>;
  /** The app opens the next lesson after it: the button says so. */
  doneGoesOn?: boolean;
  /** Marks itself done after this share of it was watched, as 80. */
  doneAfterWatched?: number;
  ask?: LessonAsk;
  previous?: LessonLink;
  next?: LessonLink;
  /** The course's outline, for Back to the course. */
  outlineHref?: string;
  /** Beside the lesson on a wide screen: `<CourseOutline side … />`. */
  aside?: ReactNode;
  /** The page heading's level: `h1` on a page of its own. */
  headingAs?: 'h1' | 'h2';
  labels?: Partial<LessonPageLabels>;
  closedLabels?: Partial<CourseClosedLabels>;
  partsLabels?: Partial<LessonPartsLabels>;
  /** The locale for dates; the page's language when unset. */
  locale?: string;
  /** The course's time zone: a day with an hour is said on its clock. */
  timeZone?: string;
  className?: string;
}) {
  const words = usePageWords('lessonPage', labels);
  const outlineWords = usePageWords('courseOutline');
  const shownLocale = usePageLocale(locale);
  const shown = closed ? 'locked' : lessonState(state, 'locked');
  const shut = shown === 'locked' || shown === 'ended';
  const info = shut ? (closed ?? lockedInfo(shown, opensOn)) : undefined;
  const media = shut ? null : playable(video);
  const poster =
    media?.kind === 'file' ? safeImageSource(media.poster ?? null) : null;
  const shownFiles = shut
    ? []
    : (Array.isArray(files) ? files : []).filter(
        (file) => filled(file?.name) && !!sameSitePath(file.action)
      );
  const isPreview = shown === 'preview';
  const doneTo = shut || isPreview ? undefined : sameSitePath(doneAction);
  const isDone = shown === 'done';
  const subHeading = headingAs === 'h1' ? 'h2' : 'h3';
  const closing = courseTime(
    closesOn,
    shownLocale,
    timeZone,
    outlineWords.zone
  );
  const facts = [
    position && position.n > 0 && position.total >= position.n ? (
      <span key="position">
        {words.position
          .replace('{n}', courseNumber(position.n, shownLocale))
          .replace('{total}', courseNumber(position.total, shownLocale))}
      </span>
    ) : null,
    filled(length) && !shut ? <span key="length">{length}</span> : null,
    optional ? <span key="optional">{words.optional}</span> : null,
  ].filter(Boolean);
  const buyTo = isPreview && isSafeHref(buyHref) ? buyHref : undefined;
  const watched =
    typeof doneAfterWatched === 'number' &&
    doneAfterWatched > 0 &&
    !shut &&
    !isPreview &&
    !isDone
      ? words.watched.replace(
          '{percent}',
          coursePercent(doneAfterWatched, shownLocale)
        )
      : null;
  const article = (
    <article
      data-course="lesson"
      data-lesson-state={shown}
      className={cn(
        'text-site-text flex min-w-0 flex-col gap-5',
        aside ? undefined : className
      )}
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
        {facts.length ? (
          <div className="text-site-text-2 flex flex-wrap gap-x-3 text-sm tabular-nums">
            {facts}
          </div>
        ) : null}
        {isDone ? (
          <span
            className="text-site-text-2 inline-flex items-center gap-1.5 text-sm font-semibold"
            data-lesson-done=""
          >
            <CheckIcon size={16} />
            {words.done}
          </span>
        ) : isPreview && !buyTo ? (
          <span className="text-site-link text-sm font-semibold">
            {words.preview}
          </span>
        ) : null}
      </div>
      {closing && !shut ? (
        <CoursePanel
          icon={<ClockIcon size={22} />}
          title={fillWords(outlineWords.closing, { date: closing })}
          strong
          data-course-closing=""
        />
      ) : null}
      {buyTo ? (
        <CoursePanel
          icon={<PlayIcon size={22} />}
          title={
            filled(courseTitle)
              ? fillWords(words.previewOf, { title: courseTitle })
              : words.previewLine
          }
          data-lesson-buy=""
        >
          <SiteLinkButton
            href={buyTo}
            newTab={false}
            action="buy_from_preview"
            className="mt-2 max-w-full self-start text-center"
          >
            {words.buy}
          </SiteLinkButton>
        </CoursePanel>
      ) : null}
      {info ? (
        <ClosedPanel
          closed={info}
          labels={{
            opensTitle: words.lockedTitle,
            opensOn: words.opensOn,
            opensLater: words.opensLater,
            ...closedLabels,
          }}
          locale={shownLocale}
          timeZone={timeZone}
        />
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
      {!shut && filled(text) ? <RichText text={text} headings /> : null}
      {!shut && parts ? (
        <LessonParts
          parts={parts}
          headingAs={subHeading}
          labels={partsLabels}
        />
      ) : null}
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
                    {fillWords(words.download, { name: file.name })}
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
      {watched ? (
        <SiteText muted className="text-sm">
          {watched}
        </SiteText>
      ) : null}
      {doneTo ? (
        <form method="post" action={doneTo} data-lesson-progress="">
          <HiddenFields fields={doneFields} />
          <input type="hidden" name="done" value={isDone ? '0' : '1'} />
          <SiteButton
            type="submit"
            variant={isDone ? 'outline' : 'solid'}
            size={parts ? 'lg' : 'md'}
            fullWidth
            action={isDone ? 'lesson_not_done' : 'lesson_done'}
          >
            {isDone
              ? words.markNotDone
              : doneGoesOn
                ? words.doneGoOn
                : words.markDone}
          </SiteButton>
        </form>
      ) : null}
      <CourseNeighbours previous={previous} next={next} words={words} />
      {ask && !shut && !isPreview ? (
        <AskCreator ask={ask} words={words} />
      ) : null}
      <CourseBackLink href={outlineHref}>{words.back}</CourseBackLink>
    </article>
  );
  if (!aside) return article;
  // The lesson comes first in the page, so a phone and a screen reader meet
  // it before the outline; a wide screen puts the outline beside it.
  return (
    <div className={cn('@container min-w-0', className)}>
      <div className="grid min-w-0 grid-cols-1 gap-8 @4xl:grid-cols-[minmax(0,1fr)_18rem] @4xl:gap-10">
        {article}
        <aside
          aria-label={outlineWords.lessons}
          className="border-site-border min-w-0 border-t pt-6 @4xl:border-s @4xl:border-t-0 @4xl:ps-6 @4xl:pt-0"
          data-lesson-aside=""
        >
          {aside}
        </aside>
      </div>
    </div>
  );
}

/* A page of its own that says why -------------------------------------- */

/**
 * A whole page that says why a course can't be opened: the access has
 * ended or is paused, the course has closed, or the app couldn't check just
 * now. For one lesson, pass `closed` to `<LessonPage>` instead, which keeps
 * its neighbours.
 */
export function CourseClosed({
  title,
  closed,
  backHref,
  headingAs = 'h1',
  labels,
  locale,
  timeZone,
  className,
}: {
  /** The course's name, when the app knows it. */
  title?: string;
  closed: ClosedInfo;
  /** The creator's page, for Back to the page. */
  backHref?: string;
  headingAs?: 'h1' | 'h2';
  labels?: Partial<CourseClosedLabels>;
  locale?: string;
  timeZone?: string;
  className?: string;
}) {
  const outline = usePageWords('courseOutline');
  const named = filled(title);
  return (
    <section
      data-course="closed"
      className={cn('text-site-text flex min-w-0 flex-col gap-5', className)}
    >
      {named ? (
        <SiteHeading as={headingAs} size="lg" className="break-words">
          {title}
        </SiteHeading>
      ) : null}
      <ClosedPanel
        closed={closed}
        // With no course to name, the reason is the page's heading.
        titleAs={named ? 'p' : headingAs}
        labels={labels}
        locale={locale}
        timeZone={timeZone}
      />
      <CourseBackLink href={backHref}>{outline.back}</CourseBackLink>
    </section>
  );
}
