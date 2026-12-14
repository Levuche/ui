/**
 * Courses: the outline a course card shows before a buyer pays (ui#201).
 * The app fills it from the course; a creator never types it.
 */

/** One module of a course, as the card's outline shows it. */
export type CourseModule = {
  /** As "Whole spices". */
  title: string;
  /** How many lessons it holds. Left out, no count shows. */
  lessons?: number;
};

/** How many modules a card lists before "And {n} more". */
export const COURSE_OUTLINE_SHOWN = 5;

/** The most lessons a module or course can be said to hold. */
const MOST_LESSONS = 10_000;

/** A count of lessons a card can show, or undefined: a whole number, 0 up. */
export function lessonCount(value: unknown): number | undefined {
  if (typeof value !== 'number' || !Number.isInteger(value)) return undefined;
  return value >= 0 && value <= MOST_LESSONS ? value : undefined;
}

/**
 * The modules a card can show, in order: those with a title (trimmed), a
 * lesson count only when it is a whole number. Anything else is left out,
 * so a bad outline from the app draws as no outline.
 */
export function cleanCourseOutline(outline: unknown): CourseModule[] {
  if (!Array.isArray(outline)) return [];
  const kept: CourseModule[] = [];
  for (const item of outline) {
    if (!item || typeof item !== 'object') continue;
    const { title, lessons } = item as Record<string, unknown>;
    if (typeof title !== 'string' || title.trim() === '') continue;
    const count = lessonCount(lessons);
    kept.push(
      count === undefined
        ? { title: title.trim() }
        : { title: title.trim(), lessons: count }
    );
  }
  return kept;
}

/**
 * The modules to list and how many are left over: the first `shown`
 * (COURSE_OUTLINE_SHOWN) and the count after them, for "And {n} more".
 * One left over is listed rather than said, as "And 1 more" tells less
 * than the module itself.
 */
export function outlineShown(
  outline: readonly CourseModule[],
  shown: number = COURSE_OUTLINE_SHOWN
): { modules: CourseModule[]; more: number } {
  if (outline.length <= shown + 1) return { modules: [...outline], more: 0 };
  return {
    modules: outline.slice(0, shown),
    more: outline.length - shown,
  };
}
