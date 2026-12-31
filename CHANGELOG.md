# Changelog

What changed in each release of `@levuche/ui`, newest first. Each release
pull request into `dev` adds its section here, with anything an app must
change when it moves to that version.

## Unreleased

**An app must change:** nothing is required. To sell a course, give
`CourseOutline` its `items` and `LessonPage` its `parts`, and draw
`QuizPage`, `AssignmentPage` and `CourseClosed` on their own addresses
(README, "A course is read on pages of its own"). An app with its own list
of every `LessonState`, or of every kind of rich text run, meets five new
states and a `code` run.

### Added

- `CourseOutline` takes `items`: sections, lessons, quizzes and assignments
  on three levels, sections locked as a whole, the creator's own names for
  the levels, optional and preview marks, what a locked step waits for, and
  the hour it opens on the course's own clock. New states: started, waiting
  for an answer, sent back, not passed yet, access ended. Go on with, what's
  new, finished, days left to ask for a refund, how long it stays open, and
  the day a course closes. Long outlines fold into their sections: 604
  lessons read as a short list.
- `LessonPage` takes `parts`, an ordered list: text, video or sound in the
  app's player, PDFs and files, pictures, checklists, questions to check
  yourself, links, other sites' players behind a press, code, boxed remarks
  and links to other steps. Also `position`, `length`, `optional`, `closed`,
  `closesOn`, `buyHref`, `doneGoesOn`, `doneAfterWatched`, `ask`, `aside`
  and `timeZone`.
- `QuizPage` and `AssignmentPage`: one page and one form each, with no
  script, and their results.
- `CourseClosed`: why a course can't be opened, in plain words with the one
  step that helps.
- `CourseCard` takes `facts` from the app: versions and prices, access,
  refund rule, languages, captions, last update, trailer, places left and
  the last day of a launch price.
- Lesson text: tables, quotes, code and boxed remarks, up to 100,000
  letters, read only with `lesson` on `RichText` and `parseRichText`.
- `Certificate` for a finished course, on a screen and on one printed page
  of A4 or US letter, in the creator's colours moved only as far as they
  must be to read; `CertificateCheck`, the public page that checks its
  number; and `CertificateName`, where the learner types their name, sees it
  first, and agrees or not to show it.
- `StudentView`, the bar a creator sees while they look at their course as a
  student of one version on one day, and `CourseList`, a buyer's courses.
- `RetryIcon`, `InfoIcon` and `ChecklistIcon`.

### Changed

- `LessonPage` with a `state` it doesn't know is shut, not open.
- A locked lesson's panel has a calendar mark where it had a lock.

## 0.32.9 (2026-12-28)

Fixes (#576) found testing a live creator page, which runs no script.

**An app must change:** move `@levuche/ui` to `v0.32.9`. To move Countdown and Local time on a page with no
script, give each `drawnAt` (when the page was made, in ms) and write how old
the page is by now, in seconds, as `--page-age` on an element around them.
Draw such a page again on each quarter of an hour, and when a countdown ends.
Without `drawnAt` nothing changes. A test that compares a page's stored HTML
sees new markup on Carousel, Map card and the players that open in place.

### Added

- `drawnAt` on `Countdown` and `LocalTime`: their numbers move on a page that
  runs no script, drawn by the style sheet. A browser that can't shows the
  date it ends, or the city, as before.
- `embed.open` in the page's words, in all six languages ("Open on TikTok").

### Fixed

- A carousel on a page with no script has arrows in browsers that have
  scroll buttons of their own (Chrome and Edge). Others keep the scroll bar.
- A player that opens in place has a link under it to the thing's own page,
  for a visitor whose country blocks the service (TikTok in India), who got
  an empty box.
- Map card with a pin and no picture shows a drawn map behind its button,
  not a plain colour.
- A block taken off a page with a saved arrangement leaves no hole: the one
  beside it takes its place, or what's below moves up (`fitLayout`).

## 0.32.8 (2026-12-26)

Fixes only (#571): a page with next to nothing on it is one centred column on
a tablet and a computer.

**An app must change:** move `@levuche/ui` to `v0.32.8`. Nothing else is
required. A live page with only a profile and one or two links, and no saved
arrangement, looks different on a tablet and a computer. So does a test that
checks where `defaultLayout` or `pageLayouts` puts those blocks. If your help
says the profile always sits beside the rest, add this case.

### Fixed

- A page with only a profile and one or two links, such as its social icons
  and a button, is one centred column on a tablet and a computer (#303). The
  two sat in a column each, far apart on an empty screen. A third link, or any
  other section, brings the two columns back. A phone and a saved arrangement
  stay as they were.

## 0.32.7 (2026-12-25)

Fixes only (#567), for Contributions and Live status.

**An app must change:** move `@levuche/ui` to `v0.32.7`. Nothing else is
required. A test that compares a page's stored HTML sees new classes on
Contributions and Live status.

### Fixed

- Contributions opens on the newest weeks on a phone, where a year is wider
  than its card. It opened on the oldest (#567).
- Contributions stays inside its card when the section is set to Centre or
  End. It made a phone's page wider than its screen (#567).
- A long channel name breaks inside its card in Live status, and Live now
  stays on one line beside it (#567).

## 0.32.6 (2026-12-25)

Fixes only (#561, #562, #564): centred lists keep their width, words and links on
coloured and quiet cards can be read, long words stay inside their card, and
shaped rows keep their line and shadow.

**An app must change:** move `@levuche/ui` to `v0.32.6`. Nothing else is
required. A test that compares a page's stored HTML sees new classes on
lists, Events, Locked link, Package stats and Top picks, and a wrapper around
a name with a tick.

### Fixed

- A list keeps the section's whole width when the section is set to Centre or
  End (#562). Latest videos, Repositories, Stats, the tile gallery and any
  list in a grid, a swipe row or masonry shrank to a sliver.
- A box inside an Accent, Band, Notice or solid colour card is a shade away
  from its words, so they read at 4.5:1 there too (#562). It was a shade
  nearer them.
- Links on a quiet (`muted`) or pressed-in (`inset`) card take a fifth of the
  words' colour, so one that only just passes on the page passes there
  (#562).
- A word longer than its card breaks inside it in Events, Locked link,
  Package stats and Top picks, and a pick's price goes below its words when
  there's no room beside them (#562).
- Link rows and buttons with a wavy, scalloped, zigzag or torn edge show
  their line and shadow (#561). A see-through or frosted one still shows none
  outside its shape.
- A long word stays inside the Membership, Booking, Map and Newsletter cards
  on a narrow phone, and initials are never half an emoji (#564).
- A long title in a buyer's purchases has the row's whole width on a phone,
  and the tick stays after the last word of a creator's name (#561).

## 0.32.5 (2026-12-25)

Fixes only (#557): a screen reader says whose photo is at the top of a page,
and a word ring no longer shows its separator twice.

**An app must change:** move `@levuche/ui` to `v0.32.5`. Nothing else is
required. A test that compares a page's stored HTML sees the photo's new
`alt`.

### Fixed

- The Profile's photo has the creator's name as its description (#501). It
  had none, so a screen reader skipped it. Initials, drawn when there's no
  picture, stay silent: the name is beside them.
- The word ring keeps one separator where its words meet (#502). Words typed
  with one at the start or the end, as `Tax • Raises • Roth •`, showed two
  side by side. This covers the ring's own separator and •, ·, ∙ and |.

### Added

- `THIRD_PARTY_NOTICES.md` says where the example pictures and other outside
  parts came from (#556). It ships with the package.

## 0.32.4 (2026-12-24)

Fixes only: a page with a Latest videos section no longer slides sideways on
a phone, and Latest posts' pictures stay square.

**An app must change:** move `@levuche/ui` to `v0.32.4`. Nothing else.

### Fixed

- Latest videos: each cover is as wide as its column, whatever the picture's
  own size. A large cover used to push the page wider than a phone.
- Latest posts: a picture keeps its square beside a long post. It used to
  stretch into a tall strip.
- Repository and Repositories: a long name with no place to break wraps in
  its card.

## 0.32.3 (2026-12-24)

One fix (#550): the newsletter sign-up's thank-you no longer promises an
email.

**An app must change:** move `@levuche/ui` to `v0.32.3`. Only an app that
emails a visitor who signs up to a newsletter (to confirm, or a welcome) has
more to do: it says so with `labels.sent` on `NewsletterBand`.

### Fixed

- The newsletter sign-up's thank-you no longer tells visitors to check their
  inbox, in all six languages. Most pages send them no email, so it now says
  "Thanks! Your sign-up went through."

## 0.32.2 (2026-12-24)

Fixes only (#546, #547): the Events section can be read on a phone, and a
screen that only checks a colour or draws a link no longer downloads the font
catalogue.

**An app must change:** move `@levuche/ui` to `v0.32.2`. Nothing else is
required. Its screens stop downloading the font catalogue where they only
check a colour or draw a link. Pages with an Events section draw its rows
differently, so an app that keeps drawings of its pages makes them again.

### Added

- `@levuche/ui/safe-color`: `isSafeColor` on its own, importing nothing.
  `isSafeColor` from `@levuche/ui` is the same check and works as before.

### Fixed

- Events in a narrow space, such as a phone or a card: each event's words
  keep room to read and its buttons go below them. The date was drawn over
  "Sold out" and the title was squeezed when both buttons showed.
  The date's and the place's icons keep their size when the words wrap.
- Locked link: the lock keeps its size when a long label wraps on a phone.
- Colour checks and links no longer bring the free font catalogue (over
  400 KB) with them. `isSafeColor` and `schemeTheme` lived in the theme's
  file and `anchorId`, which every link reads, in the rich text's, and both
  bring the catalogue, so a screen that used nothing else of it could still
  download it. Each is now in a small file of its own. The contrast checks (`colorHex`,
  `contrastRatio`, `contrastIssues` and the rest), backgrounds, badges, name
  styles, social links, surfaces, links and buttons are free of it too. The
  drawn sections and the theme still read it, since they draw its fonts.

## 0.32.1 (2026-12-23)

Fixes only (#540): a page's own uploaded fonts in text styles, font names
in any script, and an uploaded font over a free one of the same name.

**An app must change:** move `@levuche/ui` to `v0.32.1`. Nothing else to
keep working. To offer uploaded fonts in text styles, an app sends
`u:<name>` as a style's `family`. Levuche/app#1365, already in the app's
`dev`, uses these and moves its pin from the fix's branch to this tag.

### Fixed

- A page's own uploaded fonts in every place a font is picked
  (Levuche/app custom font fixes):
  - A text style (`TextStyle`: a card's styles, the page's styles and a
    section's own) takes an uploaded font by its family name as
    `u:<name>`, the way a rich text font mark does. `ownFontRefName` reads
    such a reference and `ownFontList` is the font list it draws with.
  - `isSafeFont` takes letters and digits of any script, as
    `isSafeFontFamily` does, so an uploaded font named "Größe" or "字体"
    can be the page's font. Before, a page's font list with such a name was
    dropped and the page fell back to its default font. Both also take the
    marks that join letters (Hindi vowel signs, an accent typed apart from
    its letter), which a name in Devanagari needs.
  - `CreatorTheme` writes the uploaded fonts' `@font-face` rules after the
    free catalogue's, so an uploaded font named like a free font ("Inter")
    is the one that draws when a page uses both.

## 0.32.0 (2026-12-22)

Custom fonts and rich text (#528): a free font catalogue of 75 families and
23 pairs in many languages, font references in every text setting, the
page's type scale, a section's own text styles with width and OpenType
features, rich text documents with underline, highlight, colour, font and
size, right-to-left pages, and uploads of up to 20 font families a page.
A section with its own custom style also keeps its content in its box
(#525).

**An app must change:** move `@levuche/ui` to `v0.32.0`. Code that used
`TextScript`'s `cjk` uses `japanese`, `han` or `korean`. Code that counted
font faces against `MAX_FONT_FACES` gets 80, not 8. Nothing else is
required: text that isn't a rich document reads as markdown as before, and a
page without fonts or a type scale draws as before. The app's side is ready
in Levuche/app#1306, which moves to this tag before it merges.

### Added

- Font width and OpenType features in text styles (ui#472,
  Levuche/app#1152). A text style (`TextStyle`, so a card's styles, the
  page's styles and a section's own) can set `width` (50 to 150 percent,
  drawn as `font-stretch`), `numbers` (`normal`, `tabular`, `oldstyle`),
  `smallCaps` and `ligatures` (`normal`, `none`, `fancy`). Each field is
  shown only when the style's font is a free font that has it
  (`catalogueChoicesWith`). The catalogue now says each family's `axes`
  beyond weight (`CatalogueAxis`: width, and optical size, which the
  browser sets by itself) and its `features` (`CATALOGUE_FEATURES`), and a
  file that keeps its width axis has a `stretch` range, which
  `catalogueFontFaceCss` writes as `font-stretch`. tokens.css has the
  section rules for the four new fields. A style without them draws exactly
  as before.

- Right-to-left pages and words (ui#471): `<CreatorTheme>` writes
  `dir="rtl"` for a page in Arabic, Persian, Urdu, Hebrew or another
  right-to-left language (`languageDirection`), and `<RichText>` gives a
  paragraph, heading or list item with Arabic or Hebrew letters
  `dir="auto"` (`hasRightToLeftLetters`), so it reads right to left on any
  page. Pages and words that aren't right to left keep the markup they had.
  `languageScript` gives the script a page language is written in, for an
  app's script warnings.

- Free fonts for more languages (Levuche/app#1153): the catalogue now has 75
  families and 23 pairs, with Gujarati, Bengali, Tamil, Arabic and Japanese
  families and pairs for each. `CATALOGUE_SCRIPTS` (and so
  `CatalogueScript`) gains `gujarati`, `bengali`, `tamil`, `arabic` and
  `japanese`. Japanese families come in about 120 files, one per slice of
  letters Google Fonts uses, so a page downloads only the slices its words
  touch; `catalogueFontFaceCss` draws one rule per file as before, and
  `catalogueFontPreloads` still picks the Latin file.
- `textScripts` now tells Japanese kana (`japanese`), Chinese characters
  (`han`) and Korean (`korean`) apart, and finds more Arabic letters.
  `missingScripts` counts a Japanese font as drawing Chinese characters, and
  a page in Urdu or Persian (`ur`, `fa`) as written in Arabic.

- Fields that take rich text (Levuche/app#1151): a `longText` setting with
  `rich: true` is drawn as rich text and can hold a rich document as well as
  markdown. Text blocks' `text`, quotes' `quote` and FAQ answers have it.
  `textProblem` counts a document by its words against `maxLength`, refuses
  one in a field without `rich` (`not-rich`), and one that can't be read,
  uses more than four fonts or is over `RICH_DOC_MAX_LENGTH` characters of
  JSON (`rich-problem`). The JSON Schema tells agents a rich field takes a
  document, with its marks, and allows `RICH_DOC_MAX_LENGTH` characters.
- Rich text documents (ui#468, ui#470, Levuche/app#1150). A text field can
  hold a rich document, saved as JSON in the same string
  (`{"v":1,"blocks":[…]}`, `RICH_DOC_VERSION`), for what markdown can't say:
  underline (`u`), a highlighter in the page's colour (`hl`), a colour
  (`color`, `#rrggbb`), another font (`font`, a reference such as `g:inter`,
  `heading` or `u:<own font name>`), a size (`size`: `small`, `large`,
  `xlarge`, in em) and a named style for a paragraph (`style`: `title`,
  `subtitle`, `body`, `small`). `parseRichText` and `<RichText>` read a
  document through `readRichDoc`, which keeps only known blocks and marks, a
  hex colour, a safe font reference, at most `MAX_RICH_TEXT_FONTS` (4) fonts
  a field (a fifth draws in the font around it) and a bounded number of
  nodes; anything else keeps its words without the mark. Text that isn't a
  document reads as markdown, exactly as before. `richDocText` saves blocks,
  `richDocFromMarkdown` turns markdown into blocks for an editor,
  `richTextFonts` lists a field's fonts (to load the free ones),
  `richTextProblems` says what's wrong before saving (more than four fonts,
  a document that can't be read), and `richTextIssues` warns about words in
  a colour too faint for their card or a font without their letters.
  `plainWords` reads a document's words, never its JSON. A title paragraph
  is reached by the type scale's title style
  (`:where([data-rich-style='title'])`, so its specificity is unchanged),
  a subtitle by the subtitle style, small print by the small style, with
  sizes of their own in `tokens.css` on a page without a scale. Nothing is
  required of an app: no field holds a document until it saves one.
- Font references and the free font catalogue (ui#463, Levuche/app#1135).
  A setting can name a font as `heading`, `text`, `d:<device font>`,
  `g:<catalogue family>` or `u:<uploaded font>`: `parseFontRef` reads one,
  `resolveFont(value, { uploads })` turns it into a font-family list and
  `fontRefCss({ font, weight, italic })` into CSS, snapping a catalogue
  family's weight to one it has and leaving out italic when it has none. A
  bare device id and a font list saved before references read as they
  always did; a reference to a font that doesn't exist keeps the font
  around it. `FONT_CATALOGUE` (61 families, Latin, Latin Extended and
  Devanagari) and `FONT_PAIRS` (15 pairs, 3 for Hindi) are a copy of the
  app's font build (`npm run fonts:catalogue` copies it again).
  `catalogueFontFaceCss(ids)` writes their `@font-face` rules from
  `fonts.levuche.page`, each with its script's `unicode-range`, and
  `catalogueFontsIn(values)` lists the families a page's values name.
  `SiteTheme.catalogueFonts` lists the catalogue families a page uses, and
  `font`, `headingFont`, `displayFont` and `highlightFont` also take
  `g:<id>` and `d:<id>`; `<CreatorTheme>` draws the rules for both. Nothing
  is required of an app yet: pages that use none of this draw exactly as
  before. The app's font security policy must allow
  `https://fonts.levuche.page` before a catalogue font loads
  (Levuche/app#1137).
- While a catalogue family loads, words wait in Arial, Times New Roman or
  Courier New sized to take the same room (`"<Family> Fallback"`, with
  `size-adjust` and ascent, descent and line gap overrides the app's font
  build measured), so nothing on the page moves when the family arrives.
  `resolveFont('g:<id>')` names it second, and `catalogueFontFaceCss`
  writes its rule beside the family's. `catalogueFontPreloads(fonts)` gives
  the upright Latin file nearest regular weight of each catalogue font in
  `fonts`, at most two, for `<link rel="preload">` (Levuche/app#1139).

- Readability warnings for text styles (ui#467, Levuche/app#1141):
  `textReadabilityIssues` warns about words too faint for their card,
  paragraphs under 14 px, small print under 12 px, letters 300 or lighter
  under 20 px, and a free font without the letters the words or the page's
  language use (`textScripts`, `missingScripts`), each with a fix.
  `typeScaleIssues` and `sectionTextStyleIssues` check the page's named
  styles and a section's own. Warnings only: nothing blocks saving.
- A section's own text styles (ui#466, Levuche/app#1141): BlockLook
  `textStyles`, one style per kind of words a section draws (titles, the
  lines under them, paragraphs, labels, names, large numbers, dates, quotes,
  captions, messages and prices, `TEXT_PARTS`), each a page style to start
  from (`role`) and any text style field over it. Drawn as `--ts-*`
  variables and `data-text-style` words that fixed rules in `tokens.css`
  read; a picked page style is drawn by the type scale's sheet. A card's
  own style still wins. In LOOK_SETTINGS as `textStyles` (one group per
  kind); `blockTextParts(id)` lists the kinds a section draws,
  `sectionTextStyleCatalogueFonts` the free fonts to load. A section with
  none writes nothing, so it draws exactly as before.
- The page's type scale (ui#465, Levuche/app#1141): `SiteTheme.typeScale`
  takes five named text styles, `title`, `subtitle`, `body`, `small` and
  `button`, and `<CreatorTheme>` draws them as one style sheet under the
  page (`data-type-scale`, `<style data-site-type>`), reaching each
  section's title, the titles inside it, its paragraphs, its small print
  and its buttons (`TYPE_ROLE_SELECTORS`). Large sizes shrink on phones
  (`scaleSizeCss`). A style's font skips sections with their own font, a
  card's own text style still wins, and a free font a style names is
  loaded with the page. `LOOK_TYPE_SCALES` offers a starting scale per
  look, drawn only once picked. Text styles also take a free font
  (`g:<id>` in `TEXT_STYLE_FONTS`), `lineHeight`, `case` and `italic`, and
  the weights 100 to 300. Nothing is required of an app: a page without a
  scale draws exactly as before.

### Changed

- `TextScript` no longer has `cjk`: use `japanese`, `han` or `korean`.

- A page can upload 20 font families (ui#481, Levuche/app#1144).
  `MAX_FONT_FAMILIES` is 20 and `MAX_FONT_FACES` rises from 8 to 80, four
  styles each. `cleanFontFaces` leaves out a face of a 21st family. A browser
  still fetches only the faces that words on the page use. An app that
  counted its own room against `MAX_FONT_FACES` gets ten times the room.

- A section with its own custom style keeps what's inside it in its box,
  with 1.5rem of room for a badge or a status across its edge. Something
  placed further out by the section's style is now cut at that edge. The
  section's style can no longer set `clip-path`, `overflow-clip-margin`,
  or an `overflow` other than hidden or clip on the section itself; what's
  inside keeps them. Sections without a custom style are unchanged.

## 0.31.0 (2026-12-22)

Five example pages show the column counts and sizes a page of tiles already
offers (#509), and Product in a list and Featured product draw better on a
phone and beside a taller section (#514).

**An app must change:** nothing is required to draw these. The app's test
that counts the pages of tiles in `EXAMPLES` sees 25, not 20 (the five pages
in columns), and levuche.com adds `COLUMN_EXAMPLES` to its gallery as it
does `SEASONAL_EXAMPLES`, so it lists 240 examples.

### Added

- Five example pages in columns (#509), as the owner asked: pages of
  tiles that show the column counts and sizes the grid already offers, each
  with its own theme and a big profile (136 px photo), and their own
  arrangement on a phone, a tablet and a computer: Lantern Letters
  (writers, two equal columns), Basil & Brass (food, three columns of 3, 4
  and 3), Quarry Press (art, five small tiles across), Clearwater Coaching
  (coaching, a wide column beside a narrow one) and Night Tram Sound
  (music, a mixed grid). They're `COLUMN_EXAMPLES` and the last pages of
  their categories in `EXAMPLES` (240 now). **An app must change:** nothing
  (the app finds them by slug); levuche.com adds `COLUMN_EXAMPLES` to its
  gallery as it does `SEASONAL_EXAMPLES`.

### Fixed

- Product in a list keeps whole words on a phone (#514): its words and price
  share a wrapping line, so a long price goes under the title instead of
  leaving it a letter a line, and a price written in words ("Pay what you
  want, from $1") wraps between them instead of being cut. An amount ("$12",
  "₹1,499") still stays on one line and draws exactly as before.
- A Featured product beside a taller section keeps its own height on a page
  whose rows fit their content, with no empty box under its button (#514).
  Other sections in a row still line up, and on a page of tiles it still
  fills its tile.

## 0.30.0 (2026-12-21)

Players from other sites play on a live page itself, with no script, and
there is an Amazon Music player (#495, #498). A page has one set of screen
widths, 768 and 1024 px, measured on the page (Levuche/app#1189); custom
style keeps a section in its place; SoundCloud is a social platform
(Levuche/app#1243); and narrow cards, the editor's frame, a picture tile's
caption and the example pages have fixes.

**An app must change**, and each entry below says how: let the players'
`<object>` pass its copy of the no-script check, and say that players play
on the page (#495); offer the Amazon Music section, and let its twelve
origins load wherever the app keeps its own list of players (#498); read
`GRID_BREAKPOINTS` wherever it turns the screen widths into pixels, and
expect a page saved before to take its phone and tablet arrangements at the
new widths (Levuche/app#1189); and expect a saved section style that moves
its section to be listed as refused CSS until it's fixed. An app may set
`--block-frame-headroom` where its editor already leaves room above the
first section (#489), and its social card's platform list can offer
SoundCloud (Levuche/app#1243). levuche.com serves the two sample files of
the example pages from `public/examples` (Levuche/app#1239).

### Added

- SoundCloud as a social platform (Levuche/app#1243): `soundcloud` in
  `SOCIAL_PLATFORMS`, its mark in `SOCIAL_ICON_PATHS` (Simple Icons, CC0),
  a social card that links from the name (`soundcloud.com/<name>`), and a
  link or social icon to soundcloud.com that draws the mark instead of a
  globe. **For the app:** the social card's platform list offers it.

- An Amazon Music player (#498, Levuche/app#1170), as the owner asked:
  the section `amazon-music-embed` (`AmazonMusicEmbed`, in the media pack,
  shaped like `DeezerEmbed`) and the service `amazonmusic`, so `LinkEmbed`
  plays an Amazon Music link too. `amazonMusicEmbed(link)` takes an album
  (`/albums/B0…`, with `?trackAsin=B0…` for one song of it), a song
  (`/tracks/B0…`), a playlist (`/playlists/B0…`) and a listener's own
  playlist (`/user-playlists/…`) on `music.amazon.com` and eleven country
  sites (`AMAZON_MUSIC_HOSTS`), and plays it from the country site the link
  is on, at `/embed/<id>/`. An artist's page and a podcast stay a plain
  link. Every one takes the `tall` shape. Nobody has seen Amazon's player
  in a page yet: look at it on dev before offering it. **An app must
  change:** offer the section (its name, line, group and drawing), and let
  the twelve new origins in `IN_PAGE_PLAYER_ORIGINS` load wherever it keeps
  its own list of players beside a live page's `object-src` and
  `frame-src`, which read the list.
- Players from other sites play on a live page itself, with no script
  (#495, Levuche/app#1170), as the owner asked: YouTube, Vimeo, Loom,
  TikTok, Instagram, Spotify, SoundCloud, Apple Music, Deezer, Apple
  Podcasts, and X and Threads posts. On a page that runs no script,
  `PlayFrame` draws its cover as the `<summary>` of a `<details>` (marked
  `data-player="in-place"`) and the player as an `<object>` inside it, which
  isn't drawn, so hasn't loaded, until the visitor's press opens it; the
  player then takes the cover's place. Until now the cover was a link that
  opened the other site in a new tab, and a player played in the page only
  in a sheet or pop-up. The visitor presses play once more in the player
  itself, and full screen stays on the other site, as in a sheet. Twitch
  keeps its link out, a player waiting for consent keeps its notice, the
  editor's preview keeps its still picture, and a page that runs script
  plays on the press as before. The eight player sections' `summary` now
  say they play on the page, and `noScriptProblems` lets an `<object>` from
  `IN_PAGE_PLAYER_ORIGINS` pass. **An app must change:** its copy of the
  no-script check lets the same `<object>` pass; its words that say a
  player opens the other site (a section's line, the help guide, what
  agents are told) say it plays on the page; and a live page that counts a
  press on play by the link's `ping` finds another way, since the cover is
  no longer a link. A live page already lets these players load in
  `object-src` and `frame-src`, for sheets.

### Changed

- Custom style keeps a section in its place: on the section itself it
  refuses position, offsets, z-index, transforms, animation and negative
  margins (what is inside keeps them); `content:` holds at most 3
  characters; and animations and transitions only run for visitors who
  haven't asked for reduced motion. **For the app:** a saved section style
  that used any of these now has issues, so it isn't drawn until fixed;
  the editor and Publish list them as for any refused CSS.
- One set of screen widths for a page (Levuche/app#1189): the grid, how a
  section lays out its items and Hide on all switch to a tablet at 48rem
  (768 px) and a computer at 64rem (1024 px), measured on the page, not the
  window. `GRID_BREAKPOINTS` is now `{ tablet: 48, desktop: 64 }` and
  `ITEM_SCREENS` `{ tablet: 48, computer: 64 }`. `SiteGrid` is now the
  page's `site-screen` container, so item counts and Hide on inside it
  measure the grid, and Hide on follows an editor's preview width.

  **Old pages:** between 672 and 767 px a page now gets its phone
  arrangement (it was the tablet one), and between 896 and 1023 px its
  tablet arrangement (it was the desktop one). Item counts take the phone
  count up to 767 px (it was 639 px). Hide on keeps 768 and 1024 px but
  counts the page's width, which is the window less the page's side space,
  so a window just over 768 or 1024 px can now count as the smaller screen.
  An app that turns these widths into pixels (picture sizes, an editor's
  preview) should read `GRID_BREAKPOINTS`.

### Fixed

- A picture link tile's caption over its picture takes two lines before it
  is cut, so a short name on a half-width phone tile reads in full
  (Levuche/app#1244). The chip's corners follow the block's inner radius.
- The example pages read true (Levuche/app#1239, #1240): every picture's
  description says what that picture shows (`pictureAlt`, from one list,
  `EXAMPLE_PICTURE_ALTS`); Spotify cards carry their address, so they draw
  with their button; audio and video play `/examples/sample-song.mp3` and
  `/examples/sample-video.mp4` instead of addresses that aren't there; a
  header's badge is a status, not a product's name; and every prefilled
  message is a whole sentence. **For levuche.com:** serve the two sample
  files from `public/examples`, beside the pictures.
- The editor's section buttons no longer cover the section they belong to
  (#489, Levuche/app#700): `BlockFrame`'s bar now stands on the section's top
  edge, all of it above the section, where it used to sit half over it and
  hid a profile's picture on a phone. A `SitePage` or `SiteGrid` that holds
  frames gets room above its first row for the bar (40 px, 52 px on a touch
  screen), and a `SiteGrid` section that stays in view stops that much
  lower, so no bar is cut off at the top of an editor that scrolls its
  preview. The live page is unchanged. **An app may change:** an editor
  whose page already has space above its first section sets
  `--block-frame-headroom` to what's still missing, or `0`; and a test that
  presses something just above a selected section should check the bar
  isn't over it now.
- A Featured product in a narrow card, as at half a phone's width, puts
  its button under the price with the words whole (#491, Levuche/app#1039): on
  one line with the price, the button was squeezed until "I'll take it"
  broke one letter a line.
- A card's icon, photo or pictures beside its words (`MediaBeside`, card
  media) go on top of the words when the card is too narrow to keep the
  words beside them, about 9rem. Before, a two-up Collection on a phone
  squeezed the words into a column a few letters wide, so ordinary words
  split ("chocolat / e", "Snickerd / oodles"). It is the row wrapping, so it
  follows the card's own width on every block that takes card media; a
  wide card looks as before. On a centred or end-aligned card the media on
  its own line follows the card's alignment. In a grid row taller than a
  card's words, the media and words now sit at the top of the card
  together instead of in its middle (app#1180).
- The editor's frame asks before it deletes a section from the keyboard: the first Delete or Backspace shows and says "Press again to delete", and a second press within 4 seconds deletes it (app#1183). New label `deleteAgain`.
- Words in a narrow card stay whole on phones (Levuche/app#1180). Every
  block's base rule was `overflow-wrap: anywhere`, which split short words
  such as "Instagram" in the detail of a two-up card at 320 to 390 px and
  let a grid squeeze an item below one word's width. It's now
  `overflow-wrap: break-word`: a word only splits when it alone is wider
  than its line. Addresses and emails that set `[overflow-wrap:anywhere]` on
  their own element keep it. The buy and order pages (`[data-checkout]`)
  keep `anywhere`, since a seller's long unbroken words there sit in flex
  rows that would otherwise widen past a phone.

## 0.29.0 (2026-12-18)

The ring of words around a creator's photo no longer overlaps the photo's
border, the dot where the ring closes has its space, and moving parts have
no pause button any more (ui#482, ui#490).

### Fixed

- `CreatorHeader`'s word ring sat right on the photo's outline, so the
  letters ran over the border, and more so with the photo's own ring and
  gap (`headerStyle`). The words now sit a small gap (`WORD_RING_GAP`, 6px)
  past whichever ring the photo has. `wordRingShape` takes a fourth
  argument, `reach`, and `WordRing` a `reach` prop, for how far the photo's
  ring reaches; `photoRingReach(look)` gives it for a header style. A ring
  of words grows a few px wider, and nothing else moves.
- The word ring's last separator sat right against the first word where
  the circle closes, because the repeated words were trimmed at the end.
  The ring now ends with a non-breaking space, so every separator has the
  same space on both sides (ui#490).

### Changed

- No pause button on any moving part, as the owner asked: the word ring,
  `TextStrip`, a scrolling `LogoStrip`, an autoplaying `ImageCarousel`, and
  a moving section or page background (`BackgroundPause` now draws an empty
  hidden marker). The no-script tick boxes for the strips and backgrounds
  are gone too. Motion keeps running, still holds off screen and on hover
  or focus where it did, and stays still for visitors who ask for less
  motion, as before.
- The settings `wordRingLabels` and the strips' `labels` stay so saved
  pages load, but show nowhere; their panel labels say so. The pause and
  play words stay in every language for the same reason.

Nothing is required of an app. A page that hid the ring's overlap with its
own custom CSS can drop that CSS once it moves to this version.

## 0.28.0 (2026-12-17)

Fifteen Christmas example pages and two Christmas themes. Nothing on an
existing example or theme moves. Nothing is required of an app; levuche.com
reads `SEASONAL_EXAMPLES` for its Christmas examples.

### Added

- Three Christmas example pages, made by hand from existing sections and
  added last in their categories (`SEASONAL_EXAMPLES`, also in `EXAMPLES`):
  Hollyberry Café (Local businesses: holiday hours on the map card, a
  Christmas menu made from Collection, a WhatsApp message button), Clove and
  Crumb Kitchen (Food: a Christmas baking guide to download) and For Sam,
  with love (Travel and lifestyle: pictures, a letter, a song and a video).
  `EXAMPLES` grows from 220 to 223; no earlier example moves. levuche.com
  reads `SEASONAL_EXAMPLES` instead of keeping its own copy.
- Two Christmas themes in `EXAMPLE_THEMES`, which the Christmas pages use:
  Christmas Eve (dark pine green with cranberry and gold, twinkling stars)
  and Snowfall (snowy white with berry red and pine, dots drifting down).
  They're theme data only, in no category's rotation, so no earlier
  example's theme moves. `EXAMPLE_THEMES` grows from 20 to 22.
- Twelve more Christmas example pages, made by hand from existing sections
  (`src/system/examples/christmas.ts`, added to `SEASONAL_EXAMPLES` after the
  first three): four that sell a digital product (Fireside Knits, Pine &
  Pixel, Calm Christmas Planner, Candlelight Carols), four shops with
  Christmas hours (Evergreen Flower Shop, Little Lantern Bakery, Juniper
  Books, Holly & Hue) and four pages for someone you love (Merry Christmas,
  Grandma; Our first Christmas; For Mum, from all of us; Twelve days of
  Maya). They use both Christmas themes. `EXAMPLES` grows from 223 to 235;
  no earlier example moves.

## 0.27.0 (2026-12-16)

A dark version of the page's heading colours, so a page that follows the
visitor's device can colour its headings and subheadings in both versions.
Pages saved before draw exactly as they did. An app must change: on an Auto
page, offer a heading and subheading colour for the dark version and check
each version's colour on that version.

### Added

- A dark version of the page's heading colours (Levuche/app#3): on an Auto
  page, `SiteTheme.darkHeadingColor` and `darkSubheadingColor` colour the
  headings and subheadings when the visitor's device is dark, and
  `headingColor` and `subheadingColor` become the light version's, so each
  version can have a colour that reads on it. Left out, the dark version
  uses the light one, as before. `headingColorIssue(color, theme, version)`
  checks one version's colour on that version alone. On an Auto page
  `data-heading-color` and `data-subheading-color` now name the versions
  that have a colour (`light dark`, `light` or `dark`); on a light or dark
  page they stay empty. **An app must change:** on an Auto page, offer a
  colour for each version, check each with
  `headingColorIssue(color, theme, version)` and save the dark ones with the
  page's theme.

## 0.26.0 (2026-12-16)

Own icons on link rows and card buttons, and page and section backgrounds
that keep their picture's focal point in view. The package is now under the
PolyForm Noncommercial License 1.0.0, and pull requests are merged from the
Levuche team only. Pages saved before draw exactly as they did. An app must
change: offer an upload beside the icon from the set on link rows and card
buttons, clean it with `cleanOwnIcon`, show its problem's words when it
refuses a file and save the cleaned `svg`; let the creator tap a background
picture to set its point and save it as `{ src, focus }`. The entries below
say what each change asks of an app.

### Added

- Own icons (ui#325, Levuche/app#1002): a link row's `iconSvg` and a card button's `iconSvg` draw an SVG the creator uploads, in the tile's or the button's own colours. An emoji wins over it on a row; it wins over the icon from the set. `cleanOwnIcon(text)` rebuilds the file from its plain shapes (paths, circles, rectangles, lines, polygons) in `currentColor`, keeping strokes, moves and sizes, and refuses a file with a script, a handler, a link elsewhere, text or a picture, with a `problem` and words for it in `OWN_ICON_PROBLEM_WORDS`. The cleaned text is at most `OWN_ICON_MAX` (8000) characters; `<OwnIcon />` draws it, decorative, and a value that isn't a clean icon draws nothing. The new `iconSvg` text kind checks it in `fitsSetting` (`not-an-icon`), and the JSON schema says what it holds. Pages saved before draw exactly as they did. An app must change: offer an upload beside the icon from the set on link rows and card buttons, run the file through `cleanOwnIcon` in the editor, show the problem's words when it refuses one, and save the cleaned `svg`.

### Changed

- A page or section background keeps its picture's focal point in view (ui#326, Levuche/app#1001): a picture background, and a video background's still and clip, are placed on the `focus` saved with the picture, over the `position` word. `picturePosition` gives the position for either. A background saved before, or one whose picture has no point, draws as it did. An app must change: let the creator tap a background picture to set its point, as for other pictures, and save it as `{ src, focus }`.
- The licence is now the PolyForm Noncommercial License 1.0.0 (`LICENSE.md`, `NOTICE`): free for noncommercial use; any commercial use needs a commercial licence from Jagodana LLC. It replaces the "free to use, with no reselling" licence.
- Pull requests are now merged from the Levuche team only, until there is a contributor agreement. Ideas and fixes from outside the team go in issues (`.github/CONTRIBUTING.md`).

## 0.25.0 (2026-12-15)

A Share and earn card for a creator's own affiliate program, heading and
subheading colours for the whole page, footer and policy words in six
languages, and more players in the media sections: a YouTube section plays
a playlist, and the any-link section plays Apple Podcasts and Twitch and
shows posts from X and Threads. The Discount code card fits a 320 px phone,
the pay what you want box keeps to the product's limits, and the moving
parts of Scrolling words, a scrolling Logo strip and a smooth progress bar
are marked for the layout checks. Pages saved before draw exactly as they
did. An app must change: offer the Share and earn block on pages whose
affiliate program is open and pass the program to it; offer, check and save
the two heading colours with the page's theme; draw the footer and its
policy links from the new words in the page's language; add
`https://embed.podcasts.apple.com`, `https://platform.twitter.com` and
`https://www.threads.com` to the levuche.page Worker's `PLAYER_ORIGINS`,
let `player.twitch.tv` and `clips.twitch.tv` in `frame-src`, and name Apple
Podcasts, Twitch, X and Threads on its privacy page; pass a pay what you
want product's least and most amounts. The entries below say what each
change asks of an app.

### Added

- Heading and subheading colours for the whole page (ui#444, Levuche/app#3):
  `SiteTheme.headingColor` colours the creator's name and section titles
  (`h1`, `h2`), and `subheadingColor` the titles inside sections (`h3` to
  `h6`). A heading given another colour (the accent, a name tint, the softer
  text) keeps it, and so do headings on a card with its own fill, a coloured
  tone or a section with its own colours, which lookProps now marks with
  `data-own-colors`. `headingColorIssue(color, theme)` says when one
  wouldn't read. Left out, every page draws as before. **An app must
  change:** offer both colours in the design panel and to agents, check them
  with `headingColorIssue`, and save them with the page's theme.
- Footer and policy words for the creator page, in six languages under
  `props` (ui#443, Levuche/app#10): the creator's own policy links by kind
  (`privacyPolicy`, `termsPolicy`, `refundPolicy`, `legalNotice`),
  Levuche's small print (`levucheTerms`, `levuchePrivacy`,
  `cookiePolicy`) and `reportPage`. **An app must change:** draw
  `SiteFooter` and `LEGAL_LABELS` from these with the page's language,
  so a page in German no longer shows an English footer.
- `ShareAndEarn` (`share-and-earn`, Offers, core pack) invites fans to
  join the creator's own affiliate program from the page (ui#430,
  Levuche/app#1018): a title (default "Share and earn"), the creator's
  description, what an affiliate earns ("Earn {percent} on every sale you
  bring") and one link to the program's join page in the app ("Join the
  program", or "Apply to join" when the creator approves each fan). The
  app passes `program` (`joinHref`, `rate`, `joining`); with none the card
  draws nothing. Words in six languages under `shareAndEarn`. An app must
  change: offer the block on a page whose program is open or by approval,
  and pass the program from Sales > Affiliates (Levuche/app#1022).
- The YouTube video section plays a playlist (Levuche/app#12). A
  playlist's own link (`youtube.com/playlist?list=…`) plays it from its
  first video through `youtube-nocookie.com/embed/videoseries`, and with no
  script its button opens the playlist on YouTube; a playlist's link has no
  video to take YouTube's picture from, so it shows the cover picture or
  none, and ignores `start` and `vertical`. A video's link inside a
  playlist (`watch?v=…&list=…`) plays that video, then the rest of the list.
  `embedFor` does the same, and the new `youtubePlaylistId` reads the list
  id (12 to 64 letters, digits, `-`, `_`; a visitor's own WL and LL lists
  never count). **An app must change:** nothing, but an app that checks a
  YouTube section's `video` with `youtubeId` alone should take
  `youtubePlaylistId` too, or it turns playlists away.
- The any-link section (`LinkEmbed`, and `embedFor`) plays Apple Podcasts
  and Twitch links (Levuche/app#12). `applePodcastsEmbed` reads a show
  (`podcasts.apple.com/us/podcast/name/id123`, a tall player) or one
  episode of it (`?i=456`, a slim one) by id, and plays it from
  `embed.podcasts.apple.com`, in a sheet too. `twitchEmbed` reads a past
  broadcast (`twitch.tv/videos/123`, with `?t=1h2m3s` to start there) or a
  clip (`twitch.tv/name/clip/Slug`, `clips.twitch.tv/Slug`); a channel's own
  address stays the Live status block's. Twitch's player must be told which
  site it's on, so its `Embed` carries `host: 'parent'` and `PlayFrame`
  (new `host` prop) puts the page's host in when play is pressed, through
  the new `hostedSrc`; with no script, and in a sheet, its button opens the
  video on Twitch. `EMBED_SERVICES` gains `applepodcasts` and `twitch`,
  `OUTSIDE_SERVICES` gains `applepodcasts` (Twitch's hosts gain
  `clips.twitch.tv`), and the any-link section's privacy note lists both.
  **An app must change:** add `https://embed.podcasts.apple.com` to its own
  copy of `IN_PAGE_PLAYER_ORIGINS` (the levuche.page Worker's
  `PLAYER_ORIGINS`, which a test checks against this list), let
  `player.twitch.tv` and `clips.twitch.tv` in `frame-src` wherever a page
  with script plays players, and name Apple Podcasts and Twitch on its
  privacy page.
- The any-link section (`LinkEmbed`, and `embedFor`) shows a post from X
  or Threads (Levuche/app#12). `xPostEmbed` reads a post's id from
  `x.com/name/status/123` (or `twitter.com`, `mobile.twitter.com`,
  `x.com/i/web/status/123`, or a photo or video link inside the post) and
  shows X's own embed page, `platform.twitter.com/embed/Tweet.html`, with
  "do not track" on. `threadsPostEmbed` reads `threads.com/@name/post/Code`
  (or `threads.net`) and shows `www.threads.com/@name/post/Code/embed`.
  Both load only on press, upright like an Instagram post, and play in a
  sheet too; with no script the button opens the post. `EMBED_SERVICES`
  and `OUTSIDE_SERVICES` gain `x` and `threads`, and the any-link
  section's privacy note lists both. **An app must change:** add
  `https://platform.twitter.com` and `https://www.threads.com` to the
  levuche.page Worker's `PLAYER_ORIGINS`, as for Apple Podcasts above.

### Fixed

- The moving row of Scrolling words and of a scrolling Logo strip, and the
  slid-back fill of a smooth bar in Goal and Progress bars, carry
  `data-layout-ignore`, so the layout checks on levuche.com and in the app
  leave out what's clipped on purpose (ui#428). Nothing looks different.
  An app or site can take these parts out of its own list of known
  problems once it uses this release.
- The Discount code card puts its Copy button under the code when the card
  has under 20rem of room, as on a 320 px phone, so the words and the code
  keep the card's whole width instead of breaking into a word a line
  (ui#429). Wider cards look as before. Nothing for an app to change.
- BuySummary's pay what you want box takes `amount.min` and `amount.max`,
  so the browser holds the buyer to the product's own limits instead of
  `min="0"` and no most (Levuche/app#1038, ui#433). Without them the box
  keeps `min="0"`. An app must change: pass the product's least and most
  amounts as `amount.min` and `amount.max`, and keep checking the amount on
  the server.

## 0.24.0 (2026-12-15)

Selling services, shipped goods and event tickets from a creator's page.
A new service card sells a call, a review or a custom piece; a shipped
product shows its pictures, options, stock and shipping; the buy page asks
a buyer's questions, takes a size or colour, a country and a way to ship,
and shows an event's date, place and tickets left; and the order page
follows a booking, a ticket with its QR code, a service and a parcel, with
pages to cancel or move a booking. A video background stops while the tab
is hidden. Pages saved before draw exactly as they did. An app must
change: offer only event products in an event card's product picker; add
the service card to the section picker for pages that sell; pass the new
product fields to the cards, the buy page and the order page, and check
every posted answer, option, country, shipping pick, tier and quantity on
the server; serve the cancel and move pages for bookings. The entries
below say what each change asks of an app.

### Added

- An event card's product setting takes event products only (ui#196):
  `itemKinds: ['event']`, as a booking card takes bookings. An app must
  change: offer only event products in the event card's product picker
  (Levuche/app#345).

- Bookings and tickets on the order page (ui#195, ui#198). `OrderSummary`
  takes `booking` (`start`, `end`, `timeZone`, `buyerTimeZone`, `online`,
  `venue`, `city`, `joinHref`, `over`, `length`, `moved`, `moveHref`,
  `cancelHref`, `rule`): the buyer's time, then the creator's, length,
  place or "Online", and once paid and not over Join online, Add to
  calendar, the rule and Move and Cancel links. It takes `ticket` (the
  same time and place fields plus `tier`, `quantity`, `code`): the event's
  time, both zones when online, tier and how many, Add to calendar, and
  the code as a 224 px QR code with the code in text (`ticketCode` keeps
  only plain codes up to 200 characters). New state `cancelled` for one
  called off with nothing back. New `OrderCancel` (the confirm page, a
  POST form) and `OrderMove` (times to pick from, passed in as `times`,
  then a POST form to confirm `to`). Words in six languages, new group
  `orderChange`. An app must change: pass `booking` or `ticket` on
  `/order` from the order (the join link only once paid), `state: 'cancelled'`
  for a cancel with no refund, and serve the cancel and move
  pages with these components, checking every post.

- The buy page for tickets (ui#197). `BuySummary` takes `event`
  (`start`, `end`, `timeZone`, `online`, `venue`, `city`,
  `buyerTimeZone`): the event's date and time where it happens, with its
  UTC offset, and its place or "Online", under the product and also on a
  closed page. For an online event whose clock differs where the buyer
  is, "Your time: …" follows. `left` says "{n} left" (`leftCount` keeps
  only 1 to 99,999). Every closed state, `sold-out` and `ended` too, keeps
  the event shown. `spanInZone` (calendar) moves an event's moments onto
  another zone's clock. Words in six languages. An app must change: on
  `/buy` for an event product, pass `event` from the product (and
  `buyerTimeZone` when the request carries one), `left` from what's left,
  `choices` for tiers and `quantity`, and `state: 'ended'` once the event
  is over (app#345 E-S2: the buy page, not the card, says sold out or
  over).

- What a buy page asks before paying, with no script (ui#204, ui#206).
  `BuySummary` takes `axes` (a product's size and colour, radio groups
  posted as `option.<name>`, sold out values turned off), `questions`
  (up to 5, each a plain field posted as `q.<key>`: a line, a box, radio
  buttons or a link), `deposit` ("Pay {now} now and {later} when it's
  delivered"), `deliveryLine`, `country` (a list posted as `country`, with
  an Update button that posts `refresh=1`) and `shipping` (ways to ship
  posted as `shipping`, or "{seller} doesn't ship to {country}" with no
  Continue). `values.answers` and `invalid.answers`, `invalid.options`,
  `invalid.country` and `invalid.shipping` draw the form again. Words in
  six languages under `buyDetails`; the parts are exported from
  `molecules/buy-details`. A buy page without them draws as before. An app
  must change: pass them from the product, answer `refresh=1` by drawing
  the page again with the shipping for the posted country, and check
  every answer, option and shipping pick on the server.

- A shipped product's pictures, options, stock and shipping (ui#205).
  `FeaturedPack` takes `images` (up to 6, with alt words), shown as a row
  of pictures that swipes and snaps with no script, and `PackGrid` shows
  each product's first. Both take `options` (up to 3 ways it comes, each
  a name and its values, shown as text), `stockLeft` with `lowStockAt`
  ("Only {n} left" at or under it), `shippingLine` (the app's words) and
  `priceFrom` ("From {price}"; `Price` gained `from` for it). All are
  app-owned (`PRODUCT_FACTS_APP_ONLY`), with words in six languages under
  `productFacts` (`productLabels`). `ItemSell` gains `optionValues`: up
  to 3 keys and values, each matching `OPTION_VALUE`, kept by
  `cleanSellRef` only when all of it is valid. A product without them
  draws exactly as before. An app must change: pass the new fields from
  the product, and map `optionValues` to its variant and check them again
  on the buy page.
- The order page follows a service and a shipped order (ui#204, ui#206).
  `OrderSummary` takes the states `requested`, `in-progress`, `late` and
  `delivered`, the buyer's `answers`, the seller's `note`, the rest of a
  deposit as `balance` (Pay the rest, a plain form), and for goods
  `items`, `shippingMethod`, `shipsTo`, `shipments` with tracking links and
  a `returnForm` slot. New page words `orderDetails` in every language. An
  app passes these when it sells services or goods; orders it already
  shows draw as before.

- `ServiceCard` (`service-card`, Offers, core pack) for selling a service
  through BuildBase (ui#203): a call, a review, a custom piece. The
  creator types the title, detail, picture, "What you get" (up to 6
  lines) and the button words (default "Request"); the app gives the
  price, up to 3 `tiers` ("From {price}" when their prices differ),
  `deliveryDays`, `slotsLeft` with `lowSlotsAt` ("Only {n} left") and
  `deposit`. The press is a link to `buyHref` only, and the closed states
  use service words ("Not taking requests right now",
  `SERVICE_SELL_LABELS`). Words in six languages under `serviceCard` and
  `serviceClosed`. An app must change: add the block to its section
  picker for pages that sell and pass the app-owned fields from the
  product.

### Fixed

- A video background stops while the visitor's tab is hidden and plays on
  when they come back (app#3). `BackgroundPause` stops only the clips that
  were playing, so one paused with its button stays paused. A drift needs
  nothing, as browsers don't run CSS animations in a hidden tab. Nothing
  for an app to change.

## 0.23.0 (2026-12-14)

Page looks that common link-in-bio templates use, selling from a creator's page with
plain links, and fixes in words and screen readers. A page or section
picture now goes from the photo as it is to fully covered, with a fade from
one side and a blur; a player in a sheet plays in the page with no script;
link rows and buttons take shadows, see-through and frosted fills and
shaped edges; backgrounds take grain, a slow drift and a looping video. For
selling: each product gets its own buy page, the buy and order pages say
more, a tip jar, a pricing table's monthly and yearly switch and free
products work with no script, course, event and booking cards sell from
their product, a buyer picks a booking's time on the buy page, and there
are pages for a buyer's course, lessons, purchases and membership. Also:
sections, card styles and badges take their own dark colours, link rows and
card buttons take icons from a set, a picture keeps a focal point, sheets
can slide away, and the link list and tech stack take the shared list
layouts. Pages saved before draw exactly as they did, apart from fixes
listed below and a tip jar's amounts, which are now in the currency's minor
units. `SocialCard` no longer takes `headingAs`, and the tip jar's
"Currency sign" and "Picked at first" settings are gone. An app must
change: build every `buyHref` with `buyPath` and keep `appPagesOnly`
sections off a creator's page; follow each selling entry below for the tip
jar, pricing table, lead magnet, course, event and booking cards, the
booking times and the buyer pages; let the in-page player origins load in
its live page's `object-src` and `frame-src`, and video in `media-src`; to
offer the new settings, show them in the editor and design panel and pass
`behind` to the row and button contrast checks. The entries below say what
each change asks of an app.

### Added

- A pick-one list and a quantity box on the buy page (ui#204, ui#206,
  ui#197). `BuySummary` takes `choices` (a `label` and up to 12
  `options`, each a `value`, `name`, and optional `price`, `detail` and
  `soldOut`, with one `selected`) drawn as radio buttons posted as
  `variant`, and `quantity` (`min`, `max` up to 999, `value`) drawn as a
  number box posted as `quantity`, with "Up to {max}" under it. Both come
  first in the form, before name and email; `invalid.variant` and
  `invalid.quantity` say what to fix. A sold-out option can't be picked
  and says so. `cleanBuyChoices` and `cleanBuyQuantity` drop what the
  page can't draw, and the pieces (`BuyChoicesField`, `BuyQuantityField`,
  `BuyRadioGroup`) are exported for the order and booking pages to reuse. Words in all six page
  languages under `buyOptions`. An app must change: pass `choices` and
  `quantity` when a product has tiers or a stock count, and read and
  check `variant` and `quantity` on the posted `/buy` form; the page
  decides nothing about price or stock.
- Free products from a creator's page with plain links only (ui#192). A
  `LeadMagnet` given a free product in `sell` draws one "Get it free" link
  to `buyHref` (`SellButton`, `action="claim"`) and no form, so the block
  no longer needs a script; with no product it is the email form as
  before, and its new `sellLabels` setting holds the words about getting
  it. `BuySummary` takes `mode: 'claim'` (type `BuyMode`): "Free", the
  terms without refunds, no amount or tax, and Get it free. It also takes
  `honeypot`, a hidden box only bots fill in, and `newsConsent`, an
  unticked box for the seller's news posted as `newsConsent=yes`.
  `OrderSummary` takes `state: 'check-email'`. New words in every page
  language: `buySummary.free`, `claimTerms`, `claimEmailHint`, `claim`,
  `honeypot`, `newsConsent`, `orderSummary.checkEmail`, `checkEmailHint`
  and `props.getItFree`. An app must change: pass the free product as the
  lead magnet's `sell` with its `buyHref`; draw that page with
  `BuySummary` `mode: 'claim'`, drop any claim whose honeypot is filled,
  send the link by email, then show `OrderSummary` `state: 'check-email'`;
  read `newsConsent=yes` only as the fan's yes to the creator's news.

- A course card's outline and free lesson (ui#201). `outline`, from the
  app, lists the course's first five modules with their lessons under
  "What's inside", then "And {n} more"; `previewHref` links to a lesson
  anyone can watch ("Watch a free lesson"). `lessons` and `duration` are
  now `fromProduct: 'sell'`, like the price, so a card with a product
  marks them as the product's. A card without them draws as before. An app
  must change: pass `outline` and the product's lessons and length to a
  course card that sells (Levuche/app#347), offer `previewHref` in its
  editor, and treat `lessons` and `duration` as locked with a product
  (`NumberSetting` now takes `fromProduct`).

- An event card that sells tickets from its product (ui#196, app#345).
  With `sell`, the title, start, end, time zone, venue, city and the new
  `online` setting are the product's event (`fromProduct: 'sell'`, which a
  `dateTime` and a `toggle` setting can now carry), marked as the product
  in edit mode. "Get tickets" is a plain link to the buy page; Sold out is
  left to the buy page, so with a product the toggle is ignored and a
  published `sold_out` keeps the link. `online` says "Online" (a new
  `eventCard.online` word in every language) in place of the place. A new
  app-only `priceLine` draws the app's "From" price under the place. A
  setting's `when` can now be `{ field, blank: true }`: shown only while
  that field is empty, as the Sold out toggle without a product. An app
  must change: fill the event facts and `online` from an event product and
  lock them in the panel, honour `when.blank` in its panel, pass
  `priceLine` written from the product's lowest price, and stop passing
  `sold_out` for an event card it expects to close (the buy page refuses).

- The course pages a buyer reads, `CourseOutline` and `LessonPage`
  (ui#202). The outline shows "{done} of {total} done" and each module's
  lessons as open, done, a free preview or locked with the day it opens,
  each lesson that opens a link. A lesson shows its video on the browser's
  own player with captions (or a link to watch it on another site), its
  text, its files as download forms, Mark as done or not done as a form,
  and previous, next and back links. A locked lesson shows only its name
  and the day it opens. Neither runs a script or is a block. Words in all
  six languages (`courseOutline`, `lessonPage`). An app must change: draw
  them on the course and lesson pages, give each lesson's state for the
  buyer, and answer the progress and file forms (Levuche/app#347).

- PricingTable's Monthly and Yearly switch works with no script (ui#199).
  Each plan draws both periods, each in a `data-period` wrapper with its
  own price, lines and buy link, and the radios show one with CSS, so the
  table no longer carries `needsScript` and a live page can show it.
  `period` and `onPeriodChange` still let an app own the switch. A plan
  takes `yearlySellState`, `amount` and `yearlyAmount` (minor units, for
  the saving: `yearlySavingFromAmounts`), and `trialLine`, `renewsLine`,
  `yearlyTrialLine` and `yearlyRenewsLine`; `MembershipCard` takes
  `trialLine` and `renewsLine`. All are app-only. `Segmented` takes
  `defaultValue` for a choice the browser keeps, and the no-script check
  accepts a radio marked `data-css-switch`. An app must change: let the
  table on live pages, sell the monthly and yearly prices of one item,
  give the amounts and the trial and renewal words, and copy the radio
  rule into its own no-script check (`src/test/no-script.ts`).

- The buyer's own area (ui#200): `AccessRequest` (sign in with an emailed
  link: the email form, busy, "If you bought here, a link is on its way",
  the link's Continue page and an old link), `BuyerAccount` ("Your
  purchases from {seller}" with each purchase's kind, state and link, and
  Sign out), `SubscriptionManage` (a membership's tier, status and next
  charge; Pay now after a failed payment; switch tier through a preview of
  today's charge; cancel at the end of the period, or keep it while it's
  ending) and `MembersArea` (the members-only sections with the tier, a
  community link and Manage your membership). Like the order page they run
  no script and write no block: every step is a link or a form that posts
  to a same-site path. New page words `accessRequest`, `buyerAccount`,
  `subscriptionManage` and `membersArea` in every page language. An app
  must change: serve these pages and answer their forms
  (Levuche/app#381 for signing in and the purchases page,
  Levuche/app#384 for the membership and members pages).

- A booking card that sells (ui#193). With `sell`, a booking's length
  (`duration`) comes from its product like its price (`fromProduct:
'sell'`) and is marked as the product in edit mode, the press says "See
  times" (in every page language; `buttonLabel` still wins) and links to
  the buy page, where the buyer picks a time, and `policyLine` shows one
  line of the booking's rules under the price. Product settings can take
  only some kinds of product: `itemKinds` on the setting, from
  `ITEM_KINDS` (`download`, `tip`, `free`, `booking`, `event`,
  `membership`, `course`, `service`, `physical`), with `productKinds`,
  `itemKindFits` and `sellSettingsFor`; `BookingCard` and `SlotPicker`
  take bookings only. A card without `sell` draws as before. An app must
  change: map each item type to a kind, filter the product picker by the
  setting's `itemKinds` and refuse any other kind in its server check
  (gate `sell-kind`), fill `duration` from the product, and pass
  `policyLine` from the booking's rules.

- Picking a time on the buy page, with no script (ui#194). `BuyTimes`
  draws a booking's free times as days and times, each a link the app
  builds (`?day=`, `?slot=`), grouped in the buyer's zone with the
  creator's time beside each when their clock reads differently, with
  Earlier and Later dates (`?from=`) and a plain GET form to change the zone
  (`tz`). `BuySummary` takes `booking` (the picked time in both zones, its
  length and Change time, sent as `slot`) and two new states, `no-times`
  and `ended`. Words in every page language (`buyTimes`, and new
  `buySummary` words). The no-script check now accepts a GET form to a
  path on the site. An app must change: draw `BuyTimes` on a booking's buy
  page with the slots it reads and its own links, pass `booking` once a
  time is picked, read `slot` from the form, and pass `no-times` or
  `ended` when they hold.

- Selling downloads from a creator's page with plain links only (ui#188).
  A section that sells several products now says so in the registry,
  `buyPages: 'each'` (`pack-grid`, `collection`, `pricing-table`), and
  `buyPath(section, product)` builds each product's own buy page,
  `/buy/<section>/<product>`; one product, `buyPath(section)`.
  `payWhatYouWantPrice({ minimum, suggested }, words)` writes a pay what
  you want price as "{suggested} or more" or "From {minimum}", with new
  words `sell.orMore` and `sell.fromMinimum` in every page language.
  `pack-checkout` carries the new registry flag `appPagesOnly`: it posts
  a form, so it never goes on a creator's page, whose buy page holds the
  consent box. The "Checkout on another site" help no longer names the
  selling service, and "Words when it can't be bought" is now "Words
  about buying", as it holds the price words too. An app must change:
  build every `buyHref` with `buyPath`, one per product where `buyPages`
  is `'each'`; keep `appPagesOnly` sections out of a creator's menu and
  refuse them there; write pay what you want prices with
  `payWhatYouWantPrice`.
- A tip jar that works on a creator's page, with no script and no form
  (ui#191). `TipJar` is now a Server Component: each amount is a plain
  link to the item's buy page (`buyHref?amount=<minor units>`), "Other
  amount" links to `otherHref` or the buy page, and a sold-out or closed
  item shows one label in BuyLink's words. Its `amounts` are in the
  product's minor units, written in the product's currency
  (`currencyCode`) and the visitor's `locale`; the "Currency sign" and
  "Picked at first" settings are gone, and a new tip jar starts at 300,
  500 and 1000. New helpers: `tipAmounts`, `minorAmount`, `minorDigits`
  (ISO 4217 minor digits; `SaleSplit` now reads amounts with it too, so
  an IDR split is no longer off by 100). An app must change: pass
  `buyHref`, `currencyCode` and `sellState` to the tip jar on a creator's
  page, and have the buy page read `?amount=`; multiply the amounts of a
  tip jar saved before by the currency's minor unit (100 for USD, 1 for
  JPY) when its product is set; use `TipJarForm` (the old form, with
  `onSubmit`, `action` and `status`) on its own pages that run a script.
  With no buy page, as in the editor's preview, `TipJar` still draws the
  old form, and a typed `currency` gives way to the product's.

- Grain, a slow drift and a looping video for any section's background
  and the page's (ui#368, ui#321, ui#367). `pattern: 'grain'` draws fine
  dark and light specks from numbers alone, with `grainSize` (40 to 240
  px) for the tile. `drift` (`up`, `down`, `start`, `end`) and
  `driftSpeed` (`slow`, `slower`, `slowest`) move dots, grid, waves, grain
  or a glow a few dozen px and back over 30 seconds. `type: 'video'` plays
  a muted clip (`video`, MP4 or WebM, up to 15 s and 8 MB) round and round
  over its still (`src`), under the same cover, fade and blur as a
  picture. Anything that keeps moving comes with a pause button
  (`BackgroundPause`, with words in every page language), and stays still
  for visitors who ask for less motion; the clip isn't fetched for them or
  for a device that asks to save data. A background saved before draws
  exactly as it did. An app must change: offer the new fields in its
  editor, check an uploaded clip's type, length and size against
  `VIDEO_BACKGROUND_TYPES`, `MAX_VIDEO_BACKGROUND_SECONDS` and
  `MAX_VIDEO_BACKGROUND_BYTES`, and let video load from its media host in
  its security rules' `media-src`.

- A badge's own colour in dark mode (ui#324). `tag.darkColor`, kept only
  with a `color`, is the badge's colour on an Auto page when the device is
  dark and in the editor's dark preview. A filled badge's words are worked
  out to reach 4.5:1 on it; a tint or a line keeps the page's words. The
  page-wide badge look (`sectionDefaults.badge`) takes it too, and the
  editor and agents get it as a colour just after the badge's colour.
  Without it, a badge draws as before.

- The link list on the shared list layouts (ui#284). `itemLayout` takes
  `shape` (the default, every shape drawn exactly as before, with
  `columns`) or `stack`, `grid`, `carousel` and `masonry`, for rows,
  square tiles and chips alike, with `perPhone`, `perTablet`,
  `perComputer`, `peek`, `arrows` and `dots`. Left unset, the counts are
  the shape's own: rows 1, 2 and 3, square tiles 2, 3 and 4, chips 3, 4
  and 6. `columns` shows only with `shape`. New exports: `LINK_LAYOUTS`,
  `LINK_SHAPE_LAYOUTS`, `linkLayout`, `linkLayoutSettings`,
  `LinkLayoutName`. Nothing to change in an app: a saved link list draws
  as before. Its name is read once, on the navigation, in every layout.
- Shadows, see-through and frosted fills, and shaped edges on link rows
  and buttons (ui#365, ui#366). `rowStyle` (link list and link card rows)
  and `buttonStyle` (every section's buttons) take `shadowColor`,
  `shadowOpacity`, `shadowBlur`, `shadowX` and `shadowY`, as a section's
  surface shadow does, soft or hard; a hard shadow (blur 0) moves in as the
  row is pressed. `fillOpacity` and `frost` make the fill see-through and
  blur what's behind it; under 60 percent a row keeps the page's own words.
  `edge` (`wavy`, `scalloped`, `zigzag` or `torn`) and `edgeDepth` shape
  the top and bottom edges, with the fill, line and shadow following the
  shape, the same on every visit; the row keeps its HTML, tap size, words
  and focus ring. `rowStyleIssue` and `buttonStyleIssue` take `behind`, to
  read a see-through fill over what's behind it. New exports:
  `EDGE_SHAPES`, `FILL_EFFECT_LIMITS`, `DEFAULT_EDGE_DEPTH`,
  `SEE_THROUGH_INK_FROM`, `cleanFillEffects`, `fillEffectFields`,
  `fillEffectVars`, `fillAsSeen`, `atStrength`, `EdgeShape`, `FillEffects`.
  A page saved before writes and draws exactly as it did. An app must
  change: nothing to keep pages as they are. To offer the settings, the
  editor shows the new fields of the row and button style groups (their
  `when` hints say when each shows), and passes the page or section colour
  as `behind` to the contrast checks.

- `sectionContrastIssues(theme, look)` checks a section's own colours
  (`colors` and `darkColors`, ui#324) over the page's, like
  `contrastIssues` does for the page: each faint pair with a `label`, the
  colour to `change` and a `suggestion` that passes. On an Auto page the
  dark version is checked too, so a section whose light text stays on a
  dark device is caught `inDark`, with the `darkColors` key to set. Only
  pairs with one of the section's colours are listed, and a section with
  none has no issues. Nothing draws differently.

- A card style can have its own colour in dark mode (ui#324, third step).
  `surface.darkColor` (and `darkColor2` for a gradient's end) is what the
  card uses on an Auto page when the visitor's device is dark, and in an
  editor's preview of the dark version. It's worked out like `color`, so
  the words stay readable, and with `exact` on, `surfaceIssue` checks it
  and says "in dark mode". It needs a `color`; left out, or not a plain
  colour, the card draws the same HTML as before. The card style group has
  the two new colour fields after the gradient end.

- A section's own dark colours (ui#324, first step). On an Auto page, a
  section's `darkColors`, the same keys as its `colors`, are what it uses
  when the visitor's device is dark, and in an editor's preview of the dark
  version, which `<CreatorTheme scheme="dark">` now marks with
  `data-site-version="dark"` for an Auto theme. A key left out keeps its
  light colour. Light and dark pages, and every section without dark
  colours, draw exactly as before. The look settings have a new
  `darkColors` group beside `colors`, and `schemeLook(look, scheme)` gives
  each version for contrast checks. Card style, badge and highlight colours
  come in a later step.

- A card's own buttons can start with an icon from the set (ui#325, second
  step). A button's `icon` (one of `SITE_ICON_NAMES`) draws a 16 px line
  icon before its words, in each button style's own text colour, light and
  dark. A button with none, or a name not in the set, draws the same HTML
  as before. `CARD_ACTIONS_SETTINGS` has a new `icon` choice beside
  `arrow`, so the editor and agents get it with the list.

- Icons from a built-in set for link rows (ui#325, first step). A link's
  `iconName` (one of `SITE_ICON_NAMES`: link, globe, mail, phone, music,
  shop and about 25 more) draws a line icon in its small tile, in the
  tile's colours, so on a tile of its own colour it reads at 3:1 as the
  emoji does. They're inline SVG in this package, so a page loads nothing
  more. An emoji wins over the icon, and a name not in the set draws
  nothing, so saved pages are unchanged. The link list's links have a new
  `iconName` choice. `<SiteIcon>` draws one anywhere. Icons for card
  buttons, and uploading an icon of one's own, come later.

- A tech stack can lay out its chips as a grid, one under another, a row to
  swipe or masonry (ui#284), each chip the same width. Left out, or `wrap`,
  the chips wrap as before and draw the same HTML. `chipLayoutSettings()`
  and `chipLayout()` are for any section of chips.

- Sheets and pop-ups can slide away as they close (ui#320). The page's
  `sheetMotion` (`in`, `in-out` or `none`, in PAGE_MOTION_SETTINGS) and one
  sheet's `opens.motion` (which wins) choose how it moves: `in-out` slides
  a sheet down, and fades a pop-up and its backdrop, as it closes, with no
  script; `none` keeps it still. Left out, every sheet comes in and goes
  at once as before, with the same id and HTML. Still for visitors who ask
  for less motion. Swiping a sheet down to close it needs a script, which a
  live page doesn't run yet, so it waits on the app.

- A picture's focal point (ui#326). A cropped picture (a profile photo, a
  thumbnail, a player's or video's cover) keeps `focus: { x, y }`, in
  percent from its left and top, in view instead of its middle: give it in
  an `ImageSource`, or save a picture setting as `{ src, focus }` in place
  of the address (`isSavedPicture` checks one). `pictureFocus` and
  `focusStyle` give the CSS. Nothing changes for a picture with no focus or
  for a saved page. Cropping is not part of this. The agent's schema still
  takes a picture as an address.

- A player in a sheet or pop-up plays in the page, with no script
  (ui#364). Put a YouTube, Vimeo, Loom, TikTok, Instagram, Spotify,
  SoundCloud, Apple Music or Deezer section in a sheet (`overlay`) and open
  it from any link: the player is an `<object>` in the page's HTML
  (`data-player="in-page"`). A closed sheet isn't drawn, so nothing loads
  from the other site until the visitor opens it. The visitor presses play
  inside the player. Closing the sheet doesn't stop it: in Chrome a
  playing song or video goes on until the visitor opens the sheet again
  and pauses it.
  Outside a sheet, in the editor's preview and while a player waits for
  consent, nothing changes. `IN_PAGE_PLAYER_ORIGINS` lists where these
  players load from and `playsInPage(src)` checks one; a player from
  anywhere else keeps its link out. An app must change: let these origins
  load on a live page, in its security rules' `object-src` and
  `frame-src`, or the sheet shows the link out instead of the player.

- A page or section picture at any strength, with a fade and a blur
  (ui#363). `ImageBackground.dim`, the cover of the page colour over the
  picture, now goes from 0 (the photo as it is) to 100; it could not go
  under 50 before. `fade` (`top`, `bottom`, `left` or `right`) runs the
  cover as a gradient from that side, `fadeStrength` percent there (100 if
  left out) easing to `dim` at the other. `blur` softens the picture by up
  to 24 px with CSS alone, on a section and on the page, not in layers. A
  picture layer takes `dim` from 0 and a fade. The contrast check measures
  words at the faintest part of the cover over the darkest and lightest
  picture there could be, so a faint cover over a photo still fails and
  `fixBackground` / `fixPageBackground` raise it (and the fade's strength).
  New exports: `MIN_COVER`, `MAX_BLUR`, `DEFAULT_FADE_STRENGTH`,
  `PICTURE_SIDES`, `weakestCover`, `CleanImageBackground`, `PictureLayer`,
  `PictureSide`. A picture saved before cleans and draws exactly as it did.
  An app must change: nothing to keep pages as they are. `MIN_DIM` is still
  50, so the app's lightest picture choice is unchanged; to offer fainter
  covers, a fade and a blur, the design panel uses the new fields, and
  `CreatorTheme` already writes the page's `data-page-picture-fade` and
  `data-page-picture-blur`.

- The buy page says whether tax is in the price, how long a refund can be
  asked for and every policy (ui#187). `BuySummary` takes `tax`
  (`included`, "Tax included.", or `added`, "Any tax is added before you
  pay.") or the app's own `taxNote`, drawn under the price;
  `refundWindowDays` ("You can ask for a refund up to 14 days after
  buying."); and `policies`, more links such as Levuche's Privacy notice,
  in a list named "Policies". With `refundHref`, `refundText` now shows its
  first paragraph and "Read the whole Refund policy"; with no
  `refundHref` it shows whole, as before. A new state, `not-sold-here`
  ("Not sold where you are."), joins `BUY_SUMMARY_STATES`. New exports:
  `BuyTax`, `BuyPolicyLink`, `refundWindow`, `shortRefund`. Words in all
  six languages. An app must change: to show them, pass `tax` or
  `taxNote`, `refundWindowDays` and `policies` from the buy route, and
  pass `state="not-sold-here"` in place of its own `notOnSale` words for
  that note. A long refund text with a Refund policy page is now cut to
  its first paragraph on the buy page.

- The order page gives everything an order can (ui#189). `OrderSummary`
  takes `deliveries`: a `file` (name, size, version, version date, notes,
  and a same-site form `action` with hidden `fields`, posted by default so
  the app makes the download address only when it's pressed), a `link`
  (Open {title}), a licence `key` shown as text to select, with an
  activations line, and a `message` in rich text, all under "What you
  bought". Files group by version, the newest first and marked Latest.
  `downloadsLeft` says "Downloads left: 3", and at 0 hides the files and
  says every download is used. `invoiceHref` adds "Download the invoice".
  A new state, `refunded`, says "This order was refunded" and gives
  nothing but the invoice; `ORDER_SUMMARY_STATES` lists the three. New
  exports: `OrderDelivery` and its kinds, `OrderFileGroup`,
  `cleanDeliveries`, `orderFileGroups`, `downloadsLeftCount`. Words in all
  six languages. An app must change: nothing for what it shows today
  (`downloads` still works). To use them, pass `deliveries` in place of
  `downloads` and its own links, keys and notes, answer each file's form
  at its `action`, and pass `state="refunded"`, `downloadsLeft` and
  `invoiceHref` in place of drawing them itself.

### Fixed

- The back links on the course and buyer pages keep a space between the
  arrow and their words, and an open lesson's ring in `CourseOutline` shows
  on a dark scheme and on the lesson the buyer is on (ui#200, ui#202).

- A map tile shows the place's address and opening hours as words over its
  map (ui#300). Before, a tile showed only the place's name, so a visitor
  had to open a map to learn where or when. Now a panel at the tile's foot
  holds the name, the address (two lines at most) and every row of hours,
  and the directions link reads them: "Get directions to The studio, 12 High
  Street, Opening hours: Mon–Fri 10 am – 7 pm". A square tile grows taller
  to fit them; a tile with neither looks as it did. An app must change:
  nothing; LocalBusiness data for search engines is its own follow-up.
- Form buttons say what they do (ui#298). The contact form's button now
  reads "Send message" and a form section's "Send answers", in all six
  languages, so a page with both no longer has two buttons that say only
  "Send". The newsletter tile's "Sign up" reads with the section's title
  for a screen reader ("Sign up: The Friday letter"); what's seen doesn't
  change. The editor's help for the button words and the tile asks for
  words like "Get the Friday letter", and says the form in the section
  asks for the email in one step. A creator's own words still win. An app
  must change: nothing; pages with no button words of their own show the
  new ones once it moves to this version.
- Form questions read whole and text boxes have an edge you can see
  (ui#297). The contact form's name, email and message now say "Required"
  beside them, as a form section's required questions do, with a space so
  a screen reader reads "Your email Required" (the form section's own fix
  landed in #359). Both use the new `RequiredMark` (in the field
  molecule) and a new `required` word in the contact form's labels,
  in six languages. Text boxes draw their edge in `--site-field-border`,
  60% of the box's text over the box, at least 3:1 against it in the light,
  dark and sample creator themes, in place of the card border (pale mint on
  white in a creator's theme). An app must change: nothing.
- A social card's name and handle are a line of text, not a heading
  (ui#296). A live page made every social card an h2, so its outline was a
  list of handles ("@example", "Nova") while real sections had none.
  `SocialCard` no longer takes `headingAs`, and it has left the
  registry's `appOnly`, so the app no longer passes `h2`. The look is the
  same. An app must change: nothing; once it moves to this version its
  live pages draw the name as a paragraph. To keep the outline whole, put a
  Section heading above a list of FAQs, quotes, links or pictures.

- A price's "Save …" words show on a pill filled with the link colour
  (ui#360). In a pill they take the pill's own words colour; a pill with
  no colours of its own keeps them in the link colour. The words carry
  `data-price-save`.

- A collection's card titles keep their words whole on a phone (ui#361).
  A title over 24 px shrinks with a narrow card, to a ninth of one card's
  share of the width and never below 18 px, and breaks only a word longer
  than the whole line. Before, a two-up grid at 26 px split "coordination"
  and "Nachtblume" in the middle. `cardTitleCss` draws the size.

- A social card's handle and platform are joined with nothing stray
  (ui#299). The dot between them is drawn by CSS (`data-meta-sep`), seen
  as " · " and heard as a short pause, so copied text reads "@example
  YouTube" with no lone comma. With no handle there's no separator.

- "Add to contacts" and "Save the QR code" checked as a visitor clicks
  them (ui#302): both save a file (`.vcf`, `.svg`) and leave the visitor on
  the page. A QR code with its own picture now saves with that picture's
  file type (`pictureExtension`), and since a picture from another site
  can't be saved by the link alone, it opens in a new tab to save there.

- A buy or order page whose title, seller or policy is one long word with no
  place to break (or an email) wraps inside a phone screen, as blocks do,
  instead of running off the side (ui#187).
- The box only bots fill on the form section and the contact form is now
  out of reach of screen readers, the keyboard and password managers
  (ui#294): it sits in an `inert`, `aria-hidden` wrapper (`SpamTrap`,
  `data-spam-trap`), still off screen rather than hidden, so bots fill it
  and a send with it filled is still dropped. Its name stays `website`.
  An app must change: nothing.
- Setting labels say the everyday name for what they set (ui#293): "Under
  the pointer" is "Hover effect", "Words to set apart" is "Highlighted
  words", "Line under the title" is "Description", "Line up" is
  "Alignment" (a tile's "Line up the words" is "Text alignment", so a
  section with both doesn't show two "Alignment" settings), and "One turn
  takes" is "Seconds per turn". Labels only: the stored keys (`hover`,
  `highlight`, `detail`, `align`, `tileAlign`, `wordRingSpeed`) are
  unchanged. An app must change: nothing, but an editor test or help page
  that finds a setting by its old label must use the new one.
- Block summaries for players and embeds say what a visitor gets on a live
  page, which runs no script (Levuche/website#434). They no longer promise
  playing in place or a pop-up. YouTube, Spotify, SoundCloud, Apple Music,
  Deezer, TikTok, Instagram and the Player (link-embed) show a cover that
  opens the service. The booking page, tickets and a public calendar are a
  button that opens them in a new tab. Live or offline has a link to watch
  while live. `e2e/no-script.spec.ts` now fails when a summary promises
  playing where the live drawing has no `<video>` or `<audio>`. Words
  only: blocks draw as before. An app must change nothing, but its own
  hints for these sections (the editor's paste-a-link "Plays in your
  page") should match.
- The tick beside a creator's name (creator-header and social-card
  `verified`) is now a plain mark: Levuche doesn't check anything, so it no
  longer says "Verified". Screen readers skip it (`aria-hidden`) unless the
  creator typed their own `verifiedLabel` on the header, which is then its
  name as before. The setting is now labelled "Tick beside the name", with
  help saying Levuche doesn't check it, and the header style's "Verified
  tick" place setting is "Where the tick sits" (ui#295). It looks the same,
  and saved keys (`verified`, `verifiedLabel`, `verifiedColor`, `tickPlace`)
  are unchanged. The `verified` word is gone from the page words in all six
  languages; social-card's `labels.verified` is still accepted but no longer
  read. An app must change: nothing, but its editor and help should stop
  calling it a verified tick.

- A form question's "Required" mark is now a word of its own in the
  field's accessible name, so screen readers say "Your email Required", not
  "Your emailRequired" (ui#297). It looks the same. An app needn't change.
- Arranging on the page (`BlockFrame`'s place handle and resize corner) now
  moves a section by whole columns and rows when an editor draws the page
  at a screen's true width and zooms it down to fit, as app's Computer
  preview does: the frame measures the grid's laid-out width and turns the
  pointer's zoomed pixels back. Unzoomed pages behave as before. An app
  must change: nothing.

## 0.22.0 (2026-12-10)

Motion, page-wide looks and a few details creators asked for: press-down on
tap and hovers per part, entrances as sections scroll into view, page-wide
section defaults, half-width form questions, a footer line that can be
turned off, a live status ring and pulse, a "catch the eye" shine or wiggle
on one section, and `blockPaint` for an editor's colour checks. Every new
motion respects less motion and the page's off switch. Pages saved before
draw exactly as they did. An app must change: show the page's
`attention` and `PAGE_SECTION_DEFAULT_SETTINGS` in its design panel and
accept `sectionDefaults` where an agent sets the design, add `attention` to
the look settings and keep it on one section (`attentionKeeper`), and pass
the footer's `divider` to `CreatorFooter` if it picks props by name; the
rest reaches the editor and agents from the registry.

- Live status pulse (#322): a status's `presence` takes `pulse`: `auto`
  (the default, as before), `none`, or `few`, a ring that spreads from any
  state's dot four times, within five seconds. A live dot that stays still
  (pulse `none`, less motion asked for with a pulse set, or the page's
  `attention: 'off'`) shows a small hole in its middle so it keeps its own
  shape. The page's `attention: 'off'` now stills status pulses too. Statuses
  that set no pulse draw as before. An app must change: nothing for the
  setting, which is in the **Live status** group.
- Catch the eye (#319): every section's look takes `attention`
  (`{ effect: 'shine' | 'wiggle', plays }`, plays 1 to 3, 2 if left out). It
  plays a few times from 0.6s in, all within five seconds, then stays still;
  it takes the place of `effect`, moves by transform only, waits off screen
  and never plays for less motion. `attentionKeeper` says which one section
  of a page keeps it, and the page theme's `attention: 'off'` stills them
  all (`PAGE_MOTION_SETTINGS`). Pages that set neither draw exactly as
  before. An app must change: add `attention` to the look settings it shows
  and the page's `attention` to its design panel, and keep it on one section
  (move it with `attentionKeeper` and say so in the editor).
- Live status ring (#312): a status's `presence` takes `ring` (`card`, the
  default, as before; `color` with `ringColor`; `none`) and `ringWidth`
  (0 to 4 px, 2 if left out) for the thin ring around a dot. A pill takes
  none. They show in the **Live status** group and the agent schema, and a
  dot with no ring is marked `data-status-ring="none"`; each state keeps its
  own shape without it. Statuses that never set them draw exactly as before.
  An app must change: nothing, as the group's new fields come from
  `LOOK_SETTINGS`.
- Footer line on or off (#316): `CreatorFooter` and a site's footer
  (`FooterContent`) take `divider`; `false` leaves out the line above the
  footer, in both its one-row and column layouts, and marks it
  `data-footer-divider="off"`. `FOOTER_SETTINGS` offers it as **Line above**,
  on by default, and `cleanFooter` keeps only `false`. Policy links stay.
  Footers that never set it draw exactly as before. An app must change:
  pass `divider` from the site's saved footer to `CreatorFooter` if it picks
  the footer's props by name.
- The colours a section is drawn in, for an editor's checks (app#748):
  `blockPaint(theme, look)` gives the fill (both ends of a gradient) and the
  words' colours for one version of the theme, from its tone and its own
  surface, as `tokens.css` draws them. `tonePaint` gives a tone's colours
  alone and `mixHex` mixes two colours the way `tokens.css` does, worked out
  in sRGB. Pass `schemeTheme(theme, 'light')` and `'dark'` to check both.
  Nothing a page draws changes. An app must change: nothing; an editor can
  pass `blockPaint(...).fills` to `textStyleIssue` and the other checks.

- Press-down on tap, and hovers per part (#318): the page theme and every
  section take `tap` (`auto`, the default, follows the hover as before;
  `press` presses down a little on tap and click, visible on phones; `none`
  stays still). A section takes `cardHover`, `buttonHover` and `rowHover`
  for its linked card, its buttons and its list rows, each falling back to
  the section's `hover` and then the page's; buttons take an effect only
  when `buttonHover` is set. Keyboard rings stay, and nothing moves for
  visitors who ask for less motion. Pages that set none of these draw
  exactly as before. An app must change: nothing, since the editor and
  agents get the fields from `PAGE_MOTION_SETTINGS` and the look settings.

- Name and email side by side (#315): a form question takes `width`
  (`full`, the default, or `half`). Two half questions next to each other
  share a row once the form is at least 28rem wide and stack on a phone;
  a half question with no half neighbour keeps the whole row. Forms that
  never set `width` draw exactly as before. An app must change: nothing,
  since the editor and agents get the field from the registry.
- Entrances as sections scroll into view, and items one after another
  (#317): the page theme takes `entranceWhen` (`open`, the default, or
  `scroll`), played with CSS scroll-driven animation and simply there where
  a browser can't run it. A section's `motion` takes `still`, which keeps
  it still whatever the page does, and its new `itemEntrance`
  (`together`, the default, or `one-by-one`) brings a list's link rows or
  cards in a short step apart, all in place within a second. Never for
  visitors who ask for less motion. Pages that set none of these draw
  exactly as before. An app must change: nothing, since the editor and
  agents get the fields from `PAGE_MOTION_SETTINGS` and the look settings.
- Page-wide section defaults (#323): the page theme takes
  `sectionDefaults`, with a `shadow`, a card style (`surface`), a
  `buttonStyle` and a `badge` look that every section takes unless it sets
  its own. A section's own setting wins, field by field for buttons and
  badges, and clearing it goes back to the page's. Pages that set none
  draw exactly as before. An app must change: show
  `PAGE_SECTION_DEFAULT_SETTINGS` in the page's design panel and accept
  `sectionDefaults` where the agent sets the design.

## 0.21.0 (2026-12-10)

Settings that used to need custom CSS: part names on every section, text,
button, card, badge, picture, link row and header styles, a section's own
space, price pills and sheet details, and a longer custom style (6,000
characters). Pages saved before draw exactly as they did. An app must
change: read `MAX_SECTION_CSS` rather than a copy and show
`customStyleTooLong` when a paste is too long (done in Levuche/app#746);
nothing else is required, since the editor and agents get the new fields
from the registry.

- Prices as pills and sheet details (#327): collections and link lists
  take `priceStyle` (`shape: 'pill'` with `fill`, `ink`, `radius`; in a
  collection list the pill sits at the row's end), collections take
  `itemTitleWeight`, and a link's `opens` takes `titleWeight`, a sheet's
  grab `handle` (decorative) and a `divider` under the heading. Lists and
  sheets without them render as before, and overlays keep their ids
  (`e2e/price-pill.spec.ts`). An app must change: nothing; the editor and
  agents get the new fields from the registry and the `opens` group.
- The creator header's own details (#314): `headerStyle` takes a ring
  around the photo with a gap of its own colour, the verified tick on the
  photo with its own size and line, and the name's exact size and letter
  spacing (`HEADER_STYLE_FIELDS`, `cleanHeaderStyle`). The tick keeps its
  accessible name. A header without it renders as before
  (`e2e/header-style.spec.ts`). An app must change: nothing; the editor
  gets the "Photo, tick and name details" group from the registry.
- A link row's style (#313): link lists and link cards take `rowStyle`
  (row fill, line, corners, height, padding; icon tile size; icon colour
  and size; the round arrow's size, fill and line). An icon colour is kept
  at 3:1 on the list's icon tile. New exports `cleanRowStyle`,
  `rowStyleProps`, `rowStyleIssue`, `ROW_STYLE_FIELDS`, `ROW_STYLE_LIMITS`,
  `RowStyle` and `readableOn`. Rows' icon tiles now carry `data-row-tile`;
  nothing else changes for a section without a row style (`e2e/row-style.spec.ts`). An app must
  change: nothing; the editor gets the "Row style" group from the registry.
  It can show `rowStyleIssue` beside it.
- Card media's own details (#311): `media` takes `width` (an exact size,
  24 to 160 px, in rem), a `line` colour and `lineWidth`, `radius` and, for
  a stack or fan, `spread` (`CARD_MEDIA_LIMITS`, `mediaPictureStyle`).
  Pictures keep their alt text rules. A card without them draws as before
  (`e2e/card-media-style.spec.ts`). An app must change: nothing; the
  editor and `get_section_schema` get the new fields from
  `CARD_MEDIA_SETTING`.
- A badge's own details (#310): `tag` takes a `line` colour and
  `lineWidth`, its words' `size`, letter `spacing` and `caps`, and `x` and
  `y` to move it from its place (`BADGE_LIMITS`). Link list rows take a
  badge of their own (`links[].tag`), as collection items do. A badge or
  row without them draws as before (`e2e/badge-style.spec.ts`). An app
  must change: nothing; the editor and `get_section_schema` get the new
  fields from `TAG_SETTING`.
- A section's own space above and below it (#309): every section's look
  takes `space` (`{ top, bottom }`, 0 to 96 px, drawn in rem) in place of
  the page's gap on that side, in a one-column page. Left out, the page's
  gap applies as before and nothing new is written
  (`e2e/section-space.spec.ts`). A page of tiles keeps its gap. New
  exports `cleanSpace`, `spaceProps`, `MAX_SECTION_SPACE`, `BlockSpace`.
  An app must change: nothing; the editor and `get_section_schema` get the
  "Space around" group from `LOOK_SETTINGS`.
- A Link card with only words (no picture, icon or own media) is as tall
  as its words, at least a tap target (44 px, 48 px on touch), not 56 px,
  so there is no empty band under one line (#301). With its round arrow
  the arrow sets the height and the words stay centred. Cards with a
  picture or icon keep their 56 px; featured links and action cards had
  no minimum height and are unchanged (`e2e/text-card-height.spec.ts`).
  An app must change: nothing.
- The card style's own details (#308): `surface` takes `exact` (draw the
  colour and gradient end exactly, not moved for the words), a top `line`
  with `lineWidth` (1 to 3 px), its own shadow (`shadowColor`,
  `shadowOpacity`, `shadowBlur`, `shadowX`, `shadowY`, in place of
  `shadow`'s sizes), and `radius` and `padding` in px (drawn in rem as
  `--block-radius` and `--block-pad`). Collection items take them too.
  `surfaceIssue` checks exact colours against the words at both gradient
  ends. A card style saved before draws exactly as it did
  (`e2e/card-style-exact.spec.ts`). An app must change: nothing; the
  editor and `get_section_schema` get the new fields from
  `SURFACE_SETTING`. It can show `surfaceIssue` beside the card style.
- A section's own button style (#307): link, featured, action, picture,
  video and text cards, Collection, Booking card and Form take
  `buttonStyle`: fill and words colours used exactly, height (44 to 72 px,
  at least 48 px on touch), corners, font, weight, text size, and the arrow
  as today's, a thin arrow, a chevron or none. One shared group
  (`BUTTON_STYLE_FIELDS`, `BUTTON_STYLE_SETTING`); Block writes it as CSS
  variables and `data-button-style`, read by `tokens.css`. Pages look the
  same: with no style set nothing is written (`e2e/button-style.spec.ts`).
  The action card's round arrow carries `data-button-arrow-box` and its
  arrow `data-button-arrow`. An app must change: nothing; the editor and
  `get_section_schema` pick the group up from the registry. It can show
  `buttonStyleIssue` beside the setting.
- Title and detail text styles (#306): Action card, Featured link and Link
  card take `titleStyle` and `detailStyle`, and Collection gives each item
  the same two. One shared group (`TEXT_STYLE_FIELDS`): font, size 10 to
  48px, weight 400 to 900, letter spacing -3 to 6px, colour and opacity 40
  to 100%. `textStyleCss` draws it, `cleanTextStyle` drops bad values and
  `textStyleIssue` checks contrast against the card (large text only
  warns). Pages look the same: with no style set no inline style is
  written (`e2e/text-style.spec.ts`). An app must change: nothing; the
  editor and `get_section_schema` pick the groups up from the registry.
  It can show `textStyleIssue` beside the setting.
- A section's custom style holds 6,000 characters (`MAX_SECTION_CSS`, was
  2,000), so a card styled in full fits (Levuche/app#728). Longer styles
  are refused with one sentence, from `customStyleTooLong(length, scope)`:
  how many characters over, and for a section that rules several sections
  share can go in the page's custom style. Styles already saved draw
  exactly as before. An app must change: read `MAX_SECTION_CSS` (or the
  setting's `maxLength`), not a copy, and show this sentence when a paste
  is too long rather than cut it (Levuche/app#728).
- Part names for custom styles (#305): every meaningful part of every
  section carries a fixed `data-part` (`card`, `link-row`, `title`,
  `detail`, `picture`, `row-icon-tile`, `arrow-circle`, `tag`, `button`,
  `button-icon`, `price` and the rest of `PARTS`), the same name wherever
  the part appears, so a creator's custom style reaches
  `[data-part='title']` instead of `& > :last-child > :first-child`.
  `BLOCK_PARTS` and `blockParts(id)` list each section's parts; a test
  fails when a section draws a part it doesn't list or stops drawing one.
  The names are a public API from now on: renaming or removing one needs a
  migration of saved custom styles and a note here. Pages look the same:
  the attributes only add hooks, and nothing in `tokens.css` reads them.
  An app must change: nothing. It can show `blockParts(id)` beside the
  custom style box and in `get_section_schema` (Levuche/app#735).

## 0.20.1 (2026-12-08)

Fixes only: tiles that fill their tile and narrow cards. Nothing for an
app to change.

- A Link card under 20rem wide puts its preview picture, or its own media,
  above its words, which used to be squeezed to a few letters a line on a
  narrow column (#268). Nothing for an app to change; levuche.com's layout
  check can stop leaving `[data-block="link-card"]` out.
- Pinned badges, statuses and marks (`data-place`) are placed only when
  they also carry `data-place-overlap`, which `placementProps` always
  writes, so an app's own element with a bare `data-place` is no longer
  pulled out of its box (#267). Nothing for an app to change.
- On even rows a QR code grows into a tile with room to spare, up to 20rem
  and never wider than the tile, still square (#273).
- A large social card's own pictures fill the room under the name whatever
  their count: four go two by two, one to three stay side by side. Three
  used to keep their shape and leave an empty band under them (#273).
- `SiteGrid` passes its own `rows` to `pageLayouts`, so with even rows a
  card saved one row tall on a tablet is drawn one row tall. 0.20.0 let
  the editor and agents save it, but the page still drew two rows (#281).

## 0.20.0 (2026-12-08)

The shared list layouts reach three more sections: Collection, Pricing
table and Event list take `itemLayout`, a count for each screen, and for a
row to swipe `peek`, `arrows` and `dots`.

- **Collection**: `layout` (list, grid, carousel) and `columns` are
  replaced by the shared settings, so it gains masonry, its own count on a
  phone, a tablet and a computer, and arrows and dots on its row. The
  section still reads the old two on a page saved with them
  (`itemLayoutFromCollection`), and `data-layout` on its root is now
  `stack`, `grid`, `carousel` or `masonry`.
- **Pricing table**: plans sit in a grid as before (one on a phone, two on
  a tablet, as many as there are plans on a computer, up to four) until a
  creator picks otherwise. The plans are now a list (`ul` and `li`).
- **Event list**: one under another draws the rows as before; a grid, a
  row to swipe or masonry draws each event as a card.
- `ItemList` takes `gap` (rem) and `label` (the list's name for screen
  readers when no heading names it).
- Fixes: an item in a row to swipe now holds its own positioned parts, so
  words only screen readers get in an item past the edge no longer make
  the page scroll sideways; the dots have their own room under the row
  and no longer lie over what comes next.
- With even rows a section's smallest height is counted in the screen's
  real rows: `limitsFor`, `fitLayout` and `pageLayouts` take `rows`
  (`'auto'` or `'even'`, type `GridRowMode`), and `evenRowsFor(height,
screen)` is exported. A short card can be one row on a tablet, where it
  was held at two with half of the tile empty (#281). Nothing changes
  without the new argument.

### An app must change

- Pass the page's `rows` to `fitLayout`, `pageLayouts` and `limitsFor`
  wherever it passes the same value to `SiteGrid`, or a tablet's short
  cards stay two rows tall.
- Nothing new if it already runs `withItemLayout(type, props)` on saved
  sections: it now also turns a collection's saved `layout` and `columns`
  into the shared settings, so the editor shows what the page draws.
- A collection row to swipe is found by `[data-items-track]`, no longer
  `[data-collection-track]`.

## 0.19.0 (2026-12-08), merged just before the tag

These changes reached `dev` after the release section below was written
and are in the `v0.19.0` tag too.

Layouts for list sections: one under another, a grid, a row to swipe or
masonry, with how many sit side by side on a phone, a tablet and a
computer. And a box for the buyer's own price on a pay what you want buy
page.

### An app must change

- Run `withItemLayout(type, props)` on a saved section before reading its
  settings. `testimonials`, `image-grid`, `reel-grid`, `pack-grid` and
  `top-picks` no longer have `columns`; without it, a saved `columns`
  would be dropped and those sections would change on live pages.
- The new settings sit in the Style tab (`panel: 'style'`), with `when`
  hiding the counts for the stack and the swipe options for other layouts.
- Builds print warnings for `::scroll-button` and `::scroll-marker`, which
  the CSS optimiser doesn't know yet. They are kept and work.
- Nothing is required for a buy page: it draws as before without
  `amount`. To sell a pay what you want price, an app passes `amount` to
  `BuySummary`, reads the form's `amount` field, and passes
  `invalid.amount` (`too-low`, `too-high` or `not-an-amount`) when its
  check refuses it.

### Added

- `itemLayoutSettings`, `itemLayout`, `takeItemLayout`, `ItemList` and
  `ITEM_LIST_LABELS` (words group `itemList`, six languages): `itemLayout`
  (`stack`, `grid`, `carousel`, `masonry`), `perPhone`, `perTablet`,
  `perComputer`, `peek`, `arrows`, `dots`.
- Testimonials, questions and answers, picture grid, reels, product grid
  and top picks take them. Questions keep their old markup in the stack.
- `[data-site]` is a CSS container named `site-screen`, so the counts
  follow the page's screen in an editor preview too.
- `itemLayoutFromColumns`, `withItemLayout`, `COLUMNS_TO_LAYOUT`,
  `itemPictureSizes`.
- `BuySummary` takes `amount` (`BuyAmount`: `currencyLabel`, `decimals`,
  `minimumText`, `maximumText`, `suggested`, `value`) for a pay what you
  want price (#190). A labelled number box, "Your price (USD)", takes the
  price line's place, with "At least {minimum}" and "Up to {maximum}"
  under it. It posts as `amount` with the buy form, steps by the
  currency's smallest unit (`amountStep`: "0.01", or "1" for yen) and
  starts at `suggested`, or at what the buyer typed.
- `invalid.amount` says what to pay: "Pay at least {minimum}.", "Pay at
  most {maximum}." or "Enter an amount in numbers.".
- The page words `buySummary.amount`, `amountAtLeast`, `amountUpTo`,
  `amountTooLow`, `amountTooHigh` and `amountError`, in every page
  language.
- `Field` passes on `inputMode`, `step`, `min` and `form`.

### Removed

- `columns` on `Testimonials`, `ImageGrid`, `ReelGrid`, `PackGrid` and
  `TopPicks` (see above).

### Fixes found on a page that holds every section as tiles

Nothing an app must change. Two things an app may see: `SiteGrid` now writes its
blocks in the order the phone's arrangement shows them (the order of
`blocks` when no arrangement is saved), and on even rows a short block sits
in the middle of its tile.

- Even rows: what's in a tile sits in its middle, not at the top over an
  empty band. A profile's picture (picture over name) grows into its tile,
  up to 14rem; a featured link's picture and a video's cover grow to the
  tile's height (#273).
- A tile's corner arrow moves to the bottom end corner when a badge or a
  status is pinned top end, so neither is cut off (#274).
- `QuoteBlock` draws its quote as rich text, as the setting says: `**bold**`
  no longer shows its stars (#275).
- `LocalTime` with no clock (a page with no script) writes the creator's
  hours under the city, as "Mon – Fri, 09:00 – 17:00". New
  `describeHours` in `system/local-time` (#276).
- `LogoTile` with its own surface: the colour or gradient fills the tile,
  not a frame around a filled square (#277).
- `SiteGrid` writes blocks in the order a phone shows them and sets
  `reading-flow: grid-rows`, so the Tab key and screen readers follow the
  page as it is arranged (#278).

## 0.19.0 (2026-12-08)

Example pages of tiles, so an app can copy one with its arrangement, and
arranging a block on the page itself from its frame.

### An app must change

Nothing is required. To copy a page of tiles as it is drawn, an app that
starts a page from an example should save `example.grid`, when it has one,
as the page's arrangement on each screen and turn even rows on.

### Added

- 20 more example pages, 2 in each category, with the new layout `tiles`
  ("Page of tiles"): `EXAMPLES` is now 220. No earlier example's address,
  layout or theme moves.
- `Example.grid` (`ExampleGrid`, `ExamplePlace`): where each section of a
  page of tiles sits on a phone, a tablet and a computer, for
  `SiteGrid rows="even"`.
- `exampleIssues` says when a `grid` doesn't place every section.
- `BlockFrame` arranges a block on its `SiteGrid`, on the page itself
  (app#551): `onArrange` (a place handle in the bar and a resize corner,
  reporting a `BlockArrangeDrag` in the grid's columns and rows), `onNudge`
  (arrow keys move, Shift with them resizes; `BlockNudge`) and `sizes` with
  `onSize` (one-press sizes under the selected block; `BlockFrameSize`).
  New labels `place`, `resize` and `sizes`. A frame without these props is
  as before.

## 0.18.0 (2026-12-07)

Pages of tiles: small, wide, tall and big tiles that line up on even rows,
a map tile, picture link tiles at any size, a creator's own pictures on
the social card, and pictures that fill their tile.

### An app must change

Nothing is required: a page draws as before until it uses the new
settings. To offer pages of tiles an app should pass
`blockGridSize(type, settings)` as each block's `size` to `SiteGrid` and
to `limitsFor` in its arranging screen, and offer `rows="even"` as a page
setting.

### Added (even rows, ui#251, and a whole page of tiles, ui#255)

- `SiteGrid` takes `rows`: `auto` (as before, the default) or `even`. Even
  rows are a fixed share of the page's width, so a 2 by 3 tile on a
  computer (5 by 3 on a phone or tablet) is a square, 4 by 3 a wide tile, 2
  by 6 a tall one and 4 by 6 a big square. A row still grows when what's in
  it needs more room. `GRID_ROWS` and `GridRows` are exported, and the grid
  carries `data-rows="even"`. **An app offers it as a page setting** and
  passes it on.
- On even rows, the four pictures of a large (`2x2`) social card go two by
  two and fill the room left under the name.
- Story `Pages/Grid page/A page of tiles`: social cards, pictures, text
  cards and link tiles of every size on one page, on a computer and a
  phone, with even rows and without.

### Changed (ui#251)

- A wide (`2x1`) social card puts the creator's pictures beside the name
  from 24rem wide (it was 28rem), so it fits a wide tile on a computer.

### Added (small tiles on the grid, ui#248)

- A section can say its own smallest size on the grid: `grid` on a
  registry entry (`Partial<BlockSize>`, in rem), read with
  `blockGridSize(id)`. `social-card`, `site-image` and `text-block` have
  `minWidth: 9`, so they go down to 2 of 10 columns on a desktop and 5 on
  a phone: four to a row on a computer, two on a phone.
  `limitsFor(kind, screen, own?)` takes those sizes as its third argument,
  and `GridBlockSpec` and `SiteGridBlock` take them as `size`.
- A social card with under 11rem of room puts its mark over the name, so
  the name and handle keep whole words in a small tile. Wider cards draw
  as before.
- Story `Pages/Grid page/Small tiles`.

### Added (pictures that fill their tile, ui#250)

- `SiteImage` takes `fill` (setting "Fill its tile", off by default): on a
  grid, a picture beside a taller section grows to the row's height,
  cropped from the middle, so the row ends level. Alone in its row, or off
  a grid, it draws as before. Story `Pages/Grid page/Pictures that fill
their tile`.

### Added (picture link tiles at any size, ui#254)

- `LogoTile` takes `shape` (setting "Shape": Square, Wide, Tall; square by
  default). Wide is two squares side by side and tall is one over the
  other, sized with the grid's gap so they line up with the square tiles
  beside them. `LinkTile` takes the same `shape` for its `icon` variant;
  `LINK_TILE_SHAPES` and `LinkTileShape` are exported.
- A logo tile's registry `grid` is `{ maxWidth: 40, maxHeight: 40 }`, so it
  can be wide, tall or a big square on the grid (it stopped at 18rem).
  Pass `blockGridSize('logo-tile')` as the block's `size`.
- Story `Pages/Grid page/Picture link tiles`.

### Added (a map tile, ui#253)

- `MapCard` takes `form` (setting "Show as": Card or Tile; card by
  default) and, for a tile, `shape`. A tile is one link to directions: the
  `image` fills it, or a map drawn in the page's colours where there's
  none, with the place on a label, a pin and an arrow badge. It loads
  nothing from a map site and works with no script. New word
  `mapCard.directionsTo` ("Get directions to {place}") in six languages.
  `MAP_CARD_FORMS` and `MapCardForm` are exported.
- A registry entry can say sizes that hold only in one form: `gridWhen`
  (`{ field, is, size }`). `blockGridSize(id, settings?)` takes the
  section's settings and adds them; a map card is 7rem at least as a tile
  and a whole card otherwise. **An app should pass the settings** wherever
  it calls `blockGridSize`.
- Stories `Blocks/Info/Map tile` and `Map tile with picture`.

### Changed (ui#254)

- A logo tile in a grid cell taller than its shape grows to fill the cell
  (it left a gap under itself). Its root is a container (`@container`). A
  logo is at most 10rem wide and a site icon 6rem, so a big tile doesn't
  blow them up.

### Added (a creator's own pictures on a social card, ui#252)

- `SocialCard` takes `pictures` (setting "Your pictures", up to four, each
  a picture, what it shows and an optional link): on a `2x1` card they sit
  beside the name from 28rem wide, two by two, with the button under the
  count; on a `2x2` card they sit under the name, where posts would. Posts
  from the platform win over them, and a `1x1` card shows neither. New
  word `socialCard.pictures` in six languages; new exports `SocialPicture`
  and `SOCIAL_CARD_PICTURES`.

### Fixed (holes and a zigzag in a saved arrangement, ui#249)

- `fitLayout`: a block that had to grow wider than it was saved no longer
  pushes its neighbour a row down at its old column. The neighbour moves
  along the row where there's room, and where there isn't the rest of the
  row wraps to a new row from the row's left edge.

### An app must change (small tiles)

- Nothing breaks. To let creators make small tiles, pass
  `size: blockGridSize(type)` with each block given to `SiteGrid`, and use
  `limitsFor(kind, screen, blockGridSize(type))` wherever an editor asks
  for a section's limits (app#532).

### Fixed (a newsletter tile once sent, ui#264)

- A newsletter sign-up shown as a tile opens on its thanks (or its error)
  once sent: `DialogButton` takes `open`, which starts the `<details>` open
  on a page with no script and opens the pop-up with one. Before, the page
  drawn after a send had the tile closed, with the thanks hidden inside it
  (ui#264). Nothing for an app to change: give `status` as before.

## 0.17.0 (2026-12-07)

Sections that work on a live page with no script, a media kit section for
brand deals, parsers for the links feed and developer sections load from,
and a label on paid and affiliate links.

### Added (links a section loads data from, ui#147)

- Parsers for the links feed and developer sections load from, in
  `system/sources.ts`: `githubUser`, `githubRepo`, `npmPackage`,
  `channelOf` (YouTube and Twitch) and `feedAddress`, each answering one
  spelling of the id or null, and `sourceId(kind, value)` to check any of
  them. A link setting names its kind in the registry (new `source` on
  `LinkSetting`): `latest-videos` and `live-status` `channel`,
  `latest-posts` and `podcast-episodes` `feed`, `github-profile`,
  `contribution-graph` and `repo-list` `profile`, `repo-card` `repo`,
  `package-stats` `package`. New exports: those functions,
  `SOURCE_KINDS`, `CHANNEL_SERVICES`, `SourceKind`, `Channel`,
  `ChannelService`.

### An app must change (source links)

- Check a link setting that has `source` with `sourceId(field.source,
value)` in the editor and at publish, and fetch by the id it answers
  (Levuche/app#253). Before this any text was accepted.

### Added (media kit, ui#159)

- `MediaKit` (`media-kit`, Growth pack, group Trust): a section for brand
  deals. A title and a few lines about the creator, up to six audience
  numbers typed as they should read ("124K", "4.8%") with the date they
  were true ("As of November 2026"), a list of rates (a name, a price as
  words, what's included), the brands they worked with (a logo, or the
  name when there's none, each with an optional link) and a contact
  button (`href`, as `mailto:` or a link; "Work with me" in the page's
  language unless `buttonLabel` is set). Every part shows only when it has
  something in it, and an empty kit draws nothing. It is a server
  component, holds nothing but links to press, and so works on a page
  with no script. Nothing is sold through it: a price is words to read.
  New words group `mediaKit` in all six languages. New exports:
  `MediaKit`, `MEDIA_KIT_LABELS`, `MediaKitLabels`, `MediaKitNumber`,
  `MediaKitRate`, `MediaKitPartner`, `MEDIA_KIT_MAX_NUMBERS`,
  `MEDIA_KIT_MAX_RATES`, `MEDIA_KIT_MAX_PARTNERS`.

### An app must change (media kit)

- Nothing must change. To offer it: `EDITOR_BLOCKS`, its name and line in
  creators' words, its drawing in `page-blocks.tsx`, the help guide, and
  on levuche.com the gallery, guide entry, component doc and share
  picture (see `levuche-new-section`).

### Added (pages with no script, ui#149)

- A registry entry can say it needs a script: `needsScript` holds the
  reason, on the 17 sections that do nothing useful on a live page today
  (slot picker, pack checkout, lead magnet, tip jar, newsletter band,
  carousel, tile gallery, video tile, before and after, logo strip, text
  strip, contact form, locked link, pricing table, audio player, podcast
  episodes, local time). `noScriptProblems(html)` lists what in a drawn
  block a visitor could press that would do nothing, and
  `e2e/no-script.spec.ts` holds every block to it.
- A countdown with no clock yet, and so on a page with no script, shows
  the date and time it ends (`countdownDate`) in the page's language, not
  dashes.
- A discount code's Copy button is `hidden` until the page runs a script,
  and one tap selects the whole code to copy by hand.

- Twelve of those sections now work on a page with no script, and their
  `needsScript` is gone (ui#149). Only the five that sell keep it (slot
  picker, pack checkout, lead magnet, tip jar, pricing table), until
  selling is built. Each draws its no-script form until the page runs a
  script (`useHydrated`), then works as before:
  - Video tile and a tile gallery's videos: the browser's own player
    (`controls`); the play button stays `hidden`. Nothing plays by itself.
  - Audio player and podcast episodes: the browser's own player, loading
    nothing before a press (`preload="none"`).
  - Carousel: a row to scroll by hand, its scroll bar showing, every slide
    and its button open; no arrows, dots, counter or autoplay.
  - Before and after: the two pictures side by side, each under its name.
  - Logo strip (scrolling) and text strip: the pause button is a tick box
    (`data-css-switch`) and CSS stops the row while it's ticked, so what
    moves can always be stopped (WCAG 2.2.2).
  - Newsletter tile, and anything on `DialogButton`: the button is the
    summary of a `<details>` and what the pop-up held opens under it.
  - Locked link: the same, with the age question or the warning and a
    plain link on. A code is posted to the new `unlockAction` (an address
    on the app's own site); `unlockFailed` opens the box with "That code
    didn't work".
  - Contact form and newsletter band: they already post to a string
    `action`; the flag was only for an app that gives none.
  - Local time: the place's name where the clock will be, not "--:--".
- `noScriptProblems` also lists a `<video>` or `<audio>` with no
  `controls`, and lets a `<summary>` and a tick box marked
  `data-css-switch` through.

### An app must change (no script)

- Keep a section whose registry entry has `needsScript` off live pages
  (the packs screen can show its reason). `CopyButton` is hidden in server
  HTML and shows once hydrated, as in the editor's preview.
- To offer a contact form or a newsletter band on a live page, give it a
  string `action` on the page's own site (as a form section gets
  `?form=<id>`) and take the post. To offer a locked link with a code
  there, give `unlockAction`, check the posted `code` on the server, send
  the visitor on to the link, or back with `unlockFailed`. Without these
  the app's own no-script check still catches them.
- The app's copy of the check (`src/test/no-script.ts`) needs the same
  three rules: `<summary>` passes, a `data-css-switch` tick box passes,
  sound and video need `controls`.

### Added

- A paid or affiliate link shows visitors a label (ui#156). "Paid or
  affiliate link" (`sponsored`) is now a choice: No, Yes labelled "Ad"
  (`true`, so links already saved get the label), Yes labelled "Affiliate"
  (`'affiliate'`) and Yes with no label (`'hidden'`, for a creator who says
  so beside the link). `SiteLink` draws the label after the link's words,
  as an outlined pill in the link's own colour, in the page's language
  (new `paidLink` words in all six), and adds its word to a link named by
  `aria-label`. Every kind still sends `rel="sponsored"`. New exports:
  `PaidLinkLabel`, `paidLinkLabel`, `PAID_LINK_OPTIONS`, `PaidLink`. Top
  picks keep their own Affiliate mark and add no second one.

### Changed

- `SiteGrid`'s wrapper around each block keeps the block's id in
  `data-grid-block`, now as a tested contract (ui#233): the app's Worker
  reads it to count link presses per section. Nothing changes on the
  page.

### Fixed

- A referral code goes on a link only when it is 3 to 32 letters, digits,
  `-` or `_` (`REFERRAL_CODE`), the rule `@levuche/kit` reads it with
  (ui#152). `referralHref` took 1 to 64, so a short or long code was put on
  the link and then dropped on the next page without a word.

### An app must change

- `sponsored` is a choice, not a toggle: draw it from the registry as any
  choice (`false`, `true`, `'affiliate'`, `'hidden'`). Saved `true` and
  `false` still fit. A page with paid links shows "Ad" beside each after
  the app moves to this version; say so in the release note to creators.

## 0.16.0 (2026-12-07)

Everything the reference page rebuild needed, each a shared setting that
leaves a page as it was until it's set: buttons, badges, media and prices
on cards, sheets and pop-ups, form and collection sections, live statuses,
layered backgrounds, fonts, motion, footers, page states, words set apart,
link markers, sizing and custom style.

### Added

- What the reference page rebuild found missing (6 Dec 2026), each a shared
  setting, and every page draws as before until it's set:
  - A card button can go across the card (`width: 'full'` on an action,
    `CARD_BUTTON_WIDTHS`) and end in an arrow (`arrow`). The booking card
    and the form take the arrow too (`buttonArrow`,
    `BUTTON_ARROW_SETTING`); `<SiteButton arrow>`, `<SiteLinkButton arrow>`
    and `<ButtonArrow>` draw it, turned in right-to-left text. A button
    across its card with an arrow puts the words at the start and the arrow
    at the end.
  - `~~words~~` are struck through (a `del` node, drawn as `<s>`) in rich
    text and in a card's detail line (`<DetailWords>`, which a list link,
    a featured link and a link card now use), so a bundle can show
    "instead of ~~$90~~".
  - A booking card's `duration` and `price` are no longer required; left
    empty, neither takes space, so a free call needn't say "Free".
  - Words set apart take a font (`SiteTheme.highlightFont`,
    `--site-highlight-font`) and a colour (`SiteTheme.highlightColor`, or
    `highlightColor` on a section's look, `--site-highlight-color`) of
    their own. Without them they keep the display font and the text's
    colour. Cards inside a section keep their words' colour.
    `highlightColorIssue` says when the colour wouldn't read (body-text
    contrast, since marks can sit in body text); `HIGHLIGHT_IN_TEXT_CLASS`
    is the class titles use.
  - The form takes its own button words (`buttonLabel`, a plain text
    setting an app and agent can reach, over `labels.button`), a line under
    the button (`buttonNote`), an example in a text box (`placeholder` on a
    question), a smaller second line on an option (`hint`, not part of the
    answer sent) and small spaced capitals for its questions
    (`questionStyle: 'caps'`, `FORM_QUESTION_STYLES`).
- Custom style (C19): a creator's own CSS for the whole site
  (`SiteTheme.customCss`, up to 10,000 characters) or one section
  (`customCss` on every block's look, up to 2,000), for the last details no
  setting covers. It's read and written out again by `custom-style.ts`, so
  only what it understands reaches the page: every selector is put under
  the page's or the section's own element (`data-site-style` /
  `data-section-style`, keyed by the CSS), the editor's frame and buttons
  are always left out, and `url()`, `image-set()`, `@import`, `@font-face`,
  `expression()`, `behavior`, `position: fixed`, nested rules, a backslash
  outside quotes and a `<` are refused, so it can't load files, run
  anything or reach past its place. `@media`, `@supports`, `@container` and
  `@keyframes` (renamed per style) work. `<CreatorTheme sectionCss>` draws
  the sections' rules with the site's. Also `customStyleIssues` (what's
  wrong, by line, for an editor or agent to refuse), `scopedCustomStyle`,
  `customStyleSheet`, `customStyleAttributes`, `customStyleKey`, the limits,
  text kinds `sectionCss` and `siteCss` (problem `not-safe-css`) and
  `PAGE_CUSTOM_STYLE_SETTING`. BlockFrame's bar and add button carry
  `data-edit-ui`. Left unset, every page draws as before.
- Sizing and spacing (C18): the theme takes `width` (how wide the page's
  content grows, 320 to 1440 px), `sectionGap` (the space between
  sections, 0 to 96 px) and `radius` and `buttonRadius` (exactly how round
  cards and buttons are, 0 to 48 px, over `corners` and `buttonShape`), so
  a page can be a narrow 488 px link column with 22 px corners or a wide
  portfolio. Width and gap are written in rem and follow the visitor's text
  size. They apply to `<SitePage>` (over its `width` and `gap`) and
  `<SiteGrid>` (its 72rem width and 16 px gaps). Also `cleanSizing`,
  `sizingStyle`, `sizingAttributes`, `pxToRem`, `SITE_WIDTH_PRESETS`, the
  limits and `PAGE_SIZING_SETTINGS`. Left unset, every page draws as
  before. An app that puts its own parts beside a grid page (a footer)
  should give them `max-w-[var(--site-page-width,72rem)]` to line up.
- Icons and markers (C16): a choice of what a link shows at its far end
  (`marker`: a round arrow, ↗ for another site, ↗ or the arrow by the
  address, or nothing) on link-list, link-card and featured-link, with ↗
  read out as "(another site)" in the page's language; an icon tile colour
  (`iconColor`) on link-list and each of its links, with an emoji per link
  (`emoji`); a tile colour (`color`) in the card media group's icon; and a
  verified tick colour (`verifiedColor`) on creator-header. Icons and the
  tick stay readable at 3:1 on their colour. Shared settings
  `LINK_MARKER_SETTING` and `ICON_COLOUR_SETTING`, helpers `linkMarker`,
  `iconTileStyle` and `verifiedTickStyle`, molecule `LinkMarkerView`,
  icon `ExternalIcon`. Left unset, every section draws as before.
- Words set apart anywhere (C15): the profile tagline's "Words to set
  apart" (`highlight`) on section headings, card titles and text sections:
  section-heading, action, featured link, link, booking, membership,
  course, event, lead magnet, newsletter, collection, form and contact form
  cards (their title), and text-block (its text). The words show in
  italics in the display font, in the title's own colour, and match with or
  without their `*` marks; `**bold**` and `*italic*` in a title are read
  once words are set. One shared setting, `HIGHLIGHT_SETTING`
  (`TEXT_HIGHLIGHT_SETTING` for text), drawn by `<TitleWords>` and
  `RichText`'s new `highlight`; also `markRichBlocks`, `inlineWords` and the
  `Marked*` types. Left empty, every section draws exactly as before.
- Page states (C14): every section's look takes `showWhen` ("Show after a
  visitor action"): a state's name and whether the section shows only once
  it's on or only until it is, as a thank-you after a form. A same-site
  link to `?state=name` turns a state on and `?state=-name` turns it off,
  the way back; a form section's new `setsState` turns one on once sent
  (read by the app, never drawn). The page draws `shownBlocks(blocks,
states)`; also `stateChange`, `changedStates`, `stateLink`, `stateName`,
  `cleanShowWhen`, `blockShows`, `pageStates`, `readStateCookie`,
  `stateCookieValue`, `STATE_QUERY`, `STATE_COOKIE`, `MAX_PAGE_STATES`. A
  block with a state writes `data-show-when`; without one it draws exactly
  as before.
- Buttons inside a card (C2): link, featured, picture, video, YouTube and
  text cards take `actions`, up to two buttons under their words, each with
  words, a link, a style (filled, outline, soft or text only) and the usual
  new-tab, paid and no-follow choices. Left unset, the first is filled and
  the second an outline. They sit beside the card's own link, never inside
  it, and follow a card surface's colour. One shared setting,
  `CARD_ACTIONS_SETTINGS` ("Buttons" in the panel), drawn by
  `<CardActions>`; also `cardActions`, `CARD_BUTTON_STYLES`,
  `MAX_CARD_ACTIONS`. A card with no buttons draws exactly as before.
- Badges on any section (C3): every section's shared look takes a `tag`
  group (`BlockLook.tag`, "Badge" in the panel; not `badge`, which a few
  blocks already have): short words such as New, Most popular or Sold out,
  a colour (the page's button colour if left empty), a style (filled, soft
  tint or outline), where it sits (above the content, inside a corner or
  edge, or across the edge like a sticker), which of eight corners and
  edges, a tilt of up to 10° either way, and a date after which it hides
  itself. `<Block>` draws it first inside the section, so screen readers
  read it first; a filled badge in its own colour gets words that reach
  4.5:1, and a section that clips its picture stops clipping for a badge
  across its edge. A badge with a date also checks the visitor's clock, so
  a cached page hides it on time; the editor still shows it, struck through. Pinning
  is a shared placement (`placementProps`, `PLACE_ANCHORS`,
  `PLACE_OVERLAPS`, with a `round` option for a dot on a round picture)
  that other parts can reuse. Also `SectionBadge`, `cleanBadge`,
  `badgeProps`, `badgeEndsAt`, `badgeEnded`, `BADGE_PLACES`,
  `BADGE_STYLES`, `MAX_BADGE_TILT`. With no badge set, every section draws
  exactly as before, byte for byte.
- Media beside a card's words (C4): action, featured link, link, booking,
  membership and text cards take `media`, a picture, an icon (an emoji or a
  small logo in a tinted tile), a round photo, or up to three pictures
  stacked or fanned out, placed before the words, after them or on top, in
  three sizes. One shared group, `CARD_MEDIA_SETTING` ("Beside the words"
  in the panel), drawn by `<CardMediaView>` and placed by `<MediaBeside>`;
  also `cleanCardMedia`, `CARD_MEDIA_TYPES`, `CARD_MEDIA_PLACES`,
  `CARD_MEDIA_SIZES`, `MAX_CARD_MEDIA_PICTURES`. It grew out of the action
  card's own `media` group and keeps its names and values, so action cards
  saved before look the same. Pictures are read by their alt text or
  skipped when it's empty, and an address a page may not load is dropped.
  On a link card it takes the place of the preview picture. With no media
  set, every card draws exactly as before, byte for byte.
- Prices on any card (C5): action, featured link, link and text cards take
  `price`, a price with an optional old price struck through, the saving
  worked out from the two (the shared saving line: "Save {amount}" unless
  the creator words it, `{percent}` for the percent off),
  a period for a price that repeats ("/ month") and a few words after it
  ("one-time", "bundle"), in three sizes. With no period the price reads as
  paid once: nothing like "/ month" is filled in. One shared group,
  `CARD_PRICE_SETTING` ("Price" in the panel), drawn by `<CardPriceView>`
  through `<Price>`, which takes a new optional `note`; also
  `cleanCardPrice`, `CARD_PRICE_SIZES`. It sits inside a link card's and a
  featured link's link, under their words. An action card that sells a
  product shows the product's price, never a typed one. With no price set,
  every card draws exactly as before, byte for byte.
- Sheets and pop-ups from any link (C6): every link and button, a card's
  own buttons included, takes `opens` ("Open over the page"): go to the
  link as usual, or open as a sheet from the bottom or a pop-up, with an
  optional heading and a line under it (left empty, the heading is the
  link's words). A link to `#name` opens the sections whose new look
  setting `overlay` ("Show in a pop-up") is that name: they leave the page
  and show only there. It's the browser's own dialog, opened with no
  script, so it works on a live page: focus stays inside, Escape, the close
  button, a press outside and a phone's back gesture close it, focus goes
  back to the link, and it's named by its heading. It stays still for
  visitors who ask for less motion. The page draws one `<SiteOverlay>` for
  each of `pageOverlays(blocks)`; also `linkOverlay`, `overlayTarget`,
  `overlayName`, `overlayOpener`, `overlayCloser`, `withoutEmptyOverlays`,
  `LINK_OPENS`, `OVERLAY_LABELS`, `CloseIcon` and the page words `overlay`
  (Close, More) in all six languages. In the editor's preview a link
  doesn't open its sheet, as a link doesn't open. A desktop browser's back button
  can't close it without script. With nothing set, every section draws
  exactly as before, byte for byte.
- Forms (C7): a new section, `form-section` (`FormSection`), with the
  creator's own questions, up to 12: a short or long answer, an email, a
  phone number, pick one and pick any, with options shown together under
  a group name. Questions can be required; "Required" shows beside them,
  and the browser outlines one left empty or answered wrongly when the
  visitor tries to send, with no script. Answers post to the app as
  `q<n>` by place, with the usual box only bots fill in. `next` opens a
  link, booking page or download once the answers are in, and
  `passAnswers` adds answers whose question has a `key` to its address
  (as "name", "email" or "a1"), so a booking page can fill in its own
  form. `sendTo` (email on by default, and an https webhook) is read by
  the app and never drawn: the page's HTML has no webhook or next link.
  The server checks with the same rules as the browser: `checkFormAnswers`
  (required, email, phone, picks among the options, lengths, the bots'
  box), `formNextHref`, `cleanFormSendTo`, `cleanFormFields`,
  `formCollects` (for a privacy policy reminder), `FORM_SECTION_LABELS`
  in six languages. Nothing else changes: the form's outlines in
  tokens.css match only `[data-block='form-section']`.
- Collections (C8): a new section, `collection` (`Collection`), with up
  to 24 items as a list, a grid (2, 3 or 4 to a row from a tablet up) or a
  row to scroll. Each item is a small card with a title, a line under it,
  a picture, a price and a link, and takes the shared card groups: its own
  card style (`surface`), up to two buttons (`actions`), a badge (`tag`),
  something beside its words (`media`), a price with an old price and the
  saving (`price`) and a link that opens a sheet or pop-up (`opens`). An
  item can sell one of the creator's products (`sell`): it then shows a
  buy button and no typed price. An optional closing row (`end`) shows a
  bundle, such as "Or get all 13 for $49", as a link or with its own buy
  button. The row to scroll runs no script and never moves by itself: Tab
  reaches it, the arrow keys move it, items snap into place, and it only
  scrolls smoothly for visitors who haven't asked for less motion. Also
  `collectionItems`, `collectionEnd`, `COLLECTION_LABELS` in six
  languages, and `SURFACE_SETTING` and `TAG_SETTING`, the card style and
  badge groups on their own, for a block's items to share. Nothing else
  changes: the card style in tokens.css also matches `[data-item-card]`,
  and a section's badge still edits as `tag.text`.
- Live status (C9): every section's shared look takes a `presence` group
  (`BlockLook.presence`, "Live status" in the panel; not `status`, which
  forms already have): Online, Open now, Busy, Live now, Away or Closed,
  set by hand or worked out from a week of opening hours (up to 14
  stretches, each with its days, overnight ones counting for the day they
  start) in an IANA time zone, with its own words and colour, and what to
  show outside the hours (another state with its own words, such as "Back
  Monday", or nothing). It's a dot, whose words screen readers read and a
  pointer shows, or a pill with the dot and its words, and every state has
  its own shape as well as its colour (a filled dot, a dot with a bar, a
  ringed dot that pulses a few times, a hollow ring), so it never rests on
  colour alone. It goes on the section's picture (the profile photo, or the
  photo beside a card's words, in place of its live dot) or in any corner
  of the card, using the badges' shared placement; a section with no
  picture shows it on the card. One that follows hours is worked out where
  the page is drawn, then rechecked in the visitor's browser at the moment
  the hours open or close, so a cached page stays right. The schedule
  maths is pure and tested across time zones, midnight and clock changes:
  `cleanStatus`, `statusIsOn`, `statusAt`, `nextStatusChange`,
  `zoneMoment`, `statusCorner`, `statusLabel`. Also `SectionStatus`,
  `StatusMark`, `STATUS_SETTING`, `STATUS_STATES`, `STATUS_OFF_STATES`,
  `STATUS_SOURCES`, `STATUS_STYLES`, `STATUS_TARGETS`, `MAX_STATUS_HOURS`,
  and `STATUS_WORDS` in six languages (page words `status`). With no
  status set, every section draws exactly as before, byte for byte.
- Layered backgrounds (C10): a background, the page's or any section's,
  can be `{ type: 'layers', layers: [...] }`, up to six layers drawn front
  first: glows, a pattern, a gradient and a picture together, such as faint
  dots over a peach glow from one corner. A glow takes a theme colour or a
  colour of the creator's own (`ownColor`, checked like every colour), a
  place in any of the eight corners and edges or the centre (the badges'
  placement names, so start and end follow a right-to-left page), a size
  and a strength of up to 40%. A pattern can take an own colour too. At
  most one picture, which keeps its dim layer and stays put on a page like
  a picture alone, and one pattern of stars; a gradient in a layer stays
  still. Every value is a theme colour, a checked colour, a number or a
  checked address, never typed CSS. `backgroundIssues` and
  `pageBackgroundIssues` check words against every colour the layers can
  make, counting overlapping glows together, and `fixBackground` /
  `fixPageBackground` offer every layer made gentler by the same share.
  The section setting is `background`'s new Layers kind
  (`BACKGROUND_LAYERS_SETTING`, a list inside the group). Also
  `GLOW_PLACES`, `LAYER_TYPES`, `MAX_LAYERS`, `DEFAULT_GLOW_SIZE`,
  `MIN_GLOW_SIZE`, `MAX_GLOW_SIZE`. The old kinds draw exactly as before,
  byte for byte.
- Typography (C11): the theme takes `headingFont`, a font for headings
  and the creator's name apart from `font`, which every other word keeps;
  `textSize` (`compact`, `normal` or `large`) for the whole page; and
  `fonts`, the creator's own uploaded fonts, drawn by `<CreatorTheme>` as
  `@font-face` rules with `font-display: swap`. A face is used only with a
  checked family name, an https address or a path on the site ending in a
  font file kind (woff2, woff, ttf, otf), a weight or a variable font's
  range, and a style; at most eight (`MAX_FONT_FACES`). A browser loads a
  face only when words on the page use it, and `fontPreloads` names the
  one or two worth preloading. `SITE_FONTS` is a wider list of sixteen
  fonts devices already have, the looks' five among them, so picking one
  loads nothing; `siteFontStack` puts an uploaded family in front of a
  fallback of its kind. Sizes stay in rem, so they follow the visitor's
  own text size and zoom; compact leaves the two smallest sizes as they
  are. A section can take its own heading font (`headingFont`, "Own
  heading font"); a section with only its own font keeps it for its
  headings too. Also `cleanFontFaces`, `fontFaceCss`, `isSafeFontFamily`,
  `firstFontFamily`, `siteFont`, `FONT_FALLBACKS`, `FONT_FORMATS`,
  `SITE_FONT_KINDS`, `SITE_TEXT_SIZES`. A theme without them draws exactly
  as before, byte for byte.
- Page motion (C12): the theme takes `entrance`, how the page's sections
  appear as it opens: `none` (the default), `fade`, `rise`, or `stagger`,
  which brings them in one after another, top to bottom. The sections are
  the children of `<SitePage>`, which now marks itself `data-site-page`,
  and the blocks of `<SiteGrid>`. It is CSS only, so it needs no script,
  plays once in under a second and a half (the tenth section and later
  come in together), leaves nothing moved or see-through once it ends, and
  is always off for visitors who ask for less motion. A section whose
  block picks its own entrance (`motion`) keeps that one; the `motion`
  look's `none` now reads "As the page". `PAGE_MOTION_SETTINGS` offers the
  page's `entrance` and `hover` (what links and linked cards do under the
  pointer, which the theme already took) with plain labels, for an editor
  and an agent's schema. Also `SITE_ENTRANCES`, `SiteEntrance`. A theme
  without an entrance draws exactly as before; SitePage only gains its
  `data-site-page` attribute.
- A footer of the creator's own (C13): `CreatorFooter` takes `menu`, a row
  of small links (other pages of the site, a handle, an email) with a dot
  between each two, `copyright`, a line where `{year}` becomes this year
  (or the `year` prop), and `credits`, the creator's own thanks such as
  "Photos by Ana", beside the policy links and "Made with Levuche". With
  any of them, the footer becomes a column (small links, the policy row,
  then copyright and credits), laid out by the block's `align` look (centre
  for many link-in-bio pages). The small links are a navigation named
  "Site links" (`menuLabel`, and the new `siteLinks` page word in every
  language), and each is at least 24 px tall. `FOOTER_SETTINGS` describes
  `menu`, `copyright` and `credits`, and the footer section's panel offers
  them; `FOOTER_LAYOUT_SETTING` (spread or in the middle) is for an app
  that keeps one footer for the whole site. `cleanFooter` keeps only links
  `isSafeHref` passes, up to `MAX_FOOTER_LINKS` (8), and words up to
  `FOOTER_TEXT_LIMIT`; also `footerCopyright`, `hasFooterContent`,
  `FOOTER_LAYOUTS`, `FOOTER_LINK_LIMIT`, `FooterContent`, `FooterLink`,
  `FooterLayout`. A footer with none of them draws exactly as before.

### Fixed

- A membership card with no period no longer shows "/ month" (ui#164): an
  empty "Per" arrives as nothing, and the card filled in "month", so a
  one-time price read as monthly. Left out or empty, the price is paid
  once, as on any card's price. A period typed with its own slash
  ("/month") shows once ("/ month"), on every block with a price. The
  unused `props.month` page word is gone from every language.

### An app must change

- Membership cards saved with "Per" left empty showed "/ month" and now
  show no period. A creator whose tier repeats types "month" in "Per".

- To offer badges, add `tag` to the look fields an editor shows and to any
  list of look keys an app passes on (Levuche app: `LOOK_NAMES` in
  `src/lib/blocks.ts`, `LOOK_KEYS` in `src/components/page-blocks.tsx`).
- To offer sheets and pop-ups, add `overlay` to the same two lists, and
  draw the page's overlays: leave sections with an `overlay` name out of the
  page, draw a `<SiteOverlay>` for each of `pageOverlays(blocks)` holding
  the sections of that name, inside the page's theme, and pass each
  section's props through `withoutEmptyOverlays` so a link to an empty
  pop-up goes to its address as before.

- To offer the form section, render `FormSection` with `action` (a
  same-site address the app answers) and, after a send, `status`, and on
  a problem `values` and `problems` from `checkFormAnswers`. Read
  `sendTo`, `next` and `passAnswers` from the saved settings on the server
  only. A form collects data, so count it for the privacy policy reminder
  (`formCollects`).

- To offer the collection section, add `collection` to the editor's
  blocks. To sell from it, give each item and the closing row that has a
  `sell` its `buyHref` (or `sellState`), as for any selling block, and
  count a page whose items link to a product as selling.

- To offer live statuses, add `presence` to the look fields an editor
  shows and to any list of look keys an app passes on (Levuche app:
  `LOOK_NAMES` in `src/lib/blocks.ts`, `LOOK_KEYS` in
  `src/components/page-blocks.tsx`). Its `zone` is a time zone field
  (`kind: 'timeZone'`), and its `hours` a list inside the group.

- To offer layered backgrounds, let the page's background take
  `type: 'layers'` (`PAGE_BACKGROUND_TYPES` now lists it), for example
  with `BACKGROUND_LAYERS_SETTING`'s fields, and keep it when a saved
  theme is read. A section's background setting offers it already.

- To offer typography, keep `headingFont`, `textSize` and `fonts` when a
  saved theme is read, add `headingFont` to the look fields an editor shows
  and to any list of look keys an app passes on (Levuche app: `LOOK_NAMES`,
  `LOOK_KEYS`), and serve uploaded font files yourself: a creator page must
  allow them in its `font-src`, and a file on another origin needs
  `Access-Control-Allow-Origin`. Preload `fontPreloads(theme.fonts,
[theme.font, theme.headingFont])` with `crossorigin` for the first paint.

- To offer page motion, keep `entrance` (and `hover`) when a saved theme
  is read, and offer them where the page's design is set, for example from
  `PAGE_MOTION_SETTINGS`. Draw the page's sections as the children of
  `<SitePage>`, one child per section, or as `<SiteGrid>` blocks.

- To offer a site-wide footer, keep one `FooterContent` for the site, read
  it with `cleanFooter`, offer `FOOTER_SETTINGS` and `FOOTER_LAYOUT_SETTING`
  where the site is set up, and pass `menu`, `copyright` and `credits` to
  the `CreatorFooter` on every page, with `align="center"` for the
  `center` layout.

## 0.15.0 (2026-12-05)

Any section drawn as a card can take its own card style: a solid,
gradient, soft, outline or glass fill in its own colour, with a shadow in
that colour, and its words kept readable.

### Added

- Card surfaces (C1): every section's shared look takes a `surface` group
  (`BlockLook.surface`, "Card style" in the panel): a fill (solid,
  gradient, soft tint, outline or glass), the card's own colour over the
  page's accent, a gradient's end colour and angle, light or dark words, and
  a shadow in the card's colour. Words stay readable on their own: a colour
  too close to them is deepened or lightened just enough to reach 4.5:1
  (`surfacePaint`), and a tint, outline or glass keep the page's text. The
  colour is the accent inside the card, so its buttons follow it. With no
  surface set, every page draws exactly as before. Also `surfaceProps`,
  `cleanSurface`, `isStrongFill`, `SURFACE_FILLS`, `SURFACE_INKS`,
  `SURFACE_SHADOWS`, `SURFACE_INK_COLORS`, `DEFAULT_SURFACE_ANGLE`.

### An app must change

- To offer card surfaces, add `surface` to the look fields an editor shows
  and to any list of look keys an app passes on (Levuche app: `LOOK_NAMES`
  in `src/lib/blocks.ts`, `LOOK_KEYS` in `src/components/page-blocks.tsx`).
  Nothing changes until then.

## 0.14.0 (2026-12-05)

A profile tagline's `*italic*` and `**bold**` are drawn instead of shown
as typed, and "Words to set apart" match through them, with a shared helper
other text settings can use next. The saving line beside an old price says
plainly that the amount is worked out, and takes `{percent}`.

### Fixed

- A profile tagline's `*italic*` and `**bold**` marks are drawn, never shown
  as typed, and "Words to set apart" match with or without those marks in
  the tagline or in the words. A tagline with no marks draws exactly as
  before. Addresses in a tagline stay words, as before.
- The saving line beside an old price (`saveLabel`) says plainly what it
  takes. Left empty it shows "Save" and the amount worked out from the two
  prices, as before; set, it's a template with `{amount}` where the amount
  goes. An agent sent `$132` believing "Save" would be added, and the card
  showed only "$132". Labels already set show exactly as they did.
- Typing the saving line in place starts from its template ("Save
  {amount}"), not the words shown ("Save $132"), so an edit keeps the
  amount worked out. `EditMode` starts a box from a part's
  `data-edit-start` (`EDIT_START_ATTR`) when `readValue` gives nothing.

### Added

- `HighlightedText`, `highlightRuns` and `plainWords`: short text with its
  marks read and words set apart, for any setting that takes "Words to set
  apart" (the tagline today; headings and card titles can use it next).
- `{percent}` in a saving line, the whole percent off the old price, as
  `{percent}% off`. Left out when it's under 1%.
- `savingLine`, `percentSaving` and `SAVING_FILLS` (in
  `src/system/saving.ts`, with `priceSaving` and `yearlySaving`), so any
  block or app that shows an old price words its saving the same way.

### An app must change

Nothing is required. Text an app shows outside the page (a shared link's
description, search results) can drop the tagline's marks with `plainWords`
where it can import @levuche/ui.

## 0.13.0 (2026-12-05)

Fixes and checks found in a review of every block: a social card takes a
pasted profile link, links, colours, dates, time zones, phone numbers and
words longer than their field are checked before they're saved, booking,
ticket and message blocks work on a page that runs no script, a secret
calendar address is never shown, social icons draw each platform's own
mark, and FAQ questions can start open.

### Fixed

- A social card's Username takes a pasted profile link and keeps just the
  name: `https://x.com/levuche` shows "@levuche", never "@https://…". A
  YouTube channel id (`UC…`) links to its `/channel/` page, LinkedIn takes
  `company/name` or `school/name` as well as a person, and a Mastodon
  `name@server` links to the account on its server.
- `isSafeHref` reads the whole address, not only its start. A web address
  needs a host, and no user name, password, space or hidden character
  (`https://good.example@evil.example` showed one site and opened another).
  `mailto:` needs an address, and `tel:` and `sms:` a number.
- `fitsSetting` checks `link` and `picture` settings as addresses, so a
  component link read with `readComponentLink` drops a `javascript:` link
  or an unsafe picture. Empty still means none.
- `MessageCard`'s button links on a page that runs no script, as creator
  pages don't. `hideFromSource` is now off by default and no longer a
  creator setting: with it on, the button has no link until the page runs.
  With `editable` on, the message box appears only once the page runs:
  without script the card shows the ready message and the button sends it.
- `CalendarEmbed` never shows a calendar's secret address: Google's
  "Secret address in iCal format" and any other iCal address that isn't a
  public Google calendar or a published Outlook one. It used to fall back
  to a plain link, which gave every visitor every event's details.
- A QR code whose link is too long for its level is drawn at the highest
  lower level it fits, instead of not at all. New `qrLevelFor` says which
  level that is, or null when the link fits at none, for an editor's
  "Needs a fix". `QR_LEVELS` lists the levels.
- An app badge's link must be the app's page in its own store:
  apps.apple.com for the App Store, play.google.com for Google Play. A badge
  that would open anywhere else is left out. New `isAppStoreLink`.
- The profile heading keeps a space between the name and the badge, so
  screen readers and search results read "Ananya Rao RYT-500", not
  "Ananya RaoRYT-500". Nothing moves on the page.
- An Eventbrite ticket link keeps the creator's own query, such as
  `?discount=EARLYBIRD` or an affiliate tag, so "Get tickets" opens the
  discounted page. Share-tracking parts (`utm_*`, `fbclid`, `gclid` and the
  like) are dropped, and each kept part is encoded again.
- A YouTube section with a Shorts link is upright, typed or pasted, however
  its "A Short" toggle was left. `isShortsLink` tells one apart.
- Tickets take a Luma event's page with its id in it
  (`luma.com/event/evt-…`), not only its embed link.
- The YouTube and Tickets help no longer offers a bare id, which the link
  check refuses; it names the links that work.
- `BookingEmbed` and `TicketEmbed` are a plain link to the booking or
  ticket page until the page runs script, for either `display`. On a page
  that runs none, as creator pages don't, the pop-up button did nothing and
  its link sat in a dialog that never opened. The editor's preview shows
  the same link, so the creator sees what visitors see.
- A phone number needs its country code, after `+` or `00`. `cleanPhone`
  took `9876543210` alone, and `wa.me/9876543210` reads as a number in
  Iran, so visitors' messages went to someone else.
- `cleanEmail` takes a domain in another script, as `name@exämple.com`,
  and writes it in its ASCII form (`name@xn--exmple-cua.com`).
- `SaveContact` puts the email and phone in the contact card only when
  they're checked, so "call me maybe" no longer lands in a visitor's phone.
- A picture can be published as only decoration. The help said to leave
  its description empty, but the description was required. The picture
  block has an "Only decoration" toggle: when on, the picture is drawn with
  `alt=""` and its description isn't asked for. A linked picture still names
  its link, by its description, its caption or the site it goes to.
- `isSafeColor` refuses colours a page can't use: hex with other than 3, 4,
  6 or 8 digits (`#12345`), and `rgb()`, `hsl()` or `oklch()` with empty,
  missing, extra or out-of-range parts (`rgb(,,,)`, `rgba(0,0,0,-5)`).
- `fitsSetting` reads a `dateTime` setting as strictly as a page does, with
  the new `isEventTime`: `"1"` and `"2026-02-30"` no longer pass.
- An FAQ question can start open with its own "Start open" toggle. The
  "Open at first" number counted from 0, so 1 opened the second question and
  a one-question list opened none. The number stays for apps (`defaultOpen`,
  from 0), and one past the last now opens the last. Example pages open
  their first question.
- The profile's turning words stop by themselves on a page that runs no
  script, such as a published creator page: one turn in under five seconds,
  ending on the first word (WCAG 2.2.2). The pause button is drawn only once
  the page runs its script, where it works. New `NO_SCRIPT_MOTION_SECONDS`
  and `noScriptTurnSeconds`.
- Words typed on several lines keep their lines on the page in every long
  text setting: profile tagline, FAQ answer, testimonial quote, map address,
  ready message, the line under a title on cards, embeds and booking and
  membership blocks, and the rest. A test now checks every long text
  setting of every block.
- A FAQ answer draws bold, italic, links and lists the way a text block
  does, so `[the schedule](https://…)` is a link instead of raw brackets.
  Unsafe links show their words only. An answer passed as a React element
  is drawn as before.

### Added

- `socialCardHref` and `socialCardNeedsLink`: the address a social card
  links to, and whether the editor has to ask for one before publishing.
- A `timeZone` kind for text fields: every time zone setting takes only a
  zone's name (`Asia/Kolkatta` is refused as `not-a-time-zone` before it's
  saved, not dropped on the page), and `timeZoneNames()` lists the zones
  for the app's picker.
- `isPrivateCalendarAddress`, for the editor to refuse a secret calendar
  address when it's pasted and at publish.
- Each social platform's own mark, drawn in one colour from a 24 by 24 path:
  `SocialPlatformIcon` and `SOCIAL_ICON_PATHS`. The social card shows it in
  place of the platform's first letter, and social icons show it when a link
  has no `icon`, read from the address with the new `socialPlatformFromHref`
  (any other address gets a globe).
- Bluesky, Mastodon, Snapchat, Telegram and WhatsApp as social platforms, with
  their names, colours, button words and, where a name is enough, profile
  links.
- `phoneProblem` and `contactCardIssues`, for the editor to say beside the
  field, and before publishing, "Add your country code, like +91" or that an
  email isn't an address.
- A most-characters limit (`maxLength`) on every text field, from the shared
  `TEXT_LIMITS` (label 40, name 80, title 120, short 300, long 2,000), and a
  `kind` on the email, phone, username and message fields. `textProblem`
  says why words don't fit, `cleanUsername` checks a username for its
  platform, and `fitsSetting` uses both. The JSON schema carries the limits
  and `format: "email"`.
- `settingShown(field, beside, parent)`: whether a field shows by its
  `when`. A required field that doesn't show isn't asked for.

### An app must change

- Links a creator saved that the stricter check refuses now show no link.
  Check saved pages with `fitsSetting` before publishing.
- Drop a saved `hideFromSource: true` from Message button sections before
  publishing, or their button stays dead on the live page.
- App badges whose link isn't on their store no longer show. Check them
  with `isAppStoreLink` and show the creator what to fix.
- To show a platform's own mark in social icons, leave out `icon` instead of
  passing a general one (a camera for Instagram, a globe for the rest). An
  `icon` you pass still wins.
- `SOCIAL_PLATFORMS` has five more names, so a list keyed by it needs them.
- A saved Message button or Save contact phone number without its country
  code now gives no link and is left out of the card. Show
  `phoneProblem` or `contactCardIssues` to the creator before publishing.
- `fitsSetting` now refuses words over their field's `maxLength`, and an
  email, phone or username that isn't one. Pass the block's values as its
  third argument so a username is checked for its platform and a message
  for its channel. Show `textProblem` beside the field, and use the same
  limits on the server.
- Before publishing, ask for a required field only when `settingShown` says
  it shows, so a picture marked only decoration publishes with no
  description.
- Before publishing a social card, ask for its profile address when
  `socialCardNeedsLink` says so (Discord, Spotify, WhatsApp, a Mastodon
  name without its server, or no handle), or it publishes with no button.
- Colours and dates a creator saved that the stricter checks refuse were
  already dropped on the page; `fitsSetting` now says so when saving.
- An FAQ's `defaultOpen` is no longer a creator setting. Move a saved
  `defaultOpen: n` to `open: true` on question `n` (from 0), or keep passing
  it from the app.
- The no-script test no longer needs to strip the word ring's pause button
  (`motion_pause`): a server render doesn't draw it any more.

## 0.12.0 (2026-12-02)

Example pages an app can start a page from, creator pages that sell the
creator's own items with a plain buy link, the buyer's buy and order pages,
editor hints on settings, a stars background that can twinkle, and a
smaller profile badge.

### Added

- Example pages: `EXAMPLES`, 200 made-up creator pages in 10 categories
  (`EXAMPLE_CATEGORIES`), 8 layouts (`EXAMPLE_LAYOUTS`) and 20 brand themes
  (`EXAMPLE_THEMES`), moved here from levuche.com so the app can start a
  page from one. `exampleTheme(example)` is the SiteTheme to save and
  `exampleStarter(example, { name })` the sections with everything made up
  taken out. Also `exampleBySlug`, `examplesIn`, `exampleCategory`,
  `mixedExamples`, `relatedExamples`, `exampleIssues`, `examplePicturesFrom`
  and the theme helpers (`exampleSiteTheme`, `exampleThemeFacts`,
  `exampleBackgroundWords`, `EXAMPLE_FONTS`, `EXAMPLE_FONT_NAMES`).
- A `stars` background pattern: small stars joined by fainter lines, like
  constellations. A pattern's `move` makes them twinkle a couple of times
  as the page opens, in under five seconds, and never for visitors who ask
  their device for less motion. The Background setting that was Drift
  slowly is now Move gently and says so.
- `BuyLink`: the buy control of a creator's page, a plain `<a>` to the
  item's buy page in the site's button look, or words that aren't a link
  ("Sold out", "Not on sale right now", "Not taking orders right now").
  It only links to a path on the same site (`sameSitePath`).
- `buyHref` on every block that sells (and `yearlyBuyHref` on a pricing
  plan): the item's buy page, from the app. `SlotPicker` adds the chosen
  start as `?slot=`.
- `BuySummary` and `OrderSummary`: the bodies of the buyer's buy page and
  order page, with no script, and their words in every page language
  (`BUY_SUMMARY_LABELS`, `ORDER_SUMMARY_LABELS`, page words `buySummary`
  and `orderSummary`).
- `SaleSplit`: what a sale splits into, for the creator, from kit's
  `feeSplit` output, with `SALE_SPLIT_LABELS`.
- `CREATOR_SELLS` and `cleanItemSell`; `fromProduct` on a price setting and
  `productFields(settings)`, to list the prices that come from a product.
- `Field` takes `error`, shown under the box and read with it.
- A 320 px Small phone screen in Storybook.
- Editor hints on any setting, for people's editors only: `panel` (the
  tab it goes in: content, style or more), `when` (show it only when a
  field beside it has one of some values, or is filled), `control` (a
  drawing the editor may use) and `optionIcons` (an icon per option).
  `SETTING_PANELS`, `SETTING_CONTROLS` and the types `SettingPanel`,
  `SettingControl` and `SettingWhen` are exported, and `SETTING_ICONS`
  gains `align-start`, `align-center`, `align-end`, `tablet` and
  `desktop`. The look, link behaviour and the editor's sections carry
  them. `settingsToJsonSchema` doesn't write them, so what an agent is
  told a block takes is the same; `fitsSetting`, `settingDefaults` and
  component links ignore them. Nothing to change in an app.
- `npm run typecheck` fails on a `when` hint that names a field not
  beside it, or a value that field can't take.

### Changed

- A creator's page sells items only: every product setting has
  `sells: ['item']`, and `readSell`, `sellJson` and the blocks refuse plans
  and credit packs. `sell` on the blocks is now `ItemSell`.
- The press is a link, never a button: blocks no longer write `data-sell`
  or report a sale through `useBlockActions`. A block with `sell` and no
  `buyHref` shows "Not on sale right now".
- While a product is set, its prices are marked as the product in edit
  mode, not as text to type.
- The profile header's badge is a small pill that wraps under the name,
  not words at the name's size, so a longer badge no longer squeezes the
  name onto several lines.

### An app must change

- `SellState` is now `idle`, `sold_out`, `unavailable` or
  `not_taking_orders`: `sending` and `error` are gone (an unknown state
  shows as not on sale). `SellLabels` is now `soldOut`, `unavailable` and
  `notTakingOrders`.
- Give each selling block `buyHref` (`/buy/<section>`), or it shows as not
  on sale. Code that read `data-sell` from the page, or passed a plan or
  credit pack as `sell`, must stop.
- `BuyRender` now has `sell: ItemSell` and `href`.
- `cleanBackground` and `cleanPageBackground` now always return a
  pattern's `move` (`true` only for `stars` with `move` set). Code or tests
  that compare a cleaned pattern field by field must expect it.

## 0.11.0 (2026-12-02)

Component links you can copy from the gallery and paste into the editor,
and softer gradients.

### Added

- Component links: `componentLink` writes a block and its settings as an
  address on the public gallery (`<origin>/components/<id>?settings=…`),
  and `readComponentLink` reads one back for the page editor, keeping only
  the block's own and look settings whose values fit, and never a picture.
  Also `COMPONENT_LINK_PATH`, `COMPONENT_LINK_PARAM` and
  `MAX_COMPONENT_LINK_LENGTH`.
- A gradient's `strength`: how much of each colour shows over the block's
  fill, or the page's colour for the page's own gradient, from 10 to 100
  percent (100 if left out, as before). A block's Background settings have
  it as Gradient strength. `MIN_GRADIENT_STRENGTH` is exported.

### Changed

- `backgroundIssues` and `pageBackgroundIssues` suggest a softer gradient
  when words can't be read on one of its colours, so `fixBackground` and
  `fixPageBackground` now soften a gradient through the accent or band
  instead of leaving it unchanged.

### An app must change

- `cleanBackground` and `cleanPageBackground` now always return a
  gradient's `strength` (100 when it was left out). Code or tests that
  compare a cleaned gradient field by field must expect it.

## 0.10.0 (2026-12-02)

Players that work on a page with no script, and block settings as JSON
Schema.

### Fixed

- A player's play button works on a page that runs no script, such as a
  live levuche.page: it's a link to the song, video, map or stream at the
  other site, and with script the press still plays it in the page. In the
  editor's preview it stays a still button. `PlayFrame` takes the link as
  `href`; the players, YouTube, the map and the live stream pass theirs.
- The inline Luma ticket and the booking calendar draw a still picture
  until script runs, so a live page shows no blocked frame.

### Added

- `settingsToJsonSchema(fields, { notes, words })` and `settingToJsonSchema`
  describe a block's settings as JSON Schema, for AI agents and other
  programs that build a page. They use plain keywords only (no `$ref`,
  `oneOf` or `patternProperties`), so strict tool schemas accept them.

### An app must change

Nothing is required. A live page that drew players as dead buttons now
draws links, with no change in the app.

## 0.9.0 (2026-12-01)

Light, dark, or as the visitor's device is set.

### Added

- A page can follow the visitor's device (app #3): `SiteTheme.scheme` takes
  `auto` (`SITE_SCHEMES`), with `colors` as the light version and the new
  `darkColors` as the dark one. Visitors see whichever their device is set
  to, and it switches when they change it, with no script. `CreatorTheme
scheme="light"` or `"dark"` on an auto theme shows that version alone,
  and `schemeTheme(theme, scheme)` gives it as a theme.
- Every look has a light and a dark version (`SiteLook.versions`), and
  `lookTheme(name, scheme)` builds a look in light, dark or `auto`. Every
  version can be read.
- `contrastIssues`, `backgroundIssues`, `pageBackgroundIssues` and
  `nameColorIssue` check both versions of an auto theme, marking dark ones
  with `inDark: true` and "in dark mode" in the label. `fixContrast`,
  `fixBackground` and `fixPageBackground` fix both.

### An app must change

Nothing is required. Light and dark themes draw as before. Code that
indexes `SCHEME_COLORS` with `theme.scheme` must check for `'dark'` first
(`scheme === 'dark' ? 'dark' : 'light'`), since `scheme` can now be
`'auto'`. To offer the device's setting, keep `scheme: 'auto'` and
`darkColors` in the saved design and pass them in `SiteTheme`.

## 0.8.0 (2026-11-30)

A background for the whole page, behind every block.

### Added

- A page background behind every block, set with `SiteTheme.background`
  (app #3): a soft glow of the accent, band or link colour from a corner
  (`{ type: 'glow', corner, color, strength }`), or any block background
  (a gradient, a faint pattern or a picture under a layer of the page's
  colour). `CreatorTheme` draws it; `siteThemeStyle` and
  `siteThemeAttributes` carry it for an app that builds its own root.
- `pageBackgroundIssues(theme)` and `fixPageBackground(theme)` check that
  words straight on the page can be read on it, and suggest a fainter glow
  or pattern, or a stronger layer over a picture.

### An app must change

Nothing is required. A theme without `background` draws a plain page, as
before. To offer page backgrounds, keep `background` in the saved design,
clean it with `cleanPageBackground` and pass it in `SiteTheme`.

## 0.7.1 (2026-11-30)

A fix for the page editor on phones and tablets.

### Fixed

- The editor's add button under a selected block never covers the block's
  last line: the frame keeps room for it. With 0.7.0's snug rows, a profile
  with only a name had the button over the name on a phone or tablet.

### An app must change

Nothing is required. In the editor, each section's frame has a little
more room under it (12 px with a mouse, 18 px on touch).

## 0.7.0 (2026-11-30)

A page of its own for each of a creator's policies, and a blank field
takes no space on the page.

### Added

- `PolicyPage` (`creator-policy`, group Page): one of a creator's policies
  on a page of its own, with its title, description, "Last updated {date}",
  the text with headings, lists and links, and an optional "Back to
  {name}". New words group `policy` (`updated`, `back`) in all six
  languages, `POLICY_LABELS` and `policyDate(updated, locale)`.
- The rich text format reads `## ` and `### ` headings when asked
  (`parseRichText(text, { headings: true })`, `<RichText headings>`), and
  takes a `maxLength` (`POLICY_TEXT_MAX_LENGTH` is 100,000). Other blocks
  are unchanged: `##` stays as typed.

### Changed

- A blank field takes no space. `SiteGrid` rows are as tall as what's in
  them, no longer at least 3rem, so a block with little in it, like a
  profile with only a name, has no empty space under it, however many rows
  it spans (the space between rows is now each block's margin, not a row
  gap) (`BLOCK_SIZES`
  heights now only guide an editor). Every block treats a field that holds
  only spaces or line breaks as empty (`filled()`), a card with no picture
  draws no empty tile, and `SocialIcons` with no links and `EventList` with
  nothing to list and no title draw nothing.
- Controls are 44 px with a mouse and 48 px on touch (`min-h-control`), the
  default button 48/52 and the buy button 52/56, up 4 px each, to match the
  one scale in @levuche/kit 0.3 (look A). Apps that import both get the
  same heights whichever stylesheet comes last.
- Small labels are in sentence case, no longer capitals with wide letter
  spacing: `Eyebrow` (and so every `ItemHead` eyebrow), the event card's
  month, Now playing's kind ("Listening to") and the logo strip's title.
  Same size, weight and colour. A creator's own "capitals" choice for a
  name or heading is unchanged.
- The page editor's keyboard ring on a block (`BlockFrame`) shows at once;
  only the dashed line under a pointer still fades in.
- The progress bar's fill and the carousel's dots animate only what moves
  (a transform, and the dot's width and colour), and still only for
  visitors who haven't asked for less motion.
- Words a creator reads say section, not block: the frame's "Add a
  section below", a form's setting band, the divider's summary and three
  setting help lines.
- `mask-fade-x`, a utility in `tokens.css`, fades a scrolling row out at
  both ends (`--mask-fade` sets how far in, 10% unless set); the logo and
  text strips use it.

### Fixed

- `CreatorFooter` with no `links` draws no empty "Site policies"
  navigation, and the credit keeps its place at the end of the row.
- `PolicyPage` draws no empty line for a description of only spaces or
  line breaks, like every other block since the blank-field change.

### An app must change

- Nothing is required. An app that drew policies itself can use
  `PolicyPage`, and one whose tests look for "Add a block below" looks for
  "Add a section below" instead. An app with a grid editor that counted on
  rows being at least 3rem tall reads a block's height from the page.

## 0.6.0 (2026-11-29)

Editing blocks in place in the page editor: typing on a block's words, and
one frame around every block with its buttons.

### Added

- `EditMode`, for editing blocks on the page in the page editor: a click on
  a block's words opens a text box in their place, and a click on a link,
  picture or other setting tells the editor which one, so it can open what
  sets it beside the block. Every block marks the parts a creator sets
  with `editable(path, kind)` (`data-edit` and `data-edit-kind`), and
  `ItemHead`, `Price`, `LinkTile`, `Thumb` and `Avatar` take the paths of
  their parts. `e2e/edit.spec.ts` checks every block. Some blocks wrap a
  setting's words in one more `span` than before; nothing else changes on
  a live page. Words drawn in a picture (the profile's turning words) are
  picked, not typed on, so an `EditPick`'s `element` can be an SVG element.
- `BlockFrame`, the page editor's frame around each block: its name and
  buttons to drag, move, duplicate, set and delete it, and to add a block
  below, with keyboard shortcuts. One frame serves every block, so no
  block adds buttons of its own; the editor keeps the list of blocks.

### An app must change

- Nothing is required. The edit-mode and frame styles are in
  `tokens.css`, which apps already import. An app whose own CSS or tests
  find a block's words by their element should check them, since some
  blocks wrap a setting's words in one more `span`.
- An app that pinned `#dev` to get `EditMode` and `BlockFrame` (the app,
  since app#74) moves to `github:Levuche/ui#v0.6.0`.

## 0.5.0 (2026-11-27)

Every open item from the block review, and four blocks that had the same
problem, so each rule now holds in every block, with tests that every
block works with every setting and state.

### Changed

- `LogoMarquee` takes `logos` and `copies` (arrays of list items) in place
  of `children`. Like `TextStrip`, it repeats the logos until each half of
  the row is as wide as the strip, so a few small logos leave no gap, and
  it also holds still while a logo has keyboard focus. Apps that render
  `LogoMarquee` themselves must pass the two arrays; `LogoStrip` is
  unchanged.
- Titles are headings everywhere. `LogoStrip`, `ImageCarousel`,
  `TileGallery`, `Countdown` and `NewsletterBand` draw their title as an
  `h3` (set with `headingAs`) where some used a `p` or `strong`. Titles
  inside a block (`Timeline`, `RepoList`, the plan names in
  `PricingTable`, the feeds) use `subHeading`: one level under the block's
  heading, and a `p` below `h5`.
- Nothing loops forever without a pause button (WCAG 2.2.2). The gradient
  background drifts across once, over 4.8 seconds. The live dot pulses
  twice and `ActionCard`'s ping runs four times. `TextStrip` holds still
  while a phrase has keyboard focus, as `LogoStrip` does.
- Status lines are in the page from the start, so screen readers announce
  them: `Countdown`'s "done" line and `LockedLink`'s age answer.
- Privacy notes say what each block loads. `NowPlaying` loads nothing.
  `FeaturedLink`, `LogoTile` and `LinkChip` show a preview the app fetched,
  as `LinkCard` does. `VideoTile` and `TileGallery` list `video-host`.
- `PricingTable` works out the yearly note from the prices (the least
  saving across plans, as "Save 16%"), unless `yearlyNote` is set.
- Accessibility notes in the registry match what each block does
  (`CreatorHeader`, `TextStrip`, `ImageGrid`, `ContactForm`, `MessageCard`,
  `FeaturedPack`, `PackCheckout`, `CreditPack`, `EventList`).

### Added

- `VideoTile` and `TileGallery` take `consent` and `consentLabels`. With
  `consent={false}`, a video on another site downloads nothing until play
  and shows the same notice as the audio blocks (`MediaNotice`).
  `video-host` is a new `OUTSIDE_SERVICES` entry.
- Words in all six languages: `localTimeCities` (LocalTime's city names),
  `props.reel` (a `ReelGrid` reel with no label) and
  `pricingTable.yearlySave`. Apps with their own word lists add these keys.
- `subHeading`, `yearlySaving`, `starFills` and `contributionCells` are
  exported. `Rating` fills part of a star for a part score.
- `AudioBar` takes `href`, so `PodcastEpisodes` links each episode's title.
  `MapCard` shows its picture when there's no map. `QrCode` and `EmbedBody`
  show their detail line when there's no title.
- A `CreatorFooter` story with checks.
- Tests that every block works with every setting, each way. On the server
  (`e2e/every-setting.spec.ts`), each block renders with only what's
  required, with everything set, and with each choice, toggle, number,
  empty list and long line, with no React warnings; every setting and look
  setting has to change the page; and each loading, failed, sending, sent,
  sold-out and unavailable state has to show. In the browser
  (`stories/EverySetting.stories.tsx`), each group of blocks is checked for
  accessibility with everything set and mounted each of those ways with its
  effects running, and the two settings that only act in a browser,
  `YouTubeVideo`'s `start` and `StatsRow`'s `animate`, are checked there.

### Fixed

- `TextStrip` draws its separator at full strength. At 70% it failed AA
  contrast on the band colour when the separator was a word.
- `ContributionGraph` pads a short first week at the start and a short last
  week at the end, so days line up under their weekday.
- `TechStack` logos load at their drawn size.

### An app must change

- An app that renders `LogoMarquee` itself passes `logos` and `copies`
  (arrays of list items) in place of `children`. `LogoStrip` is unchanged.
- An app with its own word lists adds the new keys: `localTimeCities`,
  `props.reel` and `pricingTable.yearlySave`.

## 0.4.0 (2026-11-26)

New calendar and ticket blocks, the creator's name in its own style, a pause
button on the scrolling logo strip, and every block behaving the same way.

### Changed

- `LogoStrip` with `mode="scroll"` has a pause button, as `TextStrip` does
  (WCAG 2.2.2 asks for one on anything that moves for more than five
  seconds), and holds still while it's off screen. Its words are in the
  page's language, or set with `labels` (`LOGO_STRIP_LABELS`). A still row
  is unchanged.

### Added

- `CalendarEmbed`: a creator's public calendar from the link Google
  Calendar or Outlook gives. Google's shows as a list, a month or a week,
  in the page's language and time zone, on the block's background where
  Google's dark text stays readable. `TicketEmbed`: an event's tickets, in
  the page or a pop-up, from Luma's checkout; an Eventbrite event's button
  opens its page on Eventbrite. Both load lazily in a sandbox with a plain
  link under them, wait for consent with `consent={false}`, and show a still
  placeholder in preview mode. The parsers (`calendarEmbed`,
  `googleCalendarEmbed`, `outlookCalendarEmbed`, `ticketsFor`,
  `lumaTickets`, `eventbriteTickets`) check the host exactly and keep only
  the ids. Google Calendar, Outlook and Luma are new `OUTSIDE_SERVICES`.
- The creator's name in its own style: `CreatorHeader` `nameColor` (`text`,
  `accent` or `link`), `nameTint` (a colour of the creator's own, checked
  with `isSafeColor`), `nameCase` (`upper` for capitals) and `nameWeight`
  (`medium`, `semibold`, `bold` or `black`). `SectionHeading` takes the same
  as `titleColor`, `titleTint`, `titleCase` and `titleWeight`. Each is off
  until set, so pages look as before. `nameColorIssue` warns when the colour
  is too faint on its block; `nameLook` gives the classes and style for any
  other heading.
- Words for every line a visitor reads, in all six languages: `consent`
  (the notice and the Load button before a site loads), `rating` (as
  "4.8 out of 5 stars"), `courseCard.oneLesson`, `props.highlights`,
  `props.qrFor` and `packCheckout.sent`. `DISCOUNT_CODE_LABELS` is exported.
  `PlayFrame` takes `site`, the site's name, and words the notice itself.

### Fixed

- Bad settings no longer break a block: a `QrCode` with an unsafe picture,
  an `Avatar` without a name, an `ActionCard` with no covers, a
  `SlotPicker` with an unknown time zone, a `Countdown` to a date that
  isn't one, `SaveContact` with an empty or odd name, and a `TipJar`
  default amount that isn't one of its chips.
- The `Carousel` turns at most every 2 seconds, stops for visitors who ask
  for less motion, and is read out by screen readers only while it's still.
  `LogoStrip` speed has the same floor as other moving blocks.
- `updatedAt` reaches the live-data line on every feed and developer block.
- A sold-out `EventCard` that sells through BuildBase shows the button's own
  sold-out state; packs and cards decide on the same usable `sell`.
- Focus moves to the frame after Load in `CalendarEmbed`, and to the link
  after a `LockedLink` opens. A `FormNotice` stays in the page for screen
  readers while it's empty.
- `MapCard` directions need real coordinates; an empty link falls back.
  `SocialCard` counts and post views use the page's language.
- Every visitor-facing word, such as "Play video", "Highlights", the QR
  name and star ratings, is in the page's language.
- Tracking: `ContactForm` and `LockedLink` sends report as `contact` and
  `lock_unlock`, and a block drawn inside another (a pricing table's plans)
  reports as the outer block.
- Registry: `BookingEmbed` height starts at 24 rem as the block does, a
  `GoalTracker` target and a progress item's full mark start at 1, and a
  `TipJar` amount at 1.

### An app must change

- A `renderBuy` function for `SellButton` gets `disabled` and should pass
  it to its button.
- `LinkEmbed` with an empty `services` list now allows every service, as
  leaving it out does. Pass the services you want to allow.

## 0.3.0 (2026-11-26)

Everything the page editor in the app needs: each block describes its
settings, ready-made looks, block backgrounds, preview mode, privacy and
accessibility notes, and one page language, with 21 new blocks.

### Added

- Preview mode for the page editor: inside `<PreviewMode>`, every block
  looks as it does live, but links and downloads don't open, forms don't
  send, `useBlockActions` reports nothing (so no checkout starts) and
  players from other sites and booking pages show a still placeholder
  (`data-preview-placeholder`) instead of loading. Blocks stay in the tab
  order so the editor can select them from the keyboard. Client blocks read
  it with `usePreviewMode()`; `inPreview` and `previewStop` say what it
  stops. `Editor/Preview mode` in Storybook presses every block in it.
- `GoalTracker`: a goal with a title, a deadline chip with the days left,
  steps the creator ticks off and a bar with the percentage, worked out from
  the steps that are done or from `current` towards a `target`, written as
  money with a `currency` code or as a count ("$370 of $1,000"). Says "Goal
  reached" once it's done. `ProgressList`: bars for skills, ratings or
  languages, each with its number as a percentage, a value out of its most
  ("4 of 5") or none. Both in the trust group of the growth pack.
- `ProgressBar`: a bar in the theme's accent, smooth or in 2 to 20 steps,
  with `role="progressbar"` and its value for screen readers; it never moves
  for visitors who ask for less motion. `DaysLeft`: a deadline as a chip
  with the days left, which waits for the browser so the page hydrates
  cleanly. The sums are plain functions: `progressOf` (held between 0 and
  the target, rounding down so 100% means done), `filledSteps`,
  `formatAmount`, `formatPercent`, `currencyCode`, `deadlineState` and
  `formatDeadline`.
- `LocalTime`: the creator's local time, so visitors in other countries know
  whether it's a good moment to message or book. A title, the time large and
  the date and city small under it, from a list of cities mapped to time
  zones (`LOCAL_TIME_CITY_IDS`), or the creator's own IANA `timeZone` (one
  Intl doesn't know falls back to the city's). 12-hour, 24-hour or the
  visitor's own way, in the visitor's language once the page runs. Optional
  "4 h 30 min ahead of you", worked out in the visitor's browser, and an
  "Open now" or "Away" chip from the creator's working hours (past midnight
  too). The server writes the time from `now`, or a placeholder without it;
  the browser moves it on once a minute, only while it's on screen and the
  tab is showing, with nothing read out on each change. Sizes 2x1 and 2x2,
  free in `core`. The time-zone maths is exported on its own (`zoneOffset`,
  `offsetFromVisitor`, `describeOffset`, `isOpenAt`, `localTimeZone`...).
- More hovers: `SiteTheme.hover` takes `tint` (the fill deepens), `zoom`
  (the picture grows a little, clipped to the card) and `glow` (a line and
  soft glow in the button colour), beside `lift` and `none`, and a block can
  pick its own with the `hover` look prop (in `LOOK_SETTINGS` as "Under
  the pointer"). Each has a matching press on tap
  and shows when a keyboard reaches the link, with a focus ring; nothing moves
  for visitors who ask for less motion. The featured link card and social
  icons now take the hover too, and `data-hover-preview` shows it without the
  pointer. Storybook's toolbar has a Hover menu, and `Pages/Hover` shows each.
- Text blocks in a new `text` group, free in `core`: `SectionHeading` (a
  heading a link can jump to, with a line of detail), `TextBlock` (bold,
  italic, links, lists and emoji), `QuoteBlock` (a quote with who said it
  and a small picture) and `Spacer` (a gap of whole grid rows, or a thin
  line). What a creator types is never read as HTML (`parseRichText`,
  `RichText`).
- Motion inside blocks. `effect` on every block's look (`BLOCK_EFFECTS`):
  `float`, `pulse` and `shimmer` play for under five seconds, and `tilt`
  leans towards the mouse. `<BlockEffects />` or `useBlockEffects()` once on
  the page holds loops while a block is off screen and runs the tilt.
  `TextStrip`, a band of words that scrolls across with a speed, direction,
  separator and pause button (growth pack, page group). `CreatorHeader`
  takes `wordRing`, words that turn in a ring around the picture, with a
  pause button. Nothing moves for visitors who ask for less motion, moving
  words are read to screen readers once, and both hold still off screen.
  Also `WordRing`, `MotionToggle`, `useOnScreen` and the plain helpers
  `motionSeconds`, `stripRepeats` and `wordRingShape`. `effect` is in
  `LOOK_SETTINGS`, and `TextStrip` and the word ring have their settings.
- Link tiles in new shapes. `LinkTile` takes `variant` (`row`, `icon`: a
  square tile with a big logo or picture and an arrow badge, `chip`: a small
  tile tinted in the link's brand colour, `tint`) and `look` (`preview`,
  `favicon` or `text`: the site's preview picture, only its icon, or only
  words, from `image` and the new `favicon`; the app reads both from the
  link). `LinkList` takes the same `variant` and `look` (chips four to a
  row, square tiles two). New blocks: `LinkCard` (one link with its site's
  preview), `LogoTile`, `LinkChip` and `AppBadges` (App Store and Google
  Play badges, words in `APP_BADGE_LABELS`). New grid kinds `tile` and
  `chip` in `BLOCK_SIZES`. Picture addresses are checked as `cssImageUrl`
  does and brand colours with `isSafeColor`.
- The page's language: `SiteTheme.language` and `<CreatorTheme words>`, so
  every block's own words, numbers and dates follow the page with no `labels`
  on any block. Ready word sets in English, Hindi, Spanish, German, French and
  Portuguese, each loaded on its own with `loadPageWords`; a block's own
  `labels` and word props still win. Storybook's toolbar has a Language menu.
- `TileGallery`: pictures and uploaded videos in square cells, each tile
  one cell, two wide, two tall or a big square of four (`span`), two
  columns on a phone. In the media pack.
- `VideoTile`: a video file the creator uploaded (mp4, mov or webm), wide,
  tall (9:16), square or 4:5, with its first frame or a cover picture. It
  plays with sound only when pressed; `loop` plays it without sound while
  on the screen, with pause and sound buttons, and never for visitors who
  ask for less motion. Captions from `tracks` (WebVTT), a `transcriptHref`
  link, and its words in `labels` (`VIDEO_TILE_LABELS`). In the media pack.
- Captions over pictures: `captionStyle` on `SiteImage` (and on the new
  blocks) puts the caption `below` the picture as before, on a frosted
  `bar` over its bottom, or on a small `chip` in its corner.
- `ImageCarousel` takes `counter`, a small "1/4" on the picture.
- `safeImageSource`: a picture, only when its address is one a page may
  load, for a picture that isn't an `<img>`, such as a video's cover.
- Privacy and accessibility notes for each block: every `BLOCKS` entry has
  `privacy` (the other sites it can load, from `OUTSIDE_SERVICES`, the most
  cookies that may come with it, from `COOKIE_KINDS`, and a reason a visitor
  can read) and `accessibility` (keyboard use and what a screen reader
  hears), both listed on **Docs/Every block**. `pagePrivacy` adds up a
  page's services and cookie kinds for its cookie notice and privacy page.
- `consent` on every block that loads another site (`YouTubeVideo`,
  `SpotifyEmbed`, `TikTokVideo`, `InstagramPost`, `LinkEmbed`, `MapCard`,
  `BookingEmbed`, `LiveStatus`, `AudioPlayer`, `PodcastEpisodes`): with
  `false` the block says what loading will share and loads only after a
  Load press (YouTube's own picture waits too), then moves focus into what
  loaded. Words in `consentLabels` (`CONSENT_LABELS`); `ConsentCover` for a
  block of your own. Storybook: `Blocks/Privacy`.
- Music players for SoundCloud, Apple Music and Deezer, beside Spotify:
  `SoundCloudEmbed` (a track or playlist, compact or with big artwork, in
  the page's button colour), `AppleMusicEmbed` (a song, album or playlist)
  and `DeezerEmbed` (a track, album or playlist), all in the media pack.
  Like `SpotifyEmbed`, each loads the other site only when play is pressed
  and shows the link as a plain tile when it can't play it. `LinkEmbed`
  plays Apple Music and Deezer links too (`applemusic` and `deezer` in
  `EMBED_SERVICES`), and its SoundCloud player is a little taller, so it
  isn't cut off, and takes the page's colour. New: `appleMusicEmbed`,
  `deezerEmbed`, `tintedSrc`, `colorHex`, the `track` player shape and
  `PlayFrame`'s `tint`.
- `EventCard`: one event with a date badge (MAR 15), a chip saying how far
  away it is in the visitor's language ("In 4 months", "Tomorrow",
  "Happening now"), the date and time with the event's time zone, the place,
  tickets through a link or `sell`, and "Add to calendar". `2x1` and `2x2`
  tiles; a soft accent wash when there's no picture; an "Ended" state once
  it's over. The app can pass what it read from the event's page in
  `details` (with a loading skeleton) to fill the fields left empty. Free,
  in the offers group; presses are tracked as `event_tickets`,
  `calendar_open`, `calendar_google` and `calendar_ics`.
- `AddToCalendar`: a Google Calendar link and an .ics download, made from
  the event's fields with no new dependency and no JavaScript, so it is
  hydration-safe. The time helpers are exported from `calendar.ts`
  (`eventSpan`, `googleCalendarHref`, `icsText`, `icsHref`, `howFar`,
  `eventWhen`, `zonedToUtc` and more): time zones, all-day and floating
  times, ICS escaping and line folding.
- `EventList` rows with a `dateTime` get "Add to calendar" too (`calendar`
  turns it off); rows take an `end` and a `timeZone`, and
  `EVENT_LIST_LABELS` has the calendar words.
- `SocialCard`: one social profile with the platform's mark, the picture,
  name, handle and verified tick, the follower count written short by
  locale (`shortCount`: 1.1K, 860K) and a button in the platform's own word
  (Follow, Subscribe, Connect, Join server...), which the creator can
  change. Tinted in the brand's colour or the theme's; 1x1, 2x1 and 2x2
  tiles, where 2x2 shows the latest posts with their views, passed in as
  `LiveProps`. 16 platforms in `SOCIAL_PLATFORMS`; the profile link is made
  from the handle where it can be (`socialProfileHref`). Free, in the
  profile group; presses are tracked as `social_follow` and `social_post`.
- Each block describes its settings, so the page editor can build its panel:
  every `BLOCKS` entry has `settings` (field name, label, help, type,
  default, required, `slow` for fields that load over the network, `main`
  for the link a paste goes to, `forApp` for what the app reads, an icon
  hint) and `appOnly` (props the app fills in). `LOOK_SETTINGS` describes
  the shared look once. New: `SettingField` and its types, `SETTING_TYPES`,
  `SETTING_ICONS`, `settingsPanel`, `mainLinkSetting`, `settingIcon`,
  `fitsSetting`, `settingDefaults`, and `PACK_CHECKOUT_LABELS` and
  `LEAD_MAGNET_LABELS` (the defaults those blocks already used). The type
  check fails when a block's settings and props disagree. Storybook:
  `Editor/Settings panel`.
- Block backgrounds: every block takes `background`, a gradient through two
  or three theme colours, a faint pattern (lines, rings, dots, grid, waves)
  or a picture under a dim layer of the block's own colour. Colours are
  theme names, never typed CSS; picture addresses are checked
  (`cssImageUrl`); a moving gradient stands still for visitors who ask for
  less motion. `backgroundIssues` and `fixBackground` check and fix the
  words' contrast on a background, as `contrastIssues` does for a theme.
- The `inset` tone: a block pressed into the page.
- `MessageCard`: a card that opens a chat on WhatsApp, Telegram, a text,
  email or Messenger with a message ready to send, shown in a chat bubble.
  The visitor can change the message first (`editable`), the number or
  address stays out of the page's HTML, and a press is tracked as
  `contact`. Links come from `messageHref`, which checks numbers, usernames
  and addresses strictly and encodes the message. Free, in the forms group.
- Tracking: a link marked `data-href-private` is reported without its query,
  so a message a visitor wrote isn't tracked.
- `Field` takes `value` and `onChange`; `ChatIcon` and `SendIcon`.
- Ready-made looks (`SITE_LOOKS`: clean, soft, bold, night, paper and
  terminal), each a whole `SiteTheme` that passes the contrast checks, and
  `siteLook` to lay a creator's own changes over one. Storybook's toolbar has
  a Look menu to see any story in each.
- Storybook docs: **Docs/Getting started** (install, tokens, theme, layout)
  and **Docs/Every block**, a list of every block with what it's for, its grid
  kind and whether it's free, read from the registry.
- README and stories: tracking clicks and sign-ups, and sending forms, with
  BuildBase.
- `ActionCard`: a bold card in the accent colour, or any tone, with a
  title, a line of detail and a bar across the bottom that says what happens
  next. Beside the title it shows a picture, up to three covers fanned out
  for a bundle, or the creator's photo with a dot while they're live. The
  whole card is one press, a link or, with `sell`, a checkout through
  BuildBase. `ribbon` puts a small tilted label ("Most popular") over the
  corner of `ActionCard`, `FeaturedPack`, `MembershipCard` and a
  `PricingTable` plan (`Ribbon` atom).
- Card styles for the whole page: `SiteTheme.cards` is `flat` (as before),
  `outlined`, `raised` (a soft shadow tinted by the accent) or `glass`, and
  `SiteTheme.hover` lifts links and linked pictures a little under the
  pointer. Both stay still for visitors who ask for less motion. Storybook's
  toolbar has a Cards menu.
- Colour checks for a creator's theme: `contrastIssues(theme)` lists each
  pair the blocks draw that fails WCAG 2.2 AA, with the ratio, the colour to
  change and a nearby colour that passes; `fixContrast(theme)` applies every
  suggestion; `contrastRatio(a, b)` measures any two colours.
- Pictures in the right size: every picture block takes a plain address or
  an `ImageSource` with `srcSet`, `width`, `height` and `priority`, tells
  the browser how wide it shows so a phone gets a small copy, and keeps its
  space while it loads (`toImageSource`, `columnSizes`, `imageAttrs`).
- Right-to-left scripts: `dir="rtl"` on the page or around the blocks
  mirrors every block and grid page, and long words wrap inside their block.
  Storybook's toolbar has a Direction menu.
- `fitHeights(layout, measured, blocks)`: gives each block in a page
  editor's grid the rows its measured height needs, so the editor matches
  the live page.
- `CreatorHeader` `verified` (a tick, with `verifiedLabel`), `nameSize`
  (`lg` or `xl`) and `highlight` (some words of the tagline in italics and
  the theme's new `displayFont`); `LinkTile` `image` and `trailing="arrow"`;
  `SocialIcons` `iconStyle="chip"`; and with `was`, a price says what the
  visitor saves ("Save $8"), changed with `saveLabel` (`priceSaving`).

### Changed

- `PlayFrame` (and every player and map built on it) moves focus into the
  player once a visitor presses play, so keyboard users land in what loaded.
- New options on blocks already in use, each off until set, so pages look
  as before: `CreatorHeader` `initialsFont="display"` sets the initials in
  the theme's display font (and `Avatar` `initialsFont`); `MapCard`
  `mapStyle` (`light`, `dark`, `satellite`) and `mapCaption`, a line over
  the map's corner (`mapFrameUrl`; the satellite map loads from Google Maps,
  `googlemaps` in `OUTSIDE_SERVICES`, and `mapService` names the site for
  each style); `NewsletterBand` `display="tile"`, a
  small tile whose one button opens the form in a pop-up (`tileLabels`,
  `NEWSLETTER_TILE_LABELS`, and `DialogButton` for any such button);
  `BookingEmbed` `duration` and `nextFree` (with `timeZone`, `locale` and
  `formatNextFree`) on the card before it's opened; `FeaturedPack` `href`, a
  checkout on another site for a product not sold through BuildBase, and
  `duration` on `FeaturedPack` and `PackRow` for a service.
- Tracking reports a link to a file the page made itself (a `data:` or
  `blob:` address) by its kind only, as `data:text/calendar`, not the whole
  file.

### Fixed

- `CreatorHeader` centres its picture, name and tagline, as it was meant
  to; `align="start"` and `"end"` still line them up on that side.
- In right-to-left scripts, the carousel's arrows, arrow keys and swipes go
  the right way, the before-and-after picture starts on the right side,
  scrolling logos leave no gap, and the contact form's hidden field no
  longer widens the page.
- The photo ring in `CreatorHeader` leaves a see-through gap on any
  background, not one filled with the card colour.

### An app must change

Nothing.

## 0.2.0 (2026-11-25)

### Added

- 56 blocks across profile, links, selling, offers, media, trust, forms,
  feeds, developer and page groups, built on one shared look system (`Block`,
  `withBlockLook`) in atoms, molecules and organisms.
- Look props on every block: tone, size, corners, alignment, shadow, motion,
  its own colours and font, and hiding on a screen.
- Grid pages (`SiteGrid`) with a layout per screen, and the layout helpers a
  page editor needs.
- Size presets (`min-h-control`, `max-w-site`, `max-w-site-wide`) and
  `SitePage`, the page column.
- The block registry (`BLOCKS`), with each block's grid kind, group and free
  or paid pack.
- Selling through BuildBase, and a `data-action` name on every button and
  link, for click tracking.
- Real, scannable QR codes.
- Storybook at storybook.levuche.com, with a story test and accessibility
  check for every block on phone, tablet and desktop.
- A licence: free to use, with no reselling.

### Fixed

- 11 bugs in the blocks, and the minimatch security alert.

### An app must change

- Imports from `@levuche/ui` are unchanged. Imports of files inside `src/`
  need their new paths, as the files moved into `atoms/`, `molecules/`,
  `organisms/`, `templates/` and `system/`.

## 0.1.1 and 0.1.0 (2026-11-25)

The first blocks: theme, buttons, links, profile, selling, media,
newsletter and footer. Both tags are the same commit.
