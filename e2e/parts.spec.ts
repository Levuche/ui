import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import {
  BLOCK_PARTS,
  BOX_PARTS,
  LOOK_PARTS,
  NESTED_PARTS,
  PART_NAMES,
  blockParts,
  customStyleSheet,
  isPartName,
  part,
} from '../src';
import {
  BLOCKS,
  BLOCK_COMPONENT,
  appProps,
  sampleProps,
  withBuyLinks,
} from './setting-samples';

/*
 * Part names (ui#305): every meaningful part of a section carries a fixed
 * data-part, so custom styles reach it by name. The names are a public API:
 * creators' saved custom CSS uses them.
 */

/**
 * Each section with every setting filled, as HTML. A section that is a link
 * once it sells and a form without its product (a lead magnet) is drawn
 * both ways, since a creator's custom style may reach either.
 */
const SAMPLES = BLOCKS.map((block) => {
  const props = {
    ...appProps(block),
    ...withBuyLinks(block, sampleProps(block.settings, block.id)),
  };
  const draw = (p: Record<string, unknown>) =>
    renderToString(createElement(BLOCK_COMPONENT(block), p));
  const app = block.appOnly as readonly string[];
  const twoWays =
    app.includes('status') && app.includes('buyHref') && props.sell;
  return {
    id: block.id,
    html: twoWays
      ? draw(props) + draw({ ...props, sell: undefined })
      : draw(props),
  };
});

const drawn = (html: string) =>
  new Set([...html.matchAll(/data-part="([^"]*)"/g)].map((m) => m[1]));

test('every part drawn has a name from the list', () => {
  for (const { id, html } of SAMPLES) {
    for (const name of drawn(html)) {
      expect(isPartName(name), `${id} draws "${name}"`).toBe(true);
    }
  }
});

test('the registry lists exactly the parts each section draws', () => {
  expect(Object.keys(BLOCK_PARTS).sort()).toEqual(
    BLOCKS.map((block) => block.id).sort()
  );
  for (const { id, html } of SAMPLES) {
    const listed = [...BLOCK_PARTS[id]].sort();
    // A part drawn but not listed, or listed and no longer drawn: renaming
    // or dropping a part breaks creators' custom styles, so it fails here.
    expect([...drawn(html)].sort(), id).toEqual(listed);
    for (const name of LOOK_PARTS) expect(blockParts(id)).toContain(name);
  }
});

test('the names never change: they are a public API', () => {
  // Adding a name is fine (add it here too). Renaming or removing one needs
  // a migration of saved custom styles and a CHANGELOG note.
  expect(PART_NAMES).toEqual([
    'card',
    'link-row',
    'item',
    'sheet',
    'field',
    'title',
    'detail',
    'text',
    'label',
    'name',
    'value',
    'meta',
    'quote',
    'caption',
    'message',
    'picture',
    'icon',
    'row-icon-tile',
    'arrow-circle',
    'tag',
    'status',
    'button',
    'link',
    'button-icon',
    'input',
    'price',
    'media',
  ]);
  expect(part('title')).toEqual({ 'data-part': 'title' });
  expect(part(null)).toEqual({});
});

test('every part a creator sets in place has its own name', async ({
  page,
}) => {
  await page.setContent(
    SAMPLES.map(
      ({ id, html }) => `<section data-sample="${id}">${html}</section>`
    ).join('')
  );
  const problems = await page.evaluate(
    ([boxes, nested]) => {
      const found: string[] = [];
      for (const sample of document.querySelectorAll('[data-sample]')) {
        const id = sample.getAttribute('data-sample');
        // Words, longer text and pictures: the part itself, or the named
        // part around it, which mustn't be a box (a card, a row, a field).
        for (const el of sample.querySelectorAll('[data-edit]')) {
          const kind = el.getAttribute('data-edit-kind');
          if (kind === 'setting' || el.closest('.sr-only')) continue;
          const named = el.closest('[data-part],[data-sample]');
          const name = named?.getAttribute('data-part');
          if (
            !name ||
            (kind !== 'link' && named !== el && boxes.includes(name))
          ) {
            found.push(`${id}: ${el.getAttribute('data-edit')} has no name`);
          }
        }
        // A named part inside another that isn't a box only where that
        // makes sense (a button's arrow, a picture in a link).
        for (const el of sample.querySelectorAll('[data-part]')) {
          if (el.closest('.sr-only')) continue;
          const up = el.parentElement?.closest('[data-part]');
          if (!up || !sample.contains(up)) continue;
          const pair = `${up.getAttribute('data-part')}>${el.getAttribute('data-part')}`;
          if (
            !boxes.includes(up.getAttribute('data-part')!) &&
            !nested.includes(pair)
          )
            found.push(`${id}: ${pair}`);
        }
      }
      return found;
    },
    [[...BOX_PARTS] as string[], [...NESTED_PARTS]] as const
  );
  expect(problems).toEqual([]);
});

test('a custom style reaches a part by its name', () => {
  const sheet = customStyleSheet(undefined, [
    '[data-part=\'title\'] { letter-spacing: -0.02em }\n& [data-part="row-icon-tile"] { border-radius: 12px }',
  ]);
  expect(sheet).toContain("[data-part='title']");
  expect(sheet).toContain('letter-spacing:-0.02em');
  expect(sheet).toContain('row-icon-tile');
  expect(sheet).toMatch(/\[data-section-style="k[0-9a-z]+"\]/);
});

test('the names only add hooks: nothing is drawn from them', () => {
  // A page looks exactly as before: no built-in style reads data-part,
  // except a section's own text styles (ui#466), which apply only under
  // the data-text-style words a creator's own setting writes.
  const tokens = readFileSync(
    new URL('../src/tokens.css', import.meta.url),
    'utf8'
  )
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ');
  const selectors = tokens
    .split('}')
    .map((rule) => rule.slice(0, rule.indexOf('{')))
    .filter((selector) => selector.includes('data-part'));
  expect(selectors.length).toBeGreaterThan(0);
  for (const selector of selectors)
    expect(selector, selector).toContain('[data-text-style~=');
});
