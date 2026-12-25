import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test, type Page } from '@playwright/test';
import { CreatorTheme, contrastRatio, initials, lookTheme } from '../src';
import { SITE_LOOK_NAMES } from '../src/system/looks';
import { BLOCK_TONES } from '../src/system/look';
import {
  BLOCKS,
  BLOCK_COMPONENT,
  appProps,
  sampleProps,
} from './setting-samples';

/*
 * Three faults a creator could choose their way into (app#1510), each on
 * every block in a real browser: a section with its words centred or at the
 * end whose list shrank to a sliver, a box inside a coloured card whose
 * words were too faint, and a word longer than the card running out of it.
 */

/** Draws `node` at the top of the gallery page, in a page of this theme. */
async function draw(page: Page, node: ReactNode, theme = {}) {
  const html = renderToStaticMarkup(
    createElement(CreatorTheme, { theme }, node)
  );
  if (!page.url().startsWith('http')) await page.goto('/');
  await page.evaluate((html) => {
    document.querySelector('#drawn-test')?.remove();
    const box = document.createElement('div');
    box.id = 'drawn-test';
    box.innerHTML = html;
    document.body.replaceChildren(box);
  }, html);
}

const every = (more: Record<string, unknown>) =>
  BLOCKS.map((block) =>
    createElement(BLOCK_COMPONENT(block), {
      key: block.id,
      ...appProps(block),
      ...sampleProps(block.settings, block.id),
      ...more,
    })
  );

for (const align of ['center', 'end'] as const)
  test(`a list keeps its width in a section set to ${align}`, async ({
    page,
  }) => {
    await draw(page, every({ align }));
    // A part that lays itself out by its own width has none of its own to
    // shrink to, so inside a section set to a side it must fill it.
    const narrow = await page
      .locator('#drawn-test [data-block]')
      .evaluateAll((blocks) =>
        blocks.flatMap((block) => {
          const style = getComputedStyle(block);
          const room =
            block.clientWidth -
            parseFloat(style.paddingLeft) -
            parseFloat(style.paddingRight);
          return [...block.children].flatMap((part) => {
            const own = getComputedStyle(part);
            const fills =
              own.containerType !== 'normal' ||
              part.matches(
                '[data-items]:not([data-items="stack"]), [data-items-frame]'
              );
            const width = part.getBoundingClientRect().width;
            return fills && own.position !== 'absolute' && width < room - 2
              ? [
                  `${block.getAttribute('data-block')}: ${Math.round(width)} of ${Math.round(room)} px`,
                ]
              : [];
          });
        })
      );
    expect(narrow).toEqual([]);
  });

test('words in a box inside a coloured card can be read, in every look', async ({
  page,
}) => {
  const card = (tone: string, more = {}) =>
    createElement(
      BLOCK_COMPONENT(BLOCKS.find((block) => block.id === 'top-picks')!),
      {
        key: `${tone}${JSON.stringify(more)}`,
        tone,
        picks: [{ name: 'The kiln I use', href: 'https://example.com/kiln' }],
        ...more,
      }
    );
  // The colours fixContrast leaves only just readable are the hard ones.
  const surfaces = ['#0f766e', '#c2410c', '#ffd166', '#767676'];
  for (const name of SITE_LOOK_NAMES)
    for (const scheme of ['light', 'dark'] as const) {
      await draw(
        page,
        [
          ...BLOCK_TONES.map((tone) => card(tone)),
          ...surfaces.map((color) =>
            card('surface', { surface: { fill: 'solid', color } })
          ),
        ],
        { ...lookTheme(name, scheme), scheme }
      );
      const boxes = await page
        .locator('#drawn-test [data-part="link-row"]')
        .evaluateAll((rows) => {
          // What's really behind the words: the page, the card, the box.
          const canvas = document.createElement('canvas');
          canvas.width = canvas.height = 1;
          const pen = canvas.getContext('2d', { willReadFrequently: true })!;
          const hex = () =>
            `#${[...pen.getImageData(0, 0, 1, 1).data.slice(0, 3)]
              .map((part) => part.toString(16).padStart(2, '0'))
              .join('')}`;
          return rows.map((row) => {
            const card = row.closest('[data-block]')!;
            const site = row.closest('[data-site]')!;
            pen.fillStyle = '#fff';
            pen.fillRect(0, 0, 1, 1);
            for (const layer of [site, card, row]) {
              pen.fillStyle = getComputedStyle(layer).backgroundColor;
              pen.fillRect(0, 0, 1, 1);
            }
            const behind = hex();
            pen.fillStyle = getComputedStyle(
              row.querySelector('[data-part="name"]')!
            ).color;
            pen.fillRect(0, 0, 1, 1);
            return {
              name: `${card.getAttribute('data-tone')} ${card.getAttribute('data-surface') ?? ''}`,
              behind,
              words: hex(),
            };
          });
        });
      expect(boxes).toHaveLength(BLOCK_TONES.length + surfaces.length);
      for (const { name: tone, behind, words } of boxes)
        expect(
          contrastRatio(words, behind),
          `${name}, ${scheme}, ${tone}: ${words} on ${behind}`
        ).toBeGreaterThanOrEqual(4.5);
    }
});

test('a link on a quiet or pressed-in card can be read, in every look', async ({
  page,
}) => {
  const themes = [
    ...SITE_LOOK_NAMES.flatMap((name) =>
      (['light', 'dark'] as const).map((scheme) => ({
        ...lookTheme(name, scheme),
        scheme,
      }))
    ),
    // A creator's link that only just passes on the page itself.
    {
      scheme: 'light' as const,
      colors: { bg: '#ffffff', text: '#111111', link: '#767676' },
    },
  ];
  for (const theme of themes) {
    await draw(
      page,
      (['muted', 'inset'] as const).map((tone) =>
        createElement(
          BLOCK_COMPONENT(BLOCKS.find((block) => block.id === 'text-block')!),
          { key: tone, tone, text: 'Hello' }
        )
      ),
      theme
    );
    const pairs = await page
      .locator('#drawn-test [data-block]')
      .evaluateAll((cards) => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 1;
        const pen = canvas.getContext('2d', { willReadFrequently: true })!;
        const hex = (colour: string) => {
          pen.fillStyle = colour;
          pen.fillRect(0, 0, 1, 1);
          return `#${[...pen.getImageData(0, 0, 1, 1).data.slice(0, 3)]
            .map((part) => part.toString(16).padStart(2, '0'))
            .join('')}`;
        };
        return cards.map((card) => {
          const link = document.createElement('i');
          link.style.color = 'var(--site-link)';
          card.append(link);
          return [
            hex(getComputedStyle(link).color),
            hex(getComputedStyle(card).backgroundColor),
          ] as const;
        });
      });
    expect(pairs).toHaveLength(2);
    for (const [link, card] of pairs)
      expect(
        contrastRatio(link, card),
        `${JSON.stringify(theme.colors)}: ${link} on ${card}`
      ).toBeGreaterThanOrEqual(4.5);
  }
});

test('a word longer than the card breaks inside it', async ({ page }) => {
  const LONG = 'Donaudampfschifffahrtsgesellschaftskapitänsmützenabzeichen';
  const props: Record<string, Record<string, unknown>> = {
    'top-picks': {
      picks: [
        {
          name: LONG,
          note: LONG,
          href: 'https://example.com/a',
          image: null,
          price: '₹1,24,99,999.00',
          affiliate: true,
        },
      ],
    },
    'event-list': {
      data: [{ title: LONG, date: 'Sat 6 Feb', venue: LONG, city: LONG }],
    },
    'locked-link': {
      label: LONG,
      mode: 'warning',
      message: LONG,
      href: 'https://example.com/a',
    },
    'package-stats': {
      data: {
        name: `@${LONG}/core`,
        version: '10.24.113-beta.7',
        weeklyDownloads: 98_765_432,
        url: 'https://www.npmjs.com/package/core',
      },
    },
    'membership-card': {
      title: LONG,
      price: '$9',
      perks: [LONG],
      featured: true,
      href: 'https://example.com/a',
    },
    'booking-card': {
      title: LONG,
      duration: LONG,
      price: '$1,260.00',
      href: 'https://example.com/a',
    },
    'map-card': {
      place: LONG,
      address: LONG,
      hours: [{ days: LONG, time: '9:00–17:00' }],
    },
    'newsletter-band': { title: LONG, buttonLabel: LONG },
  };
  await page.setViewportSize({ width: 320, height: 900 });
  await draw(
    page,
    BLOCKS.filter((block) => block.id in props).map((block) =>
      createElement(BLOCK_COMPONENT(block), {
        key: block.id,
        ...props[block.id],
      })
    )
  );
  const out = await page
    .locator('#drawn-test [data-block]')
    .evaluateAll((blocks) =>
      blocks.map((block) => [
        block.getAttribute('data-block'),
        Math.max(0, block.scrollWidth - block.clientWidth - 1),
      ])
    );
  expect(out).toHaveLength(Object.keys(props).length);
  expect(out.filter(([, over]) => over)).toEqual([]);
  // The pick's words keep room to read: its price goes below them.
  const words = await page
    .locator('#drawn-test [data-block="top-picks"] [data-part="name"]')
    .evaluate((name) => name.getBoundingClientRect().width);
  expect(words).toBeGreaterThan(100);
});

test('a sign-up button goes below its box only where it has no room', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  const band = BLOCKS.find((block) => block.id === 'newsletter-band')!;
  const beside = async (buttonLabel: string) => {
    await draw(
      page,
      createElement(BLOCK_COMPONENT(band), { title: 'News', buttonLabel })
    );
    const [input, button] = await Promise.all(
      ['input[type="email"]', 'button[type="submit"]'].map((one) =>
        page.locator(`#drawn-test ${one}`).boundingBox()
      )
    );
    return Math.abs(input!.y - button!.y) < 2;
  };
  expect(await beside('Subscribe')).toBe(true);
  expect(await beside('Join the reading club today')).toBe(false);
});

test('initials are whole letters, never half an emoji', () => {
  expect(initials('Desi Origins')).toBe('DO');
  expect(initials('😀 Priya')).toBe('😀P');
  expect(initials('😀<b>&" Page')).toBe('BP');
  expect(initials('(new) shop')).toBe('NS');
  expect(initials('')).toBe('');
});
