import type { CategoryId, Example, ExampleBlock } from './types';

/*
 * Twelve more Christmas example pages (17 Dec 2026), to see how far the
 * sections go for the three Christmas ads: four creators selling a download,
 * four local shops and cafés with their holiday hours, and four pages for
 * someone you love. They sit beside the three in seasonal.ts and, like them,
 * go after their category's own pages, so no earlier address moves.
 *
 * Every page wears one of the two Christmas themes (themes.ts), half each,
 * and some sections add the faint stars pattern every block can carry. Only
 * sections the editor offers, with settings the blocks take: no booking, no
 * selling module, nothing that isn't live, and no page is called private.
 *
 * Everything here is made up, like every example: names, prices, quotes and
 * dates are examples, links go to example.com, and pictures are the
 * illustrations levuche.com serves.
 */

/** A made-up phone number in a range kept for fiction (NANP 555-01xx). */
export const PHONE = '+1 202 555 0143';

/** One of levuche.com's example illustrations. */
export const pic = (name: string) => `/examples/${name}.jpg`;

const EVE = 'christmas-eve';
const SNOW = 'snowfall';

/** The faint twinkling stars any section can carry. */
const STARS = {
  background: { type: 'pattern', pattern: 'stars', color: 'accent' },
} as const;

const ALT: Partial<Record<CategoryId, string>> = {
  food: 'A warm illustration of a dish',
  music: 'An illustration of a record and sound waves',
  art: 'An illustration of a frame and a brush',
  beauty: 'An illustration of make-up and a mirror',
  coaching: 'An illustration of books and a bright idea',
  digital: 'An illustration of a phone with cards',
  writers: 'An illustration of an open book and a microphone',
  local: 'An illustration of a little shop front',
  travel: 'An illustration of mountains and the sea',
};

const href = (path: string) => `https://example.com/${path}`;

function header(
  category: CategoryId,
  name: string,
  tagline: string,
  highlight: string,
  more: Record<string, unknown> = {}
): ExampleBlock {
  return {
    type: 'creator-header',
    props: {
      name,
      tagline,
      highlight,
      avatar: pic(`${category}-avatar`),
      avatarShape: 'circle',
      avatarRing: true,
      nameSize: 'xl',
      nameWeight: 'bold',
      nameColor: 'text',
      layout: 'stack',
      verified: false,
      tone: 'plain',
      ...more,
    },
  };
}

/** Questions and answers, the first one open. */
function faqs(items: [string, string][]): ExampleBlock {
  return {
    type: 'faq-list',
    props: {
      items: items.map(([question, answer], index) => ({
        question,
        answer,
        ...(index === 0 ? { open: true } : {}),
      })),
      exclusive: true,
    },
  };
}

/** A download, sold on the creator's own shop at example.com. */
function product(
  category: CategoryId,
  path: string,
  title: string,
  detail: string,
  picture: number,
  more: Record<string, unknown> = {}
): ExampleBlock {
  return {
    type: 'featured-link',
    props: {
      href: href(path),
      title,
      detail,
      image: pic(`${category}-${picture}`),
      imageAlt: ALT[category],
      ratio: 'video',
      ...more,
    },
  };
}

function links(
  items: [string, string?][],
  more: Record<string, unknown> = {}
): ExampleBlock {
  return {
    type: 'link-list',
    props: {
      links: items.map(([label, detail]) => ({
        label,
        href: href(label.toLowerCase().replace(/[^a-z0-9]+/g, '-')),
        ...(detail ? { detail } : {}),
      })),
      variant: 'row',
      look: 'text',
      tileStyle: 'soft',
      tone: 'plain',
      ...more,
    },
  };
}

function reviews(
  items: [string, string, string][],
  more: Record<string, unknown> = {}
): ExampleBlock {
  return {
    type: 'testimonials',
    props: {
      items: items.map(([quote, name, detail]) => ({
        quote,
        name,
        detail,
        rating: 5,
      })),
      itemLayout: 'grid',
      perPhone: 1,
      perTablet: 2,
      perComputer: 2,
      cardTone: 'filled',
      ...more,
    },
  };
}

/** Christmas Eve morning, in UTC, for every countdown here. */
const CHRISTMAS_EVE = '2026-12-24T08:00:00Z';

function countdown(title: string, doneContent: string): ExampleBlock {
  return {
    type: 'countdown',
    props: {
      to: CHRISTMAS_EVE,
      title,
      doneLabel: 'Merry Christmas',
      doneContent,
      showSeconds: false,
      ...STARS,
    },
  };
}

/** A shop's map with its holiday hours: the usual week, then the days that differ. */
function map(
  place: string,
  address: string,
  [lat, lng]: [number, number],
  usual: [string, string][],
  holiday: [string, string][],
  picture: string
): ExampleBlock {
  return {
    type: 'map-card',
    props: {
      place,
      address,
      lat,
      lng,
      image: pic(picture),
      hours: [...usual, ...holiday].map(([days, time]) => ({ days, time })),
    },
  };
}

function whatsapp(name: string, detail: string, message: string): ExampleBlock {
  return {
    type: 'message-card',
    props: {
      channel: 'whatsapp',
      to: PHONE,
      name,
      detail,
      message,
      showTarget: false,
    },
  };
}

/** A menu or a list of things for sale in the shop, made from Collection. */
function menu(
  title: string,
  detail: string,
  items: [string, string, string][]
): ExampleBlock {
  return {
    type: 'collection',
    props: {
      title,
      detail,
      itemLayout: 'stack',
      priceStyle: { shape: 'pill' },
      items: items.map(([itemTitle, itemDetail, value]) => ({
        title: itemTitle,
        detail: itemDetail,
        price: { value },
      })),
    },
  };
}

function pictures(
  category: CategoryId,
  order: number[],
  columns: 2 | 3 = 2
): ExampleBlock {
  return {
    type: 'image-grid',
    props: {
      images: order.map((n) => ({
        src: pic(`${category}-${n}`),
        alt: ALT[category],
      })),
      itemLayout: 'grid',
      perPhone: 2,
      perTablet: columns,
      perComputer: columns,
      ratio: 'square',
    },
  };
}

function words(text: string, more: Record<string, unknown> = {}): ExampleBlock {
  return { type: 'text-block', props: { text, ...more } };
}

function quote(text: string, name: string, detail: string): ExampleBlock {
  return {
    type: 'quote-block',
    props: { quote: text, name, detail, tone: 'muted' },
  };
}

function strip(items: string[]): ExampleBlock {
  return {
    type: 'text-strip',
    props: { items, separator: '✦', speed: 24, direction: 'start' },
  };
}

function heading(title: string, detail?: string): ExampleBlock {
  return {
    type: 'section-heading',
    props: {
      title,
      ...(detail ? { detail } : {}),
      titleCase: 'normal',
      tone: 'plain',
    },
  };
}

function video(title: string, poster: string, caption: string): ExampleBlock {
  return {
    type: 'video-tile',
    props: {
      src: href(
        `videos/${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.mp4`
      ),
      title,
      poster: pic(poster),
      caption,
    },
  };
}

function song(title: string, detail: string, image: string): ExampleBlock {
  return {
    type: 'audio-player',
    props: {
      src: href(`audio/${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.mp3`),
      title,
      detail,
      image: pic(image),
    },
  };
}

const page = (
  example: Omit<Example, 'goals' | 'tagline'> & { goals?: Example['goals'] }
): Example => {
  const head = example.blocks[0].props;
  return {
    goals: ['sell', 'trust'],
    ...example,
    tagline: String(head.tagline),
  };
};

/* Creators selling a download */

const JUMPER = page({
  slug: 'fireside-knits',
  name: 'Fireside Knits',
  category: 'art',
  recipe: 'shop',
  theme: SNOW,
  blocks: [
    header(
      'art',
      'Fireside Knits',
      'Cosy patterns to knit by the fire, made for beginners.',
      'by the fire',
      { badge: 'New: The Snowflake Jumper pattern' }
    ),
    product(
      'art',
      'snowflake-jumper-pattern',
      'The Snowflake Jumper pattern',
      'A 24-page PDF with charts, sizes from child to adult XXL, and a video for each tricky step. Download it right after you pay.',
      2,
      STARS
    ),
    pictures('art', [1, 3, 4], 3),
    reviews([
      [
        'My first jumper with a pattern in it, and it fits.',
        'Meera',
        'Knitted it for her dad',
      ],
      [
        'The charts are big and clear on a phone. I knit on the train.',
        'Jonas',
        'Beginner knitter',
      ],
    ]),
    links([
      ['Free hat pattern', 'Try my style before you buy'],
      ['Yarn I use'],
      ['Knit-along videos'],
    ]),
    faqs([
      [
        'Can I finish it by Christmas?',
        'Most knitters finish in two to three weeks. The hat pattern takes a weekend.',
      ],
      [
        'Is anything posted?',
        'No. It’s a PDF you download, so nothing is posted.',
      ],
      [
        'Which sizes are in it?',
        'Ten sizes, from age 2 to adult XXL, with chest measurements for each.',
      ],
    ]),
  ],
});

const PRESETS = page({
  slug: 'pine-and-pixel',
  name: 'Pine & Pixel',
  category: 'digital',
  recipe: 'shop',
  theme: EVE,
  blocks: [
    header(
      'digital',
      'Pine & Pixel',
      'Warm, glowing Christmas photo presets for your phone.',
      'glowing',
      { layout: 'row', nameWeight: 'black', verified: true }
    ),
    strip(['Twinkle lights', 'Candle glow', 'Snowy mornings', 'Fireside']),
    product(
      'digital',
      'christmas-glow-presets',
      'Christmas Glow presets',
      'Twelve presets for the free Lightroom app, with a short guide to using them. Download them right after you pay.',
      1,
      { ratio: 'wide' }
    ),
    {
      type: 'image-carousel',
      props: {
        title: 'Before and after',
        slides: [1, 2, 3, 4].map((n) => ({
          src: pic(`digital-${n}`),
          alt: ALT.digital,
          caption: [
            'Candle glow',
            'Twinkle lights',
            'Snowy morning',
            'Fireside',
          ][n - 1],
        })),
        ratio: 'square',
        showDots: true,
        loop: true,
      },
    },
    reviews(
      [
        [
          'Our tree photos finally look like it felt in the room.',
          'Ana',
          'Uses them on her phone',
        ],
        ['One tap and my whole feed matched.', 'Kofi', 'Small shop owner'],
      ],
      { cardTone: 'outline' }
    ),
    faqs([
      [
        'Do I need a paid app?',
        'No. They work in the free Lightroom app on a phone or a computer.',
      ],
      [
        'How do I get them?',
        'Right after you pay you can download a file with the presets and the guide.',
      ],
    ]),
  ],
});

const PLANNER = page({
  slug: 'calm-christmas-planner',
  name: 'Calm Christmas Planner',
  category: 'coaching',
  recipe: 'shop',
  theme: SNOW,
  blocks: [
    header(
      'coaching',
      'Calm Christmas Planner',
      'Plan gifts, food and guests on one page, and enjoy the day.',
      'enjoy the day',
      { avatarShape: 'rounded', nameColor: 'accent' }
    ),
    countdown(
      'Christmas Eve is in',
      'Merry Christmas. The planner works for next year too.'
    ),
    product(
      'coaching',
      'calm-christmas-planner',
      'The Calm Christmas Planner',
      'A printable PDF: a gift list, a food plan, a guest list and a week-by-week checklist. Print it at home or fill it in on a tablet.',
      3
    ),
    words(
      'I made this planner after a Christmas I spent mostly in the kitchen. Now everything goes on paper in early December, and the week itself is calm.\n\nIt’s the same plan I use with my coaching clients, set out so you can do it on your own.'
    ),
    reviews(
      [
        [
          'I knew what I was cooking and who was coming a week ahead. A first.',
          'Ruth',
          'Hosted twelve people',
        ],
        [
          'The gift list alone saved me money this year.',
          'Dev',
          'Prints it every year',
        ],
      ],
      { perTablet: 1, perComputer: 1 }
    ),
    faqs([
      [
        'Is it printed and posted?',
        'No. It’s a PDF you download and print at home, as many times as you like.',
      ],
      [
        'Can I fill it in on a tablet?',
        'Yes. The pages work in any app that lets you write on a PDF.',
      ],
    ]),
  ],
});

const CAROLS = page({
  slug: 'candlelight-carols',
  name: 'Candlelight Carols',
  category: 'music',
  recipe: 'video',
  theme: EVE,
  blocks: [
    header(
      'music',
      'Candlelight Carols',
      'Easy piano arrangements of ten carols, to play on Christmas Eve.',
      'Christmas Eve',
      { nameWeight: 'black' }
    ),
    {
      type: 'youtube-video',
      props: {
        video: 'https://www.youtube.com/watch?v=M7lc1UVf-VE',
        title: 'Silent night, from the book',
        poster: pic('music-1'),
      },
    },
    product(
      'music',
      'candlelight-carols-book',
      'The Candlelight Carols book',
      'Ten carols for piano, each in an easy and a fuller version, with chord names for singers. A PDF you download right after you pay.',
      2,
      { tone: 'accent' }
    ),
    links(
      [
        ['Free: Away in a manger', 'One carol from the book'],
        ['Play-along videos'],
        ['Lessons by email'],
      ],
      { tileStyle: 'outline' }
    ),
    quote(
      'We played the whole book round the piano, and Grandad sang every one.',
      'Lena',
      'Bought it last Christmas'
    ),
    faqs([
      [
        'How hard is it?',
        'The easy versions suit someone in their first year. The fuller ones suit three years or more.',
      ],
      [
        'Can I print it?',
        'Yes. Print it as often as you like for your own family.',
      ],
    ]),
  ],
});

/* Local shops and cafés with their Christmas hours */

const FLORIST = page({
  slug: 'evergreen-flower-shop',
  name: 'Evergreen Flower Shop',
  category: 'local',
  recipe: 'local',
  theme: SNOW,
  goals: ['reach', 'sell'],
  blocks: [
    header(
      'local',
      'Evergreen Flower Shop',
      'Wreaths, winter flowers and our Christmas hours.',
      'Christmas hours',
      { layout: 'row', nameSize: 'lg' }
    ),
    map(
      'Evergreen Flower Shop',
      '22 Mill Lane\nBengaluru',
      [12.9716, 77.5946],
      [['Mon to Sat', '9 am to 7 pm']],
      [
        ['Sundays in December', '10 am to 4 pm'],
        ['24 Dec', '8 am to 3 pm'],
        ['25 Dec', 'Closed'],
      ],
      'local-1'
    ),
    menu('Christmas wreaths and flowers', 'Made in the shop each morning.', [
      ['Classic pine wreath', 'Pine, cones and a red ribbon', '$35'],
      ['Winter white bouquet', 'Roses, eucalyptus and berries', '$28'],
      ['Table centrepiece', 'With a candle, for the Christmas table', '$40'],
      ['Mistletoe bunch', 'Tied with twine', '$8'],
    ]),
    pictures('local', [3, 1, 4, 2]),
    whatsapp(
      'Evergreen Flower Shop',
      'Want a wreath kept for you? Message us on WhatsApp.',
      'Hi Evergreen, could you keep a wreath for me?'
    ),
    faqs([
      [
        'Do you deliver?',
        'We don’t deliver. Message us and we’ll keep your order at the shop until you collect it.',
      ],
      [
        'How long does a wreath last?',
        'Three to four weeks outside, a little less indoors near a heater.',
      ],
    ]),
  ],
});

const BAKERY = page({
  slug: 'little-lantern-bakery',
  name: 'Little Lantern Bakery',
  category: 'food',
  recipe: 'local',
  theme: EVE,
  goals: ['reach', 'sell'],
  blocks: [
    header(
      'food',
      'Little Lantern Bakery',
      'Christmas cakes baked to order, and our holiday hours.',
      'baked to order',
      { avatarShape: 'rounded' }
    ),
    countdown(
      'Last cake orders close in',
      'Merry Christmas from all of us. See you on 27 December.'
    ),
    menu(
      'Christmas cakes',
      'Order by 20 December, collect 23 or 24 December.',
      [
        ['Rich fruit cake', 'Soaked for six weeks, with marzipan', '$32'],
        ['Chocolate yule log', 'With chestnut cream', '$26'],
        ['Plum cake', 'The Kerala way, with cashews', '$18'],
        ['Gingerbread house kit', 'Bake it, build it, ice it', '$22'],
      ]
    ),
    map(
      'Little Lantern Bakery',
      '3 Church Street\nKochi',
      [9.9312, 76.2673],
      [['Tue to Sun', '7 am to 7 pm']],
      [
        ['24 Dec', '7 am to 4 pm'],
        ['25 to 26 Dec', 'Closed'],
        ['Mondays', 'Closed'],
      ],
      'food-3'
    ),
    pictures('food', [1, 2, 3, 4, 2, 1], 3),
    whatsapp(
      'Little Lantern Bakery',
      'Order a Christmas cake on WhatsApp.',
      'Hi Little Lantern, I’d like to order a Christmas cake'
    ),
    faqs([
      [
        'Can I order on the day?',
        'Cakes need to be ordered by 20 December. Plum cake and loaves are on the counter every day until we sell out.',
      ],
      [
        'Are any cakes egg-free?',
        'Yes. The plum cake comes egg-free if you ask when you order.',
      ],
    ]),
  ],
});

const BOOKSHOP = page({
  slug: 'juniper-books',
  name: 'Juniper Books',
  category: 'local',
  recipe: 'local',
  theme: EVE,
  goals: ['reach', 'trust'],
  blocks: [
    header(
      'local',
      'Juniper Books',
      'A small bookshop, open late every Thursday in December.',
      'open late',
      { nameWeight: 'black', layout: 'row' }
    ),
    strip(['Open till 9 pm on Thursdays', 'Free gift wrapping', 'Book tokens']),
    {
      type: 'timeline',
      props: {
        title: 'Christmas at the shop',
        items: [
          {
            date: '18 Dec',
            dateTime: '2026-12-18',
            title: 'Story time for children',
            detail: '11 am, with hot chocolate',
          },
          {
            date: '19 Dec',
            dateTime: '2026-12-19',
            title: 'Late opening',
            detail: 'Until 9 pm, with mince pies',
          },
          {
            date: '24 Dec',
            dateTime: '2026-12-24',
            title: 'Last-minute gifts',
            detail: 'Open until 2 pm',
          },
        ],
        ...STARS,
      },
    },
    menu('Our picks to give', 'Wrapped for free while you wait.', [
      ['A winter novel', 'Our most loved this year', '$16'],
      ['Cookbook of the year', 'For the one who hosts', '$28'],
      ['Picture book', 'For ages 3 to 6', '$12'],
    ]),
    map(
      'Juniper Books',
      '9 Market Square\nMysuru',
      [12.2958, 76.6394],
      [
        ['Mon to Wed, Fri, Sat', '10 am to 6 pm'],
        ['Thursdays in December', '10 am to 9 pm'],
      ],
      [
        ['24 Dec', '10 am to 2 pm'],
        ['25 to 26 Dec', 'Closed'],
      ],
      'local-4'
    ),
    whatsapp(
      'Juniper Books',
      'Looking for a book? Ask us on WhatsApp and we’ll keep it for you.',
      'Hi Juniper Books, do you have'
    ),
  ],
});

const SALON = page({
  slug: 'holly-and-hue',
  name: 'Holly & Hue',
  category: 'beauty',
  recipe: 'local',
  theme: SNOW,
  goals: ['reach', 'sell'],
  blocks: [
    header(
      'beauty',
      'Holly & Hue',
      'Party hair and nails for the Christmas season.',
      'Christmas season',
      { nameColor: 'accent', avatarShape: 'rounded' }
    ),
    menu('Christmas party menu', 'Walk in or message us to ask for a time.', [
      ['Party blow-dry', 'Waves or a sleek finish', '$30'],
      ['Festive nails', 'Gloss, glitter or a tiny snowflake', '$25'],
      ['Updo', 'For parties and dinners', '$45'],
    ]),
    pictures('beauty', [1, 2, 3, 4]),
    map(
      'Holly & Hue',
      '14 Park Road\nChennai',
      [13.0827, 80.2707],
      [['Tue to Sat', '10 am to 8 pm']],
      [
        ['Sun 21 Dec', '11 am to 5 pm'],
        ['24 Dec', '9 am to 3 pm'],
        ['25 Dec to 1 Jan', 'Closed'],
      ],
      'beauty-2'
    ),
    reviews(
      [
        [
          'Walked in on a Friday and left party-ready in an hour.',
          'Sara',
          'Came for an updo',
        ],
        ['The snowflake nails got so many compliments.', 'Nila', 'Regular'],
      ],
      { cardTone: 'outline' }
    ),
    whatsapp(
      'Holly & Hue',
      'Ask for a time on WhatsApp.',
      'Hi Holly & Hue, do you have a time for'
    ),
  ],
});

/* Pages for someone you love */

const GRANDMA = page({
  slug: 'merry-christmas-grandma',
  name: 'Merry Christmas, Grandma',
  category: 'writers',
  recipe: 'story',
  theme: SNOW,
  goals: ['trust', 'links'],
  blocks: [
    header(
      'writers',
      'Merry Christmas, Grandma',
      'From all eight of your grandchildren, with love.',
      'with love'
    ),
    {
      type: 'site-image',
      props: {
        src: pic('writers-2'),
        alt: ALT.writers,
        caption: 'Your kitchen, where every Christmas starts',
        ratio: 'video',
      },
    },
    words(
      'Dear Grandma,\n\nWe couldn’t all be there this year, so we made you this page instead. Every one of us wrote a line, and the little ones drew the pictures.\n\nThank you for the stories, the sweets you hide in the blue tin, and for always saving us the corner piece.\n\nWe’ll call on Christmas morning. Turn the sound up.\n\nAll our love,\nPriya, Arjun, Mia, Leo, Tara, Sam, Nikhil and baby Rose'
    ),
    video(
      'We sing for you',
      'writers-1',
      'Recorded on eight phones, December 2026'
    ),
    pictures('writers', [3, 4, 1, 2]),
    quote(
      'There’s always room for one more at the table.',
      'Grandma',
      'Every Christmas'
    ),
  ],
});

const FIRST_CHRISTMAS = page({
  slug: 'our-first-christmas',
  name: 'Our first Christmas',
  category: 'travel',
  recipe: 'story',
  theme: EVE,
  goals: ['trust', 'links'],
  blocks: [
    header(
      'travel',
      'Our first Christmas',
      'A year of us, one song and a promise for the next.',
      'one song',
      { nameColor: 'accent' }
    ),
    {
      type: 'timeline',
      props: {
        title: 'Our year',
        items: [
          {
            date: 'February',
            dateTime: '2026-02',
            title: 'The rainy bus stop',
            detail: 'Where you lent me your umbrella',
          },
          {
            date: 'June',
            dateTime: '2026-06',
            title: 'The hills',
            detail: 'Our first trip, and the wrong turn',
          },
          {
            date: 'October',
            dateTime: '2026-10',
            title: 'Our flat',
            detail: 'Two keys on one ring',
          },
          {
            date: 'December',
            dateTime: '2026-12',
            title: 'Our first tree',
            detail: 'Slightly crooked, perfectly ours',
          },
        ],
      },
    },
    song('Our song', 'The one from the bus stop', 'travel-3'),
    words(
      'Jo,\n\nA year ago I didn’t know your name. Now I can’t picture Christmas without you.\n\nThis page is everything I wanted to say and kept forgetting to: thank you for the umbrella, the patience and the terrible jokes.\n\nMerry Christmas. Here’s to every one after this.\n\nLove,\nKai',
      STARS
    ),
    {
      type: 'tile-gallery',
      props: {
        items: [
          {
            src: pic('travel-4'),
            alt: ALT.travel,
            span: '2x2',
            caption: 'Our first tree',
          },
          { src: pic('travel-1'), alt: ALT.travel, caption: 'The hills' },
          { src: pic('travel-2'), alt: ALT.travel, caption: 'Moving day' },
        ],
      },
    },
  ],
});

const MUM = page({
  slug: 'for-mum-from-all-of-us',
  name: 'For Mum, from all of us',
  category: 'music',
  recipe: 'story',
  theme: SNOW,
  goals: ['trust', 'links'],
  blocks: [
    header(
      'music',
      'For Mum, from all of us',
      'The carol you taught us, played back to you.',
      'played back to you',
      { layout: 'row' }
    ),
    video('Your carol', 'music-3', 'The three of us, one piano, one take'),
    words(
      'Mum,\n\nYou taught us this carol on the old piano when we were too small to reach the pedals. This year we learned it again, together, so you could hear it from us for once.\n\nThank you for every early school run, every packed lunch and every “one more try”.\n\nMerry Christmas. We love you.\n\nAnya, Rohan and Isha'
    ),
    pictures('music', [2, 4, 1], 3),
    links(
      [['Our family photo album'], ['The carol, with words to sing along']],
      { tileStyle: 'outline' }
    ),
  ],
});

const FRIEND = page({
  slug: 'twelve-days-of-maya',
  name: 'Twelve days of Maya',
  category: 'travel',
  recipe: 'story',
  theme: EVE,
  goals: ['trust', 'links'],
  blocks: [
    header(
      'travel',
      'Twelve days of Maya',
      'Twelve reasons you’re the best friend, one for each day of Christmas.',
      'best friend',
      { nameWeight: 'black' }
    ),
    strip([
      'Merry Christmas, Maya',
      'Best friend since 2014',
      'Twelve reasons',
    ]),
    heading('Twelve reasons', 'Shortened, because there are many more.'),
    words(
      '1. You answer at 2 am.\n2. You remember every birthday, even mine.\n3. The road trip with the flat tyre.\n4. Your terrible singing, loudly.\n5. You came to the hospital with snacks.\n6. You tell me the truth about haircuts.\n7. You still have my book. Keep it.\n8. The cake that collapsed and we ate anyway.\n9. You make every plan happen.\n10. You laugh at my jokes, mostly.\n11. You moved cities and nothing changed.\n12. You’re you.',
      { tone: 'surface', ...STARS }
    ),
    {
      type: 'tile-gallery',
      props: {
        title: 'Us, over the years',
        items: [
          { src: pic('travel-2'), alt: ALT.travel, caption: '2014' },
          {
            src: pic('travel-1'),
            alt: ALT.travel,
            span: '2x1',
            caption: 'The road trip',
          },
          { src: pic('travel-3'), alt: ALT.travel, caption: 'Your new city' },
        ],
      },
    },
    song('Our road trip song', 'Turn it up', 'travel-4'),
    quote('Snacks first, plans later.', 'Maya', 'Every trip, ever'),
  ],
});

/** The twelve pages, by the category each joins. */
export const CHRISTMAS_EXAMPLES: Partial<Record<CategoryId, Example[]>> = {
  art: [JUMPER],
  digital: [PRESETS],
  coaching: [PLANNER],
  music: [CAROLS, MUM],
  local: [FLORIST, BOOKSHOP],
  food: [BAKERY],
  beauty: [SALON],
  writers: [GRANDMA],
  travel: [FIRST_CHRISTMAS, FRIEND],
};
