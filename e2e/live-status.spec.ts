import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from '@playwright/test';
import { CreatorTheme, LiveStatus } from '../src';

/*
 * The longest name a Twitch channel can have, in its widest letters, breaks
 * inside the card on the narrowest phone, and "Live now" stays whole on its
 * own line beside it.
 */

const NAME = 'WWWWWWWWWWWWWWWWWWWWWWWWW';

for (const dir of ['ltr', 'rtl'] as const)
  for (const live of [true, false])
    test(`a long channel name stays inside the card, ${dir}, ${live ? 'live' : 'offline'}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 800 });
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
              createElement(LiveStatus, {
                data: {
                  live,
                  channel: NAME,
                  url: 'https://www.twitch.tv/example',
                  title: NAME.repeat(3),
                },
              })
            )
          ),
        }
      );
      const seen = await page
        .locator('#drawn-test [data-block="live-status"]')
        .evaluate((card) => {
          const { left, right } = card.getBoundingClientRect();
          const status = card.querySelector('[data-part="status"]')!;
          return {
            inside: [...card.querySelectorAll('*')].every((one) => {
              const box = one.getBoundingClientRect();
              return box.left >= left - 1 && box.right <= right + 1;
            }),
            spills: [...card.querySelectorAll('h3, p')].some(
              (one) => one.scrollWidth > one.clientWidth + 1
            ),
            lines: status.getClientRects().length,
            pageScrolls:
              document.documentElement.scrollWidth >
              document.documentElement.clientWidth,
          };
        });
      expect(seen).toEqual({
        inside: true,
        spills: false,
        lines: 1,
        pageScrolls: false,
      });
    });
