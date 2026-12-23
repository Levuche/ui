import { expect, test, type Page } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  cleanFontFaces,
  CreatorTheme,
  firstFontFamily,
  fontFaceCss,
  fontPreloads,
  isSafeFontFamily,
  LinkCard,
  lookProps,
  MAX_FONT_FACES,
  MAX_FONT_FAMILIES,
  ownFontRefName,
  SITE_FONTS,
  SITE_LOOKS,
  SITE_TEXT_SIZES,
  siteFontStack,
  siteThemeAttributes,
  siteThemeStyle,
  textStyleCss,
  typeScaleCss,
  type SiteFontFace,
  type SiteTheme,
} from '../src';
import { isSafeFont } from '../src/system/typography';

/* Type on a page (C11): heading and body fonts, text size, uploaded fonts. */

const INTER: SiteFontFace[] = [
  {
    family: 'Inter Tight',
    src: 'https://app.levuche.com/fonts/a1.woff2',
    weight: 100,
    weightTo: 900,
  },
  { family: 'Inter', src: 'https://app.levuche.com/fonts/b2.woff2' },
  {
    family: 'Inter',
    src: 'https://app.levuche.com/fonts/c3.woff2',
    style: 'italic',
  },
];

/** The reference page's pair: Inter Tight headings over Inter. */
const REFERENCE: SiteTheme = {
  font: siteFontStack('Inter'),
  headingFont: siteFontStack('Inter Tight'),
  fonts: INTER,
  textSize: 'compact',
};

test('a theme without the new settings draws exactly as before', () => {
  // A look as saved before C11: one font, and a second for set-apart words.
  const before = SITE_LOOKS.bold.theme;
  const style = siteThemeStyle(before) as Record<string, string>;
  expect(style['--site-heading-font']).toBeUndefined();
  expect(siteThemeAttributes(before)).not.toHaveProperty('data-text-size');
  const html = renderToStaticMarkup(
    createElement(
      CreatorTheme,
      { theme: before },
      createElement(LinkCard, { href: 'https://example.com', title: 'Hi' })
    )
  );
  expect(html).not.toContain('<style');
  expect(html).not.toContain('--site-heading-font');
  expect(html).not.toContain('data-text-size');
  // `normal` is the size every page already has, so it writes nothing.
  expect(siteThemeAttributes({ textSize: 'normal' })).not.toHaveProperty(
    'data-text-size'
  );
  // A block without its own font writes no heading font either.
  expect(
    (lookProps('link-card').style as Record<string, string>)[
      '--site-heading-font'
    ]
  ).toBeUndefined();
});

test('headings and words take their own fonts, and a size', () => {
  const style = siteThemeStyle(REFERENCE) as Record<string, string>;
  expect(style['--site-font']).toBe(
    "'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
  );
  expect(style['--site-heading-font']).toBe(
    "'Inter Tight', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
  );
  expect(siteThemeAttributes(REFERENCE)).toMatchObject({
    'data-text-size': 'compact',
  });
  expect(siteThemeAttributes({ textSize: 'large' })).toMatchObject({
    'data-text-size': 'large',
  });
  // An unknown size is left out, so the page keeps its size.
  expect(siteThemeAttributes({ textSize: 'huge' as never })).not.toHaveProperty(
    'data-text-size'
  );
  // A heading font that isn't a plain font list never reaches CSS.
  expect(
    siteThemeStyle({ headingFont: 'x; } h1 { display: none' }) as Record<
      string,
      string
    >
  ).not.toHaveProperty('--site-heading-font');
});

test('a section can have its own heading font, or keep its own font for both', () => {
  const own = lookProps('text-block', {
    font: 'Georgia, serif',
    headingFont: "'Inter Tight', sans-serif",
  }).style as Record<string, string>;
  expect(own['--site-font']).toBe('Georgia, serif');
  expect(own['--site-heading-font']).toBe("'Inter Tight', sans-serif");
  // With only its own font, its headings follow that font, as they always did.
  const one = lookProps('text-block', { font: 'Georgia, serif' })
    .style as Record<string, string>;
  expect(one['--site-heading-font']).toBe('Georgia, serif');
});

test('the font list is wider, plain and loads nothing', () => {
  expect(SITE_FONTS.length).toBeGreaterThanOrEqual(15);
  const ids = SITE_FONTS.map((font) => font.id);
  expect(new Set(ids).size).toBe(ids.length);
  for (const font of SITE_FONTS) {
    expect(isSafeFont(font.stack), font.id).toBe(true);
    expect(font.stack, font.id).not.toMatch(/url\(|@import/);
    // Ends in a generic family, so every device draws something close.
    expect(font.stack, font.id).toMatch(
      /(sans-serif|serif|monospace|cursive)$/
    );
  }
  // The looks' fonts are in the list, so a page that picked one finds it.
  for (const look of Object.values(SITE_LOOKS)) {
    for (const stack of [look.theme.font, look.theme.displayFont]) {
      if (stack) expect(SITE_FONTS.map((font) => font.stack)).toContain(stack);
    }
  }
  expect(SITE_TEXT_SIZES).toEqual(['compact', 'normal', 'large']);
});

test('an uploaded font is drawn with swap, from a plain address only', () => {
  expect(fontFaceCss(INTER)).toBe(
    [
      '@font-face{font-family:"Inter Tight";src:url("https://app.levuche.com/fonts/a1.woff2") format("woff2");font-weight:100 900;font-style:normal;font-display:swap}',
      '@font-face{font-family:"Inter";src:url("https://app.levuche.com/fonts/b2.woff2") format("woff2");font-weight:400;font-style:normal;font-display:swap}',
      '@font-face{font-family:"Inter";src:url("https://app.levuche.com/fonts/c3.woff2") format("woff2");font-weight:400;font-style:italic;font-display:swap}',
    ].join('\n')
  );
  // A path on the site itself works too, and the kind comes from the ending.
  expect(
    cleanFontFaces([{ family: 'Brand', src: '/fonts/brand.otf' }])
  ).toEqual([
    {
      family: 'Brand',
      src: '/fonts/brand.otf',
      format: 'opentype',
      weight: 400,
      weightTo: 400,
      style: 'normal',
    },
  ]);
  const refused: unknown[] = [
    // Not a font file, or no way to tell.
    { family: 'A', src: 'https://example.com/a.svg' },
    { family: 'A', src: 'https://example.com/font' },
    // Not https, or not a plain address.
    { family: 'A', src: 'http://example.com/a.woff2' },
    { family: 'A', src: 'javascript:alert(1)//a.woff2' },
    { family: 'A', src: 'https://example.com/a.woff2?x=1' },
    { family: 'A', src: 'https://example.com/a").woff2' },
    { family: 'A', src: "https://example.com/a'.woff2" },
    { family: 'A', src: 'https://example.com/a b.woff2' },
    { family: 'A', src: '//example.com/a.woff2' },
    { family: 'A', src: 'data:font/woff2;base64,AAAA' },
    // Names that could end the CSS string, or aren't names.
    { family: 'A"}body{x', src: '/a.woff2' },
    { family: "A'", src: '/a.woff2' },
    { family: 'A, serif', src: '/a.woff2' },
    { family: ' A', src: '/a.woff2' },
    { family: '', src: '/a.woff2' },
    { family: 'x'.repeat(41), src: '/a.woff2' },
    null,
    'Inter',
  ];
  expect(cleanFontFaces(refused)).toEqual([]);
  expect(fontFaceCss(refused)).toBe('');
  expect(cleanFontFaces('nope')).toEqual([]);
  // Odd weights fall back to regular; a range only goes up.
  expect(
    cleanFontFaces([
      { family: 'A', src: '/a.woff2', weight: 0, weightTo: 2000 },
      { family: 'A', src: '/b.woff2', weight: 700, weightTo: 300 },
    ]).map(({ weight, weightTo }) => [weight, weightTo])
  ).toEqual([
    [400, 400],
    [700, 700],
  ]);
  // At most MAX_FONT_FACES.
  const many = Array.from({ length: MAX_FONT_FACES + 4 }, (_, n) => ({
    family: 'A',
    src: `/a${n}.woff2`,
  }));
  expect(cleanFontFaces(many)).toHaveLength(MAX_FONT_FACES);
  // At most MAX_FONT_FAMILIES families: a face of one more family is left out,
  // and more faces of a family already kept still come in.
  const families = Array.from({ length: MAX_FONT_FAMILIES + 1 }, (_, n) => ({
    family: `F${n}`,
    src: `/f${n}.woff2`,
  }));
  families.push({ family: 'F0', src: '/f0-bold.woff2' });
  expect(cleanFontFaces(families).map(({ family }) => family)).toEqual([
    ...Array.from({ length: MAX_FONT_FAMILIES }, (_, n) => `F${n}`),
    'F0',
  ]);
  expect(isSafeFontFamily('Inter Tight')).toBe(true);
  expect(isSafeFontFamily('Noto Sans Devanagari')).toBe(true);
  expect(isSafeFontFamily('Inter;')).toBe(false);
});

test('the theme writes the uploaded fonts once, before the page', () => {
  const html = renderToStaticMarkup(
    createElement(CreatorTheme, { theme: REFERENCE }, 'Hi')
  );
  expect(html).toContain(
    '<style data-site-fonts="">@font-face{font-family:"Inter Tight"'
  );
  expect(html.match(/@font-face/g)).toHaveLength(3);
});

test('only the faces the page leads with are preloaded', () => {
  expect(fontPreloads(INTER, [REFERENCE.font, REFERENCE.headingFont])).toEqual([
    { href: 'https://app.levuche.com/fonts/b2.woff2', type: 'font/woff2' },
    { href: 'https://app.levuche.com/fonts/a1.woff2', type: 'font/woff2' },
  ]);
  // Fonts from the list load nothing, so there's nothing to preload.
  expect(fontPreloads(INTER, [SITE_FONTS[0].stack])).toEqual([]);
  expect(fontPreloads([], [REFERENCE.font])).toEqual([]);
  expect(firstFontFamily("'Inter Tight', sans-serif")).toBe('Inter Tight');
  expect(firstFontFamily('"Inter", serif')).toBe('Inter');
});

/* In a real browser, through the gallery's typography demo. */

const panel = (page: Page, size: string) =>
  page
    .getByTestId('panel-light')
    .getByTestId('type')
    .getByTestId(`type-${size}`);

const fontSize = (page: Page, size: string, selector: string) =>
  panel(page, size)
    .locator(selector)
    .first()
    .evaluate((el) => parseFloat(getComputedStyle(el).fontSize));

test.describe('in a browser', () => {
  test.beforeEach(async ({ page }) => {
    const response = await page.goto('/');
    expect(response?.status(), 'the gallery should load').toBe(200);
  });

  test('headings take the heading font, and words keep the page font', async ({
    page,
  }) => {
    const heading = panel(page, 'normal').locator('h3').first();
    await expect(heading).toHaveCSS('font-family', /Georgia/);
    const words = panel(page, 'normal')
      .locator('[data-block="section-heading"] p')
      .first();
    await expect(words).not.toHaveCSS('font-family', /Georgia/);
    // The panel's own heading, outside the demo, is unchanged.
    await expect(
      page.getByTestId('panel-light').locator('h3').first()
    ).not.toHaveCSS('font-family', /Georgia/);
  });

  test('compact, normal and large change sizes in rem, small print stays', async ({
    page,
  }) => {
    const title = '[data-block="section-heading"] h3';
    const compact = await fontSize(page, 'compact', title);
    const normal = await fontSize(page, 'normal', title);
    const large = await fontSize(page, 'large', title);
    expect(compact).toBeLessThan(normal);
    expect(large).toBeGreaterThan(normal);
    const words = '[data-block="section-heading"] p';
    expect(await fontSize(page, 'compact', words)).toBeGreaterThanOrEqual(14);
    // Sizes follow the visitor's own text size: double the root, double the size.
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '32px';
    });
    expect(await fontSize(page, 'normal', title)).toBeCloseTo(normal * 2, 0);
  });

  test('an uploaded font is declared with swap and loads only when used', async ({
    page,
  }) => {
    const rule = await panel(page, 'normal')
      .locator('style[data-site-fonts]')
      .evaluate((el) => (el as HTMLStyleElement).sheet?.cssRules[0]?.cssText);
    expect(rule).toContain('font-display: swap');
    expect(rule).toContain('Demo Sans');
    // No words use it, so the browser never asks for the file.
    const asked = await page.evaluate(() =>
      performance
        .getEntriesByType('resource')
        .some((entry) => entry.name.includes('demo-sans'))
    );
    expect(asked).toBe(false);
  });
});

test('a font named in any script can be a page’s font (app upload names)', () => {
  // An uploaded font keeps its own name (isSafeFontFamily takes letters of
  // any script), so the page's font list has to take the same names.
  for (const name of ['Schrift Größe Ñandú 字体', 'नोटो सान्स', 'خط عربي']) {
    expect(isSafeFontFamily(name), name).toBe(true);
    expect(isSafeFont(siteFontStack(name)), name).toBe(true);
    const html = renderToStaticMarkup(
      createElement(
        CreatorTheme,
        { theme: { font: siteFontStack(name) } },
        'Hi'
      )
    );
    expect(html, name).toContain(`&#x27;${name}&#x27;`);
  }
  // Still nothing that could end the name or the rule inside CSS.
  for (const bad of [
    'Inter; color: red',
    'Inter}',
    'url(x)',
    'Inter\\',
    'a:b',
    'Inter<',
    'Inter(',
    '@import',
  ])
    expect(isSafeFont(bad), bad).toBe(false);
});

test('an uploaded font named like a free font is the one that draws', () => {
  // Both rules name the family "Inter". A browser takes the later rule
  // first, so the page's own file has to come after the free font's.
  const html = renderToStaticMarkup(
    createElement(
      CreatorTheme,
      {
        theme: {
          font: 'g:inter',
          fonts: [
            { family: 'Inter', src: 'https://fonts.levuche.page/u/own.woff2' },
          ],
        },
      },
      'Hi'
    )
  );
  const own = html.indexOf('https://fonts.levuche.page/u/own.woff2');
  const free = html.lastIndexOf('/inter/');
  expect(own).toBeGreaterThan(-1);
  expect(free).toBeGreaterThan(-1);
  expect(own).toBeGreaterThan(free);
});

test('a text style can pick one of the page’s own fonts by name', () => {
  expect(ownFontRefName('u:Stress Sans')).toBe('Stress Sans');
  expect(ownFontRefName('u:字体')).toBe('字体');
  for (const bad of [
    'Stress Sans',
    'u:',
    "u:x'; color: red",
    'u:a,b',
    'g:inter',
  ])
    expect(ownFontRefName(bad), bad).toBeNull();
  expect(textStyleCss({ family: 'u:Stress Sans', weight: '700' })).toEqual({
    fontFamily: "'Stress Sans', var(--site-font)",
    fontWeight: 700,
  });
  // A name that isn't safe is dropped, and the words keep their font.
  expect(textStyleCss({ family: "u:x'; color: red", weight: '700' })).toEqual({
    fontWeight: 700,
  });
  expect(typeScaleCss({ title: { family: 'u:Stress Sans' } })).toContain(
    "font-family:'Stress Sans', var(--site-font)"
  );
});
