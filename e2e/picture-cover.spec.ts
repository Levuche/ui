import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  BACKGROUND_LAYERS_SETTING,
  CreatorTheme,
  DEFAULT_FADE_STRENGTH,
  LOOK_SETTINGS,
  LinkCard,
  MAX_BLUR,
  MIN_COVER,
  MIN_DIM,
  PICTURE_SIDES,
  backgroundIssues,
  backgroundProps,
  cleanBackground,
  fixBackground,
  pageBackgroundIssues,
  pageBackgroundProps,
  siteThemeAttributes,
  weakestCover,
  type BlockBackground,
  type CleanImageBackground,
  type PageBackground,
} from '../src';

/*
 * A page or section picture at any strength (ui#363): a cover from 0 (the
 * photo as it is) to 100, a fade from one side, and a blur, all drawn with
 * CSS so a live page needs no script. A page saved before draws the same,
 * and the contrast check still catches words a photo would hide.
 */

const css = readFileSync(new URL('../src/tokens.css', import.meta.url), 'utf8');
const SRC = 'https://cdn.example.com/pool.jpg';
const loose = (value: unknown) => value as BlockBackground;
const card = (background?: BlockBackground) =>
  renderToStaticMarkup(
    h(LinkCard, {
      href: 'https://example.com',
      title: 'Swim lessons',
      ...(background ? { background } : {}),
    } as never)
  );

test('a picture saved before cleans and draws exactly as before', () => {
  for (const dim of [undefined, MIN_DIM, 72, 100]) {
    const saved = loose({ type: 'image', src: SRC, position: 'top', dim });
    const clean = cleanBackground(saved) as CleanImageBackground;
    expect(Object.keys(clean).sort()).toEqual(
      ['dim', 'position', 'src', 'type'].sort()
    );
    const props = backgroundProps(saved);
    expect(Object.keys(props).sort()).toEqual(['data-background', 'style']);
    expect(Object.keys(props.style).sort()).toEqual(
      ['--block-dim', '--block-picture', '--block-picture-position'].sort()
    );
    const page = pageBackgroundProps(saved as PageBackground);
    expect(Object.keys(page).sort()).toEqual(['data-page-background', 'style']);
  }
  // A block with a plain picture has no blur layer and no new attribute.
  const html = card({ type: 'image', src: SRC });
  expect(html).not.toContain('data-picture');
  // The page's attributes keep their old shape too.
  expect(
    Object.keys(
      siteThemeAttributes({ background: { type: 'image', src: SRC } })
    )
  ).not.toContain('data-page-picture-fade');
});

test('the cover goes from none to full, and its old floor still exists', () => {
  expect(MIN_COVER).toBe(0);
  expect(MIN_DIM).toBe(50);
  const at = (dim: unknown) =>
    (
      cleanBackground(
        loose({ type: 'image', src: SRC, dim })
      ) as CleanImageBackground
    ).dim;
  expect(at(0)).toBe(0);
  expect(at(12.4)).toBe(12);
  expect(at(-5)).toBe(0);
  expect(at(300)).toBe(100);
  expect(at('40')).toBe(80);
  expect(at(Number.NaN)).toBe(80);
  // A picture layer goes down to none as well.
  const layers = cleanBackground({
    type: 'layers',
    layers: [{ type: 'image', src: SRC, dim: 0 }],
  });
  expect(layers).toEqual({
    type: 'layers',
    layers: [{ type: 'image', src: SRC, position: 'center', dim: 0 }],
  });
});

test('a fade runs the cover from one side to the other', () => {
  for (const side of PICTURE_SIDES) {
    const props = backgroundProps({
      type: 'image',
      src: SRC,
      dim: 10,
      fade: side,
      fadeStrength: 90,
    });
    expect(props['data-picture-fade']).toBe(side);
    const to = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' }[
      side
    ];
    expect(props.style['--block-cover']).toBe(
      `linear-gradient(to ${to}, color-mix(in oklab, var(--block-fill) 90%, transparent), color-mix(in oklab, var(--block-fill) 10%, transparent))`
    );
    const page = pageBackgroundProps({
      type: 'image',
      src: SRC,
      fade: side,
    });
    expect(page['data-page-picture-fade']).toBe(side);
    expect(page.style['--page-cover']).toContain(
      `var(--site-bg) ${DEFAULT_FADE_STRENGTH}%`
    );
  }
  // Unknown sides are dropped, and a strength alone does nothing.
  expect(
    cleanBackground(
      loose({ type: 'image', src: SRC, fade: 'middle', fadeStrength: 30 })
    )
  ).toEqual({ type: 'image', src: SRC, position: 'center', dim: 80 });
  expect(
    cleanBackground(
      loose({ type: 'image', src: SRC, fade: 'top', fadeStrength: 400 })
    )
  ).toMatchObject({ fade: 'top', fadeStrength: 100 });
  // A fade in layers draws in the layer list, front first.
  const layered = backgroundProps({
    type: 'layers',
    layers: [{ type: 'image', src: SRC, dim: 0, fade: 'bottom' }],
  });
  expect(layered.style['--block-layers']).toMatch(
    /^linear-gradient\(to top, color-mix\(in oklab, var\(--block-fill\) 100%, transparent\), color-mix\(in oklab, var\(--block-fill\) 0%, transparent\)\), url\(/
  );
  // tokens.css draws the fade only on a block that says it fades.
  expect(css).toContain(
    "[data-block][data-background='image'][data-picture-fade] {\n  background-image: var(--block-cover), var(--block-picture);"
  );
  expect(css).toContain(
    "[data-site][data-page-background='image'][data-page-picture-fade] {\n  background-image: var(--page-cover), var(--page-picture);"
  );
});

test('a blur softens the picture with CSS alone, never in layers', () => {
  const props = backgroundProps({ type: 'image', src: SRC, blur: 8 });
  expect(props['data-picture-blur']).toBe('');
  expect(props.style['--block-blur']).toBe('8px');
  const at = (blur: unknown) =>
    (
      cleanBackground(
        loose({ type: 'image', src: SRC, blur })
      ) as CleanImageBackground
    ).blur;
  expect(at(0)).toBeUndefined();
  expect(at(-3)).toBeUndefined();
  expect(at(999)).toBe(MAX_BLUR);
  expect(at('8')).toBeUndefined();
  // In layers a blur would soften every layer, so it's left out.
  expect(
    cleanBackground(
      loose({ type: 'layers', layers: [{ type: 'image', src: SRC, blur: 10 }] })
    )
  ).toEqual({
    type: 'layers',
    layers: [{ type: 'image', src: SRC, position: 'center', dim: 80 }],
  });
  // The block draws one hidden layer, first, that blurs what's behind it.
  const html = card({ type: 'image', src: SRC, blur: 12 });
  expect(html).toContain('data-picture-blur=""');
  expect(html).toContain('--block-blur:12px');
  expect(html.match(/data-picture-blur-layer/g)).toHaveLength(1);
  expect(html).toMatch(
    /<span aria-hidden="true" data-picture-blur-layer=""><\/span>/
  );
  expect(css).toMatch(
    /\[data-picture-blur-layer\] \{[^}]*z-index: -1;[^}]*backdrop-filter: blur\(var\(--block-blur, 0px\)\);/
  );
  // The page blurs with a layer of its own.
  const page = renderToStaticMarkup(
    h(
      CreatorTheme,
      { theme: { background: { type: 'image', src: SRC, blur: 6 } } } as never,
      h('p', null, 'Hello')
    )
  );
  expect(page).toContain('data-page-picture-blur=""');
  expect(page).toContain('--page-blur:6px');
  expect(css).toMatch(
    /\[data-site\]\[data-page-picture-blur\]::after \{[^}]*backdrop-filter: blur\(var\(--page-blur, 0px\)\);/
  );
});

test('words on a faint cover are caught, and the fix raises the faint end', () => {
  // Over the photo as it is, words can't be read on every picture.
  const bare = { background: loose({ type: 'image', src: SRC, dim: 0 }) };
  for (const scheme of ['light', 'dark'] as const) {
    expect(backgroundIssues(bare, { scheme }).length).toBeGreaterThan(0);
    const fixed = fixBackground(bare, { scheme }) as CleanImageBackground;
    expect(fixed.dim).toBeGreaterThan(0);
    expect(backgroundIssues({ background: fixed }, { scheme })).toEqual([]);
  }
  // A fade is measured at its faint end, wherever the words sit.
  const faded = loose({
    type: 'image',
    src: SRC,
    dim: 0,
    fade: 'bottom',
    fadeStrength: 100,
  });
  expect(weakestCover(cleanBackground(faded) as CleanImageBackground)).toBe(0);
  expect(backgroundIssues({ background: faded }).length).toBeGreaterThan(0);
  const fixed = fixBackground({ background: faded }) as CleanImageBackground;
  expect(fixed.fade).toBe('bottom');
  expect(Math.min(fixed.dim, fixed.fadeStrength!)).toBeGreaterThan(0);
  expect(backgroundIssues({ background: fixed })).toEqual([]);
  // A blur alone doesn't make words readable on any picture.
  expect(
    backgroundIssues({
      background: loose({ type: 'image', src: SRC, dim: 0, blur: MAX_BLUR }),
    }).length
  ).toBeGreaterThan(0);
  // The page background is checked the same way.
  expect(
    pageBackgroundIssues({
      background: { type: 'image', src: SRC, dim: 0 },
    }).length
  ).toBeGreaterThan(0);
  // Layers too.
  expect(
    backgroundIssues({
      background: {
        type: 'layers',
        layers: [{ type: 'image', src: SRC, dim: 0, fade: 'top' }],
      },
    }).length
  ).toBeGreaterThan(0);
});

test('the settings offer the cover from 0, a fade and a blur', () => {
  const section = LOOK_SETTINGS.find((field) => field.name === 'background')!;
  const fields = (section as { fields: readonly { name: string }[] }).fields;
  const byName = (list: readonly { name: string }[], name: string) =>
    list.find((field) => field.name === name) as Record<string, unknown>;
  expect(byName(fields, 'dim')).toMatchObject({ min: 0, max: 100 });
  expect(byName(fields, 'fade')).toMatchObject({ options: PICTURE_SIDES });
  expect(byName(fields, 'fadeStrength')).toMatchObject({ min: 0, max: 100 });
  expect(byName(fields, 'blur')).toMatchObject({ min: 0, max: MAX_BLUR });
  const layer = BACKGROUND_LAYERS_SETTING.fields;
  expect(byName(layer, 'dim')).toMatchObject({ min: 0 });
  expect(byName(layer, 'fade')).toBeTruthy();
  expect(byName(layer, 'blur')).toBeUndefined();
});
