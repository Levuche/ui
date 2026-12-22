import { expect, test } from '@playwright/test';
import {
  catalogueChoicesWith,
  catalogueFamily,
  catalogueFontFaceCss,
  cleanTextStyle,
  sectionTextStyleProps,
  TEXT_STYLE_FIELDS,
  textStyleCss,
  typeScaleCss,
} from '../src';

/*
 * Font width and OpenType features in text styles (ui#472,
 * Levuche/app#1152): a free font that keeps its width axis draws any width
 * in its range, and a text style can pick a width, a way of drawing
 * numbers, small capitals and ligatures, each offered only for a free font
 * that has it.
 */

test('a file that keeps its width axis says its range in its rule', () => {
  const archivo = catalogueFamily('archivo')!;
  expect(archivo.axes?.map((axis) => axis.tag)).toEqual(['wdth']);
  const css = catalogueFontFaceCss(['archivo']);
  expect(css).toContain('font-stretch:62% 125%;');
  // A family without a width axis writes its rules as before.
  expect(catalogueFontFaceCss(['lato'])).not.toContain('font-stretch');
});

test('width and features are offered only for free fonts that have them', () => {
  const wide = catalogueChoicesWith({ axis: 'wdth' });
  expect(wide).toContain('g:archivo');
  expect(wide).toContain('g:roboto');
  expect(wide).not.toContain('g:lato');
  const smallCaps = catalogueChoicesWith({ features: ['smcp'] });
  expect(smallCaps.length).toBeGreaterThan(5);
  for (const choice of smallCaps)
    expect(catalogueFamily(choice.slice(2))?.features).toContain('smcp');
  const field = (name: string) =>
    TEXT_STYLE_FIELDS.find((one) => one.name === name) as {
      when?: { field: string; is?: readonly string[] };
    };
  expect(field('width').when).toEqual({ field: 'family', is: wide });
  expect(field('smallCaps').when?.is).toEqual(smallCaps);
  expect(field('numbers').when?.field).toBe('family');
  expect(field('ligatures').when?.field).toBe('family');
});

test('a text style keeps a width and features, and draws them', () => {
  expect(
    cleanTextStyle({
      family: 'g:archivo',
      width: 87.53,
      numbers: 'tabular',
      smallCaps: true,
      ligatures: 'fancy',
    })
  ).toEqual({
    family: 'g:archivo',
    width: 87.5,
    numbers: 'tabular',
    smallCaps: true,
    ligatures: 'fancy',
  });
  // Out of range is held to the range; unknown choices are dropped.
  expect(cleanTextStyle({ width: 400 })).toEqual({ width: 150 });
  expect(cleanTextStyle({ numbers: 'roman', ligatures: 'all' })).toBeNull();
  expect(
    textStyleCss({
      width: 75,
      numbers: 'oldstyle',
      smallCaps: false,
      ligatures: 'none',
    })
  ).toEqual({
    fontStretch: '75%',
    fontVariantNumeric: 'oldstyle-nums',
    fontVariantCaps: 'normal',
    fontVariantLigatures: 'none',
  });
  expect(textStyleCss({ ligatures: 'fancy' })).toEqual({
    fontVariantLigatures: 'common-ligatures discretionary-ligatures',
  });
});

test('the page’s styles and a section’s own draw the width and features', () => {
  const sheet = typeScaleCss({
    title: { family: 'g:archivo', width: 112.5, smallCaps: true },
  });
  expect(sheet).toContain('font-stretch:112.5%');
  expect(sheet).toContain('font-variant-caps:small-caps');
  const own = sectionTextStyleProps({
    price: { numbers: 'tabular', ligatures: 'none', width: 90 },
  });
  expect(own.style).toEqual({
    '--ts-price-width': '90%',
    '--ts-price-numbers': 'tabular-nums',
    '--ts-price-ligatures': 'none',
  });
  expect(own['data-text-style']).toBe(
    'price-width price-numbers price-ligatures'
  );
  // A style without them writes exactly what it did.
  expect(
    sectionTextStyleProps({ price: { size: 18 } })['data-text-style']
  ).toBe('price-size');
});
