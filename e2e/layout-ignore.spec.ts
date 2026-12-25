import { readFileSync, readdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  CreatorTheme,
  GoalTracker,
  LogoStrip,
  ProgressList,
  TextStrip,
} from '../src';

/*
 * Parts drawn past their box on purpose carry `data-layout-ignore`, so the
 * layout checks on levuche.com and in the app (`e2e/layout.ts` there, which
 * skips anything inside such a part) leave them out (ui#428): the moving
 * row of Scrolling words and of a scrolling Logo strip, and the slid-back
 * fill of a smooth bar. Nothing else is marked, so the words around them
 * are still checked.
 */

const LOGO = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 10"><rect width="40" height="10"/></svg>'
)}`;

const draw = (el: ReactElement) =>
  renderToStaticMarkup(
    createElement(CreatorTheme, { theme: { scheme: 'light' } }, el)
  );

const ignored = (html: string) =>
  [...html.matchAll(/data-layout-ignore="([^"]*)"/g)].map((m) => m[1]);

const STRIP = createElement(TextStrip, {
  items: ['New reel every Friday', 'Presets 30% off', 'Free shipping'],
});
const LOGOS = (mode: 'still' | 'scroll') =>
  createElement(LogoStrip, {
    mode,
    logos: ['Vogue', 'Wired', 'Monocle', 'Kinfolk'].map((alt) => ({
      src: LOGO,
      alt,
    })),
  });
const GOAL = (bar: 'smooth' | 'steps') =>
  createElement(GoalTracker, {
    title: 'New camera fund',
    current: 640,
    target: 2000,
    currency: 'USD',
    bar,
  });
const LIST = (bar: 'smooth' | 'steps') =>
  createElement(ProgressList, {
    bar,
    items: [
      { label: 'Script', value: 100 },
      { label: 'Filming', value: 40 },
    ],
  });

test('the moving row of Scrolling words is marked, its box only', () => {
  const html = draw(STRIP);
  expect(ignored(html)).toEqual(['marquee']);
  expect(html).toMatch(
    /data-layout-ignore="marquee"[^>]*class="[^"]*mask-fade-x/
  );
});

test('a scrolling Logo strip marks its moving row; a still one marks nothing', () => {
  expect(ignored(draw(LOGOS('scroll')))).toEqual(['marquee']);
  expect(ignored(draw(LOGOS('still')))).toEqual([]);
});

test('a smooth bar marks its fill; a bar in steps marks nothing', () => {
  expect(ignored(draw(GOAL('smooth')))).toEqual(['clipped fill']);
  expect(ignored(draw(GOAL('steps')))).toEqual([]);
  expect(ignored(draw(LIST('smooth')))).toEqual([
    'clipped fill',
    'clipped fill',
  ]);
  expect(ignored(draw(LIST('steps')))).toEqual([]);
});

test('the fill is inside the bar, so the bar and its words are still checked', () => {
  const html = draw(GOAL('smooth'));
  const bar = html.indexOf('role="progressbar"');
  const fill = html.indexOf('data-layout-ignore');
  expect(bar).toBeGreaterThan(-1);
  expect(fill).toBeGreaterThan(bar);
  expect(html.slice(bar, fill)).not.toContain('data-layout-ignore');
});

test.describe('in a browser', () => {
  const CSS = () =>
    readdirSync('gallery-dist/assets')
      .filter((file) => file.endsWith('.css'))
      .map((file) => readFileSync(`gallery-dist/assets/${file}`, 'utf8'))
      .join('\n');

  async function show(page: Page, el: ReactElement, width = 320) {
    await page.setContent(
      `<!doctype html><html><head><style>${CSS()}</style></head><body style="margin:0;width:${width}px">${draw(el)}</body></html>`
    );
  }

  test('the marked box is the one whose row runs past it', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await show(page, STRIP);
    const sizes = await page
      .locator('[data-layout-ignore="marquee"]')
      .evaluate((box) => ({
        box: box.clientWidth,
        row: (box.firstElementChild as HTMLElement).scrollWidth,
      }));
    expect(sizes.row).toBeGreaterThan(sizes.box);
  });

  test('the marked fill sits past the start of its track at 32%', async ({
    page,
  }) => {
    await show(page, GOAL('smooth'));
    const { fill, track } = await page.evaluate(() => {
      const fillEl = document.querySelector(
        '[data-layout-ignore="clipped fill"]'
      )!;
      return {
        fill: fillEl.getBoundingClientRect().left,
        track: fillEl.parentElement!.getBoundingClientRect().left,
      };
    });
    expect(fill).toBeLessThan(track);
  });
});
