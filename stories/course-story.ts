import { expect } from 'storybook/test';
import { noScriptProblems, type LessonPart } from '../src';
import { LESSON_PARTS } from '../e2e/course-samples';
import { SAMPLE_PICTURE } from './block-samples';

/* What the course stories check in every one of them. */

/** The sample lesson with a picture that loads in Storybook. */
export const STORY_PARTS: LessonPart[] = LESSON_PARTS.map((part) =>
  part.kind === 'picture' ? { ...part, src: SAMPLE_PICTURE } : part
);

/** Nothing on the page is wider than it, but boxes that scroll on their own. */
export async function expectNoSideScroll(root: HTMLElement) {
  const page = root.querySelector<HTMLElement>('[data-course]')!;
  await expect(page.scrollWidth).toBeLessThanOrEqual(page.clientWidth + 1);
  await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(
    document.documentElement.clientWidth
  );
}

/** Every press works with no script: links, forms and <details>. */
export async function expectNothingDead(root: HTMLElement) {
  await expect(root.querySelector('script')).toBeNull();
  await expect(noScriptProblems(root.innerHTML)).toEqual([]);
}
