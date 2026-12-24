/*
 * The check a colour passes before it reaches a style. On its own, importing
 * nothing: the theme's file brings the whole free font catalogue (over 400 KB)
 * with it, and a screen that only checks a colour shouldn't download that
 * (Levuche/app's speed check, 23 Dec 2026). Apps import it from
 * `@levuche/ui/safe-color`, or from the package's root as before.
 */

/** A number as CSS writes one: 12, -4, 0.5, .5 or 1e2. */
const CSS_NUMBER = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i;

/** One part of a colour function: its number, and whether it ended in %. */
function colorPart(
  part: string
): { value: number; percent: boolean; deg: boolean } | null {
  const match = /^(.*?)(%|deg)?$/i.exec(part);
  const number = match?.[1] ?? '';
  if (!CSS_NUMBER.test(number)) return null;
  const value = Number(number);
  if (!Number.isFinite(value)) return null;
  const unit = match?.[2]?.toLowerCase();
  return { value, percent: unit === '%', deg: unit === 'deg' };
}

/** Whether a part sits in [0, max], or [0, 100] as a percentage. */
const within = (part: ReturnType<typeof colorPart>, max: number): boolean =>
  !!part &&
  !part.deg &&
  part.value >= 0 &&
  part.value <= (part.percent ? 100 : max);

/** A hue: any number, with or without deg, never a percentage. */
const isHue = (part: ReturnType<typeof colorPart>) => !!part && !part.percent;

/**
 * The parts of a colour function, in its comma form, `rgb(1, 2, 3, 0.5)`, or
 * its space form, `rgb(1 2 3 / 0.5)`. Null when the parts are empty or mixed.
 */
function colorParts(
  inside: string
): { parts: string[]; alpha?: string } | null {
  const text = inside.trim();
  if (text.includes(',')) {
    if (text.includes('/')) return null;
    const parts = text.split(',').map((part) => part.trim());
    if (parts.some((part) => part === '')) return null;
    if (parts.length === 4)
      return { parts: parts.slice(0, 3), alpha: parts[3] };
    return parts.length === 3 ? { parts } : null;
  }
  const [main, alpha, ...more] = text.split('/').map((part) => part.trim());
  if (more.length || alpha === '') return null;
  const parts = (main ?? '').split(/\s+/).filter(Boolean);
  return parts.length === 3 ? { parts, alpha } : null;
}

/**
 * Whether a colour is safe and usable: hex with 3, 4, 6 or 8 digits, or
 * rgb(), rgba(), hsl(), hsla() or oklch() with three parts in range and an
 * optional alpha from 0 to 1 (or 0% to 100%). Anything else, a CSS keyword
 * or `url(...)` included, is refused, so nothing a creator types reaches a
 * style it shouldn't.
 */
export function isSafeColor(value: string) {
  if (typeof value !== 'string' || value.length > 100) return false;
  const text = value.trim();
  if (/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(text)) return true;
  const call = /^(rgba?|hsla?|oklch)\(([^()]*)\)$/i.exec(text);
  if (!call) return false;
  const name = call[1]!.toLowerCase();
  const read = colorParts(call[2]!);
  if (!read) return false;
  const [a, b, c] = read.parts.map(colorPart);
  if (read.alpha !== undefined && !within(colorPart(read.alpha), 1)) {
    return false;
  }
  if (name === 'rgb' || name === 'rgba') {
    return [a, b, c].every((part) => within(part, 255));
  }
  if (name === 'hsl' || name === 'hsla') {
    // Saturation and lightness are percentages; the space form may drop %.
    return isHue(a) && within(b, 100) && within(c, 100);
  }
  // oklch: lightness 0 to 1 (or %), chroma from 0 (0.4 is about the most
  // a screen shows, but more is allowed and clipped), then a hue.
  return (
    within(a, 1) &&
    !!b &&
    !b.deg &&
    b.value >= 0 &&
    (b.percent ? b.value <= 100 : b.value <= 1) &&
    isHue(c)
  );
}
