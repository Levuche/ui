import { useState } from 'react';
import {
  ActionCard,
  BlockFrame,
  CreatorTheme,
  LeadMagnet,
  LinkCard,
  LinkList,
  LockedLink,
  NewsletterBand,
  PackCheckout,
  pageOverlays,
  SectionHeading,
  SiteColumns,
  SiteGrid,
  SiteOverlay,
  SitePage,
  TextBlock,
  TipJarForm,
  YouTubeVideo,
  type SiteTheme,
} from '../src';

/** Checkout that says when it would start, for the tests. */
export function CheckoutDemo() {
  const [started, setStarted] = useState(false);
  return (
    <div className="flex flex-col gap-2">
      <PackCheckout
        price="$12"
        onSubmit={(event) => {
          event.preventDefault();
          setStarted(true);
        }}
      />
      {started ? <p role="status">Checkout started</p> : null}
    </div>
  );
}

/** Newsletter sign-up that says when it would subscribe, for the tests. */
export function NewsletterDemo() {
  const [done, setDone] = useState(false);
  return (
    <div className="flex flex-col gap-2">
      <NewsletterBand
        title="One origin story every Friday"
        onSubmit={(event) => {
          event.preventDefault();
          setDone(true);
        }}
      />
      {done ? <p role="status">Subscribed</p> : null}
    </div>
  );
}

/** Lead magnet that says when it would send the guide, for the tests. */
export function LeadMagnetDemo() {
  const [sent, setSent] = useState(false);
  return (
    <div className="flex flex-col gap-2">
      <LeadMagnet
        title="The origin story checklist"
        detail="One page to plan your next video."
        headingAs="p"
        onSubmit={(event) => {
          event.preventDefault();
          setSent(true);
        }}
      />
      {sent ? <p role="status">Guide sent</p> : null}
    </div>
  );
}

/** Tip jar that says which amount it would send, for the tests. */
export function TipJarDemo() {
  const [tip, setTip] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-2">
      <TipJarForm
        title="Buy me a chai"
        onSubmit={(event) => {
          event.preventDefault();
          setTip(String(new FormData(event.currentTarget).get('amount')));
        }}
      />
      {tip ? <p role="status">Tip of {tip} started</p> : null}
    </div>
  );
}

/** A code-locked link; "CHAI" opens it. Stands in for a server check. */
export function LockedLinkDemo() {
  return (
    <LockedLink
      label="Early access: the reel pack"
      mode="code"
      newTab
      unlock={async (code) =>
        code.toUpperCase() === 'CHAI'
          ? ['https://example.com', 'early-access'].join('/')
          : null
      }
    />
  );
}

/**
 * A card that opens a sheet and a card button that opens a pop-up (C6),
 * with what they hold, as a page draws them. `id` keeps each panel's
 * dialogs apart.
 */
export function OverlayDemo({ id }: { id: string }) {
  const guides = `#${id}-guides`;
  const book = `#${id}-book`;
  const card = {
    href: guides,
    title: 'Guides from $12',
    detail: 'Thirteen short guides on where things began.',
    opens: {
      as: 'sheet' as const,
      title: 'Pick your guide',
      subtitle: 'Each one is a PDF you keep.',
    },
  };
  const call = {
    text: 'Book a free call.',
    actions: [
      { label: 'Book now', href: book, opens: { as: 'popup' as const } },
    ],
  };
  const [sheet, popup] = pageOverlays([{ props: card }, { props: call }]);
  return (
    <>
      <LinkCard {...card} />
      <TextBlock {...call} />
      <SiteOverlay overlay={sheet}>
        <LinkCard
          href="https://example.com/guides/tea"
          title="How tea came to India"
        />
        <LinkCard
          href="https://example.com/guides/spice"
          title="The spice routes"
        />
      </SiteOverlay>
      <SiteOverlay overlay={popup}>
        <TextBlock text="Pick a time, and I’ll send a link the day before." />
      </SiteOverlay>
    </>
  );
}

/**
 * A link that opens a sheet with a video in it (ui#364): the video plays in
 * the sheet with no script and loads only once the sheet opens. For the
 * tests.
 */
export function PlayerSheetDemo({ id }: { id: string }) {
  const link = {
    href: `#${id}-trailer`,
    title: 'Watch the trailer',
    opens: { as: 'sheet' as const, title: 'The trailer' },
  };
  const [sheet] = pageOverlays([{ props: link }]);
  return (
    <>
      <LinkCard {...link} />
      <SiteOverlay overlay={sheet}>
        <YouTubeVideo
          video="https://www.youtube.com/watch?v=M7lc1UVf-VE"
          title="How tea came to India"
          poster={null}
        />
      </SiteOverlay>
    </>
  );
}

/**
 * The page's heading font, text size and an uploaded font's rule (C11), each
 * in a theme of its own inside the panel's, for the tests.
 */
export function TypographyDemo({ theme }: { theme: SiteTheme }) {
  const sizes = ['compact', 'normal', 'large'] as const;
  return (
    <>
      {sizes.map((textSize) => (
        <CreatorTheme
          key={textSize}
          data-testid={`type-${textSize}`}
          theme={{
            ...theme,
            headingFont: "Georgia, 'Times New Roman', serif",
            textSize,
            fonts: [
              {
                family: 'Demo Sans',
                src: '/fonts/demo-sans.woff2',
                weight: 100,
                weightTo: 900,
              },
            ],
          }}
        >
          <SectionHeading
            title={`Guides in a ${textSize} page`}
            detail={`Sizes: ${textSize}. Small print stays readable.`}
            headingAs="h3"
          />
        </CreatorTheme>
      ))}
    </>
  );
}

/**
 * A page whose sections rise in one after another (C12), as a column
 * (SitePage), as a grid (SiteGrid) and in columns (SiteColumns), for the tests. The last section's
 * block has its own entrance, which it keeps. Then a page whose entrances
 * play as sections scroll into view, with a still section and a list whose
 * links come in one after another, and that list alone (ui#317).
 */
export function EntranceDemo({ theme }: { theme: SiteTheme }) {
  const words = ['One', 'Two', 'Three'];
  return (
    <>
      <CreatorTheme
        data-testid="entrance-column"
        theme={{ ...theme, entrance: 'stagger' }}
      >
        <SitePage gap="sm">
          {words.map((word) => (
            <div key={word}>
              <TextBlock text={`${word}: rises in after the one above.`} />
            </div>
          ))}
          <div>
            <TextBlock text="Grows in on its own." motion="scale" />
          </div>
        </SitePage>
      </CreatorTheme>
      <CreatorTheme
        data-testid="entrance-grid"
        theme={{ ...theme, entrance: 'fade' }}
      >
        <SiteGrid
          blocks={words.map((word) => ({
            id: `entrance-${word}`,
            kind: 'card' as const,
            children: <TextBlock text={`${word}: fades in.`} />,
          }))}
        />
      </CreatorTheme>
      <CreatorTheme
        data-testid="entrance-columns"
        theme={{ ...theme, entrance: 'fade' }}
      >
        <SiteColumns
          blocks={words.map((word) => ({
            id: `columns-${word}`,
            kind: 'card' as const,
            children: <TextBlock text={`${word}: fades in too.`} />,
          }))}
        />
      </CreatorTheme>
      <CreatorTheme
        data-testid="entrance-scroll"
        theme={{ ...theme, entrance: 'rise', entranceWhen: 'scroll' }}
      >
        <SitePage gap="sm">
          <div>
            <TextBlock text="Rises in as it scrolls into view." />
          </div>
          <div>
            <TextBlock
              text="Already there, whatever the page does."
              motion="still"
            />
          </div>
          <div>
            <LinkList
              itemEntrance="one-by-one"
              links={['Portfolio', 'Shop', 'Newsletter'].map((label) => ({
                label,
                href: `#${label.toLowerCase()}`,
              }))}
            />
          </div>
        </SitePage>
      </CreatorTheme>
      <CreatorTheme data-testid="entrance-items" theme={theme}>
        <SitePage gap="sm">
          <LinkList
            itemEntrance="one-by-one"
            links={[
              'One',
              'Two',
              'Three',
              'Four',
              'Five',
              'Six',
              'Seven',
              'Eight',
              'Nine',
              'Ten',
            ].map((label) => ({ label, href: `#item-${label.toLowerCase()}` }))}
          />
        </SitePage>
      </CreatorTheme>
    </>
  );
}

/**
 * Sizing (C18) for the tests: the reference page's narrow column (488 px,
 * 12 px between sections, 22 px corners, 10 px buttons), the same sections
 * with no sizing, and a grid page 640 px wide with 32 px between its blocks.
 */
export function SizingDemo({ theme }: { theme: SiteTheme }) {
  const sections = ['See my portfolio', 'Book a free call'];
  const column = (sized: boolean) => (
    <CreatorTheme
      data-testid={sized ? 'sizing-column' : 'sizing-plain'}
      theme={
        sized
          ? {
              ...theme,
              width: 488,
              sectionGap: 12,
              radius: 22,
              buttonRadius: 10,
            }
          : theme
      }
    >
      <SitePage>
        {sections.map((title) => (
          <div key={title}>
            <LinkCard href="https://example.com" title={title} tone="accent" />
          </div>
        ))}
      </SitePage>
    </CreatorTheme>
  );
  return (
    <>
      {column(true)}
      {column(false)}
      <CreatorTheme
        data-testid="sizing-grid"
        theme={{ ...theme, width: 640, sectionGap: 32 }}
      >
        <SiteGrid
          blocks={['One', 'Two', 'Three'].map((word) => ({
            id: `sizing-${word}`,
            kind: 'card' as const,
            children: <TextBlock text={`${word}: 32 px apart.`} />,
          }))}
        />
      </CreatorTheme>
    </>
  );
}

/**
 * Custom style (C19) for the tests: a site style that spaces out headings
 * and tries to hide every button, and a section style that rounds and
 * shadows its own card. The editor's frame around the section keeps its
 * buttons; a second, plain section is untouched.
 */
export function CustomStyleDemo({ theme }: { theme: SiteTheme }) {
  return (
    <CreatorTheme
      data-testid="custom-style-page"
      theme={{
        ...theme,
        customCss:
          'h2 { letter-spacing: 3px }\nbutton { visibility: hidden }\nbody { outline: 2px solid rgb(1, 2, 3) }',
      }}
      sectionCss={[
        'border-radius: 22px; box-shadow: 0 8px 24px rgb(0 0 0 / 0.2)',
      ]}
    >
      <SitePage>
        <BlockFrame
          id="styled"
          label="Styled card"
          selected
          onSettings={() => {}}
        >
          <LinkCard
            data-testid="custom-style-card"
            href="https://example.com"
            title="Styled card"
            customCss="border-radius: 22px; box-shadow: 0 8px 24px rgb(0 0 0 / 0.2)"
          />
        </BlockFrame>
        <div>
          <SectionHeading
            data-testid="custom-style-heading"
            title="Plain heading"
          />
        </div>
        <div>
          <LinkCard
            data-testid="custom-style-plain"
            href="https://example.com"
            title="Plain card"
          />
        </div>
      </SitePage>
    </CreatorTheme>
  );
}

/**
 * Tap and hover per part (ui#318), for the tests: a page that presses down
 * on tap, a list whose rows deepen while the section lifts, a card whose
 * button glows, and a section that stays still.
 */
export function HoverPartsDemo({ theme }: { theme: SiteTheme }) {
  return (
    <CreatorTheme data-testid="hover-parts" theme={{ ...theme, tap: 'press' }}>
      <SitePage gap="sm">
        <LinkList
          data-testid="hover-rows"
          rowHover="tint"
          links={[
            { label: 'Portfolio', href: '#portfolio' },
            { label: 'Shop', href: '#shop' },
          ]}
        />
        <ActionCard
          data-testid="hover-button"
          buttonHover="glow"
          title="Book a free call"
          buttonLabel="Book a call"
          href="#book"
        />
        <LinkList
          data-testid="hover-still"
          hover="none"
          tap="none"
          links={[{ label: 'Newsletter', href: '#newsletter' }]}
        />
      </SitePage>
    </CreatorTheme>
  );
}

/**
 * What every section takes from the page (ui#323): a medium shadow, a soft
 * card style, dark buttons and outlined capital badges, set once on the
 * page. The last card sets its own corners and keeps the page's fill.
 */
export function SectionDefaultsDemo({ theme }: { theme: SiteTheme }) {
  return (
    <CreatorTheme
      data-testid="section-defaults-page"
      theme={{
        ...theme,
        sectionDefaults: {
          shadow: 'md',
          surface: { fill: 'soft', color: '#2563eb' },
          buttonStyle: { fill: '#111827', ink: '#ffffff' },
          badge: { style: 'outline', caps: true },
        },
      }}
    >
      <SitePage gap="sm">
        <SectionHeading title="Every section, one look" />
        <TextBlock
          text="A card in the page's card style."
          tag={{ text: 'New' }}
        />
        <ActionCard
          title="Book a call"
          buttonLabel="Book"
          href="#book"
          buttonStyle={{ radius: 4 }}
        />
      </SitePage>
    </CreatorTheme>
  );
}
