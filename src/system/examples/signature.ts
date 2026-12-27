import { itemLayoutFromColumns } from '../item-layout';
import { SAMPLE_SONG, pictureAlt } from './pictures';
import type { CategoryId, ExampleBlock } from './types';

/*
 * What a category's pages are known for (website#448, #449): the shop
 * window with its prices, and the one section its creators come for, such
 * as a song to play for musicians or a newsletter for writers. Only
 * sections every page gets free, so a copied example can go live as it is.
 *
 * A gig is one that comes round every month, said in words: a date would
 * pass, and the example would say "Ended" from then on.
 */

type ShopItem = [title: string, detail: string, price: string];

/** A page's shop: its title, a line, and three things with their prices. */
type Shop = { title: string; detail: string; items: ShopItem[] };

export const SHOPS: Record<CategoryId, Shop> = {
  food: {
    title: 'From my kitchen',
    detail: 'Recipe eBooks and spice blends.',
    items: [
      ['One-Pot Suppers', '25 recipes, one pan each', '$12'],
      ['Freezer Meals Plan', 'Four weeks, with shopping lists', '$9'],
      ['House spice blend', 'A 100 g jar, ground to order', '$8'],
    ],
  },
  fitness: {
    title: 'Plans you can start today',
    detail: 'Yours to keep, at your own pace.',
    items: [
      ['4-Week Home Plan', 'No equipment, 25 minutes a day', '$19'],
      ['Stretch and Reset', 'Ten short mobility videos', '$12'],
      ['Meal Prep Basics', '30 simple, high-protein meals', '$9'],
    ],
  },
  music: {
    title: 'Merch and music',
    detail: 'Made in small runs.',
    items: [
      ['Tour T-shirt', 'Heavy cotton, sizes S to XXL', '$28'],
      ['Live at the Boathouse', 'Nine songs, as a download', '$8'],
      ['Lyric poster', 'A2, printed on thick paper', '$15'],
    ],
  },
  art: {
    title: 'The print shop',
    detail: 'Each one is signed and posted flat.',
    items: [
      ['Morning light, A3', 'Edition of 50', '$45'],
      ['Harbour study, A4', 'Open edition', '$25'],
      ['Postcard set of eight', 'With envelopes', '$14'],
    ],
  },
  beauty: {
    title: 'Shop my routine',
    detail: 'Guides and small extras.',
    items: [
      ['Five-Minute Face', 'A video lesson and a shade list', '$15'],
      ['Brush Care Guide', 'Keep your brushes for years', '$6'],
      ['Colour match call', '20 minutes, on video', '$25'],
    ],
  },
  coaching: {
    title: 'Learn at your own pace',
    detail: 'Short courses and workbooks.',
    items: [
      ['Plan Your Quarter', 'A workbook of 40 pages', '$18'],
      ['Speak Up at Work', 'Six short video lessons', '$39'],
      ['Exam Week Kit', 'Timetables and practice papers', '$12'],
    ],
  },
  digital: {
    title: 'All the packs',
    detail: 'Each one is an instant download.',
    items: [
      ['Email Prompt Pack', '80 prompts for replies and offers', '$15'],
      ['Content Planner', 'A year of posts on one board', '$12'],
      ['Icon Set', '200 line icons, as SVG', '$19'],
    ],
  },
  writers: {
    title: 'Books and extras',
    detail: 'Signed copies go out on Mondays.',
    items: [
      ['Signed paperback', 'With a note to you inside', '$18'],
      ['Short stories, volume one', 'An eBook of seven stories', '$6'],
      ['First Draft Workshop', 'A recording and its worksheet', '$25'],
    ],
  },
  local: {
    title: 'At the counter',
    detail: 'Pick it up when you visit.',
    items: [
      ['Gift card', 'Any amount, for whoever you like', 'From $20'],
      ['House tote bag', 'Heavy canvas, printed in town', '$14'],
      ['Ten-visit pass', 'The eleventh is on us', '$45'],
    ],
  },
  travel: {
    title: 'Guides for your next trip',
    detail: 'Downloads you can use offline.',
    items: [
      ['Weekend City Guide', '48 hours, hour by hour', '$9'],
      ['Night Train Planner', 'Routes, beds and booking tips', '$12'],
      ['Photo Spots Map', '60 saved places', '$7'],
    ],
  },
};

/**
 * The shop window, as a Collection: a list with its prices in pills, or
 * cards with pictures, by the brand's place in its category.
 */
export function shopWindow(
  category: CategoryId,
  index: number,
  pictures: readonly string[]
): ExampleBlock {
  const { title, detail, items } = SHOPS[category];
  const cards = index % 2 === 0;
  return {
    type: 'collection',
    props: {
      title,
      detail,
      ...(cards
        ? { ...itemLayoutFromColumns(3), ratio: 'video' }
        : { itemLayout: 'stack', priceStyle: { shape: 'pill' } }),
      items: items.map(([name, line, value], step) => {
        const picture = pictures[(index + step + 1) % pictures.length]!;
        return {
          title: name,
          detail: line,
          price: { value },
          href: 'https://example.com/shop',
          ...(cards
            ? {
                image: `/examples/${picture}.jpg`,
                imageAlt: pictureAlt(picture),
              }
            : {}),
        };
      }),
    },
  };
}

type Newsletter = { title: string; detail: string; buttonLabel: string };

const NEWSLETTERS: Partial<Record<CategoryId, Newsletter>> = {
  food: {
    title: 'A recipe every Friday',
    detail: 'One new recipe in your inbox, with the shopping list.',
    buttonLabel: 'Get Friday recipes',
  },
  digital: {
    title: 'Free samples first',
    detail: 'New packs and a free prompt, twice a month.',
    buttonLabel: 'Send me samples',
  },
  writers: {
    title: 'The Sunday letter',
    detail: 'One story and what I’m reading, every Sunday morning.',
    buttonLabel: 'Get the Sunday letter',
  },
  travel: {
    title: 'Letters from the road',
    detail: 'A new place and how to get there, once a month.',
    buttonLabel: 'Get the letters',
  },
};

const CONTACTS: Partial<Record<CategoryId, { title: string; detail: string }>> =
  {
    art: {
      title: 'Ask about a commission',
      detail: 'Tell me the size, the place it’s for and when you need it.',
    },
    coaching: {
      title: 'Tell me what you’re working on',
      detail: 'A few lines are enough. I’ll suggest where to start.',
    },
  };

const SONGS: [title: string, detail: string][] = [
  ['Night Swimming', 'The new single'],
  ['Low Tide', 'From the live sessions'],
  ['Paper Lanterns', 'An early demo'],
];

/**
 * The one section a category's visitors come for, or null for a category
 * whose layouts have it already (bookings in beauty and fitness, the map
 * in local).
 */
export function signature(
  category: CategoryId,
  index: number,
  pictures: readonly string[]
): ExampleBlock | null {
  if (category === 'music') {
    const [title, detail] = SONGS[index % SONGS.length]!;
    return {
      type: 'audio-player',
      props: {
        src: SAMPLE_SONG,
        title,
        detail,
        image: `/examples/${pictures[index % pictures.length]}.jpg`,
      },
    };
  }
  const newsletter = NEWSLETTERS[category];
  if (newsletter)
    return {
      type: 'newsletter-band',
      props: { ...newsletter, layout: index % 2 ? 'row' : 'stack' },
    };
  const contact = CONTACTS[category];
  return contact ? { type: 'contact-form', props: contact } : null;
}

/** The shows among the writers' brands, whose visitors come to listen. */
const PODCASTS = new Set([
  'The Long Way Round',
  'Monsoon Mysteries',
  'The Cricket Pod',
  'Two Moms Talking',
  'Haunted Hindi',
  'The Money Diaries Pod',
  'Film Club Fridays',
]);

/**
 * A podcast's player, or null for a brand that isn't a show. It plays the
 * sample song, so it's the show's theme tune, not an episode.
 */
export function podcast(
  name: string,
  index: number,
  pictures: readonly string[]
): ExampleBlock | null {
  if (!PODCASTS.has(name)) return null;
  return {
    type: 'audio-player',
    props: {
      src: SAMPLE_SONG,
      title: 'Our theme tune',
      detail: name,
      image: `/examples/${pictures[index % pictures.length]}.jpg`,
    },
  };
}

const GIGS: [title: string, venue: string, description: string][] = [
  [
    'First Friday live',
    'The Boathouse',
    'The first Friday of every month. Doors at 7 pm, music from 8.',
  ],
  [
    'Sunday Sessions',
    'The Lantern Room',
    'The last Sunday of every month. A quiet set, all seated, from 6 pm.',
  ],
  [
    'Late Set Saturday',
    'Platform Nine',
    'The second Saturday of every month. Two sets, from 10 pm.',
  ],
];

/** A musician's monthly show with its tickets, or null elsewhere. */
export function gig(
  category: CategoryId,
  index: number,
  pictures: readonly string[]
): ExampleBlock | null {
  if (category !== 'music') return null;
  const [title, venue, description] = GIGS[index % GIGS.length]!;
  return {
    type: 'event-card',
    props: {
      title,
      venue,
      description,
      href: 'https://example.com/tickets',
      image: `/examples/${pictures[(index + 2) % pictures.length]}.jpg`,
      tile: '2x2',
    },
  };
}
