import { filled } from './filled';
import { cleanEmail } from './message';
import { safeHref } from './href';

/*
 * A form on a creator's page (C7 of the reference page rebuild test, 6 Dec
 * 2026): questions of six kinds, some required, sent to the creator. The
 * block (FormSection) draws the questions; the app's server checks what a
 * visitor sends with the same functions as here (checkFormAnswers), stores
 * it and passes it on, because a live page runs no script.
 *
 * A form can come before a link, a booking page or a download (`next`): once
 * the answers are in, the app sends the visitor there, and with `passAnswers`
 * adds each answer whose question has a `key` to the link, as booking pages
 * read a name or an email from their address.
 *
 * Plain functions only, so they run on a server, in a browser or in a test.
 */

/** The kinds of question. */
export const FORM_FIELD_TYPES = [
  'text',
  'email',
  'phone',
  'choice',
  'choices',
  'longText',
] as const;
export type FormFieldType = (typeof FORM_FIELD_TYPES)[number];

/**
 * How wide a question is (ui#315): the whole row, or half, so two half
 * questions in a row sit side by side once the form is at least 28rem wide
 * (a tablet or a computer) and stack on a phone. Left out, the whole row.
 */
export const FORM_FIELD_WIDTHS = ['full', 'half'] as const;
export type FormFieldWidth = (typeof FORM_FIELD_WIDTHS)[number];

/** The kinds of question a visitor answers by picking. */
export const FORM_PICK_TYPES = ['choice', 'choices'] as const;

/**
 * How a form's questions look (gap 8 of the reference page rebuild, 6 Dec
 * 2026): as typed, or in small capitals spaced apart, as "1. WHO IS THIS
 * FOR?". Left out, as typed.
 */
export const FORM_QUESTION_STYLES = ['plain', 'caps'] as const;
export type FormQuestionStyle = (typeof FORM_QUESTION_STYLES)[number];

/** The most questions in one form. */
export const MAX_FORM_FIELDS = 12;
/** The most options in one question. */
export const MAX_FORM_OPTIONS = 20;
/** The most characters in a short answer (text, email, phone). */
export const FORM_SHORT_MAX = 300;
/** The most characters in a long answer. */
export const FORM_LONG_MAX = 5000;
/** The longest key an answer is passed on by. */
export const FORM_KEY_MAX = 40;

/**
 * The box only bots see and fill: a send with anything in it is dropped
 * without a word, as the contact form does.
 */
export const FORM_TRAP = 'website';

/** One option of a pick question, as the creator sets it. */
export type FormOption = {
  label?: string;
  /** Options with the same group are shown together under its name. */
  group?: string;
  /** A smaller line under the option, as "I run an agency". */
  hint?: string;
};

/** One question, as the creator sets it. */
export type FormField = {
  label?: string;
  /** Left out, a short answer. */
  type?: FormFieldType;
  required?: boolean;
  /** A line under the question. */
  help?: string;
  /**
   * Example words in an empty answer box, as "e.g. Brasa · @brasadrinks":
   * for short and long answers, emails and phone numbers. Never the
   * question itself, which a screen reader reads from the label.
   */
  placeholder?: string;
  /** For `choice` and `choices`. */
  options?: FormOption[];
  /**
   * The answer's name when it's passed on to `next`, as "name", "email" or
   * "a1". Letters, digits, `_` and `-` only.
   */
  key?: string;
  /**
   * `half` puts it beside the next half question on wider screens
   * (FORM_FIELD_WIDTHS). Left out, the whole row, as before.
   */
  width?: FormFieldWidth;
};

/** Where the creator gets the answers, read by the app's server. */
export type FormSendTo = {
  /** Email each answer to the creator. Left out, yes. */
  email?: boolean;
  /** Also post each answer, as JSON, to this https address. */
  webhook?: string;
};

/** An option as a form draws it. */
export type ShownFormOption = { label: string; value: string; hint?: string };

/** Options under one group name, or with none (`group` undefined). */
export type ShownFormGroup = {
  group?: string;
  /** Index of the group in the question, for its edit marks. */
  options: (ShownFormOption & { index: number })[];
};

/** A question as a form draws and checks it. */
export type ShownFormField = {
  /** Its place in the creator's list, for edit marks. */
  index: number;
  /** Its name in the form, as "q0": by place, so keys can repeat or be left out. */
  name: string;
  label: string;
  type: FormFieldType;
  required: boolean;
  help?: string;
  /** Example words in the answer box; never on a pick question. */
  placeholder?: string;
  /** For pick questions: the options, in groups in the order they first show. */
  groups: ShownFormGroup[];
  key?: string;
  /** Set when the creator made it a half question (see FORM_FIELD_WIDTHS). */
  half?: true;
};

/** Why an answer can't be taken. */
export type FormAnswerProblem =
  'missing' | 'email' | 'phone' | 'choice' | 'too-long';

/** One answer, checked, as the app stores and sends it. */
export type FormAnswer = {
  /** The question's words. */
  label: string;
  type: FormFieldType;
  key?: string;
  /** A pick-any question's answer is a list; any other, one string. */
  value: string | string[];
};

const words = (value: unknown) =>
  typeof value === 'string' && filled(value) ? value.trim() : undefined;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** A key answers can be passed on by, or undefined when it can't be one. */
export function cleanFormKey(value: unknown): string | undefined {
  const key = words(value);
  if (!key || key.length > FORM_KEY_MAX) return undefined;
  return /^[A-Za-z0-9_-]+$/.test(key) ? key : undefined;
}

/**
 * The questions a form draws and checks, from what the creator saved: a
 * question with no words is left out, and so is a pick question with no
 * options. Anything a saved page could hold that isn't a list of questions
 * gives none. Each keeps its place in the list, for its name and edit marks.
 */
export function cleanFormFields(fields: unknown): ShownFormField[] {
  if (!Array.isArray(fields)) return [];
  const shown: ShownFormField[] = [];
  fields.slice(0, MAX_FORM_FIELDS).forEach((field, index) => {
    if (!isRecord(field)) return;
    const label = words(field.label);
    if (!label) return;
    const type = FORM_FIELD_TYPES.includes(field.type as FormFieldType)
      ? (field.type as FormFieldType)
      : 'text';
    const groups: ShownFormGroup[] = [];
    if (type === 'choice' || type === 'choices') {
      const options = Array.isArray(field.options)
        ? field.options.slice(0, MAX_FORM_OPTIONS)
        : [];
      const seen = new Set<string>();
      options.forEach((option, optionIndex) => {
        if (!isRecord(option)) return;
        const optionLabel = words(option.label);
        // The same words twice would send the same answer for both.
        if (!optionLabel || seen.has(optionLabel)) return;
        seen.add(optionLabel);
        const group = words(option.group);
        let place = groups.find((item) => item.group === group);
        if (!place) {
          place = { group, options: [] };
          groups.push(place);
        }
        const hint = words(option.hint);
        place.options.push({
          label: optionLabel,
          value: optionLabel,
          index: optionIndex,
          ...(hint ? { hint } : {}),
        });
      });
      if (!groups.length) return;
    }
    const item: ShownFormField = {
      index,
      name: `q${index}`,
      label,
      type,
      required: field.required === true,
      groups,
    };
    const help = words(field.help);
    if (help) item.help = help;
    const placeholder = words(field.placeholder);
    if (placeholder && type !== 'choice' && type !== 'choices')
      item.placeholder = placeholder;
    const key = cleanFormKey(field.key);
    if (key) item.key = key;
    if (field.width === 'half') item.half = true;
    shown.push(item);
  });
  return shown;
}

/**
 * A phone number as a visitor types it, trimmed, or null when it isn't
 * one: digits with spaces, dashes, dots, brackets and an optional "+" in
 * front, and from 6 to 15 digits. Looser than cleanPhone, which a link
 * needs: a visitor may leave out their country code.
 */
export function cleanFormPhone(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!/^\+?[0-9 ().-]+$/.test(trimmed)) return null;
  const digits = trimmed.replace(/[^0-9]/g, '').length;
  return digits >= 6 && digits <= 15 ? trimmed : null;
}

/** What a form sent, by field name: FormData or a plain record. */
export type FormSent =
  { getAll(name: string): unknown[] } | Record<string, unknown>;

const sentValues = (sent: FormSent, name: string): string[] => {
  const raw =
    'getAll' in sent && typeof sent.getAll === 'function'
      ? (sent.getAll as (name: string) => unknown[])(name)
      : (sent as Record<string, unknown>)[name];
  const list = Array.isArray(raw) ? raw : raw === undefined ? [] : [raw];
  return list.filter((value): value is string => typeof value === 'string');
};

/** Counted as a person sees letters, so an emoji is one. */
const length = (value: string) => [...value].length;

/**
 * A visitor's answers, checked as the form's server must check them (the
 * browser's checks can be skipped): every required question answered, an
 * email that is one, a phone number that is one, picks that are among the
 * options, nothing over its length. `answers` holds the questions answered,
 * in the form's order, ready to store and send; `problems` names what's
 * wrong by question name, and the form is taken only when it's empty.
 * `trapped` is true when the bots' box was filled: drop the send and say
 * nothing.
 */
export function checkFormAnswers(
  fields: unknown,
  sent: FormSent
): {
  answers: FormAnswer[];
  problems: Record<string, FormAnswerProblem>;
  trapped: boolean;
} {
  const answers: FormAnswer[] = [];
  const problems: Record<string, FormAnswerProblem> = {};
  const trapped = sentValues(sent, FORM_TRAP).some((value) => filled(value));
  for (const field of cleanFormFields(fields)) {
    const given = sentValues(sent, field.name)
      .map((value) => value.trim())
      .filter((value) => value !== '');
    const answer = (value: string | string[]) =>
      answers.push({
        label: field.label,
        type: field.type,
        ...(field.key ? { key: field.key } : {}),
        value,
      });
    if (!given.length) {
      if (field.required) problems[field.name] = 'missing';
      continue;
    }
    if (field.type === 'choice' || field.type === 'choices') {
      const allowed = new Set(
        field.groups.flatMap((group) =>
          group.options.map((option) => option.value)
        )
      );
      const picked = [...new Set(given)];
      if (
        picked.some((value) => !allowed.has(value)) ||
        (field.type === 'choice' && picked.length > 1)
      ) {
        problems[field.name] = 'choice';
        continue;
      }
      answer(field.type === 'choice' ? picked[0] : picked);
      continue;
    }
    const value = given[0];
    if (
      length(value) >
      (field.type === 'longText' ? FORM_LONG_MAX : FORM_SHORT_MAX)
    ) {
      problems[field.name] = 'too-long';
      continue;
    }
    if (field.type === 'email') {
      const email = cleanEmail(value);
      if (!email) problems[field.name] = 'email';
      else answer(email);
      continue;
    }
    if (field.type === 'phone') {
      const phone = cleanFormPhone(value);
      if (!phone) problems[field.name] = 'phone';
      else answer(phone);
      continue;
    }
    answer(value);
  }
  return { answers, problems, trapped };
}

/**
 * Where to send the visitor once the answers are in: the form's `next`
 * link, with each answer whose question has a key added to its address
 * when `pass` is true (a pick-any answer as its picks joined by ", "). Null
 * when there's no `next`, or it isn't a link a page may open. Only http and
 * https links get answers added; a same-site path or `#name` goes as typed.
 */
export function formNextHref(
  next: unknown,
  answers: readonly FormAnswer[],
  pass = false
): string | null {
  const href = typeof next === 'string' ? safeHref(next) : undefined;
  if (!href) return null;
  if (!pass || !/^https?:\/\//i.test(href)) return href;
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return href;
  }
  for (const answer of answers) {
    if (!answer.key) continue;
    url.searchParams.set(
      answer.key,
      Array.isArray(answer.value) ? answer.value.join(', ') : answer.value
    );
  }
  return url.href;
}

/**
 * Where the creator gets the answers, from what they saved: email unless
 * they turned it off, and a webhook only at an https address. The app's
 * inbox always keeps them.
 */
export function cleanFormSendTo(sendTo: unknown): {
  email: boolean;
  webhook?: string;
} {
  const set = isRecord(sendTo) ? sendTo : {};
  const webhook = words(set.webhook);
  return {
    email: set.email !== false,
    ...(webhook && /^https:\/\/[^\s/?#]+/i.test(webhook) ? { webhook } : {}),
  };
}

/**
 * Whether a form collects anything from visitors: it has at least one
 * question to answer. The app's privacy reminder asks for a policy when a
 * page has one.
 */
export function formCollects(fields: unknown) {
  return cleanFormFields(fields).length > 0;
}

/**
 * The questions as the form lays them out (ui#315): one question to a row,
 * except two half questions next to each other, which share a row. A half
 * question with no half neighbour keeps the whole row. The order never
 * changes, so reading and tab order stay the list's.
 */
export function formRows(questions: ShownFormField[]): ShownFormField[][] {
  const rows: ShownFormField[][] = [];
  for (let at = 0; at < questions.length; at += 1) {
    const field = questions[at];
    const next = questions[at + 1];
    if (field.half && next?.half) {
      rows.push([field, next]);
      at += 1;
    } else rows.push([field]);
  }
  return rows;
}
