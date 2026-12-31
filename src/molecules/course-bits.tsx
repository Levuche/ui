import { Fragment, type ReactNode } from 'react';
import { SiteButton, SiteLinkButton } from '../atoms/button';
import {
  BagIcon,
  CalendarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  InfoIcon,
  LockIcon,
  RetryIcon,
} from '../atoms/icons';
import { SiteLink } from '../atoms/link';
import { SiteHeading, SiteText } from '../atoms/text';
import { cn } from '../system/cn';
import { courseMoment } from '../system/course-dates';
import { closedReason, type ClosedReason } from '../system/course-outline';
import { filled } from '../system/filled';
import { safeHref, sameSitePath } from '../system/href';
import { usePageLocale, usePageWords } from '../system/page-words';
import { WORDS_EN } from '../system/words/en';

/*
 * What a course's pages share: words with a date in them, hidden inputs, the
 * links back and to the neighbours, and the panel that says why something is
 * shut. All of it works with no script.
 */

/** A sentence with its {words} filled in, where a filling can be a node. */
export function fillWords(
  words: string,
  values: Record<string, ReactNode>
): ReactNode {
  return words.split(/(\{\w+\})/).map((part, i) => {
    const key = /^\{(\w+)\}$/.exec(part)?.[1];
    return (
      <Fragment key={i}>
        {key && Object.hasOwn(values, key) ? values[key] : part}
      </Fragment>
    );
  });
}

/**
 * A day, or a day and hour with the place whose clock it's on, as a <time>.
 * Null when it isn't a date.
 */
export function courseTime(
  iso: string | null | undefined,
  locale: string | undefined,
  timeZone: string | undefined,
  zoneWords: string
): ReactNode {
  const moment = courseMoment(iso, locale, timeZone);
  if (!moment) return null;
  return (
    <time dateTime={moment.dateTime}>
      {moment.place
        ? zoneWords
            .replace('{date}', moment.text)
            .replace('{place}', moment.place)
        : moment.text}
    </time>
  );
}

const FIELD_NAME = /^[\w.-]{1,64}$/;

/** Hidden inputs with a safe name and a string value. */
export function HiddenFields({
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

/** "← Back to …", or nothing without a page to go back to. */
export function CourseBackLink({
  href,
  children,
}: {
  href?: string;
  children: ReactNode;
}) {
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

/** A lesson next to this one, for the previous and next links. */
export interface LessonLink {
  title: string;
  /** Its page: a path on this same site. */
  href: string;
}

/** A neighbour that can be linked to, or null. */
const neighbour = (link: LessonLink | undefined) => {
  const href = link && filled(link.title) ? sameSitePath(link.href) : undefined;
  return href ? { href, title: link!.title } : null;
};

/** Previous and next, one under another on a phone, side by side from there. */
export function CourseNeighbours({
  previous,
  next,
  words,
}: {
  previous?: LessonLink;
  next?: LessonLink;
  words: { lessons: string; previous: string; next: string };
}) {
  const prev = neighbour(previous);
  const after = neighbour(next);
  if (!prev && !after) return null;
  const box =
    'border-site-border rounded-block-inner text-site-text min-h-control flex min-w-0 items-center gap-2 border px-3 py-2 no-underline';
  return (
    <nav
      aria-label={words.lessons}
      className="grid grid-cols-1 gap-2 sm:grid-cols-2"
      data-lesson-nav=""
    >
      {prev ? (
        <SiteLink href={prev.href} newTab={false} rel="prev" className={box}>
          <ChevronLeftIcon size={18} className="flex-none rtl:-scale-x-100" />
          <span className="flex min-w-0 flex-col">
            <span className="text-site-text-2 text-xs">{words.previous}</span>
            <span className="font-semibold break-words">{prev.title}</span>
          </span>
        </SiteLink>
      ) : null}
      {after ? (
        <SiteLink
          href={after.href}
          newTab={false}
          rel="next"
          className={cn(box, 'justify-end text-end sm:col-start-2')}
        >
          <span className="flex min-w-0 flex-col">
            <span className="text-site-text-2 text-xs">{words.next}</span>
            <span className="font-semibold break-words">{after.title}</span>
          </span>
          <ChevronRightIcon size={18} className="flex-none rtl:-scale-x-100" />
        </SiteLink>
      ) : null}
    </nav>
  );
}

/** A panel with a mark, a title and words: a notice, or a result. */
export function CoursePanel({
  icon,
  title,
  titleAs = 'p',
  strong = false,
  children,
  ...data
}: {
  icon: ReactNode;
  title: ReactNode;
  titleAs?: 'p' | 'h1' | 'h2' | 'h3';
  /** Stands out from the page: something the learner should act on. */
  strong?: boolean;
  children?: ReactNode;
  [key: `data-${string}`]: string | undefined;
}) {
  return (
    <div
      className={cn(
        'rounded-block-inner flex items-start gap-3 p-4',
        strong
          ? 'bg-site-notice text-site-on-notice [--site-button:var(--site-on-notice)] [--site-link:currentColor] [--site-on-button:var(--site-notice)]'
          : 'bg-site-surface-2 text-site-text'
      )}
      {...data}
    >
      <span className="mt-0.5 flex-none">{icon}</span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <SiteHeading
          as={titleAs}
          size="sm"
          className={cn('break-words', strong && 'text-site-on-notice')}
        >
          {title}
        </SiteHeading>
        {children}
      </div>
    </div>
  );
}

/* Shut ------------------------------------------------------------------- */

/** The words for everything that can be shut, and why. */
export type CourseClosedLabels = typeof WORDS_EN.courseClosed;

export const COURSE_CLOSED_LABELS: CourseClosedLabels = WORDS_EN.courseClosed;

/** Why a lesson or a course can't be opened, and what to do about it. */
export interface ClosedInfo {
  reason: ClosedReason;
  /**
   * The day it's about, as an ISO date: when it opens, or when the access or
   * the course ended. A moment with `timeZone` on the page says its hour.
   */
  on?: string;
  /** The lesson to finish, or the quiz to pass, first. */
  after?: { title: string; href?: string };
  /** The tier it comes with. */
  tier?: string;
  /** Where its button goes: a path on this same site, or a safe address. */
  href?: string;
  /** The button's words, in place of the reason's own. */
  button?: string;
}

const ICONS: Record<ClosedReason, typeof LockIcon> = {
  opens: CalendarIcon,
  'after-item': LockIcon,
  'pass-item': LockIcon,
  'after-finish': LockIcon,
  'by-hand': LockIcon,
  'other-tier': BagIcon,
  'taken-down': InfoIcon,
  'access-ended': ClockIcon,
  'course-closed': ClockIcon,
  'payment-late': ClockIcon,
  paused: ClockIcon,
  'try-again': RetryIcon,
};

/** The title, sentence and button of a reason. */
function closedWords(
  closed: ClosedInfo,
  words: CourseClosedLabels,
  date: ReactNode
): { title: string; text: ReactNode; button?: string } {
  const step = filled(closed.after?.title) ? closed.after.title : undefined;
  switch (closed.reason) {
    case 'opens':
      return {
        title: words.opensTitle,
        text: date ? fillWords(words.opensOn, { date }) : words.opensLater,
      };
    case 'after-item':
      return {
        title: words.afterTitle,
        text: step
          ? fillWords(words.after, { title: step })
          : words.afterEarlier,
        button: words.afterAction,
      };
    case 'pass-item':
      return {
        title: words.passTitle,
        text: step ? fillWords(words.pass, { title: step }) : words.passEarlier,
        button: words.passAction,
      };
    case 'after-finish':
      return { title: words.finishTitle, text: words.finish };
    case 'by-hand':
      return { title: words.opensTitle, text: words.byHand };
    case 'other-tier':
      return {
        title: words.tierTitle,
        text: filled(closed.tier)
          ? fillWords(words.tier, { tier: closed.tier })
          : words.tierOther,
        button: words.tierAction,
      };
    case 'taken-down':
      return { title: words.takenDownTitle, text: words.takenDown };
    case 'access-ended':
    case 'course-closed': {
      const over = closed.reason === 'course-closed';
      return {
        title: over ? words.closedTitle : words.endedTitle,
        text: (
          <>
            {date
              ? fillWords(over ? words.closedOn : words.endedOn, { date })
              : null}
            {date ? ' ' : null}
            {words.kept}
          </>
        ),
        ...(over ? {} : { button: words.endedAction }),
      };
    }
    case 'payment-late':
      return {
        title: words.pausedTitle,
        text: words.payment,
        button: words.paymentAction,
      };
    case 'paused':
      return {
        title: words.pausedTitle,
        text: (
          <>
            {words.paused} {words.kept}
          </>
        ),
        button: words.pausedAction,
      };
    case 'try-again':
      return {
        title: words.tryTitle,
        text: words.try,
        button: words.tryAction,
      };
  }
}

/**
 * Why something is shut, in plain words, with the one step that helps when
 * there is one. A reason it doesn't know says it opens later: it never says
 * a buyer hasn't bought something when nobody is sure.
 */
export function ClosedPanel({
  closed,
  titleAs = 'p',
  labels,
  locale,
  timeZone,
}: {
  closed: ClosedInfo;
  titleAs?: 'p' | 'h1' | 'h2';
  labels?: Partial<CourseClosedLabels>;
  locale?: string;
  timeZone?: string;
}) {
  const words = usePageWords('courseClosed', labels);
  const outline = usePageWords('courseOutline');
  const shownLocale = usePageLocale(locale);
  const info = { ...closed, reason: closedReason(closed.reason) };
  const date = courseTime(info.on, shownLocale, timeZone, outline.zone);
  const { title, text, button } = closedWords(info, words, date);
  const href = safeHref(info.href) ?? sameSitePath(info.after?.href);
  const label = filled(info.button) ? info.button : button;
  const Icon = ICONS[info.reason];
  return (
    <CoursePanel
      icon={<Icon size={22} />}
      title={title}
      titleAs={titleAs}
      data-lesson-locked=""
      data-closed={info.reason}
    >
      <SiteText muted className="text-sm break-words">
        {text}
      </SiteText>
      {href && label ? (
        <SiteLinkButton
          href={href}
          newTab={false}
          action={`closed_${info.reason.replaceAll('-', '_')}`}
          className="mt-2 max-w-full self-start text-center whitespace-normal"
        >
          {label}
        </SiteLinkButton>
      ) : null}
    </CoursePanel>
  );
}

/** A `<form>` that posts to this same site, or nothing without an address. */
export function CourseForm({
  action,
  fields,
  children,
  ...props
}: {
  action?: string;
  fields?: Readonly<Record<string, string>>;
  className?: string;
  children: ReactNode;
  [key: `data-${string}`]: string | undefined;
}) {
  const to = sameSitePath(action);
  if (!to) return null;
  return (
    <form method="post" action={to} {...props}>
      <HiddenFields fields={fields} />
      {children}
    </form>
  );
}

/** Send, and beside it Save for later when the app can keep a draft. */
export function SendAndSave({
  send,
  save,
  action,
}: {
  send: string;
  save?: string;
  action: string;
}) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <SiteButton
        type="submit"
        size="lg"
        action={action}
        className="max-w-full whitespace-normal sm:flex-1"
      >
        {send}
      </SiteButton>
      {save ? (
        // Saving a draft must work with questions still open.
        <SiteButton
          type="submit"
          size="lg"
          variant="outline"
          name="save"
          value="1"
          formNoValidate
          action="save_draft"
          className="max-w-full whitespace-normal"
        >
          {save}
        </SiteButton>
      ) : null}
    </div>
  );
}
