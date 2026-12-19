import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from '@playwright/test';
import { WORDS_DE } from '../src/system/words/de';
import {
  checkFormAnswers,
  cleanFormFields,
  cleanFormPhone,
  cleanFormSendTo,
  ContactForm,
  CreatorTheme,
  formCollects,
  formNextHref,
  formRows,
  FormSection,
  type FormField,
} from '../src';

/*
 * The form section (C7 of the reference page rebuild test): which questions it
 * draws, how the server checks a visitor's answers, where the visitor goes
 * next, and what reaches the page (never where the answers go).
 */

const QUESTIONS: FormField[] = [
  { label: 'Your name', required: true, key: 'name' },
  { label: 'Email', type: 'email', required: true, key: 'email' },
  { label: 'Phone', type: 'phone' },
  {
    label: 'What do you need?',
    type: 'choice',
    required: true,
    options: [{ label: 'A website' }, { label: 'A shop' }],
  },
  {
    label: 'When suits you?',
    type: 'choices',
    required: true,
    key: 'a1',
    options: [
      { label: 'Monday', group: 'Weekdays' },
      { label: 'Tuesday', group: 'Weekdays' },
      { label: 'Saturday', group: 'Weekend' },
    ],
  },
  { label: 'Anything else?', type: 'longText', help: 'Links are fine.' },
];

const html = (props: Record<string, unknown>) =>
  renderToStaticMarkup(
    createElement(FormSection, {
      fields: QUESTIONS,
      ...props,
    } as Parameters<typeof FormSection>[0])
  );

/** Each input or textarea tag in the HTML whose name is `name`. */
const tags = (page: string, name: string) =>
  (page.match(/<(input|textarea)\b[^>]*>/g) ?? []).filter((tag) =>
    tag.includes(`name="${name}"`)
  );

test('questions are cleaned: blank ones and empty picks are left out', () => {
  const shown = cleanFormFields([
    { label: '  ' },
    { label: 'Pick', type: 'choice', options: [{ label: ' ' }] },
    { label: 'Name', type: 'nonsense', key: 'bad key!' },
    {
      label: 'Days',
      type: 'choices',
      options: [
        { label: 'Mon', group: 'Week' },
        { label: 'Sat', group: 'Weekend' },
        { label: 'Tue', group: 'Week' },
        { label: 'Mon' },
      ],
    },
    'junk',
  ]);
  expect(shown.map((field) => [field.name, field.type])).toEqual([
    ['q2', 'text'],
    ['q3', 'choices'],
  ]);
  expect(shown[0].key).toBeUndefined();
  expect(
    shown[1].groups.map((group) => [
      group.group,
      group.options.map((option) => option.label),
    ])
  ).toEqual([
    ['Week', ['Mon', 'Tue']],
    ['Weekend', ['Sat']],
  ]);
  expect(cleanFormFields(null)).toEqual([]);
  expect(cleanFormFields({ label: 'x' })).toEqual([]);
  expect(formCollects([])).toBe(false);
  expect(formCollects(QUESTIONS)).toBe(true);
});

test('the server takes good answers, in order, ready to send', () => {
  const sent = new FormData();
  sent.set('q0', '  Ada ');
  sent.set('q1', 'Ada@Example.COM');
  sent.set('q2', '+44 7700 900123');
  sent.set('q3', 'A shop');
  sent.append('q4', 'Monday');
  sent.append('q4', 'Saturday');
  sent.set('q5', '');
  sent.set('website', '');
  const { answers, problems, trapped } = checkFormAnswers(QUESTIONS, sent);
  expect(problems).toEqual({});
  expect(trapped).toBe(false);
  expect(answers).toEqual([
    { label: 'Your name', type: 'text', key: 'name', value: 'Ada' },
    { label: 'Email', type: 'email', key: 'email', value: 'Ada@example.com' },
    { label: 'Phone', type: 'phone', value: '+44 7700 900123' },
    { label: 'What do you need?', type: 'choice', value: 'A shop' },
    {
      label: 'When suits you?',
      type: 'choices',
      key: 'a1',
      value: ['Monday', 'Saturday'],
    },
  ]);
});

test('the server names what is wrong, whatever the browser checked', () => {
  const { problems, answers } = checkFormAnswers(QUESTIONS, {
    q0: '',
    q1: 'not an email',
    q2: 'call me',
    q3: ['A website', 'A shop'],
    q4: 'Sunday',
    q5: 'x'.repeat(5001),
  });
  expect(problems).toEqual({
    q0: 'missing',
    q1: 'email',
    q2: 'phone',
    q3: 'choice',
    q4: 'choice',
    q5: 'too-long',
  });
  expect(answers).toEqual([]);
  // A pick-any question the browser can't require is checked here.
  expect(checkFormAnswers(QUESTIONS, {}).problems.q4).toBe('missing');
  // The bots' box.
  expect(checkFormAnswers(QUESTIONS, { website: 'spam.example' }).trapped).toBe(
    true
  );
  expect(cleanFormPhone('07700 900123')).toBe('07700 900123');
  expect(cleanFormPhone('12345')).toBeNull();
  expect(cleanFormPhone('+1 (555) 123-4567')).toBe('+1 (555) 123-4567');
});

test('the next link gets answers with a key only when asked', () => {
  const { answers } = checkFormAnswers(QUESTIONS, {
    q0: 'Ada Lovelace',
    q1: 'ada@example.com',
    q2: '+44 7700 900123',
    q3: 'A shop',
    q4: ['Monday', 'Tuesday'],
  });
  const booking = 'https://cal.example/ada/intro?theme=light';
  expect(formNextHref(booking, answers)).toBe(booking);
  const passed = new URL(formNextHref(booking, answers, true) ?? '');
  expect(passed.searchParams.get('theme')).toBe('light');
  expect(passed.searchParams.get('name')).toBe('Ada Lovelace');
  expect(passed.searchParams.get('email')).toBe('ada@example.com');
  expect(passed.searchParams.get('a1')).toBe('Monday, Tuesday');
  // The phone has no key, so it stays here.
  expect(passed.search).not.toContain('7700');
  expect(formNextHref('#thanks', answers, true)).toBe('#thanks');
  expect(formNextHref('javascript:alert(1)', answers, true)).toBeNull();
  expect(formNextHref(undefined, answers, true)).toBeNull();
});

test('answers go by email unless turned off, and to https webhooks only', () => {
  expect(cleanFormSendTo(undefined)).toEqual({ email: true });
  expect(cleanFormSendTo({ email: false })).toEqual({ email: false });
  expect(cleanFormSendTo({ webhook: 'http://hooks.example/a' })).toEqual({
    email: true,
  });
  expect(cleanFormSendTo({ webhook: ' https://hooks.example/a ' })).toEqual({
    email: true,
    webhook: 'https://hooks.example/a',
  });
});

test('each question is a labelled field the browser can check', () => {
  const page = html({ action: '/form/abc' });
  expect(page).toContain('data-block="form-section"');
  expect(page).toContain('method="post"');
  expect(tags(page, 'q0')[0]).toContain('required');
  expect(tags(page, 'q1')[0]).toContain('type="email"');
  expect(tags(page, 'q2')[0]).toContain('type="tel"');
  expect(tags(page, 'q5')[0]).toMatch(/^<textarea/);
  // Radio buttons can be required by the browser; tick boxes can't.
  expect(tags(page, 'q3').every((tag) => tag.includes('required'))).toBe(true);
  expect(tags(page, 'q4').some((tag) => tag.includes('required'))).toBe(false);
  // Option groups are fieldsets named by the group.
  expect(page).toContain('>Weekdays</legend>');
  expect(page).toContain('>Weekend</legend>');
  // "Required" beside the required questions only.
  expect(page.match(/>Required</g)).toHaveLength(4);
  // A space, not only a margin, sets "Required" apart in the field's name,
  // so it isn't read as "Your nameRequired" (ui#297).
  expect(page).toMatch(/>Your name<\/span> <span[^>]*><span[^>]*>Required</);
  expect(page).toContain('name="website"');
});

test('the server’s problems and the visitor’s answers show again', () => {
  const page = html({
    values: { q0: 'Ada', q3: 'A shop', q4: ['Saturday'] },
    problems: { q1: 'email', q4: 'missing' },
    status: 'error',
  });
  expect(tags(page, 'q0')[0]).toContain('value="Ada"');
  const shop = tags(page, 'q3').find((tag) => tag.includes('value="A shop"'));
  expect(shop).toContain('checked');
  const saturday = tags(page, 'q4').find((tag) => tag.includes('Saturday'));
  expect(saturday).toContain('checked');
  expect(tags(page, 'q1')[0]).toContain('aria-invalid="true"');
  expect(page).toContain('Enter an email address');
  expect(page).toContain('Answer this question.');
  expect(page).toContain('data-invalid=""');
});

test('where answers go and what opens next never reach the page', () => {
  const secret = 'https://hooks.example/abc-secret-123';
  const page = html({
    sendTo: { email: true, webhook: secret },
    next: 'https://cal.example/ada/intro',
    passAnswers: true,
  });
  expect(page).not.toContain('hooks.example');
  expect(page).not.toContain('cal.example');
  expect(page).not.toMatch(/sendto|passanswers|next=/i);
});

test('once sent, only the thank-you shows', () => {
  const page = html({ status: 'sent' });
  expect(page).not.toContain('<input');
  expect(page).toContain('Thanks, your answers are in.');
  expect(html({ status: 'sent', hideWhenSent: false })).toContain('<input');
});

test('no other block takes the form’s outlines', () => {
  const css = readFileSync('src/tokens.css', 'utf8');
  const start = css.indexOf('A form section (C7)');
  const rules = css.slice(start, css.indexOf('}', start));
  const selectors = rules.slice(rules.indexOf('*/') + 2, rules.indexOf('{'));
  for (const selector of selectors.split(/,\s*\n/)) {
    expect(selector.trim()).toMatch(/^\[data-block='form-section'\] /);
  }
});

test('half-width questions pair up, and a form without them draws as before', () => {
  const before = html({});
  expect(before).not.toContain('data-field-row');
  // Saying "full" out loud changes nothing either.
  const full = renderToStaticMarkup(
    createElement(FormSection, {
      fields: QUESTIONS.map((field) => ({ ...field, width: 'full' })),
    } as Parameters<typeof FormSection>[0])
  );
  expect(full).toBe(before);

  const fields: FormField[] = [
    { label: 'Your name', width: 'half' },
    { label: 'Email', type: 'email', width: 'half' },
    { label: 'Phone', type: 'phone', width: 'half' },
    { label: 'Anything else?', type: 'longText' },
  ];
  const shown = cleanFormFields(fields);
  expect(formRows(shown).map((row) => row.map((field) => field.label))).toEqual(
    [['Your name', 'Email'], ['Phone'], ['Anything else?']]
  );
  const page = renderToStaticMarkup(
    createElement(FormSection, { fields } as Parameters<typeof FormSection>[0])
  );
  expect(page.match(/data-field-row/g)).toHaveLength(1);
  // The pair keeps reading order: name, then email, then the lone phone.
  const order = ['Your name', 'Email', 'Phone'].map((label) =>
    page.indexOf(label)
  );
  expect(order).toEqual([...order].sort((a, b) => a - b));
});

test('the contact form marks each question required, read as its own word (ui#297)', () => {
  const html = renderToStaticMarkup(createElement(ContactForm, {}));
  // Name, email and message: each box is required and says so.
  expect(html.match(/ required=""/g)).toHaveLength(3);
  expect(html.match(/>Required</g)).toHaveLength(3);
  for (const name of ['Your name', 'Your email', 'Message']) {
    expect(html).toMatch(
      new RegExp(
        `>${name}</span> <span class="[^"]*"><span[^>]*>Required</span></span></label>`
      )
    );
  }
  // Email is an email box that the browser can fill.
  expect(html).toMatch(
    /type="email"[^>]*autoComplete="email"|autoComplete="email"[^>]*type="email"/i
  );
  // Without the name question, two.
  const noName = renderToStaticMarkup(
    createElement(ContactForm, { askName: false })
  );
  expect(noName.match(/>Required</g)).toHaveLength(2);
  // In German, the page's word.
  const de = renderToStaticMarkup(
    createElement(
      CreatorTheme,
      { theme: { language: 'de' }, words: WORDS_DE },
      createElement(ContactForm, {})
    )
  );
  expect(de.match(/>Pflichtfeld</g)).toHaveLength(3);
});
