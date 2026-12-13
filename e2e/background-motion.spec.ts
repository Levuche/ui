import { readFileSync, readdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { createElement as h, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  BACKGROUND_PATTERNS,
  BackgroundVideo,
  Block,
  CreatorTheme,
  DEFAULT_GRAIN_SIZE,
  DRIFT_PATTERNS,
  LOOK_SETTINGS,
  MAX_GRAIN_SIZE,
  MAX_VIDEO_BACKGROUND_BYTES,
  MAX_VIDEO_BACKGROUND_SECONDS,
  MIN_GRAIN_SIZE,
  VIDEO_BACKGROUND_TYPES,
  backgroundIssues,
  backgroundMotion,
  backgroundProps,
  cleanBackground,
  cleanPageBackground,
  grainImage,
  pageBackgroundProps,
  type BlockBackground,
  type PageBackground,
} from '../src';
import { WORDS_DE } from '../src/system/words/de';
import { WORDS_EN } from '../src/system/words/en';
import { WORDS_ES } from '../src/system/words/es';
import { WORDS_FR } from '../src/system/words/fr';
import { WORDS_HI } from '../src/system/words/hi';
import { WORDS_PT } from '../src/system/words/pt';

/*
 * Backgrounds that move or have texture: grain (ui#368), a pattern or glow
 * that drifts slowly (ui#321) and a looping video over its still (ui#367).
 * A background saved before has none of them, so it draws exactly as it
 * did; anything that keeps moving comes with a pause button and stops for
 * visitors who ask for less motion.
 */

/** Anything a saved page could hold, typed or not. */
const loose = (value: unknown) => value as BlockBackground;

const STILL = 'https://example.com/still.jpg';
const CLIP = 'https://example.com/clip.mp4';

const VIDEO: BlockBackground = { type: 'video', src: STILL, video: CLIP };
const GRAIN: BlockBackground = {
  type: 'pattern',
  pattern: 'grain',
  opacity: 20,
};
const DRIFTING_DOTS: BlockBackground = {
  type: 'pattern',
  pattern: 'dots',
  color: 'text',
  opacity: 10,
  drift: 'up',
};

const css = () => readFileSync('src/tokens.css', 'utf8');

test.describe('settings and HTML', () => {
  test('a background saved before draws exactly as before', () => {
    // The same dots as always: no list, no drift, no pause button.
    expect(backgroundProps({ type: 'pattern', pattern: 'dots' })).toEqual({
      style: {
        '--block-ink':
          'color-mix(in oklab, var(--site-accent) 12%, transparent)',
      },
      'data-background': 'pattern',
      'data-pattern': 'dots',
    });
    const html = renderToStaticMarkup(
      h(Block, { name: 'x', background: { type: 'pattern', pattern: 'dots' } })
    );
    expect(html).not.toContain('data-background-pause');
    expect(html).not.toContain('data-background-drift');
    expect(html).not.toContain('<video');
    // A picture saved before has no clip.
    expect(
      backgroundMotion({ type: 'image', src: STILL } as BlockBackground)
    ).toBeNull();
    expect(backgroundMotion(undefined)).toBeNull();
  });

  test('grain is one more pattern, sized from 40 to 240 px', () => {
    expect(BACKGROUND_PATTERNS).toContain('grain');
    expect([MIN_GRAIN_SIZE, DEFAULT_GRAIN_SIZE, MAX_GRAIN_SIZE]).toEqual([
      40, 120, 240,
    ]);
    expect(cleanBackground(GRAIN)).toMatchObject({
      pattern: 'grain',
      grainSize: 120,
    });
    expect(cleanBackground(loose({ ...GRAIN, grainSize: 999 }))).toMatchObject({
      grainSize: 240,
    });
    expect(cleanBackground(loose({ ...GRAIN, grainSize: 3 }))).toMatchObject({
      grainSize: 40,
    });
    expect(
      cleanBackground(loose({ ...GRAIN, grainSize: 'big' }))
    ).toMatchObject({ grainSize: 120 });
    // Only grain keeps a grain size.
    expect(
      cleanBackground(
        loose({ type: 'pattern', pattern: 'dots', grainSize: 80 })
      )
    ).not.toHaveProperty('grainSize');
  });

  test('grain is drawn from numbers alone, the same on every visit', () => {
    const props = backgroundProps(loose({ ...GRAIN, grainSize: 80 }));
    expect(props['data-pattern']).toBe('grain');
    expect(props['data-background-list']).toBe('');
    expect(props.style['--block-layers']).toBe(grainImage(20));
    expect(props.style['--block-layers-size']).toBe('80px 80px');
    expect(grainImage(20)).toBe(grainImage(20));
    // Dark and light specks, so it shows in either scheme.
    expect(grainImage(20)).toContain('0 0 0 0 0 0 0 0 0 0');
    expect(grainImage(20)).toContain('0 0 0 0 1 0 0 0 0 1');
    // A url() that can't be ended early, with every % written as %25.
    const inside = grainImage(20).slice('url("'.length, -'")'.length);
    expect(inside).not.toMatch(/[<>#"]/);
    expect(inside).not.toMatch(/%(?![0-9A-F]{2})/);
    expect(grainImage(250)).toContain("opacity='1.00'");
    expect(grainImage(-5)).toContain("opacity='0.00'");
  });

  test('grain counts its dark and light specks in the contrast check', () => {
    // Faint grain reads in both schemes.
    expect(backgroundIssues({ background: GRAIN })).toEqual([]);
    expect(backgroundIssues({ background: GRAIN }, { scheme: 'dark' })).toEqual(
      []
    );
  });

  test('only dots, grid, waves and grain drift; lines, rings and stars stay still', () => {
    expect(DRIFT_PATTERNS).toEqual(['dots', 'grid', 'waves', 'grain']);
    expect(cleanBackground(DRIFTING_DOTS)).toMatchObject({
      drift: 'up',
      driftSpeed: 'slow',
    });
    for (const pattern of ['lines', 'rings', 'stars']) {
      expect(
        cleanBackground(loose({ type: 'pattern', pattern, drift: 'up' }))
      ).not.toHaveProperty('drift');
    }
    // A way or speed it doesn't know is left out, never guessed.
    expect(
      cleanBackground(loose({ ...DRIFTING_DOTS, drift: 'sideways' }))
    ).not.toHaveProperty('drift');
    expect(
      cleanBackground(loose({ ...DRIFTING_DOTS, driftSpeed: 'fast' }))
    ).toMatchObject({ driftSpeed: 'slow' });
  });

  test('a drift sways each layer a few dozen px, slower layers less', () => {
    const at = (speed: string) =>
      backgroundProps(loose({ ...DRIFTING_DOTS, driftSpeed: speed })).style[
        '--block-drift-to'
      ];
    expect(at('slow')).toBe('calc(0px + 0px) calc(0px + -64px)');
    expect(at('slower')).toBe('calc(0px + 0px) calc(0px + -40px)');
    expect(at('slowest')).toBe('calc(0px + 0px) calc(0px + -24px)');
    const props = backgroundProps(DRIFTING_DOTS);
    expect(props['data-background-drift']).toBe('');
    expect(props.style['--block-layers-position']).toBe('0 0');
    // Toward the start or end follows the page's direction.
    expect(
      backgroundProps(loose({ ...DRIFTING_DOTS, drift: 'end' })).style[
        '--block-drift-to'
      ]
    ).toBe('calc(0px + calc(64px * var(--drift-sign, 1))) calc(0px + 0px)');
    expect(css()).toMatch(
      /:is\(\[data-block\], \[data-site\]\):dir\(rtl\) \{\s*--drift-sign: -1;/
    );
  });

  test('a glow drifts on a section and on the page, further than a pattern', () => {
    const layers = backgroundProps(
      loose({
        type: 'layers',
        layers: [{ type: 'glow', corner: 'top-start', drift: 'down' }],
      })
    );
    expect(layers['data-background-drift']).toBe('');
    expect(layers.style['--block-drift-to']).toBe(
      'calc(0px + 0px) calc(0px + 160px)'
    );
    const page = pageBackgroundProps({ type: 'glow', drift: 'start' });
    expect(page['data-page-background-drift']).toBe('');
    expect(page['data-page-background-list']).toBe('');
    expect(page.style['--page-drift-to']).toBe(
      'calc(0px + calc(-160px * var(--drift-sign, 1))) calc(0px + 0px)'
    );
    // A page glow without a drift is drawn as it always was.
    expect(pageBackgroundProps({ type: 'glow' })).not.toHaveProperty(
      'data-page-background-drift'
    );
  });

  test('a video takes MP4 or WebM up to 15 s and 8 MB, over its still', () => {
    expect(VIDEO_BACKGROUND_TYPES).toEqual(['video/mp4', 'video/webm']);
    expect(MAX_VIDEO_BACKGROUND_SECONDS).toBe(15);
    expect(MAX_VIDEO_BACKGROUND_BYTES).toBe(8 * 1024 * 1024);
    expect(cleanBackground(VIDEO)).toMatchObject({
      type: 'video',
      src: STILL,
      video: CLIP,
      position: 'center',
      dim: 80,
    });
    const props = backgroundProps(VIDEO);
    // The still is drawn as a picture is; the clip plays over it.
    expect(props['data-background']).toBe('image');
    expect(props['data-background-video']).toBe('');
    expect(props.style['--block-picture']).toBe(`url("${STILL}")`);
    expect(props.style['--block-video-cover']).toContain(
      'var(--block-fill) 80%'
    );
  });

  test('a clip whose address isn’t safe leaves the still, and no still leaves nothing', () => {
    for (const video of [
      'javascript:alert(1)',
      'https://example.com/a b.mp4',
      'https://example.com/a".mp4',
      'https://example.com/<x>.mp4',
      42,
    ]) {
      expect(cleanBackground(loose({ ...VIDEO, video }))).toEqual({
        type: 'image',
        src: STILL,
        position: 'center',
        dim: 80,
      });
    }
    expect(backgroundProps(loose({ type: 'video', video: CLIP }))).toEqual({
      style: {},
    });
  });

  test('a section with a clip has it muted, looping, inline, under a pause button', () => {
    const html = renderToStaticMarkup(
      h(Block, { name: 'x', background: { ...VIDEO, position: 'top' } }, 'Hi')
    );
    expect(html).toContain('data-background-video-layer');
    expect(html).toMatch(
      /<video autoplay muted loop playsinline disablepictureinpicture disableremoteplayback preload="auto" poster="https:\/\/example\.com\/still\.jpg" style="object-position:top">/
    );
    // Fetched only for visitors who don't ask for less motion.
    expect(html).toContain(
      `<source src="${CLIP}" media="(prefers-reduced-motion: no-preference)">`
    );
    // Hidden from screen readers; the pause button comes after the words.
    expect(html).toContain(
      '<span aria-hidden="true" data-background-video-layer'
    );
    expect(html.indexOf('Hi')).toBeLessThan(
      html.indexOf('data-background-pause')
    );
    expect(html).toContain('aria-label="Stop the moving background"');
  });

  test('the clip checks what it is given, so no HTML gets in', () => {
    const clip = (video: { src: string; still: string; position: string }) =>
      renderToStaticMarkup(
        h(BackgroundVideo, {
          video: video as Parameters<typeof BackgroundVideo>[0]['video'],
        })
      );
    const good = { src: CLIP, still: STILL, position: 'top' };
    expect(clip(good)).toContain('style="object-position:top"');
    // A position that isn't one of the five words is the centre.
    expect(
      clip({ ...good, position: 'top"><img src=x onerror=alert(1)>' })
    ).toContain('style="object-position:center"');
    // An address that isn't safe, or would break out of its quotes, draws nothing.
    for (const src of [
      'javascript:alert(1)',
      `${CLIP}"><script>alert(1)</script>`,
      `${CLIP} onerror=alert(1)`,
    ]) {
      expect(clip({ ...good, src })).toBe('');
      expect(clip({ ...good, still: src })).toBe('');
    }
  });

  test('a drifting section draws its drift on a layer under the words', () => {
    const html = renderToStaticMarkup(
      h(Block, { name: 'x', background: DRIFTING_DOTS }, 'Hi')
    );
    expect(html).toContain(
      '<span aria-hidden="true" data-background-drift-layer=""></span>Hi'
    );
    expect(html).toContain('data-background-pause');
  });

  test('the page’s pause button sits in the corner and pauses the page', () => {
    const page: PageBackground = {
      type: 'pattern',
      pattern: 'dots',
      drift: 'down',
    };
    const html = renderToStaticMarkup(
      h(CreatorTheme, { theme: { background: page } }, 'Hi')
    );
    expect(html).toContain('data-page-background-drift=""');
    expect(html).toMatch(
      /<div data-background-pause="" class="motion-reduce:hidden fixed end-3 bottom-3 z-40">/
    );
    const video = renderToStaticMarkup(
      h(
        CreatorTheme,
        { theme: { background: { type: 'video', src: STILL, video: CLIP } } },
        'Hi'
      )
    );
    expect(video).toContain('data-page-background-video=""');
    expect(video).toContain('data-background-video-layer');
    expect(
      cleanPageBackground({ type: 'video', src: STILL, video: CLIP })
    ).toMatchObject({
      type: 'video',
    });
  });

  test('moving backgrounds only move beside their pause button, and never for less motion', () => {
    const sheet = css();
    expect(sheet).toMatch(
      /@media \(prefers-reduced-motion: no-preference\) \{\s*\[data-block\]:has\(> \[data-background-pause\]\) > \[data-background-drift-layer\] \{\s*animation: levuche-block-drift 30s steps\(120\) infinite alternate both;/
    );
    expect(sheet).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{\s*\[data-background-video-layer\] \{\s*display: none;/
    );
    expect(sheet).toMatch(
      /@media \(prefers-reduced-data: reduce\) \{\s*\[data-background-video-layer\] \{\s*display: none;/
    );
    expect(sheet).not.toMatch(/random\(/);
  });

  test('the pause button speaks every language the page does', () => {
    for (const words of [
      WORDS_EN,
      WORDS_DE,
      WORDS_ES,
      WORDS_FR,
      WORDS_HI,
      WORDS_PT,
    ]) {
      expect(words.background.pause).toBeTruthy();
      expect(words.background.play).toBeTruthy();
      expect(words.background.pause).not.toBe(words.background.play);
    }
  });

  test('the settings show grain size, drift and the clip only where they apply', () => {
    const group = LOOK_SETTINGS.find((field) => field.name === 'background') as
      { fields: { name: string; when?: unknown }[] } | undefined;
    const when = Object.fromEntries(
      (group?.fields ?? []).map((field) => [field.name, field.when])
    );
    expect(when.grainSize).toEqual({ field: 'pattern', is: ['grain'] });
    expect(when.drift).toEqual({
      field: 'pattern',
      is: ['dots', 'grid', 'waves', 'grain'],
    });
    expect(when.driftSpeed).toEqual({ field: 'drift', filled: true });
    expect(when.video).toEqual({ field: 'type', is: ['video'] });
    expect(when.src).toEqual({ field: 'type', is: ['image', 'video'] });
  });
});

const CSS = () =>
  readdirSync('gallery-dist/assets')
    .filter((file) => file.endsWith('.css'))
    .map((file) => readFileSync(`gallery-dist/assets/${file}`, 'utf8'))
    .join('\n');

async function show(page: Page, element: ReactNode, dir = 'ltr') {
  await page.setContent(
    `<!doctype html><html dir="${dir}"><head><style>${CSS()}</style></head><body style="margin:0">${renderToStaticMarkup(
      element
    )}</body></html>`
  );
}

const section = (background: BlockBackground) =>
  h(
    CreatorTheme,
    {},
    h(
      Block,
      { name: 'x', background, style: { minHeight: 240 } },
      h('p', {}, 'Words on a moving background')
    )
  );

const drift = (page: Page) =>
  page
    .locator('[data-background-drift-layer]')
    .first()
    .evaluate((el) => {
      const s = getComputedStyle(el);
      return { name: s.animationName, state: s.animationPlayState };
    });

test.describe('in a browser', () => {
  test('a drift moves, and its tick box pauses it with CSS alone', async ({
    page,
  }) => {
    await show(page, section(DRIFTING_DOTS));
    expect(await drift(page)).toEqual({
      name: 'levuche-block-drift',
      state: 'running',
    });
    await page
      .getByRole('checkbox', { name: 'Stop the moving background' })
      .check();
    expect((await drift(page)).state).toBe('paused');
  });

  test('a visitor who asks for less motion gets no drift, no clip and no button', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await show(page, h('div', {}, section(DRIFTING_DOTS), section(VIDEO)));
    expect((await drift(page)).name).toBe('none');
    await expect(page.locator('[data-background-video-layer]')).toBeHidden();
    await expect(page.locator('[data-background-pause]').first()).toBeHidden();
  });

  test('the clip covers the section under the words, and the tick box shows the still', async ({
    page,
  }) => {
    await show(page, section(VIDEO));
    const layer = page.locator('[data-background-video-layer]');
    const block = page.locator('[data-block="x"]');
    expect(await layer.boundingBox()).toEqual(await block.boundingBox());
    // The words stay above the clip and can be picked.
    await expect(page.getByText('Words on a moving background')).toBeVisible();
    expect(
      await page.evaluate(() => {
        const words = document.querySelector('p')!.getBoundingClientRect();
        return document.elementFromPoint(
          words.x + 4,
          words.y + words.height / 2
        )?.tagName;
      })
    ).toBe('P');
    await page
      .getByRole('checkbox', { name: 'Stop the moving background' })
      .check();
    await expect(layer).toBeHidden();
  });

  test('the pause button is big enough to tap and sits inside the section', async ({
    page,
    isMobile,
  }) => {
    await show(page, section(DRIFTING_DOTS));
    const button = (await page
      .locator('[data-background-pause] label')
      .boundingBox())!;
    const block = (await page.locator('[data-block="x"]').boundingBox())!;
    // 44 px, 48 on a touch screen.
    expect(button.width).toBeGreaterThanOrEqual(isMobile ? 48 : 44);
    expect(button.height).toBeGreaterThanOrEqual(isMobile ? 48 : 44);
    expect(button.x + button.width).toBeLessThanOrEqual(block.x + block.width);
    expect(button.y + button.height).toBeLessThanOrEqual(
      block.y + block.height
    );
  });

  test('the drift runs toward the start in right-to-left pages too', async ({
    page,
  }) => {
    await show(
      page,
      section(loose({ ...DRIFTING_DOTS, drift: 'start' })),
      'rtl'
    );
    expect(
      await page
        .locator('[data-block="x"]')
        .evaluate((el) =>
          getComputedStyle(el).getPropertyValue('--drift-sign').trim()
        )
    ).toBe('-1');
  });
});
