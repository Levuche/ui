import { expect, test, type Page } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  CreatorTheme,
  customStyleAttributes,
  customStyleIssues,
  customStyleKey,
  customStyleSheet,
  EDIT_UI_EXCLUDED,
  fitsSetting,
  LinkCard,
  lookProps,
  MAX_SECTION_CSS,
  customStyleTooLong,
  MAX_SITE_CSS,
  PAGE_CUSTOM_STYLE_SETTING,
  scopedCustomStyle,
  SitePage,
  textProblem,
  type CustomStyleScope,
} from '../src';
import { settingToJsonSchema } from '../src/system/json-schema';
import { LOOK_SETTINGS } from '../src/system/settings';

/* Custom style (C19): checked, scoped, never scripts or files. */

const scoped = (css: string, scope: CustomStyleScope = 'section') =>
  scopedCustomStyle(css, scope);
const self = (css: string, scope: CustomStyleScope = 'section') =>
  `[data-${scope}-style="${customStyleKey(css.trim())}"]`;

test('declarations on their own style the section itself', () => {
  const css = 'box-shadow: 0 8px 24px #0002; border-radius: 22px';
  const out = scoped(css);
  expect(out.issues).toEqual([]);
  expect(out.css).toBe(
    `${self(css)}{box-shadow:0 8px 24px #0002;border-radius:22px}`
  );
});

test('every selector goes under its scope and leaves the editor out', () => {
  const css = 'h2, .card > p { letter-spacing: -0.02em }';
  const out = scoped(css);
  expect(out.issues).toEqual([]);
  expect(out.css).toBe(
    `${self(css)} h2${EDIT_UI_EXCLUDED},${self(css)} .card > p${EDIT_UI_EXCLUDED}{letter-spacing:-0.02em}`
  );
});

test('& and :scope are the section; body, html and :root the site', () => {
  const section = '&:hover { opacity: 0.9 } :scope > p { margin: 0 }';
  expect(scoped(section).css).toBe(
    `${self(section)}:hover{opacity:0.9}\n${self(section)} > p${EDIT_UI_EXCLUDED}{margin:0}`
  );
  const site = 'body { background: #F6F0E6 } :root { --site-accent: #DC6530 }';
  const out = scoped(site, 'site');
  expect(out.issues).toEqual([]);
  expect(out.css).toBe(
    `${self(site, 'site')}{background:#F6F0E6}\n${self(site, 'site')}{--site-accent:#DC6530}`
  );
});

test('a section’s style can’t reach the page or its neighbours', () => {
  for (const css of [
    'html { color: red }',
    'body p { color: red }',
    ':root { color: red }',
    '& + p { color: red }',
    '& ~ p { color: red }',
    '~ p { color: red }',
    '+ p { color: red }',
    'p :scope { color: red }',
    ':is(&) { color: red }',
    ':not(:root) { color: red }',
  ]) {
    const out = scoped(css);
    expect(out.css, css).toBe('');
    expect(out.issues.length, css).toBe(1);
  }
  expect(scoped(':scope ~ div { color: red }', 'site').css).toBe('');
  expect(scoped('p body { color: red }', 'site').css).toBe('');
});

test('a section can’t move, lift or animate itself out of its place', () => {
  for (const css of [
    '& { position: absolute; inset: 0; z-index: 99999 }',
    'position: relative; top: -400px',
    '& { transform: translateY(-400px) }',
    ':scope { translate: 0 -400px }',
    '&:hover { scale: 40 }',
    '& { margin-top: -900px }',
    'margin: 0 0 -20rem',
    '& { animation: slide 1s infinite } @keyframes slide { to { opacity: 0 } }',
    'z-index: 2',
  ]) {
    const out = scoped(css);
    expect(out.issues.length, css).toBeGreaterThan(0);
    expect(out.css, css).not.toMatch(
      /position|inset|top:|z-index|transform|translate|scale|margin-top|margin:0 0 -|animation:/
    );
  }
  // What's inside the section keeps every one of them.
  const inside =
    '.badge { position: absolute; top: -8px; z-index: 2; transform: rotate(4deg); margin-top: -4px }';
  expect(scoped(inside).issues).toEqual([]);
  // A page's own style isn't a section: its root keeps them.
  expect(scoped('position: relative; top: 4px', 'site').issues).toEqual([]);
});

test('a section can’t stop clipping what’s inside it', () => {
  for (const css of [
    'overflow: visible',
    '& { overflow-y: auto }',
    ':scope { overflow: clip visible }',
    'clip-path: none',
    '& { -webkit-clip-path: inset(-100vh) }',
    'overflow-clip-margin: 100vh',
  ]) {
    const out = scoped(css);
    expect(out.issues.length, css).toBeGreaterThan(0);
    expect(out.css, css).not.toMatch(/overflow|clip-path/);
  }
  // Values that still clip are kept, and inside the section anything goes.
  for (const css of [
    'overflow: hidden',
    '& { overflow: clip }',
    '.photo { overflow: visible; clip-path: circle(50%) }',
  ]) {
    expect(scoped(css).issues, css).toEqual([]);
  }
});

test('content: holds a mark, not words', () => {
  for (const css of [
    'h2::after { content: "→" }',
    'li::before { content: "•" }',
    'p::after { content: "" }',
    'p::after { content: "..." }',
  ])
    expect(scoped(css).issues, css).toEqual([]);
  for (const css of [
    'h2::after { content: "Pay here: example.com" }',
    "p::before { content: 'Call me' }",
  ]) {
    const out = scoped(css);
    expect(out.issues.length, css).toBe(1);
    expect(out.css, css).toBe('');
  }
});

test('motion is written so reduced motion stops it', () => {
  const css =
    '.dot { animation: pulse 2s infinite } a { transition: color .2s } @keyframes pulse { to { opacity: .4 } }';
  const out = scoped(css);
  expect(out.issues).toEqual([]);
  expect(out.css).toContain(
    `@media (prefers-reduced-motion: no-preference){${self(css)} .dot${EDIT_UI_EXCLUDED}{animation:${customStyleKey(css)}-pulse 2s infinite}}`
  );
  expect(out.css).toContain(
    `@media (prefers-reduced-motion: no-preference){${self(css)} a${EDIT_UI_EXCLUDED}{transition:color .2s}}`
  );
  // Still-only rules stay as they were.
  expect(scoped('h2 { color: red }').css).not.toContain(
    'prefers-reduced-motion'
  );
});

test('nothing loads files or runs code', () => {
  for (const css of [
    'a { background: url(https://example.com/x.png) }',
    'a { background: url(javascript:alert(1)) }',
    'a { background: URL("x.png") }',
    'a { background-image: image-set("x.png" 1x) }',
    'a { background-image: -webkit-image-set("x.png" 1x) }',
    'a { cursor: url(x.cur), auto }',
    'a { mask: url(#m) }',
    'a { filter: url(#f) }',
    'a { color: expression(alert(1)) }',
    'a { behavior: url(x.htc) }',
    'a { -moz-binding: url(x.xml#x) }',
    'a { color: attr(href) }',
    'a { background: paint(x) }',
    'a { background: element(#x) }',
    '@import "x.css";',
    '@import url(x.css);',
    '@font-face { font-family: x; src: url(x.woff2) }',
    '@namespace svg url(http://www.w3.org/2000/svg);',
    '@layer x { a { color: red } }',
    '@property --x { syntax: "<color>" }',
    '@page { margin: 0 }',
  ]) {
    const out = scoped(css);
    expect(out.css, css).toBe('');
    expect(out.issues.length, css).toBeGreaterThan(0);
  }
});

test('anything that could hide what it says refuses the whole style', () => {
  for (const css of [
    'a { background: u\\72l(x) } h2 { color: red }',
    'h2 { color: red } a { content: "</style><script>alert(1)</script>" }',
    'h2 { color: red } a { content: "<" }',
    'h2 { color: red } a { content: "javascript:alert(1)" }',
    'h2 { color: red } /* never closed',
    'h2 { color: red } a { content: "never closed }',
    'h2 { color: red\u0000 }',
    'h2 { color: red }}',
  ]) {
    const out = scoped(css);
    expect(out.css, css).toBe('');
    expect(out.issues.length, css).toBe(1);
  }
});

test('what’s written out can never close its <style>', () => {
  // A `<` outside quotes is only kept in a range query, with a space after.
  const out = scoped('@media (width </style>) { h2 { color: red } }');
  expect(out.css).not.toContain('</');
  expect(out.css).not.toContain('<!');
  expect(out.css).not.toMatch(/--!?>/);
  expect(scoped('h2 { content: "--!>" }').css).not.toMatch(/--!?>/);
  const range = scoped('@media (400px <= width < 600px) { h2 { color: red } }');
  expect(range.issues).toEqual([]);
  expect(range.css).toContain('@media (400px <= width < 600px){');
  expect(scoped('h2 < p { color: red }').css).toBe('');
  // A comment between / and * can't make them open or close one.
  const comment = scoped('h2 { width: calc(4px //**/* 2) }');
  expect(comment.css).toContain('calc(4px / * 2)');
  expect(scoped('h2 { width: calc(4px *//**// 2) }').css).not.toContain('*/');
  expect(scoped('h2 { width: calc(1px < 2px) }').css).toBe('');
});

test('only what’s refused is left out, with its line', () => {
  const css = [
    'h2 { letter-spacing: 3px }',
    'a { position: fixed; color: red }',
    'p { background: url(x.png) }',
    '@import "x.css";',
  ].join('\n');
  const out = scoped(css);
  expect(out.issues.map((one) => one.line)).toEqual([2, 3, 4]);
  expect(out.issues[0]!.message).toContain('position: fixed');
  expect(out.css).toContain('letter-spacing:3px');
  expect(out.css).toContain('color:red');
  expect(out.css).not.toContain('fixed');
  expect(out.css).not.toContain('url');
  expect(out.css).not.toContain('import');
});

test('media, supports, container and keyframes work, renamed per style', () => {
  const css = [
    '@media (max-width: 600px) { h2 { font-size: 20px } }',
    '@supports (display: grid) { p { display: grid } }',
    '@container card (min-width: 400px) { p { margin: 0 } }',
    '@keyframes glow { from { opacity: 0 } 50% { opacity: 0.5 } to { opacity: 1 } }',
    'h2 { animation: glow 1s ease, levuche-rise 2s }',
  ].join('\n');
  const out = scoped(css);
  expect(out.issues).toEqual([]);
  const key = customStyleKey(css);
  expect(out.css).toContain('@media (max-width: 600px){');
  expect(out.css).toContain('@supports (display: grid){');
  expect(out.css).toContain('@container card (min-width: 400px){');
  expect(out.css).toContain(
    `@keyframes ${key}-glow{from{opacity:0}50%{opacity:0.5}to{opacity:1}}`
  );
  // Its own keyframes are renamed; Levuche's are left as they are.
  expect(out.css).toContain(`animation:${key}-glow 1s ease, levuche-rise 2s`);
});

test('selectors creators use are kept', () => {
  const css = [
    'a[href^="https" i]:hover { color: red }',
    'li:nth-child(2n+1 of .x):not(.y, :has(> img)) { color: red }',
    '.card::before { content: "\\2192" }',
    'p:first-letter { font-size: 2em }',
    'input::placeholder, :focus-visible { outline: 2px solid }',
    '#hero h1 { font-weight: 900 !important }',
    '* { box-sizing: border-box }',
    ':where(h1, h2):lang(en) { hyphens: auto }',
  ].join('\n');
  const out = scoped(css);
  expect(out.issues).toEqual([]);
  expect(out.css).toContain('a[href^="https" i]:hover');
  expect(out.css).toContain(':nth-child(2n+1 of .x):not(.y,:has( > img))');
  expect(out.css).toContain(
    `.card${EDIT_UI_EXCLUDED}::before{content:"\\2192"}`
  );
  expect(out.css).toContain(`p${EDIT_UI_EXCLUDED}::first-letter`);
  expect(out.css).toContain('font-weight:900 !important');
});

test('nested rules, odd pseudo-classes and a pseudo-element mid-way are refused', () => {
  for (const css of [
    '.a { .b { color: red } }',
    '.a { &:hover { color: red } }',
    ':host { color: red }',
    '::part(x) { color: red }',
    '::backdrop { background: red }',
    '::before p { color: red }',
    'svg|a { color: red }',
  ]) {
    expect(scoped(css).css, css).toBe('');
  }
});

test('too long is refused whole, with the limit', () => {
  const rule = 'h2 { color: red }\n';
  const section = rule.repeat(Math.ceil(MAX_SECTION_CSS / rule.length) + 1);
  expect(scoped(section).css).toBe('');
  expect(scoped(section).issues[0]!.message).toContain('6,000');
  expect(scoped(section, 'site').issues).toEqual([]);
  const site = rule.repeat(Math.ceil(MAX_SITE_CSS / rule.length) + 1);
  expect(scoped(site, 'site').issues[0]!.message).toContain('10,000');
});

test('a section holds 6,000 characters: at the limit, one over and a paste over', () => {
  expect(MAX_SECTION_CSS).toBe(6000);
  // A rule, then a comment that runs to the length asked for.
  const fill = (length: number) =>
    'h2 { color: red }\n/*' + 'x'.repeat(length - 22) + '*/';
  // At the limit: drawn.
  expect(scoped(fill(MAX_SECTION_CSS)).issues).toEqual([]);
  expect(scoped(fill(MAX_SECTION_CSS)).css).toContain('color:red');
  // One over: refused whole, saying how far over and where shared rules go.
  expect(scoped(fill(MAX_SECTION_CSS + 1)).issues).toEqual([
    {
      line: 1,
      message:
        "This custom style has 6,001 characters, 1 over the 6,000 a section can hold. Rules several sections share can go in the page's custom style (up to 10,000).",
    },
  ]);
  // A long paste: the same, with the count.
  expect(customStyleTooLong(8450, 'section')).toContain('2,450 over');
  expect(customStyleTooLong(10001, 'site')).toBe(
    'This custom style has 10,001 characters, 1 over the 10,000 a page can hold. Move rules into the sections they style.'
  );
});

test('a style saved under the old limit draws exactly as before', () => {
  const old = 'h2 { letter-spacing: -0.02em }\n& { border-radius: 22px }';
  expect(scoped(old).issues).toEqual([]);
  // The same key and rules as under 0.20.1: only the cap moved.
  expect(scoped(old).css).toBe(
    `[data-section-style="${customStyleKey(old.trim())}"] h2:not(${EDIT_UI_EXCLUDED.slice(5, -1)}){letter-spacing:-0.02em}\n[data-section-style="${customStyleKey(old.trim())}"]{border-radius:22px}`
  );
});

test('nothing set writes nothing: a page without custom style is unchanged', () => {
  const draw = (theme = {}, sectionCss?: string[]) =>
    renderToStaticMarkup(
      createElement(
        CreatorTheme,
        { theme, sectionCss },
        createElement(
          SitePage,
          null,
          createElement(LinkCard, { href: 'https://example.com', title: 'Hi' })
        )
      )
    );
  const before = draw();
  expect(draw({ customCss: '' }, ['', '   '])).toBe(before);
  expect(draw({ customCss: 'url(x)' })).toBe(before);
  expect(before).not.toContain('data-site-style');
  expect(before).not.toContain('data-site-custom');
  expect(lookProps('link-card', {})).not.toHaveProperty('data-section-style');
  expect(lookProps('link-card', { customCss: '  ' })).not.toHaveProperty(
    'data-section-style'
  );
});

test('the page draws one sheet: the site’s first, then each section once', () => {
  const site = 'h2 { color: red }';
  const section = 'border-radius: 22px';
  const html = renderToStaticMarkup(
    createElement(
      CreatorTheme,
      { theme: { customCss: site }, sectionCss: [section, section, undefined] },
      createElement(LinkCard, {
        href: 'https://example.com',
        title: 'Hi',
        customCss: section,
      })
    )
  );
  expect(html).toContain(`data-site-style="${customStyleKey(site)}"`);
  expect(html).toContain(`data-section-style="${customStyleKey(section)}"`);
  const sheet = customStyleSheet(site, [section, section]);
  expect(sheet.split('\n')).toHaveLength(2);
  expect(sheet.indexOf('data-site-style')).toBeLessThan(
    sheet.indexOf('data-section-style')
  );
  expect(customStyleAttributes(section, 'section')).toEqual({
    'data-section-style': customStyleKey(section),
  });
});

test('the settings check custom style, and agents are told the rules', () => {
  const field = LOOK_SETTINGS.find((one) => one.name === 'customCss')!;
  expect(field).toMatchObject({
    type: 'longText',
    kind: 'sectionCss',
    maxLength: MAX_SECTION_CSS,
    panel: 'more',
  });
  expect(fitsSetting(field, 'h2 { color: red }')).toBe(true);
  expect(fitsSetting(field, '')).toBe(true);
  expect(textProblem(field, 'a { background: url(x) }')).toBe('not-safe-css');
  expect(textProblem(field, 'body { color: red }')).toBe('not-safe-css');
  expect(textProblem(PAGE_CUSTOM_STYLE_SETTING, 'body { color: red }')).toBe(
    null
  );
  expect(PAGE_CUSTOM_STYLE_SETTING.maxLength).toBe(MAX_SITE_CSS);
  const schema = settingToJsonSchema(field);
  expect(schema.maxLength).toBe(MAX_SECTION_CSS);
  expect(schema.description).toContain('url()');
  expect(customStyleIssues(42)).toHaveLength(1);
  expect(customStyleIssues(undefined)).toEqual([]);
});

const demo = (page: Page, id: string) =>
  page
    .getByTestId('panel-light')
    .locator('[data-testid="custom-style"]')
    .getByTestId(id);

test.describe('in a browser', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1400, height: 900 });
    const response = await page.goto('/');
    expect(response?.status(), 'the gallery should load').toBe(200);
  });

  test('the section’s own style reaches only that section', async ({
    page,
  }) => {
    const card = demo(page, 'custom-style-card');
    await expect(card).toHaveCSS('border-top-left-radius', '22px');
    await expect(card).toHaveCSS('isolation', 'isolate');
    const plain = demo(page, 'custom-style-plain');
    await expect(plain).not.toHaveCSS('border-top-left-radius', '22px');
  });

  test('a section’s style keeps it in its own slot', async ({ page }) => {
    // What a section that tried to cover the page draws: refused parts left
    // out, the rest kept, isolated as the page's stylesheet isolates it.
    const css =
      '& { position: absolute; inset: -100vh -100vw; z-index: 99999; transform: translateY(-400px); margin-top: -900px; background: rgb(255, 0, 0) }';
    const { css: drawn, key } = scoped(css);
    await page.setContent(
      `<style>[data-section-style]{position:relative;isolation:isolate}${drawn}</style>
       <main style="width:600px">
         <section id="a" style="height:200px">First</section>
         <section id="b" data-section-style="${key}" style="height:200px">Second</section>
       </main>`
    );
    const box = await page.locator('#b').boundingBox();
    expect(box).toMatchObject({ x: 8, y: 208, width: 600, height: 200 });
    // The colour, which can't move anything, is kept.
    await expect(page.locator('#b')).toHaveCSS(
      'background-color',
      'rgb(255, 0, 0)'
    );
  });

  test('what’s inside a styled section stays in its box, a badge across its edge too', async ({
    page,
  }) => {
    // Drawn in the gallery, so the package's own stylesheet applies.
    const { css: drawn, key } = scoped(
      '.big { position: absolute; inset: -100vh -100vw; z-index: 99999; background: rgb(255, 0, 0) }'
    );
    await page.evaluate(
      ({ drawn, key }) => {
        const style = document.createElement('style');
        style.textContent = drawn;
        const box = document.createElement('div');
        box.id = 'bounds';
        box.style.cssText =
          'position:fixed;inset:0;z-index:2147483647;background:#fff;padding:120px 40px';
        box.innerHTML = `<section id="a" style="height:160px">First</section>
          <section id="b" data-section-style="${key}" style="height:160px;margin-top:24px;padding:16px">
            <span class="big"></span>
            <span id="badge" data-place="top-end" data-place-overlap="edge" style="position:absolute;width:64px;height:24px;background:rgb(0,0,255)"></span>
          </section>`;
        document.body.append(style, box);
      },
      { drawn, key }
    );
    const hit = (x: number, y: number) =>
      page.evaluate(
        ([x, y]) =>
          document.elementFromPoint(x, y)?.id ||
          document.elementFromPoint(x, y)?.className,
        [x, y]
      );
    // Over the first section, and well past the second's edges: not drawn.
    expect(await hit(100, 180)).toBe('a');
    expect(await hit(100, 700)).toBe('bounds');
    // Inside the second section it still draws.
    expect(await hit(100, 400)).toBe('big');
    // The badge across the top edge shows whole, its top half outside the
    // section, in the room the clip leaves (the big element draws there too).
    const badge = (await page.locator('#badge').boundingBox())!;
    const section = (await page.locator('#b').boundingBox())!;
    expect(badge.y).toBeLessThan(section.y);
    const under = (x: number, y: number) =>
      page.evaluate(
        ([x, y]) => document.elementsFromPoint(x, y).map((e) => e.id),
        [x, y]
      );
    for (const [x, y] of [
      [badge.x + 2, badge.y + 2],
      [badge.x + badge.width - 2, badge.y + 2],
    ])
      expect(await under(x, y)).toContain('badge');
  });

  test('the site’s style reaches the page but never the editor’s buttons', async ({
    page,
  }) => {
    const root = demo(page, 'custom-style-page');
    await expect(root).toHaveCSS('outline-color', 'rgb(1, 2, 3)');
    await expect(demo(page, 'custom-style-heading').locator('h2')).toHaveCSS(
      'letter-spacing',
      '3px'
    );
    // "button { visibility: hidden }" leaves the frame's buttons, which
    // show while the frame is selected, as the demo's is.
    const settings = root.locator('[data-block-frame-bar] button').first();
    await expect(settings).toHaveCSS('visibility', 'visible');
  });
});
