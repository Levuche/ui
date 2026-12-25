import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  BLOCK_PARTS,
  blockTextParts,
  cleanSectionTextStyles,
  CreatorTheme,
  LinkCard,
  LinkList,
  lookProps,
  PARTS,
  sectionTextStyleCatalogueFonts,
  sectionTextStyleProps,
  sectionTextStyleRules,
  TEXT_PARTS,
  TEXT_STYLE_FIELDS,
  TYPE_ROLES,
  typeScaleCss,
} from '../src';
import { LOOK_SETTINGS } from '../src/system/settings';
import { settingsToJsonSchema } from '../src/system/json-schema';

/*
 * A section's own text styles (ui#466, Levuche/app#1141): per kind of
 * words, a page style to start from and any field over it, drawn as CSS
 * variables, data-text-style words and fixed rules in tokens.css, and
 * nothing at all for a section without them.
 */

const page = (theme: Record<string, unknown>, ...children: ReactNode[]) =>
  renderToStaticMarkup(
    createElement(CreatorTheme as never, { theme } as never, ...children)
  );

const list = (look: Record<string, unknown> = {}) =>
  createElement(
    LinkList as never,
    {
      title: 'Links',
      links: [{ title: 'Shop', href: 'https://a.com' }],
      ...look,
    } as never
  );

const squash = (css: string) => css.replace(/\s+/g, ' ').trim();

test('a section without text styles draws exactly as before', () => {
  const before = page({}, list());
  expect(before).not.toContain('data-text-style');
  expect(before).not.toContain('--ts-');
  for (const empty of [{}, { title: {} }, { title: { size: 'big' } }, null])
    expect(page({}, list({ textStyles: empty }))).toBe(before);
  expect(sectionTextStyleProps(undefined)).toEqual({ style: {} });
  expect(lookProps('x', {})).toEqual(lookProps('x', { textStyles: {} }));
});

test('each field set becomes a variable and a word on the section', () => {
  const props = sectionTextStyleProps({
    title: { family: 'g:inter', size: 40, weight: '800', case: 'upper' },
    detail: { role: 'small', italic: false, color: '#112233', opacity: 70 },
    text: { lineHeight: 1.65, spacing: -0.5 },
  });
  expect(props['data-text-style']?.split(' ')).toEqual([
    'title-font',
    'title-size',
    'title-weight',
    'title-case',
    'detail:small',
    'detail-italic',
    'detail-color',
    'text-spacing',
    'text-line',
  ]);
  const style = props.style as Record<string, string>;
  expect(style['--ts-title-font']).toContain("'Inter'");
  expect(style['--ts-title-size']).toBe(
    'clamp(1.875rem, 1.5rem + 2.5vw, 2.5rem)'
  );
  expect(style['--ts-title-weight']).toBe('800');
  expect(style['--ts-title-case']).toBe('uppercase');
  expect(style['--ts-detail-italic']).toBe('normal');
  expect(style['--ts-detail-color']).toBe(
    'color-mix(in srgb, #112233 70%, transparent)'
  );
  expect(style['--ts-text-line']).toBe('1.65');
  expect(style['--ts-text-spacing']).toBe('-0.0312rem');
  const html = page({}, list({ textStyles: { title: { size: 20 } } }));
  expect(html).toContain('data-text-style="title-size"');
  expect(html).toContain('--ts-title-size:1.25rem');
});

test('only usable parts, page styles and fields are kept', () => {
  expect(
    cleanSectionTextStyles({
      title: { role: 'loud', size: 500, family: 'Comic Sans' },
      picture: { size: 20 },
      quote: { role: 'body', weight: '650' },
      button: { size: 18 },
    })
  ).toEqual({ title: { size: 96 }, quote: { role: 'body' } });
  expect(cleanSectionTextStyles('big')).toBeNull();
  expect(cleanSectionTextStyles([{ size: 20 }])).toBeNull();
});

test('tokens.css holds exactly the generated rules', () => {
  const tokens = squash(readFileSync('src/tokens.css', 'utf8'));
  const rules = sectionTextStyleRules()
    .split('\n}')
    .filter((rule) => rule.trim());
  expect(rules).toHaveLength(TEXT_PARTS.length * 12);
  for (const rule of rules) expect(tokens).toContain(squash(`${rule}\n}`));
  // Nothing else reads the words, so no stray rule is left behind.
  const found = tokens.match(/\[data-text-style~='[a-z]+-[a-z]+'\]/g) ?? [];
  expect(new Set(found).size).toBe(rules.length);
});

test('a section’s own field wins over a page style it picked', () => {
  // The rule a section's own field draws with must outrank every rule of
  // the page's type scale on the same words. Specificity, counted by hand
  // as a browser would: ids, then attributes and classes, then tags.
  const specificity = (selector: string): [number, number, number] => {
    const inner = selector.match(/:(?:is|not)\(([^()]*)\)/g) ?? [];
    let rest = selector;
    let best: [number, number, number] = [0, 0, 0];
    let total: [number, number, number] = [0, 0, 0];
    for (const group of inner) {
      rest = rest.replace(group, ' ');
      const args = group.replace(/^:(?:is|not)\(|\)$/g, '').split(',');
      best = [0, 0, 0];
      for (const arg of args) {
        const s = specificity(arg);
        if (s[1] > best[1] || (s[1] === best[1] && s[2] > best[2])) best = s;
      }
      total = [total[0] + best[0], total[1] + best[1], total[2] + best[2]];
    }
    const attrs = (rest.match(/\[[^\]]*\]/g) ?? []).length;
    const tags = (
      rest.replace(/\[[^\]]*\]/g, '').match(/\b[a-z][a-z0-9]*\b/g) ?? []
    ).length;
    return [total[0], total[1] + attrs, total[2] + tags];
  };
  const beats = (a: number[], b: number[]) =>
    a[0] !== b[0] ? a[0] > b[0] : a[1] !== b[1] ? a[1] > b[1] : a[2] > b[2];
  const scale = Object.fromEntries(
    TYPE_ROLES.map((role) => [
      role,
      { family: 'g:inter', size: 20, weight: '700', italic: true },
    ])
  );
  const pageSelectors = typeScaleCss(scale)
    .split('\n')
    .flatMap((rule) => rule.slice(0, rule.indexOf('{')).split(/,(?![^(]*\))/));
  const own = sectionTextStyleRules()
    .split('\n}')
    .filter((rule) => rule.trim())
    .map((rule) => squash(rule.slice(0, rule.indexOf('{'))));
  const least = (list: string[]) =>
    list.map(specificity).reduce((a, b) => (beats(a, b) ? b : a));
  const picked = pageSelectors.filter((s) => s.includes("text-style~='"));
  const plain = pageSelectors.filter((s) => !s.includes("text-style~='"));
  // A section's own field, and a page style it picked, beat the page's own
  // style for any words.
  for (const selector of plain) {
    expect(beats(least(own), specificity(selector)), selector).toBe(true);
    expect(beats(least(picked), specificity(selector)), selector).toBe(true);
  }
  // On the same words, a section's own field beats the style it picked.
  for (const part of TEXT_PARTS) {
    const mine = own.filter((s) => s.includes(`~='${part}-`));
    for (const selector of picked.filter((s) => s.includes(`~='${part}:`)))
      expect(beats(least(mine), specificity(selector)), selector).toBe(true);
  }
});

test('a picked page style reaches the section’s words, font too', () => {
  const css = typeScaleCss({ small: { family: 'g:inter', size: 13 } });
  expect(css).toContain(
    "[data-type-scale] [data-block][data-text-style~='detail:small'][data-text-style~='detail:small'] [data-part='detail']"
  );
  const line = css.split('\n').find((rule) => rule.includes('detail:small'));
  expect(line).toContain('font-size:0.8125rem');
  expect(line).toContain("font-family:'Inter'");
  // A page style that sets nothing gives sections nothing to pick.
  expect(typeScaleCss({ small: { size: 13 } })).not.toContain(':title');
});

test('every word part a section draws can be styled', () => {
  const words = Object.keys(PARTS).filter((name) =>
    (TEXT_PARTS as readonly string[]).includes(name)
  );
  expect(words).toEqual([...TEXT_PARTS]);
  for (const [id, parts] of Object.entries(BLOCK_PARTS)) {
    const offered = blockTextParts(id);
    expect(offered[0]).toBe('title');
    for (const part of parts)
      if ((TEXT_PARTS as readonly string[]).includes(part))
        expect(offered, `${id} draws ${part}`).toContain(part);
  }
  expect(blockTextParts('no-such-block')).toEqual([...TEXT_PARTS]);
});

test('the editor and agents get one group per kind of words', () => {
  const group = LOOK_SETTINGS.find(
    (field) => field.name === 'textStyles'
  ) as unknown as {
    fields: { name: string; fields: { name: string; max?: number }[] }[];
  };
  expect(group.fields.map((field) => field.name)).toEqual([...TEXT_PARTS]);
  const fields = group.fields[0].fields;
  expect(fields.map((field) => field.name)).toEqual([
    'role',
    ...TEXT_STYLE_FIELDS.map((field) => field.name),
  ]);
  expect(fields.find((field) => field.name === 'size')?.max).toBe(96);
  const schema = JSON.stringify(settingsToJsonSchema(LOOK_SETTINGS));
  expect(schema).toContain('textStyles');
});

test('free fonts a section names are loaded with the page', () => {
  expect(
    sectionTextStyleCatalogueFonts({
      title: { family: 'g:inter' },
      text: { family: 'g:inter' },
      quote: { family: 'heading' },
    })
  ).toEqual(['inter']);
  // A card inside a section keeps its own inline style over the section's.
  const card = renderToStaticMarkup(
    createElement(
      LinkCard as never,
      {
        title: 'Shop',
        href: 'https://a.com',
        titleStyle: { size: 18 },
        textStyles: { title: { size: 30 } },
      } as never
    )
  );
  expect(card).toContain('font-size:1.125rem');
  expect(card).toContain('data-text-style="title-size"');
});
