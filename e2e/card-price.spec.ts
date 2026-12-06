import { expect, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import {
  CARD_PRICE_SETTING,
  CARD_PRICE_SIZES,
  cleanCardPrice,
  settingsToJsonSchema,
  type CardPrice,
} from '../src';
import {
  BLOCKS,
  BLOCK_COMPONENT,
  appProps,
  sampleProps,
  withBuyLinks,
} from './setting-samples';

/* A price on any card (C5): old price, saving, one-time or repeating. No browser. */

/** The cards that take the shared price group. */
const CARDS = ['action-card', 'featured-link', 'link-card', 'text-block'];

const block = (id: string) => {
  const found = BLOCKS.find((b) => b.id === id);
  if (!found) throw new Error(`No block ${id}`);
  return found;
};

/** A card's HTML with its sample settings, and `price` as given. */
function render(id: string, price?: unknown, extra: object = {}) {
  const info = block(id);
  const props: Record<string, unknown> = {
    ...appProps(info),
    ...withBuyLinks(info, sampleProps(info.settings, info.id)),
    ...extra,
  };
  delete props.price;
  // A card that sells shows its product's price, never a typed one.
  delete props.sell;
  if (price !== undefined) props.price = price;
  return renderToString(createElement(BLOCK_COMPONENT(info), props));
}

/** The HTML without React's marks between text pieces. */
const plain = (html: string) => html.replaceAll('<!-- -->', '');

/** Whether any link holds another link, which HTML doesn't allow. */
function linkInLink(html: string) {
  let depth = 0;
  for (const tag of html.matchAll(/<(\/?)a[\s>]/g)) {
    depth += tag[1] ? -1 : 1;
    if (depth > 1) return true;
  }
  return false;
}

const BUNDLE: CardPrice = { value: '$49', was: '$181' };

test('the cards named take the shared price group, and only those', () => {
  for (const info of BLOCKS) {
    const takes = info.settings.some((field) => field === CARD_PRICE_SETTING);
    expect(takes, info.id).toBe(CARDS.includes(info.id));
  }
});

test('a card with no price draws exactly as before', () => {
  for (const id of CARDS) {
    const before = render(id);
    expect(before, id).not.toContain('data-card-price');
    for (const none of [
      null,
      '$49',
      42,
      [],
      [BUNDLE],
      {},
      { value: '' },
      { value: '   ' },
      { value: 49 },
      { was: '$181', period: 'month', note: 'bundle' },
    ]) {
      expect(render(id, none), `${id} ${JSON.stringify(none)}`).toBe(before);
    }
  }
});

test('every card shows the price, the old price struck through and the saving worked out', () => {
  for (const id of CARDS) {
    const html = plain(render(id, BUNDLE));
    expect(html, id).toContain('data-card-price=""');
    expect(html, id).toMatch(
      /<s [^>]*><span class="sr-only">Was <\/span><span data-edit="price.was"[^>]*>\$181<\/span><\/s>/
    );
    expect(html, id).toContain('data-edit="price.value"');
    expect(html, id).toContain('>$49</span>');
    // Worked out from the two prices, in the page's own words.
    expect(html, id).toContain('>Save $132</span>');
    expect(html, id).toContain('data-edit="price.saveLabel"');
    expect(linkInLink(html), `${id}: a link inside a link`).toBe(false);
  }
});

test('with no period the price is paid once, and a period repeats it', () => {
  for (const id of CARDS) {
    const once = plain(render(id, { value: '$12' }));
    expect(once, id).not.toContain('/ ');
    expect(once, id).not.toContain('price.period');
    // A cleared period is no period (B1): nothing is filled in.
    for (const period of ['', '   ', null]) {
      expect(render(id, { value: '$12', period }), id).toBe(
        render(id, { value: '$12' })
      );
    }
    const monthly = plain(render(id, { value: '$12', period: 'month' }));
    expect(monthly, id).toMatch(
      /\/ <span data-edit="price.period"[^>]*>month<\/span>/
    );
    // A typed slash isn't doubled (ui#164), and a lone slash is no period.
    for (const typed of ['/month', ' / month']) {
      expect(plain(render(id, { value: '$12', period: typed })), id).toBe(
        monthly
      );
    }
    expect(render(id, { value: '$12', period: '/' }), id).toBe(
      render(id, { value: '$12' })
    );
    const note = plain(render(id, { value: '$29', note: 'one-time' }));
    expect(note, id).toMatch(
      /<span data-edit="price.note"[^>]*>one-time<\/span>/
    );
  }
});

test('the saving line is a template, and an empty one hides it', () => {
  const percent = plain(
    render('link-card', { ...BUNDLE, saveLabel: '{percent}% off' })
  );
  expect(percent).toContain('>73% off</span>');
  const words = plain(
    render('link-card', { ...BUNDLE, saveLabel: 'Best value' })
  );
  expect(words).toContain('>Best value</span>');
  for (const saveLabel of ['', null]) {
    const hidden = plain(render('link-card', { ...BUNDLE, saveLabel }));
    expect(hidden).not.toContain('price.saveLabel');
    expect(hidden).toContain('>$181</span>');
  }
  // Prices that can't be compared never show a wrong amount.
  const free = plain(render('link-card', { value: 'Free', was: '$20' }));
  expect(free).not.toContain('Save');
});

test('the price sits under the words, inside a link card’s or featured link’s link', () => {
  for (const id of ['link-card', 'featured-link']) {
    const html = render(id, BUNDLE, { actions: [] });
    const link = html.slice(html.indexOf('<a '), html.indexOf('</a>'));
    expect(link, id).toContain('data-card-price');
    // Inside a link, so spans only.
    expect(link, id).not.toMatch(/<(div|p)[\s>]/);
    expect(html.indexOf('data-card-price'), id).toBeGreaterThan(
      html.indexOf('data-edit="title"')
    );
  }
  // A text block's price comes after its words, before its buttons.
  const text = render('text-block', BUNDLE);
  expect(text.indexOf('data-card-price')).toBeGreaterThan(
    text.indexOf('data-edit="text"')
  );
  expect(text.indexOf('data-card-price')).toBeLessThan(
    text.indexOf('data-edit="actions.0.label"')
  );
});

test('an action card that sells shows no typed price', () => {
  const info = block('action-card');
  const props = {
    ...appProps(info),
    ...withBuyLinks(info, sampleProps(info.settings, info.id)),
    price: BUNDLE,
  };
  const html = renderToString(createElement(BLOCK_COMPONENT(info), props));
  expect(html).not.toContain('data-card-price');
});

test('each size draws the price at its own size', () => {
  const sizes = CARD_PRICE_SIZES.map((size) =>
    render('text-block', { ...BUNDLE, size })
  );
  expect(sizes[0]).toContain(
    'font-bold whitespace-nowrap tabular-nums text-sm'
  );
  expect(sizes[1]).toContain(
    'font-bold whitespace-nowrap tabular-nums text-base'
  );
  expect(sizes[2]).toContain(
    'font-bold whitespace-nowrap tabular-nums text-2xl'
  );
  // Left out, or a size it doesn't know, is medium.
  expect(render('text-block', BUNDLE)).toBe(sizes[1]);
  expect(render('text-block', { ...BUNDLE, size: 'xl' })).toBe(sizes[1]);
});

test('words that look like code are shown as words', () => {
  const html = render('link-card', {
    value: '<script>alert(1)</script>',
    note: '<img src=x onerror=alert(1)>',
  });
  expect(html).not.toContain('<script>');
  expect(html).not.toContain('<img src=x');
  expect(html).toContain('&lt;script&gt;');
});

test('cleanCardPrice keeps only what a price setting holds', () => {
  expect(cleanCardPrice(undefined)).toBeNull();
  expect(cleanCardPrice({ value: ' $49 ', was: ' ', period: '' })).toEqual({
    value: '$49',
    size: 'md',
  });
  expect(
    cleanCardPrice({
      value: '$12',
      was: '$20',
      saveLabel: null,
      period: 'month',
      note: 'billed yearly',
      size: 'lg',
      extra: 'dropped',
    })
  ).toEqual({
    value: '$12',
    was: '$20',
    saveLabel: null,
    period: 'month',
    note: 'billed yearly',
    size: 'lg',
  });
});

test('agents are told the same group, in plain JSON Schema', () => {
  for (const id of CARDS) {
    const schema = settingsToJsonSchema(block(id).settings);
    const price = schema.properties?.price;
    expect(price?.type, id).toBe('object');
    expect(price?.additionalProperties, id).toBe(false);
    expect(Object.keys(price?.properties ?? {}), id).toEqual([
      'value',
      'was',
      'saveLabel',
      'period',
      'note',
      'size',
    ]);
    expect(price?.properties?.size?.enum, id).toEqual([...CARD_PRICE_SIZES]);
    // The group is optional; once set, it needs a price.
    expect(schema.required ?? [], id).not.toContain('price');
    expect(price?.required, id).toEqual(['value']);
    // Editor hints never reach the schema.
    expect(JSON.stringify(price), id).not.toContain('"when"');
  }
});
