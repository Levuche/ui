import { readFileSync, readdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  BLOCKS,
  cleanHeaderStyle,
  CreatorHeader,
  CreatorTheme,
  type HeaderStyle,
} from '../src';

/*
 * The creator header's own details (ui#314): a ring and gap around the
 * photo, the tick on the photo with its size and line, and the name's
 * exact size and spacing. A header without them draws as before.
 */

const PHOTO = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#7c3aed"/></svg>'
)}`;

/** The test's header, with settings only. */
const TEST: HeaderStyle = {
  ringColor: '#DC6530',
  ringWidth: 3,
  gap: 4,
  gapColor: '#FFF4E0',
  tickPlace: 'photo',
  tickSize: 26,
  tickLine: '#FFF4E0',
  tickLineWidth: 3,
  nameSize: 27,
  nameSpacing: -1.1,
};

const header = (headerStyle?: HeaderStyle, extra: object = {}) =>
  h(CreatorHeader, {
    name: 'Ana Lima',
    avatar: PHOTO,
    avatarSize: 96,
    verified: true,
    verifiedColor: '#0B99F6',
    headerStyle,
    ...extra,
  } as never);

test('a header without the details draws exactly as it did', () => {
  expect(renderToStaticMarkup(header())).toBe(
    renderToStaticMarkup(header({ tickPlace: 'name' } as HeaderStyle))
  );
  const html = renderToStaticMarkup(header());
  for (const mark of [
    'data-photo-ring',
    'data-tick-own',
    'data-tick-on-photo',
    '--photo-',
  ])
    expect(html).not.toContain(mark);
});

test('the details are checked and brought within their limits', () => {
  expect(
    cleanHeaderStyle({
      ringColor: 'url(x)',
      ringWidth: 20,
      gap: -2,
      tickPlace: 'sky',
      tickSize: 99,
      nameSize: 4,
      nameSpacing: -1.13,
    })
  ).toEqual({
    ringWidth: 8,
    gap: 0,
    tickSize: 40,
    nameSize: 16,
    nameSpacing: -1.1,
  });
  expect(cleanHeaderStyle({ tickPlace: 'name' })).toBeNull();
});

test('the setting is on the header’s Style tab', () => {
  const field = BLOCKS.find((b) => b.id === 'creator-header')!.settings.find(
    (s) => s.name === 'headerStyle'
  ) as unknown as { panel?: string; fields?: { name: string }[] };
  expect(field.panel).toBe('style');
  expect(field.fields!.map((f) => f.name)).toEqual(Object.keys(TEST));
});

const CSS = readdirSync('gallery-dist/assets')
  .filter((file) => file.endsWith('.css'))
  .map((file) => readFileSync(`gallery-dist/assets/${file}`, 'utf8'))
  .join('\n');

async function show(
  page: Page,
  element: ReturnType<typeof header>,
  dir = 'ltr'
) {
  await page.setContent(
    `<!doctype html><html dir="${dir}"><head><style>${CSS}</style></head><body style="margin:0;width:390px">${renderToStaticMarkup(
      h(CreatorTheme, { theme: { scheme: 'light' } }, element)
    )}</body></html>`
  );
}

test.describe('in a browser', () => {
  test('the test’s header, with settings only', async ({ page }) => {
    await show(page, header(TEST));
    const got = await page.evaluate(() => {
      const photo = document.querySelector<HTMLElement>('[data-avatar]')!;
      const tick = document.querySelector<HTMLElement>('[data-tick-on-photo]')!;
      const name = document.querySelector<HTMLElement>('h1')!;
      const p = photo.getBoundingClientRect();
      const t = tick.getBoundingClientRect();
      return {
        photo: p.width,
        shadow: getComputedStyle(photo).boxShadow,
        tick: t.width,
        tickLine: getComputedStyle(tick).borderTopWidth,
        tickLabel: tick.getAttribute('aria-label'),
        tickHidden: tick.getAttribute('aria-hidden'),
        // The tick sits on the photo's bottom end corner.
        tickOnPhoto:
          t.right <= p.right + 1 &&
          t.bottom <= p.bottom + 1 &&
          t.left > p.left + p.width / 2,
        tickInName: name.querySelector('[data-tick]') !== null,
        nameSize: getComputedStyle(name).fontSize,
        nameSpacing: parseFloat(getComputedStyle(name).letterSpacing),
        // The ring's room is kept clear: the name starts under it.
        clear: name.getBoundingClientRect().top >= p.bottom + 7,
      };
    });
    expect(got).toMatchObject({
      photo: 96,
      tick: 26,
      tickLine: '3px',
      // A plain mark: screen readers skip it, nothing says "Verified" (#295).
      tickLabel: null,
      tickHidden: 'true',
      tickOnPhoto: true,
      tickInName: false,
      nameSize: '27px',
      clear: true,
    });
    expect(got.nameSpacing).toBeCloseTo(-1.1, 1);
    expect(got.shadow).toContain('rgb(255, 244, 224) 0px 0px 0px 4px');
    expect(got.shadow).toContain('rgb(220, 101, 48) 0px 0px 0px 7px');
  });

  test('on the photo, the tick stays on the end side in right-to-left text', async ({
    page,
  }) => {
    await show(page, header(TEST), 'rtl');
    const onLeft = await page.evaluate(() => {
      const p = document
        .querySelector('[data-avatar]')!
        .getBoundingClientRect();
      const t = document
        .querySelector('[data-tick-on-photo]')!
        .getBoundingClientRect();
      return t.right < p.left + p.width / 2;
    });
    expect(onLeft).toBe(true);
  });

  for (const dir of ['ltr', 'rtl'])
    for (const tickSize of [undefined, 40])
      test(`the tick stays after a long name’s last word (#560), ${dir}, ${tickSize ?? 'usual'} size`, async ({
        page,
      }) => {
        // Every width, so the last word meets the line's end at some of them.
        for (let width = 220; width <= 380; width += 8) {
          await show(
            page,
            h(
              'div',
              { style: { width } },
              header(tickSize ? { tickSize } : undefined, {
                name: 'The Long Way Round and Back',
                nameSize: 'lg',
                badge: 'New',
              })
            ),
            dir
          );
          const got = await page.evaluate(() => {
            const name = document.querySelector('h1 [data-part="name"]')!;
            const lines = [...name.getClientRects()];
            const last = lines[lines.length - 1]!;
            const tick = document
              .querySelector('h1 [data-tick]')!
              .getBoundingClientRect();
            const head = document.querySelector('h1')!.getBoundingClientRect();
            const rtl = document.documentElement.dir === 'rtl';
            const middle = (tick.top + tick.bottom) / 2;
            return {
              lines: lines.length,
              gap: rtl ? last.left - tick.right : tick.left - last.right,
              onLastLine: middle > last.top && middle < last.bottom,
              inside:
                tick.left >= head.left - 1 && tick.right <= head.right + 1,
            };
          });
          expect(got.lines, `${width}`).toBeGreaterThan(1);
          expect(got.gap, `${width}`).toBeCloseTo(6, 0);
          expect(got, `${width}`).toMatchObject({
            onLastLine: true,
            inside: true,
          });
        }
      });

  test('a badge under a long name follows the header’s align (#560)', async ({
    page,
  }) => {
    const middle = async (align: string) => {
      await show(
        page,
        h(
          'div',
          { style: { width: 300 } },
          header(undefined, {
            name: 'The Long Way Round and Back',
            nameSize: 'xl',
            badge: 'New episode every Friday',
            align,
          })
        )
      );
      return page.evaluate(() => {
        const head = document.querySelector('h1')!.getBoundingClientRect();
        const badge = document
          .querySelector('h1 [data-part="tag"]')!
          .getBoundingClientRect();
        return {
          start: badge.left - head.left,
          end: head.right - badge.right,
        };
      });
    };
    const center = await middle('center');
    expect(center.start).toBeGreaterThan(5);
    expect(Math.abs(center.start - center.end)).toBeLessThan(2);
    expect((await middle('start')).start).toBeCloseTo(0, 0);
    expect((await middle('end')).end).toBeCloseTo(0, 0);
  });

  test('a tick with its own size keeps its check inside it', async ({
    page,
  }) => {
    await show(page, header({ tickSize: 32 }));
    const [tick, check] = await page.evaluate(() => {
      const t = document.querySelector<HTMLElement>('[data-tick-own]')!;
      return [
        t.offsetWidth,
        t.querySelector('svg')!.getBoundingClientRect().width,
      ];
    });
    expect(tick).toBe(32);
    expect(check).toBeCloseTo(32 * 0.55, 0);
  });
});
