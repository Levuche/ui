import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import {
  BACKGROUND_LAYERS_SETTING,
  BACKGROUND_TYPES,
  CreatorTheme,
  GLOW_PLACES,
  LOOK_SETTINGS,
  MAX_LAYERS,
  PAGE_BACKGROUND_TYPES,
  PLACE_ANCHORS,
  SITE_LOOK_NAMES,
  backgroundIssues,
  backgroundProps,
  cleanBackground,
  fitsSetting,
  fixBackground,
  fixPageBackground,
  lookProps,
  lookTheme,
  pageBackgroundIssues,
  pageBackgroundProps,
  settingsToJsonSchema,
  type BlockBackground,
  type PageBackground,
  type SettingField,
} from '../src';

/* Layered backgrounds (C10): a pattern, glows and a picture at once. No browser. */

/** Anything a saved page could hold, typed or not. */
const loose = (value: unknown) => value as BlockBackground;

/** The test page's look: faint dots over a peach glow from one corner. */
const DOTS_AND_GLOW: BlockBackground = {
  type: 'layers',
  layers: [
    { type: 'pattern', pattern: 'dots', color: 'text', opacity: 10 },
    {
      type: 'glow',
      ownColor: '#f4a582',
      corner: 'top-end',
      size: 120,
      strength: 30,
    },
  ],
};

test('dots and a corner glow are drawn together, front first', () => {
  expect(pageBackgroundProps(DOTS_AND_GLOW)).toEqual({
    style: {
      '--page-layers':
        'radial-gradient(color-mix(in oklab, var(--site-text) 10%, transparent) 1.5px, transparent 1.75px), ' +
        'radial-gradient(ellipse 120% 80% at var(--layer-end, 100%) 0%, color-mix(in oklab, #f4a582 30%, transparent), transparent 70%)',
      '--page-layers-size': '16px 16px, auto',
      '--page-layers-position': '0 0, 0 0',
      '--page-layers-repeat': 'repeat, no-repeat',
      '--page-layers-attachment': 'scroll, scroll',
    },
    'data-page-background': 'layers',
  });
  // The same list on a section or card, over the block's own fill.
  expect(backgroundProps(DOTS_AND_GLOW)).toMatchObject({
    style: {
      '--block-layers-size': '16px 16px, auto',
      '--block-layers-repeat': 'repeat, no-repeat',
    },
    'data-background': 'layers',
  });
  expect(lookProps('link-card', { background: DOTS_AND_GLOW })).toMatchObject({
    'data-background': 'layers',
  });
});

test('a glow can sit in any corner, on any edge or in the centre', () => {
  expect(GLOW_PLACES).toEqual([...PLACE_ANCHORS, 'center']);
  const at = (corner: string) =>
    backgroundProps(
      loose({ type: 'layers', layers: [{ type: 'glow', corner }] })
    ).style['--block-layers'];
  expect(at('center')).toContain('at 50% 50%');
  expect(at('bottom-start')).toContain('at var(--layer-start, 0%) 100%');
  expect(at('end')).toContain('at var(--layer-end, 100%) 50%');
  // Unknown places fall back to the top; the defaults fill the rest.
  expect(at('top-left; color: red')).toBe(
    'radial-gradient(ellipse 90% 60% at 50% 0%, color-mix(in oklab, var(--site-accent) 24%, transparent), transparent 70%)'
  );
  // A right-to-left page mirrors start and end.
  const css = readFileSync(
    new URL('../src/tokens.css', import.meta.url),
    'utf8'
  );
  expect(css).toMatch(
    /\[data-site\]\[data-page-background='layers'\]\s*\):dir\(rtl\)\s*\{\s*--layer-start: 100%;\s*--layer-end: 0%;/
  );
});

test('size and strength stay in range, so words stay readable', () => {
  const clean = cleanBackground(
    loose({
      type: 'layers',
      layers: [
        { type: 'glow', size: 999, strength: 90 },
        { type: 'glow', size: 1, strength: -5 },
        { type: 'pattern', pattern: 'grid', opacity: 80 },
        { type: 'gradient', stops: ['bg', 'surface'], strength: 2, move: true },
        { type: 'image', src: 'https://cdn.example.com/a.jpg', dim: -10 },
      ],
    })
  );
  expect(clean).toEqual({
    type: 'layers',
    layers: [
      {
        type: 'glow',
        color: 'accent',
        corner: 'top',
        size: 200,
        strength: 40,
      },
      { type: 'glow', color: 'accent', corner: 'top', size: 20, strength: 1 },
      {
        type: 'pattern',
        pattern: 'grid',
        color: 'accent',
        opacity: 30,
        move: false,
      },
      // A gradient in a layer stays still.
      {
        type: 'gradient',
        stops: ['bg', 'surface'],
        angle: 135,
        move: false,
        strength: 10,
      },
      {
        type: 'image',
        src: 'https://cdn.example.com/a.jpg',
        position: 'center',
        dim: 0,
      },
    ],
  });
});

test('unsafe colours, pictures and typed CSS never reach the page', () => {
  const props = pageBackgroundProps(
    loose({
      type: 'layers',
      layers: [
        {
          type: 'glow',
          ownColor: 'red; background: url(https://evil.example)',
        },
        { type: 'pattern', pattern: 'dots', ownColor: 'expression(alert(1))' },
        { type: 'image', src: 'javascript:alert(1)' },
        { type: 'shader', code: 'x' },
        null,
        'glow',
      ],
    })
  );
  const css = Object.values(props.style).join(' ');
  expect(css).not.toMatch(/evil|expression|javascript|shader/);
  // The glow and dots keep the theme's accent in place of the bad colours.
  expect(props.style['--page-layers']).toBe(
    'radial-gradient(ellipse 90% 60% at 50% 0%, color-mix(in oklab, var(--site-accent) 24%, transparent), transparent 70%), ' +
      'radial-gradient(color-mix(in oklab, var(--site-accent) 12%, transparent) 1.5px, transparent 1.75px)'
  );
  // An address that tries to end url() early is escaped, never left raw.
  const picture = pageBackgroundProps(
    loose({
      type: 'layers',
      layers: [{ type: 'image', src: 'https://cdn.example.com/a.jpg"); x: (' }],
    })
  ).style['--page-layers']!;
  expect(picture).not.toContain('"); x');
  expect(picture).toMatch(/url\("https:\/\/cdn\.example\.com\/a\.jpg[^"]*"\)$/);
  // Nothing usable left is no background at all.
  expect(backgroundProps(loose({ type: 'layers', layers: [] }))).toEqual({
    style: {},
  });
  expect(backgroundProps(loose({ type: 'layers', layers: 'dots' }))).toEqual({
    style: {},
  });
  // Every colour form isSafeColor allows is kept as written.
  expect(
    backgroundProps(
      loose({
        type: 'layers',
        layers: [{ type: 'glow', ownColor: ' oklch(0.8 0.1 50) ' }],
      })
    ).style['--block-layers']
  ).toContain('color-mix(in oklab, oklch(0.8 0.1 50) 24%');
});

test('up to six layers, one picture and one pattern of stars', () => {
  const many = Array.from({ length: 9 }, (_, i) => ({
    type: 'glow' as const,
    strength: i + 1,
  }));
  const six = cleanBackground({ type: 'layers', layers: many });
  expect(six?.type === 'layers' && six.layers.length).toBe(MAX_LAYERS);
  const one = cleanBackground({
    type: 'layers',
    layers: [
      { type: 'image', src: 'https://cdn.example.com/a.jpg' },
      { type: 'image', src: 'https://cdn.example.com/b.jpg' },
      { type: 'pattern', pattern: 'stars' },
      { type: 'pattern', pattern: 'stars', color: 'band' },
      { type: 'pattern', pattern: 'dots' },
    ],
  });
  expect(
    one?.type === 'layers' &&
      one.layers.map((layer) =>
        layer.type === 'image'
          ? layer.src
          : layer.type === 'pattern'
            ? layer.pattern
            : layer.type
      )
  ).toEqual(['https://cdn.example.com/a.jpg', 'stars', 'dots']);
});

test('a picture among layers keeps its dim layer and stays put on a page', () => {
  const props = pageBackgroundProps({
    type: 'layers',
    layers: [
      { type: 'glow', corner: 'bottom-end' },
      {
        type: 'image',
        src: 'https://cdn.example.com/a.jpg',
        position: 'top',
        dim: 70,
      },
    ],
  });
  expect(props.style['--page-layers']).toContain(
    'linear-gradient(color-mix(in oklab, var(--site-bg) 70%, transparent), color-mix(in oklab, var(--site-bg) 70%, transparent)), url("https://cdn.example.com/a.jpg")'
  );
  expect(props.style['--page-layers-size']).toBe('auto, auto, cover');
  expect(props.style['--page-layers-position']).toBe('0 0, 0 0, top');
  expect(props.style['--page-layers-attachment']).toBe(
    'scroll, scroll, var(--page-picture-attach, scroll)'
  );
  // On a block the dim layer is the block's own fill.
  expect(
    backgroundProps({
      type: 'layers',
      layers: [{ type: 'image', src: 'https://cdn.example.com/a.jpg' }],
    }).style['--block-layers']
  ).toContain('var(--block-fill) 80%');
});

test('stars among layers are drawn by the stars rules and can twinkle', () => {
  const props = backgroundProps({
    type: 'layers',
    layers: [
      { type: 'pattern', pattern: 'stars', opacity: 24, move: true },
      { type: 'glow', color: 'band' },
    ],
  });
  expect(props['data-pattern']).toBe('stars');
  expect(props['data-background-move']).toBe('true');
  expect(props.style['--block-ink']).toBe(
    'color-mix(in oklab, var(--site-accent) 24%, transparent)'
  );
  // Only the glow is in the list: the stars are a mask (::before).
  expect(props.style['--block-layers']).toMatch(/^radial-gradient\(ellipse/);
  const page = pageBackgroundProps({
    type: 'layers',
    layers: [{ type: 'pattern', pattern: 'stars' }],
  });
  expect(page['data-page-pattern']).toBe('stars');
  expect(page.style['--page-layers']).toBe('none');
  expect(page['data-page-background-move']).toBeUndefined();
});

test('existing backgrounds draw exactly as before', () => {
  // The kinds a saved page already holds keep their own attributes.
  expect(pageBackgroundProps({ type: 'glow', corner: 'top-left' })).toEqual({
    style: {
      '--page-glow-at': '0% 0%',
      '--page-glow': 'color-mix(in oklab, var(--site-accent) 24%, transparent)',
    },
    'data-page-background': 'glow',
  });
  expect(pageBackgroundProps({ type: 'pattern', pattern: 'dots' })).toEqual({
    style: {
      '--page-ink': 'color-mix(in oklab, var(--site-accent) 12%, transparent)',
    },
    'data-page-background': 'pattern',
    'data-page-pattern': 'dots',
  });
  expect(lookProps('link-card')).not.toHaveProperty('data-background');
  // A page with an old background renders byte for byte the same markup.
  const page = (background?: PageBackground) =>
    renderToStaticMarkup(
      createElement(CreatorTheme, { theme: { background } }, 'Hello')
    );
  expect(page()).not.toContain('layers');
  expect(page({ type: 'glow' })).not.toContain('layers');
  expect(page({ type: 'glow' })).toContain('data-page-background="glow"');
  // New kinds are added to the lists, never in place of old ones.
  expect(BACKGROUND_TYPES).toEqual([
    'gradient',
    'pattern',
    'image',
    'layers',
    'video',
  ]);
  expect(PAGE_BACKGROUND_TYPES).toEqual([
    'glow',
    'gradient',
    'pattern',
    'image',
    'layers',
    'video',
  ]);
});

test('the layers are in the background setting, so editors and agents see them', () => {
  const background = LOOK_SETTINGS.find(
    (field) => field.name === 'background'
  ) as Extract<SettingField, { type: 'group' }>;
  expect(background.fields).toContain(BACKGROUND_LAYERS_SETTING);
  expect(
    fitsSetting(background, DOTS_AND_GLOW as Record<string, unknown>)
  ).toBe(true);
  expect(
    fitsSetting(background, {
      type: 'layers',
      layers: [{ type: 'glow', ownColor: 'red; x: y' }],
    })
  ).toBe(false);
  expect(
    fitsSetting(background, {
      type: 'layers',
      layers: Array.from({ length: 7 }, () => ({ type: 'glow' })),
    })
  ).toBe(false);
  const schema = settingsToJsonSchema([background]);
  const layers = schema.properties!.background!.properties!.layers!;
  expect(layers.type).toBe('array');
  expect(layers.maxItems).toBe(MAX_LAYERS);
  expect(Object.keys(layers.items!.properties!)).toEqual([
    'type',
    'corner',
    'size',
    'pattern',
    'color',
    'ownColor',
    'opacity',
    'move',
    'grainSize',
    'drift',
    'driftSpeed',
    'stops',
    'angle',
    'strength',
    'src',
    'position',
    'dim',
    'fade',
    'fadeStrength',
  ]);
  expect(layers.items!.required).toEqual(['type']);
});

test('the test page’s look reads in every ready-made look, or is made to', () => {
  for (const name of SITE_LOOK_NAMES) {
    // The test page is light: dots and a peach glow read on every look.
    expect(
      pageBackgroundIssues({
        ...lookTheme(name, 'light'),
        background: DOTS_AND_GLOW,
      }),
      name
    ).toEqual([]);
    // On a dark page a peach glow can be too bright for soft text, so a
    // gentler set is offered, in both versions of a page that follows the
    // visitor's device.
    for (const scheme of ['dark', 'auto'] as const) {
      const theme = { ...lookTheme(name, scheme), background: DOTS_AND_GLOW };
      const fixed = fixPageBackground(theme);
      expect(fixed, `${name} ${scheme}`).toMatchObject({ type: 'layers' });
      expect(
        pageBackgroundIssues({ ...theme, background: fixed }),
        `${name} ${scheme}`
      ).toEqual([]);
    }
  }
});

test('glows that overlap are counted together, and a gentler set is offered', () => {
  const theme = {
    colors: { accent: '#000000', text: '#555555', text2: '#666666' },
  };
  // Each glow alone passes; the two together, where they meet, don't.
  const one: PageBackground = { type: 'glow', strength: 8 };
  expect(pageBackgroundIssues({ ...theme, background: one })).toEqual([]);
  const two: PageBackground = {
    type: 'layers',
    layers: [
      { type: 'glow', corner: 'top-start', strength: 8 },
      { type: 'glow', corner: 'top-end', strength: 8 },
    ],
  };
  const issues = pageBackgroundIssues({ ...theme, background: two });
  expect(issues.map((issue) => issue.label)).toEqual([
    'Softer text on the layered background',
  ]);
  const fixed = fixPageBackground({ ...theme, background: two });
  expect(fixed).toMatchObject({ type: 'layers' });
  expect(pageBackgroundIssues({ ...theme, background: fixed })).toEqual([]);
  // Both glows are made fainter, the same share each, corners kept.
  expect(fixed).toMatchObject({
    layers: [
      { corner: 'top-start', strength: expect.any(Number) },
      { corner: 'top-end', strength: expect.any(Number) },
    ],
  });
  const [a, b] = (fixed as { layers: { strength: number }[] }).layers;
  expect(a!.strength).toBe(b!.strength);
  expect(a!.strength).toBeLessThan(8);
});

test('a picture among layers needs its dim layer strong enough', () => {
  const background: BlockBackground = {
    type: 'layers',
    layers: [
      { type: 'pattern', pattern: 'dots' },
      { type: 'image', src: 'https://cdn.example.com/a.jpg', dim: 50 },
    ],
  };
  expect(backgroundIssues({ background, tone: 'surface' }).length).toBe(2);
  const fixed = fixBackground({ background, tone: 'surface' });
  expect(backgroundIssues({ background: fixed, tone: 'surface' })).toEqual([]);
  const picture = (fixed as { layers: { type: string; dim?: number }[] })
    .layers[1]!;
  expect(picture.dim).toBeGreaterThan(50);
  // A creator's own colour is checked like a theme colour.
  expect(
    backgroundIssues({
      tone: 'surface',
      background: {
        type: 'layers',
        layers: [{ type: 'glow', ownColor: '#000000', strength: 40 }],
      },
    }).length
  ).toBeGreaterThan(0);
});
