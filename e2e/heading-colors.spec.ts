import { expect, test, type Page } from '@playwright/test';
import { createElement, type FunctionComponent } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  CreatorHeader,
  CreatorTheme,
  SectionHeading,
  headingColorIssue,
  lookProps,
  siteThemeAttributes,
  siteThemeStyle,
  type SiteTheme,
} from '../src';

/*
 * The page's colours for headings and subheadings (SiteTheme headingColor
 * and subheadingColor, app#3): the name and section titles (h1, h2) take
 * one, the titles inside sections (h3 to h6) the other. A heading given
 * another colour keeps it, and so do headings on a card with its own fill,
 * a coloured tone or a section with its own colours.
 */

const HEADING = '#9A3E16';
const SUBHEADING = '#1F4E79';

type Props = Record<string, unknown>;
const el = (type: unknown, props: Props) =>
  createElement(type as FunctionComponent<Props>, props);

test('a theme without heading colours writes exactly what it did', () => {
  const plain: SiteTheme = { colors: { bg: '#F6F0E6' } };
  const style = siteThemeStyle(plain) as Record<string, string>;
  expect(style['--site-heading-color']).toBeUndefined();
  expect(style['--site-subheading-color']).toBeUndefined();
  const attributes = siteThemeAttributes(plain) as Record<string, unknown>;
  expect(attributes['data-heading-color']).toBeUndefined();
  expect(attributes['data-subheading-color']).toBeUndefined();
});

test('heading colours become variables and turn their rules on', () => {
  const theme: SiteTheme = {
    headingColor: ` ${HEADING} `,
    subheadingColor: SUBHEADING,
  };
  const style = siteThemeStyle(theme) as Record<string, string>;
  expect(style['--site-heading-color']).toBe(HEADING);
  expect(style['--site-subheading-color']).toBe(SUBHEADING);
  const attributes = siteThemeAttributes(theme) as Record<string, unknown>;
  expect(attributes['data-heading-color']).toBe('');
  expect(attributes['data-subheading-color']).toBe('');
});

test('a colour that isn’t a plain colour is left out', () => {
  for (const bad of ['url(x)', 'red; color: blue', 'var(--x)', '', 12]) {
    const theme = { headingColor: bad, subheadingColor: bad } as SiteTheme;
    const style = siteThemeStyle(theme) as Record<string, string>;
    expect(style['--site-heading-color'], String(bad)).toBeUndefined();
    const attributes = siteThemeAttributes(theme) as Record<string, unknown>;
    expect(attributes['data-heading-color'], String(bad)).toBeUndefined();
    expect(attributes['data-subheading-color'], String(bad)).toBeUndefined();
  }
});

test('a section with its own page, card or text colour is marked', () => {
  expect(lookProps('x', {})['data-own-colors']).toBeUndefined();
  // An accent of its own doesn't change what its headings sit on.
  expect(
    lookProps('x', { colors: { accent: '#2563eb' } })['data-own-colors']
  ).toBeUndefined();
  for (const key of ['bg', 'surface', 'surface2', 'text'] as const) {
    expect(
      lookProps('x', { colors: { [key]: '#123456' } })['data-own-colors'],
      key
    ).toBe('');
  }
  expect(
    lookProps('x', { darkColors: { text: '#eeeeee' } })['data-own-colors']
  ).toBe('');
  expect(
    lookProps('x', { colors: { text: 'url(x)' } })['data-own-colors']
  ).toBeUndefined();
});

test('a heading colour has to read on the page and on cards', () => {
  const page: SiteTheme = { colors: { bg: '#F6F0E6' } };
  expect(headingColorIssue(HEADING, page)).toBe(null);
  const faint = headingColorIssue('#F6E0D0', { colors: { bg: '#FFFFFF' } });
  expect(faint?.needed).toBe(4.5);
  expect(faint?.ratio).toBeLessThan(4.5);
  expect(faint?.suggestion).toBe('text');
  // On an Auto page it has to read in both versions.
  const auto: SiteTheme = {
    scheme: 'auto',
    colors: { bg: '#FFFFFF' },
    darkColors: { bg: '#111111' },
  };
  expect(headingColorIssue(HEADING, auto)?.inDark).toBe(true);
  expect(headingColorIssue('url(x)')).toBe(null);
  expect(headingColorIssue(undefined)).toBe(null);
});

async function draw(page: Page, theme: SiteTheme) {
  const html = renderToStaticMarkup(
    el(CreatorTheme, {
      theme,
      children: [
        el(CreatorHeader, {
          key: 'header',
          name: 'Asha Rao',
          tagline: 'Recipes and kitchen notes',
        }),
        el(SectionHeading, {
          key: 'title',
          id: 'title',
          title: 'New recipes',
          detail: 'Every Friday',
        }),
        el(SectionHeading, {
          key: 'sub',
          id: 'sub',
          title: 'Breakfast',
          headingAs: 'h3',
        }),
        el(SectionHeading, {
          key: 'accent-title',
          id: 'accent-title',
          title: 'In the accent',
          titleColor: 'accent',
        }),
        el(SectionHeading, {
          key: 'band',
          id: 'band',
          title: 'On a band',
          tone: 'band',
        }),
        el(SectionHeading, {
          key: 'own',
          id: 'own',
          title: 'Own colours',
          colors: { text: '#3b0764' },
        }),
      ],
    })
  );
  await page.goto('/');
  await page.evaluate((html) => {
    document.querySelector('#heading-test')?.remove();
    const box = document.createElement('div');
    box.id = 'heading-test';
    box.innerHTML = html;
    document.body.prepend(box);
  }, html);
  return page.evaluate(() => {
    const box = document.querySelector('#heading-test')!;
    const rgb = (value: string) => {
      const probe = document.createElement('i');
      probe.style.color = value;
      document.body.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    };
    const color = (selector: string) =>
      getComputedStyle(box.querySelector(selector)!).color;
    const root = box.querySelector('[data-site]') as HTMLElement;
    const css = getComputedStyle(root);
    return {
      name: color('h1'),
      tagline: color('[data-part="detail"]'),
      title: color('#title h2'),
      detail: color('#title p'),
      sub: color('#sub h3'),
      accentTitle: color('#accent-title h2'),
      band: color('#band h2'),
      own: color('#own h2'),
      text: rgb(css.getPropertyValue('--site-text')),
      accent: rgb(css.getPropertyValue('--site-accent')),
      heading: rgb('#9A3E16'),
      subheading: rgb('#1F4E79'),
      ownText: rgb('#3b0764'),
    };
  });
}

test.describe('in a browser', () => {
  test('headings and subheadings take the page’s colours for them', async ({
    page,
  }) => {
    const seen = await draw(page, {
      headingColor: HEADING,
      subheadingColor: SUBHEADING,
    });
    expect(seen.name).toBe(seen.heading);
    expect(seen.title).toBe(seen.heading);
    expect(seen.sub).toBe(seen.subheading);
    // Words that aren't headings stay as they were.
    expect(seen.tagline).not.toBe(seen.heading);
    expect(seen.detail).not.toBe(seen.heading);
  });

  test('a heading with another colour, a strong tone or own colours keeps it', async ({
    page,
  }) => {
    const seen = await draw(page, {
      headingColor: HEADING,
      subheadingColor: SUBHEADING,
    });
    expect(seen.accentTitle).toBe(seen.accent);
    expect(seen.band).not.toBe(seen.heading);
    expect(seen.own).toBe(seen.ownText);
  });

  test('with no heading colours, headings are in the text’s colour', async ({
    page,
  }) => {
    const seen = await draw(page, {});
    expect(seen.name).toBe(seen.text);
    expect(seen.title).toBe(seen.text);
    expect(seen.sub).toBe(seen.text);
  });

  test('one colour alone leaves the other kind of heading as it was', async ({
    page,
  }) => {
    const only = await draw(page, { headingColor: HEADING });
    expect(only.title).toBe(only.heading);
    expect(only.sub).toBe(only.text);
    const sub = await draw(page, { subheadingColor: SUBHEADING });
    expect(sub.title).toBe(sub.text);
    expect(sub.sub).toBe(sub.subheading);
  });
});
