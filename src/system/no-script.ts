/*
 * What on a drawn section would do nothing on a live page, which runs no
 * script (ui#149, app#254): a press that isn't a link with a real address,
 * and any control that waits for a script, frames another site or posts a
 * form somewhere a creator's page can't. Reads the HTML
 * renderToStaticMarkup writes (double-quoted attributes). The app's
 * `src/test/no-script.ts` is the same check; keep the two in step.
 */

import { playsInPage } from './embeds';

/** Elements that need a script, a frame or a form to do anything. */
const NEEDS_SCRIPT = [
  'button',
  'dialog',
  'form',
  'iframe',
  'script',
  'textarea',
  'input',
  'select',
  'object',
  'embed',
];

/** Addresses a link can go to with no script. */
const REAL_ADDRESS =
  /^(https?:\/\/\S+|mailto:\S+|tel:\S+|sms:\S+|\/(?!\/)\S*|#[\w-]+)$/i;

const NAME_START = /[a-zA-Z]/;
const NAME_REST = /[\w-]/;
const SPACE = /\s/;

type Tag = { at: number; tag: string; attributes: Map<string, string> };

/**
 * Every opening tag in `html`, in order, read one character at a time (no
 * pattern that could run slow on odd input). Attribute values are the
 * double-quoted ones renderToStaticMarkup writes; a name with no value
 * reads as "".
 */
function openingTags(html: string): Tag[] {
  const tags: Tag[] = [];
  let i = 0;
  while (i < html.length) {
    const at = html.indexOf('<', i);
    if (at < 0) break;
    i = at + 1;
    if (!NAME_START.test(html[i] ?? '')) continue;
    let end = i + 1;
    while (end < html.length && NAME_REST.test(html[end]!)) end += 1;
    const tag = html.slice(i, end).toLowerCase();
    const attributes = new Map<string, string>();
    i = end;
    while (i < html.length && html[i] !== '>') {
      if (SPACE.test(html[i]!) || html[i] === '/') {
        i += 1;
        continue;
      }
      let stop = i;
      while (
        stop < html.length &&
        !SPACE.test(html[stop]!) &&
        !'=>/"\''.includes(html[stop]!)
      )
        stop += 1;
      const name = html.slice(i, stop).toLowerCase();
      // A stray quote or "=": step over it.
      if (stop === i) {
        i += 1;
        continue;
      }
      i = stop;
      let value = '';
      if (html[i] === '=' && html[i + 1] === '"') {
        const close = html.indexOf('"', i + 2);
        if (close < 0) {
          i = html.length;
          break;
        }
        value = html.slice(i + 2, close);
        i = close + 1;
      }
      attributes.set(name, value);
    }
    tags.push({ at, tag, attributes });
  }
  return tags;
}

/**
 * A form a browser sends with no script: posted to an address on the same
 * site, as a form section posts to its own page (C7, `?form=<id>`), or a
 * GET form that opens one, as the buy page's zone list does (ui#194).
 */
const POSTS_HERE = (attributes: Map<string, string>) =>
  ['post', 'get', ''].includes(attributes.get('method')?.toLowerCase() ?? '') &&
  /^(\?|\/(?!\/))\S*$/.test(attributes.get('action')?.trim() ?? '');

/** What works inside such a form: its boxes, and a button that sends it. */
const SENDS_WITH_FORM = (tag: string, attributes: Map<string, string>) =>
  tag === 'textarea' ||
  tag === 'select' ||
  (tag === 'input' &&
    !['button', 'file', 'image', 'reset'].includes(
      attributes.get('type')?.toLowerCase() ?? 'text'
    )) ||
  (tag === 'button' && (attributes.get('type') ?? 'submit') === 'submit');

/** Where an <object> loads from, with the HTML's `&amp;` read back as `&`. */
const playerAddress = (attributes: Map<string, string>) =>
  attributes.get('type') === 'text/html'
    ? (attributes.get('data') ?? '').replaceAll('&amp;', '&')
    : '';

/** One line for each element that wouldn't work, in page order. */
export function noScriptProblems(html: string): string[] {
  const problems: string[] = [];
  // Where the form that posts here ends, while inside one.
  let formEnd = -1;
  for (const { at, tag, attributes } of openingTags(html)) {
    const action = attributes.get('data-action');
    const withAction = action ? ` data-action="${action}"` : '';
    if (at > formEnd) formEnd = -1;
    // Kept out of sight until a script shows it (a Copy button): a visitor
    // with no script never meets it.
    if (attributes.has('hidden')) continue;
    // A closed sale ("Sold out") is words on purpose, drawn like a button
    // that can't be pressed (SellButton).
    if (tag !== 'a' && attributes.has('data-sell-state')) continue;
    if (tag === 'form' && POSTS_HERE(attributes)) {
      const close = html.toLowerCase().indexOf('</form', at);
      formEnd = close < 0 ? html.length : close;
      continue;
    }
    if (formEnd >= 0 && SENDS_WITH_FORM(tag, attributes)) continue;
    // The summary of a <details> opens it with no script, however drawn.
    if (tag === 'summary') continue;
    // A tick box or radio that CSS alone reads, such as a moving strip's
    // pause or PricingTable's monthly and yearly switch (ui#199).
    if (
      tag === 'input' &&
      ['checkbox', 'radio'].includes(
        attributes.get('type')?.toLowerCase() ?? ''
      ) &&
      attributes.has('data-css-switch')
    )
      continue;
    // Another site's player the page itself holds (ui#364, ui#495): the
    // browser loads it with no script once it's drawn, in an open sheet or
    // an opened <details>. Only the fixed players, at their own addresses.
    if (tag === 'object' && playsInPage(playerAddress(attributes))) continue;
    // Sound or video plays with no script only on the browser's own player.
    if ((tag === 'video' || tag === 'audio') && !attributes.has('controls')) {
      problems.push(`a <${tag}> with no controls`);
      continue;
    }
    if (NEEDS_SCRIPT.includes(tag)) {
      problems.push(`a <${tag}${withAction}>`);
      continue;
    }
    if (tag === 'a') {
      const href = attributes.get('href')?.trim();
      if (!href) problems.push('a link with no address');
      else if (
        !REAL_ADDRESS.test(href) &&
        !(/^data:/i.test(href) && attributes.has('download'))
      )
        problems.push(`a link to “${href}”`);
      continue;
    }
    const role = attributes.get('role');
    if (role === 'button' || role === 'link')
      problems.push(`a <${tag} role="${role}">`);
    else if (action) problems.push(`a <${tag}${withAction}>`);
    // A label or a group of choices drawn round like a button isn't a press
    // of its own: what it holds is checked above.
    else if (
      tag !== 'label' &&
      tag !== 'fieldset' &&
      /(^|\s)rounded-site-button(\s|$)/.test(attributes.get('class') ?? '')
    )
      problems.push(`a button drawn as a <${tag}> with no link`);
  }
  return problems;
}
