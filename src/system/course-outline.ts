import { filled } from './filled';
import { sameSitePath } from './href';

/*
 * A course's outline as a buyer reads it (ui#202): what the app hands to
 * <CourseOutline>, cleaned. Plain functions, so the app's server and the
 * tests read it the same way. Nothing here decides who may open what: the
 * app does, and these only make sure a locked step can never be a link.
 */

/**
 * Where a lesson stands for this buyer:
 * - open: theirs to watch
 * - started: opened, not done yet
 * - done: watched and marked as done
 * - waiting: handed in, waiting for the creator's answer
 * - sent-back: the creator sent it back with a note
 * - failed: a quiz not passed yet, to try again
 * - locked: not open yet, on `opensOn` when the course drips
 * - ended: the buyer's access has ended
 * - preview: free to watch before buying
 */
export type LessonState =
  | 'open'
  | 'done'
  | 'locked'
  | 'preview'
  | 'started'
  | 'waiting'
  | 'sent-back'
  | 'failed'
  | 'ended';

/** Every lesson state, in the order the stories show them. */
export const LESSON_STATES: readonly LessonState[] = [
  'open',
  'done',
  'locked',
  'preview',
  'started',
  'waiting',
  'sent-back',
  'failed',
  'ended',
];

/** A state whose lesson can't be opened, so it's never a link. */
export const isClosedState = (state: LessonState) =>
  state === 'locked' || state === 'ended';

/** What a step of the outline is. */
export type LessonKind = 'lesson' | 'quiz' | 'assignment';

export const LESSON_KINDS: readonly LessonKind[] = [
  'lesson',
  'quiz',
  'assignment',
];

/**
 * Why something can't be opened right now:
 * - opens: on a day, or later when there's none
 * - after-item, pass-item: another step must be finished, or passed, first
 * - after-finish: the rest of the course first
 * - by-hand: the creator opens it
 * - other-tier: not in what this buyer bought
 * - taken-down: the creator or Levuche took it down
 * - access-ended, course-closed: over, for this buyer or for everyone
 * - payment-late, paused: shut for now
 * - try-again: the app couldn't check just now
 */
export const CLOSED_REASONS = [
  'opens',
  'after-item',
  'pass-item',
  'after-finish',
  'by-hand',
  'other-tier',
  'taken-down',
  'access-ended',
  'course-closed',
  'payment-late',
  'paused',
  'try-again',
] as const;
export type ClosedReason = (typeof CLOSED_REASONS)[number];

/** A reason, or `opens` ("It opens later") for one this doesn't know. */
export const closedReason = (reason: unknown): ClosedReason =>
  CLOSED_REASONS.find((one) => one === reason) ?? 'opens';

/** What a lesson or a section says about being shut. */
export interface OutlineLock {
  /** When it opens, as an ISO date, or a moment with `timeZone` set. */
  opensOn?: string;
  /** Why it's locked; from `opensOn` when left out. */
  why?: ClosedReason;
  /** The step to finish or pass first, for `after-item` and `pass-item`. */
  after?: string;
}

/** One lesson in the outline. */
export interface CourseLesson extends OutlineLock {
  title: string;
  /** The lesson's page: a path on this same site. Locked lessons have none. */
  href?: string;
  state?: LessonState;
  /** How long it is, written by the app, as "12 min". */
  length?: string;
  /** The lesson the buyer is on, marked for a screen reader. */
  current?: boolean;
  /** A lesson when left out. */
  kind?: LessonKind;
  /** Doesn't count towards finishing the course. */
  optional?: boolean;
  /** Free for anyone to watch, whatever its state for this buyer. */
  preview?: boolean;
  /** Added since the buyer was last here. */
  isNew?: boolean;
  /** The creator's own short word for it, as "Practice". */
  label?: string;
  /** The day it's meant for, as 3 for "Day 3". It never locks anything. */
  day?: number;
}

/** A module of the course and its lessons. */
export interface CourseOutlineModule {
  title: string;
  lessons: CourseLesson[];
}

/** A section of the outline: lessons, and sections of its own. */
export interface CourseOutlineSection extends OutlineLock {
  kind: 'section';
  title: string;
  /** In the order they're read. */
  items: CourseOutlineItem[];
  /** The whole section is shut, with everything in it. */
  locked?: boolean;
}

/** A step of the outline: a section, or a lesson, quiz or assignment. */
export type CourseOutlineItem = CourseOutlineSection | CourseLesson;

/** How deep an outline goes: a section, a section inside it, its lessons. */
export const OUTLINE_LEVELS = 3;

/** The most letters of a creator's own label. */
const MAX_LABEL = 40;

export const isSection = (
  item: CourseOutlineItem
): item is CourseOutlineSection => item.kind === 'section';

/** A lesson's state, or `unknown` (open when left out) for one it can't be. */
export const lessonState = (
  state: unknown,
  unknown: LessonState = 'open'
): LessonState =>
  LESSON_STATES.includes(state as LessonState)
    ? (state as LessonState)
    : unknown;

type Raw = Partial<Record<string, unknown>>;

const words = (value: unknown, max = Infinity): string | undefined =>
  typeof value === 'string' && filled(value)
    ? value.trim().slice(0, max)
    : undefined;

function cleanLock(raw: Raw): OutlineLock {
  const opensOn = words(raw.opensOn);
  const after = words(raw.after);
  return {
    ...(opensOn ? { opensOn } : {}),
    ...(raw.why === undefined ? {} : { why: closedReason(raw.why) }),
    ...(after ? { after } : {}),
  };
}

function cleanLesson(raw: Raw, unknown: LessonState): CourseLesson | null {
  const title = words(raw.title);
  if (!title) return null;
  const state =
    raw.state === undefined ? 'open' : lessonState(raw.state, unknown);
  const href = isClosedState(state)
    ? undefined
    : sameSitePath(raw.href as string);
  const length = words(raw.length);
  const label = words(raw.label, MAX_LABEL);
  const kind = LESSON_KINDS.find((one) => one === raw.kind);
  const day = raw.day;
  return {
    title,
    state,
    ...(href ? { href } : {}),
    ...cleanLock(raw),
    ...(length ? { length } : {}),
    ...(raw.current === true ? { current: true } : {}),
    ...(kind && kind !== 'lesson' ? { kind } : {}),
    ...(raw.optional === true ? { optional: true } : {}),
    ...(raw.preview === true ? { preview: true } : {}),
    ...(raw.isNew === true ? { isNew: true } : {}),
    ...(label ? { label } : {}),
    ...(typeof day === 'number' && Number.isInteger(day) && day > 0
      ? { day }
      : {}),
  };
}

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
    const m = raw as Raw;
    const title = words(m.title);
    if (!title) continue;
    const lessons = (Array.isArray(m.lessons) ? m.lessons : []).flatMap(
      (item) =>
        item && typeof item === 'object'
          ? (cleanLesson(item as Raw, 'open') ?? [])
          : []
    );
    if (lessons.length) out.push({ title, lessons });
  }
  return out;
}

/** A lesson inside a shut section: done stays done, and none is a link. */
function shut(lesson: CourseLesson): CourseLesson {
  const { href: _href, ...rest } = lesson;
  void _href;
  return {
    ...rest,
    state:
      rest.state === 'done' || rest.state === 'ended' ? rest.state : 'locked',
  };
}

/**
 * An outline of sections and lessons a buyer can read, in the order given.
 * Three levels are kept (a section, a section in it, its lessons); a deeper
 * section's lessons join the one above, so none is lost. A step with no
 * title is left out with what's in it, and so is an empty section. A state
 * it doesn't know reads as locked. A locked section locks every lesson in it.
 */
export function cleanOutlineItems(
  items: unknown,
  level = 1,
  locked = false
): CourseOutlineItem[] {
  if (!Array.isArray(items)) return [];
  const out: CourseOutlineItem[] = [];
  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    const raw = item as Raw;
    if (raw.kind !== 'section') {
      const lesson = cleanLesson(raw, 'locked');
      if (lesson) out.push(locked ? shut(lesson) : lesson);
      continue;
    }
    const title = words(raw.title);
    if (!title) continue;
    const lockedHere = locked || raw.locked === true;
    if (level >= OUTLINE_LEVELS) {
      out.push(...cleanOutlineItems(raw.items, level, lockedHere));
      continue;
    }
    const inside = cleanOutlineItems(raw.items, level + 1, lockedHere);
    if (!inside.length) continue;
    out.push({
      kind: 'section',
      title,
      items: inside,
      ...(raw.locked === true ? { locked: true, ...cleanLock(raw) } : {}),
    });
  }
  return out;
}

/** Modules as the outline's own steps, so both are drawn by one component. */
export const modulesToItems = (
  modules: readonly CourseOutlineModule[]
): CourseOutlineSection[] =>
  modules.map(({ title, lessons }) => ({
    kind: 'section',
    title,
    items: lessons,
  }));

/** Every lesson of an outline, in reading order. */
export const outlineLessons = (
  items: readonly CourseOutlineItem[]
): CourseLesson[] =>
  items.flatMap((item) =>
    isSection(item) ? outlineLessons(item.items) : item
  );

/** How many lessons are done, of how many. */
export interface CourseProgress {
  done: number;
  total: number;
}

/**
 * How far a buyer is through these steps: lessons done of every lesson that
 * counts. A free preview before buying and an optional lesson don't.
 */
export function outlineProgress(
  items: readonly CourseOutlineItem[]
): CourseProgress {
  let done = 0;
  let total = 0;
  for (const lesson of outlineLessons(items)) {
    if (lesson.state === 'preview' || lesson.optional) continue;
    total += 1;
    if (lesson.state === 'done') done += 1;
  }
  return { done, total };
}

/**
 * How far the buyer is: lessons done of every lesson that isn't a free
 * preview (a preview isn't part of what they're working through).
 */
export const courseProgress = (
  modules: readonly CourseOutlineModule[]
): CourseProgress => outlineProgress(modulesToItems(modules));

/** A count the app worked out, when it's one: whole numbers, done of total. */
export function cleanProgress(progress: unknown): CourseProgress | undefined {
  if (!progress || typeof progress !== 'object') return undefined;
  const { done, total } = progress as Raw;
  if (
    !Number.isInteger(done) ||
    !Number.isInteger(total) ||
    (done as number) < 0 ||
    (total as number) < 1
  )
    return undefined;
  return {
    done: Math.min(done as number, total as number),
    total: total as number,
  };
}

/** Outlines with more lessons than this fold their sections away. */
export const OUTLINE_OPEN_LESSONS = 20;
/** A run of more lessons than this, with no section, is cut into parts. */
export const OUTLINE_LONG_RUN = 60;
/** How many lessons each of those parts holds. */
export const OUTLINE_RUN_PART = 25;

/** Steps drawn together: a section, or lessons in a row. */
export type OutlineGroup =
  | { section: CourseOutlineSection }
  | { lessons: CourseLesson[]; from: number; to: number; split: boolean };

/**
 * A list of steps as groups: each section on its own, and the lessons
 * between them together. A long run with no section is cut into parts of
 * OUTLINE_RUN_PART ("Lessons 1 to 25"), so 600 lessons in one list can be
 * found without a search.
 */
export function outlineGroups(
  items: readonly CourseOutlineItem[]
): OutlineGroup[] {
  const groups: OutlineGroup[] = [];
  let run: CourseLesson[] = [];
  let count = 0;
  const flush = () => {
    if (!run.length) return;
    const split = run.length > OUTLINE_LONG_RUN;
    const size = split ? OUTLINE_RUN_PART : run.length;
    for (let at = 0; at < run.length; at += size) {
      const lessons = run.slice(at, at + size);
      groups.push({
        lessons,
        from: count + at + 1,
        to: count + at + lessons.length,
        split,
      });
    }
    count += run.length;
    run = [];
  };
  for (const item of items) {
    if (isSection(item)) {
      flush();
      groups.push({ section: item });
    } else run.push(item);
  }
  flush();
  return groups;
}
