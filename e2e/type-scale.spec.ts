import { expect, test } from '@playwright/test';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  cleanTextStyle,
  cleanTypeScale,
  CreatorTheme,
  LinkCard,
  LinkList,
  LOOK_TYPE_SCALES,
  lookTypeScale,
  scaleSizeCss,
  SITE_LOOK_NAMES,
  SITE_LOOKS,
  textStyleCss,
  TEXT_STYLE_FIELDS,
  TEXT_STYLE_FONTS,
  TYPE_ROLES,
  typeScaleCatalogueFonts,
  typeScaleCss,
} from '../src';

/*
 * The page's type scale (ui#465, Levuche/app#1141): five named text styles
 * every section takes, drawn as one small style sheet, and nothing at all
 * for a page without one.
 */

const page = (theme: Record<string, unknown>, ...children: ReactNode[]) =>
  renderToStaticMarkup(
    createElement(CreatorTheme as never, { theme } as never, ...children)
  );

const list = createElement(
  LinkList as never,
  {
    title: 'Links',
    links: [{ title: 'Shop', href: 'https://a.com' }],
  } as never
);

test('a page without a scale draws exactly as before', () => {
  const before = page({ font: 'system-ui' }, list);
  expect(before).not.toContain('data-type-scale');
  expect(before).not.toContain('data-site-type');
  expect(page({ font: 'system-ui', typeScale: {} }, list)).toBe(before);
  expect(page({ font: 'system-ui', typeScale: { title: {} } }, list)).toBe(
    before
  );
  expect(typeScaleCss(undefined)).toBe('');
  expect(typeScaleCss({ title: { size: 'big', case: 'loud' } })).toBe('');
});

test('each named style reaches its words in every section', () => {
  const css = typeScaleCss({
    title: { size: 40, weight: '800', case: 'upper' },
    subtitle: { weight: '600' },
    body: { lineHeight: 1.6 },
    small: { size: 13, italic: true },
    button: { spacing: 0.5 },
  });
  // Each style's own rule, then the rule for sections that pick it (ui#466).
  const lines = css.split('\n').filter((line) => !line.includes('~='));
  expect(lines).toHaveLength(5);
  expect(css.split('\n')).toHaveLength(10);
  expect(lines[0]).toBe(
    "[data-type-scale] [data-block] :is(h1, h2, :where([data-rich-style='title'])):not([data-part='name']){font-size:clamp(1.875rem, 1.5rem + 2.5vw, 2.5rem);font-weight:800;text-transform:uppercase}"
  );
  expect(lines[1]).toContain(
    "[data-part='title']:not(h1, h2){font-weight:600}"
  );
  expect(lines[2]).toContain("[data-part='text']");
  expect(lines[2]).toContain('{line-height:1.6}');
  expect(lines[3]).toContain('{font-size:0.8125rem;font-style:italic}');
  expect(lines[4]).toContain("[data-part='button']{letter-spacing:0.0313rem}");
  // On the page: the sheet, and the mark it hangs from.
  const html = page({ typeScale: { title: { size: 40 } } }, list);
  expect(html).toContain('data-type-scale=""');
  expect(html).toContain('<style data-site-type="">');
});

test('a style’s font skips sections with their own font', () => {
  const css = typeScaleCss({
    title: { family: 'g:playfair-display' },
    body: { family: 'text' },
  });
  expect(css).toContain(
    "[data-block]:not([style*='--site-heading-font']) :is(h1, h2, :where([data-rich-style='title'])):not([data-part='name']){font-family:'Playfair Display', 'Playfair Display Fallback', "
  );
  expect(css).toContain(
    "[data-block]:not([style*='--site-font:']) :is([data-part='text'], [data-part='detail'], [data-part='quote']){font-family:var(--site-font)}"
  );
});

test('a free font a style names is loaded with the page', () => {
  expect(
    typeScaleCatalogueFonts({
      title: { family: 'g:lora' },
      subtitle: { family: 'g:lora' },
      body: { family: 'g:inter' },
      small: { family: 'mono' },
    })
  ).toEqual(['lora', 'inter']);
  const html = page({ typeScale: { title: { family: 'g:lora' } } }, list);
  expect(html).toContain('font-family:"Lora"');
  expect(html).toContain('fonts.levuche.page/lora/');
});

test('styles are checked and kept in range', () => {
  expect(
    cleanTypeScale({
      title: { size: 200, lineHeight: 9, weight: '950', family: 'g:nope' },
      body: { case: 'title', italic: 'yes' },
      wobble: { size: 20 },
    })
  ).toEqual({ title: { size: 96, lineHeight: 2.5 }, body: { case: 'title' } });
  // A card's own words stay within the smaller range.
  expect(cleanTextStyle({ size: 99 })).toEqual({ size: 48 });
  expect(cleanTypeScale('big')).toBeNull();
});

test('large sizes shrink on phones, small ones stay as set', () => {
  expect(scaleSizeCss(16)).toBe('1rem');
  expect(scaleSizeCss(27)).toBe('1.6875rem');
  expect(scaleSizeCss(48)).toBe('clamp(2.25rem, 1.8rem + 2.5vw, 3rem)');
});

test('a card’s own style takes free fonts, line height, case and italic', () => {
  expect(TEXT_STYLE_FONTS).toContain('g:playfair-display');
  expect(TEXT_STYLE_FIELDS.map((field) => field.name)).toEqual([
    'family',
    'size',
    'weight',
    'spacing',
    'color',
    'opacity',
    'lineHeight',
    'case',
    'italic',
    // ui#472, shown only for a free font that has them.
    'width',
    'numbers',
    'smallCaps',
    'ligatures',
  ]);
  expect(
    textStyleCss({
      family: 'g:lora',
      lineHeight: 1.3,
      case: 'upper',
      italic: true,
    })
  ).toEqual({
    fontFamily: expect.stringContaining("'Lora'"),
    lineHeight: 1.3,
    textTransform: 'uppercase',
    fontStyle: 'italic',
  });
  const html = renderToStaticMarkup(
    createElement(
      LinkCard as never,
      {
        href: 'https://a.com',
        title: 'Presets',
        titleStyle: { italic: true, weight: '300' },
      } as never
    )
  );
  expect(html).toContain('font-weight:300;font-style:italic');
});

test('every look has a starting scale that checks clean', () => {
  expect(Object.keys(LOOK_TYPE_SCALES).sort()).toEqual(
    [...SITE_LOOK_NAMES].sort()
  );
  for (const name of SITE_LOOK_NAMES) {
    const scale = lookTypeScale(name);
    expect(cleanTypeScale(scale), name).toEqual(scale);
    for (const role of Object.keys(scale ?? {}))
      expect(TYPE_ROLES, name).toContain(role);
    // Not drawn until picked: the look itself is unchanged.
    expect(SITE_LOOKS[name].theme.typeScale, name).toBeUndefined();
  }
  expect(lookTypeScale('nope')).toBeUndefined();
});
