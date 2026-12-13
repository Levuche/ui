import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  LOOK_SETTINGS,
  CreatorTheme,
  SectionHeading,
  contrastRatio,
  schemeLook,
  sectionContrastIssues,
  type BlockLook,
  type SiteScheme,
} from '../src';
import { lookProps } from '../src/system/look';
import { sectionDarkStyle } from '../src/system/theme';

/*
 * A section's own dark colours (ui#324): on an Auto page, a device set to
 * dark draws the section in them; everywhere else nothing changes.
 */

const LIGHT = { bg: '#fdf6ec', text: '#3b2a1a' };
const DARK = { bg: '#1c1410' };

test('a section with no dark colours draws exactly as before', () => {
  const plain = lookProps('text', { colors: LIGHT });
  expect(plain['data-dark-colors']).toBeUndefined();
  expect(JSON.stringify(plain.style)).not.toContain('--block-dark');
  // An empty or unsafe dark version is the same as none.
  for (const darkColors of [{}, { bg: 'url(x)' }, { bg: 42 }]) {
    const props = lookProps('text', {
      colors: LIGHT,
      darkColors: darkColors as BlockLook['darkColors'],
    });
    expect(props).toEqual(plain);
  }
});

test('each colour the section sets gets a dark value, its light one when it has none', () => {
  expect(sectionDarkStyle(LIGHT, DARK)).toEqual({
    style: { '--block-dark-bg': '#1c1410', '--block-dark-text': '#3b2a1a' },
    keys: 'bg text',
  });
  // A colour set only for dark is named too.
  expect(
    sectionDarkStyle(undefined, { textMuted: 'x', text2: '#ccc' } as never)
  ).toEqual({ style: { '--block-dark-text-2': '#ccc' }, keys: 'text-2' });
  const props = lookProps('text', { colors: LIGHT, darkColors: DARK });
  expect(props['data-dark-colors']).toBe('bg text');
  expect(props.style).toMatchObject({
    '--site-bg': LIGHT.bg,
    '--block-dark-bg': DARK.bg,
  });
});

test('every colour has its dark rule in tokens.css', () => {
  const css = readFileSync(
    new URL('../src/tokens.css', import.meta.url),
    'utf8'
  );
  for (const key of [
    'bg',
    'surface',
    'surface-2',
    'border',
    'text',
    'text-2',
    'link',
    'accent',
    'on-accent',
    'band',
    'on-band',
  ]) {
    expect(css).toContain(
      `[data-site='auto'] [data-dark-colors~='${key}'] {\n    --site-${key}: var(--block-dark-${key}) !important;`
    );
  }
});

test('an editor’s preview of the dark version is marked, and nothing else is', () => {
  const mark = (theme: { scheme: SiteScheme }, scheme?: SiteScheme) =>
    renderToStaticMarkup(
      createElement(CreatorTheme, { theme, scheme }, 'Hi')
    ).includes('data-site-version="dark"');
  expect(mark({ scheme: 'auto' }, 'dark')).toBe(true);
  expect(mark({ scheme: 'auto' }, 'light')).toBe(false);
  expect(mark({ scheme: 'auto' })).toBe(false);
  expect(mark({ scheme: 'dark' })).toBe(false);
  const css = readFileSync(
    new URL('../src/tokens.css', import.meta.url),
    'utf8'
  );
  expect(css).toContain(
    "[data-site-version='dark'] [data-dark-colors~='bg'] {\n  --site-bg: var(--block-dark-bg) !important;"
  );
});

test('the editor and agents get a dark colours group beside the own colours', () => {
  const names = LOOK_SETTINGS.map((setting) => setting.name);
  expect(names.indexOf('darkColors')).toBe(names.indexOf('colors') + 1);
  const group = LOOK_SETTINGS.find((s) => s.name === 'darkColors');
  const own = LOOK_SETTINGS.find((s) => s.name === 'colors');
  expect(group?.type).toBe('group');
  expect(group && 'fields' in group ? group.fields : null).toEqual(
    own && 'fields' in own ? own.fields : undefined
  );
});

test('checks see each version of a section, as schemeTheme gives the page', () => {
  const look: BlockLook = { tone: 'surface', colors: LIGHT, darkColors: DARK };
  expect(schemeLook(look, 'light')).toEqual({ tone: 'surface', colors: LIGHT });
  expect(schemeLook(look, 'dark')).toEqual({
    tone: 'surface',
    colors: { ...LIGHT, ...DARK },
  });
  // Nothing to do without dark colours.
  expect(schemeLook({ colors: LIGHT }, 'dark')).toEqual({ colors: LIGHT });
});

async function draw(page: Page, scheme: SiteScheme, look: BlockLook) {
  const html = renderToStaticMarkup(
    createElement(
      CreatorTheme,
      { theme: { scheme } },
      createElement(SectionHeading, { title: 'Workshops', ...look })
    )
  );
  await page.goto('/');
  await page.evaluate((html) => {
    const box = document.createElement('div');
    box.id = 'dark-test';
    box.innerHTML = html;
    document.body.prepend(box);
  }, html);
  return page.locator('#dark-test [data-block]').first();
}

const drawn = (section: ReturnType<Page['locator']>) =>
  section.evaluate((el) => {
    const style = getComputedStyle(el);
    return {
      bg: style.getPropertyValue('--site-bg').trim(),
      text: style.getPropertyValue('--site-text').trim(),
    };
  });

test.describe('in a browser', () => {
  test('an Auto page on a dark device draws the section in its dark colours', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    const section = await draw(page, 'auto', {
      colors: LIGHT,
      darkColors: DARK,
    });
    // Its dark background, and its own text colour, which has no dark one.
    expect(await drawn(section)).toEqual({ bg: DARK.bg, text: LIGHT.text });
    // It follows the device as it changes.
    await page.emulateMedia({ colorScheme: 'light' });
    await expect.poll(() => drawn(section)).toEqual(LIGHT);
  });

  test('an editor’s preview of the dark version shows them on any device', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    const html = renderToStaticMarkup(
      createElement(
        CreatorTheme,
        { theme: { scheme: 'auto' }, scheme: 'dark' },
        createElement(SectionHeading, {
          title: 'Workshops',
          colors: LIGHT,
          darkColors: DARK,
        })
      )
    );
    await page.goto('/');
    await page.evaluate((html) => {
      const box = document.createElement('div');
      box.id = 'dark-test';
      box.innerHTML = html;
      document.body.prepend(box);
    }, html);
    const section = page.locator('#dark-test [data-block]').first();
    expect(await drawn(section)).toEqual({ bg: DARK.bg, text: LIGHT.text });
  });

  test('light and dark pages ignore the dark colours', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    for (const scheme of ['light', 'dark'] as const) {
      const section = await draw(page, scheme, {
        colors: LIGHT,
        darkColors: DARK,
      });
      expect(await drawn(section)).toEqual(LIGHT);
    }
  });

  test('a colour the section doesn’t set keeps the tone’s swap', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    const section = await draw(page, 'auto', {
      tone: 'accent',
      darkColors: { bg: '#000000' },
    });
    // The accent tone still puts its "on" colour on the words.
    const { text, onAccent } = await section.evaluate((el) => {
      const style = getComputedStyle(el);
      return {
        text: style.getPropertyValue('--site-text').trim(),
        onAccent: style.getPropertyValue('--site-on-accent').trim(),
      };
    });
    expect(text).toBe(onAccent);
  });
});

test('contrast: a section with no colours of its own has no issues', () => {
  const faintPage = {
    scheme: 'auto' as const,
    colors: { text: '#dddddd' },
    darkColors: { text: '#222222' },
  };
  expect(sectionContrastIssues(faintPage, {})).toEqual([]);
  // Unsafe values count as none.
  expect(
    sectionContrastIssues(faintPage, { colors: { text: 'url(x)' } })
  ).toEqual([]);
});

test('contrast: a section’s faint text is found, with a fix that passes', () => {
  const [issue] = sectionContrastIssues(
    { scheme: 'light' },
    { colors: { text: '#cccccc' } }
  );
  expect(issue).toMatchObject({
    label: 'Text on the page',
    change: 'text',
    needed: 4.5,
  });
  expect(issue.inDark).toBeUndefined();
  expect(contrastRatio(issue.suggestion, '#ffffff')).toBeGreaterThanOrEqual(
    4.5
  );
});

test('contrast: on an Auto page, light colours left on a dark device are caught in dark mode', () => {
  const page = { scheme: 'auto' as const };
  // Dark background for dark mode, but the light text stays: dark on dark.
  const issues = sectionContrastIssues(page, {
    colors: LIGHT,
    darkColors: DARK,
  });
  expect(issues.filter((i) => !i.inDark)).toEqual([]);
  const text = issues.find(
    (i) => i.inDark && i.foreground === 'text' && i.background === 'bg'
  )!;
  expect(text).toMatchObject({
    label: 'Text on the page in dark mode',
    change: 'text',
  });
  expect(contrastRatio(text.suggestion, DARK.bg)).toBeGreaterThanOrEqual(4.5);
  // Its dark text fixes it.
  const fixed = sectionContrastIssues(page, {
    colors: LIGHT,
    darkColors: { ...DARK, text: text.suggestion },
  });
  expect(
    fixed.find((i) => i.foreground === 'text' && i.background === 'bg')
  ).toBeUndefined();
});

test('contrast: the light version is checked against the page’s light colours only', () => {
  // Fine on light, and a page that isn't Auto has no dark version to check.
  expect(sectionContrastIssues({ scheme: 'light' }, { colors: LIGHT })).toEqual(
    []
  );
  expect(
    sectionContrastIssues(
      { scheme: 'light' },
      { colors: LIGHT, darkColors: DARK }
    )
  ).toEqual([]);
});
