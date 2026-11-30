/**
 * Whether a creator's field has something to show: false for nothing, an
 * empty string, or one that holds only spaces or line breaks. A block draws
 * an optional field's element, with its gap and margin, only when it's
 * filled, so a field left blank takes no space on the page.
 */
export function filled<T>(
  value: T
): value is Exclude<T, null | undefined | false> {
  if (value === null || value === undefined || value === false) return false;
  if (typeof value === 'string') return value.trim() !== '';
  return true;
}
