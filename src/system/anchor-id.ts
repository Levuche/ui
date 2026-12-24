/*
 * Every link on a page reads this (overlay.ts names the sheets it opens), so
 * it is apart from rich-text.ts, which brings the free font catalogue.
 */

/**
 * An id a page can link to (#my-works), from what a creator typed or a
 * heading's words: lower case letters (in any script), digits and hyphens,
 * at most 64 characters. Empty when nothing usable is left.
 */
export function anchorId(value: string | null | undefined): string {
  if (typeof value !== 'string') return '';
  const id = value
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-');
  return trimEnd(trimStart(id, '-').slice(0, 64), '-');
}

/** `value` without any of `chars` at its start. A loop, not a regex, so long runs stay fast. */
function trimStart(value: string, chars: string): string {
  let start = 0;
  while (start < value.length && chars.includes(value[start]!)) start++;
  return value.slice(start);
}

/** `value` without any of `chars` at its end. */
export function trimEnd(value: string, chars: string): string {
  let end = value.length;
  while (end > 0 && chars.includes(value[end - 1]!)) end--;
  return value.slice(0, end);
}
