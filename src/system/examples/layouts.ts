import { itemLayoutFromColumns } from '../item-layout';
import type {
  CategoryContent,
  ExampleBlock,
  ExampleGoal,
  ExampleGrid,
  RecipeId,
  Social,
} from './types';
import { pictureAlt } from './pictures';
import { gig, podcast, shopWindow, signature } from './signature';
import { socialCardNeedsLink } from '../social';

/*
 * The page layouts the examples use: which sections, in which order, and why
 * that order works. Each recipe builds an example's sections from its
 * category's words, with small changes by the brand's place in the list (the
 * header's layout, the link style, which block gets the accent colour), so
 * no two pages look alike. Only blocks in the registry (BLOCKS), with
 * settings the blocks take (exampleIssues checks both).
 */

export type Recipe = {
  id: RecipeId;
  name: string;
  /** One line on what the layout is for. */
  summary: string;
  /** Why it works, two or three lines for a creator. */
  why: string[];
  goals: ExampleGoal[];
  /** For a page of tiles: where each of `build`'s sections sits. */
  grid?: ExampleGrid;
  build: (ctx: Ctx) => ExampleBlock[];
};

export type Ctx = {
  content: CategoryContent;
  /** The brand's place in its category, from 0. */
  index: number;
  name: string;
  tagline: string;
  highlight: string;
};

const SOCIAL: Record<Social, { href: string; label: string }> = {
  instagram: { href: 'https://www.instagram.com/example', label: 'Instagram' },
  youtube: { href: 'https://www.youtube.com/@example', label: 'YouTube' },
  tiktok: { href: 'https://www.tiktok.com/@example', label: 'TikTok' },
  spotify: {
    href: 'https://open.spotify.com/artist/example',
    label: 'Spotify',
  },
  soundcloud: { href: 'https://soundcloud.com/example', label: 'SoundCloud' },
  pinterest: { href: 'https://www.pinterest.com/example', label: 'Pinterest' },
  twitch: { href: 'https://www.twitch.tv/example', label: 'Twitch' },
  website: { href: 'https://example.com', label: 'Website' },
  email: { href: 'mailto:hello@example.com', label: 'Email' },
};

/**
 * The short word a header's badge shows beside the name: a status, as a
 * creator writes there, not one of their products (app#1240).
 */
const BADGE: Record<CategoryContent['id'], string> = {
  food: 'New recipes weekly',
  fitness: 'Coach',
  music: 'New single out',
  art: 'Open for commissions',
  beauty: 'Booking now',
  coaching: 'Taking clients',
  digital: 'New template',
  writers: 'New episode',
  local: 'Open today',
  travel: 'On the road',
};

/** A made-up phone number in a range kept for fiction (NANP 555-01xx). */
const PHONE = '+1 202 555 0143';
const VIDEO = 'https://www.youtube.com/watch?v=M7lc1UVf-VE';

const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** The item `offset` places after the brand's own, going round the list. */
function pick<T>(ctx: Ctx, list: readonly T[], offset = 0): T {
  return list[(ctx.index + offset) % list.length];
}

/** `count` items starting at the brand's own place, going round the list. */
function take<T>(ctx: Ctx, list: readonly T[], count: number, offset = 0) {
  return Array.from(
    { length: Math.min(count, list.length) },
    (_, step) => list[(ctx.index + offset + step) % list.length]
  );
}

const pic = (ctx: Ctx, offset = 0) =>
  `/examples/${pick(ctx, ctx.content.pictures, offset)}.jpg`;

/** The alt text of the picture `pic(ctx, offset)` draws. */
const alt = (ctx: Ctx, offset = 0) =>
  pictureAlt(pick(ctx, ctx.content.pictures, offset));

/** The page's header: name, tagline and avatar, shaped by the brand. */
function header(ctx: Ctx, layout: 'stack' | 'row' = 'stack'): ExampleBlock {
  const i = ctx.index;
  return {
    type: 'creator-header',
    props: {
      name: ctx.name,
      tagline: ctx.tagline,
      highlight: ctx.highlight,
      ...(i % 3 !== 1
        ? { avatar: `/examples/${ctx.content.id}-avatar.jpg` }
        : { initialsFont: 'display' }),
      avatarShape: (['circle', 'rounded', 'square'] as const)[i % 3],
      avatarRing: i % 2 === 0,
      nameSize: i % 4 === 0 ? 'xl' : 'lg',
      nameWeight: (['bold', 'black', 'semibold', 'bold'] as const)[i % 4],
      nameColor: i % 5 === 2 ? 'accent' : 'text',
      layout,
      ...(i % 4 === 1 ? { badge: BADGE[ctx.content.id] } : {}),
      tone: 'plain',
    },
  };
}

function socials(ctx: Ctx): ExampleBlock {
  return {
    type: 'social-icons',
    props: {
      links: ctx.content.socials.map((social) => SOCIAL[social]),
      iconStyle: (['filled', 'outline', 'chip', 'plain'] as const)[
        ctx.index % 4
      ],
      tone: 'plain',
    },
  };
}

function links(ctx: Ctx, count: number, offset = 0): ExampleBlock {
  const i = ctx.index;
  const variant = (['row', 'row', 'icon', 'row', 'chip'] as const)[i % 5];
  return {
    type: 'link-list',
    props: {
      links: take(ctx, ctx.content.links, count, offset).map((link) => ({
        label: link.label,
        href: `https://example.com/${slug(link.label)}`,
        ...(link.detail && variant === 'row' ? { detail: link.detail } : {}),
      })),
      variant,
      look: 'text',
      tileStyle: (['filled', 'soft', 'outline', 'filled'] as const)[i % 4],
      ...(variant === 'chip' ? { tileAlign: 'center' } : {}),
      tone: 'plain',
    },
  };
}

function featured(ctx: Ctx, offset = 0): ExampleBlock {
  const product = pick(ctx, ctx.content.products, offset);
  return {
    type: 'featured-link',
    props: {
      href: `https://example.com/${slug(product.title)}`,
      title: product.title,
      detail: product.detail,
      image: pic(ctx, offset),
      imageAlt: alt(ctx, offset),
      ratio: ctx.index % 2 ? 'wide' : 'video',
    },
  };
}

function linkCard(ctx: Ctx, offset = 1): ExampleBlock {
  const product = pick(ctx, ctx.content.products, offset);
  return {
    type: 'link-card',
    props: {
      href: `https://example.com/${slug(product.title)}`,
      title: product.title,
      detail: product.detail.split('.')[0],
      look: 'preview',
      image: pic(ctx, offset + 1),
      imageAlt: alt(ctx, offset + 1),
      arrow: true,
    },
  };
}

/** What the page sells, with prices (signature.ts). */
const shop = (ctx: Ctx) =>
  shopWindow(ctx.content.id, ctx.index, ctx.content.pictures);

/** The section the category is known for (signature.ts), if it has one. */
const known = (ctx: Ctx) =>
  signature(ctx.content.id, ctx.index, ctx.content.pictures);

/** A podcast's player, above its newsletter (signature.ts), if it's a show. */
const player = (ctx: Ctx) => podcast(ctx.name, ctx.index, ctx.content.pictures);

/** A musician's next show with its tickets (signature.ts). */
const tickets = (ctx: Ctx) =>
  gig(ctx.content.id, ctx.index, ctx.content.pictures);

function booking(ctx: Ctx, accent = false): ExampleBlock {
  const offer = pick(ctx, ctx.content.bookings);
  return {
    type: 'booking-card',
    props: {
      title: offer.title,
      detail: offer.detail,
      duration: offer.duration,
      price: offer.price,
      image: pic(ctx, 2),
      href: 'https://example.com/book',
      buttonLabel: offer.price === 'Free' ? 'Book a free slot' : 'Book now',
      ...(accent ? { tone: 'accent' } : {}),
    },
  };
}

function membership(ctx: Ctx, tone?: 'accent' | 'band'): ExampleBlock {
  const plan = pick(ctx, ctx.content.memberships);
  return {
    type: 'membership-card',
    props: {
      title: plan.title,
      price: plan.price,
      period: plan.period,
      perks: plan.perks,
      href: 'https://example.com/join',
      buttonLabel: 'Join',
      featured: true,
      featuredLabel: 'Most loved',
      ...(tone ? { tone } : {}),
    },
  };
}

function testimonials(ctx: Ctx, count: number, columns = 1): ExampleBlock {
  return {
    type: 'testimonials',
    props: {
      items: take(ctx, ctx.content.testimonials, count).map((item) => ({
        ...item,
        rating: 5,
      })),
      ...itemLayoutFromColumns(columns),
      cardTone: ctx.index % 2 ? 'outline' : 'filled',
    },
  };
}

function faqs(ctx: Ctx, count = 3): ExampleBlock {
  return {
    type: 'faq-list',
    props: {
      // The first question starts open.
      items: take(ctx, ctx.content.faqs, count).map((item, i) =>
        i === 0 ? { ...item, open: true } : item
      ),
      exclusive: true,
    },
  };
}

function quote(ctx: Ctx): ExampleBlock {
  return {
    type: 'quote-block',
    props: { ...pick(ctx, ctx.content.quotes), tone: 'muted' },
  };
}

function about(ctx: Ctx): ExampleBlock {
  return { type: 'text-block', props: { text: pick(ctx, ctx.content.about) } };
}

function heading(ctx: Ctx, offset = 0): ExampleBlock {
  const title = pick(ctx, ctx.content.headings, offset);
  return {
    type: 'section-heading',
    props: {
      ...title,
      titleCase: ctx.index % 3 === 0 ? 'upper' : 'normal',
      tone: 'plain',
    },
  };
}

function video(ctx: Ctx): ExampleBlock {
  return {
    type: 'youtube-video',
    props: {
      video: VIDEO,
      title: pick(ctx, ctx.content.videos),
      poster: pic(ctx, 1),
    },
  };
}

function grid(ctx: Ctx, count: 4 | 6, columns: 2 | 3): ExampleBlock {
  const pictures = Array.from({ length: count }, (_, step) => ({
    src: `/examples/${ctx.content.pictures[(ctx.index + step) % ctx.content.pictures.length]}.jpg`,
    alt: alt(ctx, step),
  }));
  return {
    type: 'image-grid',
    props: {
      images: pictures,
      ...itemLayoutFromColumns(columns, 3),
      ratio: 'square',
    },
  };
}

function picture(ctx: Ctx): ExampleBlock {
  return {
    type: 'site-image',
    props: {
      src: pic(ctx, 3),
      alt: alt(ctx, 3),
      caption: pick(ctx, ctx.content.headings, 1).detail,
      captionStyle: (['below', 'bar', 'chip'] as const)[ctx.index % 3],
      ratio: 'video',
    },
  };
}

function message(ctx: Ctx): ExampleBlock {
  const email = ctx.index % 3 === 2;
  return {
    type: 'message-card',
    props: {
      channel: email ? 'email' : 'whatsapp',
      to: email ? 'hello@example.com' : PHONE,
      name: ctx.name,
      detail: ctx.content.message,
      message: `Hi ${ctx.name}, I have a question.`,
      showTarget: false,
    },
  };
}

function map(ctx: Ctx): ExampleBlock | null {
  const place = ctx.content.place;
  if (!place) return null;
  return {
    type: 'map-card',
    props: {
      ...place,
      image: pic(ctx, 2),
      hours: [
        { days: 'Mon to Fri', time: '8 am to 6 pm' },
        { days: 'Sat and Sun', time: '9 am to 4 pm' },
      ],
    },
  };
}

/** A link as a tile: words alone, or a picture that fills it. */
function tile(
  ctx: Ctx,
  offset: number,
  shape: 'square' | 'wide' | 'tall',
  picture = false
): ExampleBlock {
  const link = pick(ctx, ctx.content.links, offset);
  return {
    type: 'logo-tile',
    props: {
      href: `https://example.com/${slug(link.label)}`,
      title: link.label,
      shape,
      ...(picture
        ? {
            look: 'preview',
            image: pic(ctx, offset),
            imageAlt: alt(ctx, offset),
          }
        : { look: 'text' }),
      tileStyle: (['filled', 'soft', 'outline'] as const)[
        (ctx.index + offset) % 3
      ],
    },
  };
}

/** One of the brand's accounts as a wide card with its button. */
function account(ctx: Ctx, offset: number): ExampleBlock {
  const platforms = ctx.content.socials.filter(
    (social) => social !== 'website' && social !== 'email'
  );
  const platform = platforms[(ctx.index + offset) % platforms.length];
  const props = { platform, handle: 'example', tile: '2x1' };
  // A platform whose profiles are found by an id, as Spotify's, needs the
  // address or the card draws with no link and no button (app#1239).
  return {
    type: 'social-card',
    props: socialCardNeedsLink(props)
      ? { ...props, href: SOCIAL[platform].href }
      : props,
  };
}

/** Where the brand is, as a small map tile; a picture tile without a place. */
function mapTile(ctx: Ctx): ExampleBlock {
  const place = ctx.content.place;
  if (!place) return tile(ctx, 5, 'square', true);
  return {
    type: 'map-card',
    props: { ...place, form: 'tile', shape: 'square' },
  };
}

/*
 * The page of tiles (ui 0.18.0): the profile beside a grid of small, wide
 * and tall tiles on a computer, and above it on a tablet and a phone. Rows
 * are even, so 3 rows of 2 columns is a square on a computer and 3 rows of
 * 5 columns on a phone or tablet. Places follow the order of `tilesPage`.
 */
const TILES_GRID: ExampleGrid = {
  desktop: [
    { x: 0, y: 0, w: 4, h: 6 },
    { x: 4, y: 0, w: 2, h: 3 },
    { x: 6, y: 0, w: 2, h: 3 },
    { x: 8, y: 0, w: 2, h: 6 },
    { x: 4, y: 3, w: 2, h: 3 },
    { x: 6, y: 3, w: 2, h: 3 },
    { x: 4, y: 6, w: 4, h: 3 },
    { x: 8, y: 6, w: 2, h: 3 },
    { x: 4, y: 9, w: 4, h: 3 },
    { x: 8, y: 9, w: 2, h: 3 },
  ],
  tablet: [
    { x: 1, y: 0, w: 8, h: 3 },
    { x: 0, y: 3, w: 5, h: 3 },
    { x: 5, y: 3, w: 5, h: 3 },
    { x: 0, y: 11, w: 5, h: 6 },
    { x: 0, y: 8, w: 5, h: 3 },
    { x: 5, y: 8, w: 5, h: 3 },
    { x: 0, y: 6, w: 10, h: 2 },
    { x: 5, y: 11, w: 5, h: 3 },
    { x: 0, y: 17, w: 10, h: 2 },
    { x: 5, y: 14, w: 5, h: 3 },
  ],
  phone: [
    { x: 0, y: 0, w: 10, h: 3 },
    { x: 0, y: 3, w: 5, h: 3 },
    { x: 5, y: 3, w: 5, h: 3 },
    { x: 0, y: 11, w: 5, h: 6 },
    { x: 0, y: 8, w: 5, h: 3 },
    { x: 5, y: 8, w: 5, h: 3 },
    { x: 0, y: 6, w: 10, h: 2 },
    { x: 5, y: 11, w: 5, h: 3 },
    { x: 0, y: 17, w: 10, h: 2 },
    { x: 5, y: 14, w: 5, h: 3 },
  ],
};

/** The profile as a tile of its own, so it fills its place on the grid. */
function profileTile(ctx: Ctx): ExampleBlock {
  const block = header(ctx);
  return { ...block, props: { ...block.props, tone: 'surface' } };
}

const tilesPage = (ctx: Ctx): ExampleBlock[] => [
  profileTile(ctx),
  tile(ctx, 0, 'square', true),
  tile(ctx, 1, 'square'),
  tile(ctx, 2, 'tall', ctx.index % 2 === 0),
  mapTile(ctx),
  tile(ctx, 3, 'square', ctx.index % 2 === 1),
  account(ctx, 0),
  tile(ctx, 4, 'square'),
  account(ctx, 1),
  tile(ctx, 6, 'square', true),
];

const present = (blocks: (ExampleBlock | null)[]) =>
  blocks.filter((block): block is ExampleBlock => block !== null);

export const RECIPES: Record<RecipeId, Recipe> = {
  hub: {
    id: 'hub',
    name: 'Link hub',
    summary: 'Every place you post, with your newest thing on top.',
    why: [
      'The newest thing sits right under your name, where every visitor looks first.',
      'One tidy list sends people anywhere else, so nothing gets lost.',
      'Social icons keep your accounts one tap away without taking up room.',
    ],
    goals: ['links', 'grow'],
    build: (ctx) =>
      present([
        header(ctx),
        socials(ctx),
        featured(ctx),
        links(ctx, 5),
        player(ctx),
        known(ctx),
        quote(ctx),
      ]),
  },
  shop: {
    id: 'shop',
    name: 'Shop front',
    summary: 'One main offer, a small shop, the proof and the answers.',
    why: [
      'One offer at the top with a picture makes the next step obvious.',
      'The shop under it has a price on everything, so nobody has to ask.',
      'Buyers’ words answer “is it worth it?”.',
      'A short FAQ clears the last doubts before they leave.',
    ],
    goals: ['sell', 'trust'],
    build: (ctx) => [
      header(ctx, ctx.index % 2 ? 'row' : 'stack'),
      featured(ctx),
      shop(ctx),
      testimonials(ctx, 2, ctx.index % 2 ? 1 : 2),
      membership(ctx, ctx.index % 3 === 0 ? 'accent' : undefined),
      faqs(ctx),
      socials(ctx),
    ],
  },
  book: {
    id: 'book',
    name: 'Book me',
    summary: 'Get booked: what you offer, what it costs, and a time.',
    why: [
      'The booking card says what, how long and how much in one glance.',
      'Reviews next to it make saying yes feel safe.',
      'A message button catches people who want to ask first.',
    ],
    goals: ['sell', 'reach'],
    build: (ctx) => [
      header(ctx, 'row'),
      booking(ctx, ctx.index % 2 === 0),
      testimonials(ctx, 3, 1),
      about(ctx),
      message(ctx),
      faqs(ctx, 3),
    ],
  },
  portfolio: {
    id: 'portfolio',
    name: 'Portfolio',
    summary: 'Your best work, big, with a way to hire you.',
    why: [
      'A grid of pictures shows your style before anyone reads a word.',
      'A few lines about you turn admirers into clients.',
      'One link to your shop or bookings is the clear next step.',
    ],
    goals: ['show', 'sell'],
    build: (ctx) => [
      header(ctx),
      socials(ctx),
      grid(ctx, 6, 3),
      heading(ctx, 1),
      about(ctx),
      linkCard(ctx, 0),
      quote(ctx),
    ],
  },
  video: {
    id: 'video',
    name: 'Video first',
    summary: 'Your newest video up top, everything else below.',
    why: [
      'A video right under your name keeps the fans who came from it watching.',
      'Pictures and links underneath catch them once the video ends.',
      'Social icons send them to follow you where you post most.',
    ],
    goals: ['grow', 'show'],
    build: (ctx) =>
      present([
        header(ctx),
        socials(ctx),
        video(ctx),
        links(ctx, 4, 2),
        player(ctx),
        known(ctx),
        grid(ctx, 4, 2),
        featured(ctx, 1),
      ]),
  },
  story: {
    id: 'story',
    name: 'Story',
    summary: 'Who you are and why, then where to go next.',
    why: [
      'A short story makes visitors feel they know you.',
      'A quote adds a human voice between the sections.',
      'Links at the end give a next step for every kind of visitor.',
    ],
    goals: ['trust', 'links'],
    build: (ctx) =>
      present([
        header(ctx),
        picture(ctx),
        about(ctx),
        player(ctx),
        known(ctx),
        tickets(ctx),
        quote(ctx),
        links(ctx, 4, 1),
        message(ctx),
      ]),
  },
  club: {
    id: 'club',
    name: 'Members club',
    summary: 'A monthly membership, made easy to join.',
    why: [
      'The membership card lists every perk and the price up front.',
      'Members’ words show what joining feels like.',
      'The FAQ answers the big one: can I cancel?',
    ],
    goals: ['sell', 'grow'],
    build: (ctx) =>
      present([
        header(ctx),
        heading(ctx, 0),
        membership(ctx, ctx.index % 2 ? 'band' : 'accent'),
        player(ctx),
        tickets(ctx),
        testimonials(ctx, 2, 2),
        faqs(ctx, 3),
        socials(ctx),
      ]),
  },
  local: {
    id: 'local',
    name: 'Local spot',
    summary: 'Hours, a map, bookings and a message button.',
    why: [
      'The map with opening hours answers “are they open?” at once.',
      'Booking and messaging sit side by side for planners and askers.',
      'Pictures of the place make people want to come in.',
    ],
    goals: ['reach', 'sell'],
    build: (ctx) =>
      present([
        header(ctx, 'row'),
        map(ctx),
        // What a visitor can buy there; a home cook has no counter.
        ctx.content.id === 'local' ? shop(ctx) : null,
        booking(ctx),
        grid(ctx, 4, 2),
        message(ctx),
        faqs(ctx, 2),
      ]),
  },
  tiles: {
    id: 'tiles',
    name: 'Page of tiles',
    summary: 'Your links, accounts and place as tiles that line up.',
    why: [
      'Everything is one tap away with no scrolling on a computer: your profile stays beside the tiles.',
      'Small, wide and tall tiles give each link its own weight, so the eye lands on the big ones first.',
      'Pictures fill their tiles, so the page looks like you before anyone reads a word.',
    ],
    goals: ['reach', 'grow'],
    grid: TILES_GRID,
    build: tilesPage,
  },
};

export const RECIPE_LIST = Object.values(RECIPES);
