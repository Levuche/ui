import { expect, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  CreatorTheme,
  FeaturedPack,
  MOST_OPTION_VALUES,
  OPTION_VALUE,
  PackGrid,
  cleanProductImages,
  cleanProductOptions,
  cleanSellRef,
  fewLeft,
  readSell,
  sellJson,
  type ItemSell,
  type ProductImage,
} from '../src';
import { noScriptProblems } from '../src/system/no-script';
import { WORDS_DE } from '../src/system/words/de';

/*
 * A shipped product's pictures, options, stock and shipping (ui#205), and
 * the options a buy carries in its `sell` (ItemSell.optionValues). Drawn to
 * a string, as a live page is.
 */

const ITEM: ItemSell = { itemId: 'tee', variantId: 'tee_m', priceId: 'p_1' };
const PICTURES: ProductImage[] = [
  { src: 'https://example.com/front.jpg', alt: 'The shirt from the front' },
  { src: 'https://example.com/back.jpg', alt: 'The shirt from the back' },
  { src: 'https://example.com/close.jpg', alt: '' },
];
const SIZES = { name: 'Size', values: ['S', 'M', 'L', 'XL'] };
const COLOURS = { name: 'Colour', values: ['Navy', 'Sand'] };

const featured = (props: Record<string, unknown> = {}) =>
  renderToStaticMarkup(
    createElement(FeaturedPack, {
      title: 'Studio tee',
      price: '$[PRICE]',
      sell: ITEM,
      buyHref: '/buy/featured',
      ...props,
    })
  );

test('several pictures are a row that snaps, with no links and no script', () => {
  const html = featured({ images: PICTURES });
  expect(html).toContain('data-product-gallery="3"');
  expect(html).toContain('aria-label="Pictures of Studio tee"');
  expect(html).toContain('tabindex="0"');
  expect(html).toContain('snap-x');
  expect(html).toContain('alt="The shirt from the back"');
  const gallery = html.slice(
    html.indexOf('data-product-gallery'),
    html.indexOf('</div>', html.indexOf('data-product-gallery'))
  );
  expect(gallery).not.toContain('<a ');
  expect(gallery.match(/<img /g)).toHaveLength(3);
  expect(noScriptProblems(html)).toEqual([]);
});

test('one picture from the app takes the typed picture’s place', () => {
  const html = featured({
    image: 'https://example.com/typed.jpg',
    images: [PICTURES[0]],
  });
  expect(html).not.toContain('data-product-gallery');
  expect(html).toContain('front.jpg');
  expect(html).not.toContain('typed.jpg');
  expect(html).toContain('alt="The shirt from the front"');
});

test('no pictures from the app keeps the typed picture as before', () => {
  const html = featured({ image: 'https://example.com/typed.jpg' });
  expect(html).toContain('typed.jpg');
  expect(html).not.toContain('data-product-gallery');
});

test('pictures are capped at six and empty ones dropped', () => {
  const many = Array.from({ length: 9 }, (_, i) => ({
    src: `https://example.com/${i}.jpg`,
    alt: `Picture ${i}`,
  }));
  expect(cleanProductImages(many)).toHaveLength(6);
  expect(
    cleanProductImages([{ src: '' }, PICTURES[0]] as ProductImage[])
  ).toHaveLength(1);
  expect(featured({ images: many })).toContain('data-product-gallery="6"');
});

test('options show as their name and values, as text', () => {
  const html = featured({ options: [SIZES, COLOURS] });
  expect(html).toContain('<dt class="text-site-text font-semibold">Size</dt>');
  expect(html).toMatch(/<dd[^>]*>S, M, L, XL<\/dd>/);
  expect(html).toMatch(/<dd[^>]*>Navy, Sand<\/dd>/);
  expect(noScriptProblems(html)).toEqual([]);
});

test('options with no name or no values are dropped, and capped at three', () => {
  expect(
    cleanProductOptions([
      { name: '', values: ['S'] },
      { name: 'Fit', values: ['', '  '] },
      SIZES,
      COLOURS,
      { name: 'Sleeve', values: ['Short'] },
      { name: 'Print', values: ['Front'] },
    ])
  ).toEqual([SIZES, COLOURS, { name: 'Sleeve', values: ['Short'] }]);
});

test('"Only {n} left" shows at or under the app’s line, and not above it', () => {
  expect(featured({ stockLeft: 3, lowStockAt: 5 })).toContain('Only 3 left');
  expect(featured({ stockLeft: 5, lowStockAt: 5 })).toContain('Only 5 left');
  expect(featured({ stockLeft: 6, lowStockAt: 5 })).not.toContain('left');
  expect(featured({ stockLeft: 3 })).not.toContain('data-few-left');
  expect(featured({ stockLeft: 0, lowStockAt: 5 })).not.toContain(
    'data-few-left'
  );
  expect(fewLeft(2.5, 5)).toBeUndefined();
  expect(fewLeft(1200, 2000)).toBe(1200);
  expect(featured({ stockLeft: 1200, lowStockAt: 2000 })).toContain(
    'Only 1,200 left'
  );
});

test('the shipping line is the app’s own words', () => {
  const html = featured({ shippingLine: 'Free shipping over $[AMOUNT]' });
  expect(html).toContain('data-shipping-line');
  expect(html).toContain('Free shipping over $[AMOUNT]');
});

test('"From {price}" when the price is the lowest of several', () => {
  const html = featured({ priceFrom: true });
  expect(html).toContain('data-price-from');
  expect(html).toMatch(/>From<\/span>/);
  expect(featured()).not.toContain('data-price-from');
  expect(
    featured({ priceFrom: true, productLabels: { from: '{price} and up' } })
  ).toMatch(/>and up<\/span>/);
});

test('a sold-out product still shows its facts, with no buy link', () => {
  const html = featured({
    sellState: 'sold_out',
    options: [SIZES],
    shippingLine: '+ shipping',
  });
  expect(html).toContain('Sold out');
  expect(html).not.toContain('href="/buy/featured"');
  expect(html).toContain('S, M, L, XL');
});

test('a product with none of the facts draws as it did before', () => {
  const before = featured();
  expect(before).not.toContain('data-product-facts');
  expect(before).not.toContain('data-product-gallery');
});

test('the grid shows each product’s first picture and its facts', () => {
  const html = renderToStaticMarkup(
    createElement(PackGrid, {
      packs: [
        {
          title: 'Studio tee',
          price: '$[PRICE]',
          image: 'https://example.com/typed.jpg',
          images: PICTURES,
          options: [SIZES],
          stockLeft: 2,
          lowStockAt: 3,
          shippingLine: '+ shipping',
          priceFrom: true,
          sell: ITEM,
          buyHref: '/buy/grid/tee',
        },
        { title: 'Sticker', price: '$[PRICE]' },
      ],
    })
  );
  expect(html).toContain('front.jpg');
  expect(html).not.toContain('back.jpg');
  expect(html).not.toContain('typed.jpg');
  expect(html).not.toContain('data-product-gallery');
  expect(html).toContain('Only 2 left');
  expect(html).toContain('+ shipping');
  expect(html).toContain('data-price-from');
  expect(html.match(/data-product-facts/g)).toHaveLength(1);
  expect(noScriptProblems(html)).toEqual([]);
});

test('the words follow the page language', () => {
  const html = renderToStaticMarkup(
    createElement(
      CreatorTheme,
      { theme: { language: 'de' }, words: WORDS_DE },
      createElement(FeaturedPack, {
        title: 'Studio-Shirt',
        price: '$[PRICE]',
        images: PICTURES,
        stockLeft: 2,
        lowStockAt: 3,
        priceFrom: true,
      })
    )
  );
  expect(html).toContain('Nur noch 2 verfügbar');
  expect(html).toContain('aria-label="Bilder von Studio-Shirt"');
  expect(html).toMatch(/>Ab<\/span>/);
});

test('a buy carries the chosen options and they round-trip', () => {
  const chosen = { ...ITEM, optionValues: { size: 'm', colour: 'navy' } };
  expect(cleanSellRef(chosen)).toEqual(chosen);
  expect(readSell(sellJson(chosen))).toEqual(chosen);
  const form = new FormData();
  form.set('sell', sellJson(chosen));
  expect(readSell(form)).toEqual(chosen);
  expect(OPTION_VALUE.test('XL_tall-2')).toBe(true);
  expect(MOST_OPTION_VALUES).toBe(3);
});

test('options a page can’t trust are dropped whole', () => {
  const bad = (optionValues: unknown) =>
    cleanSellRef({ ...ITEM, optionValues });
  // A bad key, a bad value, too many keys, a long value, not text, empty.
  expect(bad({ 'si ze': 'm' })).toEqual(ITEM);
  expect(bad({ size: 'm<script>' })).toEqual(ITEM);
  expect(
    bad({ size: 'm', colour: 'navy', fit: 'slim', sleeve: 'long' })
  ).toEqual(ITEM);
  expect(bad({ size: 'a'.repeat(17) })).toEqual(ITEM);
  expect(bad({ ['k'.repeat(17)]: 'm' })).toEqual(ITEM);
  expect(bad({ size: 2 })).toEqual(ITEM);
  expect(bad({})).toEqual(ITEM);
  expect(bad(['m'])).toEqual(ITEM);
  expect(bad('size=m')).toEqual(ITEM);
  expect(bad({ size: 'm', colour: '' })).toEqual(ITEM);
});
