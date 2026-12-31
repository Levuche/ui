# Levuche UI

The blocks a creator's [levuche.page](https://levuche.page) site is built
from: profile, links and buttons, packs and checkout, video, reels,
newsletter and footer. Every block follows the creator's theme, so each page
can have its own colours, corners, button shape and font.

The creator site app renders pages with these blocks, and the page editor in
the Levuche dashboard uses the same blocks to show creators their page as
they design it. Levuche's own website and app UI (sign-up, dashboard,
settings, marketing pages) is not here; it lives in each app's own code.

Built from the boards in [Levuche/design](https://github.com/Levuche/design)
(`canvas/Organisms` "Creator kit" and the creator-site screens) and the
`--site-*` tokens in `tokens/levuche-tokens.css` (v1.1).

Levuche is a product managed by Jagodana LLC. The code is under the
[PolyForm Noncommercial License 1.0.0](LICENSE.md): free for personal,
hobby, study and other noncommercial use. Using it in a business or
anything that earns money needs a commercial licence from Jagodana LLC. See
[Licence](#licence).

## Start here

For a developer, or an AI agent, picking this repository up cold:

1. **Set up.** Node 22 (CI uses it). `npm ci`, then `npm run check` and
   `npm run build`. Both must pass before any push.
2. **Find the work.** Open issues are grouped by milestone: **R1 Launch**
   first, then R2 Polish, R3 More pages and stats, R4 Selling and extras.
   The plan behind them is Levuche/app#45. Check an issue's milestone
   before starting it, and finish R1 before anything later.
3. **Know the code.** `src/atoms`, `src/molecules` and `src/organisms` are
   the blocks, smallest to largest; `src/templates` holds whole pages.
   `src/system/registry.ts` describes every block's settings for the page
   editor, and `src/settings-check.ts` fails the type check when a prop is
   in neither `settings` nor `appOnly`. `src/system/words/` holds every word
   a visitor reads, one file per language. `src/index.ts` is what apps
   import. `gallery/` is the test page, `stories/` is Storybook, `e2e/` the
   tests.
4. **Test.** `npm run test:e2e` runs every test in Chromium. Without a
   browser installed, `npx playwright test --project=desktop` still runs the
   plain tests (settings, words, registry, parsers) and skips the rest;
   CI runs them all. Run the full phone, tablet and desktop checks once per
   release, not on every push.
5. **Ship.** One branch and one pull request into `dev` per issue (see
   "Branches and releases"), with a CHANGELOG line under Unreleased. Only a
   maintainer approves, merges and pushes tags.

Work in flight: screenshot checks for every story (#12, paused to a later
release; pull request #56 is for reference only and is never merged).

## Use it in a Levuche app

Install a released version straight from GitHub (no npm account or token
needed):

```bash
npm install github:Levuche/ui#v0.32.9
```

The package ships TypeScript source. In a Next.js app:

```ts
// next.config.ts
const nextConfig = { transpilePackages: ['@levuche/ui'] };
```

```css
/* the app's global CSS */
@import 'tailwindcss';
@import '@levuche/ui/tokens.css';
/* Let Tailwind see the classes the blocks use. */
@source '../../node_modules/@levuche/ui/src';
```

```tsx
import {
  CreatorTheme,
  CreatorHeader,
  LinkList,
  SiteLinkButton,
  YouTubeVideo,
  type SiteTheme,
} from '@levuche/ui';

// Saved with the creator's page; every field is optional.
const theme: SiteTheme = {
  scheme: 'dark',
  colors: { accent: '#0f766e', onAccent: '#ffffff' },
  corners: 'square', // square, soft or round
  buttonShape: 'rounded', // square, rounded or pill
  font: "'Sora', sans-serif",
};

<CreatorTheme theme={theme}>
  <CreatorHeader name="Desi Origins" tagline="How everyday things began" />
  <SiteLinkButton href="https://example.com/presets" fullWidth>
    Shop my presets
  </SiteLinkButton>
  <LinkList links={[{ label: 'YouTube', href: 'https://youtube.com/@x' }]} />
  <YouTubeVideo
    video="https://youtu.be/M7lc1UVf-VE"
    title="How tea came to India"
  />
</CreatorTheme>;
```

The app provides `react`, `clsx`, `tailwind-merge` and Tailwind CSS v4
(peer dependencies).

### Colours a visitor can read

`isSafeColor` only checks that a colour is a plain value. A screen that needs
nothing else imports it from `@levuche/ui/safe-color`, which brings no font
catalogue with it. In the theme editor,
`contrastIssues(theme)` says which of the creator's pairs are too faint to
read by WCAG 2.2 AA (4.5:1 for text, 3:1 for buttons against the page): text
and softer text on the page and on cards, links, button text on the accent,
text on the band, and buttons against the page. Each issue has a `label` to
show, its `ratio`, what it `needed`, the colour to `change` (the one the
creator picked) and a `suggestion`: the nearest colour, same hue, that
passes. `fixContrast(theme)` applies every suggestion, for a "Fix all"
button, and `contrastRatio(a, b)` measures any two colours.

```tsx
contrastIssues({ colors: { accent: '#fbbf24', onAccent: '#ffffff' } });
// [{ label: 'Button text on the accent colour', ratio: 1.66, needed: 4.5,
//    change: 'onAccent', suggestion: '#545454', ... }, ...]
```

A colour for words set apart (`highlightColor`, the page's or a section's)
needs only 3:1, which `highlightColorIssue(color, theme, look)` checks. A
title shows it exactly as picked, and smaller words draw it in the nearest
shade of the same hue that reaches 4.5:1, which `highlightSmallColor` gives
an editor to show or explain.

### Reminders for an editor

Two checks find what a visitor would miss, to list beside a field and never
to refuse a page over:

- `pictureDescriptionIssues(id, props)`: the pictures in a section with an
  empty description and no words beside them, as
  `[{ path: ['pictures', 0, 'alt'], label: 'What it shows' }]`. A picture
  beside its own title isn't one, since an empty description is right when
  it only repeats those words.
- `customStyleWarnings(css)`: a custom style that hides the outline showing
  people on a keyboard where they are, with nothing in its place, with its
  line and what to do.

## Theming

Every block reads only `--site-*` CSS variables. `<CreatorTheme>` sets them:

- `scheme`: `light` or `dark`, the sample creator's base colours, or
  `auto` for whichever the visitor's device is set to, with `colors` as the
  light version and `darkColors` as the dark one.
- `colors`: any of `bg`, `surface`, `surface2`, `border`, `text`, `text2`,
  `link`, `accent`, `onAccent`, `band`, `onBand`. Only plain colour values
  (hex, `rgb()`, `hsl()`, `oklch()`) are used; anything else is dropped, since
  creators type these in.
- A section's own `darkColors` (ui#324), the same keys as its `colors`,
  are what it uses on an Auto page when the visitor's device is dark, and
  in an editor's preview of the dark version (`<CreatorTheme scheme="dark">`
  on an Auto theme). A key left out keeps the section's light colour, and a
  colour the section doesn't set follows the page and its tone. Light and
  dark pages ignore them. `sectionContrastIssues(theme, look)` checks a
  section's own colours over the page's, in both versions on an Auto page:
  light colours left on a dark device show up there `inDark`, with a
  `darkColors` key to change and a suggestion that passes.
- `corners`: `square`, `soft` or `round` for cards and tiles.
- `buttonShape`: `square`, `rounded` or `pill`.
- `width`, `sectionGap`, `radius` and `buttonRadius` (C18, each in px):
  how wide the page's content grows (320 to 1440; left out, 576 for a
  column and 1152 for `<SiteGrid>`), the space between sections (0 to 96;
  it replaces `<SitePage>`'s `gap` and `<SiteGrid>`'s 16 px), and exactly how
  round cards and buttons are (0 to 48), in place of `corners` and
  `buttonShape`. Width and gap are written in rem, so they are the pixels
  chosen at the usual text size and grow with the visitor's own; phones
  always use their whole width. A number out of range is brought to the
  nearest end (`cleanSizing`), anything else is dropped.
  A section can set its own `space` (`{ top, bottom }`, 0 to 96 px, in
  rem) in place of the page's gap on that side, in a one-column page: the
  first section's top is the space at the page's start, and where two
  neighbours both set the space between them the lower one's top wins. A
  page of tiles (`<SiteGrid>`) keeps its gap (`cleanSpace`, `spaceProps`).
  `PAGE_SIZING_SETTINGS` describes them for an editor.
- `customCss` (C19): the creator's own CSS for the whole site, for what no
  setting covers. `<CreatorTheme>` checks it and puts every rule under the
  page (`body`, `html`, `:root` or `&` at the start of a selector mean the
  page itself); a section's own `customCss` goes under that section, and
  `<CreatorTheme sectionCss={blocks.map((b) => b.props.customCss)}>` draws
  those rules too. Never scripts or files: `url()`, `@import`, `@font-face`,
  `position: fixed` and more are refused (`customStyleIssues` says what and
  where), and the editor's frame is always left out. A section's style
  holds up to `MAX_SECTION_CSS` (6,000) characters and the site's
  `MAX_SITE_CSS` (10,000); a longer one is refused whole with
  `customStyleTooLong`'s sentence, which says how far over it is. See
  `src/system/custom-style.ts`. What's allowed but hides the keyboard's
  focus outline is in `customStyleWarnings`.
  A style reaches a part of a section by its **part name**, never by its
  place in the markup: every meaningful part carries `data-part`
  (`[data-part='title'] { letter-spacing: -0.02em }`). The same part has
  the same name in every section (`title`, `detail`, `button`,
  `button-icon`, `picture`, `link-row`, `row-icon-tile`, `arrow-circle`,
  `tag`, `price` and the rest of `PARTS` in `src/system/parts.ts`), and
  `BLOCK_PARTS` / `blockParts(id)` list what each section draws, for an
  editor, an agent schema or docs. The names are a public API: renaming or
  removing one needs a migration of saved custom styles and a CHANGELOG
  note. Nothing in `tokens.css` reads them, so they change no look.
- `font`: a CSS font-family list (the app loads the font). Every word on
  the page uses it, and headings too unless `headingFont` is set.
- `headingFont`: the font for headings (`h1` to `h6`) and the creator's
  name. Left out, headings keep `font`, as they always have.
- `headingColor` and `subheadingColor` (app#3): plain colours for the
  page's headings, the creator's name and section titles (`h1`, `h2`), and
  for its subheadings, the titles inside sections (`h3` to `h6`). Each
  changes `--site-text` on the heading itself, so a heading the creator or
  a block gave another colour (the accent, a name tint, the softer text)
  keeps it, and so do headings on a card with its own fill, a coloured tone
  (accent, band, notice) or a section with its own page, card or text
  colour (`data-own-colors`). `headingColorIssue(color, theme)` says when
  one wouldn't read (4.5:1 on the page and on plain, filled and muted
  cards, in both versions of an Auto page). Left out, headings stay in the
  text's colour.
- `darkHeadingColor` and `darkSubheadingColor` (app#3): on an Auto page,
  the headings' and subheadings' colours in the dark version, since one
  colour rarely reads on both a light and a dark page. `headingColor` and
  `subheadingColor` are then the light version's. Left out, the dark
  version uses the light one. `headingColorIssue(color, theme, version)`
  checks one version's colour on that version alone. Ignored for light and
  dark pages.
- `fonts`: the creator's own uploaded fonts, each a family name, an https
  address or a path on the site, its weight (or a variable font's range)
  and style. `<CreatorTheme>` writes them as `@font-face` rules with
  `font-display: swap`; anything that isn't a plain address to a font file
  is dropped. Name them in `font` or `headingFont`, as
  `siteFontStack('Inter Tight')` does. `SITE_FONTS` lists sixteen fonts
  devices already have, which load nothing.
- `catalogueFonts`: families from the free font catalogue (`FONT_CATALOGUE`,
  75 families from Google Fonts with Latin, Latin Extended, Devanagari,
  Gujarati, Bengali, Tamil, Arabic and Japanese)
  the page uses anywhere, by id, as `['playfair-display', 'hind']`.
  `<CreatorTheme>` writes their `@font-face` rules from
  `https://fonts.levuche.page` with `font-display: swap` and each script's
  `unicode-range`, so a visitor downloads only the files the page's letters
  need. `font`, `headingFont`, `displayFont` and `highlightFont` also take
  `g:<id>` (a catalogue family) and `d:<id>` (one of `SITE_FONTS`), and a
  family named that way is loaded without being listed. At most 20.
- An uploaded font for some words: a text style's `family` and a rich
  text font mark take `u:<name>`, the font's family name as `fonts` lists
  it (`ownFontRefName`, `ownFontList`). The uploaded fonts' rules are
  written after the catalogue's, so an uploaded "Inter" draws in place of
  the free one.
- Font references: a setting names a font as `heading`, `text`,
  `d:<device font>`, `g:<catalogue family>` or `u:<uploaded font id>`.
  `resolveFont(value, { uploads })` gives its font-family list (or the font
  list saved before references, as it is), `fontRefCss({ font, weight,
italic })` its CSS with the weight snapped to one the family has, and
  `FONT_PAIRS` the ready-made heading and words pairs. See the System/Font
  references story.
- `textSize`: `compact`, `normal` (the default) or `large`. Every size
  stays in rem, so it follows the visitor's own text size and zoom; compact
  leaves small print as it is.
- `displayFont`: a second font for a few words set apart, such as the
  header's `highlight`; it falls back to `font`.
- `cards`: `flat` (the default), `outline` (a thin line), `raised` (a soft
  shadow tinted with the accent) or `glass` (see-through and blurred over the
  page's background). It restyles every card on the page; a block that picks
  its own `shadow` keeps it. The page's background itself is set by the app.
- `hover`: what links and linked cards do under the pointer, on tap and when
  a keyboard reaches them. `lift` (the default) raises them a little and
  presses them in on tap; `tint` deepens their fill; `zoom` grows the picture
  inside a little, clipped to the card; `glow` draws a line and a soft glow in
  the button colour inside the edge; `none` keeps them still. Nothing moves
  for visitors who ask for less motion: colour changes stay, and `zoom`
  tints instead. A block can pick its own with the `hover` look prop. Your
  own linked card joins in with a `data-lift` attribute, and the page editor
  can show a hover without the pointer with `data-hover-preview` (`press` for
  the tap) on the card or anything around it.
- `tap`: what links, linked cards and chosen buttons do on tap and click.
  `auto` (the default) follows `hover`, as before; `press` presses down a
  little, so a tap on a phone shows; `none` stays still. A block can pick its
  own `tap`. Never for visitors who ask for less motion.
- `entrance`: how the page's sections appear as it opens. `none` (the
  default) draws them as they are; `fade` fades every section in; `rise`
  fades them in as they rise a little; `stagger` brings them in one after
  another, top to bottom, the tenth and later together. The sections are the
  children of `<SitePage>` (give it one child per section) and the blocks of
  `<SiteGrid>`. It's CSS only, plays once in under a second and a half,
  leaves nothing moved once it ends and never plays for visitors who ask for
  less motion. A section whose block picks its own `motion` keeps that
  one. `PAGE_MOTION_SETTINGS` describes `entrance`, `entranceWhen` and
  `hover` for an editor.
- `entranceWhen`: when the entrances play. `open` (the default) as the page
  opens; `scroll` as each section scrolls into view, on CSS scroll-driven
  animation, done once the section is in. It covers a section's own
  `motion` and its items too. Sections already on screen, and every section
  in a browser that can't play it, are simply there.
- `sectionDefaults`: what every section takes unless it sets its own, set
  once instead of on each section: `shadow` (on every section that's a
  card), `surface` (the card style of every section in the usual card
  colour), `buttonStyle` (every section's buttons, field by field, so a
  section that changes only its corners keeps the page's colours) and
  `badge` (every badge's look; each keeps its own words and date). Each
  takes the same values, and the same checks, as a section's own.
  `PAGE_SECTION_DEFAULT_SETTINGS` describes them for an editor. Left out,
  every section draws as before.
- `language`: the page's language, as a tag such as `hi`, `es` or `pt-BR`.
  See "The page's language" below.

Buttons also take `variant` (`solid`, `outline`, `soft`, `text`) and `size`
(`sm`, `md`, `lg`), so creators can pick them per block.

### One block's own look

Every block also takes the same look props, on top of the page theme, so a
creator can change one block without touching the others:

| Prop                                   | Values                                                                              |
| -------------------------------------- | ----------------------------------------------------------------------------------- |
| `tone`                                 | `surface`, `muted`, `inset`, `accent`, `band`, `notice`, `outline`, `plain`         |
| `size`                                 | `sm`, `md`, `lg`: padding, gaps and type together                                   |
| `radius`                               | `theme` (the page's corners), `none`, `sm`, `md`, `lg`, `full`                      |
| `align`                                | `start`, `center`, `end`                                                            |
| `shadow`                               | `none`, `sm`, `md`, `lg`                                                            |
| `motion`                               | `none` (as the page), `fade`, `rise`, `scale`, `still`; off for less motion         |
| `itemEntrance`                         | `together`, `one-by-one`: a list's link rows or cards, within a second              |
| `effect`                               | `none`, `float`, `pulse`, `shimmer`, `tilt` (a small loop)                          |
| `attention`                            | `{ effect: 'shine' \| 'wiggle', plays }`: catches the eye once (see below)          |
| `colors`                               | this block's own colours, the same keys as the theme                                |
| `darkColors`                           | on an Auto page, its colours when the device is dark; a key left out keeps `colors` |
| `font`                                 | this block's own font, for its headings too unless `headingFont` is set             |
| `headingFont`                          | this block's own font for its headings                                              |
| `background`                           | a gradient, a faint pattern or a picture behind the words (see below)               |
| `surface`                              | the card's own fill, colour and shadow, its words kept readable                     |
| `tag`                                  | a badge: short words, colour, place, tilt, hide-after date (see Badges)             |
| `presence`                             | a live status on the picture or card, by hand or hours (see Live status)            |
| `hideOn`                               | screens to hide it on: `phone`, `tablet`, `desktop`                                 |
| `hover`                                | its links' hover: `lift`, `tint`, `zoom`, `glow`, `none`                            |
| `cardHover`, `buttonHover`, `rowHover` | its card, buttons and list rows under the pointer, over `hover`                     |
| `tap`                                  | `auto` (as the page), `press`, `none`                                               |

`effect` keeps a block moving a little once it's on the page: `float`,
`pulse` and `shimmer` each play for under five seconds, so they need no pause
button, and `tilt` leans towards the mouse. None of them flashes or moves for
visitors who ask for less motion. Put `<BlockEffects />` (or call
`useBlockEffects()`) once on the page so loops hold still while a block is
off screen and `tilt` follows the pointer; without it the loops still play.

`attention` makes one section catch the eye: `shine` sweeps a light across
it and `wiggle` rocks it a little. It plays `plays` times (1 to 3, 2 when
left out) from 0.6s in and is over within five seconds, then stays still. It
takes the place of `effect` on that section, moves only by transform, waits
while the section is off screen (with `<BlockEffects />`), and never plays
for visitors who ask for less motion. A page keeps it on one section:
`attentionKeeper(looks, chosen)` says which, so an editor can take it off the
others and say so. `SiteTheme` `attention: 'off'` stills them all.

A tone swaps the colours inside the block, so text, links and buttons stay
readable: in an `accent` block, solid buttons turn inside out. Text boxes keep
the page's colours in any tone. Blocks also take an `id`, `className`,
`style`, `ref` and `data-*` attributes.

`inset` presses the block into the page: a shade off the page's colour with a
soft shadow inside its top edge, beside cards that are raised.

#### A block's own background

`background` puts a gradient, a pattern or a picture behind a block's words,
over any tone, corners and card style, and inside `withBlockLook` and
`<Block>` too. Colours are the theme's, by name, so a background follows the
creator's theme and dark mode; a creator never types CSS.

```tsx
// Two or three theme colours, at any angle. `move` drifts it across once.
<BookingCard background={{ type: 'gradient', stops: ['accent', 'band'], angle: 135 }} />

// lines, rings, dots, grid, waves or stars, in a theme colour, 12% strong (30% at most).
<BookingCard background={{ type: 'pattern', pattern: 'rings', color: 'accent' }} />

// Stars joined by fainter lines; `move` makes them twinkle twice as the page opens.
<BookingCard background={{ type: 'pattern', pattern: 'stars', move: true }} />

// A picture, cropped to fill, under a layer of the block's own colour:
// `dim` is that layer's strength, 80% if left out and never under 50%.
<BookingCard background={{ type: 'image', src: heroPicture, position: 'top', dim: 85 }} />
```

Several at once go in `layers`, the first at the front: up to six, with at
most one picture and one pattern of stars. A glow fades out from any corner,
edge or the centre (`top-start`, `top`, `top-end`, `start`, `end`,
`bottom-start`, `bottom`, `bottom-end`, `center`; start and end follow the
page's direction), in a theme colour or `ownColor`, with a `size` (90% of
the width if left out, 20 to 200) and a `strength` (24%, at most 40%). The
page's own background (`SiteTheme.background`) takes the same list.

```tsx
// Faint dots over a peach glow from the top end corner.
<BookingCard
  background={{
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
  }}
/>
```

Grain, a slow drift and a video (ui#368, ui#321, ui#367) work on a block and
on the page alike:

```tsx
// Fine dark and light specks, the same on every visit; `grainSize` is the
// tile, 40 to 240 px (120 if left out). Its colour is ignored.
<BookingCard background={{ type: 'pattern', pattern: 'grain', opacity: 15 }} />

// Dots, grid, waves, grain or a glow drift slowly `up`, `down`, toward the
// `start` or the `end` (which follow the page's direction), `slow`, `slower`
// or `slowest`. Lines, rings and stars stay still.
<BookingCard background={{ type: 'pattern', pattern: 'dots', drift: 'up' }} />

// A muted clip that plays round and round over its still (`src`), under the
// same cover, fade and blur as a picture. MP4 or WebM, up to 15 s and 8 MB
// (VIDEO_BACKGROUND_TYPES, MAX_VIDEO_BACKGROUND_SECONDS, _BYTES).
<BookingCard background={{ type: 'video', src: still, video: clip, dim: 70 }} />
```

A moving background has no pause button (ui#482): it keeps moving beside
an empty marker (`BackgroundPause`, which shows nothing) that the drift's
CSS looks for. For visitors who ask for less motion nothing drifts, the clip isn't
even fetched and the still shows in its place; the same goes for visitors
whose device asks to save data. A clip whose address isn't safe leaves the
still alone. `backgroundMotion(background)` says what moves, for an app
that draws its own controls.

- **Words stay readable.** `backgroundIssues(look, theme)` checks the
  block's text against every gradient colour, the pattern's lines and the
  worst picture there could be, as `contrastIssues` does for a theme. For
  layers it checks every colour they can make, with glows that meet
  counted together, and suggests every layer made gentler by one share.
  `fixBackground(look, theme)` returns the background with the smallest
  change that passes (a stronger layer, or fainter lines). The defaults pass
  in the sample theme, light and dark, for the quieter tones; on `accent` or
  `band` a picture needs a stronger layer.
- **Pictures are checked.** A picture takes a plain address or an
  `ImageSource`; only https, http, same-site, `blob:` and `data:image/`
  addresses are drawn (`cssImageUrl`). A background picture is decoration:
  one that says something belongs in a picture block, with `alt` text.
- **Nothing moves** for visitors who ask their device for less motion.

#### A card style's own details

`surface` (the card style) also takes, each only when set: `exact: true`
(with a colour of its own) to draw `color` and `color2` exactly as given,
not moved for the words; `line` and `lineWidth` (1 to 3 px) for a thin
highlight along the top edge; `shadowColor` with `shadowOpacity` (%),
`shadowBlur`, `shadowX` and `shadowY` (px) for its own shadow in place of
`shadow`'s sizes; `radius` and `padding` in px (0 to 48), drawn in rem as
the section's `--block-radius` and `--block-pad`, so what's inside follows.
`darkColor` and `darkColor2` (ui#324, with a `color`) are its colours on an
Auto page when the visitor's device is dark, and in an editor's preview of
the dark version; they're worked out the same way, so the words stay
readable, and `surfaceIssue` checks them too when `exact` is on. Collection
items take the same.

```tsx
<LinkCard
  href="/presets"
  title="Lightroom presets"
  surface={{
    fill: 'gradient',
    color: '#ED793E',
    color2: '#DD6631',
    exact: true,
    line: '#F29F74',
    shadowColor: '#AA4619',
    shadowOpacity: 18,
    shadowBlur: 18,
    shadowY: 8,
    radius: 22,
    padding: 14,
  }}
/>
```

`surfaceIssue(surface)` checks exact colours against the words at both
ends of a gradient (4.5:1), for the editor to show; the page draws the
colours as picked. A card style saved before draws exactly as it did.

#### Buttons inside a card

Link, featured, picture, video (uploaded or YouTube) and text cards take
`actions`: up to two buttons under their words, each with `label`, `href`,
an optional `style` (`solid`, `outline`, `soft`, `text`) and the usual
`newTab`, `sponsored` and `nofollow`. Left unset, the first is filled and
the second an outline. They're plain links, drawn beside the card's own
link, never inside it, and they take the card's colours, so on a card with
its own surface they turn inside out like any button. A button's `icon`
(one of `SITE_ICON_NAMES`, ui#325) starts it with a line icon in the
button's own text colour; a name not in the set draws nothing. A button with
no words or no link isn't drawn, and a card with none draws as before.

```tsx
<FeaturedLink
  href="/festival"
  title="Chai Festival, 14 March"
  actions={[
    { label: 'Watch trailer', href: 'https://example.com/trailer' },
    { label: 'Buy ticket', href: '/tickets', icon: 'ticket' },
  ]}
/>
```

The setting is one shared list, `CARD_ACTIONS_SETTINGS`, so every card
offers it the same way, and `<CardActions>` draws it in a card of your own.

#### A section's own button style

Sections with buttons (link, featured, action, picture, video and text
cards, Collection, Booking card and Form) take `buttonStyle`, one shared
group (`BUTTON_STYLE_FIELDS` in `src/system/button-style.ts`) for every
button in the section: `fill` and `ink` (a filled button's colour and words,
used exactly, with no tint, also on a card that turns its buttons inside
out; an outline button takes `fill` as its line), `height` (44 to 72 px; at
least 48 px on touch screens), `radius` (0 to 32 px), `family` (`heading`,
`text` or a page font), `weight`, `size` (12 to 22 px) and `arrow`
(`arrow`, `thin`, `chevron` or `none`, for buttons that end in one; it
turns in right-to-left text).

```tsx
<LinkCard
  href="/presets"
  title="Lightroom presets"
  actions={[{ label: 'Get the presets', href: '/buy', arrow: true }]}
  buttonStyle={{ fill: '#FFF8F1', ink: '#9A3D1A', radius: 12, weight: '800' }}
/>
```

Block draws it: each field set becomes a CSS variable and a word in
`data-button-style`, and `tokens.css` changes only what those words name.
Left unset, nothing is written and buttons draw as before.
`buttonStyleIssue(style, { fill, ink, behind })` checks the words against
the fill at 4.5:1, for the editor to show beside the setting; a see-through
fill is read over `behind`, the colour behind the button.

#### Shadows, glass and shaped edges on rows and buttons

`rowStyle` and `buttonStyle` both take the same effects
(`src/system/fill-effects.ts`, ui#365 and ui#366):

- `shadowColor` with `shadowOpacity` (percent), `shadowBlur`, `shadowX` and
  `shadowY` in px, as a section's own surface shadow takes them. Blur 0 is
  a hard shadow: pressing the row or button moves it half way onto its
  shadow, so a tap still reads.
- `fillOpacity` (10 to 100 percent) and `frost` (a blur of what's behind,
  0 to 24 px), for a see-through or frosted fill. Both need a `fill`. Under
  60 percent a row keeps the page's own words, made to read on what shows
  through; `rowStyleIssue` and `buttonStyleIssue` take `behind` to check
  the words over it.
- `edge` (`straight`, `wavy`, `scalloped`, `zigzag` or `torn`) and
  `edgeDepth` (2 to 12 px, 6 if left out): the top and bottom edges. The
  fill, line and shadow are drawn on the row's `::before`, masked to the
  shape, so the row keeps its HTML, tap size, words and focus ring. Each
  shape is one fixed outline in `tokens.css`, so a torn edge is the same on
  every visit. On buttons it shapes filled buttons; an outline button keeps
  straight edges.

```tsx
<LinkList
  links={links}
  rowStyle={{
    fill: '#FFFFFF',
    line: '#000000',
    lineWidth: 2,
    shadowColor: '#000000',
    shadowX: 4,
    shadowY: 4,
    edge: 'torn',
  }}
/>
```

Left unset, nothing new is written and rows and buttons draw as before.

#### Media beside a card's words

Action, featured link, link, booking, membership and text cards take
`media`: something to look at beside their words. `type` is `picture` (a
thumbnail or cover), `icon` (an emoji in `icon`, or a small logo in `src`,
on a tinted tile), `photo` (a round photo, the `name`'s initials when
there's none, with an optional `live` dot), `stack` or `covers` (up to three
pictures in `covers`, overlapping or fanned out). `place` is `start`
(before the words, the left in English), `end` or `top`, and `size` is
`sm`, `md` or `lg`. Left unset, it's medium, before the words, and after
them on an action card, as that card always drew it.
Its own details, each left out to keep the size's look: `width`, an exact
size in px (24 to 160, each picture's in a stack or fan, drawn in rem), a
`line` colour and `lineWidth` (0 to 6 px), `radius` (0 to 80 px; a photo is
round unless set) and `spread` (0 to 64 px: how far a fan's covers sit
apart, or how far a stack's pictures tuck under each other).

```tsx
<LinkCard
  href="/guides"
  title="All 13 guides"
  media={{
    type: 'covers',
    covers: [
      { src: '/covers/brand.jpg', alt: 'Brand guide' },
      { src: '/covers/ads.jpg' },
      { src: '/covers/ai.jpg' },
    ],
    place: 'top',
  }}
/>
```

Give each picture `alt` words, or leave them empty when it only repeats
the card's words; an emoji icon is skipped by screen readers. The setting
is one shared group, `CARD_MEDIA_SETTING`, and `<MediaBeside>` places it
beside the words in a card of your own (`cleanCardMedia` first, so a card
with nothing to show keeps its HTML).

#### Prices on any card

Action, featured link, link and text cards take `price`: a price under
their words. `value` is the price as written (`$49`, `Free`), `was` the old
price, struck through, and `saveLabel` the line beside it, worked out from
the two prices (left out, "Save {amount}"; `{percent}` gives the percent
off; words with neither show as written). `period` is for a price that repeats
(`month` shows "/ month"); left out, the price is paid once and no period
is filled in. `note` is a few words after it, as `one-time` or `bundle`,
and `size` is `sm`, `md` (left unset) or `lg`.

```tsx
<LinkCard
  href="/guides"
  title="All 13 guides"
  price={{ value: '$49', was: '$181', note: 'bundle' }}
/>
```

The setting is one shared group, `CARD_PRICE_SETTING`, and `<CardPriceView>`
draws it in a card of your own (`cleanCardPrice` first, so a card with no
price keeps its HTML). It's spans only, so it can sit inside a link. A card
that sells a product shows the product's price instead.

A collection and a link list take `priceStyle`: `shape` `line` (prices
under the words, as before) or `pill` (a pill at the end of each list row,
in its `fill`, `ink` and `radius`; the words turn light or dark to read on
the fill). A link list draws a row's own end words (`trailing`) as the
pill. A collection also takes `itemTitleWeight` (500 to 900).

#### Title and detail text styles

Action, featured link and link cards take `titleStyle` and `detailStyle`,
and a Collection gives the same two to each of its items. Each is one
shared group, `TEXT_STYLE_FIELDS` in `src/system/text-style.ts`: `family`
(`heading`, `text` or one of the page fonts), `size` in px (10 to 48),
`weight` (`400` to `900`), `spacing` in px (-3 to 6), `color` and
`opacity` in % (40 to 100). Left unset, a card draws exactly as before:
no inline style is written at all.

```tsx
<ActionCard
  title="Book a 1:1 call"
  buttonLabel="Pick a time"
  href="/book"
  titleStyle={{ family: 'heading', size: 21, weight: '800', color: '#fff' }}
  detailStyle={{ size: 14, color: '#fff', opacity: 85 }}
/>
```

`textStyleCss(style)` turns a saved style into inline CSS (`cleanTextStyle`
first, so bad values are dropped). `textStyleIssue(style, { fill, ink })`
checks the colour against the card: under 4.5:1 is a problem, and large
text (24px, or about 19px at 700 and up) that reaches 3:1 only warns. The editor
shows it beside the setting; nothing on the page refuses it.

#### Sheets and pop-ups

Any link or button can open over the page instead of going to its address.
Its `opens` says how: `as` is `page` (left out, go to the link), `sheet`
(slides up from the bottom) or `popup` (in the middle), with an optional
`title` (left out, the link's words) and `subtitle`, and its look:
`titleWeight` (500 to 900), a grab `handle` at the top of a sheet (only a
look, hidden from screen readers) and a `divider` under the heading. The link's address says
what it opens: `#guides` opens the sections whose look `overlay` is
`guides`, and those sections show only there, not on the page.

```tsx
<LinkCard
  href="#guides"
  title="Guides from $12"
  opens={{ as: 'sheet', title: 'Pick your guide' }}
/>
<LinkCard href="/guides/naming" title="Naming your brand" overlay="guides" />
```

The page draws a `<SiteOverlay>` for each of `pageOverlays(blocks)`, holding
the sections of that name. It's the browser's own dialog, with no script:
focus stays inside, Escape, its close button and a press outside close it,
and focus goes back to the link. A desktop browser's back button needs
script, so it doesn't close it.

A sheet slides up, and a pop-up fades in, as it opens. The page's
`sheetMotion` (or one sheet's `opens.motion`, which wins) can also slide
it down as it closes (`in-out`), or keep it still (`none`); left out, it
goes at once as before (`in`). Both are still for visitors who ask for
less motion, and a browser that can't animate a close simply closes it.

A player section (YouTube, Vimeo, Loom, TikTok, Instagram, Spotify,
SoundCloud, Apple Music, Deezer, Amazon Music, Apple Podcasts, and X and
Threads posts)
in a sheet or pop-up plays right there, with no script: nothing loads from
the other site until the sheet opens. A Twitch video or clip in `LinkEmbed` doesn't: Twitch's player
must be told the page's host (`Embed.host`, filled in on the press by
`hostedSrc`), which takes script, so in a sheet it opens Twitch instead.
Closing the sheet doesn't stop it: in Chrome a playing song or video goes
on until the visitor opens the sheet again and pauses it. The live page must let
`IN_PAGE_PLAYER_ORIGINS` load in its `object-src` and `frame-src`; where it
doesn't, the sheet shows a link to the thing on the other site.

The same players placed straight on the page play there too, with no
script (#495): the cover is the `<summary>` of a `<details>`, and the
visitor's press opens it and puts the player where the cover was. Nothing
loads from the other site before that press. The player is an `<object>`,
which takes no allow list, so the visitor presses play once more in the
player itself and full screen stays on the other site. Twitch keeps its
link out, as in a sheet. Once a page runs script, a press plays at once in
a frame, as before. The cover isn't a link any more, so a live page that
counts presses by link (`ping`) doesn't count this one.

#### Page states

Sections can show or hide once a visitor has done something: a thank-you
after a signup, resources unlocked by an email, next steps after a booking,
with a way back. A state is a name, as `answered`. A section's look
`showWhen` says when it shows: `{ state: 'answered' }` only once it's on,
`{ state: 'answered', show: 'before' }` only until it is. A link to
`?state=answered` (or `/path?state=answered`) turns it on and a link to
`?state=-answered` turns it off again; a form section's `setsState` turns
it on once its answers are in.

```tsx
<FormSection fields={questions} setsState="answered"
  showWhen={{ state: 'answered', show: 'before' }} />
<TextBlock text="Thanks, I'll be in touch." showWhen={{ state: 'answered' }} />
<LinkCard href={stateLink('answered', { off: true })} title="← Change my answers"
  showWhen={{ state: 'answered' }} />
```

The page that draws the blocks keeps a visitor's states and draws
`shownBlocks(blocks, states)`; a block only writes `data-show-when`. On a
live page with no script, the app's server reads `stateChange(url)` when a
link comes in, keeps the states in the `STATE_COOKIE` cookie
(`stateCookieValue`, `readStateCookie`, at most `MAX_PAGE_STATES`) and sends
the visitor on without the `state` part. `pageStates(blocks)` lists the
states a page uses, so a page with none draws the same for everyone.

#### Badges

Every section takes a badge through its look, `tag`: short `text`, an
optional `color` (the page's button colour if left out), a `style`
(`solid`, `soft`, `outline`), a `place` (`above` the content, `inside` a
corner or edge, or across the `edge`), a `corner` (`top-start`, `top`,
`top-end`, `start`, `end`, `bottom-start`, `bottom`, `bottom-end`, mirrored
in right-to-left text), a `tilt` from -10 to 10 degrees, and `until`, a date
after which it hides itself (a date alone keeps it up all that day, UTC).
Its own details, each left out to keep the usual look: a `line` colour and
`lineWidth` (0 to 4 px; the badge's colour if no line colour), the words'
`size` (10 to 16 px), letter `spacing` (-1 to 4 px) and `caps`, and `x`
and `y` (-24 to 24 px) to move it from its place, x towards the end side.
A filled badge's words still reach 4.5:1. With a `color`, a `darkColor`
(ui#324) is its colour on an Auto page when the device is dark, and in the
editor's dark preview; a filled badge's words are worked out for it too.
Collection items and link list rows (`links[].tag`) take the same badge.

```tsx
<LinkCard
  href="/guides"
  title="All 13 guides"
  surface={{ fill: 'gradient', color: '#dc6530' }}
  tag={{
    text: '★ Most popular',
    color: '#16a34a',
    place: 'edge',
    corner: 'top-start',
    tilt: -4,
  }}
/>
```

`<Block>` draws it, first inside the section so it's read first. A filled
badge in its own colour has its words kept readable, and a badge whose
date has passed is gone from the page but still shown, struck through, in
the editor. Pinning uses `placementProps` (`src/system/placement.ts`), which
any part can use for something small on a corner or edge, `round` for a
round picture.

#### Live status

Every section takes a live status through its look, `presence` (forms
already have a `status`): a `state` (`online`, `open`, `busy`, `live`,
`away`, `closed`), with optional own words (`label`) and `color`. Set by
hand, it stays; with `source: 'hours'` it follows `hours`, a list of
stretches (`from` and `to` as "09:00", 24-hour, an earlier `to` running
past midnight, and the `days` each starts on, Monday to Friday if left out)
in `zone`, an IANA time zone (UTC if left out), and shows `offState`,
`offLabel` and `offColor` outside them (`closed` if left out, `none` for
nothing). `style` is a `dot`, whose words screen readers read and a pointer
shows, or a `pill` with the words shown; `on` is the section's `picture`
(the profile photo or the photo beside a card's words) or the `card`, with
the same `corner` and `overlap` as a badge. A dot has a thin `ring` so it
stands apart from what it sits on: `card` (its colour, the default), `color`
with `ringColor`, or `none`, and `ringWidth` from 0 to 4 px (2 if left out).
A pill has its own edge and takes none.
`pulse` is `auto` (as before: only a live dot spreads, a few times),
`none`, or `few`, a ring that spreads from any dot four times and rests,
all within five seconds. A live dot that stays still shows a small hole in
its middle, so it keeps a shape of its own. No pulse plays for visitors who
ask for less motion, or on a page whose theme sets `attention: 'off'`.

```tsx
<BookingCard
  title="Book a free call"
  media={{ type: 'photo', src: '/me.jpg' }}
  presence={{
    source: 'hours',
    state: 'online',
    label: 'Available for calls',
    zone: 'Europe/Lisbon',
    hours: [{ from: '09:00', to: '18:00' }],
    offState: 'away',
    offLabel: 'Back tomorrow',
  }}
/>
```

Every state has its own shape as well as its own colour, so it never rests
on colour alone. One that follows hours is worked out where the page is
drawn, then checked again in the visitor's browser when the hours open or
close. The maths (`statusIsOn`, `nextStatusChange`, `zoneMoment`) takes the
time as an argument, never the clock, so it can be tested anywhere.

Behaviour is set the same way. Links take `newTab` (`auto` opens other
sites in a new tab), `sponsored` and `nofollow`, and an unsafe address
(`javascript:` and the like) shows its words without a link. A paid or
affiliate link (`sponsored`) is sent with `rel="sponsored"` and shows
visitors a small label after its words, as advertising rules ask: `true`
shows "Ad", `'affiliate'` shows "Affiliate", both in the page's language
(the `paidLink` words), and `'hidden'` shows none, for a creator who
already says so beside the link. `SiteLink` draws it, so every section
that takes the setting shows it; `paidLinkLabel(sponsored)` says which. A link list,
link card or featured link takes `marker` for its far end: a round arrow,
↗ for another site (read out as "(another site)"), `auto` for one or the
other by the address, or `none`. A link card with only words is as tall
as they are (a tap target at least); one with a picture or icon is 56 px.
A link list and a link card take
`rowStyle` for their rows (`ROW_STYLE_FIELDS`): `fill`, `line` and
`lineWidth`, `radius`, `height` (44 to 96 px, 48 or more on touch),
`padding`, `tileSize`, `icon` and `iconSize`, and the round arrow's
`arrowSize`, `arrowFill`, `arrowLine` and `arrowLineWidth`, and the
shadow, glass and edge effects above. An icon colour
under 3:1 on the list's `iconColor` tile is drawn a shade deeper or lighter;
`rowStyleIssue` says so for the editor. Icon tiles take their own colour
(`iconColor` on a link list and its links, `color` in a card's icon media),
and the profile's tick takes `verifiedColor`; the icon and tick stay
readable on it. A link's `iconName` picks a line icon from the built-in set
(`SITE_ICON_NAMES`, about 30, inline SVG with nothing to load; ui#325) for
its tile, drawn in the tile's colours; an `emoji` wins over it, and
`<SiteIcon name="music" />` draws one anywhere. A creator's own icon goes in
`iconSvg` on a link or a card button (`CardAction.iconSvg`), and wins over
the icon from the set: the editor runs the uploaded file through
`cleanOwnIcon`, which keeps only plain shapes in `currentColor` (no script,
link, text, picture or colour of the file's own) and answers a `problem`
with words in `OWN_ICON_PROBLEM_WORDS`, and the page draws the cleaned text
again through the same cleaner (`<OwnIcon svg={...} />`), so a saved value
that isn't a clean icon draws nothing. The profile also takes `headerStyle`: a ring around
the photo (`ringColor`, `ringWidth`) with a gap of its own colour (`gap`,
`gapColor`), the tick on the photo (`tickPlace: 'photo'`) at its own
`tickSize` with a line (`tickLine`, `tickLineWidth`), and the name's exact
`nameSize` and `nameSpacing` in px (`HEADER_STYLE_FIELDS`). Words a block
shows take a `labels` prop, over the page's language (see "The page's
language"). Forms take
`status` (`idle`, `sending`, `sent`, `error`) from the app: the button spins
while sending and the result is read out to screen readers.

### How the blocks are built

The package follows atomic design, and each level uses only the levels
below it (a lint rule checks this):

| Level            | What's in it                                                                          |
| ---------------- | ------------------------------------------------------------------------------------- |
| `src/system/`    | Plain data and functions: theme, look, safe links, state, tracking, grid, registry    |
| `src/atoms/`     | One element: `Block`, `SiteButton`, `SiteLink`, `SiteInput`, `Thumb`, `Avatar`, icons |
| `src/molecules/` | A few atoms together: `LinkTile`, `EmailForm`, `Price`, `Rating`, `PlayFrame`         |
| `src/organisms/` | The blocks a creator adds to a page: `BookingCard`, `TipJar`, `LinkList`              |
| `src/templates/` | Page layouts: `SitePage`, `SiteGrid`                                                  |

The React ideas it uses, and why:

- **A prop getter, `lookProps()`**, turns a block's look props into the
  classes, style and `data-*` attributes for its outermost element. Every
  block spreads it, which is why one setting restyles any block the same way.
- **CSS variables, not React context**, carry the theme and the look down to
  everything inside a block. Context only works in client components; CSS
  variables work in React Server Components too, so blocks render on the
  server in Next.js and only blocks with state (`TipJarForm`, `Countdown`,
  `CopyButton`, `PlayFrame`) are `'use client'`.
- **A primitive, `<Block>`**, is the box every block is built on. An app's own
  blocks can use it too, or wrap an existing component with the
  **higher-order component `withBlockLook()`**.
- **Controlled or uncontrolled state**: `useControllableState` lets the app
  own a value (`value` and `onChange`) or leave it to the block
  (`defaultValue`).
- **Event delegation for tracking**: blocks mark presses with `data-action`
  and their element with `data-block`. `useBlockActions(onAction)` on the
  page reports every link, button and form as `{ action, block, label }`,
  with no tracking prop on each block.
- **A registry**: `BLOCKS` lists every block once, with its `data-block` id,
  its grid kind, its group and its settings, for the editor and for
  analytics. A test checks each id is used only once.

### Data from other services

Blocks that show another service's data (GitHub, npm, a channel's latest
videos, reviews) never fetch it. The app's server fetches it, caches it and
passes it in, so keys stay on the server, visitors don't each call the
service, and rate limits last. Each such block exports the type of its data
and takes `LiveProps`:

| Prop      | What the block shows                                                      |
| --------- | ------------------------------------------------------------------------- |
| `data`    | The data, typed by the block (`GitHubProfileData`, `RepoData`, …)         |
| `loading` | A skeleton while there's no data yet; screen readers hear "Loading"       |
| `error`   | With data: the data and a quiet "couldn't refresh" note. Without: nothing |

```tsx
// app/page.tsx, a server component: fetch and cache on the server.
const res = await fetch(`https://api.github.com/users/${login}`, {
  headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` },
  next: { revalidate: 3600 },
});
const user = res.ok ? await res.json() : null;

<GitHubProfile
  data={
    user && {
      login: user.login,
      name: user.name,
      avatarUrl: user.avatar_url,
      bio: user.bio,
      followers: user.followers,
      publicRepos: user.public_repos,
      url: user.html_url,
    }
  }
  error={!res.ok}
/>;
```

`LiveData` does the same for a block of your own: give it the props and a
function that draws the data. Stories use fixed sample data, so tests never
reach a service.

### Privacy, consent and cookie notices

Every registry entry has a `privacy` note: the other sites the block can
load in a visitor's browser (`services`, from `OUTSIDE_SERVICES`), the most
cookies that may come with it (`cookies`: `none`, `needed`, `preferences`,
`statistics` or `marketing`) and a `reason` a visitor can read. Players load only on a press, unless
`autoLoad` is set for a small one. Maps, calendars and booking pages in the
page load when they're shown. Pass `consent={false}` while the visitor
hasn't agreed to that site in your cookie notice: every one of these then
shows what loading would share and a Load button first. Feed and developer
blocks show data your server fetched (see above).

`CalendarEmbed` and `TicketEmbed` take only links they can check: a Google
Calendar share, embed or iCal link or a published Outlook calendar, and a
Luma event (its embed link or `evt-` id) or an Eventbrite event page. Check
a pasted link with `calendarEmbed` or `ticketsFor` before saving it. Refuse an address that `isPrivateCalendarAddress` flags: it's the calendar's secret one, which lets anyone read every event, so `CalendarEmbed` shows nothing for it.
Eventbrite's checkout needs its own script, which no block loads, so an
Eventbrite event opens on Eventbrite. `BookingEmbed` and `TicketEmbed` show
the page in a frame or a pop-up only once the page runs script: in the
server's HTML, and so on a page that runs none, the button is a plain link
to the booking or ticket page.

`pagePrivacy` adds up a page's blocks, for the cookie notice and the
privacy page:

```tsx
import { pagePrivacy } from '@levuche/ui';

const privacy = pagePrivacy([
  'creator-header',
  'youtube-video',
  // The one service a pasted link plays, when you know it:
  { id: 'link-embed', services: ['vimeo'] },
]);
privacy.services; // YouTube, then Vimeo, each with the blocks that load it
privacy.cookies; // ['statistics', 'marketing']
privacy.blocks; // each block that loads or sets anything, with its reason
privacy.needsConsent; // true: ask before these load
```

Serve a feed's pictures (thumbnails, avatars, covers) from your own host,
or pass the service, as `{ id: 'latest-videos', services: ['youtube'] }`,
so the list stays true.

Every block that loads another site takes `consent`. Leave it out on pages
that don't ask. Pass `false` until the visitor says yes in the cookie
notice: the block then shows a line on what loading will share and a Load
button in place of the player, map or booking page, and loads it only on
that press (YouTube's own picture waits too). Audio players show the line
under the player; play is the press that loads it. The words are
`consentLabels` (defaults in `CONSENT_LABELS`, `{service}` filled in);
`ConsentCover` is the same cover for a block of your own.

```tsx
<YouTubeVideo video={url} title="How tea came to India" consent={agreed} />
```

`video` also takes a YouTube playlist's link (`youtube.com/playlist?list=…`,
read by `youtubePlaylistId`): it plays the playlist from its first video,
and with no script its button opens the playlist on YouTube. A playlist has
no video to take YouTube's picture from, so give it a `poster` or it shows
none. A video's link with `list=` plays that video, then the rest of the
list.

Each entry also has an `accessibility` note: how the block is used with a
keyboard and what a screen reader hears. **Docs/Every block** in Storybook
lists both notes for every block. A test (`e2e/privacy.spec.ts`) fails when
a block puts another site's frame or address on the page without listing
the service, or lists one without taking `consent`.

### Tracking clicks and sign-ups with BuildBase

Blocks load no analytics. `useBlockActions` reports every link, button and
form on the page as a `BlockAction`; your app forwards it to BuildBase
tracking (`@buildbase/sdk/tracking`), which sends it to the tags set up in
the console (GA4, PostHog and the rest) and waits for the visitor's consent
where a tag needs it. Use it once, inside the SDK's provider:

```tsx
'use client';
import { useBlockActions } from '@levuche/ui';
import { useTracking } from '@buildbase/sdk/tracking';

// Form blocks whose submit is a sign-up.
const SIGN_UPS = new Set([
  'newsletter-band',
  'lead-magnet',
  'contact-form',
  'form-section',
]);

export function BlockTracking({ children }: { children: React.ReactNode }) {
  const { track } = useTracking();
  useBlockActions(({ action, block, label, href, sell }) => {
    // A sale: BuildBase reports checkout_started and purchase itself.
    if (sell) return;
    // A sign-up is BuildBase's lead event, sent on as a conversion
    // (GA4 generate_lead, Meta Lead, TikTok SubmitForm).
    if (action === 'form_submit' && block && SIGN_UPS.has(block)) {
      track('lead', { block });
      return;
    }
    track(action, {
      block: block ?? 'page',
      label,
      // Where a link goes, by its site only: a mailto: or tel: link holds an address.
      ...(href?.startsWith('http') ? { link_host: new URL(href).host } : {}),
    });
  });
  return children;
}
```

- Event names follow BuildBase's rule: lowercase letters, digits and
  underscores, starting with a letter, 40 characters at most. The built-in
  names are `link_click`, `button_click` and `form_submit`; a block's own
  `data-action` (`buy`, `tip`, `save_contact`, `contact`, `qr_download`,
  `audio_play`, …) follows the same rule, and so must yours.
- Send ids and labels only. Never send what a visitor typed, an email
  address, a name or anything else that identifies them: every tag
  forbids it. A link marked `data-href-private` (a `MessageCard`'s button,
  which carries the message) is reported without its query.
- Each press is reported once: a submit button is reported by its form's
  submit, and a click inside a form (ticking its consent box, say) isn't
  the form's action.
- To make one of these a conversion in an ad network that takes labels
  (Google Ads, X, LinkedIn), map its name to the label under **Settings,
  Tracking & tags** in the BuildBase console.
- Cookie consent isn't here: BuildBase's consent banner covers it.

### Preview mode in the page editor

The page editor ([Levuche/app#20](https://github.com/Levuche/app/issues/20))
shows a creator's page with the same blocks, exactly as they look live. There
a click should select a block, not open its link, send its form, start a
checkout or load a player from another site. Wrap the canvas in
`<PreviewMode>` once, and every block inside, including blocks added to the
package later, behaves that way, with nothing to set on each block:

```tsx
'use client';
import { PreviewMode, SitePage } from '@levuche/ui';

<PreviewMode>
  <SitePage>{/* the creator's blocks, as on the live page */}</SitePage>
</PreviewMode>;
```

- **Links don't open and forms don't send.** A link, a download, a submit
  button or a form inside is never followed or sent, and a form's own
  `onSubmit` and React form actions don't run. Clicks still reach the page,
  so the editor's own click handler can select the block.
- **Nothing is tracked.** `useBlockActions` (and `readBlockAction`) report
  nothing from inside a preview, so the editor adds no clicks to a creator's
  numbers and never starts a checkout.
- **Players stay still.** YouTube, Spotify and every other `PlayFrame`
  player and the map show their picture or a placeholder, marked
  `data-preview-placeholder`, and never load the other site, even with
  `autoLoad`. A booking page and tickets show the plain link a page without
  script shows. Pop-ups (a locked link) don't open, audio doesn't play and
  the copy button copies nothing.
- **Every block stays in the tab order.** Nothing is removed, hidden,
  `inert` or given `tabindex="-1"`, so the editor can select blocks from the
  keyboard. Enter on a link doesn't follow it.
- **It doesn't change the layout.** It wraps the page in one element with
  `display: contents` and `data-preview="on"`. `enabled={false}` turns it
  off, also for one part inside a preview (`data-preview="off"`).

Most blocks are Server Components, which can't read React context, so the
rule isn't a prop on each block: `<PreviewMode>` stops what would leave the
page where the browser hands it over, in the capture phase, whatever element
did it (`previewStop(event)` says what it stops, and `inPreview(element)`
whether an element is in a preview). Client blocks also read
`usePreviewMode()` for what only they know, such as loading a player; an
app's own client blocks and `renderBuy` buttons can do the same.
`Editor/Preview mode` in Storybook presses every link, button and form of
every block on the gallery and in the registry in preview mode.

### Editing a block on the page

In the page editor a creator can also edit a block where it is: click its
words and type, or click a link or a picture and change it beside the
block. Wrap the canvas in `<EditMode>` in place of `<PreviewMode>` (it is a
preview too, so links and forms are stopped the same way) and give each
block `data-edit-block` with its id:

```tsx
'use client';
import { EditMode, SitePage } from '@levuche/ui';

<EditMode
  onEdit={({ block, path, value }) => save(block, path, value)}
  onPick={({ block, path, kind, element }) => openPanel(block, path, element)}
  readValue={({ block, path }) => settingOf(block, path)}
>
  <SitePage>
    <LinkList data-edit-block={block.id} {...block.props} />
  </SitePage>
</EditMode>;
```

- **Words are typed in place.** A click (or Enter or F2 on a part reached
  with Tab) opens a text box in the same place and look. Enter keeps a line
  of text, Ctrl+Enter or Cmd+Enter keeps several lines, leaving the box
  keeps it too, and Escape puts it back. `onEdit` hears the block, the
  setting's path (`title`, `links.0.label`, `address.city`,
  `labels.subscribe`, as the registry names them) and the new value, only
  when it changed. The box is a copy of the part, laid over it, so React's
  own elements are never changed.
- **Links, pictures and other settings are picked.** `onPick` hears the
  block, the path, its kind (`link`, `picture` or `setting`) and the element,
  so the editor can open what sets it next to it.
- **`readValue`** gives a box the text to start with, where the page shows
  it otherwise: rich text, words cut short, or a part that's empty.

Blocks only mark what can be edited, with `editable(path, kind)` from
`src/system/edit.ts`, which sets `data-edit` and `data-edit-kind`; shared
pieces such as `ItemHead`, `Price` and `LinkTile` take an `edit` prop with
their parts' paths. On a live page the marks do nothing. `e2e/edit.spec.ts`
renders every block with every setting set and checks that every word, link
and picture a creator set is marked with its path.

### Buttons on every block in the editor

The editor puts one `<BlockFrame>` around each block it shows, so every block
gets the same buttons and no block has buttons of its own: its name, a grip
to drag it, Move up and Move down, Duplicate, Settings, Delete, and a button
under it to add a block below. The frame names the block for edit mode, so
the block itself needs no `data-edit-block`:

```tsx
<EditMode onEdit={save} onPick={openPanel}>
  <SitePage gap="lg">
    {blocks.map((block, i) => (
      <BlockFrame
        key={block.id}
        id={block.id}
        label="Links"
        first={i === 0}
        last={i === blocks.length - 1}
        selected={block.id === selected}
        onSelect={setSelected}
        onMove={(by) => move(block.id, by)}
        onDrop={(from, place) => drop(from, block.id, place)}
        onDuplicate={() => duplicate(block.id)}
        onSettings={() => openSettings(block.id)}
        onDelete={() => remove(block.id)}
        onAdd={() => openAddMenu(block.id)}
      >
        <LinkList {...block.props} />
      </BlockFrame>
    ))}
  </SitePage>
</EditMode>
```

- **The frame only reports.** Each button calls its callback, and the editor
  changes and saves its list of blocks (and offers an undo after a delete).
  A button shows only when its callback is given, so a block that can't be
  deleted simply gets no `onDelete`.
- **When the buttons show.** Under a pointer, while the frame or anything in
  it has the keyboard, and while the block is selected. A click or tap
  anywhere in a block selects it and still reaches its words, so typing in
  place works as before, and on a touch screen a tap shows the buttons.
- **Where the buttons sit.** Above the section, standing on its top edge,
  so they never cover what's in it (app#700). A `SitePage` or `SiteGrid`
  that holds frames gets room above its first row for them: 40 px, 52 px on
  a touch screen. An editor whose page already has space above it sets
  `--block-frame-headroom` on the page or any box around it to what's
  still missing, or `0`. A `SiteGrid` section that stays in view stops
  that much lower while it has a frame, so its buttons stay in view too.
- **From the keyboard.** Tab reaches each block. On the block itself,
  Delete or Backspace asks first and a second press within 4 seconds
  deletes it, so a stray key loses nothing; Alt+Up and Alt+Down move it, and Ctrl+D
  (Cmd+D) duplicates it; in a text box these keys type as usual.
- **Dragging.** The grip drags the block; a line shows where it will land,
  and `onDrop` hears the dragged block's id and `before` or `after`.
- **Arranging on the page.** On a `SiteGrid` the frame also moves and
  resizes the block where it is, with its real content showing, so an
  editor needs no separate arranging screen. `onArrange` adds a handle in
  the bar (drag to place) and a corner (drag to resize) and hears a
  `BlockArrangeDrag`: `how` (`move` or `size`), `phase` (`start`, `move`,
  `end`) and how far the pointer has gone in the grid's own `cols` and
  `rows`, not rounded. `onNudge` hears the arrow keys on the block itself
  (`left`, `right`, `up`, `down`) and Shift with them (`wider`, `narrower`,
  `taller`, `shorter`). `sizes` and `onSize` show one-press sizes under the
  selected block, as Small and Wide. The frame only measures and reports:
  the editor works out the new arrangement (limits, what moves out of the
  way), passes it to `SiteGrid` as `layouts` and saves it.
- **Colours.** The frame is the editor's, not the creator's page, so it
  takes Levuche's product colours from `@levuche/kit`'s theme (`--lv-*`),
  light and dark: the line and the add button are the primary colour, the
  bar is brand navy, with Sora type and pill shapes like the app's
  buttons. Without the kit it falls back to the kit's light colours.
- The buttons' words are in `labels`. `Editor/Block frame` in Storybook is a
  working editor around release 1's blocks, with a test of every button.

### Sending forms to BuildBase Forms

`NewsletterBand`, `LeadMagnet`, `ContactForm`, `FormSection`, `PackCheckout` and `TipJarForm`
take `onSubmit` (or `action`) and a `status`: `idle`, `sending`, `sent` or
`error`. While sending, the button is disabled and says so; once sent, a
thank-you shows; on error, the reason shows under the form. Each change is
read out to screen readers. The words are in each block's
`labels`.

Send sign-ups to a BuildBase form rather than a backend of your own. It
stores each submission, adds the person to the audience and sends the
confirmation email:

1. In the BuildBase console, make a collection under **Content,
   Collections** with an `email` field (and any others the block sends,
   such as `name` and `message`), and publish a version.
2. Under **Forms**, create a form on that collection and **Publish** it.
   Until then its endpoint answers 404.
3. For a newsletter or waitlist, turn on **Collect subscribers**. Leave
   **Ask them to confirm (double opt-in)** on, as it is by default, so
   nobody can sign someone else up. Then say so in the thank-you, since the
   block's own words promise no email:
   `labels={{ sent: 'Thanks! Check your inbox to confirm.' }}`.

Send the form from your server, not the browser, so the app can check the
request came from its own site, cap each field and solve a captcha the form
asks for. The block posts to your route and shows how it went:

```tsx
'use client';
import { useState } from 'react';
import { NewsletterBand, type FormStatus } from '@levuche/ui';

export function Newsletter() {
  const [status, setStatus] = useState<FormStatus>('idle');
  return (
    <NewsletterBand
      title="Get new packs first"
      status={status}
      onSubmit={async (event) => {
        event.preventDefault();
        if (status === 'sending') return;
        setStatus('sending');
        const email = new FormData(event.currentTarget).get('email');
        const res = await fetch('/api/newsletter', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        }).catch(() => null);
        setStatus(res?.ok ? 'sent' : 'error');
      }}
    />
  );
}
```

The route forwards it to the form's public endpoint, which needs no key.
The body is the data itself, keyed by field slug:

```ts
// app/api/newsletter/route.ts
export async function POST(request: Request) {
  const { email } = await request.json().catch(() => ({}));
  if (typeof email !== 'string' || email.length > 320) {
    return Response.json({ error: 'invalid' }, { status: 400 });
  }
  const res = await fetch(
    `https://api.console.buildbase.app/api/forms/public/${ORG_ID}/${FORM_ID}/submit`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim() }),
    }
  );
  return Response.json({ ok: res.ok }, { status: res.ok ? 200 : res.status });
}
```

A `400` lists every field that failed, and a `429` means too many sends
from one address. Show either as `error`. BuildBase's Forms docs cover
captchas, spam rules and the `form.submitted` workflow trigger.

### Selling through BuildBase

A creator's page sells the creator's own items, nothing else. Every block
that sells takes `sell`, one of the page's products:

| What is sold                              | `sell`                                                  |
| ----------------------------------------- | ------------------------------------------------------- |
| An item, one-time or a subscription price | `{ itemId, variantId, priceId, quantity?, recurring? }` |
| Pay what you want, or free                | the same, with `amount` (minor units) or `free: true`   |
| A booking (`BookingCard`, `SlotPicker`)   | the same                                                |
| A coupon                                  | `couponCode`                                            |

Plans and credit packs (`PlanSell`, `CreditSell`) are Levuche's own
catalog and never on a creator's page: `readSell`, `sellJson` and every
block refuse them (`cleanItemSell`), and each product setting says
`sells: ['item']` (`CREATOR_SELLS`). `cleanSellRef` and `sellKind` still
read all three, for a server check that has to say which kind it refused.

A creator's page runs no script, so the press is a plain link. The app
gives each block `buyHref`, the item's buy page on the creator's own
address (`/buy/<section>`), and `BuyLink` draws it in the site's button
look. It only ever links to a path on the same site (`sameSitePath`). With
no `buyHref`, or one on another site, it says "Not on sale right now"
instead, so a page never shows a press that goes nowhere. Nothing on the
page says what it sells: no `data-sell`, no item ids.

- `sellState` is where the sale stood when the page was published:
  `idle` (the link), `sold_out`, `unavailable` and `not_taking_orders`,
  which show words in `sellLabels`, not a link. The buy page decides again
  on every visit.
- `SlotPicker` puts the chosen start on the link as `?slot=<ISO time>`;
  until a time is picked the link is a hint, not a press. It needs a
  script, so it stays off live pages (`needsScript`): there a
  `BookingCard` with `sell` links to the buy page, which says "See times"
  (the creator's `buttonLabel` wins), and the buyer picks a time there.
- Some blocks take only some kinds of product (`ITEM_KINDS`: `download`,
  `tip`, `free`, `booking`, `event`, `membership`, `course`, `service`,
  `physical`). The product setting says which in `itemKinds`
  (`BookingCard` and `SlotPicker` take `['booking']`), and
  `productKinds(settings)` lists them. The app maps each of its item types
  to a kind, shows only those in its product picker and refuses any other
  on the server; `itemKindFits(kind, kinds)` is the check. A setting with
  no `itemKinds` takes any of the creator's products.
- `BookingCard` takes `policyLine` from the app: one line of the
  booking's rules under the price, such as "Free to cancel until 24 hours
  before". Plain words; with a product it is marked as the product in
  edit mode.
- `PricingTable` plans take `buyHref` and `yearlyBuyHref`, for `sell` and
  `yearlySell`, which are two prices of one membership item. Both periods
  are in the page and the Monthly / Yearly radios show one with CSS, so
  the switch works on a live page with no script (ui#199). A plan also
  takes, from the app, `yearlySellState`, `amount` and `yearlyAmount` (in
  minor units, so the "Save" note is worked out from numbers with
  `yearlySavingFromAmounts`), and `trialLine`, `renewsLine`,
  `yearlyTrialLine` and `yearlyRenewsLine`: the app's words for a free
  start and how it renews, shown under the price of their period.
  `MembershipCard` takes `trialLine` and `renewsLine` too.
- A section that sells several products has one buy page per product:
  its registry entry says `buyPages: 'each'` (`PackGrid`, `Collection`,
  `PricingTable`), and the app builds each `buyHref` with
  `buyPath(section, product)`, as `/buy/<section>/<product>`. Every other
  selling section has one, `buyPath(section)`. `buyPath` refuses any part
  that isn't 1 to 64 letters, digits, - or _.
- Pay what you want: the app writes the price line with
  `payWhatYouWantPrice({ minimum, suggested }, words)`, from amounts it
  has already written in the product's currency: "{suggested} or more"
  when the creator suggests one, else "From {minimum}" (`sell.orMore`,
  `sell.fromMinimum`, in every page language).
- Prices come from the product. A setting marked `fromProduct` (`price`,
  `was`, `yearlyPrice`, a course's `lessons` and `duration`, and a
  booking's length, `duration`) is filled in by the app while the product
  is set, and in edit mode it is marked as the product, not as text to
  type (`productFields(settings)` lists them).
- `CourseCard` takes `outline` from the app (never a setting): the course's
  modules as `{ title, lessons? }[]`. The card lists the first
  `COURSE_OUTLINE_SHOWN` under "What's inside", then "And {n} more"
  (`cleanCourseOutline` drops a module with no title or a lesson count that
  isn't a whole number). `previewHref`, a setting, links to a free lesson
  ("Watch a free lesson") above the price. `facts`, also from the app, adds
  what a buyer should read first: up to `MOST_COURSE_TIERS` versions with
  their prices, how long it stays open, the refund rule as one sentence,
  languages and captions (automatic ones apart), the last update, the
  trailer, places left and the last day of a launch price. A fact it can't
  read is left out whole (`cleanCourseFacts`), so a refund rule never shows
  without its limit. The app draws the page again once `priceEnds` passes.
- `renderBuy` draws your own control in the block's place; it gets the
  `href` too.
- `PackCheckout` is for the app's own pages: its registry entry carries
  `appPagesOnly`, with the reason, and an app never offers it on a
  creator's page, whose buy page holds the download consent box
  (`BuySummary`).
- `LeadMagnet` with a free product in `sell` is one plain "Get it free"
  link (`SellButton` with `action="claim"`) to `buyHref`, where the app
  draws `BuySummary` with `mode: 'claim'`; with no product it is the email
  form, as before. `sellState` turns the link into words.
- Form blocks (`PackCheckout`, `TipJarForm`, `LeadMagnet`) send the item
  as a hidden `sell` field; `readSell(formData)` reads it back, checked.
  Check the price on the server: a visitor can change a page.
- A tip jar on a creator's page is links, not a form (ui#191). Give
  `TipJar` the item's `buyHref` and the product's `currencyCode`: its
  `amounts` are in minor units (500 is $5, or ¥500), each links to
  `buyHref?amount=<minor units>`, and "Other amount" links to `otherHref`
  or the buy page. `tipAmounts(amounts, { currency, buyHref, locale })`
  draws the same links for you, `minorAmount(500, 'JPY')` writes "¥500",
  and `minorDigits(code)` is the ISO 4217 count of minor digits (Intl
  shows a few, such as IDR, with fewer). A closed `sellState` shows one
  label in place of the amounts.
- Affiliates: BuildBase keeps the visitor's referral token itself.
  `referralHref(href, code)` puts a creator's own code on a link as `?ref=`.
  A code is 3 to 32 letters, digits, `-` or `_` (`REFERRAL_CODE`), the same
  rule `@levuche/kit` checks it with where the link lands; any other code
  leaves the link as it was.
- `BookingEmbed` stays for booking pages outside BuildBase; `SlotPicker`
  is the BuildBase way.
- A product sold on another site: give `FeaturedPack` (or `PackRow`) an
  `href` to that checkout instead of `sell`.
- A shipped product (ui#205): the app gives `FeaturedPack` `images` (up
  to 6, each `src` and `alt`), drawn as a row that swipes and snaps with
  CSS alone, and `PackGrid` each product's first one; both take `options`
  (up to 3, each a `name` and its `values`, shown as text), `stockLeft`
  with `lowStockAt` ("Only {n} left" at or under it), `shippingLine` (the
  app's own words, as "Free shipping over $50") and `priceFrom` ("From
  {price}"). All of them are app-owned (`PRODUCT_FACTS_APP_ONLY`); the
  words are `productLabels` (`PRODUCT_FACTS_LABELS`). A buy that carries
  the buyer's options puts them in `sell.optionValues` (up to 3 keys and
  values, each 1 to 16 letters, digits, `-` or `_`, `OPTION_VALUE`);
  `cleanSellRef` keeps them whole or drops them.
- A service (ui#203): `ServiceCard` (`service-card`, Offers) sells a
  call, a review or a custom piece. The creator types the title, detail,
  picture, "What you get" (`includes`, up to 6) and the button words
  ("Request"); the app gives the price, `tiers` (up to 3, each a `name` and
  `price`, "From {price}" when they differ), `deliveryDays` ("Delivered
  within {n} days"), `slotsLeft` with `lowSlotsAt` ("Only {n} left") and
  `deposit` (its own words). Its closed states say "No spots left right
  now" and "Not taking requests right now" (`SERVICE_SELL_LABELS`).
- A creator's own affiliate program (ui#430): `ShareAndEarn`
  (`share-and-earn`, Offers, core) invites fans to join it. The creator
  types the title (default "Share and earn"), a description and the button
  words; the app gives `program` (`AffiliateProgram`: `joinHref`, the
  program's join page, an https page or a path on this site; `rate` in
  percent, "Earn {percent} on every sale you bring"; `joining`, `open` or
  `approval`, which makes the link "Apply to join"). It takes no money and
  runs no script: the join page in the app holds the terms, earnings and
  payouts. With no program, or a join page that isn't safe
  (`cleanAffiliateProgram`), it draws nothing, so a program that's closed
  or by invitation only leaves no dead link.

The buyer's pages, on the creator's own address in the creator's theme,
are drawn by the app with two organisms. Neither runs a script or writes
`data-block`; both show what the app gives them and decide nothing:

- `BuySummary`, the body of `/buy/<section>`: the product, its price as
  charged, "Sold by {seller}", "By buying, you agree to {seller}'s Terms and
  Refund policy", the item's refund text, the Privacy link, name and email,
  the EU box when `euConsent` is given (required when shown), the small
  print and Continue to payment. It is a plain `<form method="post">` to a
  path on the site (`action`), with `name`, `email` and `euConsent=yes`.
  `values` and `invalid` draw it again after the app's check. For a pay
  what you want price, `amount` (`currencyLabel`, `decimals`,
  `minimumText`, `maximumText`, `suggested`, `value`) puts a number box,
  "Your price (USD)", in place of the price line, with the least and most
  under it; it posts as `amount`, and `invalid.amount` (`too-low`,
  `too-high`, `not-an-amount`) says what to pay. The app checks the
  amount; the box only steps by the currency's smallest unit. Under the
  price, `tax` (`included` or `added`) says whether tax is in it, in the
  page's words, or `taxNote` says it in the app's own words. Above the
  refund text, `refundWindowDays` (a whole number, 1 to 3650) says how long
  a buyer can ask for a refund. With `refundHref`, the refund text shows
  only its first paragraph, then "Read the whole Refund policy"; with no
  page to link to, it shows whole. `policies` (`{ label, href }[]`) adds
  more links in a row named "Policies", such as Levuche's own Privacy
  notice. For a booking, `booking` (`start`, `end` in UTC, `zone`,
  `creatorZone`, `changeHref`) shows the picked time under the price in
  the buyer's zone, the creator's time too when their clock reads
  differently, its length and Change time, and sends the start with the
  form as `slot`. `state` (`sold-out`, `not-on-sale`, `not-taking-orders`,
  `busy`, `not-sold-here`, `no-times` for a booking with no free time,
  `ended` for a time that has passed) shows why it can't be bought, with
  Back to the page, and Try again when busy; a closed page shows no terms,
  refund or form.
  For a product with tiers or a stock count, `choices` (up to 12
  `options`, each `value`, `name`, and optional `price`, `detail`,
  `soldOut`, with `selected`) draws a pick-one list posted as `variant`,
  and `quantity` (`min`, `max`, `value`) a number box posted as
  `quantity`; both come first in the form, a sold-out option can't be
  picked, and `invalid.variant` or `invalid.quantity` says what to fix.
  The app checks the pick, the number and the price.
  A shipped product's `axes` (up to 3, each a `name` and `label`, with
  `values` of `value`, `label` and `soldOut`) are radio groups posted as
  `option.<name>`, named so they map to `sell.optionValues`. A service's
  `questions` (up to 5: `key`, `label`, `help`, `kind` of `text`,
  `longText`, `choice` or `link`, `options`, `required`, `maxLength`) come
  after the email, each posted as `q.<key>`, with `values.answers` and
  `invalid.answers` by key; one that can be skipped says "(optional)".
  `deposit` (`now`, `later`, written by the app) says "Pay {now} now and
  {later} when it's delivered" and `deliveryLine` is the app's own words,
  both under the price. `country` (`options` of `code` and `name`,
  `selected`) is a list posted as `country`, beside an Update button that
  posts the form with `refresh=1` and no checks, so the app can draw
  `shipping` for the new country: its `options` (`value`, `name`,
  `amount`, `days`) posted as `shipping`, then "Shipping is added on the
  next page." With `shipping.none` it says "{seller} doesn't ship to
  {country}" and leaves out Continue. `invalid.options`, `invalid.country`
  and `invalid.shipping` say what to fix; the words are `buyDetails`
  (`detailLabels`).
  `mode: 'claim'` is the page for a free product (ui#192): "Free" in place
  of the price, "By getting it, you agree to {seller}'s Terms", no amount,
  tax or refunds, "We'll send it here" under the email and Get it free.
  `honeypot` (a field name such as `website`, not one the form uses) adds
  a box that is hidden, out of the tab order and has no autofill: a person
  leaves it empty, so the app drops a claim that fills it. `newsConsent`
  (`true` for the page's words, or your own) adds an unticked box, not
  required, posted as `newsConsent=yes`, in either mode.
  For a ticket, `event` (`start`, `end`, `timeZone`, `online`, `venue`,
  `city`, `buyerTimeZone`) shows the event's date and time where it
  happens with its UTC offset, and its place, under the product; an online
  event says "Online" and, when the app knows the buyer's zone from the
  request and its clock differs, "Your time: …" too. `left` (a whole
  number, 1 to 99,999) says "{n} left" under the price. Every closed state, `sold-out` and
  `ended` too, keeps the event shown. Tiers
  are `choices` (each tier's seats in its `detail`), how many is
  `quantity`.
- `BuyTimes`, above `BuySummary` on a booking's buy page before a time is
  picked: the days with free times, then the chosen day's times, each a
  link, with the creator's time beside each when their clock reads
  differently, Earlier and Later dates, and a plain GET form to show
  times in another zone. It takes `slots` (`{ start, end, remaining }` in
  UTC, as BuildBase gives them), `zone` (the buyer's: `?tz=`, else the
  request's, else the creator's), `creatorZone`, the chosen `day` and
  `slot`, and the app's addresses: `dayHref(day)` and `slotHref(start)`
  (`?day=`, `?slot=`), `zoneAction` and `zoneFields` (the zone form sends
  `tz` and those), and `earlierHref` and `laterHref` (`?from=`). Any
  address that isn't a path on the site isn't drawn. A slot belongs to the
  day its start falls on in the shown zone; `buyDays` groups them and is
  exported for the app's own checks.
- `OrderSummary`, the body of `/order/<order>`: thanks (or "Confirming your
  payment", while the app's page refreshes itself, "This order was
  refunded" for `state="refunded"`, or "Check your email" for
  `state="check-email"` after a free claim, which shows no files or
  invoice), the product, "Sold by", then once
  `paid`, under "What you bought", each of `deliveries`: a `file` is a
  small form (`method` post by default, to a same-site `action`, with its
  `fields` as hidden inputs) whose button the app answers with the
  download, grouped by `version`, newest `versionDate` first and marked
  Latest, with its `size` and `notes`; a `link` is an Open button; a `key`
  is selectable text with its `activations` line; a `message` is rich
  text. `downloadsLeft` says how many downloads are left, and at 0 hides
  the files and says every download is used. `invoiceHref` adds "Download
  the invoice" once paid or refunded. The receipt line and the consent
  line follow. The old `downloads` links still work.
- A service's order (ui#204) also goes through `state="requested"` ("Request
  sent"), `in-progress`, `late` and `delivered`, each with a line naming the
  seller and nothing about why. `answers` (`{ label, value }[]`, up to 5)
  shows the buyer's answers as plain text, `note` the seller's note, and
  `balance` (`{ amount, action, fields }`) "{amount} left to pay" with Pay
  the rest, a plain form that posts to a same-site `action`. A delivered
  file and link come as `deliveries`, the same as a download.
- A shipped order (ui#206) takes `items` (each a `name`, `options`,
  `quantity` and `price`), `shippingMethod`, `shipsTo` (`{ city, country }`,
  nothing more) and
  `shipments` (`{ status, carrier, trackingHref, items }[]`, `status` one of
  `preparing`, `shipped`, `delivered`, `refunded`), each parcel with a
  tracking link in a new tab when the address is safe. `returnForm` is a
  slot for the app's return or problem form, under the parcels. None of
  this shows while the payment is confirming or once it's refunded. The
  parts are also exported on their own: `OrderAnswers`, `OrderNote`,
  `OrderBalanceForm` and `OrderShipping`.
- A booking or ticket (ui#195, ui#198). For a call or session, `booking`
  (the buy page's `event` fields, plus `joinHref`, `over`, `length`,
  `moved`, `moveHref`, `cancelHref`, `rule`) shows the time where the buyer
  is first, then "{seller}'s time: …", the length, and the place or
  "Online"; once paid and not over, Join online, Add to calendar, the
  creator's rule and Move booking and Cancel booking as links to same-site
  pages. For an event, `ticket` (the same fields, plus `tier`, `quantity`
  and `code`) shows the event's time (both zones when online), place or Join
  online, "Standard · 2 tickets", Add to calendar, and the code as a QR code
  224 px wide with the code in text under it. `state="cancelled"` is one
  called off with nothing back; closed, confirming or over, both show only
  when and where.
- `OrderCancel` asks before a booking is cancelled: the booking, what comes
  back (`refund`, in the app's words), a plain form that posts to `action`
  (with `fields` as hidden inputs) and Keep my booking. `OrderMove` shows
  the booking's time now, the rule and the times to pick from (`times`,
  the buy page's time list); with `to`, it asks to confirm the new time
  with a plain form and Pick another time.

A course is read on pages of its own, drawn the same way (ui#202). The app
decides who may open what; these only make sure a shut step can't be a
link and that nothing of it reaches the page.

- `CourseOutline` (`organisms/course-outline.tsx`), the course's own page:
  its `title`, "{done} of {total} done" with a bar, and its steps. `items`
  is a tree of sections, lessons, quizzes and assignments on up to three
  levels; `modules` is the older two-level list and still works. A lesson's
  `state` is `open`, `started`, `done`, `waiting`, `sent-back`, `failed`,
  `locked`, `ended` or `preview`, each with a mark and words of its own; in
  `items` a state it doesn't know is locked. `why`, `after` and `opensOn`
  say what a locked one waits for, and a section with `locked` locks all in
  it. `levelNames` are the creator's ("Week"), `timeZone` puts an hour
  beside a day, on the course's own clock. Optional lessons and free
  previews don't count towards the bar; `progress` is the app's own count.
  More than `OUTLINE_OPEN_LESSONS` lessons fold into their sections with
  the learner's own open, and a run of more than `OUTLINE_LONG_RUN` with no
  section is cut into "Lessons 1 to 25", so 600 lessons read as a short
  list. `goOn`, `news`, `finished`, `refund`, `access` and `closesOn` each
  add a line or a panel; `side` draws it small, beside a lesson.
- `LessonPage` (`organisms/course-area.tsx`), one lesson: names, `position`
  ("Lesson 3 of 24"), `parts` in the creator's order, Mark as done (a form
  posting `done=1` or `done=0` with `doneFields` to the same-site
  `doneAction`), `ask` (a link, or a small form posting `question`),
  previous, next and Back to the course. `aside` holds the outline: beside
  the lesson from 56rem of room, under it on a phone. With `closed`, or a
  `state` of `locked` or `ended`, it shows the name, why, and the one step
  that helps, and nothing of the lesson. A `preview` with `buyHref` offers
  the whole course. The older `video`, `text` and `files` still work.
- `LessonParts` draws the parts: `text`, `video` and `audio` (the app's own
  `player` frame, with its title, length, "Automatic captions", a
  transcript that folds open and a line for a browser with scripts off),
  `pdf` and `file`, `picture`, `checklist` (posts `tick` for each line),
  `question` (posts `q.<id>`; its `mark` is drawn once it's answered),
  `embed` (another site's player, loaded on a press), `link`, `code_text`,
  `callout` and `item_ref`. `cleanLessonParts` leaves out a part with an
  unsafe address or of a kind it doesn't know.
- `CourseClosed`, a page of its own that says why a course can't be opened,
  from `CLOSED_REASONS`. `try-again` is for when the app couldn't check: it
  never says someone hasn't bought it.
- `QuizPage` (`organisms/quiz.tsx`): every question on one page and in one
  form, each answer posted as `q.<question id>`; Save for later posts
  `save=1` beside them. With `result` it shows the score, passed or not in
  words, each answer and its mark, and the right answers only when the app
  sends them. `AssignmentPage`: what to do, example files, words or a link
  to hand in (`text`, `link`), then waiting, sent back with a note, or
  approved, with earlier versions folded under it.

A lesson's text is the rich text format with more in it, read only with
`lesson` on (`<RichText lesson>`, `parseRichText(text, { lesson: true })`):
tables (`| a | b |` over `|---|---|`), quotes (`> `), code (three
backticks, or one around words), and boxed remarks (`> [!note]`, `[!tip]`,
`[!warning]`), up to `LESSON_TEXT_MAX_LENGTH` letters. It's drawn as React
elements like the rest, never as HTML, and text elsewhere reads as before.

A finished course has a certificate, on three more pages like these:

- `Certificate` (`organisms/certificate.tsx`), a sheet of paper lying
  sideways from 42rem of room and a card of normal-sized words under that.
  Printed, the browser's own Print gives one page of A4 or US letter
  (`paper`) with nothing else on it. `design` holds the look (`frame`,
  `band`, `plain`) and three colours: the words are moved in lightness only
  as far as 4.5:1 on the paper asks, and `certificateDesignMoved` tells an
  editor which were. It has the learner's name, the course, the creator,
  their `logo`, `signer`, `wording`, `hours`, `number` and `checkAddress` as
  words. "It isn't a degree or a licence" is always there: `labels` can't
  change it. `printable={false}` is for a preview beside other things.
- `CertificateCheck`, the public page behind a number: `valid`, `ended` with
  a reason in a word (`replaced`, `withdrawn`, `cancelled`), `expired` or
  `unknown`, which any state it doesn't know reads as. It draws the
  learner's name only when the app gives one, which is only when they
  agreed.
- `CertificateName`, where the learner types their name: the form posts
  `step=preview` with `name` and `show`, then the certificate as it will be
  with `step=save` or `step=type` to change it. The box to show the name to
  others starts empty.

`StudentView` (`organisms/student-view.tsx`) is the bar over a course while
its creator looks at it as a student: a version and a day after buying, in a
GET form with `tier` and `day`, and the way out. `CourseList` is a buyer's
courses with how far they are, what's next, how long each stays open and its
certificate.

The course pages' words are the page words `courseOutline`, `lessonPage`,
`lessonText`, `lessonParts`, `courseClosed`, `quizQuestion`, `quizPage`,
`assignmentPage`, `certificate`, `certificateCheck`, `certificateName`,
`studentView` and `courseList`.

Their words are the page words `buySummary`, `orderSummary`,
`orderDetails` and `orderChange`, in every page language.

`SaleSplit` shows a creator what a sale splits into (Buyer pays, Levuche
fee, Stripe's card fee about, You get about), or "Free. No fee.". It works
nothing out: give it kit's `feeSplit` output and, if you like, your own
`labels` and `format`.

The buyer's own area on the creator's address (ui#200) is four more pages
like these, with no script, no settings and no edit marks. Each form posts
to a same-site path with its `fields` as hidden inputs; the app does every
check.

- `AccessRequest`, signing in with an emailed link. `state="form"` asks for
  the email ("Email me a link", posting `email` to `action`; `invalid`
  says what to fix), `busy` waits on the button, `sent` says "If you
  bought here, a link is on its way to {email}" (never whether they did),
  with `anotherHref`. The emailed link lands on `state="landing"`, whose
  Continue is a form to `continueAction` with `continueFields`, so a mail
  scanner opening the link can't use it up; `expired` says the link no
  longer works and shows the form again.
- `BuyerAccount`, "Your purchases from {seller}": each of `purchases`
  (`{ title, kind, state?, bought?, on?, detail?, href? }`, cleaned by
  `cleanPurchases`) with its kind (`download`, `membership`, `course`,
  `booking`), its state (`active`, `trial`, `payment-failed`, `ending` and
  `upcoming` with their date in `on`, `ended`, `past`, `refunded`), the
  day it was bought and a link to its own page; Sign out posts to
  `signOutAction`.
- `SubscriptionManage`, a membership: its `tier`, `status` (`trial` until
  `trialEnds`, `active`, `payment-failed`, `ending` on `endsOn`, `ended`)
  and `nextCharge` (`{ amount, date }`, the amount as the app writes it).
  A failed payment shows "Pay now", the app's `payHref`. While live it
  offers each of `switchTiers` (a form that opens the app's preview) and
  `cancel` ("Cancel at the end of this period"); while ending, `keep`
  ("Keep my membership"); once ended, `rejoinHref`. With `preview`
  (`{ tier, today, then?, from?, action, fields?, backHref? }`) it shows
  what is charged today and what after, and the form that confirms.
- `MembersArea`, the members-only page: `title` (or "Members area"), the
  buyer's `tier`, the members-only sections as `children`, and
  `communityHref` and `manageHref` as links.

Their words are the page words `accessRequest`, `buyerAccount`,
`subscriptionManage` and `membersArea`, in every page language.

### Free and paid blocks

Every block's code is under the [licence](LICENSE.md): free for
noncommercial use, with a commercial licence for anything else. Packs only say what a
creator gets in the Levuche editor: core blocks are free, and a creator
unlocks each other pack once, with a one-time purchase. Using the code
doesn't unlock a pack in Levuche.

| Pack          | What's in it                                                                                                                                           |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `core` (free) | Profile, links, contact and newsletter, basic pictures and video, FAQs and testimonials, map and QR code, and every block that sells through BuildBase |
| `growth`      | Countdown, discount code, locked link, top picks, stats, logo strip, text strip, timeline and review summary                                           |
| `media`       | Carousel, before and after, reels, Spotify, TikTok, Instagram, link embed, audio player and podcast episodes                                           |
| `feeds`       | Latest videos and posts, live status, events and now playing                                                                                           |
| `developer`   | GitHub profile, contribution graph, repositories, package stats and tech stack                                                                         |

Each registry entry has a `pack`. `blocksInPack('media')` lists a pack's
blocks and `isPaidPack(pack)` says whether the editor should ask for the
unlock. Blocks that take payments stay in `core`, so every creator can sell.

### Links a section loads data from

Feed and developer sections take a link the app turns into live data: a
GitHub profile or repository, an npm package, a YouTube or Twitch channel,
a blog's or podcast's feed. Each of those link settings names what it must
be in the registry (`source`), and `system/sources.ts` holds a parser for
each kind. Like the players in `embeds.ts`, a parser checks the host
exactly and keeps only an id, so a pasted link can't send the app's server
anywhere else.

```ts
import { sourceId, githubRepo, channelOf, feedAddress } from '@levuche/ui';

sourceId(field.source, value); // the id to fetch by, or null
githubRepo('https://github.com/Levuche/ui/issues/147'); // 'levuche/ui'
channelOf('https://www.youtube.com/@LevuChe/videos')?.key; // 'youtube:@levuche'
feedAddress('https://127.0.0.1/feed'); // null: not a public address
```

| `source`      | Parser        | Answers                                              |
| ------------- | ------------- | ---------------------------------------------------- |
| `github-user` | `githubUser`  | the name, lower case                                 |
| `github-repo` | `githubRepo`  | `owner/repo`, lower case                             |
| `npm-package` | `npmPackage`  | the name, with its scope                             |
| `channel`     | `channelOf`   | `{ service, id, key, href }`; `sourceId` gives `key` |
| `feed`        | `feedAddress` | the https address in one spelling                    |

An app checks the value in the editor and again at publish, and its data
fetcher stores what it fetched under the same id. A YouTube `/c/name` or
`/user/name` link isn't taken, since only YouTube can say which channel it
is. `feedAddress` says an address is safe to ask (https, a public host
name, no port, no number for a host); whether a feed is there the app
learns when it fetches, and it must still refuse a redirect to a private
address. `review-summary`'s page has no parser yet: which review sites are
read is the app's choice.

### Pages that run no script

A live creator page on levuche.page runs no script, so a section there is
only its HTML. Most read and work the same: links are links, a countdown
shows the date and time it ends (`countdownDate`), a discount code is the
code to select while its Copy button stays `hidden` until a page runs. A
section whose controls need a script draws another form of itself until
the page runs one (`useHydrated`): a video or a track is the browser's own
player, another site's player opens in place of its cover in a `<details>`
(#495), a carousel is a row to scroll, before and after stand side by
side, a pop-up's contents open under its button in a `<details>`, a clock shows its
place. A form posts to a string `action` on the page's own site, and a
locked link posts its code to `unlockAction`; the app takes both. A
section that can't do its job that way says so in the registry:
`needsScript` holds the reason. Today those are only the five that sell.
An app keeps them off live pages until they're fixed here.

`noScriptProblems(html)` reads a block drawn with `renderToStaticMarkup`
and lists what a visitor could press that would do nothing: a `<button>`,
`<dialog>`, `<iframe>`, a form that doesn't post to the same site, a link
with no real address, a button's look on something that isn't a link, a `<video>` or `<audio>`
with no `controls`. A `<summary>` and a tick box marked `data-css-switch`
pass.
`e2e/no-script.spec.ts` runs it on every block and fails when one holds a
dead control without `needsScript`, or keeps `needsScript` once it has
none. A new block must pass with no flag, or carry one with its reason.
The story `Pages/With no script` shows what a visitor sees and lists the
sections still waiting.

### Each block's settings

Every registry entry describes what a creator can set on the block, so the
page editor builds the block's settings panel from it instead of a form made
by hand for each block. `settings` lists the block's own fields in panel
order; `appOnly` lists the props the app fills in itself (callbacks, data it
fetches, form status, `locale`, `headingAs`, `children`). The look every
block shares is described once, as `LOOK_SETTINGS`, and goes on every panel.

```tsx
import { settingsPanel, mainLinkSetting, settingIcon } from '@levuche/ui';

const panel = settingsPanel('tip-jar');
// panel.settings: title, detail, amounts, currency... then panel.look
mainLinkSetting('youtube-video'); // the `video` field: a pasted link goes here
```

Each field (`SettingField`) has a `name` (the prop it sets), a `label`, an
optional `help` line, a `type` and a `default`, and may be:

- `required`: the block needs it
- `slow`: it makes a network call (a link that loads a preview, a channel
  that loads a feed), so the editor waits until typing stops before it
  reloads the block
- `main` (links only): where a link pasted with the panel open goes; at
  most one per block
- `forApp`: not a prop of the block; the app reads it, as the channel or
  feed to load the block's data from, or a code it checks on its server
- `icon`: one of `SETTING_ICONS`, when the type's own (`settingIcon(field)`)
  says less, as `person` for a name or `mail` for an email address

Four optional hints are for people's editors only. `settingsToJsonSchema`
doesn't write them, so what an agent is told stays the same, and
`fitsSetting`, `settingDefaults` and component links ignore them. Left out,
the editor decides from the field's type.

- `panel`: the tab it goes in, one of `SETTING_PANELS` (`content`,
  `style`, `more`)
- `when`: show it only when a field beside it is one of `is`, or, with
  `filled: true`, isn't blank, as
  `{ field: 'verified', is: [true] }`. `../name` names a field beside its
  group.
- `control`: a drawing the editor may use, one of `SETTING_CONTROLS`
  (`segments`, `swatches`, `tiles`, `menu`, `slider`, `chips`)
- `optionIcons`: an icon from `SETTING_ICONS` for each option of a choice,
  by `String(value)`, as `align-start` for Start

The types are `text`, `longText`, `link`, `toggle`, `choice` (`options`, with
`multiple` for a list of them), `number` (`min`, `max`, `step`, `unit`),
`colour`, `dateTime`, `picture`, `list` (items made of `fields`, or plain
values with `of`), `group` (a few fields kept together), `words` (the words a
visitor sees, with defaults from the export named in `from`, as
`TIP_JAR_LABELS`) and `product` (something to sell from the creator's
BuildBase store). Choices reuse the package's own lists (`BLOCK_TONES`,
`EMBED_SERVICES`...). `fitsSetting(field, value, beside)` checks a value a
creator typed, and `settingDefaults(fields)` gives a new block's starting
values. A required field its `when` hides isn't asked for:
`settingShown(field, beside)` says whether it shows, as a picture's
description once it's marked only decoration.

Every `text` and `longText` field has a `maxLength` (most of them one of
`TEXT_LIMITS`: label 40, name 80, title 120, short 300, long 2,000), and
some a `kind`: `email`, `phone`, `username` (on the platform its `kindFrom`
field names), `messageTarget` (a number, username or email for the channel
its `kindFrom` field names) or `timeZone` (a zone's name, as `Asia/Kolkata`;
`timeZoneNames()` lists them for a picker). `textProblem(field, value, beside)` says why
words don't fit (`too-long`, `not-an-email`, `country-code`, `not-a-phone`,
`not-a-username`, `not-a-time-zone`...), so the editor can say it beside the field and the app
can check the same before publishing; `beside` is the block's other values,
where the platform or channel is read. The JSON schema carries the same
limits, with `format: "email"` on email fields.

`src/settings-check.ts` keeps the settings in step with the code: `npm run
typecheck` fails, naming the block and prop, when a prop is in neither
`settings` nor `appOnly`, a setting names a prop the block doesn't take, a
field's type doesn't fit its prop, a choice's options aren't exactly the
values the prop takes, a prop the block needs isn't a required setting, or
a `when` hint names a field that isn't beside it or a value that field
can't take.
`e2e/settings.spec.ts` checks the rest: unique names, options, defaults, at
most one main link. `Editor/Settings panel` in Storybook previews any
block's panel.

### Settings as JSON Schema

`settingsToJsonSchema(fields)` turns settings into a JSON Schema object that
an AI agent, a script or a form builder reads: each field's label is its
`title`, its help, unit, options' words and what it holds its
`description`, `required` fields are required and nothing else is
accepted. Fields marked `forApp` are left out. `notes` adds a line of the
app's own to every field of a type, and `words` names a `words` field's
keys from its set, so strict tool modes, which refuse an object of free
keys, accept it:

```tsx
import {
  EMBED_LABELS,
  LOOK_SETTINGS,
  blockInfo,
  settingsToJsonSchema,
} from '@levuche/ui';

const block = blockInfo('spotify-embed');
const schema = block
  ? settingsToJsonSchema([...block.settings, ...LOOK_SETTINGS], {
      notes: { picture: 'An address this site already holds.' },
      words: { EMBED_LABELS },
    })
  : undefined;
```

It uses plain keywords only (no `$ref`, `oneOf` or `patternProperties`).
AI apps differ in what they enforce, so the limits in it are hints: what's
saved is still checked (`isSafeHref`, `isSafeColor`, the app's own rules for
pictures and length). `e2e/json-schema.spec.ts` checks every block's sample
settings fit it.

### Component links

A component link is one block and its settings as an address, so a
component in Levuche's public gallery (levuche.com/components) can be
copied and pasted into the page editor, which adds that block as shown.
`componentLink` writes one, `readComponentLink` reads one back:

```tsx
import { componentLink, readComponentLink } from '@levuche/ui';

const link = componentLink('https://levuche.com', 'creator-header', {
  name: 'Asha Rao',
  layout: 'row',
});
// https://levuche.com/components/creator-header?settings=eyJuYW1lIjoi…

readComponentLink(link, ['https://levuche.com']);
// { id: 'creator-header', settings: { name: 'Asha Rao', layout: 'row' } }
```

The settings are base64url JSON in `?settings=`, and the address still
opens the block's gallery page in a browser. Reading keeps only the
block's own settings and `LOOK_SETTINGS` whose values pass `fitsSetting`,
and leaves every picture out (a creator adds their own, and a pasted link
can't put a stranger's picture on a page). Only the origins passed count,
and anything longer than `MAX_COMPONENT_LINK_LENGTH` is not a link.
`e2e/component-link.spec.ts` covers it.

### Example pages

`EXAMPLES` are 240 whole example pages, 22 made-up brands in each of 10
categories (`EXAMPLE_CATEGORIES`), each one of 9 layouts
(`EXAMPLE_LAYOUTS`) in one of 20 brand themes (`EXAMPLE_THEMES`), plus 15
Christmas pages made by hand (`SEASONAL_EXAMPLES`, in `seasonal.ts` and
`christmas.ts`), in two Christmas themes, Christmas Eve and Snowfall
(`EXAMPLE_THEMES` has 22), and 5 pages in columns made by hand
(`COLUMN_EXAMPLES`, in `columns.ts`), last in their categories. The pages
in columns are pages of tiles that show what the grid can do, each screen
arranged on its own: two equal columns (Lantern Letters), three columns of
different widths (Basil & Brass), five small tiles across (Quarry Press),
a wide column beside a narrow one (Clearwater Coaching) and a mixed grid
(Night Tram Sound). Every place is one `fitLayout` keeps as it is with even
rows, so a copy draws exactly like the example. They live
in `src/system/examples/`, and levuche.com draws them at /examples. Every
name, offer and quote is made up, links go to example.com, and pictures are
named `/examples/<name>.jpg`, illustrations levuche.com serves
(`examplePicturesFrom(blocks, origin)` points them elsewhere).

A creator starts a page from one in the app:

```tsx
import { exampleBySlug, exampleStarter, exampleTheme } from '@levuche/ui';

const example = exampleBySlug('food', 'crumb-theory')!;
const theme = exampleTheme(example); // the SiteTheme to save
const blocks = exampleStarter(example, { name: site.name });
```

`exampleStarter` keeps the sections, their order and their design (choices,
toggles, numbers, colours) and takes out everything made up: lists are
empty, required words blank, other words, links, pictures, dates, a verified
tick and a map's place gone. So nothing made up goes live: the editor asks
for what's missing, as on a new page. `exampleIssues(example)` lists any
section that isn't in `BLOCKS` or has a setting its block doesn't take; the
story Pages/Example pages runs it on all 235, checks every theme with
`contrastIssues` and checks that starters keep none of the words.

The last two in each category are pages of tiles (layout `tiles`). Such an
example has a `grid`: where each of its `blocks` sits, in their order, on a
phone, a tablet and a computer, as `{ x, y, w, h }` on the 10-column grid
with even rows. Draw it with `SiteGrid rows="even"` and each block's
`blockGridSize`; an app that copies the example should save `grid` as the
page's arrangement on each screen and turn even rows on, or the tiles go
one under another. `exampleIssues` also says when a `grid` doesn't place
every section.

## Size presets

Blocks use named sizes, never fixed pixels, so one change in `tokens.css`
resizes every block and the pages stay compact on a phone, tablet or desktop.

| Preset                      | Size                                  | Used for                      |
| --------------------------- | ------------------------------------- | ----------------------------- |
| `min-h-control`             | 44 px with a mouse, 48 px on touch    | small buttons, inputs         |
| `min-h-control-md`          | 48 px, 52 px on touch                 | the default button            |
| `min-h-control-lg`          | 52 px, 56 px on touch                 | the buy button                |
| `max-w-site`                | 420 px, 576 px from a tablet up       | a creator page's column       |
| `max-w-site-wide`           | 640 px, 768 px from a tablet up       | a wider column, for grids     |
| `text-xs` to `text-2xl`     | Tailwind's type scale (12–24 px)      | all text; body is `text-base` |
| `p-3`, `gap-2`, `size-13` … | Tailwind's spacing scale (4 px steps) | padding, gaps, thumbnails     |

The control presets work like any spacing value (`h-control`,
`size-control-md`), and they grow on touch screens by themselves, so a block
never needs `pointer-coarse:` for its height. Wrap a page in `SitePage` (or
give its column `max-w-site`) so blocks never stretch across a big screen.
Inputs keep 16 px text on touch screens so phones don't zoom in.

### Phone, tablet and desktop

A page fills a phone, then from a tablet up (768 px and wider) its column grows
to 576 px and stays there, centred, however wide the screen gets. In Storybook,
**Pages/Creator page** has a story for each screen (phone, tablet, tablet
turned sideways, desktop), and the screen menu in the toolbar shows any story
at those sizes. Each screen story checks that the page never scrolls sideways
and that no block spills out of its column. The end-to-end tests run on a
desktop, a tablet and a phone.

An app that imports `@levuche/ui/tokens.css` gets the same presets, so its
own buttons and fields can use `min-h-control` too, without defining it
again. The widths are named `site` so an app's own `max-w-page` stays its
own.

### How a list section lays out its items

A section that holds a list of items (quotes, questions, pictures, reels,
products, picks, a collection's items, plans, events) takes the same seven
settings, from `itemLayoutSettings()`:
`itemLayout` (`stack` one under another, `grid`, `carousel` a row to swipe,
`masonry`), how many sit side by side on each screen (`perPhone` 1 to 3,
`perTablet` 1 to 4, `perComputer` 1 to 6), and for a row to swipe `peek`
(part of the next item shows), `arrows` and `dots`. The section reads them
with `itemLayout(props, defaults)` and draws its items with `ItemList`,
which wraps each child in an `<li>`.

It runs no script. The row to swipe is a scroll-snap list in a focusable,
named region; its arrows and dots are CSS scroll buttons and markers that
Chrome and Edge draw (135+), named in the page's language, and other
browsers leave out while the row still swipes and scrolls. Nothing moves by
itself. Masonry is CSS columns, or grid lanes where a browser has them.

The screen is measured on the page's `site-screen` container (the
`SiteGrid`, or the page's outer frame `[data-site]` on a page without one),
so a page in a phone-wide editor preview takes the phone count: a phone
below 48rem, a tablet from 48rem and a computer from 64rem (`ITEM_SCREENS`,
the same widths as the grid and Hide on). An item stays at least 12rem wide (pictures
5rem), so a narrow section shows fewer, never squashed ones.

Old pages: `testimonials`, `image-grid`, `reel-grid`, `pack-grid` and
`top-picks` had a `columns` setting. It is gone; `withItemLayout(type,
props)` turns a saved `columns` into the same grid, so an app runs it on a
saved section before it reads the settings. Story **System/Item layouts**.

A section of chips (the tech stack) takes `chipLayoutSettings()`: the same
settings with `wrap` first and the default, the chips side by side and
wrapping, each as wide as its words, as before. Any of the four layouts
gives every chip the same width (`chipLayout(props)`, which is `null` for
`wrap`), starting two, three and four to a row, each at least 8rem wide.

The link list takes `linkLayoutSettings()`: the same settings with
`shape` first and the default, which draws each shape exactly as before
(rows one under another, square tiles two or three to a row, chips four),
`columns` included. Any of the four layouts works for every shape and
starts from the shape's own counts (`LINK_SHAPE_LAYOUTS`): rows 1, 2 and 3,
square tiles 2, 3 and 4, chips 3, 4 and 6, each link at least 12, 7 or 5rem
wide. The counts have no default, so a creator who leaves them unset gets
the shape's. `linkLayout(props, shape)` gives the layout, or `null` for
`shape`. Stories **Blocks/Links OnTheSharedLayouts** and **RowsToSwipe**.

### Pictures in the right size

Every block that shows a picture takes a plain address or an `ImageSource`
with the other sizes it comes in, so a phone downloads a small copy:

```tsx
<SiteImage
  alt="Chai on a clay stove"
  src={{
    src: 'https://cdn.example.com/chai-800.jpg',
    srcSet:
      'https://cdn.example.com/chai-400.jpg 400w, https://cdn.example.com/chai-800.jpg 800w',
    width: 800,
    height: 600,
  }}
/>
```

- **Each block sets `sizes`** from its width on a phone and in the 576 px
  column (`columnSizes(1 / 3)` for three to a row); pass `sizes` in the source
  only for a page laid out differently, such as a grid page.
- **Nothing jumps while pictures load:** a block's shape, or the picture's own
  `width` and `height`, keeps its space.
- **Pictures load when near the screen.** The header's picture loads at once,
  as it's at the top; mark the first other picture with `priority: true`.
- **Making the sizes is the page app's job.** BuildBase Assets stores a file
  as it was uploaded, with no other sizes, and its uploads for an app's users
  are only workspace and profile pictures, so creator media needs an image
  service that resizes by address.

### Keeping the face in view

A picture cropped to fit its frame (a profile photo, a card, a video's
cover) keeps its middle in view. Give it a `focus`, in percent from its left
and top, to keep another point in view at every size (ui#326):

```tsx
<Avatar
  src={{ src: 'https://cdn.example.com/me.jpg', focus: { x: 30, y: 20 } }}
/>
```

A page saves a picture setting as its address, or as `{ src, focus }`
(`isSavedPicture` checks one), and pages saved before draw the same. The
editor sets the point when the creator taps the picture. A page or section
background keeps it in view too, for a picture and a video's still and clip,
over its `position` word (`picturePosition`); a picture shown whole
(`fit: 'contain'`) ignores it.

### The page's language

A creator picks the page's language once, and every block's own words
(buttons, countdown units, "Copied", "Sold out", form messages, screen-reader
names) and its numbers and dates follow it, with no `labels` on any block.
Ready word sets come in English, Hindi, Spanish, German, French and
Portuguese (`PAGE_LANGUAGES`), each in its own file, so a page loads only its
own:

```tsx
// app/page.tsx, a server component.
import { CreatorTheme, loadPageWords } from '@levuche/ui';

<CreatorTheme theme={theme} words={await loadPageWords(theme.language)}>
  ...
</CreatorTheme>;
```

- `theme.language` puts `lang` on the page, so screen readers read it in that
  language, and blocks write numbers and dates in it. A block's own `locale`
  wins; without either, they use the visitor's own.
- `words` are the words blocks write themselves, grouped by block
  (`PageWords`; `WORDS_EN` is the English set). `loadPageWords` picks the set
  for a language ("pt-BR" uses Portuguese) and falls back to English. Pass
  only some groups or words to change just those across the page.
- A block's own `labels`, and word props such as a tip jar's `buttonLabel`,
  always win over the page's words, word by word. For a block in a second
  language, pass that language's group as its `labels`:
  `labels={(await loadPageWords('es')).countdown}`.
- A language tag a creator typed is checked (`safeLanguage`); one the browser
  can't read is dropped.
- The page editor offers it from `PAGE_SETTINGS`, the settings a creator sets
  once for the page, as a choice of the ready languages with
  `PAGE_LANGUAGE_LABELS`. Block settings for words a block writes itself
  (a button's words, a screen-reader name) have no English `default`, so a
  new block left as it is follows the page.

Blocks read the page's words with `usePageWords(group, labels)` and its
locale with `usePageLocale(locale)`. In the browser these come from React
context; in React Server Components, which can't read context,
`<CreatorTheme>` keeps them for the rest of the request, so a request renders
one page language. In Storybook, the toolbar's Language menu shows any story
in each language, and **Pages/Page language** checks them.

### Right-to-left scripts and long text

Blocks use start and end, not left and right, so `dir="rtl"` on the page, or
on any element around the blocks, mirrors them for Arabic, Hebrew or Urdu:
link icons sit on the right, the carousel's next slide is on the left (and the
left arrow key moves to it), the before-and-after picture shows from the
right, scrolling logos and words move right, and grid pages mirror their
columns.

Long names, titles and addresses wrap inside their block, even a word with no
place to break, so nothing spills off a phone; prices stay on one line. In
Storybook, the toolbar's Direction menu shows any story right to left, and
**Pages/Right to left and long text** checks a page in Arabic and one with
very long words on each screen.

## Grid pages

`SiteGrid` lays a page out on a grid of 10 columns, with a separate
arrangement for a phone, a tablet and a desktop, so each block can sit in a
different place, at a different size, on each screen. It's what a
drag-and-drop page editor saves and shows.

```tsx
import { SiteGrid, type PageLayouts } from '@levuche/ui';

<SiteGrid
  as="main"
  blocks={[
    {
      id: 'profile',
      kind: 'profile',
      sticky: true,
      children: <CreatorHeader name="Desi Origins" />,
    },
    {
      id: 'shop',
      kind: 'link',
      children: (
        <SiteLinkButton href="/shop" fullWidth>
          Shop
        </SiteLinkButton>
      ),
    },
    {
      id: 'video',
      kind: 'media',
      children: <YouTubeVideo video="…" title="…" />,
    },
  ]}
  layouts={savedLayouts /* PageLayouts, or leave it out */}
/>;
```

- **Layouts:** one list per screen of `{ i, x, y, w, h }`: the block's id, its
  first column (0 to 9) and row, and how many columns and rows it spans. It's
  the shape drag-and-drop grid editors read and write, so an editor's output
  can be saved as it is.
- **Rows:** as many as the page needs. Each row is as tall as what's in
  it: nothing is ever cut off, and a block with little in it (a profile
  with only a name) leaves no empty space under it, however many rows it
  spans: the space between rows is each block's bottom margin, not a row
  gap, which would be added for every row spanned. A row is 3rem
  (`GRID_ROW`) only in an editor's grid and in a `Spacer`; the heights in
  `BLOCK_SIZES` guide an editor and never stretch a block on the page.
- **Screens:** a tablet from 48rem (768 px) wide and a desktop from 64rem
  (1024 px) (`GRID_BREAKPOINTS`), measured on the page itself rather than
  the window, so a page in an editor's preview pane switches at the same
  sizes. These are the page's only screen widths: a section's item counts
  and Hide on switch at them too, on the same `site-screen` container
  (`SiteGrid` is one).
- **Starting arrangement:** a screen with nothing saved gets
  `defaultLayout`. A phone has everything one under the other. A tablet has
  the profile on the left and the rest on the right. A desktop has the rest
  in a grid on the left, two links or cards to a row where they fit, and the
  profile on the right. Set `side: true` on any block to put it in the
  profile's column too.
  A page with only a profile and one or two links (its social icons, a
  button) is one centred column on a tablet and a desktop: there's nothing
  to put beside the profile.
- **Size limits:** each block has a `kind` (profile, link, links, tile,
  chip, card, media, gallery, text or band), and `BLOCK_SIZES` gives each kind's smallest
  and largest width and height in rem. `limitsFor(kind, screen)` turns those
  into the `minW`, `maxW`, `minH` and `maxH` an editor takes, in columns and
  rows for that screen.
- **Small tiles:** a section that still reads as a small tile says so in
  the registry (`grid`, as `{ minWidth: 9 }`): a social card, a picture and
  a text card go down to 2 of 10 columns on a desktop and 5 on a phone, so
  four share a row on a computer and two on a phone. Pass it on as `size`:
  `{ id, kind, size: blockGridSize(type) }` to `SiteGrid`, and
  `limitsFor(kind, screen, blockGridSize(type))` in an editor, so both
  agree. Beside a profile (3 columns at least) 7 columns are left: three
  such tiles to a row.
- **Pictures that fill their tile:** `<SiteImage fill>` (the Picture
  section's "Fill its tile") grows the picture to the height of its row
  when a taller section shares it, cropped from the middle, so the row ends
  level. Alone in its row it keeps its shape; a caption under it stays
  under it.
- **Picture link tiles at any size:** `<LogoTile shape>` (the Logo tile's
  "Shape") is `square`, `wide` (two squares side by side) or `tall` (one
  over the other); a bigger square is the same tile across more columns.
  Wide and tall count the grid's gap, so a wide tile is exactly as tall as
  the small square beside it and a tall one as two of them, and any of them
  grows to fill a taller cell. With `look="preview"` the picture fills the
  tile under its name and arrow badge. Its registry `grid` lets it be up to
  40rem wide and tall (a square tile stopped at 18rem).
- **Even rows, for a page of tiles:** `<SiteGrid rows="even">` makes a row
  a fixed share of the page's width, so `w` by `h` is a tile's real shape.
  Three rows are as tall as a small tile is wide (2 columns on a computer, 5
  on a phone or tablet): 2 by 3 is a square, 4 by 3 a wide tile, 2 by 6 a
  tall one, 4 by 6 a big square (5 and 10 columns on a phone). A row still
  grows when what's in it needs more, so nothing is cut off. Without `rows`
  a page draws as before. On even rows a large social card's four pictures
  go two by two and share the room under the name. Story `Pages/Grid page/A
page of tiles` is the whole thing: open it after any change to the grid
  or a tile.
- **A map tile:** `<MapCard form="tile">` (the Map section's "Show as:
  Tile") is one link to directions: the creator's picture of the map or
  the place fills it, or a map drawn in the page's colours, with the place
  on a label, a pin and the arrow badge. It takes the same `shape`. Nothing
  is asked of a map site. It is only that small as a tile, so read its size
  with the section's settings: `blockGridSize('map-card', settings)`
  (registry `gridWhen`).
- **Even rows count real rows:** with `rows="even"` pass the same value to
  `fitLayout(layout, blocks, screen, rows)`, `pageLayouts(blocks, saved,
rows)` and `limitsFor(kind, screen, size, rows)`. A tablet's even row is
  about 6.5rem, so a card whose smallest height is 7rem is one row there,
  not two (`evenRowsFor`). Without it the limits are those of rows that fit
  their content.
- **Saved layouts are checked:** `fitLayout` drops blocks that are gone, keeps
  each one inside the 10 columns and its size limits, moves a block down if it
  would cover another, and adds new blocks at the bottom. A block that had
  to grow wider than it was saved keeps its row where there's room to its
  right; where there isn't, it and the rest of its row wrap to a new row
  from the row's left edge, so four saved in a row that fit only two to a
  row come out as two rows of two. `SiteGrid` runs it on every layout it's
  given.
- **Heights in an editor:** on the page a row grows to fit what's in it, but
  a drag-and-drop editor's rows are fixed, so a tall block can look cut short
  there and seem to run into the one below. Measure each block in the editor
  (a `ResizeObserver` on each one, say), then pass the heights in px to
  `fitHeights(layout, measured, blocks)` before showing or saving the layout.
  Each block grows to the rows it needs, up to its kind's largest height,
  never shrinks, keeps lining up with a card beside it, and pushes anything
  under it down.
- **Reading order:** screen readers and the Tab key follow the order of
  `blocks`, whatever the arrangement, so put the profile first.
- **Block ids are a contract with the app:** each block's wrapper carries
  `data-grid-block="<block id>"`, one per block on every screen. The
  levuche.page Worker in Levuche/app reads it to tell which section a pressed
  link is in, and numbers that section's links in order to count each press
  (app#457). Don't rename the attribute, drop a block's wrapper or move a
  block's links outside it without changing the app in step;
  `e2e/grid-block-ids.spec.ts` checks it. The same counting needs every
  press on a live page to stay a plain link with a real address (no
  script runs there, app#254).

In Storybook, **Pages/Grid page** shows the sample page on each screen, and a
creator's own desktop arrangement. Each story checks where the blocks landed,
that no block covers another and that the page never scrolls sideways.

### The footer

`CreatorFooter` draws the policy links and "Made with Levuche" in one row.
Give it a creator's own `menu` (small links: other pages, a handle, an
email), `copyright` (`{year}` becomes this year) or `credits` ("Photos by
Ana") and it becomes a column: the small links with dots between, the
policy row, then the copyright and credits, laid out by the block's
`align` look.

```tsx
<CreatorFooter
  align="center"
  links={policyLinks}
  menu={[
    { label: 'All guides', href: '/guides' },
    { label: 'Prefer email?', href: 'mailto:hi@example.com' },
  ]}
  copyright="© {year} Ana Silva"
/>
```

`divider={false}` leaves out the thin line above the footer; it's drawn
otherwise, so a footer saved before keeps it. The policy links stay either
way.

`FOOTER_SETTINGS` describes these for an editor, and
`FOOTER_LAYOUT_SETTING` the layout of a footer kept for the whole site;
`cleanFooter` reads a saved one, keeping only safe links.

### Headings, text and quotes

`SectionHeading` starts a part of the page ("My works"), with a line of
detail; give it an `id` and any link to `#that-id` jumps to it (`anchorId`
cleans what a creator typed). `TextBlock` takes the creator's words in a
small format: `**bold**`, `*italic*`, `[words](https://…)`, lines starting
`- ` or `1. ` for lists, a blank line between paragraphs, and emoji as they
are. `QuoteBlock` shows a quote with who said it and a small picture, and
`Spacer` leaves a gap of whole grid rows (`rows`), or draws a thin `line`, so
nobody needs an empty heading to make room. All four are in the free `core`
pack.

What a creator types is read into plain data (`parseRichText`) and drawn as
React elements, never as HTML, so it can't add tags or run code; links go
through `SiteLink`, and one that isn't safe shows as plain words.

Highlighted words (`highlight`), as on the profile's tagline, also work on
a section heading, a text section and the title of the cards that take it
(action, featured link, link, booking, membership, course, event, lead
magnet, newsletter, collection, form and contact form): the words show in
italics in the theme's display font, in the title's own colour, and match
with or without the `*` marks around them.

```tsx
<SectionHeading
  title="Want me to set this up *for you?*"
  highlight="for you?"
/>
```

Left empty, a title draws exactly as typed.

## What's in it

| Group       | Blocks                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Theme, look | `CreatorTheme`, `siteThemeStyle`, `isSafeColor`, `isSafeFont`, `SITE_FONTS`, `siteFontStack`, `fontFaceCss`, `contrastIssues`, `fixContrast`, `Block`, `withBlockLook`, `BlockLook`                                                                                                                                                                                                                                                     |
| Atoms       | `SiteButton`, `SiteLinkButton`, `SiteLink`, `SiteHeading`, `SiteText`, `Badge`, `Ribbon`, `Thumb`, `Avatar`, `SiteInput`, `Skeleton`, `ProgressBar`, icons                                                                                                                                                                                                                                                                              |
| Molecules   | `SiteSection`, `ItemHead`, `LinkTile`, `Price`, `Rating`, `CheckList`, `Field`, `EmailForm`, `CopyButton`, `PlayFrame`, `ConsentCover`, `SiteDialog`, `Segmented`, `ChoiceChips`, `CountUp`, `DaysLeft`, `StatList`, `Sparkline`, `LiveData`, `AudioBar`, `SellButton`, `BuyLink`, `SaleSplit`, `MessageComposer`, `AddToCalendar`, `ItemList`                                                                                          |
| Page        | `SitePage`, `SiteGrid`, `CreatorFooter`, `PolicyPage`, `MapCard`, `QrCode`, `TextStrip`                                                                                                                                                                                                                                                                                                                                                 |
| Profile     | `CreatorHeader`, `SocialIcons`, `SocialCard`, `SaveContact`, `LocalTime`                                                                                                                                                                                                                                                                                                                                                                |
| Links       | `ActionCard`, `LinkList`, `FeaturedLink`, `LockedLink`, `LinkCard`, `LogoTile`, `LinkChip`, `AppBadges`                                                                                                                                                                                                                                                                                                                                 |
| Selling     | `FeaturedPack`, `PackRow`, `PackGrid`, `BuyButton`, `PackCheckout`, `CourseCard`, `PricingTable`, `CreditPack`, `SlotPicker`, `TopPicks`, `BuySummary`, `BuyTimes`, `OrderSummary`, `CourseOutline`, `LessonPage`, `LessonParts`, `QuizPage`, `AssignmentPage`, `CourseClosed`, `Certificate`, `CertificateCheck`, `CertificateName`, `StudentView`, `CourseList`, `AccessRequest`, `BuyerAccount`, `SubscriptionManage`, `MembersArea` |
| Offers      | `BookingCard`, `BookingEmbed`, `ServiceCard`, `ShareAndEarn`, `MembershipCard`, `LeadMagnet`, `TipJar`, `DiscountCode`, `Countdown`, `EventCard`, `Collection`                                                                                                                                                                                                                                                                          |
| Trust       | `Testimonials`, `FaqList`, `LogoStrip`, `MediaKit`, `StatsRow`, `Timeline`, `GoalTracker`, `ProgressList`                                                                                                                                                                                                                                                                                                                               |
| Text        | `SectionHeading`, `TextBlock`, `QuoteBlock`, `Spacer`, `RichText`                                                                                                                                                                                                                                                                                                                                                                       |
| Media       | `YouTubeVideo`, `ReelGrid`, `ImageGrid`, `SiteImage`, `ImageCarousel`, `TileGallery`, `VideoTile`, `BeforeAfter`, `SpotifyEmbed`, `SoundCloudEmbed`, `AppleMusicEmbed`, `DeezerEmbed`, `AmazonMusicEmbed`, `TikTokVideo`, `InstagramPost`, `LinkEmbed`, `AudioPlayer`, `PodcastEpisodes`                                                                                                                                                |
| Forms       | `NewsletterBand`, `ContactForm`, `FormSection`, `MessageCard`                                                                                                                                                                                                                                                                                                                                                                           |
| Feeds       | `LatestVideos`, `LatestPosts`, `LiveStatus`, `EventList`, `ReviewSummary`, `NowPlaying`                                                                                                                                                                                                                                                                                                                                                 |
| Developer   | `GitHubProfile`, `ContributionGraph`, `RepoCard`, `RepoList`, `PackageStats`, `TechStack`                                                                                                                                                                                                                                                                                                                                               |

`BLOCKS` in the registry lists every block with its group, so this table
is a summary; the registry is the full list.

`PolicyPage` draws one of a creator's policies (Privacy policy, Terms,
Refunds…) as a page of its own in the page's look: the title as the
page's `h1`, a description, "Last updated" with the date the version was
published (read in UTC, in the page's language), and the text in the rich
text format with `## ` and `### ` headings, which get ids so a link can
point at a part. Text is read up to `POLICY_TEXT_MAX_LENGTH` (100,000
characters). `pageName` and `backHref` add "Back to {name}". Headings in
the rich text format come only with `parseRichText(text, { headings: true })`,
so `##` typed in any other block stays as typed.

`TextStrip` is a band of words that scrolls across (`items`, `speed` in
seconds a pass, `direction` `start` or `end`, and a `separator`).
`CreatorHeader` can turn a ring of words around the picture (`wordRing`,
`wordRingSpeed`), and `LogoStrip` with `mode="scroll"` moves its logos
across. None of the three has a pause button (ui#482); they hold still
while off screen, stand still for visitors who ask for less motion, and are
read to screen readers once, in order. The ring's words sit a small gap
(`WORD_RING_GAP`, 6px) past the photo's outline or its own ring and gap, so
they never touch it.

`CreatorHeader` can set the creator's name apart from the rest of the text:
`nameColor` (`text`, `accent` or `link` from the theme), `nameTint` (a
colour of their own, used only when `isSafeColor` passes), `nameCase`
(`upper` for capitals) and `nameWeight` (`medium` to `black`).
`SectionHeading` takes the same as `titleColor`, `titleTint`, `titleCase`
and `titleWeight`. Capitals are only a style, so screen readers hear the
words as typed. `nameColorIssue(name, look, theme)` says when the colour is
too faint to read on its block, as `contrastIssues` does for a theme, and
suggests the theme's text colour.

`MessageCard` opens a chat on WhatsApp, Telegram, a text, email or
Messenger with a message ready to send (`channel`, `to`, `message`, and
`subject` for email). `messageHref` builds the link on its own: phone
numbers become digits only, usernames keep to each service's characters,
an email address can't carry another address or header, and the message is
URL-encoded. The number or address is in the page's HTML, so the button
works on a page that runs no script; `hideFromSource` keeps it out of the
HTML until the page runs, for a page that runs script only. `editable`
lets the visitor change the message first.

`BookingCard` and `MembershipCard` link to the page that takes the booking
or the payment, or sell through BuildBase with `sell` (see below). `LeadMagnet`, `TipJar` and `NewsletterBand` are forms: give
them an `action` to post to, or an `onSubmit`. `TipJar` sends `amount`.
`Countdown` ticks in the visitor's browser (pass `now` to freeze it in a
preview). `LocalTime` shows the creator's time in their city: the server
writes the time from `now` (or a placeholder without it), and the browser
moves it on once a minute while it's on screen, with how far ahead or behind
the visitor that is and an "Open now" chip from the creator's hours. The
time-zone maths (`localTimeZone`, `zoneOffset`, `describeOffset`,
`isOpenAt`...) is exported on its own.

`EventCard` is one event: a date badge, a chip saying how far away it is
("In 4 months", in the visitor's language), the date and time with the
event's time zone, the place, tickets (a link, or `sell` through BuildBase)
and "Add to calendar". It comes as `2x1` (the picture behind the words) and
`2x2` (the picture on top, with the description), with a soft wash of the
accent colour when there's no picture, and it turns grey and says "Ended"
once the event is over. The app can read the event's own page and pass what
it found in `details`, to fill the fields the creator left empty.

An event card that sells tickets from a product (ui#196) takes its title,
start, end, time zone, venue, city and `online` from the product's event:
the settings carry `fromProduct: 'sell'`, so an editor shows them locked
and edit mode marks them as the product, never typed. `online` shows
"Online" (a page word) in place of the venue and city, and in the calendar
entry. "Get tickets" stays a plain link to `buyHref`, and sold out is the
buy page's to say: with a product the Sold out toggle is hidden in the
panel (`when: { field: 'sell', blank: true }`) and ignored, and a published
`sold_out` keeps the link, because a cached page can't know (app#345
E-S2). The other closed states still say why. `priceLine` is the app's own
line under the place, as "From $25" or "Free", never typed: the price
shown is the price charged. The product setting takes event products only
(`itemKinds: ['event']`), so an editor offers no download or booking there.

`AddToCalendar`, on `EventCard` and on each `EventList` row with a
`dateTime`, opens a Google Calendar link and an .ics file for any other
calendar. Both are made from the event's fields by plain functions in
`calendar.ts` (`googleCalendarHref`, `icsText`, `icsHref`), with no clock and
no JavaScript, so they render on the server and never cause a hydration
mismatch. Times are read as written: `"2027-03-15"` is a whole day,
`"2027-03-15T19:00"` with `timeZone: "Europe/London"` is 7 pm in London, a
time with an offset (`+01:00`, `Z`) is that moment, and one with neither is
7 pm wherever the visitor is. `DiscountCode` copies with the browser's clipboard and says so to
screen readers.

`YouTubeVideo` shows a play button first and loads YouTube (privacy-enhanced
mode) only when the visitor presses it. `youtubeId` reads the id from any
YouTube address a creator pastes, including Shorts.

`TileGallery` puts pictures and uploaded videos in square cells, each tile
one cell or bigger (`span`: `1x1`, `2x1`, `1x2`, `2x2`), two columns on a
phone and `columns` from 448 px up. `VideoTile` plays a video file the
creator uploaded (mp4, mov or webm), wide or `tall`, with its first frame or
a `poster` as the cover. Both play with sound only when pressed; with
`loop` a video plays without sound, round and round, with pause and sound
buttons, and never moves for visitors who ask for less motion. Captions come
from `tracks` (WebVTT files). Captions on pictures (`captionStyle` on
`SiteImage` and `TileGallery`) sit under the picture, on a frosted `bar`
over its bottom, or on a small `chip` in its corner. `ImageCarousel` takes
`counter` for a "1/4" on the picture.

## Work on it

```bash
npm ci
npm run dev          # the gallery at http://localhost:5173
npm run check        # ESLint, Prettier, TypeScript
npm run build        # builds the gallery
npx playwright install chromium
npm run test:e2e     # end-to-end tests against the built gallery
npm run storybook    # Storybook at http://localhost:6006
npm run test:stories # every story's interaction and accessibility test
```

The gallery (`gallery/`) shows every block in three themes: the sample
creator's light and dark, and a creator's own colours, corners, button shape
and font. The end-to-end tests (`e2e/`) open it in Chromium, at desktop and
phone sizes, and check that each theme reaches every block, tap targets
(44 px with a mouse, 48 px on touch), links to other sites opening in a new
tab, the video loading only on play, the checkout's consent box, newsletter validation, no sideways
scrolling, and accessibility with axe (WCAG 2.2 AA, no serious or critical
problems). `e2e/theme.spec.ts` checks the YouTube address reader and that a
theme only lets plain colours and fonts into CSS, and
`e2e/contrast.spec.ts` checks the contrast warnings and their suggestions.

### Storybook

Storybook (`stories/`, set up in `.storybook/`) has a story for each block
and state, with its props as controls and docs built from them. The toolbar's
Theme menu shows any story in the sample creator's light or dark scheme or in
a creator's own theme, and `Pages/Creator page` shows a whole page in each. The
Cards menu shows it in each card style, and `Pages/Card styles` shows a whole
page in each. The Hover menu shows each hover, and `Pages/Hover` hovers,
presses and focuses links in each. The Direction menu shows it right to left, and the Language
menu in each ready language. `Docs/Getting started`
walks through installing and theming, and `Docs/Every block` lists every block
with what it's for, its grid kind, whether it's free and how many settings
it has, read from the registry. `Editor/Settings panel` previews the settings
panel for any block. `CHANGELOG.md` lists what changed in each release.

Each story is also a test. `npm run test:stories` opens every story in
Chromium (Vitest with the Storybook plugin), runs its play function, which
clicks and types like a visitor (the checkout's consent box, the newsletter's
address check, the video loading only on play, new tabs for other sites,
tap targets), and fails on any axe problem (WCAG 2.2 AA). The
Accessibility tab shows the same checks while you work. CI runs them as
"Storybook tests" and builds Storybook.

It is published at https://storybook.levuche.com from the dev branch, and
every pull request into dev gets its own Storybook preview link, posted as a
comment (`.github/workflows/storybook.yml`, `wrangler.jsonc`). The workflow
needs the `CLOUDFLARE_API_TOKEN` secret of the GitHub environment `storybook`
and the `CLOUDFLARE_ACCOUNT_ID` variable.

### Adding a block

1. Build it in `src/organisms/` on `<Block name="your-block">`, taking
   `BlockRootProps` so it gets every look prop. Use atoms and molecules
   before writing new markup, `--site-*` tokens only (no raw colours),
   `rounded-block` or `rounded-block-inner` for corners, `p-block` and
   `gap-block-gap` for spacing, and the size presets above (`min-h-control`
   or more for anything tapped). Put words in a `labels` prop, with their
   English in a group of `src/system/words/en.ts` (and the same keys in every
   other language's file there), read with `usePageWords`; links through
   `SiteLink`, and add `'use client'` only if it has state. A client block
   that loads another site, opens a pop-up or plays something checks
   `usePreviewMode()` and doesn't, in the page editor (links and forms are
   stopped for it). Mark every part a creator sets with `editable(path)`
   (see "Editing a block on the page"), so `e2e/edit.spec.ts` passes.
2. Add it to `BLOCKS` in `src/system/registry.ts`, with a `settings` entry
   for each prop a creator sets and the rest in `appOnly` (`npm run
typecheck` says what's missing), and export it from `src/index.ts`.
3. Show it in `gallery/gallery.tsx`, inside a `Group`.
4. Add `stories/<Block>.stories.tsx`, with a play function that does what a
   visitor would, and add it to the sample page in `stories/sample-page.tsx`.
5. Test what it does in `e2e/blocks.spec.ts`, and add its labels group to
   the list in `e2e/words.spec.ts`, which checks that every language has
   every word.
6. Give its registry entry a `privacy` note (`LOADS_NOTHING`, or the sites
   it loads in a visitor's browser) and its accessibility text, list it in
   "What's in it" above, and add a CHANGELOG line under Unreleased.
7. A press that matters for tracking names itself with `data-action` (on
   the form for a send, not its button), so `useBlockActions` reports it.
8. When you change a block's settings (rename one, drop one, change a
   choice's options), run the Pages/Example pages story: `exampleIssues`
   names every example that sets the old one, and you fix its layout in
   `src/system/examples/layouts.ts`.
9. A block isn't done here. Before a creator can use it, the app offers
   it in its editor, tells AI agents about it and explains it in a help
   guide, and levuche.com shows it in its gallery with its own help page
   and share picture. The shared skill `levuche-new-section` (in
   `Levuche/design`) lists every step in order; say in your pull request
   which of them are left, with an issue for each.
   `e2e/block-checklist.spec.ts` fails for a block with no story or no
   mention in this README.

## Branches and releases

The same flow as Levuche/website:

1. Branch from `dev` as `type/short-name` (`feature/`, `fix/`, `chore/`,
   `docs/`, `ci/`, `hotfix/`).
2. Open a pull request into `dev`. CI runs the checks and the end-to-end
   tests. Someone other than the author approves; squash and merge.
3. Release: bump `version` in `package.json` and `package-lock.json` in a
   pull request into `dev` (`chore/release-x.y.z`), and point the install
   lines here and in `stories/docs/GettingStarted.mdx` at the new tag,
   then open a pull request from `dev` into `main` and merge it with a merge
   commit. Tag that commit on `main` (`git tag v0.2.0 && git push origin
v0.2.0`). The release pull request into `dev` also turns `CHANGELOG.md`'s
   Unreleased section into the new version's, with anything an app must
   change.
4. Each app moves to the new version in its own pull request
   (`npm install github:Levuche/ui#v0.2.0`), where its own tests run.

Tags are never moved or deleted once an app uses them.

## Get help, report a problem or contribute

- Questions and ideas: [Discussions](https://github.com/Levuche/ui/discussions)
- Something broken, or a block you'd like: [open an issue](https://github.com/Levuche/ui/issues/new/choose)
- A security problem: report it privately, as [SECURITY.md](.github/SECURITY.md) says
- Making a change: [CONTRIBUTING.md](.github/CONTRIBUTING.md), and our
  [Code of Conduct](.github/CODE_OF_CONDUCT.md)

## Licence

Source-available, not open source. Copyright (c) 2026 Jagodana LLC. This repository is under the [PolyForm Noncommercial License 1.0.0](LICENSE.md).

- **Free:** reading and learning from the code, and running or changing it for personal use, hobby projects, study, research or testing. Charities, schools, public research bodies and government institutions can use it free too.
- **Needs a commercial licence:** any use by or for a business, including use inside a company, client work, and anything that earns money, such as selling it or running it as a paid service.
- **Not licensed:** the Levuche name and logo, which are trademarks of Jagodana LLC. See [TRADEMARKS.md](TRADEMARKS.md).

Copies and forks must keep [LICENSE.md](LICENSE.md) and the `Required Notice:` lines in [NOTICE](NOTICE). [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) lists what came from someone else, and where the example pages' pictures came from. For a commercial licence, contact Jagodana LLC through [jagodana.com](https://jagodana.com).
