import { expect, test } from '@playwright/test';
import { createElement, type ComponentType, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  contrastRatio,
  CreatorTheme,
  headingColorIssue,
  highlightColorIssue,
  highlightSmallColor,
  HIGHLIGHT_CLASS,
  HIGHLIGHT_IN_TEXT_CLASS,
  HIGHLIGHT_IN_TITLE_CLASS,
  LinkCard,
  siteThemeStyle,
  TextBlock,
  type SiteTheme,
} from '../src';

/* Small words set apart draw their colour in a shade that reads (app#731). */

const paper: SiteTheme = { colors: { bg: '#F6F0E6', surface: '#FFFFFF' } };
const orange = '#DC6530';
const html = (theme: SiteTheme, children: ReactNode) =>
  renderToStaticMarkup(
    createElement(
      CreatorTheme as ComponentType<{ theme: SiteTheme; children: ReactNode }>,
      { theme, children }
    )
  );
const vars = (theme: SiteTheme) =>
  siteThemeStyle(theme) as Record<string, string | undefined>;

test('a colour a title can carry is let through, a fainter one is not', () => {
  // 3.1:1 on the page: enough for large words, not for small ones.
  expect(contrastRatio(orange, '#F6F0E6')).toBeLessThan(4.5);
  expect(highlightColorIssue(orange, paper)).toBe(null);
  expect(highlightColorIssue('#F2B98F', paper)?.needed).toBe(3);
  // A heading colour is used at every size, so it still needs 4.5.
  expect(headingColorIssue(orange, paper)?.needed).toBe(4.5);
});

test('small words take the nearest shade that reads everywhere it shows', () => {
  const shade = highlightSmallColor(orange, paper)!;
  expect(shade).toMatch(/^#[0-9a-f]{6}$/i);
  for (const fill of ['#F6F0E6', '#FFFFFF']) {
    expect(contrastRatio(shade, fill)).toBeGreaterThanOrEqual(4.5);
  }
  // No further than it must go.
  expect(contrastRatio(shade, '#F6F0E6')).toBeLessThan(5.6);
  // A colour that reads already, or isn't a plain one, is left alone.
  expect(highlightSmallColor('#9A3E16', paper)).toBe(null);
  expect(highlightSmallColor('url(x)', paper)).toBe(null);
  expect(highlightSmallColor('var(--x)', paper)).toBe(null);
  // On a dark page it goes lighter.
  const dark: SiteTheme = { scheme: 'dark', colors: { bg: '#141414' } };
  const lighter = highlightSmallColor('#8A3A1A', dark)!;
  expect(contrastRatio(lighter, '#141414')).toBeGreaterThanOrEqual(4.5);
});

test('a page writes the shade only when the colour needs one', () => {
  expect(vars({ ...paper, highlightColor: '#9A3E16' })).not.toHaveProperty(
    '--site-highlight-small'
  );
  const style = vars({ ...paper, highlightColor: orange });
  expect(style['--site-highlight-color']).toBe(orange);
  expect(style['--site-highlight-small']).toBe(
    highlightSmallColor(orange, paper)
  );
});

test('an Auto page writes a shade for each version', () => {
  const style = vars({ ...paper, scheme: 'auto', highlightColor: orange });
  expect(style['--site-highlight-small']).toBeUndefined();
  expect(style['--site-light-highlight-small']).toBe(
    highlightSmallColor(orange, paper)
  );
  // It reads on the dark version as it is.
  expect(style['--site-dark-highlight-small']).toBe(orange);
});

test('a section’s own colour is shaded for its own place on this page', () => {
  const card = (highlightColor?: string) =>
    createElement(LinkCard, {
      title: 'New drop today',
      highlight: 'today',
      href: 'https://example.com',
      ...(highlightColor ? { highlightColor } : {}),
    } as Parameters<typeof LinkCard>[0]);
  const drawn = html({ ...paper, highlightColor: '#2255CC' }, card(orange));
  expect(drawn).toContain(`--site-highlight-color:${orange}`);
  expect(drawn).toMatch(/--site-highlight-small:#[0-9a-f]{6}/i);
  // One that reads says itself, so the page's shade never lands on it.
  const reads = html({ ...paper, highlightColor: orange }, card('#2255CC'));
  expect(reads).toContain('--site-highlight-small:#2255CC');
  const auto = html({ ...paper, scheme: 'auto' }, card(orange));
  expect(auto).toContain('data-highlight-small=""');
  expect(auto).toContain('--site-dark-highlight-small:');
  // With no colour of its own it writes nothing.
  expect(html(paper, card())).not.toContain('highlight-small:');
});

test('titles draw the colour, smaller words the shade', () => {
  expect(HIGHLIGHT_IN_TITLE_CLASS).not.toContain('--site-highlight-small');
  for (const small of [HIGHLIGHT_CLASS, HIGHLIGHT_IN_TEXT_CLASS]) {
    expect(small).toContain('var(--site-highlight-small,');
  }
  const title = html(
    paper,
    createElement(LinkCard, {
      title: 'New drop today',
      highlight: 'today',
      href: 'https://example.com',
    })
  );
  expect(title).toContain('--site-highlight-title');
  const text = html(
    paper,
    createElement(TextBlock, {
      text: 'New drop today',
      highlight: 'today',
    } as Parameters<typeof TextBlock>[0])
  );
  expect(text).toContain('--site-highlight-small');
  expect(text).not.toContain('--site-highlight-title');
});
