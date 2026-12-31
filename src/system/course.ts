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

/* ---------------------------------------------- What a buyer reads first */

/** A version of the course to buy, as "With feedback". */
export type CourseTier = {
  name: string;
  /** Written by the app, as "$120" or "Free". */
  price: string;
  /** The price before, struck through. */
  was?: string;
  /** What's in it, in a line. */
  detail?: string;
  soldOut?: boolean;
};

/** The unit a length is said in. */
export type CourseLengthUnit = 'day' | 'month' | 'year';

/** How long the course stays open to a buyer. */
export type CourseCardAccess =
  | { kind: 'no_end' }
  | {
      kind: 'length';
      n: number;
      unit: CourseLengthUnit;
      /** Counted from buying when left out. */
      from?: 'bought' | 'first_opened';
    }
  | { kind: 'until'; on: string };

/** The refund rule, in one sentence on the card. */
export type CourseCardRefund =
  | {
      kind: 'days';
      n: number;
      from?: 'bought' | 'first_opened';
      /** Only when no more than this share was opened, as 20. */
      maxOpenedPercent?: number;
    }
  | { kind: 'none' }
  /** The creator's own words. */
  | { kind: 'own'; words: string };

/** What the app tells a buyer about a course on its card. */
export type CourseFacts = {
  /** Up to four versions, in the creator's order. */
  tiers?: CourseTier[];
  access?: CourseCardAccess;
  refund?: CourseCardRefund;
  /** The languages spoken, as codes: ['en', 'hi']. */
  languages?: string[];
  /** The captions' languages; `automatic` for ones nobody has checked. */
  captions?: { language: string; automatic?: boolean }[];
  /** When the lessons last changed, as an ISO date. */
  updated?: string;
  /** Its trailer's page: a path on this same site, or a safe address. */
  trailerHref?: string;
  /** Places left, when they're limited. */
  placesLeft?: number;
  /** The last day of a launch price, as an ISO date. It must be true. */
  priceEnds?: string;
};

/** The most versions a card lists. */
export const MOST_COURSE_TIERS = 4;

const UNITS: readonly CourseLengthUnit[] = ['day', 'month', 'year'];

type Raw = Partial<Record<string, unknown>>;
const object = (value: unknown): Raw | null =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Raw)
    : null;
const words = (value: unknown) =>
  typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined;
const count = (value: unknown, least: number) =>
  typeof value === 'number' &&
  Number.isInteger(value) &&
  value >= least &&
  value <= MOST_LESSONS
    ? value
    : undefined;
const day = (value: unknown) => {
  const iso = words(value);
  return iso && !Number.isNaN(new Date(iso).getTime()) ? iso : undefined;
};
const startOf = (raw: Raw) =>
  raw.from === 'first_opened' ? { from: 'first_opened' as const } : {};

function cleanAccess(value: unknown): CourseCardAccess | undefined {
  const raw = object(value);
  if (raw?.kind === 'no_end') return { kind: 'no_end' };
  if (raw?.kind === 'until') {
    const on = day(raw.on);
    return on ? { kind: 'until', on } : undefined;
  }
  if (raw?.kind !== 'length') return undefined;
  const n = count(raw.n, 1);
  const unit = UNITS.find((one) => one === raw.unit);
  return n && unit ? { kind: 'length', n, unit, ...startOf(raw) } : undefined;
}

function cleanRefund(value: unknown): CourseCardRefund | undefined {
  const raw = object(value);
  if (raw?.kind === 'none') return { kind: 'none' };
  if (raw?.kind === 'own') {
    const text = words(raw.words);
    return text ? { kind: 'own', words: text } : undefined;
  }
  if (raw?.kind !== 'days') return undefined;
  const n = count(raw.n, 1);
  if (!n) return undefined;
  const percent = raw.maxOpenedPercent;
  // A limit it can't read must never read as "for any reason".
  if (percent !== undefined && count(percent, 1) === undefined)
    return undefined;
  return {
    kind: 'days',
    n,
    ...startOf(raw),
    ...(percent !== undefined ? { maxOpenedPercent: percent as number } : {}),
  };
}

/**
 * The facts a card can show: anything unreadable is left out rather than
 * shown half, so a refund or an access sentence is either whole or absent.
 */
export function cleanCourseFacts(facts: unknown): CourseFacts {
  const raw = object(facts);
  if (!raw) return {};
  const tiers = (Array.isArray(raw.tiers) ? raw.tiers : [])
    .flatMap((item): CourseTier[] => {
      const tier = object(item);
      const name = words(tier?.name);
      const price = words(tier?.price);
      if (!tier || !name || !price) return [];
      const was = words(tier.was);
      const detail = words(tier.detail);
      return [
        {
          name,
          price,
          ...(was ? { was } : {}),
          ...(detail ? { detail } : {}),
          ...(tier.soldOut === true ? { soldOut: true } : {}),
        },
      ];
    })
    .slice(0, MOST_COURSE_TIERS);
  const access = cleanAccess(raw.access);
  const refund = cleanRefund(raw.refund);
  const languages = (Array.isArray(raw.languages) ? raw.languages : []).flatMap(
    (one) => words(one) ?? []
  );
  const captions = (Array.isArray(raw.captions) ? raw.captions : []).flatMap(
    (item) => {
      const one = object(item);
      const language = words(one?.language);
      return language
        ? [
            {
              language,
              ...(one?.automatic === true ? { automatic: true } : {}),
            },
          ]
        : [];
    }
  );
  const updated = day(raw.updated);
  const trailerHref = words(raw.trailerHref);
  const placesLeft = count(raw.placesLeft, 0);
  const priceEnds = day(raw.priceEnds);
  return {
    ...(tiers.length ? { tiers } : {}),
    ...(access ? { access } : {}),
    ...(refund ? { refund } : {}),
    ...(languages.length ? { languages } : {}),
    ...(captions.length ? { captions } : {}),
    ...(updated ? { updated } : {}),
    ...(trailerHref ? { trailerHref } : {}),
    ...(placesLeft !== undefined ? { placesLeft } : {}),
    ...(priceEnds ? { priceEnds } : {}),
  };
}

/** "6 months" or "1 year", in the page's language. */
export function courseLength(
  n: number,
  unit: CourseLengthUnit,
  locale?: string
): string {
  const options = { style: 'unit', unit, unitDisplay: 'long' } as const;
  try {
    return new Intl.NumberFormat(locale || 'en', options).format(n);
  } catch {
    return new Intl.NumberFormat('en', options).format(n);
  }
}

/** Languages by their names in the page's own, as "English and Hindi". */
export function languageNames(
  codes: readonly string[],
  locale?: string
): string {
  const named = (page: string) => {
    const names = new Intl.DisplayNames([page], { type: 'language' });
    const list = codes.map((code) => {
      try {
        return names.of(code) ?? code;
      } catch {
        return code;
      }
    });
    return new Intl.ListFormat(page, { type: 'conjunction' }).format([
      ...new Set(list),
    ]);
  };
  try {
    return named(locale || 'en');
  } catch {
    return named('en');
  }
}
