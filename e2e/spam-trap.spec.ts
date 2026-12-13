import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from '@playwright/test';
import { ContactForm, FORM_TRAP, FormSection, checkFormAnswers } from '../src';

/*
 * The box only bots fill (ui#294): a screen reader, the keyboard and a
 * password manager never meet it, but it is still in the page for a bot,
 * and a send with something in it is still dropped. No browser.
 */

const forms = {
  'form-section': renderToStaticMarkup(
    createElement(FormSection, {
      title: 'Start a project',
      fields: [{ label: 'Your name', required: true }],
    })
  ),
  'contact-form': renderToStaticMarkup(
    createElement(ContactForm, { title: 'Write to me' })
  ),
};

/** The trap's wrapper and everything in it. */
const trapOf = (html: string) =>
  html.match(/<div[^>]*data-spam-trap[^>]*>.*?<\/div>/)?.[0] ?? '';

for (const [id, html] of Object.entries(forms)) {
  test(`${id}: the trap is hidden from screen readers and the keyboard`, () => {
    const trap = trapOf(html);
    expect(trap, 'the trap is drawn').not.toBe('');
    const wrapper = trap.match(/^<div[^>]*>/)![0];
    expect(wrapper).toContain('aria-hidden="true"');
    expect(wrapper).toContain('inert');
    // Off screen, not `hidden` or display:none, so a bot still fills it.
    expect(wrapper).not.toMatch(/\shidden(=|\s|>)/);
    expect(wrapper).toContain('-start-[9999px]');
    const input = trap.match(/<input[^>]*>/)![0];
    expect(input).toContain(`name="${FORM_TRAP}"`);
    expect(input).toContain('tabindex="-1"');
    expect(input).toMatch(/autocomplete="off"/i);
    // Password managers leave it alone.
    expect(input).toContain('data-1p-ignore');
    expect(input).toContain('data-lpignore="true"');
    // It has no name a screen reader could read, and only one trap per form.
    expect(input).not.toContain('aria-label');
    expect(html.match(/data-spam-trap/g)).toHaveLength(1);
    expect(html.match(new RegExp(`name="${FORM_TRAP}"`, 'g'))).toHaveLength(1);
  });
}

test('a send with the trap filled is still dropped', () => {
  const fields = [{ label: 'Your name' }];
  const filledTrap = new FormData();
  filledTrap.set('q0', 'Ada');
  filledTrap.set(FORM_TRAP, 'https://spam.example');
  expect(checkFormAnswers(fields, filledTrap).trapped).toBe(true);
  const empty = new FormData();
  empty.set('q0', 'Ada');
  empty.set(FORM_TRAP, '');
  expect(checkFormAnswers(fields, empty).trapped).toBe(false);
});
