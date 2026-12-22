import { expect, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  catalogueFallbackFamily,
  catalogueFamily,
  catalogueFontFaceCss,
  catalogueFontPreloads,
  catalogueFontsIn,
  catalogueWeight,
  cleanCatalogueIds,
  CATALOGUE_CATEGORIES,
  catalogueFontKind,
  CreatorTheme,
  FONT_CATALOGUE,
  FONT_FALLBACKS,
  FONT_PAIRS,
  fontRefCss,
  HEADING_FONT_VAR,
  MAX_CATALOGUE_FONTS,
  parseFontRef,
  resolveFont,
  SITE_FONTS,
  siteThemeStyle,
  TEXT_FONT_VAR,
} from '../src';

/*
 * Font references and the free font catalogue (ui#463, Levuche/app#1135):
 * every kind of reference resolves, bad ones fall back, and font lists saved
 * before references draw exactly as before.
 */

test('the catalogue has the families and pairs the build job wrote', () => {
  expect(FONT_CATALOGUE.length).toBeGreaterThanOrEqual(50);
  const ids = new Set(FONT_CATALOGUE.map((family) => family.id));
  expect(ids.size).toBe(FONT_CATALOGUE.length);
  for (const family of FONT_CATALOGUE) {
    expect(family.faces.length).toBeGreaterThan(0);
    expect(family.scripts).toContain('latin');
    expect(family.family).toMatch(/^[A-Za-z0-9 ]+$/);
  }
  for (const pair of FONT_PAIRS) {
    expect(ids.has(pair.heading)).toBe(true);
    expect(ids.has(pair.text)).toBe(true);
  }
  // Hindi comes first after English: pairs made for Devanagari text.
  const hindi = FONT_PAIRS.filter((pair) => pair.script === 'devanagari');
  expect(hindi.length).toBeGreaterThanOrEqual(2);
  for (const pair of hindi) {
    expect(catalogueFamily(pair.text)?.scripts).toContain('devanagari');
  }
});

test('Gujarati, Bengali, Tamil, Arabic and Japanese have families and pairs', () => {
  for (const script of [
    'gujarati',
    'bengali',
    'tamil',
    'arabic',
    'japanese',
  ] as const) {
    const pairs = FONT_PAIRS.filter((pair) => pair.script === script);
    expect(pairs.length, script).toBeGreaterThanOrEqual(1);
    for (const pair of pairs) {
      expect(catalogueFamily(pair.heading)?.scripts).toContain(script);
      expect(catalogueFamily(pair.text)?.scripts).toContain(script);
    }
  }
});

test('Japanese comes in slices, each its own rule, and preloads stay Latin', () => {
  const jp = catalogueFamily('noto-sans-jp')!;
  const slices = jp.faces.filter((face) => face.script === 'japanese');
  expect(slices.length).toBeGreaterThan(100);
  const css = catalogueFontFaceCss(['noto-sans-jp']);
  // One rule per file, and the sized fallback: nothing is dropped.
  expect(css.split('\n').length).toBe(jp.faces.length + 1);
  for (const face of slices) expect(css).toContain(face.unicodeRange);
  // The first paint waits on one Latin file, not a slice.
  const [preload] = catalogueFontPreloads(['g:noto-sans-jp']);
  expect(preload!.href).toContain('-latin.');
});

test('every family is in a category and falls back to its kind', () => {
  for (const family of FONT_CATALOGUE) {
    expect(CATALOGUE_CATEGORIES).toContain(family.category);
  }
  // A monospace family waits on the device's monospace fonts, not sans.
  expect(catalogueFontKind(catalogueFamily('jetbrains-mono')!)).toBe('mono');
  expect(catalogueFontKind(catalogueFamily('caveat')!)).toBe('hand');
  expect(resolveFont('g:space-mono')).toBe(
    `'Space Mono', 'Space Mono Fallback', ${FONT_FALLBACKS.mono}`
  );
});

test('every kind of reference is read', () => {
  expect(parseFontRef('heading')).toEqual({ kind: 'heading' });
  expect(parseFontRef('text')).toEqual({ kind: 'text' });
  expect(parseFontRef('d:humanist')).toEqual({
    kind: 'device',
    id: 'humanist',
  });
  // A bare device id, as text styles saved it before references.
  expect(parseFontRef('humanist')).toEqual({ kind: 'device', id: 'humanist' });
  expect(parseFontRef('g:playfair-display')).toEqual({
    kind: 'catalogue',
    id: 'playfair-display',
  });
  expect(parseFontRef('u:f1a2b3')).toEqual({ kind: 'upload', id: 'f1a2b3' });
  for (const bad of [
    "'Sora', sans-serif",
    'g:',
    'g:Playfair Display',
    'g:../x',
    'x:inter',
    'u:a;b',
    '',
    7,
    null,
    undefined,
  ]) {
    expect(parseFontRef(bad), String(bad)).toBeUndefined();
  }
});

test('references resolve to font-family lists', () => {
  expect(resolveFont('heading')).toBe(HEADING_FONT_VAR);
  expect(resolveFont('text')).toBe(TEXT_FONT_VAR);
  const humanist = SITE_FONTS.find((font) => font.id === 'humanist')!;
  expect(resolveFont('d:humanist')).toBe(humanist.stack);
  expect(resolveFont('humanist')).toBe(humanist.stack);
  expect(resolveFont('g:playfair-display')).toBe(
    "'Playfair Display', 'Playfair Display Fallback', Georgia, 'Times New Roman', serif"
  );
  expect(resolveFont('g:inter')).toMatch(
    /^'Inter', 'Inter Fallback', system-ui/
  );
  expect(
    resolveFont('u:f1', {
      uploads: [{ id: 'f1', family: 'My Brand', kind: 'serif' }],
    })
  ).toBe("'My Brand', Georgia, 'Times New Roman', serif");
});

test('unknown or bad references fall back to the font around them', () => {
  expect(resolveFont('g:no-such-font')).toBeUndefined();
  expect(resolveFont('d:no-such-font')).toBeUndefined();
  expect(resolveFont('u:missing', { uploads: [] })).toBeUndefined();
  expect(resolveFont('u:f1')).toBeUndefined();
  // An upload whose family could end the name inside CSS is never used.
  expect(
    resolveFont('u:f1', { uploads: [{ id: 'f1', family: "x'; color: red" }] })
  ).toBeUndefined();
  expect(resolveFont('url(evil)')).toBeUndefined();
  expect(resolveFont("x'}body{color:red")).toBeUndefined();
  expect(resolveFont('')).toBeUndefined();
  expect(fontRefCss({ font: 'g:no-such-font', weight: 700 })).toEqual({
    fontWeight: 700,
  });
});

test('font lists saved before references read exactly as before', () => {
  const stack = "'Sora', sans-serif";
  expect(resolveFont(stack)).toBe(stack);
  // A theme's fonts without a prefix are set exactly as they were, even a
  // word that is also a device font's id.
  const style = siteThemeStyle({
    font: stack,
    headingFont: 'plain',
    displayFont: 'Georgia, serif',
  }) as Record<string, string>;
  expect(style['--site-font']).toBe(stack);
  expect(style['--site-heading-font']).toBe('plain');
  expect(style['--site-display-font']).toBe('Georgia, serif');
  expect(siteThemeStyle({}) as Record<string, string>).not.toHaveProperty(
    '--site-font'
  );
});

test('weight and style snap to what a catalogue family has', () => {
  const playfair = catalogueFamily('playfair-display')!;
  expect(playfair.variable).toBe(true);
  // A variable family draws any weight in its range, else the nearest end.
  expect(catalogueWeight(playfair, 650)).toBe(650);
  expect(catalogueWeight(playfair, 100)).toBe(400);
  const pacifico = catalogueFamily('pacifico')!;
  expect(pacifico.weights).toEqual([400]);
  expect(catalogueWeight(pacifico, 700)).toBe(400);
  expect(fontRefCss({ font: 'g:pacifico', weight: 700, italic: true })).toEqual(
    {
      fontFamily: resolveFont('g:pacifico'),
      fontWeight: 400,
    }
  );
  expect(
    fontRefCss({ font: 'g:playfair-display', weight: 700, italic: true })
  ).toEqual({
    fontFamily: resolveFont('g:playfair-display'),
    fontWeight: 700,
    fontStyle: 'italic',
  });
  // Device and page fonts keep the weight asked for; bad weights are dropped.
  expect(fontRefCss({ font: 'text', weight: 600 })).toEqual({
    fontFamily: TEXT_FONT_VAR,
    fontWeight: 600,
  });
  expect(fontRefCss({ font: 'text', weight: 'bold' })).toEqual({
    fontFamily: TEXT_FONT_VAR,
  });
});

test('a page draws @font-face rules only for the families it uses', () => {
  expect(
    catalogueFontsIn(['g:inter', 'text', 'g:inter', 'g:nope', 'g:hind'])
  ).toEqual(['inter', 'hind']);
  expect(cleanCatalogueIds(['inter', 'nope', 'inter', 5])).toEqual(['inter']);
  expect(
    cleanCatalogueIds(FONT_CATALOGUE.map((family) => family.id))
  ).toHaveLength(MAX_CATALOGUE_FONTS);

  const css = catalogueFontFaceCss(['hind']);
  const hind = catalogueFamily('hind')!;
  // One rule per file, and one for the sized device font it waits on.
  expect(css.split('\n')).toHaveLength(hind.faces.length + 1);
  expect(css).toContain('font-family:"Hind"');
  expect(css).toContain(
    'src:url("https://fonts.levuche.page/hind/hind-normal-400-latin.'
  );
  expect(css).toContain('font-display:swap');
  expect(css).toMatch(/unicode-range:U\+0900-097F/);
  expect(catalogueFontFaceCss([])).toBe('');
  expect(catalogueFontFaceCss(['nope'])).toBe('');
  // Only a plain https origin is used.
  expect(catalogueFontFaceCss(['hind'], 'javascript:alert(1)')).toBe('');
  expect(catalogueFontFaceCss(['hind'], 'https://x.test/a")')).toBe('');
});

test('words wait in a device font sized like the family (app#1139)', () => {
  // Every family was measured, and each measurement is sane.
  for (const family of FONT_CATALOGUE) {
    expect(catalogueFallbackFamily(family)).toBe(`${family.family} Fallback`);
    const fallback = family.fallback!;
    expect(fallback.local).toBe(
      family.category === 'serif'
        ? 'Times New Roman'
        : family.category === 'mono'
          ? 'Courier New'
          : 'Arial'
    );
    expect(fallback.sizeAdjust).toBeGreaterThan(40);
    expect(fallback.sizeAdjust).toBeLessThan(200);
  }
  const inter = catalogueFamily('inter')!;
  const css = catalogueFontFaceCss(['inter']);
  expect(css).toContain(
    `@font-face{font-family:"Inter Fallback";src:local("Arial");size-adjust:${inter.fallback!.sizeAdjust}%;`
  );
  expect(css).toMatch(
    /ascent-override:[\d.]+%;descent-override:[\d.]+%;line-gap-override:[\d.]+%\}/
  );
  // A family with no measurements, or bad ones, waits as before.
  const unmeasured = { ...inter, fallback: undefined };
  expect(catalogueFallbackFamily(unmeasured)).toBeUndefined();
  const odd = {
    ...inter,
    fallback: { ...inter.fallback!, local: 'Comic Sans' as 'Arial' },
  };
  expect(catalogueFallbackFamily(odd)).toBeUndefined();
  const huge = {
    ...inter,
    fallback: { ...inter.fallback!, sizeAdjust: Number.POSITIVE_INFINITY },
  };
  expect(catalogueFallbackFamily(huge)).toBeUndefined();
});

test('a page starts loading its words and heading fonts at once (app#1139)', () => {
  const preloads = catalogueFontPreloads(['g:inter', 'g:playfair-display']);
  expect(preloads).toHaveLength(2);
  expect(preloads[0]!.href).toMatch(
    /^https:\/\/fonts\.levuche\.page\/inter\/inter-normal-[\d-]+-latin\.[0-9a-f]+\.woff2$/
  );
  expect(preloads[1]!.href).toContain(
    '/playfair-display/playfair-display-normal-'
  );
  expect(preloads.every((one) => one.type === 'font/woff2')).toBe(true);
  // A family of single weights starts its regular file, not the lightest.
  expect(catalogueFontPreloads(['g:lato'])[0]!.href).toContain(
    '/lato/lato-normal-400-latin.'
  );
  // The same family twice is one file; device fonts and lists load nothing.
  expect(catalogueFontPreloads(['g:inter', 'g:inter'])).toHaveLength(1);
  expect(
    catalogueFontPreloads([
      'd:humanist',
      "'Sora', sans-serif",
      undefined,
      'g:nope',
    ])
  ).toEqual([]);
  expect(catalogueFontPreloads(['g:inter'], 'javascript:alert(1)')).toEqual([]);
});

test('a theme loads the catalogue fonts it names or lists', () => {
  const html = renderToStaticMarkup(
    createElement(
      CreatorTheme,
      {
        theme: {
          font: 'g:inter',
          headingFont: 'g:playfair-display',
          catalogueFonts: ['hind'],
        },
      },
      'Hi'
    )
  );
  expect(html).toContain('--site-font:&#x27;Inter&#x27;');
  expect(html).toContain('data-site-fonts');
  expect(html).toContain('font-family:"Inter"');
  expect(html).toContain('font-family:"Playfair Display"');
  expect(html).toContain('font-family:"Hind"');
  expect(html).toContain('font-family:"Hind Fallback"');
  // A theme with no catalogue fonts draws no font rules, as before.
  const plain = renderToStaticMarkup(
    createElement(CreatorTheme, { theme: { font: "'Sora', sans-serif" } }, 'Hi')
  );
  expect(plain).not.toContain('data-site-fonts');
});
