import type {
  CategoryId,
  Example,
  ExampleBlock,
  ExampleGrid,
  ExamplePlace,
} from './types';

/*
 * Pages of tiles in different column counts and sizes (Dec 2026), made by
 * hand to show what the grid a creator arranges can do: two equal columns,
 * three columns of different widths, five small tiles across, a wide column
 * beside a narrow one, and a mixed grid. Each screen has its own
 * arrangement, so a page can be five across on a computer and two across
 * on a phone. Each has its own theme and a big profile.
 *
 * This is the one copy: levuche.com reads these from the package
 * (COLUMN_EXAMPLES) and the app copies them, places and all, with "Make a
 * page like this". Every place is one the grid keeps as it is (fitLayout,
 * even rows), so a copy draws exactly like the example.
 *
 * Everything here is made up, like every example: names, quotes and links
 * (example.com), and the pictures are the illustrations levuche.com serves.
 */

const pic = (name: string) => `/examples/${name}.jpg`;

const place = (x: number, y: number, w: number, h: number): ExamplePlace => ({
  x,
  y,
  w,
  h,
});

const PICTURE_WORDS: Partial<Record<CategoryId, string>> = {
  writers: 'An illustration of an open book and a microphone',
  food: 'A warm illustration of a dish',
  art: 'An illustration of a frame and a brush',
  coaching: 'An illustration of books and a bright idea',
  music: 'An illustration of a record and sound waves',
};

/** The profile as a tile: a big photo, the name and the tagline. */
function profile(
  category: CategoryId,
  name: string,
  tagline: string,
  highlight: string,
  look: Record<string, unknown>
): ExampleBlock {
  return {
    type: 'creator-header',
    props: {
      name,
      tagline,
      highlight,
      avatar: pic(`${category}-avatar`),
      avatarSize: 136,
      avatarShape: 'circle',
      layout: 'stack',
      tone: 'surface',
      ...look,
    },
  };
}

/** A link as a tile: a picture that fills it, or its words alone. */
function tile(
  category: CategoryId,
  title: string,
  shape: 'square' | 'wide' | 'tall',
  picture?: string,
  tileStyle: 'filled' | 'soft' | 'outline' = 'soft'
): ExampleBlock {
  const href = `https://example.com/${title
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')}`;
  return {
    type: 'logo-tile',
    props: {
      href,
      title,
      shape,
      ...(picture
        ? {
            look: 'preview',
            image: pic(picture),
            imageAlt: PICTURE_WORDS[category] ?? 'An illustration',
          }
        : { look: 'text' }),
      tileStyle,
    },
  };
}

function picture(category: CategoryId, name: string): ExampleBlock {
  return {
    type: 'site-image',
    props: {
      src: pic(name),
      alt: PICTURE_WORDS[category] ?? 'An illustration',
      fill: true,
    },
  };
}

const words = (text: string): ExampleBlock => ({
  type: 'text-block',
  props: { text },
});

const account = (platform: string): ExampleBlock => ({
  type: 'social-card',
  props: { platform, handle: 'example', tile: '2x1' },
});

/*
 * 1. Two equal columns: every section half the page on a computer and a
 * tablet, and pairs side by side on a phone where they fit.
 */
const TWO_COLUMNS: Example = {
  slug: 'lantern-letters',
  name: 'Lantern Letters',
  tagline: 'Slow essays and a reading circle, two columns at a time.',
  category: 'writers',
  recipe: 'tiles',
  theme: 'ink-paper',
  goals: ['reach', 'grow'],
  blocks: [
    profile(
      'writers',
      'Lantern Letters',
      'Slow essays and a reading circle, two columns at a time.',
      'Slow essays',
      { nameSize: 'xl', nameWeight: 'black', avatarRing: true }
    ),
    picture('writers', 'writers-1'),
    words(
      'Every other Sunday, one long essay about the small things that change a town. Read it here, or listen to me read it.'
    ),
    tile('writers', 'Read the latest essay', 'wide', 'writers-2', 'filled'),
    account('instagram'),
    tile('writers', 'Join the reading circle', 'wide', undefined, 'outline'),
    {
      type: 'quote-block',
      props: {
        quote: 'The only newsletter I read slowly, on purpose.',
        name: 'A reader',
        detail: 'Subscribed since spring',
        tone: 'muted',
      },
    },
  ],
  grid: {
    desktop: [
      place(0, 0, 5, 6),
      place(5, 0, 5, 6),
      place(0, 6, 5, 3),
      place(5, 6, 5, 3),
      place(0, 9, 5, 3),
      place(5, 9, 5, 3),
      place(0, 12, 10, 3),
    ],
    tablet: [
      place(0, 0, 5, 6),
      place(5, 0, 5, 6),
      place(0, 6, 5, 3),
      place(5, 6, 5, 3),
      place(0, 9, 5, 2),
      place(5, 9, 5, 2),
      place(0, 11, 10, 3),
    ],
    phone: [
      place(0, 0, 10, 4),
      place(0, 4, 5, 3),
      place(5, 4, 5, 3),
      place(0, 7, 10, 3),
      place(0, 10, 5, 2),
      place(5, 10, 5, 2),
      place(0, 12, 10, 3),
    ],
  },
};

/*
 * 2. Three columns of different widths: a wider middle column for the
 * profile and the big picture, with a narrower one on each side, on a
 * computer and a tablet.
 */
const THREE_COLUMNS: Example = {
  slug: 'basil-and-brass',
  name: 'Basil & Brass',
  tagline: 'Supper club menus, cook-along nights and our recipe cards.',
  category: 'food',
  recipe: 'tiles',
  theme: 'terracotta',
  goals: ['sell', 'reach'],
  blocks: [
    profile(
      'food',
      'Basil & Brass',
      'Supper club menus, cook-along nights and our recipe cards.',
      'Supper club menus',
      { nameSize: 'lg', nameWeight: 'bold', avatarRing: true }
    ),
    tile('food', 'This month’s menu', 'tall', 'food-1', 'filled'),
    tile('food', 'Cook along live', 'tall', 'food-2', 'filled'),
    tile('food', 'Recipe cards', 'square', undefined, 'soft'),
    picture('food', 'food-3'),
    tile('food', 'Book a seat', 'square', undefined, 'outline'),
    account('youtube'),
    tile('food', 'Our pantry list', 'square', 'food-4', 'soft'),
  ],
  grid: {
    desktop: [
      place(3, 0, 4, 6),
      place(0, 0, 3, 6),
      place(7, 0, 3, 6),
      place(0, 6, 3, 3),
      place(3, 6, 4, 6),
      place(7, 6, 3, 3),
      place(0, 9, 3, 3),
      place(7, 9, 3, 3),
    ],
    tablet: [
      place(3, 0, 4, 5),
      place(0, 0, 3, 5),
      place(7, 0, 3, 5),
      place(0, 5, 3, 2),
      place(3, 5, 4, 4),
      place(7, 5, 3, 2),
      place(0, 7, 3, 2),
      place(7, 7, 3, 2),
    ],
    phone: [
      place(0, 0, 10, 4),
      place(0, 4, 5, 5),
      place(5, 4, 5, 5),
      place(0, 9, 5, 3),
      place(0, 12, 10, 5),
      place(5, 9, 5, 3),
      place(0, 17, 5, 2),
      place(5, 17, 5, 2),
    ],
  },
};

/** Ten small tiles, pictures and words in turn. */
const PRINT_TILES: [title: string, picture?: string][] = [
  ['New prints', 'art-1'],
  ['Studio diary'],
  ['Postcards', 'art-2'],
  ['Commissions'],
  ['Zines', 'art-3'],
  ['Open studio'],
  ['Stickers', 'art-4'],
  ['Workshops'],
  ['Gift cards', 'art-1'],
  ['Say hello'],
];

/*
 * 3. Five small tiles across on a computer, two across on a tablet and a
 * phone: square tiles, pictures and words in turn.
 */
const FIVE_ACROSS: Example = {
  slug: 'quarry-press',
  name: 'Quarry Press',
  tagline: 'Hand-pulled prints, zines and an open studio every month.',
  category: 'art',
  recipe: 'tiles',
  theme: 'gallery-white',
  goals: ['sell', 'reach'],
  blocks: [
    profile(
      'art',
      'Quarry Press',
      'Hand-pulled prints, zines and an open studio every month.',
      'Hand-pulled prints',
      { nameSize: 'xl', nameWeight: 'bold', nameCase: 'upper' }
    ),
    words(
      'A two-person print studio. Everything here is printed by hand, ten at a time, and signed.'
    ),
    ...PRINT_TILES.map(([title, art], at) =>
      tile(
        'art',
        title,
        'square',
        art,
        art ? 'filled' : at % 4 === 1 ? 'outline' : 'soft'
      )
    ),
  ],
  grid: {
    desktop: [
      place(0, 0, 5, 6),
      place(5, 0, 5, 6),
      ...PRINT_TILES.map((_, at) =>
        place((at % 5) * 2, 6 + Math.floor(at / 5) * 3, 2, 3)
      ),
    ],
    tablet: [
      place(0, 0, 5, 5),
      place(5, 0, 5, 5),
      ...PRINT_TILES.map((_, at) =>
        place((at % 2) * 5, 5 + Math.floor(at / 2) * 3, 5, 3)
      ),
    ],
    phone: [
      place(0, 0, 10, 4),
      place(0, 4, 10, 2),
      ...PRINT_TILES.map((_, at) =>
        place((at % 2) * 5, 6 + Math.floor(at / 2) * 3, 5, 3)
      ),
    ],
  },
};

/*
 * 4. A wide column beside a narrow one: the picture, the words and the
 * offer in a wide column, the profile and the quick links in a narrow one
 * beside it.
 */
const WIDE_AND_NARROW: Example = {
  slug: 'clearwater-coaching',
  name: 'Clearwater Coaching',
  tagline: 'Calm, practical coaching for first-time managers.',
  category: 'coaching',
  recipe: 'tiles',
  theme: 'harbour',
  goals: ['trust', 'grow'],
  blocks: [
    profile(
      'coaching',
      'Clearwater Coaching',
      'Calm, practical coaching for first-time managers.',
      'first-time managers',
      { nameSize: 'lg', nameWeight: 'semibold', avatarRing: true }
    ),
    picture('coaching', 'coaching-1'),
    words(
      'Your first year leading a team, made calmer. We meet every two weeks for six months, and you leave each call with one thing to try.'
    ),
    tile('coaching', 'Book a free call', 'square', undefined, 'filled'),
    tile(
      'coaching',
      'The manager’s first 90 days',
      'square',
      undefined,
      'outline'
    ),
    {
      type: 'featured-link',
      props: {
        href: 'https://example.com/six-month-program',
        title: 'The six-month programme',
        detail: 'Twelve calls, a workbook and help between calls.',
        image: pic('coaching-2'),
        imageAlt: PICTURE_WORDS.coaching,
        ratio: 'wide',
      },
    },
    account('instagram'),
  ],
  grid: {
    desktop: [
      place(7, 0, 3, 6),
      place(0, 0, 7, 6),
      place(0, 6, 7, 3),
      place(7, 6, 3, 3),
      place(7, 9, 3, 3),
      place(0, 9, 7, 6),
      place(7, 12, 3, 3),
    ],
    tablet: [
      place(6, 0, 4, 5),
      place(0, 0, 6, 5),
      place(0, 5, 6, 3),
      place(6, 5, 4, 3),
      place(6, 8, 4, 3),
      place(0, 8, 6, 5),
      place(6, 11, 4, 2),
    ],
    phone: [
      place(0, 0, 10, 4),
      place(0, 4, 10, 4),
      place(0, 8, 10, 3),
      place(0, 11, 5, 3),
      place(5, 11, 5, 3),
      place(0, 14, 10, 5),
      place(0, 19, 10, 2),
    ],
  },
};

/*
 * 5. A mixed grid: a big picture beside the profile, small and wide tiles
 * under them, so each thing gets the room it deserves.
 */
const MIXED: Example = {
  slug: 'night-tram-sound',
  name: 'Night Tram Sound',
  tagline: 'Late-night synth sets, sample packs and the next show.',
  category: 'music',
  recipe: 'tiles',
  theme: 'neon-night',
  goals: ['reach', 'sell'],
  blocks: [
    profile(
      'music',
      'Night Tram Sound',
      'Late-night synth sets, sample packs and the next show.',
      'synth sets',
      { nameSize: 'xl', nameWeight: 'black', nameColor: 'accent' }
    ),
    picture('music', 'music-1'),
    tile('music', 'Next show', 'square', undefined, 'filled'),
    tile('music', 'Sample packs', 'square', 'music-2', 'soft'),
    account('youtube'),
    tile('music', 'Latest set', 'wide', 'music-3', 'filled'),
    words('Two-hour sets recorded live, a new one every full moon.'),
    tile('music', 'Mailing list', 'square', undefined, 'outline'),
  ],
  grid: {
    desktop: [
      place(0, 0, 4, 6),
      place(4, 0, 6, 6),
      place(0, 6, 2, 3),
      place(2, 6, 2, 3),
      place(4, 6, 6, 3),
      place(0, 9, 4, 3),
      place(4, 9, 3, 3),
      place(7, 9, 3, 3),
    ],
    tablet: [
      place(1, 0, 8, 4),
      place(0, 4, 10, 5),
      place(0, 9, 5, 3),
      place(5, 9, 5, 3),
      place(0, 12, 10, 2),
      place(0, 14, 5, 3),
      place(0, 17, 10, 2),
      place(5, 14, 5, 3),
    ],
    phone: [
      place(0, 0, 10, 4),
      place(0, 4, 10, 5),
      place(0, 9, 5, 3),
      place(5, 9, 5, 3),
      place(0, 12, 10, 2),
      place(0, 14, 5, 3),
      place(0, 17, 10, 2),
      place(5, 14, 5, 3),
    ],
  } satisfies ExampleGrid,
};

/**
 * The pages in columns, by the category each joins. They go after every
 * other example in their category, so no earlier example's address moves.
 */
export const COLUMN_EXAMPLES: Partial<Record<CategoryId, Example[]>> = {
  writers: [TWO_COLUMNS],
  food: [THREE_COLUMNS],
  art: [FIVE_ACROSS],
  coaching: [WIDE_AND_NARROW],
  music: [MIXED],
};
