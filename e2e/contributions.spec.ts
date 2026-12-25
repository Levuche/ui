import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from '@playwright/test';
import { ContributionGraph, CreatorTheme } from '../src';

/*
 * A year of contributions is wider than a phone. What shows first is the
 * newest weeks, the ones the current streak is about, in both reading
 * directions, and a year that fits starts at the card's own side. A
 * section set to Centre or End never makes the page wider than the screen.
 */

const WEEKS = 53;
const data = {
  weeks: Array.from({ length: WEEKS }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => (week + day) % 5)
  ),
  total: 700,
  currentStreak: 4,
  longestStreak: 4,
};

const CASES = (['ltr', 'rtl'] as const).flatMap((dir) =>
  (['start', 'center', 'end'] as const).map((align) => ({ dir, align }))
);

for (const { dir, align } of CASES)
  for (const width of [320, 390, 1280])
    test(`the newest weeks show first, ${dir}, ${align}, ${width} px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/');
      await page.evaluate(
        ({ html, dir }) => {
          const box = document.createElement('div');
          box.id = 'drawn-test';
          box.dir = dir;
          box.innerHTML = html;
          document.body.replaceChildren(box);
        },
        {
          dir,
          html: renderToStaticMarkup(
            createElement(
              CreatorTheme,
              { theme: {} },
              createElement(ContributionGraph, { data, align })
            )
          ),
        }
      );
      const seen = await page
        .locator('#drawn-test [data-block="contribution-graph"] [aria-hidden]')
        .first()
        .evaluate((scroller) => {
          const days = [...scroller.firstElementChild!.children];
          const box = scroller.getBoundingClientRect();
          const inside = (day: Element) => {
            const { left, right } = day.getBoundingClientRect();
            return left >= box.left - 1 && right <= box.right + 1;
          };
          const first = days[0]!.getBoundingClientRect();
          return {
            fits: scroller.scrollWidth <= scroller.clientWidth,
            newest: inside(days.at(-1)!),
            oldest: inside(days[0]!),
            fromStart: Math.round(
              getComputedStyle(scroller).direction === 'rtl'
                ? box.right - first.right
                : first.left - box.left
            ),
            pageScrolls:
              document.documentElement.scrollWidth >
              document.documentElement.clientWidth,
          };
        });
      expect(seen.newest).toBe(true);
      expect(seen.pageScrolls).toBe(false);
      if (seen.fits) expect(seen.fromStart).toBe(0);
      else expect(seen.oldest).toBe(false);
      expect(seen.fits).toBe(width === 1280);
    });
