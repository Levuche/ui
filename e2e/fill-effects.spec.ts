import { readFileSync, readdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { createElement as h, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  ActionCard,
  BLOCKS,
  buttonStyleIssue,
  buttonStyleProps,
  cleanButtonStyle,
  cleanRowStyle,
  CreatorTheme,
  EDGE_SHAPES,
  GlobeIcon,
  LinkList,
  rowStyleIssue,
  rowStyleProps,
  type ButtonStyle,
  type RowStyle,
} from '../src';

/*
 * A row's and a button's shadow, see-through or frosted fill (ui#365) and
 * shaped edges (ui#366), from fill-effects.ts. A section without them
 * writes nothing new, so a page saved before draws exactly as it did.
 */

const list = (rowStyle?: RowStyle) =>
  h(LinkList, {
    marker: 'arrow',
    rowStyle,
    links: [
      { label: 'My site', href: 'https://example.com/a', icon: h(GlobeIcon) },
      { label: 'Shop', href: 'https://example.com/b', icon: h(GlobeIcon) },
    ],
  } as never);

const card = (buttonStyle?: ButtonStyle) =>
  h(ActionCard, {
    href: 'https://example.com',
    title: 'Book a call',
    buttonLabel: 'Book now',
    buttonStyle,
  } as never);

/** A hard black shadow offset down and right, on white pill rows. */
const HARD: RowStyle = {
  fill: '#FFFFFF',
  line: '#000000',
  lineWidth: 2,
  radius: 32,
  shadowColor: '#000000',
  shadowX: 4,
  shadowY: 4,
};

/** Frosted dark glass over a photo. */
const FROSTED: RowStyle = { fill: '#14121C', fillOpacity: 45, frost: 12 };

test.describe('settings and HTML', () => {
  test('a page saved before draws exactly as before', () => {
    // The style's own fields alone write what they wrote before ui#365.
    expect(rowStyleProps({ fill: '#FFFCF7', radius: 18 })).toEqual({
      style: {
        '--row-fill': '#FFFCF7',
        '--row-ink': '#14121c',
        '--row-radius': '1.125rem',
      },
      'data-row-style': 'fill radius',
    });
    expect(buttonStyleProps({ fill: '#FFF8F1', radius: 12 })).toEqual({
      style: { '--button-fill': '#FFF8F1', '--button-radius': '0.75rem' },
      'data-button-style': 'fill radius',
    });
    for (const element of [list(), card()]) {
      const html = renderToStaticMarkup(element);
      expect(html).not.toMatch(/--(row|button)-(shadow|frost|edge)/);
      expect(html).not.toMatch(/\b(see-through|edge|frost)\b/);
    }
  });

  test('every value is checked and brought within its limits', () => {
    expect(
      cleanRowStyle({
        shadowColor: '#000',
        shadowBlur: 99,
        shadowX: -80,
        shadowY: 2.4,
        fillOpacity: 40,
        frost: 12,
        edge: 'torn',
        edgeDepth: 40,
      })
    ).toEqual({
      shadowColor: '#000',
      shadowOpacity: 100,
      shadowBlur: 64,
      shadowX: -32,
      shadowY: 2,
      edge: 'torn',
      edgeDepth: 12,
    });
    // A shadow needs its colour, a see-through or frosted fill a fill, and
    // a straight edge is today's, so it's left out.
    expect(
      cleanRowStyle({
        shadowBlur: 8,
        fillOpacity: 50,
        frost: 8,
        edge: 'straight',
        edgeDepth: 4,
      })
    ).toBeNull();
    expect(cleanRowStyle({ edge: 'bubbly' })).toBeNull();
    expect(cleanRowStyle({ shadowColor: 'url(x)' })).toBeNull();
    expect(cleanRowStyle({ fill: '#fff', fillOpacity: 100 })).toEqual({
      fill: '#fff',
    });
    expect(cleanRowStyle({ fill: '#fff', fillOpacity: 1 })).toMatchObject({
      fillOpacity: 10,
    });
    expect(cleanButtonStyle({ edge: 'wavy' })).toEqual({
      edge: 'wavy',
      edgeDepth: 6,
    });
  });

  test('a shadow is written as a section surface shadow is', () => {
    const { style, 'data-row-style': words } = rowStyleProps({
      shadowColor: '#7b2cbf',
      shadowOpacity: 40,
      shadowBlur: 18,
      shadowY: 8,
    });
    expect(style).toEqual({
      '--row-shadow':
        '0px 8px 18px color-mix(in srgb, #7b2cbf 40%, transparent)',
    });
    expect(words).toBe('shadow');
  });

  test('a hard shadow says how far a press moves the row', () => {
    const { style, 'data-row-style': words } = rowStyleProps(HARD);
    expect(words!.split(' ')).toEqual(
      expect.arrayContaining(['shadow', 'shadow-hard', 'fill', 'line'])
    );
    expect(style).toMatchObject({
      '--row-shadow': '4px 4px 0px #000000',
      '--row-shadow-pressed': '2px 2px 0px #000000',
      '--row-press': '2px 2px',
    });
    // A soft shadow doesn't move.
    expect(
      rowStyleProps({ shadowColor: '#000', shadowBlur: 12, shadowY: 6 })[
        'data-row-style'
      ]
    ).toBe('shadow');
  });

  test('a see-through fill keeps the page’s words under 60%', () => {
    const glass = rowStyleProps(FROSTED);
    expect(glass['data-row-style']).toBe('see-through frost');
    expect(glass.style).toEqual({
      '--row-fill': 'color-mix(in srgb, #14121C 45%, transparent)',
      '--row-frost': '12px',
    });
    // Mostly solid: the words take the ink picked for the fill.
    const mostly = rowStyleProps({ fill: '#14121C', fillOpacity: 80 });
    expect(mostly['data-row-style']).toBe('fill');
    expect(mostly.style).toMatchObject({ '--row-ink': '#ffffff' });
    expect(
      buttonStyleProps({ fill: '#ffffff', fillOpacity: 30, frost: 6 })
    ).toEqual({
      style: {
        '--button-fill': 'color-mix(in srgb, #ffffff 30%, transparent)',
        '--button-frost': '6px',
      },
      'data-button-style': 'fill frost',
    });
  });

  test('the contrast check reads a see-through fill over what’s behind it', () => {
    // White at 47% over black is a mid grey: neither ink reaches 4.5:1.
    expect(rowStyleIssue({ fill: '#ffffff', fillOpacity: 47 })).toBeNull();
    expect(
      rowStyleIssue({ fill: '#ffffff', fillOpacity: 47 }, { behind: '#000000' })
    ).toMatch(/see-through fill over the background/);
    expect(
      rowStyleIssue({ fill: '#ffffff', fillOpacity: 90 }, { behind: '#000000' })
    ).toBeNull();
    expect(
      buttonStyleIssue(
        { fill: '#ffffff', ink: '#14121c', fillOpacity: 20 },
        { behind: '#14121c' }
      )
    ).toMatchObject({ ratio: expect.any(Number) });
    expect(
      buttonStyleIssue({ fill: '#ffffff', ink: '#14121c', fillOpacity: 20 })
    ).toBeNull();
  });

  test('each edge shape writes its word and depth', () => {
    for (const edge of EDGE_SHAPES.filter((shape) => shape !== 'straight')) {
      const props = rowStyleProps({ edge, edgeDepth: 8 });
      expect(props['data-row-style']).toBe(`edge edge-${edge}`);
      expect(props.style).toEqual({ '--row-edge-depth': '8px' });
      expect(buttonStyleProps({ edge })['data-button-style']).toBe(
        `edge edge-${edge}`
      );
    }
  });

  test('the settings are on rows and buttons, on the Style tab', () => {
    const names = [
      'fillOpacity',
      'frost',
      'shadowColor',
      'shadowOpacity',
      'shadowBlur',
      'shadowX',
      'shadowY',
      'edge',
      'edgeDepth',
    ];
    for (const [id, group] of [
      ['link-list', 'rowStyle'],
      ['link-card', 'rowStyle'],
      ['action-card', 'buttonStyle'],
      ['featured-link', 'buttonStyle'],
    ] as const) {
      const field = BLOCKS.find((block) => block.id === id)!.settings.find(
        (setting) => setting.name === group
      ) as { panel?: string; fields: { name: string }[] } | undefined;
      expect(field, `${id} ${group}`).toBeDefined();
      expect(field!.panel).toBe('style');
      const own = field!.fields.map((f) => f.name);
      for (const name of names) expect(own, `${id} ${group}`).toContain(name);
    }
  });

  test('the edges are fixed shapes, the same on every visit', () => {
    const css = readFileSync('src/tokens.css', 'utf8');
    for (const edge of ['wavy', 'scalloped', 'zigzag', 'torn'])
      expect(css).toContain(`[data-row-style~='edge-${edge}']`);
    // No random value or script draws them.
    expect(css).not.toMatch(/random\(/);
  });
});

const CSS = () =>
  readdirSync('gallery-dist/assets')
    .filter((file) => file.endsWith('.css'))
    .map((file) => readFileSync(`gallery-dist/assets/${file}`, 'utf8'))
    .join('\n');

async function show(
  page: Page,
  element: ReactNode,
  { scheme = 'light', behind = '' }: { scheme?: string; behind?: string } = {}
) {
  await page.setContent(
    `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,minimum-scale=1"><style>${CSS()}</style></head><body style="margin:0;width:390px;padding:24px;${behind}">${renderToStaticMarkup(
      h(CreatorTheme, { theme: { scheme } } as never, element)
    )}</body></html>`
  );
}

/**
 * The share of dark pixels along an element's bottom edge, from what the
 * browser drew: a `filter` value can be right while a mask cuts it off.
 */
async function darkAlongBottom(
  page: Page,
  target: ReturnType<Page['locator']>
) {
  const box = (await target.boundingBox())!;
  const shot = await page.screenshot({
    clip: { x: box.x, y: box.y + box.height - 4, width: box.width, height: 8 },
  });
  return page.evaluate(async (png) => {
    const picture = new Image();
    picture.src = `data:image/png;base64,${png}`;
    await picture.decode();
    const canvas = document.createElement('canvas');
    canvas.width = picture.width;
    canvas.height = picture.height;
    const context = canvas.getContext('2d')!;
    context.drawImage(picture, 0, 0);
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    let dark = 0;
    for (let i = 0; i < data.length; i += 4)
      if (data[i]! + data[i + 1]! + data[i + 2]! < 200) dark += 1;
    return dark / (data.length / 4);
  }, shot.toString('base64'));
}

const rowOf = (page: Page) => page.locator('a[data-variant="row"]').first();

test.describe('in a browser', () => {
  test('a hard shadow draws, and shrinks as the row is pressed', async ({
    page,
  }) => {
    await show(page, list(HARD));
    const row = rowOf(page);
    expect(await row.evaluate((el) => getComputedStyle(el).boxShadow)).toBe(
      'rgb(0, 0, 0) 4px 4px 0px 0px'
    );
    const box = (await row.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    // The press eases in over the row's own short transition.
    await expect
      .poll(() =>
        row.evaluate((el) => ({
          shadow: getComputedStyle(el).boxShadow,
          translate: getComputedStyle(el).translate,
        }))
      )
      .toEqual({
        shadow: 'rgb(0, 0, 0) 2px 2px 0px 0px',
        translate: '2px 2px',
      });
    await page.mouse.up();
  });

  test('a frosted row blurs what’s behind its see-through fill', async ({
    page,
  }) => {
    await show(page, list(FROSTED), {
      behind: 'background:linear-gradient(90deg,#e66465,#9198e5)',
    });
    const drawn = await rowOf(page).evaluate((el) => {
      const s = getComputedStyle(el);
      return { fill: s.backgroundColor, frost: s.backdropFilter };
    });
    expect(drawn.fill).toMatch(/0\.45\)$|color\(srgb/);
    expect(drawn.frost).toContain('blur(12px)');
  });

  for (const edge of ['wavy', 'scalloped', 'zigzag', 'torn'] as const) {
    test(`a ${edge} edge keeps the row’s size, words and focus ring`, async ({
      page,
      isMobile,
    }) => {
      // The same row with a straight edge: its line keeps its width.
      await show(page, list(HARD));
      const plain = (await rowOf(page).boundingBox())!;
      await show(page, list({ ...HARD, edge, edgeDepth: 8 }));
      const row = rowOf(page);
      const shaped = (await row.boundingBox())!;
      expect(shaped.height).toBe(plain.height);
      expect(shaped.height).toBeGreaterThanOrEqual(isMobile ? 48 : 44);
      const drawn = await row.evaluate((el) => {
        const before = getComputedStyle(el, '::before');
        const own = getComputedStyle(el);
        const words = el.querySelector('span span, span')!;
        return {
          mask: before.maskImage || before.webkitMaskImage,
          maskedFilter: before.filter,
          filter: own.filter,
          ownShadow: own.boxShadow,
          clip: own.backgroundClip,
          // The words aren't masked: only ::before is.
          wordsMask: getComputedStyle(words).maskImage,
          ownMask: own.maskImage,
        };
      });
      expect(drawn.mask).toContain('data:image/svg+xml');
      // On the row, not on the masked ::before, which would cut it off.
      expect(drawn.filter).toContain('drop-shadow');
      expect(drawn.maskedFilter).toBe('none');
      expect(drawn.ownShadow).toBe('none');
      expect(drawn.clip).toBe('text');
      expect(drawn.ownMask).toBe('none');
      expect(drawn.wordsMask).toBe('none');
      // The focus ring is the row's own outline, which nothing masks.
      await row.focus();
      await page.keyboard.press('Tab');
      await page.keyboard.press('Shift+Tab');
      const outline = await row.evaluate(
        (el) => getComputedStyle(el).outlineStyle
      );
      expect(outline).not.toBe('none');
    });
  }

  for (const edge of ['wavy', 'scalloped', 'zigzag', 'torn'] as const) {
    test(`a ${edge} edge’s line and shadow are drawn (#560)`, async ({
      page,
    }) => {
      await show(page, list({ ...HARD, edge, edgeDepth: 8 }));
      expect(await darkAlongBottom(page, rowOf(page))).toBeGreaterThan(0.2);
      // With neither, nothing is.
      await show(page, list({ fill: '#FFFFFF', edge, edgeDepth: 8 }));
      expect(await darkAlongBottom(page, rowOf(page))).toBe(0);
    });
  }

  test('a see-through or frosted shape keeps its filter off the row', async ({
    page,
  }) => {
    // A filter on the row would outline its words through the fill, and
    // stop its frost seeing the page.
    for (const glass of [{ fillOpacity: 70 }, { frost: 8 }]) {
      const style: RowStyle = { ...HARD, ...glass, edge: 'torn' };
      expect(rowStyleProps(style)['data-row-style']!.split(' ')).toContain(
        'edge-glass'
      );
      await show(page, list(style));
      expect(
        await rowOf(page).evaluate((el) => [
          getComputedStyle(el).filter,
          getComputedStyle(el, '::before').filter.includes('drop-shadow'),
        ])
      ).toEqual(['none', true]);
    }
  });

  test('a filled button takes the same shadow, glass and edge', async ({
    page,
  }) => {
    await show(
      page,
      card({
        fill: '#ffffff',
        ink: '#14121c',
        shadowColor: '#000000',
        shadowX: 3,
        shadowY: 3,
        edge: 'scalloped',
      })
    );
    const button = page.locator('a.rounded-site-button').first();
    const drawn = await button.evaluate((el) => ({
      mask: getComputedStyle(el, '::before').maskImage,
      filter: getComputedStyle(el).filter,
      height: el.getBoundingClientRect().height,
    }));
    expect(drawn.mask).toContain('data:image/svg+xml');
    expect(drawn.filter).toContain('drop-shadow');
    expect(drawn.height).toBeGreaterThanOrEqual(44);
    expect(await darkAlongBottom(page, button)).toBeGreaterThan(0.1);
  });
});
