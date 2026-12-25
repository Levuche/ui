import { expect, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  CARD_ACTIONS_SETTINGS,
  CreatorTheme,
  FeaturedLink,
  LinkList,
  OWN_ICON_MAX,
  OWN_ICON_MAX_SHAPES,
  OWN_ICON_PROBLEMS,
  OWN_ICON_PROBLEM_WORDS,
  OWN_ICON_UPLOAD_MAX,
  OwnIcon,
  cleanOwnIcon,
  contrastRatio,
  fitsSetting,
  ownIconDrawing,
  settingToJsonSchema,
  textProblem,
} from '../src';
import { blockInfo } from '../src/system/registry';

/*
 * A creator's own icon (ui#325): an uploaded SVG, cleaned to plain shapes
 * in currentColor, for a link row or a card button.
 */

const html = (node: Parameters<typeof renderToStaticMarkup>[0]) =>
  renderToStaticMarkup(node);

/** A line icon as an icon set exports it: stroke on the root. */
const LINE = `<?xml version="1.0" encoding="UTF-8"?>
<!-- An arrow -->
<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon">
  <title>Arrow</title>
  <path d="M5 12h14"/>
  <path d="m12 5 7 7-7 7"/>
</svg>`;

/** A filled shape as a drawing app exports it, with extras to drop. */
const FILLED = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:sodipodi="http://sodipodi.sourceforge.net/DTD/sodipodi-0.dtd" width="32px" height="32px">
  <sodipodi:namedview pagecolor="#fff"/>
  <defs><linearGradient id="g"><stop offset="0" stop-color="red"/></linearGradient></defs>
  <style>.a { fill: url(#g); }</style>
  <g transform="translate(2, 3)" style="fill: url(#g); opacity: .8">
    <circle cx="10" cy="10" r="8"/>
    <rect x="0" y="0" width="4" height="4" rx="1" fill="#e11d48"/>
    <path d="M0 0L4 4" fill-rule="evenodd" />
    <polygon points="1,1 3,1 2,3" display="none"/>
  </g>
</svg>`;

test('a line icon keeps its shapes and stroke, in currentColor', () => {
  const { svg, problem } = cleanOwnIcon(LINE);
  expect(problem).toBeUndefined();
  expect(svg).toBe(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">' +
      '<path d="M5 12h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="m12 5 7 7-7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>'
  );
});

test('a filled drawing keeps its shapes and drops everything else', () => {
  const { svg, problem } = cleanOwnIcon(FILLED);
  expect(problem).toBeUndefined();
  // Size from width and height; the group's move kept on each shape.
  expect(svg).toContain('viewBox="0 0 32 32"');
  expect(svg).toContain(
    '<circle cx="10" cy="10" r="8" transform="translate(2 3)" fill="currentColor"/>'
  );
  expect(svg).toContain(
    '<rect x="0" y="0" width="4" height="4" rx="1" transform="translate(2 3)" fill="currentColor"/>'
  );
  expect(svg).toContain('fill-rule="evenodd"');
  // Hidden shapes, colours, gradients, styles, classes and other
  // vocabularies are gone.
  expect(svg).not.toMatch(
    /polygon|#e11d48|url\(|style|class|sodipodi|stop|title/
  );
});

test('cleaning a cleaned icon answers the same text', () => {
  for (const file of [LINE, FILLED]) {
    const once = cleanOwnIcon(file).svg!;
    expect(cleanOwnIcon(once).svg).toBe(once);
  }
});

test('a file with a script or a link to elsewhere is refused', () => {
  const unsafe = [
    '<svg viewBox="0 0 24 24"><script>alert(1)</script><path d="M0 0h4"/></svg>',
    '<svg viewBox="0 0 24 24" onload="alert(1)"><path d="M0 0h4"/></svg>',
    '<svg viewBox="0 0 24 24"><path d="M0 0h4" ONCLICK="x()"/></svg>',
    '<svg viewBox="0 0 24 24"><foreignObject><div/></foreignObject></svg>',
    '<svg viewBox="0 0 24 24"><a href="javascript:alert(1)"><path d="M0 0h4"/></a></svg>',
    '<svg viewBox="0 0 24 24"><a xlink:href="https://example.com"><path d="M0 0h4"/></a></svg>',
    '<svg viewBox="0 0 24 24"><path d="M0 0h4" fill="url(https://example.com/x.svg#a)"/></svg>',
    '<svg viewBox="0 0 24 24"><style>@import "https://example.com/a.css";</style><path d="M0 0h4"/></svg>',
    '<?xml-stylesheet href="https://example.com/a.css"?><svg viewBox="0 0 24 24"><path d="M0 0h4"/></svg>',
    '<!DOCTYPE svg [<!ENTITY a "aaaaaaaa">]><svg viewBox="0 0 24 24"><path d="M0 0h4"/></svg>',
    '<svg viewBox="0 0 24 24"><path d="M0 0h4" onmouseover&#61;"x"/></svg>',
    '<svg viewBox="0 0 24 24"><a href="&#106;avascript:alert(1)"><path d="M0 0h4"/></a></svg>',
  ];
  for (const file of unsafe) {
    const result = cleanOwnIcon(file);
    // The odd "onmouseover&#61;" attribute isn't one: it can't be read.
    expect(['unsafe', 'not-svg'], file).toContain(result.problem);
    expect(result.svg).toBeUndefined();
  }
  // The ones that are plainly unsafe say so.
  expect(cleanOwnIcon(unsafe[0]).problem).toBe('unsafe');
  expect(cleanOwnIcon(unsafe[1]).problem).toBe('unsafe');
  expect(cleanOwnIcon(unsafe[11]).problem).toBe('unsafe');
});

test('text, pictures and references to other parts are not drawn as shapes', () => {
  for (const file of [
    '<svg viewBox="0 0 24 24"><text x="0" y="10">Hi</text></svg>',
    '<svg viewBox="0 0 24 24"><image href="#a" width="4" height="4"/></svg>',
    '<svg viewBox="0 0 24 24"><use href="#a"/></svg>',
    '<svg viewBox="0 0 24 24"><svg viewBox="0 0 2 2"><path d="M0 0h1"/></svg></svg>',
    '<svg viewBox="0 0 24 24"><circle cx="50%" cy="2" r="2"/></svg>',
    '<svg viewBox="0 0 24 24"><path d="M0 0h4" transform="perspective(2)"/></svg>',
    '<svg viewBox="0 0 24 24"><path d="M0 0 h4 <x>"/></svg>',
  ]) {
    expect(cleanOwnIcon(file).problem, file).toBe('unsupported');
  }
});

test('every other bad file says why', () => {
  expect(cleanOwnIcon('').problem).toBe('not-svg');
  expect(cleanOwnIcon(42).problem).toBe('not-svg');
  expect(cleanOwnIcon('<html><body/></html>').problem).toBe('not-svg');
  expect(
    cleanOwnIcon('<svg viewBox="0 0 24 24"><path d="M0 0h4">').problem
  ).toBe('not-svg');
  expect(cleanOwnIcon('<svg viewBox="0 0 24 24"></g></svg>').problem).toBe(
    'not-svg'
  );
  expect(cleanOwnIcon('<svg><path d="M0 0h4"/></svg>').problem).toBe('no-size');
  expect(
    cleanOwnIcon('<svg viewBox="0 0 0 24"><path d="M0 0h4"/></svg>').problem
  ).toBe('no-size');
  expect(
    cleanOwnIcon('<svg viewBox="0 0 24 24"><title>Empty</title></svg>').problem
  ).toBe('no-shapes');
  expect(
    cleanOwnIcon(
      '<svg viewBox="0 0 24 24"><path d="M0 0h4" fill="none"/></svg>'
    ).problem
  ).toBe('no-shapes');
  const many = `<svg viewBox="0 0 24 24">${'<circle cx="1" cy="1" r="1"/>'.repeat(OWN_ICON_MAX_SHAPES + 1)}</svg>`;
  expect(cleanOwnIcon(many).problem).toBe('too-detailed');
  const long = `<svg viewBox="0 0 24 24"><path d="M0 0${' l1 1'.repeat(OWN_ICON_MAX / 4)}"/></svg>`;
  expect(cleanOwnIcon(long).problem).toBe('too-detailed');
  expect(
    cleanOwnIcon(`<svg>${' '.repeat(OWN_ICON_UPLOAD_MAX)}</svg>`).problem
  ).toBe('too-big');
  // Every problem has words for the creator.
  expect(Object.keys(OWN_ICON_PROBLEM_WORDS).sort()).toEqual(
    [...OWN_ICON_PROBLEMS].sort()
  );
});

test('a large file is read quickly', () => {
  const big = `<svg viewBox="0 0 24 24">${'<g fill="none" stroke="#000" stroke-width="1" data-a="1" data-b="2"><path d="M0 0h4"/></g>'.repeat(60)}</svg>`;
  const start = Date.now();
  cleanOwnIcon(big + ' '.repeat(OWN_ICON_UPLOAD_MAX - big.length));
  expect(Date.now() - start).toBeLessThan(500);
});

test('the icon is drawn as plain shapes, decorative, in currentColor', () => {
  const svg = cleanOwnIcon(LINE).svg!;
  const drawn = html(createElement(OwnIcon, { svg }));
  expect(drawn).toContain('data-own-icon=""');
  expect(drawn).toContain('aria-hidden="true"');
  expect(drawn).toContain('width="20"');
  expect(drawn).toContain('stroke-width="2"');
  expect(drawn).toContain('stroke="currentColor"');
  // Whatever a page holds, only a clean icon is drawn.
  for (const bad of [
    '',
    null,
    '<svg viewBox="0 0 24 24" onload="x()"><path d="M0 0h4"/></svg>',
    'not an svg',
    `<svg viewBox="0 0 24 24"><path d="M0 0${' l1 1'.repeat(OWN_ICON_MAX)}"/></svg>`,
  ]) {
    expect(ownIconDrawing(bad)).toBeNull();
    expect(html(createElement(OwnIcon, { svg: bad }))).toBe('');
  }
  // A raw upload that cleans is drawn cleaned.
  expect(html(createElement(OwnIcon, { svg: FILLED }))).not.toMatch(
    /#e11d48|style|sodipodi/
  );
});

const row = (link: Record<string, unknown>) =>
  html(
    createElement(LinkList, {
      links: [
        { label: 'New songs', href: 'https://example.com/music', ...link },
      ],
    })
  );

test('a link row draws its own icon in the tile, between the emoji and the set', () => {
  const svg = cleanOwnIcon(LINE).svg!;
  const drawn = row({ iconSvg: svg, iconName: 'music' });
  expect(drawn).toMatch(/data-part="icon"[^>]*>\s*<svg[^>]*data-own-icon/);
  expect(drawn).not.toContain('data-site-icon');
  expect(drawn).toContain('data-edit="links.0.iconSvg"');
  const emoji = row({ emoji: '🎵', iconSvg: svg });
  expect(emoji).toContain('🎵');
  expect(emoji).not.toContain('data-own-icon');
  // A page saved before, or with something that isn't an icon, draws as before.
  expect(row({ iconSvg: '<svg onload="x()"/>' })).toBe(row({}));
  expect(row({ iconSvg: 'junk', iconName: 'music' })).toBe(
    row({ iconName: 'music' })
  );
});

const card = (actions: Record<string, unknown>[]) =>
  html(
    createElement(FeaturedLink, {
      href: 'https://example.com/festival',
      title: 'Chai Festival',
      actions: actions as never,
    })
  );

test('a card button starts with its own icon, over the one from the set', () => {
  const svg = cleanOwnIcon(LINE).svg!;
  const drawn = card([
    {
      label: 'Buy ticket',
      href: 'https://example.com/t',
      icon: 'ticket',
      iconSvg: svg,
    },
  ]);
  const main = drawn.match(/data-card-action="main"[\s\S]*?<\/a>/)![0];
  expect(main).toContain('data-own-icon');
  expect(main).not.toContain('data-site-icon');
  expect(main).toContain('width="16"');
  expect(main.indexOf('data-own-icon')).toBeLessThan(
    main.indexOf('Buy ticket')
  );
  const plain = [{ label: 'Buy ticket', href: 'https://example.com/t' }];
  expect(card([{ ...plain[0], iconSvg: 'junk' }])).toBe(card(plain));
});

test('the editor and agents get a checked own icon on rows and buttons', () => {
  const links = blockInfo('link-list')?.settings.find(
    (s) => s.name === 'links'
  );
  const rowFields = links && 'fields' in links ? links.fields! : [];
  const buttonFields = CARD_ACTIONS_SETTINGS[0].fields;
  const svg = cleanOwnIcon(LINE).svg!;
  for (const fields of [rowFields, buttonFields]) {
    const field = fields.find((f) => f.name === 'iconSvg')!;
    expect(field).toMatchObject({
      type: 'text',
      kind: 'iconSvg',
      maxLength: OWN_ICON_MAX,
    });
    expect(fitsSetting(field, svg)).toBe(true);
    expect(fitsSetting(field, '')).toBe(true);
    expect(textProblem(field as never, '<svg onload="x()"/>')).toBe(
      'not-an-icon'
    );
    expect(fitsSetting(field, 'junk')).toBe(false);
    // Near the icon from the set it wins over: right after it on a row,
    // after the icon and arrow pair on a button.
    const names = fields.map((f) => f.name);
    expect(names.indexOf('iconSvg'), names.join()).toBe(
      fields === rowFields
        ? names.indexOf('iconName') + 1
        : names.indexOf('arrow') + 1
    );
    const schema = settingToJsonSchema(field);
    expect(schema).toMatchObject({ type: 'string', maxLength: OWN_ICON_MAX });
    expect(schema.description).toContain('currentColor');
  }
});

test.describe('in a browser', () => {
  test.skip(
    ({ browserName }) => browserName !== 'chromium',
    'One engine is enough.'
  );

  test('the own icon reads at 3:1 on a tile in its own colour', async ({
    page,
  }) => {
    await page.goto('/');
    const svg = cleanOwnIcon(FILLED).svg!;
    for (const iconColor of ['#facc15', '#1d4ed8', '#16a34a']) {
      const markup = html(
        createElement(
          CreatorTheme,
          { theme: { scheme: 'light' } },
          createElement(LinkList, {
            links: [
              {
                label: 'New songs',
                href: 'https://example.com/music',
                iconSvg: svg,
                iconColor,
              },
            ],
          })
        )
      );
      const { ink, fill } = await page.evaluate((markup) => {
        document.querySelector('#icon-test')?.remove();
        const box = document.createElement('div');
        box.id = 'icon-test';
        box.innerHTML = markup;
        document.body.prepend(box);
        const svg = box.querySelector('[data-own-icon]')!;
        let tile: Element | null = svg.parentElement;
        while (
          tile &&
          getComputedStyle(tile).backgroundColor === 'rgba(0, 0, 0, 0)'
        ) {
          tile = tile.parentElement;
        }
        return {
          ink: getComputedStyle(svg.querySelector('circle')!).fill,
          fill: getComputedStyle(tile!).backgroundColor,
        };
      }, markup);
      expect(contrastRatio(ink, fill), iconColor).toBeGreaterThanOrEqual(3);
    }
  });
});
