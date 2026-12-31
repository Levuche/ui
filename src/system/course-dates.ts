import { isTimeZone } from './calendar';

/*
 * The days and hours a course's pages say. A day alone is read in UTC, so
 * the server and the browser draw the same one; a moment with a time zone
 * says its hour there, with the zone by a place's name ("Kolkata"), since
 * "UTC+5:30" means little to most people.
 */

const DAY = /^\d{4}-\d{2}-\d{2}$/;

function format(
  date: Date,
  locale: string | undefined,
  options: Intl.DateTimeFormatOptions
): string {
  try {
    return new Intl.DateTimeFormat(locale || 'en', options).format(date);
  } catch {
    // An unknown locale.
    return new Intl.DateTimeFormat('en', options).format(date);
  }
}

/** A time zone by its place, as "New York" for America/New_York. */
export function zonePlace(timeZone: string): string {
  return (timeZone.split('/').at(-1) ?? timeZone).replaceAll('_', ' ');
}

/** A day, or a day and hour, in words. */
export type CourseMoment = {
  /** As "January 5, 2027", or "January 5, 2027 at 9:00 AM". */
  text: string;
  /** The place whose clock it's on, when it has an hour. */
  place?: string;
  dateTime: string;
};

/**
 * `iso` in words, or null when it isn't a date. With a known `timeZone` and
 * an `iso` that has a time, the hour there too.
 */
export function courseMoment(
  iso: string | null | undefined,
  locale?: string,
  timeZone?: string
): CourseMoment | null {
  if (typeof iso !== 'string' || !iso.trim()) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  if (!DAY.test(iso.trim()) && isTimeZone(timeZone))
    return {
      text: format(date, locale, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        timeZone,
      }),
      place: zonePlace(timeZone),
      dateTime: date.toISOString(),
    };
  return {
    text: format(date, locale, { dateStyle: 'long', timeZone: 'UTC' }),
    dateTime: iso,
  };
}

/** A whole number in the page's language, as "1,250". */
export function courseNumber(value: number, locale?: string): string {
  try {
    return new Intl.NumberFormat(locale || 'en').format(value);
  } catch {
    return new Intl.NumberFormat('en').format(value);
  }
}

/** A share out of 100 in the page's language, as "80%". */
export function coursePercent(value: number, locale?: string): string {
  const options = { style: 'percent', maximumFractionDigits: 0 } as const;
  const share = Math.min(Math.max(value, 0), 100) / 100;
  try {
    return new Intl.NumberFormat(locale || 'en', options).format(share);
  } catch {
    return new Intl.NumberFormat('en', options).format(share);
  }
}
