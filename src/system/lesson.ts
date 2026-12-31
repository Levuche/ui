import type { ReactNode } from 'react';
import { filled } from './filled';
import { isExternalHref, isSafeHref, safeHref, sameSitePath } from './href';
import { safeImageSource, type ImageSrc } from './image';
import { CALLOUT_TONES, type CalloutTone } from './rich-text';
import {
  cleanMark,
  cleanQuestions,
  type QuizMark,
  type QuizQuestion,
} from './quiz';

/*
 * What's inside a lesson: an ordered list of parts, cleaned. A part of a
 * kind this doesn't know, or with an unsafe address, is left out; the rest
 * of the lesson still draws.
 */

/** Every kind of part a lesson can hold. */
export const LESSON_PART_KINDS = [
  'text',
  'video',
  'audio',
  'pdf',
  'file',
  'picture',
  'embed',
  'link',
  'checklist',
  'code_text',
  'callout',
  'item_ref',
  'question',
] as const;
export type LessonPartKind = (typeof LESSON_PART_KINDS)[number];

/** How a video or sound is captioned, said under it. */
export type LessonCaptions = 'automatic' | 'checked' | 'none';

/** The shape of a video's window. */
export type LessonShape = 'video' | 'vertical' | 'square';

/** Hidden inputs a form sends, by name. */
export type LessonFields = Readonly<Record<string, string>>;

/** The lesson's words, with headings, lists, tables, quotes and code. */
export interface LessonTextPart {
  kind: 'text';
  /** Rich text (rich-text.ts, with `lesson`), up to 100,000 letters. */
  text: string;
}

/** A video or a sound, in a window the app fills. */
export interface LessonMediaPart {
  kind: 'video' | 'audio';
  /** What's playing. Shown above the window. */
  title?: string;
  /** Written by the app, as "12 min". */
  length?: string;
  /** The app's own player, as an <iframe> to its player page. */
  player: ReactNode;
  shape?: LessonShape;
  captions?: LessonCaptions;
  /** Every word said, as text; opens under the window. */
  transcript?: string;
}

/** A PDF or another file: buttons to open it and to download it. */
export interface LessonFilePart {
  kind: 'pdf' | 'file';
  name: string;
  /** Written by the app, as "2 MB" or "2 MB, 14 pages". */
  size?: string;
  /** Opens it in a new tab: a path on this same site. */
  openHref?: string;
  /** Where Download posts: a path on this same site. Left out, none. */
  action?: string;
  fields?: LessonFields;
}

export interface LessonPicturePart {
  kind: 'picture';
  src: ImageSrc;
  /** What it shows. Left out, a screen reader skips the picture. */
  alt?: string;
  caption?: string;
}

/** Another site's player, loaded only once its cover is pressed. */
export interface LessonEmbedPart {
  kind: 'embed';
  /** The thing's own page, as "https://vimeo.com/…". */
  url: string;
  title: string;
}

export interface LessonLinkPart {
  kind: 'link';
  href: string;
  title: string;
  detail?: string;
  /** Paid or affiliate links say so beside their words. */
  sponsored?: boolean | 'affiliate';
}

/** Lines to tick. The form posts each ticked line as `tick`. */
export interface LessonChecklistPart {
  kind: 'checklist';
  title?: string;
  items: readonly { id: string; text: string; done?: boolean }[];
  /** Where the ticks are saved: a path on this same site. */
  action?: string;
  fields?: LessonFields;
  /** The page is drawn after a save: says so. */
  saved?: boolean;
}

export interface LessonCodePart {
  kind: 'code_text';
  code: string;
  language?: string;
}

export interface LessonCalloutPart {
  kind: 'callout';
  tone?: CalloutTone;
  text: string;
}

/** Another step of this course, to go to from here. */
export interface LessonRefPart {
  kind: 'item_ref';
  title: string;
  /** A path on this same site. Left out, or locked, its name is words. */
  href?: string;
}

/** A question answered on the spot and never counted. */
export interface LessonQuestionPart {
  kind: 'question';
  question: QuizQuestion;
  /** Where the answer posts: a path on this same site. */
  action: string;
  fields?: LessonFields;
  /** What was answered, once it was. */
  given?: string | readonly string[];
  /** What the app says of it, once it was answered. */
  mark?: QuizMark;
}

export type LessonPart =
  | LessonTextPart
  | LessonMediaPart
  | LessonFilePart
  | LessonPicturePart
  | LessonEmbedPart
  | LessonLinkPart
  | LessonChecklistPart
  | LessonCodePart
  | LessonCalloutPart
  | LessonRefPart
  | LessonQuestionPart;

/** The most lines one checklist has. */
export const MAX_CHECKLIST = 50;

const TICK = /^[\w.:-]{1,64}$/;

const text = (value: unknown): string | undefined =>
  typeof value === 'string' && filled(value) ? value.trim() : undefined;

/** An https address on another site, as an embed needs. */
const otherSite = (value: unknown) => {
  const href = safeHref(value as string);
  return href && /^https:\/\//i.test(href) && isExternalHref(href)
    ? href
    : undefined;
};

function cleanPart(raw: Record<string, unknown>): LessonPart | null {
  switch (raw.kind) {
    case 'text':
      return text(raw.text) ? (raw as unknown as LessonTextPart) : null;
    case 'video':
    case 'audio':
      return raw.player ? (raw as unknown as LessonMediaPart) : null;
    case 'pdf':
    case 'file': {
      const name = text(raw.name);
      const openHref = sameSitePath(raw.openHref as string);
      const action = sameSitePath(raw.action as string);
      if (!name || (!openHref && !action)) return null;
      return {
        ...(raw as unknown as LessonFilePart),
        name,
        openHref,
        action,
      };
    }
    case 'picture': {
      const src = safeImageSource(raw.src as ImageSrc);
      return src ? { ...(raw as unknown as LessonPicturePart), src } : null;
    }
    case 'embed': {
      const url = otherSite(raw.url);
      const title = text(raw.title);
      return url && title ? { kind: 'embed', url, title } : null;
    }
    case 'link': {
      const title = text(raw.title);
      return title && isSafeHref(raw.href as string)
        ? { ...(raw as unknown as LessonLinkPart), title }
        : null;
    }
    case 'checklist': {
      const seen = new Set<string>();
      const items = (Array.isArray(raw.items) ? raw.items : [])
        .flatMap((item) => {
          const line = text(item?.text);
          const id = item?.id;
          if (!line || typeof id !== 'string' || !TICK.test(id)) return [];
          if (seen.has(id)) return [];
          seen.add(id);
          return [{ id, text: line, done: item.done === true }];
        })
        .slice(0, MAX_CHECKLIST);
      return items.length
        ? {
            ...(raw as unknown as LessonChecklistPart),
            items,
            action: sameSitePath(raw.action as string),
          }
        : null;
    }
    case 'code_text':
      return text(raw.code) ? (raw as unknown as LessonCodePart) : null;
    case 'callout': {
      const words = text(raw.text);
      return words
        ? {
            kind: 'callout',
            text: words,
            tone: CALLOUT_TONES.find((tone) => tone === raw.tone) ?? 'note',
          }
        : null;
    }
    case 'item_ref': {
      const title = text(raw.title);
      return title
        ? {
            kind: 'item_ref',
            title,
            href: sameSitePath(raw.href as string),
          }
        : null;
    }
    case 'question': {
      const [question] = cleanQuestions([raw.question]);
      const action = sameSitePath(raw.action as string);
      if (!question || !action) return null;
      return {
        ...(raw as unknown as LessonQuestionPart),
        question,
        action,
        mark: cleanMark(raw.mark) ?? undefined,
      };
    }
    default:
      return null;
  }
}

/** The parts that can be drawn, in the order given. */
export function cleanLessonParts(parts: unknown): LessonPart[] {
  if (!Array.isArray(parts)) return [];
  return parts.flatMap((part) =>
    part && typeof part === 'object'
      ? (cleanPart(part as Record<string, unknown>) ?? [])
      : []
  );
}
