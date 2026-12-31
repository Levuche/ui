---
name: ui-blocks
description: Building or changing a creator block in @levuche/ui - atomic layers, the registry and settings model, settings-check, the 19 rules every block follows (Block root, tokens, words in six languages, SiteLink, headings, motion, live regions, privacy, accessibility, tracking, selling, forms, edit marks, bad input), look props and size presets, the edit-in-place contract (PreviewMode, EditMode, BlockFrame), stories and tests, and releasing ui. Use before adding or changing any block, molecule, atom, setting, token in ui, or Storybook story.
---

# ui blocks

README "Adding a block", `.github/CONTRIBUTING.md` and the PR template are
the rules; this is the working summary. Tokens: `levuche-design-system`.
Tests: `testing`. Releases: `levuche-release`.

## Layout

`src/system/` (data and functions) → `atoms/` → `molecules/` →
`organisms/` (blocks) → `templates/` (`SitePage`, `SiteGrid`). Each level
imports only lower ones; ESLint enforces it ("… can't use …: it sits higher
up"). Public API `src/index.ts`; `src/tokens.css`; gallery `gallery/` (e2e),
`stories/`, `e2e/`. Ships TypeScript source, no build.

## The registry and settings

- `src/system/registry.ts` `BLOCKS` is the truth (id, component, grid kind,
  group, client, pack, summary, settings, appOnly, privacy, accessibility).
  Packs `core` (free), `growth`, `media`, `feeds`, `developer`.
- Settings (`src/system/settings.ts`): text, longText, link, toggle,
  choice, number, colour, dateTime, picture, list, group, words, product.
  Flags `required`, `slow`, `main` (≤1 link per block), `forApp`, `icon`.
  `LOOK_SETTINGS` are shared by every block.
- Editor hints (ui#133, app#173), for people's editors only: `panel`
  (content, style, more), `when` (`{ field, is }`, `{ field, filled:
true }` or `{ field, blank: true }` for a setting a product replaces, a
  sibling or `../name`), `control` (segments, swatches, tiles,
  menu, slider, chips) and `optionIcons`. `settingsToJsonSchema` never
  writes them (`e2e/json-schema.spec.ts` compares every block's schema
  with them stripped), and settings-check fails on a `when` naming a
  missing sibling or a value it can't take. A `when` can't go in a list
  that's spread into blocks with different field names (as
  `LINK_BEHAVIOR_SETTINGS`): put it on the block. In a type check over a
  union, `F[number]` in a conditional's true branch narrows to the member
  being checked: pass the siblings as a separate type parameter.
- `src/settings-check.ts` (runs in `npm run typecheck`) fails when a prop is
  missing from settings/appOnly, a field type doesn't fit, or choice options
  differ from the prop's union. Read the `never` message: it names
  `Block.prop` and why.
- `settingsToJsonSchema(fields, { notes, words })` is what an agent is told
  a block takes: plain keywords only (no `$ref`, `oneOf`,
  `patternProperties`), `additionalProperties: false`, `forApp` left out.
  Pass `words` (`{ EMBED_LABELS, ... }`) or a `words` field is an object of
  free keys, which strict tool modes refuse. A new setting type needs a
  case in `src/system/json-schema.ts`; `e2e/json-schema.spec.ts` checks
  every block's samples fit.
- Component links (`src/system/component-link.ts`): the public gallery on
  levuche.com writes `<origin>/components/<id>?settings=<base64url JSON>`
  with `componentLink`, and the app's paste-a-link reads it with
  `readComponentLink(text, origins)`. Reading drops settings the block
  lacks, values that don't fit and every picture (even inside list items),
  so a pasted link never brings a stranger's picture. Keep the address
  shape stable: links people already copied must keep working.
- Example pages (`src/system/examples/`): 235 made-up pages (`EXAMPLES`), 15 of them Christmas pages made by hand (`seasonal.ts`, `christmas.ts`; new ones go at the end of a category)
  built from 9 layouts (`layouts.ts`) and 20 themes (`themes.ts`, plus the two Christmas themes, 22 in all) with each
  category's words (`content-a.ts`, `content-b.ts`). levuche.com draws them;
  the app starts a page from one with `exampleTheme` and its own
  `exampleCopy` (`src/lib/example-start.ts`), a copy with the sample words
  and lists kept and only the verified tick dropped (app#1193).
  `exampleStarter`, which keeps only design settings, empties lists, blanks
  required words and drops `verified`, `lat` and `lng`, is still exported
  but the app's new-page flow no longer uses it. A
  brand's slug is its address on levuche.com, so never reorder a category's
  list, and give a renamed brand its old slug in `KEPT_SLUGS`
  (`catalog.ts`). What a category is known for is in `signature.ts`: the
  shop with prices every Shop front has, and one section for its creators
  (a song for music, a newsletter for writers and food, a contact form for
  art). A musician's story and club pages also have a monthly gig with
  tickets, with no date, because a date passes and the card says "Ended",
  and a brand that is a podcast (`PODCASTS`) has a player. Use only
  sections every page gets free there. No example shows the
  tick (website#391). The 2 pages of tiles in each category
  (`tiles.ts`, layout `tiles`) are built after its 20 for that reason, and
  carry `grid`: each block's place on phone, tablet and desktop, in block
  order, for even rows. The app keeps its own copy of nothing: it reads
  `exampleBySlug` from here, so an example added only on levuche.com can't
  be copied in the app (that happened with the first tile examples). Changing a block's settings can break an
  example: the Pages/Example pages story runs `exampleIssues` on all 235,
  `contrastIssues` on every theme and checks starters keep no made-up words.
  An example must read as true as a real page (app#1239, #1240):
  `e2e/examples.spec.ts` checks it. A picture's description comes from
  `pictureAlt(name)` (`pictures.ts`, one line per picture; a new picture
  in levuche.com's `public/examples` needs its line there, and its source in
  `THIRD_PARTY_NOTICES.md`, as anything taken from elsewhere does), never from a
  list beside the picture list, which went out of step. A social card
  whose platform can't link from a handle (Spotify) carries `href`.
  A player plays `SAMPLE_SONG` or `SAMPLE_VIDEO` (`/examples/sample-*`,
  served by levuche.com beside the pictures), never a made-up address. A
  header's badge is a status word (`BADGE` in `layouts.ts`), not a product,
  and a message card's prefilled message is a whole sentence.

## The rules every block follows

1. In `src/organisms/` on `<Block name="<registry-id>">`, taking
   `BlockRootProps`; writes its own `data-block`.
2. Atoms and molecules before new markup. `--site-*` tokens only;
   `rounded-block`, `p-block`, `gap-block-gap`, `min-h-control*` for
   anything tapped.
3. Every visitor word in a `labels` prop; English in
   `src/system/words/en.ts`, same keys in de, es, fr, hi, pt; read with
   `usePageWords(group, labels)`. Words settings get no English default.
   Numbers and dates with `usePageLocale`.
   Words the app draws itself on a creator page (the footer's small print,
   policy link names, Report this page) live here too, under `props`, so
   the app reads them with `usePageWords('props')` and never hard-codes
   English (Levuche/app#10).
4. Links only through `SiteLink` (unsafe hrefs render as text); creator
   text parsed to data (`parseRichText`), never HTML. Headings (`## `,
   `### `) are read only with `{ headings: true }`, which only `PolicyPage`
   uses, so `##` typed in a bio stays as typed. A policy's date is read in
   UTC (`policyDate`) so the server and the browser draw the same day.
   Short text that takes "Highlighted words" (the profile tagline) is
   drawn with `HighlightedText` (`system/highlight.ts`): `**bold**` and
   `*italic*` are read, links are not, and the words match the text's plain
   words, with or without marks. Text with no marks draws as the plain
   string, so pages stay the same. Headings and card titles (C15) use
   `TitleWords` instead, which reads marks only once `highlight` is set
   (see "Highlighted words" below).
   `plainWords` gives the same text without marks for anything that can't
   draw them (a shared link's description).
5. `'use client'` only for state or effects. Client blocks that load
   another site, open a pop-up or play check `usePreviewMode()` and don't.
6. Titles are headings: `h3` by default, `headingAs` in `appOnly`; nested
   titles via `subHeading(level)`. A name that only says whose something
   is (a social card's name or handle) is not a title: it's a `p` and its
   block takes no `headingAs`, since the app makes every
   `headingAs` block an h2 on a live page (ui#296).
7. Nothing loops forever for visitors who ask for less motion: an endless
   animation is `motion-safe:` only. The owner took the pause buttons off
   every moving part (ui#482), so don't add `<MotionToggle>` back. Exactly 3
   endless movers today; adding one means changing that count on purpose.
8. Status lines (live regions) exist in the DOM from the start.
9. Privacy note per entry (`LOADS_NOTHING`, `SERVER_FETCHED`,
   `SENDS_ON_SUBMIT`, or services + cookies + reason). Anything loading
   another site lists the service and takes `consent`; players load only on
   press. A player's button must work with no script (a live levuche.page
   runs none). Since ui#495 a player in `IN_PAGE_PLAYER_ORIGINS` plays in
   place there: until the page hydrates, `PlayFrame` draws the cover as the
   `<summary>` of a `<details data-player="in-place">` and the player as an
   `<object>` inside it, kept `display: none` until the `<details>` is open
   (`hidden group-open/player:block`), because an `<object>` that isn't
   drawn hasn't loaded. Don't draw the `<object>` any earlier, and don't
   swap it for an `<iframe>`, which loads even when hidden. Still give
   `PlayFrame` an `href` to the thing at the other site: it's the link a
   player outside those origins (Twitch) opens with no script, and the
   fallback inside the `<object>` for a browser that can't load it (the
   cover again, with no words, so the edit-in-place test has no unmarked
   text). With no picture the cover says its title and service beside the
   button (`blank`, app#1501): pass it for any new player, without the
   title when that's already above. Give `hrefEdit` (as `'url'`) when that address is the creator's
   own setting, or the edit-in-place test finds the link unmarked. The
   owner chose playing on the page over opening the other site (18 Dec
   2026); what it costs is one more press on play inside the player, since
   an `<object>` takes no allow list, and a press on the cover is no longer
   a link a live page can count by `ping`. A host that
   is only ever a link (like `www.youtube.com/watch`) goes in
   `LINK_ONLY_HOSTS` in `e2e/privacy.spec.ts`; a setting that shows only
   once the page runs (a consent cover's `consentLabels`) goes in
   `BROWSER_ONLY` with the story that tests it. A YouTube section's
   `video` is a video (`youtubeId`) or a playlist (`youtubePlaylistId`,
   app#12): check both wherever one is checked, and remember a playlist
   has no YouTube picture, `start` or Short shape. A player that must be told
   the page's host (Twitch's `parent`) sets `Embed.host`; `PlayFrame` fills
   it in on the press (`hostedSrc`), so it never loads with `autoLoad` and
   never plays in a sheet with no script: keep its origin out of
   `IN_PAGE_PLAYER_ORIGINS` (`e2e/player-sheet.spec.ts` checks that). X and
   Threads posts (like Instagram's) use each site's own `/embed` page,
   which their script-based embed codes frame; neither site documents it,
   so if one stops drawing, check that address first.
   Amazon Music (ui#498) plays from the country site its link is on
   (`AMAZON_MUSIC_HOSTS`, twelve of them, each its own origin in
   `IN_PAGE_PLAYER_ORIGINS`), at `/embed/<id>/` with the id alone: the
   address shape was read from pages that embed Amazon's own code, and
   nobody had seen it in a Levuche page when it was added, so look at it
   on dev before trusting its shape (`tall` for a song too, since Amazon's
   code asks for 250 px for a song and 550 px for a list). A new country
   site is one line in `AMAZON_MUSIC_HOSTS` and one in
   `IN_PAGE_PLAYER_ORIGINS`; `e2e/embeds.spec.ts` fails if they differ.
   The player stories (Media `Playlist`, Embeds `PodcastAndTwitch` and
   `XAndThreadsPosts`) use real public items from the services' own
   accounts, so pressing play in the Storybook preview shows the real
   player; a made-up id only shows the service's "not found". The string
   tests in `e2e/` keep made-up ids. A YouTube embed opened on its own
   (not framed) shows Error 153, because it needs the page as referrer:
   test it framed, in the preview.
10. Accessibility note per entry, matching behaviour. A tile drawn as
    one link shows the facts a visitor came for as words (a map tile its
    address and hours, ui#300), and its link reads them: no `aria-label`
    that hides them, an `sr-only` lead such as "Get directions to" in its
    place. A square tile with words takes `overflow-clip min-h-fit` so it
    grows to fit them instead of cutting them (`e2e/map-tile.spec.ts`).
11. Blocks never fetch: live data comes in as `LiveProps` from the app.
12. A blank field takes no space (owner, 30 Nov 2026). Show an optional
    field's element only when `filled(value)` (`src/system/filled.ts`: not
    nothing, `''` or only spaces), never with a bare `value ?`. No picture
    means no empty tile (initials or an icon only where that's the block's
    look, listed in `PICTURE_STAND_INS`). A block with nothing to show
    returns `null` (SocialIcons, EventList). `SiteGrid` has no row gap:
    each block's `mb-4` spaces the rows, because a row gap is added for
    every row a block spans and leaves space under it. `e2e/empty-fields.spec.ts`
    renders every block with each optional field blank and fails on any
    extra element. `SiteGrid` rows are `auto`: `BLOCK_SIZES` heights guide
    an editor and never stretch a block on the page.
13. Tracking: `data-action` on presses that matter (on the **form** for a
    submit), names `^[a-z][a-z0-9_]{0,39}$`, no personal data.
14. Selling: `sell` is an `ItemSell` only (`CREATOR_SELLS`, product
    settings `sells: ['item']`); plans and credit packs are Levuche's own
    and refused (`cleanItemSell`). No SDK, Stripe or keys in ui. The press
    is `SellButton`/`BuyLink`: a plain `<a>` to `buyHref` (a same-site
    path from the app, `appOnly`), never a button, never `data-sell` on
    the page. Closed states (`sold_out`, `unavailable`,
    `not_taking_orders`, or no `buyHref`) are words, not a link. A block
    that sells products from a list sets `buyPages: 'each'` in the
    registry (each product's own `/buy/<section>/<product>`, `buyPath`);
    `e2e/sell.spec.ts` fails when it's missing. A section that posts a
    sale itself never goes on a creator's page: flag it `appPagesOnly`
    with the reason. The order page shows only what the app writes: a
    state, answers, a note, the rest to pay (a POST form to a same-site
    path, never a payment link) and parcels; no status, amount or place
    is worked out in ui (`src/molecules/order-details.tsx`). A free product is the same link with
    `action="claim"` (Get it free, `LeadMagnet`), landing on
    `BuySummary` `mode: 'claim'`, then `OrderSummary` `check-email`;
    a block that has a form for when no product is set keeps it, and
    `e2e/every-setting` and `e2e/parts` draw it both ways. Price
    settings beside a product get `fromProduct: '<product field>'` and the
    block passes `locked` to `Price`, so edit mode marks them as the
    product (`setting`), not text. A count or length the product
    sets (a course's `lessons` and `duration`, ui#201; a booking's
    `duration`, ui#193) takes `fromProduct` too (`NumberSetting` has it)
    and is marked `editable('sell', 'setting')` while the product is set.
    A block that sells only some kinds of product (a booking card sells
    bookings) spreads `sellSettingsFor(['booking'], help)` instead of
    `SELL_SETTINGS`: the product setting gets `itemKinds` (from
    `ITEM_KINDS`), which the app's picker and server check filter by
    (ui#193). Data only the app knows (a
    course's `outline`) is an `appOnly` prop with a cleaner in `system/`
    (`cleanCourseOutline`) and a sample in `APP_DATA`, never a setting. No fee or price is worked out in ui:
    `SaleSplit` shows kit's `feeSplit` output. The one sum ui does is the
    saving beside an old price: `src/system/saving.ts` (`savingLine`,
    `priceSaving`, `percentSaving`). Facts a product sets other than a
    price (a booking's length, an event's title, times, zone, place and
    `online`) carry `fromProduct` too, on text, dateTime and toggle
    settings, and the block marks them `editable('sell', 'setting')` while
    the product is set. A card for something with limited seats (the event
    card) leaves sold out to the buy page: with a product its Sold out
    toggle is hidden (`when.blank`) and ignored, and a published `sold_out`
    keeps the link, since a cached page can't know (ui#196);
    every-setting.spec lists that state as one that looks like idle. A block showing an old price passes
    `saveLabel` to `Price` and never words the saving itself. The label is
    a template (`{amount}`, `{percent}`); left out it's the page's
    "Save {amount}", and words with neither show as written, so labels
    already saved keep their look (B3, 5 Dec 2026: an agent read the old
    help as "Save" being added and sent `$132`). Amounts a block links to
    (a tip jar's) are minor units of the product's currency code, read
    with `minorDigits` (ISO 4217, not Intl's count, which shows IDR with
    none) and written with `minorAmount`; never a typed currency sign. A
    form a creator's page can't run is split out (`TipJarForm`) and the
    block draws links (ui#191).
15. Forms: `status` idle/sending/sent/error, disabled button with spinner
    while sending, result announced. A required question carries
    `required` and shows `RequiredMark` (a real space before "Required",
    ui#297). Text boxes are `SiteInput`/`SiteTextarea`, whose edge is
    `--site-field-border` (3:1 against the box), never the card border. The box only bots fill is
    `<SpamTrap />` (ui#294): an `inert`, `aria-hidden` wrapper, off screen
    and never `hidden` (bots skip hidden fields), so no screen reader or
    keyboard meets it; never draw a bare trap input (`e2e/spam-trap.spec.ts`).
    A button says what it does, never a bare "Send" or "Sign up" (ui#298):
    a default names what goes ("Send message", "Send answers"), and a
    button that opens a pop-up reads with the section's title in an
    `sr-only` span after its words ("Sign up: The Friday letter"), so the
    seen words still start its name (`e2e/button-words.spec.ts`).
16. Mark every creator-set visible part with `editable(path, kind)`.
17. Survive bad settings: empty lists, unreadable dates, unknown time
    zones, NaN, broken emoji.
18. Register it: `BLOCKS`, `src/index.ts`, `gallery/gallery.tsx`,
    `stories/<Block>.stories.tsx` with a play function and the sample page,
    `e2e/blocks.spec.ts`, its labels group in `e2e/words.spec.ts`, README
    "What's in it", CHANGELOG under Unreleased.
19. Finish the trail (owner, 7 Dec 2026: nobody should have to ask). The
    shared skill `levuche-new-section` lists what a section, component or
    setting needs after this repo: the ui release, the app's editor list,
    names, no-script check, agent catalog and help guide, levuche.com's
    gallery, guide entry, component doc and share picture, and the live
    check. Do this repo's steps in the same pull request and list the rest
    in it with their issues. `e2e/block-checklist.spec.ts` fails for a
    block with no story or no README mention; the PR template has a line
    for the whole list.

Highlighted words (C15, 6 Dec 2026): the tagline's `highlight` ("Words to
set apart") as one shared block setting, `HIGHLIGHT_SETTING`, spread after
`title` in section-heading and the cards (action, featured link, link,
booking, membership, course, event, lead magnet, newsletter, collection,
form and contact form), and `TEXT_HIGHLIGHT_SETTING` after text-block's
`text`. A title is drawn with `<TitleWords text={title} highlight={highlight} />`
inside its edit-marked element: with no `highlight` it's the string as
typed (marks not read, so a title with `*` keeps its HTML byte for byte);
with one it's `HighlightedText` with `text-inherit`, so the words keep the
title's colour (light ink on an accent card, a heading's `titleColor`). A
text block passes `highlight` to `RichText`, which runs
`markRichBlocks`: the first line (paragraph line, list item, heading) whose
plain words hold them gets a `mark` node, wholly-inside siblings grouped in
one mark, a partly-inside bold or link opened rather than cut. Words split
over two lines set nothing apart. Samples: `NAMED.highlight` is `Sample`
(in every "Sample title 1"); creator-header and text-block have their own in
`BLOCK_SAMPLES`. edit.spec's `NOT_IN_PLACE` lists every block's
`highlight`, typed with its title. To give another section it, spread the
setting after its title, take `highlight?: string`, draw the title with
`TitleWords` and add its id to the list in `e2e/highlight.spec.ts`. Story
`System/Highlighted words`.

Icons and markers (C16, 6 Dec 2026, `src/system/link-marker.ts`): a link's
far end is `LINK_MARKER_SETTING` (`marker`: arrow, external ↗, auto = ↗ for
an http(s) address else the arrow, none), resolved by `linkMarker(marker,
href, fallback)` where `fallback` is what the block drew before (link card:
its `arrow` toggle; list rows and featured link: nothing). Rows pass the
result as LinkTile `trailing` (`'arrow' | 'external'`), drawn by
`LinkMarkerView`: the arrow keeps its old markup byte for byte; ↗ carries
`data-link-marker="external"` and sr-only words from the `linkMarker` words
group ("(another site)"), so it isn't told by its look alone. A list row's
own `trailing` (a price, "arrow", "external") wins over the list's
`marker`. Icon tiles: `ICON_COLOUR_SETTING` (`iconColor`) on link-list and
its items, the card media group's `color` (icon type), and creator-header
`verifiedColor`, all painted by `iconTileStyle` / `verifiedTickStyle`
(`surfacePaint` with `needed: CONTROL_CONTRAST`, since an icon holds no
words; the tick stays white from 2.5:1). An unsafe or blank colour gives no
style, so the tile draws as before. List items also take `emoji`, drawn in
the row's icon tile over the app's `icon` (the app gives every row one from
its address) when there's no picture.
Story `System/Link markers`; tests `e2e/link-marker.spec.ts`.

The tick (creator-header and social-card `verified`) is a plain mark the
creator switches on; Levuche checks nothing (#295). Never call it
"Verified" in a label, a help line or a screen-reader name: it's "Tick
beside the name", drawn `aria-hidden` with `data-tick`, and named only by
the creator's own `verifiedLabel` on the header. Keep the stored keys.
Beside the name it's drawn in `data-name-tick`, in room kept after the
name's last word, so it stays there when the name wraps (ui#560). As a
flex item of its own it fell to the start of the next line.

Header details (#314, `src/system/header-style.ts`): creator-header's
`headerStyle` group. The ring and gap are two box-shadows on the avatar,
and the margin that keeps their room clear goes on the photo's box
(`data-photo-ring`), not the avatar, so the box stays the photo's size and
the tick or a live status pinned to it still sits on the photo. With
`tickPlace: 'photo'` the tick leaves the heading (so the heading's name is
the creator's name alone) and is drawn in that box
(`data-tick-on-photo`, 4% in on a round photo). Exact name size and
spacing are inline styles over the size choice's classes. A header without
it renders byte for byte as before (`e2e/header-style.spec.ts`).

Page states (C14, 6 Dec 2026, `src/system/page-state.ts`): a look setting
`showWhen` `{ state, show: after|before }`, like `overlay`: the block only
writes `data-show-when` and the page drawer leaves it out
(`shownBlocks(blocks, states)`). Triggers are plain same-site links
(`?state=name` on, `?state=-name` off, `stateLink`), so no new link setting,
and a form's `setsState` (SERVER_ONLY in every-setting.spec.ts, as `next`).
State names are ASCII only (`stateName`), because the app keeps them in a
cookie (`STATE_COOKIE`, dot-joined, `MAX_PAGE_STATES`) and in its cache key;
`pageStates(blocks)` lists the ones a page uses so the app ignores the rest.
Tests: e2e/page-state.spec.ts; story System/Page states.

## Look and size

A global attribute rule in `tokens.css` must never match a bare attribute
an app might use for its own markup: pair it with a second attribute only
ui writes, or scope it inside `[data-site]`. `[data-place]` placed the
app's Arrange tiles absolutely (#267); its rules now need
`data-place-overlap` too, which `placementProps` always writes.

Row style (#313, `src/system/row-style.ts`): a block setting
`ROW_STYLE_SETTING` (`rowStyle`) on link-list and link-card, written like
the button style: CSS variables plus words in `data-row-style`, applied by
tokens.css to `[data-variant='row']:not(ul)` (the list's `<ul>` carries
`data-variant` too), `[data-row-tile]` (the icon tile) and the round arrow, found by place
(`> .rounded-full[aria-hidden]:last-child`), since link-marker.spec.ts
keeps the arrow's HTML byte for byte. The icon colour goes on the tile's `svg`,
since `iconTileStyle` writes the tile's own `color` inline; with the list's
`iconColor`, `rowStyleProps` moves it to 3:1 with `readableOn`
(contrast.ts). Borders under 2 px draw on whole device pixels in Chrome,
so tests accept 1px for 1.5 (`e2e/row-style.spec.ts`).

Shadows, glass and edges on rows and buttons (ui#365, ui#366,
`src/system/fill-effects.ts`): one set of fields both styles spread in
(`fillEffectFields('row' | 'button')`), written as `--row-…` or
`--button-…` variables and words. Things that bit while building it:

- A shaped edge can't be a mask on the row: a mask cuts the row's own
  shadow and focus ring. So the row's fill is drawn again on its `::before`
  (`background: inherit`, masked), and the row's own background is kept to
  its words with `background-clip: text`, where the opaque words cover it.
  The line and the shadow are `drop-shadow`s on the row, so they follow the
  shape. Never put them on the masked `::before`: CSS applies a mask after a
  filter, so it cuts off all that's outside the shape (ui#560, they were
  invisible). A test that reads the `filter` value doesn't see that; the ones
  in `e2e/fill-effects.spec.ts` count the drawn pixels. `::before` is free
  on rows and site buttons; keep it so (a stretched link uses `::after`).
- A see-through or frosted fill writes `edge-glass` and keeps its line and
  shadow on the `::before`, faint and inside the shape: on the row, a
  `drop-shadow` would outline the words through the fill, and a `filter`
  makes the row a backdrop root, so the frost would stop seeing the page.
  A transparent outline button casts none: the edge applies to
  `.bg-site-button` only.
- `opacity` under 1 on a row makes it a backdrop root, so a frosted
  `::before` would stop seeing the page on hover: with an edge and frost,
  the hover dims `::before`, not the row.
- `filter: var(--edge-line,) var(--edge-shadow,)` is none when both are
  empty (an empty filter is invalid, so it falls back to `none`).
- The shapes are fixed SVG tiles in `tokens.css`, sized by
  `--edge-depth × --edge-ratio`; never draw one with a random value.

A Link card is a named container (`@container/link-card`): under 20rem a
wide preview picture or its own media takes a line above the words
(`NARROW_WRAP`, `NARROW_ABOVE` in link-tile.tsx), so the words never get a
few letters a line (#268, `e2e/link-card-narrow.spec.ts`). Name a
container when a row's classes must only answer to one block.

The same 20rem rule holds for any block that puts a button beside words:
under 20rem of room the button goes under them (Discount code: root is the
`@container`, `@[20rem]:flex-row`), so a 320 px phone never leaves the
words a word a line (ui#429, `e2e/discount-code-layout.spec.ts`). A block
whose button is `hidden` until hydrated still stacks; the words just keep
the whole width with no script.

Every block's base rule in `tokens.css` is `overflow-wrap: break-word`, not
`anywhere`: `anywhere` split short words ("Instagra / m") in a two-up card on
a phone and let a grid shrink an item below one word (app#1180,
`e2e/words-whole.spec.ts`). Put `[overflow-wrap:anywhere]` only on an
element that holds one long unbroken string, such as an address or email.

A button beside a price, never words, goes in a `flex-wrap` row (Featured
product, Offers, Store): in a narrow card it drops under the price. With
no wrap the price keeps its width and the button is squeezed to its
narrowest: "I'll take it" broke one letter a line, or with whole words a
word a line (app#1039, the `NarrowCard` story in `Selling.stories.tsx`).

Words beside a price in a row (Product in a list, ui#514) share a
`flex-wrap` line with it, the words' column `flex-[1_1_8rem] min-w-0`: when
the price doesn't fit beside 8rem of words it goes under them. A
`min-w-0 flex-1` column (basis 0) beside a price that can't shrink got the
leftovers, a few pixels, and broke a letter a line. Its Buy button goes
under the row below 12rem the same way (`flex-[1_1_12rem] min-w-0`): a
`min-w-48` row spilled out of a narrow card with large padding. `Price` keeps an amount
on one line (`whitespace-nowrap`), but a price written in words (two words
of two letters or more, as the app's "Pay what you want, from $1") wraps
between them and carries `data-price-words`; kept whole it held its row's
width and was cut. Amounts draw byte for byte as before
(`e2e/card-price.spec.ts`). Tests `e2e/pack-layout.spec.ts`; stories
Selling `LongPriceSmallPhone` and `LongPricePhone`.

`SiteGrid` grows every block to its row on purpose (cards side by side line
up), except a Featured product, which keeps its own height on a page whose
rows fit their content (`flex-grow: 0` in `tokens.css`, ui#514): grown, it
left a big empty box under its price and button. On a page of tiles (even
rows) it still fills its tile. Another block that should keep its height
gets the same rule by its `data-block`, not a change to `*:grow`. Story
Selling `FeaturedBesideTallSection`.

A Link card row with no picture or icon has `min-h-control`, not
`min-h-14`: 56 px left a band under one line of words (#301). Never set
`min-height: 0` on a card to remove space: the line box is shorter than
the letters and clips them. Rows with a mark or own media keep `min-h-14`
(`e2e/text-card-height.spec.ts`).

Look props write data attributes: `data-block-size` sm/md/lg (pad, gap,
title, text), `data-radius`, `data-tone` (surface, muted, inset, accent,
band, notice, outline, plain), `data-hover`, `data-cards`, `data-entrance`
on the page. The page entrance (C12, `SiteTheme.entrance`) animates the
children of `SitePage` (`data-site-page`) and `SiteGrid`'s
`[data-grid-block]`, fill `backwards` only (a fill that stays on `translate`
would hold fixed and sticky parts and make a stacking context), skipping a
section that has its own `data-motion` or is a `data-effect` block itself.
Stagger is `:nth-child` delays up to the ninth; keep the whole under 1.5s.
`CreatorFooter` (C13) keeps its old one-row markup byte for byte unless it
has `menu`, `copyright` or `credits` (`hasFooterContent` after
`cleanFooter`); only then is it a column laid out by the look's `align`. It
has no `align` prop of its own: BlockLook already owns `align`, and a prop of
the same name narrows it to nothing (settings-check fails). The site-wide
layout is `FooterContent.layout` (`FOOTER_LAYOUT_SETTING`), which the app
turns into `align="center"`.
Controls `min-h-control` 44/48, `-md` 48/52, `-lg` 52/56 (same names as
kit; change both). `src/system/cn.ts` must know every custom utility.
Theme: `SiteTheme`, `isSafeColor`, `contrastIssues`, `fixContrast`; looks
`SITE_LOOKS`; languages en, hi, es, de, fr, pt; RTL via logical start/end.
Page-wide section defaults (ui#323, `SiteTheme.sectionDefaults`,
`src/system/section-defaults.ts`): shadow, surface, buttonStyle and badge
reach every block through the page settings (`usePage`), laid in by
`withSectionDefaults` in `<Block>` and `withBadgeLook` in `<SectionBadge>`.
A block built on `<Block>` gets them free; never read them in a block.

Light, dark or the device (`SiteTheme.scheme`, `SITE_SCHEMES`): `auto`
draws `data-site="auto"`; `colors` are the light version's and `darkColors`
the dark's. `siteThemeStyle` writes them as `--site-light-*` and
`--site-dark-*` (never `--site-*`, which inline would beat the media query),
and tokens.css picks one under `prefers-color-scheme`, falling back to the
scheme's own colours (e2e/contrast.spec.ts keeps those in step). Never
style a block on `[data-site='dark']`: an auto page in dark is
`data-site="auto"`; read the `--site-*` variables instead. `schemeTheme(theme,
'light' | 'dark')` gives one version; `CreatorTheme scheme="dark"` on an auto
theme draws that version alone (an editor's preview). Every check
(`contrastIssues`, `backgroundIssues`, `pageBackgroundIssues`,
`nameColorIssue`) looks at both versions and marks dark ones `inDark` and
"in dark mode"; `fixContrast` fixes each version's colours, the background
fixes go light then dark. Each look has `versions: { light, dark }`, and
`lookTheme(name, scheme)` builds it in any scheme; e2e/looks.spec.ts checks
every version passes. Index `SCHEME_COLORS` with `scheme === 'dark' ?
'dark' : 'light'`, never `scheme` itself. The gallery's `panel-auto` and
e2e/scheme.spec.ts check the switch in a real browser
(`page.emulateMedia({ colorScheme })`); there's no browser locally. The
gallery's built CSS writes `#ffffff` as `#fff`, so a browser test reads a
token from tokens.css as the colour drawn (`backgroundColor`), not as text.
Grid: `SiteGrid` 10 columns, tablet ≥48rem, desktop ≥64rem measured on the
page (`GRID_BREAKPOINTS`). One set of widths for the whole page (app#1189):
the grid, item counts and Hide on all switch at 48 and 64rem on the nearest
`site-screen` container, which is `SiteGrid` (`@container/site-screen`) or
the page frame `[data-site]`. Hide on is a container class
(`@max-3xl/site-screen:hidden` and so on), never `md:`/`lg:`, so it follows
the editor's preview; `e2e/screen-widths.spec.ts` keeps the three in step. A kind's smallest width (`BLOCK_SIZES`) is 3 columns on a desktop and
7 on a phone for cards, text and media; a section that reads smaller says
so with `grid: { minWidth: 9 }` in the registry (2 columns on a desktop, 5
on a phone; social-card, site-image, text-block so far, ui#248), and an app
passes `blockGridSize(type)` as `size` to `SiteGrid` and to `limitsFor`.
`defaultLayout` puts a profile and one or two `link` blocks (social icons
are kind `link`) in one centred column on a tablet and a desktop (ui#303);
a third link, or any other kind, brings the two columns back. A saved
arrangement is never changed by it.
Before adding `grid` to a section, look at it 5 phone columns wide (about
10rem): whole words, a 44 px button. Beside a profile (3 columns at least)
7 are left, so three small tiles, not four. `fitLayout` wraps a row whose
blocks had to grow (ui#249); a "row" there is blocks saved at one `y` and
one `h`, so the tall profile beside a row of tiles isn't part of it.
Filling a tile (ui#250): `SiteGrid` grows each block's root (`*:grow`),
but what's inside keeps its own height. To make a picture fill, give it
`flex-auto min-h-0` in a `flex flex-col` parent and keep its `aspect-*`
class: the ratio is where it starts (so alone in a row it keeps its shape)
and flex-grow takes the room a taller neighbour makes. `SiteImage fill`
does this; in its over-caption grid the cell stretches by itself.
Tile shapes (ui#254): grid rows are auto, so a tile's height is its own.
To line a wide or tall tile up with square ones, count the gap (1rem,
`GRID_GAP`) from the container's width, not an `aspect-*` ratio: wide is
`min-h-[calc((100cqw-1rem)/2)]`, tall `min-h-[calc(200cqw+1rem)]`
(`LogoTile shape`, whose root is the `@container`). A 2:1 ratio is half a
gap too tall and the row no longer ends level. A registry `grid` can also
lift a kind's `maxWidth`/`maxHeight` (logo-tile: 40rem).
Even rows (ui#251): `SiteGrid rows="even"` sets
`grid-auto-rows: minmax(U * (100cqw + 1rem) / 30, auto)`, U being a small
tile's columns (2 on a computer, 5 below), so 3 rows less the block's 1rem
bottom margin are exactly a small tile's width. It is `minmax(..., auto)`
on purpose: a row grows before anything is cut. A block that should fill
an even tile differently can read the grid with Tailwind's
`in-data-[rows=even]:` (the social card's pictures do); write every such
class out in full, Tailwind can't see a built string. Story `Pages/Grid
page/A page of tiles` measures every shape: run it after touching the grid
or any tile.
A section that is only small in one form (ui#253, MapCard `form: 'tile'`)
says so with `gridWhen` in the registry, not `grid`, or its full card could
be squeezed to 2 columns; `blockGridSize(id, settings)` reads it. Don't
name a prop `size`: every block already takes the look prop `size`, and
TypeScript turns the clash into `never`. The same goes for a new look
prop: `items` broke FAQ and collection, so the list entrance is
`itemEntrance` (ui#317); grep the blocks' props before naming one. A compact form that is one link
needs its own word for the link's name with the visible label inside it
(`directionsTo`: "Get directions to {place}").
SocialCard `pictures` (ui#252): the creator's own, up to four, on `2x1`
(beside the name) and `2x2` (where posts go). Posts from the platform win.
A list item's prop that isn't optional in the type (`src`) must be
`required` in its setting, or settings-check fails with "the block needs
it, so it's required".

Even rows have their own smallest heights (ui#281): `BLOCK_SIZES` is in rem
and `rowsFor` counts 3rem rows, but an even row on a tablet is about 6.5rem,
so a 7rem card was held at two rows, half empty. `limitsFor`, `fitLayout`
and `pageLayouts` take `rows`; with `'even'` the smallest height is
`evenRowsFor(height, screen)`, never more than before. Only the smallest
changes: the largest stays in 3rem rows, or a square tile (3 even rows)
would break its kind's largest. An app passes the page's `rows` to all
three wherever it passes it to `SiteGrid`. `SiteGrid` passes its own
`rows` to `pageLayouts` (forgotten in 0.20.0: saved one-row cards were
still drawn two rows tall); a test in `e2e/grid-block-ids.spec.ts` holds it.

Tiles that fill (ui#273 to #278, found on a page with every section as
tiles): on even rows a tile is often taller than its block, so
`tokens.css` centres a block's content in its tile
(`[data-site-grid][data-rows='even'] [data-grid-block] [data-block]`). A
part that should take the free room is marked, never sized by hand:
`lv-tile-fill` on the box (it becomes a growing flex column) and
`lv-tile-grow` on the picture or cover (`flex: 1 0 auto`, so its ratio is
where it starts). The profile's picture grows through `data-profile-stack`
and `data-avatar` (`--avatar-size` is its smallest). A QR code grows the
same way through `data-qr-box` and `--qr-size`: a square thing that must
stay square needs a box with `container-type: inline-size` and
`max-height: min(cap, 100cqw)` on the thing, and the box needs
`width: 100%` and no auto margins, or its width is 0 and so is `100cqw`
(the code stayed at its smallest until then). A social card's own
pictures fill the room under the name for any count (`fills` in
`OwnPictures`): four go two by two, fewer stay in one row. When you add a block
with a picture, a cover or one big thing, mark it the same way and add it
to the story "Short content sits in the middle" in
`stories/GridBento.stories.tsx`. Don't give a tile `container-type: size`:
rows must still grow so nothing is cut off. A tile's corner arrow
(`data-arrow-badge`) gives way to a badge or status pinned top end (a
`:has()` rule in `tokens.css`): don't pin anything else in that corner.
`SiteGrid` writes blocks in the phone arrangement's order, with
`reading-flow: grid-rows`; a test that reads block order must give a phone
layout or expect the order of `blocks`. A block with its own surface that
is itself one tile (LogoTile) draws the surface edge to edge with its link
`plain`, or it reads as a frame. A `longText` setting promises rich text
to creators and agents: draw it with `RichText`, never as `{text}`.

Page background (`SiteTheme.background`, `src/system/background.ts`): a
`glow` (corner, accent/band/link, strength ≤40) or any block background,
drawn on the `data-site` element by `data-page-background` /
`data-page-pattern` and `--page-*` variables, never `--block-*`, so blocks
inside don't inherit it. Plain blocks show it; cards keep their fill. A
picture is `background-attachment: fixed` except on touch. Check words on
it with `pageBackgroundIssues` / `fixPageBackground` (plain-tone text, as
`backgroundIssues`; a glow at its strongest point). Stories:
`System/Page backgrounds`. A gradient's `strength` (10–100, 100 if left
out, so `cleanBackground` always returns it) mixes each stop into the fill
(`--block-fill`, or `--site-bg` for the page) with `color-mix`; the checks
mix the same way and suggest the strongest one that reads, so
`fixBackground` / `fixPageBackground` soften a gradient through the accent
rather than leave it unreadable.

Layered backgrounds (C10, 6 Dec 2026): `{ type: 'layers', layers }` is one
more kind of `BlockBackground`, so the page (`SiteTheme.background`) and any
section take it. `layersCss` in background.ts builds whole CSS lists
(`--block-layers`, `-size`, `-position`, `-repeat`; the page adds
`-attachment`) from theme vars, isSafeColor colours, numbers and
`cssImageUrl`; tokens.css only reads them on `[data-background='layers']` /
`[data-page-background='layers']`. Stars can't be a background layer (they
need a mask), so a stars layer sets `data-pattern='stars'` /
`data-page-pattern='stars'` and the stars rules draw it in `::before`, over
the other layers: keep at most one. A glow's start or end corner is
`var(--layer-start|end)`, swapped under `:dir(rtl)`. A page picture layer's
attachment is `var(--page-picture-attach)`, fixed except on touch. Setting
field names are shared across layer kinds (one `strength` for glow and
gradient, help says each range; one `color` for glow and pattern) because a
list item's names must be unique. The contrast check walks layers back to
front keeping every colour they can make (each glow or pattern doubles the
set), and the fix scales every layer by the same twentieth step. Story
`System/Layered backgrounds`, tests e2e/layers.spec.ts.

Grain, drift and video backgrounds (ui#368, ui#321, ui#367, 13 Dec 2026):
grain is a pattern drawn by `grainImage` (feTurbulence, dark and light
specks, `%` written `%25`), and grain or a drift sets `data-background-list`
so tokens.css draws the `--*-layers*` list for a plain pattern or glow too.
A drift writes `--*-drift-to` (each layer's position plus `DRIFT_DISTANCE`
by speed, start/end times `--drift-sign`, -1 under `:dir(rtl)`); on a block
it plays on a `[data-background-drift-layer]` span (z -2, under the stars'
`::before`), on the page on `[data-site]` itself. A `video` is drawn as
`data-background='image'` (its still) plus `data-background-video`, with the
clip in `[data-background-video-layer]` written as an HTML string so the
server's HTML carries `muted`, its `<source>` only for
`prefers-reduced-motion: no-preference`. Anything that moves only moves
beside a direct-child `[data-background-pause]` (`BackgroundPause`, in the
system layer; an empty hidden marker with no button since ui#482), which
Block and CreatorTheme add from `backgroundMotion`. Its script also stops the
clips in its scope on `visibilitychange` to hidden, marking those it stopped
(`data-hidden-pause`) so only they play again when the tab is back; with a
page and a section marker both over one clip, the first handler marks it and
the second sees it paused. Keep lines, rings and stars out
of `DRIFT_PATTERNS`. Story `System/Moving backgrounds`, tests
e2e/background-motion.spec.ts.

Typography (C11, 6 Dec 2026, `src/system/typography.ts`): `SiteTheme`
takes `headingFont`, `textSize` and `fonts`; `BlockLook` takes
`headingFont`. Headings get `font-family: var(--site-heading-font,
inherit)` on `[data-site] :is(h1…h6)` in `@layer base`, so a theme without
it inherits as before and a font class on a heading still wins. Only real
headings: a link card's title is a `span` and keeps the page font. A block
with only its own `font` writes `--site-heading-font` with that font too,
or the page's heading font would beat it. Text size is `data-text-size` on
the theme root: it sets `--site-title-scale` / `--site-text-scale` (the
`--block-title` / `--block-text` presets multiply by them, `1` by default)
and Tailwind's `--text-*` variables, which its `text-sm` and the rest read;
an arbitrary `text-[13px]` doesn't scale. Compact leaves `xs` and `sm`
alone. Uploaded fonts are `@font-face` rules `<CreatorTheme>` writes in a
`<style data-site-fonts="">` (only when there are faces), built only from
`cleanFontFaces` output: family `isSafeFontFamily`, src a plain https
address or `/path` with a font ending (or a `format`), no query. The app
serves the files and sets `font-src`. `SITE_FONTS` are device font stacks
(modernfontstacks.com); its first five match the looks' strings, so keep
them in step. Story `System/Typography`, tests e2e/typography.spec.ts and
the gallery's "type" group.

Font references and the free catalogue (ui#463, `typography.ts` and
`src/system/font-catalogue.ts`): a font is named `heading`, `text`,
`d:<SITE_FONTS id>`, `g:<catalogue id>` or `u:<upload id>`; a bare device
id (text styles before references) still means `d:`. `resolveFont` gives
the CSS list, or a pre-reference free-text list as it is when `isSafeFont`;
anything else is `undefined` so the words keep the font around them. Theme
font fields without an `x:` prefix are read exactly as before (even
`plain`), with one only `d:` and `g:` count. `font-catalogue-data.ts` is
the app's build output (Levuche/app scripts/fonts) as a TS module, not
JSON, because Node's test loader refuses a JSON import without an import
attribute: copy it with `npm run fonts:catalogue`, never edit it.
`catalogueFontFaceCss` builds rules only from catalogue data (file and
unicode-range checked by pattern, origin a plain https origin), one per
file, so unicode-range keeps Devanagari files off Latin-only pages. A
Japanese family is about 120 files, one per slice of letters
(Levuche/app#1153), each its own rule; preloads still pick the Latin file.
`textScripts` tells `japanese` (kana), `han` (Chinese characters, which a
Japanese font covers in `missingScripts`) and `korean` apart. Right to left
(ui#471): `<CreatorTheme>` adds `dir="rtl"` only when `languageDirection`
says so, and `<RichText>` adds `dir="auto"` only to a block with Arabic or
Hebrew letters, so other pages keep their exact markup (the app's old-pages
test). Give a title, question or name that sits with `<RichText>` the same,
`{...autoDir(words)}` (`src/system/language.ts`, app#1505), or the two start
from different sides on an English page; never style `[data-part]` in
`tokens.css` for it (`parts.spec.ts` refuses). Layout already uses logical classes (`ps-`, `start-`, `rtl:`); keep
it that way. Width and features (ui#472): `width`, `numbers`,
`smallCaps` and `ligatures` in `TextStyle` draw `font-stretch` and
`font-variant-*` (`textFeatureCss` for the type scale, `--ts-<part>-width`
and friends for sections; regenerate tokens.css with
`sectionTextStyleRules()`); their fields have a `when` on `family` listing
the free fonts that have the axis or feature (`catalogueChoicesWith`), and a
face's `stretch` becomes `font-stretch` in its rule. Weight
snaps with `catalogueWeight` (heavier on a tie); no italic face means no
`font-style`, so nothing is slanted by the browser. At most 20 catalogue
families a page. Story `System/Font references`, tests
e2e/font-catalogue.spec.ts.

Fallback sizing (Levuche/app#1139): each family's `fallback` (local Arial,
Times New Roman or Courier New by category; size-adjust and the three
overrides in percent) comes from the app's `build.py` (`--measure` adds it
without cutting files), measured from the regular face against widths of
Liberation Sans, Serif and Mono, which match those three. The
`"<Family> Fallback"` rule is written only when every number passes a range
check and `local` is one of the three; `resolveFont` names it right after
the family only then, so an unmeasured family keeps the old stack.
`catalogueFontPreloads` picks the upright latin face nearest 400 per `g:`
value, deduped, at most two; the app adds them after any uploaded ones.

A section's own space (#309, `src/system/space.ts`): the `space` look
key (`{ top, bottom }`, px 0 to 96) writes `data-space-top/-bottom` and
`--block-space-top/-bottom` in rem. tokens.css, in `[data-site-page]` only,
sets a margin of the difference from `--page-gap` (which follows the
`gap-4/6/8` class and the theme's sectionGap), so the side's space replaces
the gap; first/last child take the space as it is; a lower neighbour's top
beats an upper one's bottom (`:has(+ …)`). Keep the general rule's `:not()`
inside `:where()`, or its specificity beats the first-child and neighbour
rules. Grid pages ignore it. Tests `e2e/section-space.spec.ts`, story
`System/Sizing › Section space`. A hidden section (hideOn, showWhen) still
counts as first/last child.

Catch the eye (#319, `src/system/attention.ts`): the `attention` look key
(`{ effect, plays }`) writes `data-attention` and `--attention-plays`, and
drops `data-effect` on that section. Wiggle animates `rotate` on the
section (so it's left out of the page entrance like `[data-effect]`, and
combines with its own `data-motion`); shine is a `::before` moved by
transform in a card that clips (`overflow: clip` in the base layer), an
opacity glint where a badge or status sits across the edge, and a stars
twinkle on the stars pattern (that pattern owns `::before`). Keep delay plus
plays × duration under 5s. `SiteTheme.attention: 'off'` writes
`data-attention-off`. One per page is the app's job, with
`attentionKeeper`. Tests `e2e/attention.spec.ts`, story `Blocks/Motion ›
Attention`.

Sizing (C18, 6 Dec 2026, `src/system/sizing.ts`): `SiteTheme` takes
`width`, `sectionGap`, `radius` and `buttonRadius`, each a number of px
(`SiteSizing`), cleaned by `cleanSizing` (out of range brought to the
nearest end, non-numbers dropped). `radius`/`buttonRadius` write
`--site-radius`/`--site-button-radius` after the shapes, so they win; a
block's own `radius` look still wins over both. Width and gap are written
in rem (`pxToRem`, 16 px to the rem) as `--site-page-width` /
`--site-section-gap`, and only turned on by `data-page-width` /
`data-section-gap` on the theme root, so a theme without them writes no new
byte. tokens.css then sets `--levuche-site` and `--levuche-site-wide` to the
width (Tailwind's `max-w-site` reads the variable, not a value), and
replaces `SitePage`'s gap and `SiteGrid`'s `gap-x-4` / `mb-4` / `-mb-4`
(the inner grid is `data-site-grid`) unlayered, so they beat the gap
classes. `SiteGrid`'s width is `max-w-[var(--site-page-width,72rem)]`, the
same 72rem when unset. A narrow width puts a grid in its phone layout,
since its screens come from its own width. Story `System/Sizing`, tests
e2e/sizing.spec.ts and the gallery's "sizing" group.

Custom style (C19, 6 Dec 2026, `src/system/custom-style.ts`): creator CSS
for the site (`SiteTheme.customCss`, `MAX_SITE_CSS` 10,000) or one section
(`BlockLook.customCss` in LOOK_KEYS, `MAX_SECTION_CSS` 6,000 since
app#728; it was 2,000 and a fully styled card nearly filled it). Over the
cap, the issue is `customStyleTooLong(length, scope)`: how many over, and
for a section that shared rules fit in the page's style; the app's editor,
server and agents show that same sentence. Never echoed: its own tokenizer and
parser read it, and only what passes is written out again. Allowlists, not
blocklists: at-rules media, supports, container, keyframes; value functions
`VALUE_FUNCTIONS` (no url, image-set, attr, paint, element, expression);
listed pseudo-classes and pseudo-elements. A backslash outside quotes, a
`<` in quotes, `javascript:`/`data:` in quotes, a control character, an
unclosed comment or bracket, or too many characters refuse the whole style
(escapes could hide `url(`); anything else refused drops only its rule or
declaration, with an issue `{ line, message }`. `<` outside quotes is kept
only in media/container range queries, always followed by a space, and the
output is checked never to hold `</`, `<!--` or `-->`, since it goes in a
`<style>` with dangerouslySetInnerHTML. Scope: key = FNV-1a of the trimmed
CSS (`customStyleKey`); rules go under `[data-site-style="k…"]` (theme root,
written by CreatorTheme) or `[data-section-style="k…"]` (block element,
written by lookProps), so pages side by side (the app's dashboard) never
mix. `&`/`:scope` (and for the site `html`, `body`, `:root`) only at the
start mean the scope itself; `& + x`, `& ~ x` or a leading `+`/`~` are
refused (they'd reach a neighbour). The subject compound gets
`EDIT_UI_EXCLUDED` before any pseudo-element, so the editor's BlockFrame
(the frame itself, and its bar and add button marked `data-edit-ui`) is
never styled; add `data-edit-ui` to any new editor control drawn inside a
page. `position: fixed` is refused, and tokens.css makes both scopes
`position: relative; isolation: isolate` (layer base), so nothing climbs
over the editor. On the section itself (declarations
alone, or a selector that is only `&`/`:scope` plus pseudo-classes) a
section's style can't set `SECTION_SELF_REFUSED` (position, offsets,
z-index, transforms, animation) or a negative margin; what's inside keeps
them, and the page's own style is not limited this way. A section with a
style is also clipped to its box (tokens.css, unlayered and `!important`:
`overflow: clip` with `overflow-clip-margin: 1.5rem`, or `clip-path:
inset(-1.5rem)` where that margin isn't supported), so what's inside it
stays in its box. The 1.5rem is room for a badge
or status with overlap `edge` (about 0.75rem out); overflow clip, not a
clip-path, so the section's own `lg` shadow (54 px) isn't cut. Its own
style can't undo it: `clip-path`, `overflow-clip-margin`, and `overflow`
other than hidden or clip are refused on the section itself. A new look
that hangs something further out of a section must fit in that room or
raise it. `content:` strings
hold at most `MAX_CONTENT_TEXT` (3) characters, escapes counted as one, so
no words reach the page outside its DOM. Every rule that animates or
transitions is written inside `@media (prefers-reduced-motion:
no-preference)`, since creator CSS would otherwise beat the reduced-motion
switch. Keyframes are renamed `k…-name` and `animation(-name)`
values rewritten. CreatorTheme draws one `<style data-site-custom>` from
`customStyleSheet(theme.customCss, sectionCss)`, site first then each
section once. The live page's CSP (`style-src 'unsafe-inline'`, no
font-src) already allows it and blocks any fetch. Text kinds `sectionCss` /
`siteCss` make `textProblem` say `not-safe-css`. Story
`System/Custom style`, tests e2e/custom-style.spec.ts and the gallery's
"custom-style" group.

Part names (ui#305, 9 Dec 2026, `src/system/parts.ts`,
`src/system/block-parts.ts`): every meaningful part carries `data-part`
from `PARTS`, the same name in every section, so creators' custom CSS
reaches `[data-part='title']`. They're a **public API**: never rename or
remove one without a migration of saved custom styles and a CHANGELOG
note; adding one is fine (add it to the list in `e2e/parts.spec.ts`).
Atoms name themselves (`Thumb`/`Avatar` picture, buttons `button` and
their arrow `button-icon`, `BadgeLabel` tag, `StatusMark` status, inputs
`input`, `Field` field/label/detail/message, `Price` price, `RichText`
text or its `part` prop); `LinkTile` is `link-row` unless the caller
passes `data-part` (a Link card passes `card`). Words inside a button or
a `link` get no name of their own: the button is the part. A box
(`BOX_PARTS`: card, link-row, item, sheet, field, media) holds named
parts; a leaf may only hold the pairs in `NESTED_PARTS`.
`e2e/parts.spec.ts` renders every section with all settings filled and
fails when an in-place-edited word or picture has no name, when a leaf
holds a leaf, or when `BLOCK_PARTS` and the markup differ: after adding a
part, update `BLOCK_PARTS` (its order is `PARTS`'). `tokens.css` must
never read `data-part`: the names change no look. Story
`System/Custom style/Part names`.

Card surface (`BlockLook.surface`, `src/system/surface.ts`, C1 of the reference
page rebuild test, 5 Dec 2026): one shared group on every block, not a
field per block: `fill` (solid, gradient, soft, outline, glass), `color`,
`color2`, `angle`, `ink` (auto, light, dark) and `shadow` (in the card's
colour). It's the slot later card-wide groups (buttons, badges, media)
build on: its colour becomes `--site-accent`/`--site-button` inside the
card, so anything drawn in the accent follows it. Colours never reach CSS
as typed: `surfacePaint` (contrast.ts) works out `#rrggbb` fills whose
words reach 4.5:1, moving only OKLCH lightness, away from the words, and a
gradient's own second colour is a deeper shade in that same direction.
With no own colour, tokens.css builds the same `--surface-*` variables
from the accent and `--site-on-accent` (the shade uses relative colour
syntax; a browser without it shows the accent flat). The rules carry
`[data-tone]` to beat every tone (0,3,0 page rule included); card styles
(outline, glass) and the inset tone's shadow skip `[data-surface]`, raised
doesn't. A surface `shadow` sets `data-shadow` and replaces the block's
Tailwind shadow class. Nothing matches without `data-surface`, so pages
that don't set it are unchanged (`e2e/surface.spec.ts` checks every block).

Card buttons (`actions`, `src/system/card-actions.ts`, C2 of the clone
test, 5 Dec 2026): unlike the surface, a block setting, not a look prop,
because a block must place them: one shared list `CARD_ACTIONS_SETTINGS`
(max 2) spread into link-card, featured-link, site-image, video-tile,
youtube-video and text-block, drawn by the `CardActions` molecule after the
block's content. A card that is one big link can't hold them (a link in a
link isn't allowed HTML): FeaturedLink draws them under its link, and
LinkCard, with buttons, moves the tile's colours to a box around the link
(`linkTileColours`) and draws the link `plain`, so without buttons its HTML
is byte for byte as before. `cardActions` drops buttons with no words or
link, keeps each one's list index for edit marks, and picks the default
styles (first solid, second outline). The setting sits before
`BUTTON_VARIANT_OPTIONS` in settings.ts, so it takes its options from
card-actions.ts: a `const` used above its line is undefined at load. To
give another card buttons, spread the setting into its registry entry, add
`actions?: CardAction[]` and draw `<CardActions>` outside any link, and add
its id to `CARDS` in `e2e/card-actions.spec.ts`.

Badges (`BlockLook.tag`, `src/system/badge.ts`, C3 of the clone test, 5
Dec 2026): a look prop like the surface, but drawn as an element, so
`<Block>` itself renders `<SectionBadge>` as its first child (read first);
`withBlockLook` can't, so app blocks get none. The prop is `tag`, not
`badge`: creator-header and the app badges already have a `badge` setting,
and settings-check refuses a look field that clashes with a block's own.
With no badge, Block passes `children` through untouched: wrapping them in
a fragment beside a `null` moved every `useId` (contact form, locked link)
and changed the HTML. `e2e/badge.spec.ts` checks every block renders the
same with junk or no `tag`. Pinning is the shared `placementProps`
(`src/system/placement.ts`: eight anchors with start/end, `inside` or
`edge`, `round` for a dot on a round picture), drawn by `[data-place]` in
tokens.css with `translate` from `--place-x`/`--place-y`, so a badge's
`rotate` tilt adds to it. A pinned badge makes the block `relative` and
writes `data-badge-place`; `edge` un-clips featured-link (and any
`[data-lift]` or `overflow-hidden` root) and clips its parts instead,
rounded at its corners. `until`: Block works out once whether it has
passed (`Date.now()` in render, with an eslint reason) and the client
`BadgeClock` rechecks in the browser, so cached pages hide it; the editor
(`PreviewMode`) keeps an ended badge, struck through but not faded so axe passes
(`data-badge-ended`). The
badge parts live in atoms because Block (an atom) draws them.
Its own details (#310): `line`/`lineWidth`, `size`, `spacing`, `caps`,
`x`/`y` (`BADGE_LIMITS`), each writing a `data-badge-*` mark and a CSS
variable only when set, drawn after the badge rules in tokens.css. The move
adds to the placement's `translate` (`calc(var(--place-x, 0px) + …)`: the
fallback needs a unit inside calc). A link list row with a `tag` gets
`relative flex flex-col` on its `<li>` and a `SectionBadge` before the
link; a row without one keeps its class (`e2e/badge-style.spec.ts`).

Live status (`BlockLook.presence`, `src/system/status.ts`, C9 of the clone
test, 6 Dec 2026): a look group like the badge. The prop is `presence`,
not `status`: forms, contact, selling and tip jar have their own `status`,
and naming it `status` broke their prop types. It goes on the section's
picture by default (`on: 'picture'`), else the card. Block draws it on the
card unless the block passes `presenceOnPicture` (creator-header always;
cards that call `cleanCardMedia` when they have media), and those blocks
pass `root.presence` to `MediaBeside`/`CardMediaView`, which wrap the media
in a `relative` span with `<SectionStatus round onPicture>` (round for a
photo; it replaces the media's own live dot). Block keeps the old tree when
there's no status, and the badge-only tree when there's a badge alone, so
`useId`s don't move. The schedule maths is pure (time passed in): hours
reuse `isOpenAt` per stretch; `nextStatusChange` collects each from/to in
the zone for 8 days (`zoneMoment`), takes the first where the state flips
and narrows by minutes (a DST jump can open hours early). `StatusClock`
(client) rechecks at that moment and at least hourly. Each state has its
own shape in tokens.css (filled, bar, ping ring, hollow), never colour
alone; a dot keeps its words in `sr-only` and `title`. The look test
(`every look setting changes every block`) needs a readable sample, so
`GROUP_SAMPLES.presence` in `e2e/setting-samples.ts` gives it real hours.
`e2e/status.spec.ts` covers unchanged pages, pictures, zones, midnight and
clock changes.

Card media details (#311): `width`, `line`, `lineWidth`, `radius`,
`spread` (`CARD_MEDIA_LIMITS`) land in `ShownCardMedia.look` only when set;
`mediaPictureStyle` turns them into an inline style on each img or tile
(border-box line, rem sizes), and a fan's box and each cover's
`inset-inline-start` are worked out from width and spread (`FAN_SPREAD`
holds the sizes' own spreads). The round photo writes its size inline, so
its line and corners go through `--media-line`/`--media-radius` on a
`data-card-media-photo` box (tokens.css). No details, no style:
`e2e/card-media-style.spec.ts`.

Price pills (#327, `src/system/price-style.ts`): `priceStyle` on
collection and link-list writes `data-price-pill` and `--pill-*` only for
`shape: 'pill'`; tokens.css styles `[data-card-price]` and
`[data-row-price]` inside it (the link list adds `data-row-price` to a
row's own end words only then). A collection list (`itemLayout: 'stack'`)
moves the price after the words box, so it sits at the row's end, mirrored
in RTL. `itemTitleWeight` is an inline weight on item titles. A sheet's
look (`opens.titleWeight`, `handle`, `divider`) joins the overlay's id key
only when set, so overlays saved before keep their id; the handle is
aria-hidden until swipe to close (#320) exists. Tests
`e2e/price-pill.spec.ts`.

Card media (`media`, `src/system/card-media.ts`, C4 of the clone test, 5
Dec 2026): a block setting like card buttons, since each card places it.
One shared group `CARD_MEDIA_SETTING` in action-card, featured-link,
link-card, booking-card, membership-card and text-block, drawn by
`CardMediaView` and placed by `MediaBeside` (molecules/card-media.tsx). It
is the action card's old `media` group grown: same names and values, a
left-out `type` is a photo, medium is the old size, and `data-card-media`
is written only when `place` is set, so old action cards are byte for byte
the same. A card draws `MediaBeside` only when `cleanCardMedia` gives
something, so a card without media keeps its HTML (`e2e/card-media.spec.ts`
checks junk too). Everything is spans and imgs, so a link card and a
featured link hold it inside their link (`as="span"`); LinkTile takes it as
`beside`/`besidePlace` (its anchor props already have `media`) and drops
the preview picture and mark for it. `cleanCardMedia` drops any picture
`safeImageSource` refuses. `top` centres or ends with a `text-center` or
`text-end` card (tokens.css). Beside the words (`start`, `end`) the row
wraps: the words box is `flex: 1 1 9rem` with `min-w-0` (`BESIDE_MIN`), so
on a card with less than about 9rem left for the words the media goes on
its own line, above the words (below for `end`), and the words get the
whole card. Don't give the words box back `flex-1` alone, or a two-up
grid on a phone squeezes them into a column a few letters wide and words
split (app#1180; `e2e/card-title-words.spec.ts`, Collection
`IconsOnAPhone`). To give another card media, spread the
setting into its registry entry, take `media?: CardMedia`, wrap its words
in `MediaBeside` when `cleanCardMedia(media)` isn't null, and add its id to
`CARDS` in the spec.

Text styles (`titleStyle`, `detailStyle`, `src/system/text-style.ts`,
ui#306, 9 Dec 2026): one shared group `TEXT_STYLE_FIELDS` (`family`, `size`,
`weight`, `spacing`, `color`, `opacity`) spread as `TITLE_STYLE_SETTING` and
`DETAIL_STYLE_SETTING` into action-card, featured-link, link-card and
collection (per item). The font field is `family`, not `font`: the
setting-samples NAMED map gives any field called `font` a CSS stack, which
the choice list refuses. Sizes are px in the setting and rem in the CSS
(`textStyleCss`), opacity is `color-mix` on the colour so the element's own
opacity (motion) stays free. No style means no `style` attribute, which
`e2e/text-style.spec.ts` pins. `textStyleIssue` is the contrast check the
editor shows; axe in the story fails on the test page's 85% white detail
over the default amber accent (4.17:1), so the story uses 95%.

Type scale (`SiteTheme.typeScale`, `src/system/type-scale.ts`, ui#465): five
named TextStyles drawn by CreatorTheme as one sheet, `[data-type-scale]
[data-block] <selector>`, unlayered so it beats Tailwind's utilities; inline
styles (a card's `titleStyle`) and a section's own styles win over it.
Selectors lean on parts (`data-part`, checked by `e2e/parts.spec.ts`) and on
section titles being h1 or h2: a new section must keep that for the scale
to reach it. The font goes in its own rule, `:not([style*='--site-font:'])`
(or the heading variable), so a section with its own font keeps it without
any new attribute on old pages. No scale writes no attribute and no sheet,
which `e2e/type-scale.spec.ts` pins. Card styles clamp at MAX_TEXT_SIZE
(48), the scale at MAX_SCALE_SIZE (96).

Section text styles (BlockLook `textStyles`, `src/system/section-text-style.ts`,
ui#466): per kind of words (`TEXT_PARTS` in `text-parts.ts`: title, detail,
text, label, name, value, meta, quote, caption, message, price), a page
style to start from (`role`) and TextStyle fields over it. lookProps writes
`--ts-<part>-<field>` variables and `data-text-style` words (`title-size`,
and `detail:small` for a picked role). Own fields are fixed rules at the end
of `tokens.css`, generated by `sectionTextStyleRules()`: never edit them by
hand, regenerate (the spec checks tokens.css holds exactly those). A picked
role is drawn by `typeScaleCss`, so it only exists on a page with a scale.
Order, strongest first: a card's inline style, the section's own field
(attribute repeated five times), the picked role (twice), the page's own
style. A section's own title (h1, h2) counts as its `title`. These are the
only tokens.css rules that read `data-part`, and only under
`data-text-style` (`e2e/parts.spec.ts`). `blockTextParts(id)` is the list
the editor offers. Adding a part needs regenerated rules and a CHANGELOG
note.

Readability warnings (`src/system/text-readability.ts`, ui#467):
`textReadabilityIssues(style, { kind, fill, ink, text, language })` gives
contrast (via textStyleIssue), small (body under MIN_BODY_SIZE 14, small
print under 12, titles never), thin (weight 300 or lighter under 20 px, not
titles) and script (a catalogue font whose `scripts` lack the words' or the
page language's letters; other fonts can't be checked and never warn), each
with a `message` and a `fix`. `typeScaleIssues` and `sectionTextStyleIssues`
key them by role and by part. They only warn: nothing may block a save.

Button style (`buttonStyle`, `src/system/button-style.ts`, ui#307, 9 Dec
2026): a look key (BlockLook, splitLook) drawn by Block, but offered only by
sections with buttons, so `settings-check.ts` lists it as `OwnLook` instead
of putting it in LOOK_SETTINGS. Block writes a CSS variable per field and
`data-button-style` words; `tokens.css` (unlayered, after everything)
targets `:is(a, button).rounded-site-button` in that section, `.bg-site-button`
for a filled one and `.border-site-button` for an outline, so nothing changes
when a word is missing. The arrow: `thin` is CSS `stroke-width`, `chevron`
hides the path and masks the svg, `none` hides it and the action card's
`[data-button-arrow-box]`. Height can't go under 44 px (48 on touch):
`expectTapSize` in stories holds every button to that, so the test page's
40 px is drawn at 44.

Card style details (ui#308, 9 Dec 2026, `surface.ts`): `exact` passes
`exact` to `surfacePaint`, which then skips moving the fill for the words
(only with an own colour; `surfaceIssue` is the warning). The top line is
a background layer (`data-surface-line`, its own gradient rule so the
fill's gradient stays the second layer); a card with `data-background`
keeps its layers and has no line. The own shadow is
`--surface-own-shadow` on `[data-surface][data-surface-own-shadow]`, later
in tokens.css than the size rules so it wins. Corners and padding need no
CSS: `surfaceProps` sets `--block-radius` and `--block-pad` inline, which
beat the `data-radius` and `data-block-size` rules and reach what's inside.

Card prices (`price`, `src/system/card-price.ts`, C5 of the clone test, 5
Dec 2026): a block setting like media. One shared group
`CARD_PRICE_SETTING` (`value`, `was`, `saveLabel`, `period`, `note`,
`size`) in action-card, featured-link, link-card and text-block, drawn by
`CardPriceView` through the `Price` molecule, so the saving is the shared
`savingLine` and never worded by the card. The price is `value`, not
`amount`: `{amount}` already means the money saved in the saving line, and
an agent reading both would mix them up. Nothing is filled in: no `period`
means paid once (no "/ month", the B1 rule), on membership-card too since
ui#164. `cleanCardPrice` returns null without a
`value`, and a card draws `CardPriceView` only then, so a card without it
keeps its HTML (`e2e/card-price.spec.ts`). It's spans only: LinkTile takes
it as `below` (under the words and detail, inside the link) and
FeaturedLink puts it after its words. A card that sells (`sell`) shows no
typed price: the product brings its own (selling rule 2). booking-card,
membership-card and course-card keep their own `price`/`was` text
settings, which saved pages and the app's product locking rely on; don't
move them into the group. To give another card a price, spread the
setting into its registry entry, take `price?: CardPrice`, draw
`<CardPriceView price={cleanCardPrice(price)} />` (spans, so it can sit in
a link) and add its id to `CARDS` in the spec.

Sheets and pop-ups (`opens` and `overlay`, `src/system/overlay.ts`, C6 of
the clone test, 5 Dec 2026): two shared settings and no new block. `opens`
is in `LINK_BEHAVIOR_SETTINGS`, so every link with `nofollow` has it
(`e2e/overlay.spec.ts` checks that); `overlay` is in `LOOK_SETTINGS`, and
Block writes it as `data-overlay`. A live page runs no script (its CSP
has no script-src), so SiteLink draws a link whose `linkOverlay` isn't null
as a `<button>` with `commandfor`/`command="show-modal"` (invoker commands:
a modal, so focus trap, Escape, focus return and Android's back gesture)
and `popovertarget` as the fallback for browsers without commands; the
`<dialog>` in SiteOverlay has `popover="auto"` and `closedby="any"`.
React writes `commandfor`, `command` and `closedby` as typed, which is why
they're spread as plain objects (`overlayOpener`, `overlayCloser`). The
desktop back button needs script and isn't handled. `#name` targets go
through `anchorId`, as section heading anchors do; a `/path` target is
accepted for later pages but the app has only its home page. Any component
that takes link behaviour must pass `opens={x.opens}` to SiteLink beside
`nofollow`, or the setting changes nothing (every-setting fails). The
every-setting spec links its sample list items and one state to `#more`
for this. The page, not the block, moves sections into their dialog:
`pageOverlays` finds them, `withoutEmptyOverlays` drops `opens` whose
pop-up is empty. In PreviewMode an opener is a
`PREVIEW_FOLLOWS` (`button[commandfor]`, `button[popovertarget]`), so the
editor selects the section instead of opening it. Button resets and the sheet's and pop-up's place,
backdrop and motion (reduced-motion guarded) are in tokens.css.

Forms (`form-section`, `src/system/form.ts`, C7 of the clone test, 6 Dec
2026): a new block, since questions aren't a setting a card can share. A
live page runs no script, so the form is plain HTML that posts to the
app's `action`: the browser checks required questions, emails and lengths
and outlines what's wrong (`:user-invalid` in tokens.css, scoped to the
block), and the app's server checks again with `checkFormAnswers`, the
same rules, then draws the form with `values` and `problems`. Fields post
as `q<n>` by place in the list, so `key` (the name an answer is passed on
by) can repeat or be blank. A pick-any question can't be required by the
browser (tick boxes have no group `required`), so only the server checks
it. `sendTo`, `next` and `passAnswers` are settings the app reads and the
block never draws (a webhook address in the HTML would show it to every
visitor): every-setting.spec's `SERVER_ONLY` checks they change nothing,
and the block destructures them so they don't reach the `<form>` as
attributes. They aren't `forApp`, because the creator and agents set
them. `formNextHref` adds keyed answers to an http(s) `next` only, and
`formCollects` says a page collects data, for the privacy reminder.

Collections (`collection`, `src/system/collection.ts`, C8 of the clone
test, 6 Dec 2026): many items as a list, a grid or a row to scroll, with
an optional closing row (`end`, a bundle). An item is a card built only
from the shared groups (C1 to C6): `SURFACE_SETTING` and `TAG_SETTING`
are the look's card style and badge on their own, so an item takes them
too; tokens.css draws the card style on `[data-item-card]` as on a block,
and `SectionBadge`/`BadgeLabel` take an `edit` path (default `tag`) so an
item's badge edits as `items.<i>.tag.text`. An item with `sell` shows a
`SellButton` and no typed price; an item with buttons isn't a link itself
(its title is), so there's never a link inside a link. The row to scroll
is a CSS scroll-snap list in a focusable, named region (WCAG 2.1.1),
never auto-plays, and scrolls smoothly only under `motion-safe`. In
badge.spec and surface.spec, "a page that sets none draws none" takes the
items' own badge and card style off the samples.

Item layouts (owner, 8 Dec 2026, `src/system/item-layout.ts`,
`ItemList`): every list section offers the same seven settings, spread
from `itemLayoutSettings(defaults)` after its list: `itemLayout` (stack,
grid, carousel, masonry), `perPhone` 1-3, `perTablet` 1-4, `perComputer`
1-6, `peek`, `arrows`, `dots`. Take them with `takeItemLayout(props)` (so
they never reach the root as attributes), read with `itemLayout(layout,
defaults)` and pass the item cards as children of `ItemList` (each gets
its own `<li>`, so give each a key). Pictures pass `minWidth` 5 and
`itemPictureSizes(layout)`. To give another section them: replace its
`columns` setting, add it to `COLUMNS_TO_LAYOUT` with its old phone count
so `withItemLayout` keeps saved pages the same, fix examples and stories
that set `columns`, and add it to the list in `e2e/item-layout.spec.ts`.
A section whose old layout wasn't a plain `columns` gets its own
converter beside `itemLayoutFromColumns` (Collection's `layout` and
`columns`: `itemLayoutFromCollection`, run by `withItemLayout` and by the
section itself when `itemLayout` is left out, so a page draws the same
before the app upgrades it; keep the old props in the entry's `appOnly`).
A section whose items are rows, not cards (Event list, Questions), keeps
its old markup for `stack` and wraps each item in a card for the rest. A
default that depends on the data (Pricing table: as many plans to a row on
a computer as there are, 2 to 4) goes in the defaults passed to
`itemLayout`, not the registry. `ItemList` takes `gap` (rem) when the
shared 0.625rem doesn't suit and `label` for a list no heading names.
Not moved yet: Link list (its icon and chip shapes have their own grids,
and chips sit four to a row, more than `perPhone` allows) and Tech stack
(chips that wrap). Traps found on the way: an absolutely placed part of an
item (`sr-only` words, a badge) belongs to the page unless the item is
positioned, so one in an item past a swipe row's edge made the whole page
scroll sideways; `[data-items='carousel'] > li` is `position: relative`
for that. Chrome gives the dots' group no height, so the frame keeps
1.75rem under the row and the group is placed there.
No script: a swipe row is a scroll-snap region; arrows and dots are CSS
`::scroll-button` / `::scroll-marker` (Chrome and Edge only, named from
`data-previous`, `data-next`, `data-item-label`). Counts follow the
`site-screen` container (SiteGrid, or `[data-site]`; 48rem tablet, 64rem computer),
not the section, so a narrow tile on a computer still says 3 but shows
fewer (min width). Traps: Chrome lets Tab reach scroll buttons and dots
behind a modal sheet, so they're hidden under `:root:has(:modal)`
(overlay-browser.spec caught it); `column-width` takes no percentage, so
masonry uses `--items-col`; lightningcss warns on the scroll pseudo
elements but keeps them. A stack FaqList keeps its old markup (details
straight in the block). Story `System/Item layouts` measures each count.

The `stars` pattern (#3) is a drawing (an SVG data URI in `--stars`), and a
drawing can't take a theme colour, so it's a mask over a `::before` layer
filled with the ink (`--block-ink` / `--page-ink`), at `z-index: -1` in an
`isolation: isolate` box. Keep `::before` free on `[data-block]` (`data-lift`
uses `::after`). Its `move` swaps in a drawing whose stars twinkle with CSS
inside the SVG, only under `prefers-reduced-motion: no-preference`, and
finishes in under five seconds (WCAG 2.2.2; a test adds up the delays).
`move` is false for every other pattern. Encode `%` as `%25` in a data URI.
Its computed `background-image` on the page stays `none`, so a story checks
the `::before` mask instead.

## Editing in place

- `PreviewMode`: links, submits, players, pop-ups do nothing; guards attach
  in a **layout effect** so the first click is stopped too (#104).
- `EditMode onEdit onPick readValue`: parts marked with `editable(path,
kind)` (`text`, `longText` typed in place; `link`, `picture`, `setting`
  picked). Paths are setting names (`links.0.label`). Shared molecules take
  an `edit` prop. Hidden parts carry no marks. `edit.spec.ts` checks every
  visible part is marked (`NOT_IN_PLACE` lists the one exception).
- Edit mode's own CSS (`[data-edit-mode='on'] [data-edit]` in
  `tokens.css`) must never set a look a block sets too: put such a
  property in `@layer base`, under Tailwind's utilities. Unlayered, its
  `border-radius: 0.25em` beat the picture's `rounded-full` and
  `rounded-none`, so the editor drew every Picture shape alike while the
  live page was right (2 Dec 2026; the `PartsKeepTheirShape` story).
- `BlockFrame`: one per block from the editor (select, move, drop,
  duplicate, settings, delete, add); a button shows only if its callback is
  given; uses kit `--lv-*` colours. Delete or Backspace on the frame
  asks first (#1183): the first press shows "Press again to delete" in the
  bar and says it in the frame's `role="status"`; a second press within
  `DELETE_AGAIN_MS` (4 s) deletes, and any other key or leaving the frame
  forgets it. The Delete button deletes at once. It also arranges a block on its
  `SiteGrid` in place (app#551, the owner wanted no separate arranging
  screen): `onArrange` gives the place handle and the resize corner and
  reports a drag in the grid's columns and rows, which the frame measures
  from the nearest `[data-site-grid]` (a column is a tenth of its width
  and gap; a row is `SiteGrid`'s even row, a sixth of that under 896 px and
  a fifteenth from it, or 40 px when rows fit their content: keep these in
  step with `EVEN_ROWS`). It measures the grid's laid-out `offsetWidth`,
  never its `getBoundingClientRect` width, and scales a column and row by
  the page's zoom: an editor may draw the page at a computer's true width
  and CSS-`zoom` it down to fit (app's Computer preview), where the pointer
  moves in zoomed pixels (the `ArrangeOnThePage` story's zoomed step).
  `onNudge` is the arrow keys, `sizes` the
  one-press sizes. The frame never works out an arrangement; the editor
  does. Handlers are written on the elements, not spread from a helper:
  the React refs lint refuses a ref read in a function made during render. Blocks never add their own editor
  buttons. The frame's `padding-bottom` is the add button's half that sits
  inside it, so the button never covers a block's last line (app#104: with
  0.7.0's snug grid a profile with only a name had the 44 px touch button
  over the name).
  The bar stands on the frame's top edge (`bottom: 100%`), all of it above
  the section, never over it (app#700: half over the section, it hid a
  profile's picture in a phone preview). It must keep touching the frame: a
  gap between them loses the hover on the way up to the bar. Because the
  bar is above its section, the page's first row needs room for it, or an
  editor that scrolls its preview cuts it off: `tokens.css` pads a
  top-level `[data-site-page]` or `[data-site-grid]` that `:has` a bar by
  `--block-frame-headroom` (the bar's height, 2.5rem, 3.25rem for a coarse
  pointer) and lowers a framed `[data-grid-block]`'s sticky `top` by the
  same (unlayered, so it beats `@2xl:top-6`; `top` does nothing to a block
  that isn't sticky, so never give a grid block another `position`). The
  app tunes the variable when its page has its own space on top. The
  `EveryBlockOneFrame` and `ArrangeOnThePage` stories measure both.
- Words a creator reads (setting labels, help, summaries, `BLOCK_FRAME_LABELS`)
  say **section**, never "block" (30 Nov 2026, app#94): creators call
  them sections. Code, ids and comments keep "block". Check with
  `grep -rnE "'[^']*\bblocks?\b[^']*'" src/system/registry.ts src/system/settings.ts src/system/block-frame.tsx`;
  ids and comments in what it finds are fine.
- Setting labels use the everyday name a creator already knows from other
  editors, not a phrase made up to describe it (ui#293): "Hover effect",
  "Highlighted words", "Description", "Alignment", "Seconds per turn",
  not "Under the pointer", "Words to set apart", "Line under the title",
  "Line up", "One turn takes". The help line explains; the label names.
  Rename labels only: stored setting keys stay, so saved pages keep
  working. Labels the app or website repeat (theme bar, help guide) are
  follow-ups listed in the PR.
- A short extra beside a heading's words (the profile's badge) is a small
  pill (`text-xs`, `bg-site-surface-2`, `rounded-full`) in a `flex-wrap`
  heading, never words at the heading's size: at that size a longer badge
  squeezed the name onto several lines (gallery, 2 Dec 2026).

## Test every scenario in ui

`levuche-new-section` "Test every scenario" is the list (owner, 13 Dec
2026); this is where each row is checked here. Copy the table into the pull
request and the issue with the test or story that covers each row.

| Scenario                     | Here                                                                                                                                                   |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Data: empty, one, many       | `e2e/empty-fields.spec.ts` covers every optional field; add a story with `[]` and the longest list the setting allows                                  |
| Words: short, long, unbroken | a story on `SCREENS.small` with the longest real words, a 40-letter word and an email; `wholeText` to find split words                                 |
| Sizes                        | look `size` sm, md, lg (`data-block-size`), `System/Sizing`; one story or spec that draws all three                                                    |
| Screens                      | `SCREENS` (320, 390, 820, 1180 sideways, 1440) with `onScreen`; on the grid as a full row and its smallest tile (`Pages/Grid page`, `GridBento`)       |
| Buttons and links            | `expectTapSize` in the play function; `e2e/blocks.spec.ts` checks tap size and axe; every press `SiteLink`, `BuyLink` or a form button                 |
| Loading and states           | a story per state: skeleton, sending, sent, error, closed, past and upcoming, no live data; live regions in the DOM from the start                     |
| Motion                       | `page.emulateMedia({ reducedMotion: 'reduce' })` (see `blocks.spec`, `entrance.spec`); endless movers need `MotionToggle` (rule 7)                     |
| Themes                       | `THEMES` (light, dark, a creator's own), `SITE_LOOKS` in `e2e/looks.spec.ts`, `e2e/contrast.spec.ts`, `e2e/scheme.spec.ts` for auto, `SectionDefaults` |
| Languages and direction      | `LANGUAGES` in the story toolbar, `e2e/words.spec.ts` for the labels group, the `Direction` story for right to left                                    |
| No script                    | `e2e/no-script.spec.ts` draws every block as a string, as a live page does; a block that can't work says `needsScript` in the registry                 |
| Accessibility                | `e2e/a11y.ts` (axe), names read whole, nothing hidden read out, headings in order (rule 6)                                                             |
| Editing                      | `e2e/edit.spec.ts` (every part marked), `e2e/json-schema.spec.ts`, `e2e/component-link.spec.ts`                                                        |
| Bad input                    | `e2e/every-setting.spec.ts` and samples in `e2e/setting-samples.ts` (rule 17)                                                                          |
| Old pages                    | a spec that draws the old settings and expects the old HTML                                                                                            |

Where the browser can't start (see Checking), run the string specs here and
say in the pull request which rows wait on CI's browser and story runs.

levuche.com and the app run a layout check (`e2e/layout.ts` there) on
every page: text cut, squeezed or off-screen. A part drawn past its box on
purpose carries `data-layout-ignore="<why>"`, which skips it and all inside
it: the marquee box of Scrolling words and Logo strip, a smooth bar's
slid-back fill (ui#428, `e2e/layout-ignore.spec.ts`). Mark the smallest
part, never the block, so its words are still checked.

## Checking

`npm run check && npm run build`, `npm run test:e2e`,
`npm run test:stories`. Storybook's `small` screen is 320 px, the
narrowest a page is made for. Quick loop:
`npx playwright test --project=desktop`. Specs that render to a string
need no browser; where Playwright can't download Chromium (some cloud
containers), the browser specs and `npm run test:stories` fail at launch
("Executable doesn't exist"), so run the string specs by name and leave the
rest to CI. Every setting must visibly change
the HTML (or go in `BROWSER_ONLY` with a story test). Storybook preview per
PR; `storybook.levuche.com` follows `dev`.

## Pitfalls

- `data-grid-block="<block id>"` on `SiteGrid`'s wrappers is read by the
  app's sites Worker for link-click counting (app#457, ui#233): it adds a
  `ping` to each link inside a wrapper, keyed `<block id>.<n>`. Renaming it,
  dropping a wrapper or putting a block's links outside it silently stops
  counting. Change it only together with the app; `e2e/grid-block-ids.spec.ts`
  guards it. Every press on a live page must stay a plain `<a href>` with a
  real address (app#254), or it can't be counted.
- A block PR that was open while a rule for every block landed misses
  that rule, and both PRs are green on their own: `PolicyPage` (#112)
  and the blank-field rule (#113) merged apart and the empty-fields test
  failed on `dev` until #114. Before a new block's PR merges, merge `dev`
  in and rerun its tests.
- Opacity on text fails contrast on strong tones; use the full "on" colour.
- Focus rings never transition: they show at once. Don't transition the
  property `:focus-visible` sets (`outline`) for a hover; draw the hover
  another way (`BlockFrame`'s dashed hover line is a `::before` faded with
  opacity).
- Name what a transition animates (`transition-colors`, `-opacity`,
  `-transform`, `transition-[width,background-color]`), never
  `transition-all`, behind `motion-safe:`. Prefer a transform to `width`;
  the progress bar slides a full-width fill (`translate`, clipped by the
  track) so its rounded end keeps its shape, which `scaleX` would squash.
- Decorative `<svg>` gets `aria-hidden="true"` (and `focusable="false"`),
  written as plain attributes so linters see them; a named one gets
  `role="img"` and `aria-label` (the icons' `title` prop does this).
- Small labels are sentence case: no `uppercase` or `tracking-*` on them.
  Capitals only where a creator picks them (`case: 'upper'` in name
  style).
- No literal colours in arbitrary classes, masks included: fades at a
  row's ends use the `mask-fade-x` utility from `tokens.css`.
- Hydration: fixed locale until hydrated; no clock in calendar links; keep
  `updatedAt` off markup.
- Never raw `<a href>` with creator input (`/\evil.com` once passed).
- Screenshot checks live on the unmerged `feature/screenshot-checks`
  branch; references must be made on CI's Linux runner.
- Apps install ui by tag, never `#dev`. 0.6.0 is the first tag with
  `EditMode` and `BlockFrame`, which the app took from `#dev`; it repins to
  `#v0.6.0` (see `levuche-release`).
- Check the registry for an existing block before adding one: `QuoteBlock`
  (`quote-block`) and `Testimonials` already show quotes; `ContactForm`
  is a fixed name, email and message, `FormSection` the creator's own
  questions (a question's `width: 'half'` pairs it with the next half one
  through `formRows`, ui#315); `PackGrid` and `PackRow` show packs,
  `Collection` any items, typed or tied to a product.
- The shared look already has `align` (start, centre, end). Check it covers
  the need before adding a block's own alignment (`tileAlign` on links is
  the one example), or the panel shows two alignment settings.
- The buyer's pages (`BuySummary`, `OrderSummary` in
  `organisms/checkout.tsx`) aren't registry blocks: they write no
  `data-block` (registry.spec fails on any unknown `data-block` in the
  gallery), take no settings and no edit marks, and run no script. Their
  form posts to a same-site `action`; the app decides every state.
  `BuyTimes` (organisms/buy-times.tsx, ui#194) is the same kind of page
  piece: every day and time is a link the app builds, the zone is a GET
  form (the no-script check accepts GET or POST to a same-site path), and
  it groups slots by the day their start falls on in the shown zone. Test
  any change with a slot at 04:30 UTC in Kolkata, London and Los Angeles
  and a week across each clock change (e2e/buy-times.spec.ts); Intl puts
  narrow spaces in ranges ("10:00 – 10:30 AM"), so match with `\s`.
  `BuySummary`'s pay what you want box (`amount`, ui#190) sits where the
  price line is, above the terms, outside the `<form>`: it joins the form
  by `form={formId}`. Keep that link if the layout moves, or the amount
  never posts. It is `type="number"`, so stories find it by the
  `spinbutton` role, not `textbox`; and React writes `inputMode` with a
  capital M in `renderToString`.
  `BuySummary`'s `event` (ui#197) draws under the product in every state,
  closed too, so a sold-out or ended page still says which event; `left`
  only on an open page. Its times come from `eventSpan`/`eventWhen`, and
  the buyer's from `spanInZone(span, zone)`, which is the shared way to
  show the same moments on another zone's clock (bookings use it too).
  `OrderSummary`'s `booking` and `ticket` (ui#195, ui#198) share the same
  `EventFacts` part: a booking puts the buyer's time first and the
  creator's after it; a ticket puts the event's first and the buyer's only
  when online. Join, calendar, QR code, Move and Cancel show only while
  paid and not `over`; the QR is an `<img>` of `qrSvg` as a data address,
  224 px and dark on light whatever the theme. `OrderMove` takes the time
  list as a `times` slot so it doesn't depend on the buy page's component.
  The tax line (`tax` / `taxNote`) is drawn only beside a price or an
  amount box, as the price's next sibling (a story checks that). The
  refund text is cut to its first paragraph (`shortRefund`, split on a
  blank line so a bold or a link is never cut) only when there's a Refund
  policy page to link to: never hide words a buyer can't reach. Days and
  counts have no plural helper in ui: use a `…One` word for 1 beside the
  `{n}` word (`refundWindowOne`), or a sentence that needs no plural
  ("Downloads left: {n}").
  On the order page a file is a form, never a link: a link's address can
  be shared and fetched ahead, a form's button makes the app mint the
  download only when pressed (and a form needs no script). Its `action` is
  `sameSitePath`, and hidden `fields` keep names to `[\w.-]`. A state the
  page doesn't know reads as `paid`, and a refunded order gives nothing but
  the invoice.
  The course pages (`CourseOutline` in `organisms/course-outline.tsx`,
  `LessonPage` and `CourseClosed` in `course-area.tsx`, `LessonParts`,
  `QuizPage` and `AssignmentPage` in `quiz.tsx`; ui#202) follow the same
  rules: a lesson is a link only to a `sameSitePath` and never when shut
  (the cleaners in `system/course-outline.ts` drop its `href`), progress,
  ticks, answers and questions are forms, and a closed lesson draws nothing
  of the lesson but its name. What bit while building them:
  - Two outline inputs, two answers to an unknown state: `modules` (old
    pages) reads it as open, `items` and `LessonPage` as locked. Keep it so.
  - A lesson's `parts` come from the app, so every kind goes through
    `cleanLessonParts`; a new kind needs its name in `LESSON_PART_KINDS`, a
    case there, one in `lesson-parts.tsx` and a sample in
    `e2e/course-samples.ts` (a test compares the samples with the list).
  - The player is the app's `<iframe>`, a slot: `noScriptProblems` lists it,
    and the spec expects exactly those two lines. Anything else it lists is
    a dead control.
  - `<noscript>` draws only where the browser has scripts off. A page whose
    CSP blocks scripts doesn't draw it, which is right: the frame still runs.
  - The lesson-only rich text (tables, quotes, code, boxed remarks) sits
    behind `lesson: true`. Never turn it on for other text: a bio with a `|`
    or a `>` must stay as typed. Its patterns run on 100,000 letters, so
    trim a line before a pattern with `\s*` at both ends (a spec times it).
  - A number answer is a text box with `inputMode="decimal"`: a number box
    refuses "3,5" where people write it so.
  - Links and code in a notice-coloured box set `--site-link` and the text
    colour themselves: the page's link colour is checked only on the page
    and its cards.
  - A day with no time is read in UTC; a moment says its hour only with the
    course's `timeZone`, by the place's name (`courseMoment`).
  - The sentences about access never say "lifetime", and `try-again` never
    says someone hasn't bought it.
  - `e2e/course-browser.spec.ts` measures every page at 320 to 1440 px;
    `COURSE_SCREENS=<folder>` keeps a picture of each.
    The certificate (`organisms/certificate.tsx`, `system/certificate.ts`),
    the student bar and the course list (`student-view.tsx`) follow them too:
  - The sheet swaps the site's colours for the paper's own inside it, so it
    looks the same on a dark page. Set a new colour in `certificateColors`,
    which holds every word to 4.5:1, never as a class of its own.
  - Its sizes are in `cqw` from 42rem of room, so it scales like a picture;
    small words stop at 0.75rem. Keep `overflow-clip`: `overflow-hidden`
    stops a box with an `aspect-ratio` growing, and long words are cut.
  - It prints by hiding what isn't the sheet or around it with `:has()`. Two
    printable sheets on a page would fight, so a preview is
    `printable={false}`.
  - The line that it isn't a degree or a licence is read apart from
    `labels`. Never make it one a creator can change.
  - A refund or a dispute reads as `cancelled` on the public page, and a
    state it doesn't know as `unknown`, never as valid.
- A selling block's sample needs its buy page: `appProps` gives `buyHref`
  to blocks whose `appOnly` has it, and `withBuyLinks(block, props)` (in
  `e2e/setting-samples.ts`) fills list items' `buyHref`/`yearlyBuyHref`.
  Keep these out of `sampleProps`, which json-schema.spec validates as
  settings. Without them an idle item and `unavailable` look the same and
  the states test fails.
- React puts `<!-- -->` between text pieces in `renderToString`, so
  "Sold by {seller}" isn't one string in the HTML: strip the marks before
  `toContain`, and look for attributes case-blind (`autoComplete`).
- The buyer's area (`AccessRequest`, `BuyerAccount`,
  `SubscriptionManage`, `MembersArea` in `organisms/buyer-area.tsx`,
  ui#200) follows the order page: no block, no settings, every step a
  same-site form or link. The sign-in's "sent" words never say whether the
  email bought here, and the emailed link lands on a Continue form rather
  than signing in on open, because mail scanners open links. Money amounts
  are strings the app writes; the page never works one out. In the
  purchases list, a state that needs a date it hasn't got (`ending`,
  `upcoming`) shows nothing rather than a blank date.
- Never give an optional text setting a word for when it's left out (as
  membership-card's `period` once showed "month"): the app drops empty
  text, so an emptied field arrives as `undefined` and the creator can't
  clear it (ui#164: a one-time course read "297 € / month"). A period goes
  through `cleanPeriod` (`src/system/period.ts`) in `Price`, which drops a
  typed leading slash ("/month" showed "/ /month") and treats blank as
  none, for every block that shows one.
- `system/` can't import from `organisms/`, so a block's choice options are
  written inline in the registry; `settings-check` keeps them in step with
  the prop's union.

- A setting of `type: 'words'` (form `labels`) is never offered by the
  app's panel or agents. When a creator needs to change one of those words
  on one page, add a plain text setting that wins over it (form
  `buttonLabel` over `labels.button`).
- A detail line is a plain string. To read marks in one (`~~was~~`), draw
  it with `<DetailWords>`, which leaves a string with no marks as typed;
  don't parse it as rich text, which would wrap it in a paragraph.
- Words set apart read `--site-highlight-font` and `--site-highlight-color`
  with fallbacks to what they drew before. `tokens.css` resets the colour
  on cards and strong tones, so a page's colour never lands on a card it
  can't be checked against; a section's own `highlightColor` is written on
  its element and wins there. Any colour at 3:1 is let through
  (`highlightColorIssue`), what a title needs, and small words draw it in a
  shade of the same hue that reaches 4.5:1 (app#731, 24 Dec 2026):
  `highlightSmallColor` works it out, `highlightSmallStyle` writes it as
  `--site-highlight-small` on the page or, for a section's own colour, on
  its element, and only where one is needed. So use the class that fits
  where the words are: `HIGHLIGHT_IN_TITLE_CLASS` in a title (`TitleWords`
  does), `HIGHLIGHT_IN_TEXT_CLASS` in text. `tokens.css` gives titles the
  shade on `size: 'sm'`, on a page with compact text and on a muted card.
  On Auto pages each version has its own shade
  (`--site-light-highlight-small`, `--site-dark-highlight-small`). Tests
  `e2e/highlight-small.spec.ts`, story `System/Highlighted words` Bright
  colour.
- Reminders for an editor (app#734, 24 Dec 2026), never a reason to refuse:
  `pictureDescriptionIssues(id, props)` lists the pictures with an empty
  `alt` or `imageAlt` and no words beside them, with the path of the field
  to open, and `customStyleWarnings(css)` a custom style that hides the
  focus outline and puts nothing in its place. A picture beside a title
  isn't listed, as an empty description is right when it only repeats the
  words. A new picture setting gets this free if its description is named
  `alt` or `imageAlt` and sits beside it; add text that isn't words for a
  visitor (an emoji) to `NOT_WORDS` in `system/picture-description.ts`.
  Tests `e2e/accessibility-reminders.spec.ts`.
- Page heading colours (app#3, `SiteTheme.headingColor` for `h1`/`h2`,
  `subheadingColor` for `h3`–`h6`) don't add a colour class to headings:
  `tokens.css` sets `--site-text` on the heading element, only under
  `[data-heading-color]` / `[data-subheading-color]` on the theme root.
  That way a heading drawn with `text-site-accent`, a name tint or
  `text-site-text-2` keeps its colour, with no edit to any block. A new
  block gets it free if its titles are real headings drawn in
  `text-site-text`; a title that's a `span` (link card) doesn't take it.
  The rules skip `[data-surface]`, the accent, band and notice tones and
  `[data-own-colors]` (lookProps writes it when a section sets its own
  `bg`, `surface`, `surface2` or `text`, light or dark). Check with
  `headingColorIssue`; tests e2e/heading-colors.spec.ts, story
  `System/Typography` Heading colours.
- An Auto page's heading colours have a dark version
  (`darkHeadingColor`, `darkSubheadingColor`), because one colour almost
  never reads at 4.5:1 on both a light and a dark page, so the app refused
  every heading colour on Auto pages. On `auto`, siteThemeStyle writes
  `--site-light-heading-color` / `--site-dark-heading-color` (dark falls
  back to light) and no `--site-heading-color`; the attribute lists the
  versions that have one (`light dark`, `light`, `dark`), and tokens.css
  gates each version's rule with `prefers-color-scheme`. Don't give the
  version rules a `var(--site-text)` fallback for a version with no
  colour: that would replace a filled row's or a tone's own text colour
  with the page's. `schemeTheme(theme, 'dark')` moves the dark colours into
  `headingColor` for the editor's dark preview; `headingColorIssue(color,
theme, version)` checks one version. Same idea would fix the page's
  `highlightColor` on Auto pages, which still has one colour. Story
  `System/Typography` Dark version heading colours.
- Source links (ui#147, 7 Dec 2026): a link the app loads data from
  (`forApp`, `slow`) names what it must be with `source` on the setting,
  and `system/sources.ts` has the parser (`sourceId(kind, value)`). A new
  feed or developer section adds `source` to its link, and a new kind
  adds a parser, a `SOURCE_KINDS` entry and good and bad links in
  `e2e/sources.spec.ts`, whose last test pins every field that has one
  and lists the ones that don't with the reason (`review-summary.page`).
  Parsers follow `embeds.ts`: exact host, keep only the id, null for
  anything else, no name and password, no port. `feedAddress` only says
  an address is safe to ask; it can't know a feed is there.
- No script (ui#149, 7 Dec 2026): a live page is only a block's static
  HTML. `e2e/no-script.spec.ts` draws every block with
  `renderToStaticMarkup` and runs `noScriptProblems` (`system/no-script.ts`,
  the same check as the app's `src/test/no-script.ts`; keep both in step).
  A block with a dead control needs `needsScript: '<what stays dead>'` in
  its registry entry, and the test also fails when a flagged block has
  nothing dead left, so the flag comes off when it's fixed. The list of
  flagged ids is pinned in the spec: adding one is a decision. Ways out
  that worked: show the fact instead of the live value (countdown draws
  its end date until the first tick, `countdownDate`); keep a script-only
  button `hidden` until `useHydrated()` (CopyButton; Tailwind's preflight
  makes `[hidden]` win over `inline-flex`), and the checker skips hidden
  elements and closed sale words (`data-sell-state` off a link). `client`
  doesn't mean "needs a script" and server blocks can need one (a `<form>`
  or `<button>` in a Server Component is still dead).
- A row of pictures with no script (ui#205, `ProductGallery`): flex with
  `snap-x snap-mandatory overflow-x-auto`, each picture `snap-start` at
  88% so the next one peeks in, and the row itself `tabIndex={0}` with
  `role="region"` and a name, as `ItemList`'s swipe track, so a keyboard
  can scroll it (axe asks that a scrolling region can take focus). No
  links inside. App-owned facts that a words setting is for
  (`productLabels`) need a context in `e2e/every-setting.spec.ts` that
  passes them (`PRODUCT_APP_DATA`), or the words read as a setting that
  changes nothing.
  `noScriptProblems` doesn't read an input's `form=` attribute, so a box
  joined to a form from outside it is flagged: draw it inside the
  `<form>` (BuySummary's `choices` and `quantity` sit first in its form,
  ui#204, ui#206). It also flags any element with `rounded-site-button`
  that isn't a link, so a pick-one option drawn as a `<label>` takes
  `rounded-block-inner` (`molecules/buy-choices.tsx`).
- A card that exists only for something the app sets up (ui#430,
  `ShareAndEarn` and the creator's affiliate program): the thing is one
  `appOnly` prop with a cleaner in `system/` (`cleanAffiliateProgram`) and
  a sample in `APP_DATA`, and with none the card returns `null`, never a
  dead link. Its link to another site (the app's join page) still goes
  through `SiteLinkButton`, held to https or a same-site path.
- A selling block with its own closed-state words (ui#203, `ServiceCard`):
  keep them out of the block's `labels` group and pass them only through
  `sellLabels` (`serviceClosed`, `SERVICE_SELL_LABELS`). Two settings that
  write the same words make every-setting call one of them a setting that
  changes nothing.
- A block's `summary` says what a visitor gets on a live page, which runs
  no script (website#434): another site's player plays on the page once its
  cover is pressed (ui#495; before that the cover opened the service in a
  new tab); a booking page, tickets and a calendar are a button that opens
  them in a new tab. Don't promise playing "in place", "in the page", "on
  your page" or "a pop-up" unless the live page does it (the browser's own
  `<video>` or `<audio>`, or a `<details data-player="in-place">`), and
  don't say a player "opens" the service when it plays in place.
  `e2e/no-script.spec.ts` checks every summary against the block's live
  drawing, both ways.
- No script, the twelve fixed on 7 Dec 2026 (ui#149): only the ones that
  sell still carry `needsScript` (PricingTable came off on 14 Dec, ui#199).
  A choice between drawings that must work with no script draws every
  option and lets radios pick one with CSS: `Segmented` with only
  `defaultValue` marks its radios `data-css-switch`, and an unlayered rule
  in `tokens.css` hides the rest with `:has(:checked)`. The pattern is one component, two
  drawings: `useHydrated()` is false on the server and on a live page for
  ever, so draw the no-script form then and the scripted one after. What
  each used: video and audio get `controls` (the checker now asks for
  it); another site's player is a `<details>` whose `<summary>` is the
  cover and whose `<object>` is the player (ui#495; `noScriptProblems`
  lets an `<object type="text/html">` from `IN_PAGE_PLAYER_ORIGINS` pass
  and no other, and `e2e/player-in-place-browser.spec.ts` presses it in a
  real browser with JavaScript off, drawn with `page.setContent` and the
  gallery's stylesheet); a carousel drops `inert`, arrows, dots and counter and shows its
  scroll bar; before and after go side by side; the moving strips and the
  word ring have no pause button at all since ui#482; `DialogButton` and
  LockedLink are a `<details>` whose `<summary>` is drawn as the button
  (`NO_MARKER` hides the triangle; give `open` when what it holds must
  show on the page drawn after a send, as a newsletter tile's thanks,
  ui#264); local time shows the place. Don't put
  a control inside a `hidden` wrapper: the checker skips only the hidden
  element itself, so leave the control out of the tree until hydrated. A
  form needs a string `action` from the app, and a locked code needs
  `unlockAction`: the spec gives both, as the app must. A setting that
  shows only once the page runs goes in `BROWSER_ONLY` in
  `e2e/every-setting.spec.ts` with the story that tests it. Each drawing
  has a story with a play test in `Pages/With no script`, drawn with
  `renderToStaticMarkup`, where CSS-only behaviour (the tick box) is
  tested for real.
- `blocks.spec.ts` "has no serious accessibility problems" can fail on
  your machine with a colour-contrast hit on a text block inside
  `data-entrance="stagger"`, a different theme each run: axe caught the
  entrance half-way. It fails the same way on a clean `dev`; CI decides.
- A story that draws to a string (`Pages/With no script`) imports
  `react-dom/server`; it's in `optimizeDeps.include` in `vitest.config.ts`
  and `.storybook/vite.config.ts`, or the first story run reloads half-way
  and unrelated stories fail once.
- Paid links (ui#156, 7 Dec 2026): `sponsored` is `false | true |
'affiliate' | 'hidden'` (`PAID_LINK_OPTIONS`; `true` is "Ad" so saved
  pages get the label). `SiteLink` appends `<PaidLinkLabel>` inside the
  `<a>`, so a new block gets it by passing `sponsored` through; a block
  that draws its own mark (top picks) passes `'hidden'`.
  `e2e/paid-link.spec.ts` renders every block with the setting and fails
  when a paid link has no label or two. The pill is an outline in
  `currentColor` with no fill: tones remap `--site-surface-2` and
  `--site-text-2` (accent sets both from `--site-on-accent`), so a filled
  pill was white on white inside an action card's bar. Anything small
  drawn inside a link or button on any tone should take `currentColor`.
- A referral code is 3 to 32 characters (`REFERRAL_CODE` in sell.ts), the
  same as kit's `isReferralCode`; ui has no kit dependency, so the test in
  `e2e/sell.spec.ts` pins the numbers. Change both repos together. Promotion
  and coupon codes keep their own 1 to 64 rule.
- A form's question in capitals (`questionStyle: 'caps'`) is the creator's
  pick, so it's allowed beside the sentence-case rule for small labels.

- Media kit (ui#159, 7 Dec 2026), a new block start to finish, and what
  the tests asked for that the rules don't spell out: a constant the
  registry needs (a list's `max`) lives in `src/system/`, not beside the
  component, or ESLint's layer rule and the registry both refuse it. Name
  the block's main link `href` and its button words `buttonLabel`:
  every-setting.spec feeds `href: '#more'` to test `opens`, so a link
  under another name leaves `opens` "changing nothing". A block that
  draws nothing when empty goes in `EMPTY_DRAWS_NOTHING` there. A typed
  value inside a worded line ("As of {date}") is split around the
  placeholder so the value alone carries `editable(path)`: edit.spec
  refuses a text setting marked as `'setting'`. A list saved as `null`
  reaches the component, so read lists through `Array.isArray`. A logo a
  creator uploads goes through `safeImageSource`, not `toImageSource`,
  which lets a `javascript:` address through to React. Its labels group
  goes in the list in `e2e/words.spec.ts`. The gallery and the sample
  page hold only some blocks; add a new one to `gallery/gallery.tsx` so
  axe and the tap-size check see it.
- Never draw an SVG a creator uploaded as it is (ui#325). Own icons go
  through `cleanOwnIcon` (src/system/own-icon.ts), which reads the file
  with its own small XML reader (no DOMParser, so it runs in Workers),
  refuses scripts, handlers, DOCTYPEs and links elsewhere, and rebuilds
  only whitelisted shapes in `currentColor`; `<OwnIcon />` runs the saved
  text through the same cleaner and draws it with React elements, never
  `dangerouslySetInnerHTML`. A text kind that is code with its own cap
  (`sectionCss`, `iconSvg`) also needs its cap in
  `e2e/setting-kinds.spec.ts` and a clean sample under its field name in
  `e2e/setting-samples.ts`.
- A picture setting may hold `{ src, focus }` (ui#326), not only an
  address: read it through `toImageSource` and draw a cropped `<img>` with
  `focusStyle`, and a CSS background with `picturePosition` (the point wins
  over the position word). Never write the focus into CSS by hand:
  `pictureFocus` drops anything that isn't two numbers.

- `src/system/theme.tsx`, `typography.ts`, `rich-text.ts` and `look.ts`
  bring the whole font catalogue (over 400 KB) to whatever imports them, and
  a bundler keeps a file whole once anything on the site uses the rest of
  it. So a file that only checks a colour imports `isSafeColor` from
  `./safe-color` and a theme's light or dark version from `./scheme-theme`,
  never from `./theme`, an anchor comes from `./anchor-id`, never from
  `./rich-text`, and types are taken with `import type`.
  `e2e/safe-color.spec.ts` says when a colour file or a link brings the
  catalogue again. `@levuche/ui/safe-color` is the package's own address for
  the check; add one only for a part that small and that shared.

## When you learn something

Add it here in the same PR (see `levuche-skills`).
