import { filled } from './filled';
import { safeImageSource, type ImageSrc } from './image';

/*
 * A quiz's questions and marks as the app hands them over, cleaned. The app
 * marks every answer: nothing here says what's right, and a right answer is
 * only drawn when the app sends it.
 */

/** Every kind of question a quiz or a lesson can ask. */
export const QUESTION_KINDS = [
  'one_answer',
  'several_answers',
  'true_false',
  'short_text',
  'number',
  'long_text',
] as const;
export type QuestionKind = (typeof QUESTION_KINDS)[number];

/** One answer to pick. */
export interface QuizOption {
  /** What the form posts: letters, digits, `_`, `-`, `.` or `:`. */
  id: string;
  text: string;
  picture?: ImageSrc | null;
  /** What the picture shows. */
  pictureAlt?: string;
}

/** A question of a quiz, or one inside a lesson. */
export interface QuizQuestion {
  /** Its own id: the form posts the answer as `q.<id>`. */
  id: string;
  kind: QuestionKind;
  /** The question itself, with its line breaks. */
  text: string;
  picture?: ImageSrc | null;
  /** What the picture shows. */
  pictureAlt?: string;
  /** The answers to pick from; true or false has its own two. */
  options?: readonly QuizOption[];
  /** How many points it's worth, shown beside it. */
  points?: number;
  /** Shown on a press, before answering. */
  hint?: string;
  /** Must be answered before the quiz is sent. */
  required?: boolean;
  /** After a number box, as "grams". */
  unit?: string;
}

/** What the app says of an answer. */
export const QUIZ_VERDICTS = ['right', 'part', 'wrong', 'waiting'] as const;
export type QuizVerdict = (typeof QUIZ_VERDICTS)[number];

/** One question's mark, after the quiz is sent. */
export interface QuizMark {
  /** Left out when the creator shows no marks. */
  verdict?: QuizVerdict;
  /** Points got, beside the question's own points. */
  points?: number;
  /**
   * The right answers, only when the learner may see them: option ids for a
   * question with answers to pick (`true` or `false`), words for the rest.
   */
  answers?: readonly string[];
  explanation?: string;
  /** What the creator wrote back on this answer. */
  note?: string;
}

/** The answers typed or picked, by question id. */
export type QuizValues = Readonly<Record<string, string | readonly string[]>>;

const ID = /^[\w.:-]{1,60}$/;

/** The most answers one question offers. */
export const MAX_QUIZ_OPTIONS = 10;
/** The most letters in a short and a long answer. */
export const SHORT_ANSWER_MAX = 500;
export const LONG_ANSWER_MAX = 20_000;

/** The name a question's answer is posted under. */
export const questionName = (id: string) => `q.${id}`;

/** The answers given to a question, as a list. */
export function givenAnswers(
  values: QuizValues | undefined,
  id: string
): string[] {
  const given = values && Object.hasOwn(values, id) ? values[id] : undefined;
  return (Array.isArray(given) ? given : [given]).filter(
    (one): one is string => typeof one === 'string' && filled(one)
  );
}

const picture = (raw: Record<string, unknown>) => {
  const src = safeImageSource(raw.picture as ImageSrc);
  return src
    ? {
        picture: src,
        ...(typeof raw.pictureAlt === 'string'
          ? { pictureAlt: raw.pictureAlt.trim() }
          : {}),
      }
    : {};
};

/**
 * The questions that can be asked, in the order given: each needs an id of
 * its own, a kind this knows and its words, and one to pick from needs two
 * answers. Pictures are kept only from a safe address.
 */
export function cleanQuestions(questions: unknown): QuizQuestion[] {
  if (!Array.isArray(questions)) return [];
  const seen = new Set<string>();
  const kept: QuizQuestion[] = [];
  for (const item of questions) {
    if (!item || typeof item !== 'object') continue;
    const raw = item as Record<string, unknown>;
    const kind = QUESTION_KINDS.find((one) => one === raw.kind);
    if (!kind || typeof raw.id !== 'string' || !ID.test(raw.id)) continue;
    if (seen.has(raw.id)) continue;
    if (typeof raw.text !== 'string' || !filled(raw.text)) continue;
    const picks = kind === 'one_answer' || kind === 'several_answers';
    const options = picks ? cleanOptions(raw.options) : [];
    if (picks && options.length < 2) continue;
    seen.add(raw.id);
    const points = raw.points;
    kept.push({
      id: raw.id,
      kind,
      text: raw.text.trim(),
      ...picture(raw),
      ...(picks ? { options } : {}),
      ...(typeof points === 'number' && Number.isFinite(points) && points > 0
        ? { points }
        : {}),
      ...(typeof raw.hint === 'string' && filled(raw.hint)
        ? { hint: raw.hint.trim() }
        : {}),
      ...(raw.required === true ? { required: true } : {}),
      ...(typeof raw.unit === 'string' && filled(raw.unit)
        ? { unit: raw.unit.trim() }
        : {}),
    });
  }
  return kept;
}

function cleanOptions(options: unknown): QuizOption[] {
  if (!Array.isArray(options)) return [];
  const seen = new Set<string>();
  const kept: QuizOption[] = [];
  for (const item of options) {
    if (!item || typeof item !== 'object') continue;
    const raw = item as Record<string, unknown>;
    if (typeof raw.id !== 'string' || !ID.test(raw.id) || seen.has(raw.id))
      continue;
    if (typeof raw.text !== 'string' || !filled(raw.text)) continue;
    seen.add(raw.id);
    kept.push({ id: raw.id, text: raw.text.trim(), ...picture(raw) });
    if (kept.length === MAX_QUIZ_OPTIONS) break;
  }
  return kept;
}

/** A question's mark with only what can be drawn, or null for none. */
export function cleanMark(mark: unknown): QuizMark | null {
  if (!mark || typeof mark !== 'object') return null;
  const raw = mark as Record<string, unknown>;
  const verdict = QUIZ_VERDICTS.find((one) => one === raw.verdict);
  const answers = (Array.isArray(raw.answers) ? raw.answers : []).filter(
    (one): one is string => typeof one === 'string' && filled(one)
  );
  const text = (key: string) =>
    typeof raw[key] === 'string' && filled(raw[key])
      ? { [key]: (raw[key] as string).trim() }
      : {};
  const clean: QuizMark = {
    ...(verdict ? { verdict } : {}),
    ...(typeof raw.points === 'number' && Number.isFinite(raw.points)
      ? { points: raw.points }
      : {}),
    ...(answers.length ? { answers } : {}),
    ...text('explanation'),
    ...text('note'),
  };
  return Object.keys(clean).length ? clean : null;
}

/** How many tries there are. */
export interface QuizTries {
  /** Tries left; left out for no limit. */
  left?: number;
  /** When the next one opens, as an ISO date. */
  nextOn?: string;
}
