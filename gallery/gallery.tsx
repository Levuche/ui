import type { ReactNode } from 'react';
import {
  ActionCard,
  AppBadges,
  AppIcon,
  TileGallery,
  BookingCard,
  ServiceCard,
  ShareAndEarn,
  Countdown,
  CourseCard,
  DiscountCode,
  EventCard,
  FaqList,
  FeaturedLink,
  GoalTracker,
  MediaKit,
  ImageGrid,
  MembershipCard,
  SocialCard,
  MessageCard,
  SocialIcons,
  Testimonials,
  CameraIcon,
  CreatorFooter,
  PolicyPage,
  CreatorHeader,
  CreatorTheme,
  EmailIcon,
  FeaturedPack,
  GlobeIcon,
  LinkChip,
  LinkList,
  LocalTime,
  LogoTile,
  PackGrid,
  PackRow,
  ProgressList,
  QuoteBlock,
  ReelGrid,
  SectionHeading,
  ShareIcon,
  SiteButton,
  SiteDivider,
  SiteLinkButton,
  SiteSection,
  SiteText,
  SoundCloudEmbed,
  Spacer,
  TextBlock,
  TextStrip,
  VideoIcon,
  YouTubeVideo,
  lookTheme,
  type SiteTheme,
} from '../src';
import {
  CheckoutDemo,
  LeadMagnetDemo,
  LockedLinkDemo,
  NewsletterDemo,
  OverlayDemo,
  PlayerSheetDemo,
  TypographyDemo,
  TipJarDemo,
  EntranceDemo,
  HoverPartsDemo,
  SectionDefaultsDemo,
  SizingDemo,
  CustomStyleDemo,
} from './demos';

/** A fixed clock for the countdown and local time, so the gallery never changes. */
const NOW = Date.UTC(2026, 11, 1, 9, 0, 0);

const THEMES: { id: string; title: string; theme: SiteTheme }[] = [
  { id: 'light', title: 'Light', theme: { scheme: 'light' } },
  { id: 'dark', title: 'Dark', theme: { scheme: 'dark' } },
  {
    id: 'auto',
    title: 'Light or dark, as the device is set',
    theme: lookTheme('clean', 'auto'),
  },
  {
    id: 'custom',
    title: 'A creator’s own theme',
    theme: {
      scheme: 'light',
      colors: {
        surface: '#ecfdf5',
        surface2: '#d1fae5',
        border: '#a7f3d0',
        link: '#0f766e',
        accent: '#0f766e',
        onAccent: '#ffffff',
        band: '#134e4a',
        onBand: '#ffffff',
      },
      corners: 'square',
      buttonShape: 'rounded',
      font: 'Georgia, serif',
    },
  },
];

/**
 * The page-block gallery: every block in the sample creator's light and dark
 * schemes, and in a creator's own theme. The end-to-end tests
 * (e2e/blocks.spec.ts) run against it.
 */
export function Gallery() {
  return (
    <main
      id="main-content"
      className="flex min-h-screen flex-col gap-6 p-[clamp(12px,3vw,40px)]"
    >
      <header id="top" className="flex flex-col gap-2">
        <h1 className="m-0 text-[clamp(30px,4vw,44px)] font-bold tracking-[-1px]">
          Levuche page blocks
        </h1>
        <p className="m-0 max-w-[60ch] text-[#3a3b5c]">
          Everything in <code>@levuche/ui</code>: the blocks a creator’s
          levuche.page site is built from. Each panel is one theme.
        </p>
      </header>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,380px),1fr))] items-start gap-6">
        {THEMES.map((t) => (
          <Panel key={t.id} {...t} />
        ))}
      </div>
    </main>
  );
}

export function Panel({
  id,
  title,
  theme,
}: {
  id: string;
  title: string;
  theme: SiteTheme;
}) {
  return (
    <section
      aria-labelledby={`${id}-title`}
      className="flex min-w-0 flex-col gap-3"
    >
      <h2 id={`${id}-title`} className="m-0 text-xl font-bold">
        {title}
      </h2>
      <CreatorTheme
        theme={theme}
        data-testid={`panel-${id}`}
        className="border-site-border rounded-site flex flex-col gap-6 border p-5"
      >
        <CreatorHeader
          name="Desi Origins"
          tagline="How everyday things began"
          headingAs="p"
        />

        <Group id={id} name="buttons" title="Buttons">
          <div className="flex flex-wrap items-center gap-2">
            <SiteButton>Solid</SiteButton>
            <SiteButton variant="outline">Outline</SiteButton>
            <SiteButton variant="soft" icon={<ShareIcon size={18} />}>
              Share
            </SiteButton>
            <SiteButton variant="text">Text</SiteButton>
            <SiteButton disabled>Sold out</SiteButton>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <SiteButton size="sm">Small</SiteButton>
            <SiteButton size="md">Medium</SiteButton>
            <SiteButton size="lg">Large</SiteButton>
          </div>
          <SiteLinkButton href="https://example.com/presets" fullWidth>
            Shop my presets
          </SiteLinkButton>
        </Group>

        <Group id={id} name="social" title="Social and featured link">
          <SocialIcons
            links={[
              {
                label: 'Instagram',
                href: 'https://www.instagram.com/example',
                icon: <CameraIcon size={20} />,
              },
              {
                label: 'YouTube',
                href: 'https://www.youtube.com/@example',
                icon: <VideoIcon size={20} />,
              },
              {
                label: 'Email',
                href: 'mailto:hello@example.com',
                icon: <EmailIcon size={20} />,
              },
            ]}
          />
          <FeaturedLink
            href="https://www.youtube.com/watch?v=M7lc1UVf-VE"
            title="New: how tea came to India"
            detail="12 minutes, out now"
          />
          <ActionCard
            href="https://example.com/presets"
            title="Story presets"
            detail="Twelve looks for your reels, ready to drop in"
            buttonLabel="Shop the presets"
            ribbon="New"
            media={{
              type: 'covers',
              covers: [{ src: null }, { src: null }, { src: null }],
            }}
          />
          <SocialCard
            platform="youtube"
            handle="desiorigins"
            name="Desi Origins"
            followers={86400}
            verified
            icon={<VideoIcon size={22} />}
          />
        </Group>

        <Group id={id} name="time" title="Local time">
          <LocalTime
            city="mumbai"
            cityName="Kochi"
            now={NOW}
            live={false}
            locale="en-US"
            visitorTimeZone="Europe/London"
            hours={{ from: '09:00', to: '18:00' }}
          />
          <LocalTime
            city="london"
            tile="2x2"
            clock={24}
            locale="en-GB"
            visitorTimeZone="Asia/Kolkata"
            data-testid="live-time"
          />
        </Group>

        <Group id={id} name="links" title="Links">
          <LinkList
            label="Desi Origins links"
            links={[
              {
                label: 'YouTube channel',
                href: 'https://www.youtube.com/@example',
                icon: <VideoIcon size={20} />,
                detail: 'New video every Friday',
              },
              {
                label: 'Instagram',
                href: 'https://www.instagram.com/example',
                icon: <CameraIcon size={20} />,
              },
              {
                label: 'Get the app',
                href: 'https://example.com/app',
                icon: <AppIcon size={20} />,
              },
              {
                label: 'Blog',
                href: 'https://example.com/blog',
                icon: <GlobeIcon size={20} />,
              },
              {
                label: 'Email me',
                href: 'mailto:hello@example.com',
                icon: <EmailIcon size={20} />,
              },
            ]}
          />
        </Group>

        <Group id={id} name="link-tiles" title="Link tiles">
          <div className="grid grid-cols-2 gap-3">
            <LogoTile
              href="https://www.youtube.com/@example"
              title="YouTube"
              icon={<VideoIcon />}
            />
            <LogoTile
              href="https://example.com/app"
              title="Get the app"
              icon={<AppIcon />}
              tint="#0f766e"
            />
          </div>
          <div className="grid grid-cols-4 gap-2">
            <LinkChip
              href="https://www.instagram.com/example"
              title="Instagram"
              icon={<CameraIcon size={20} />}
            />
            <LinkChip
              href="https://example.com/blog"
              title="Blog"
              icon={<GlobeIcon size={20} />}
            />
            <LinkChip
              href="https://example.com/shop"
              title="Shop"
              icon={<ShareIcon size={20} />}
            />
            <LinkChip
              href="mailto:hello@example.com"
              title="Email"
              icon={<EmailIcon size={20} />}
            />
          </div>
          <AppBadges
            apps={[
              { store: 'app-store', href: 'https://apps.apple.com/app/id0' },
              {
                store: 'google-play',
                href: 'https://play.google.com/store/apps/details?id=com.example',
              },
            ]}
          />
        </Group>

        <Group id={id} name="video" title="Video">
          <YouTubeVideo
            video="https://www.youtube.com/watch?v=M7lc1UVf-VE"
            title="How tea came to India"
            poster={null}
          />
        </Group>

        <Group id={id} name="music" title="Music">
          <SoundCloudEmbed
            url="https://soundcloud.com/desi-origins/chai-at-dawn"
            title="Chai at dawn"
          />
        </Group>

        <Group id={id} name="selling" title="Packs">
          <FeaturedPack
            title="Origins reel pack"
            detail="100 prompts, a guide and 12 templates"
            price="$12"
            headingAs="p"
          />
          <PackRow title="Prompt starter kit" detail="50 prompts" price="$7" />
          <PackGrid
            packs={[
              { title: 'Starter kit', price: '$7' },
              { title: 'Caption playbook', price: '$5' },
            ]}
          />
          <CheckoutDemo />
        </Group>

        <Group id={id} name="offers" title="Calls, memberships, freebies">
          <BookingCard
            title="Origin story review"
            detail="I read your script and tell you what to cut."
            duration="30 min"
            price="$40"
            href="https://example.com/book"
            headingAs="p"
          />
          <ServiceCard
            title="Script review"
            detail="I read your script and send notes on what to cut."
            includes={['Line-by-line notes', 'A 10-minute voice memo']}
            price="$40"
            headingAs="p"
          />
          <ShareAndEarn
            detail="Love the presets? Share them and earn on every sale."
            program={{
              joinHref: 'https://app.levuche.com/affiliates/join/p_1',
              rate: 20,
              joining: 'approval',
            }}
            headingAs="p"
          />
          <MembershipCard
            title="Insiders"
            price="$5"
            period="month"
            perks={['A bonus story every week', 'Early access to new packs']}
            href="https://example.com/join"
            featured
            headingAs="p"
          />
          <LeadMagnetDemo />
        </Group>

        <Group id={id} name="message" title="Message">
          <MessageCard
            channel="whatsapp"
            name="Desi Origins"
            picture={null}
            detail="Usually replies within an hour"
            to="+91 98765 43210"
            message="Hi! I’d like a quote for a custom print."
            headingAs="p"
          />
        </Group>

        <Group id={id} name="tips" title="Tips">
          <TipJarDemo />
        </Group>

        <Group id={id} name="locked" title="Locked link">
          <LockedLinkDemo />
        </Group>

        <Group id={id} name="overlays" title="Sheets and pop-ups">
          <OverlayDemo id={id} />
        </Group>

        <Group id={id} name="player-sheet" title="A player in a sheet">
          <PlayerSheetDemo id={id} />
        </Group>

        <Group id={id} name="type" title="Heading font and text size">
          <TypographyDemo theme={theme} />
        </Group>

        <Group id={id} name="entrance" title="How sections appear">
          <EntranceDemo theme={theme} />
        </Group>

        <Group id={id} name="hover-parts" title="Tap and hover per part">
          <HoverPartsDemo theme={theme} />
        </Group>

        <Group id={id} name="section-defaults" title="Every section’s look">
          <SectionDefaultsDemo theme={theme} />
        </Group>

        <Group id={id} name="sizing" title="Width, spacing and corners">
          <SizingDemo theme={theme} />
        </Group>

        <Group id={id} name="custom-style" title="Custom style">
          <CustomStyleDemo theme={theme} />
        </Group>

        <Group id={id} name="promo" title="Countdown, code and event">
          <Countdown
            title="The caption playbook drops in"
            to={new Date(NOW + 3 * 86_400_000 + 5 * 3_600_000)}
            now={NOW}
          />
          <DiscountCode code="ORIGINS10" detail="10% off the reel pack" />
          <EventCard
            title="Live cooking night"
            start="2027-03-15T19:00"
            end="2027-03-15T22:00"
            timeZone="Asia/Kolkata"
            venue="The Old Hall"
            city="Pune"
            href="https://example.com/tickets"
            now={NOW}
            locale="en-US"
            headingAs="p"
          />
        </Group>

        <Group id={id} name="course" title="Course">
          <CourseCard
            title="Spice blending at home"
            detail="Buy, roast and blend your own, in short lessons."
            level="Beginner"
            lessons={24}
            duration="3 h 20 min"
            price="$40"
            was="$70"
            href="https://example.com/course"
            previewHref="https://example.com/course/lesson-1"
            headingAs="p"
            outline={[
              { title: 'Whole spices', lessons: 8 },
              { title: 'Blends', lessons: 16 },
            ]}
            facts={{
              tiers: [
                { name: 'The course', price: '$40', was: '$70' },
                {
                  name: 'With feedback',
                  detail: 'I read your work and write back',
                  price: '$90',
                },
              ],
              access: { kind: 'length', n: 12, unit: 'month' },
              refund: { kind: 'days', n: 14 },
              languages: ['en'],
              captions: [{ language: 'en' }],
              updated: '2026-11-20',
              placesLeft: 7,
              priceEnds: '2027-01-15',
            }}
          />
        </Group>

        <Group id={id} name="goals" title="Goals and progress">
          <GoalTracker
            title="Film the spice series"
            deadline={new Date(NOW + 37 * 86_400_000).toISOString()}
            now={NOW}
            bar="steps"
            items={[
              { label: 'Write the scripts', done: true },
              { label: 'Book the market shoots', done: true },
              { label: 'Film five episodes' },
              { label: 'Edit and post' },
            ]}
          />
          <GoalTracker
            title="Fund a new camera"
            current={37000}
            target={100000}
            currency="INR"
          />
          <ProgressList
            title="Languages"
            max={5}
            valueAs="amount"
            items={[
              { label: 'Hindi', value: 5 },
              { label: 'Marathi', value: 4 },
              { label: 'English', value: 4 },
            ]}
          />
        </Group>

        <Group id={id} name="media-kit" title="Media kit">
          <MediaKit
            title="Work with me"
            intro="I film slow food from Indian home kitchens."
            numbers={[
              { value: '124K', label: 'Instagram followers' },
              { value: '58K', label: 'YouTube subscribers' },
              { value: '4.8%', label: 'Engagement' },
            ]}
            asOf="November 2026"
            rates={[
              {
                name: 'Instagram reel',
                price: '$400',
                detail: 'One 30-second reel, two rounds of changes',
              },
              { name: 'Newsletter feature', price: 'On request' },
            ]}
            partners={[
              { alt: 'Acme', href: 'https://example.com/acme' },
              { alt: 'Birch' },
            ]}
            href="mailto:hello@example.com"
            headingAs="p"
          />
        </Group>

        <Group id={id} name="photos" title="Photos">
          <ImageGrid
            images={[
              { alt: 'Chai on a clay stove', href: 'https://example.com/chai' },
              { alt: 'A spice market in Kochi' },
              { alt: 'Tea leaves drying in Assam' },
            ]}
          />
        </Group>

        <Group id={id} name="gallery" title="Gallery">
          <TileGallery
            items={[
              {
                alt: 'Chai on a clay stove',
                span: '2x2',
                caption: 'Morning chai',
                href: 'https://example.com/chai',
              },
              { alt: 'A spice market in Kochi', span: '1x2', caption: 'Kochi' },
              { alt: 'Tea leaves drying in Assam', span: '2x1' },
              { alt: 'Hills above Darjeeling' },
            ]}
          />
        </Group>

        <Group id={id} name="reviews" title="Reviews and questions">
          <Testimonials
            items={[
              {
                quote: 'The prompts saved me a whole week of planning.',
                name: 'Meera K.',
                detail: 'Bought the reel pack',
                rating: 5,
              },
            ]}
          />
          <Testimonials
            itemLayout="carousel"
            items={[
              {
                quote: 'Short, clear and fun. My students love these.',
                name: 'Arjun S.',
                detail: 'Insiders member',
              },
              {
                quote: 'The templates look like I paid a designer.',
                name: 'Ira D.',
                rating: 5,
              },
              { quote: 'Worth it.', name: 'Sam O.' },
            ]}
          />
          <FaqList
            items={[
              {
                question: 'What do I get in the reel pack?',
                answer: '100 prompts, a guide and 12 templates.',
              },
            ]}
          />
        </Group>

        <Group id={id} name="text" title="Headings, text and quotes">
          <SectionHeading
            id={`${id}-works`}
            title="My works"
            detail="Every story, newest first"
            headingAs="p"
          />
          <TextBlock
            text={
              'Stories about **everyday things**, in *under a minute* 🍵\n- New every Friday\n- [Watch on YouTube](https://www.youtube.com/@example)'
            }
          />
          <Spacer line />
          <QuoteBlock
            quote="The best minute of my day."
            name="Meera K."
            avatar={null}
          />
        </Group>

        <Group id={id} name="motion" title="Moving words">
          <CreatorHeader
            name="Desi Origins"
            headingAs="p"
            wordRing="Chai • Stories • Since 2019"
          />
          <TextStrip
            label="Shop news"
            items={['New drop', 'Free shipping', 'Made in Pune']}
          />
        </Group>

        <Group id={id} name="reels" title="Reels">
          <ReelGrid reels={[{}, {}, {}]} />
        </Group>

        <Group id={id} name="newsletter" title="Newsletter">
          <NewsletterDemo />
        </Group>

        <SiteSection title="About" headingAs="h3">
          <SiteText>
            Short stories about where everyday things come from.
          </SiteText>
          <SiteText muted>Based in Pune.</SiteText>
        </SiteSection>
        <SiteDivider />
        <CreatorFooter
          links={[
            { label: 'Privacy', href: '#top' },
            { label: 'Refunds', href: '#top' },
          ]}
        />
        <SiteDivider />
        {/* A footer of the creator's own (C13): small links, copyright and
            credits, in the middle. */}
        <CreatorFooter
          data-gallery-footer=""
          align="center"
          links={[{ label: 'Privacy', href: '#top' }]}
          menu={[
            { label: 'All guides', href: '#top' },
            { label: 'Portfolio', href: '#top' },
            { label: '@chaico', href: '#top' },
            { label: 'Prefer email?', href: 'mailto:hello@example.com' },
          ]}
          copyright="© {year} Chai Co."
          credits="Photos by Ana"
          year={2026}
        />
        <SiteDivider />
        <PolicyPage
          title="Refund policy"
          description="When you can get your money back for a print."
          updated="2026-11-30"
          pageName="Chai Co."
          backHref="#top"
          headingAs="h2"
          text={
            '## Who can ask\n\nAnyone who bought a print in the last **30 days**.\n\n### How\n\n- Write to us from the [contact form](#top)\n- Keep the print in its sleeve'
          }
        />
      </CreatorTheme>
    </section>
  );
}

function Group({
  id,
  name,
  title,
  children,
}: {
  id: string;
  name: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={`${id}-${name}`}
      data-testid={name}
      className="flex flex-col gap-3"
    >
      <h3
        id={`${id}-${name}`}
        className="text-site-text-2 m-0 text-xs font-bold tracking-wide uppercase"
      >
        {title}
      </h3>
      {children}
    </section>
  );
}
