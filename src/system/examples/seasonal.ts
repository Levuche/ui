import { CHRISTMAS_EXAMPLES, PHONE, pic } from './christmas';
import type { CategoryId, Example } from './types';

/*
 * Christmas example pages (17 Dec 2026), made by hand rather than from a
 * layout: a café with its holiday hours and a menu made from Collection, a
 * cook selling a Christmas baking guide as a download, and a page for
 * someone you love. Each goes after its category's own pages, so no earlier
 * example's address, layout or theme moves. Only sections the editor
 * offers, with settings the blocks take; no booking, and nothing that isn't
 * live.
 *
 * This is the one copy: levuche.com reads these from the package
 * (SEASONAL_EXAMPLES) instead of keeping its own, and the app copies them
 * with "Make a page like this".
 *
 * Everything here is made up, like every example: names, prices, quotes and
 * dates are examples, links go to example.com, and pictures are the
 * illustrations levuche.com serves.
 */

const CAFE: Example = {
  slug: 'hollyberry-cafe',
  name: 'Hollyberry Café',
  tagline: 'Christmas bakes, warm drinks and our holiday hours.',
  category: 'local',
  recipe: 'local',
  theme: 'christmas-eve',
  goals: ['reach', 'sell'],
  blocks: [
    {
      type: 'creator-header',
      props: {
        name: 'Hollyberry Café',
        tagline: 'Christmas bakes, warm drinks and our holiday hours.',
        highlight: 'holiday hours',
        avatar: pic('local-avatar'),
        avatarShape: 'circle',
        avatarRing: true,
        nameSize: 'lg',
        nameWeight: 'bold',
        nameColor: 'text',
        layout: 'row',
        verified: false,
        tone: 'plain',
      },
    },
    {
      type: 'map-card',
      props: {
        place: 'Hollyberry Café',
        address: '5 High Street\nPune',
        lat: 18.5204,
        lng: 73.8567,
        image: pic('local-2'),
        hours: [
          { days: 'Mon to Sat', time: '8 am to 6 pm' },
          { days: '24 Dec', time: '8 am to 2 pm' },
          { days: '25 to 26 Dec', time: 'Closed' },
          { days: '31 Dec', time: '8 am to 3 pm' },
          { days: '1 Jan', time: 'Closed' },
        ],
      },
    },
    {
      type: 'collection',
      props: {
        title: 'Christmas menu',
        detail: 'Baked every morning until 24 December.',
        itemLayout: 'stack',
        priceStyle: { shape: 'pill' },
        items: [
          {
            title: 'Mince pie',
            detail: 'Butter pastry and spiced fruit',
            price: { value: '$3.50' },
          },
          {
            title: 'Stollen slice',
            detail: 'With a marzipan centre',
            price: { value: '$4.00' },
          },
          {
            title: 'Gingerbread latte',
            detail: 'Espresso, ginger syrup and steamed milk',
            price: { value: '$4.80' },
          },
          {
            title: 'Hot chocolate',
            detail: 'With oat or dairy milk',
            price: { value: '$4.20' },
          },
          {
            title: 'Christmas box of six',
            detail: 'Any six bakes, boxed to take home',
            price: { value: '$18.00' },
          },
        ],
      },
    },
    {
      type: 'image-grid',
      props: {
        images: ['local-1', 'local-3', 'local-4', 'local-2'].map((name) => ({
          src: pic(name),
          alt: 'An illustration of a little shop front',
        })),
        itemLayout: 'grid',
        perPhone: 2,
        perTablet: 2,
        perComputer: 2,
        ratio: 'square',
      },
    },
    {
      type: 'message-card',
      props: {
        channel: 'whatsapp',
        to: PHONE,
        name: 'Hollyberry Café',
        detail: 'Ordering a Christmas box? Message us on WhatsApp.',
        message: 'Hi Hollyberry Café, I’d like to order',
        showTarget: false,
      },
    },
    {
      type: 'faq-list',
      props: {
        items: [
          {
            question: 'Are you open on Christmas Day?',
            open: true,
            answer:
              'No. We close on 25 and 26 December and open again on 27 December at 8 am.',
          },
          {
            question: 'Can I order a Christmas box ahead?',
            answer:
              'Yes. Send us a WhatsApp message by 22 December and collect your box on 23 or 24 December.',
          },
          {
            question: 'Can I sit in?',
            answer:
              'Yes. We have twelve seats inside and four outside. We don’t take table reservations.',
          },
        ],
        exclusive: true,
      },
    },
  ],
};

const GUIDE: Example = {
  slug: 'clove-and-crumb-kitchen',
  name: 'Clove & Crumb Kitchen',
  tagline: 'Christmas baking, step by step, from my kitchen to yours.',
  category: 'food',
  recipe: 'shop',
  theme: 'snowfall',
  goals: ['sell', 'trust'],
  blocks: [
    {
      type: 'creator-header',
      props: {
        name: 'Clove & Crumb Kitchen',
        tagline: 'Christmas baking, step by step, from my kitchen to yours.',
        highlight: 'step by step',
        avatar: pic('food-avatar'),
        avatarShape: 'rounded',
        avatarRing: false,
        nameSize: 'xl',
        nameWeight: 'black',
        nameColor: 'text',
        layout: 'stack',
        verified: true,
        badge: 'New: The Christmas Baking Guide',
        tone: 'plain',
      },
    },
    {
      type: 'featured-link',
      props: {
        href: 'https://example.com/christmas-baking-guide',
        title: 'The Christmas Baking Guide',
        detail:
          '30 recipes, a baking plan for the week before Christmas and gift labels to print. A PDF you download right after you pay.',
        image: pic('food-2'),
        imageAlt: 'A warm illustration of a dish',
        ratio: 'video',
      },
    },
    {
      type: 'link-list',
      props: {
        links: [
          {
            label: 'Free gingerbread recipe',
            href: 'https://example.com/free-gingerbread-recipe',
            detail: 'Try one before you buy',
          },
          {
            label: 'My Christmas baking videos',
            href: 'https://example.com/christmas-baking-videos',
          },
          {
            label: 'Recipes by email',
            href: 'https://example.com/recipes-by-email',
          },
        ],
        variant: 'row',
        look: 'text',
        tileStyle: 'soft',
        tone: 'plain',
      },
    },
    {
      type: 'testimonials',
      props: {
        items: [
          {
            quote:
              'The baking plan saved my Christmas Eve. Everything was done by lunch.',
            name: 'Priya',
            detail: 'Bought the guide last year',
            rating: 5,
          },
          {
            quote:
              'Clear steps and real photos. My first stollen actually worked.',
            name: 'Tom',
            detail: 'Home baker',
            rating: 5,
          },
        ],
        itemLayout: 'grid',
        perPhone: 1,
        perTablet: 2,
        perComputer: 2,
        cardTone: 'filled',
      },
    },
    {
      type: 'faq-list',
      props: {
        items: [
          {
            question: 'How do I get the guide?',
            open: true,
            answer:
              'Right after you pay, you can download it. It’s a PDF that works on a phone, a tablet or a computer.',
          },
          {
            question: 'Is it a printed book?',
            answer: 'No. It’s a digital download, so nothing is posted.',
          },
          {
            question: 'Can I give it as a gift?',
            answer:
              'Send it to the person you’re buying for, or print the gift labels and bake for them.',
          },
        ],
        exclusive: true,
      },
    },
  ],
};

const LOVED_ONE: Example = {
  slug: 'for-sam-with-love',
  name: 'For Sam, with love',
  tagline: 'A year of trips, one song and a message for you.',
  category: 'travel',
  recipe: 'story',
  theme: 'christmas-eve',
  goals: ['trust', 'links'],
  blocks: [
    {
      type: 'creator-header',
      props: {
        name: 'For Sam, with love',
        tagline: 'A year of trips, one song and a message for you.',
        highlight: 'for you',
        avatar: pic('travel-avatar'),
        avatarShape: 'circle',
        avatarRing: true,
        nameSize: 'xl',
        nameWeight: 'bold',
        nameColor: 'accent',
        layout: 'stack',
        verified: false,
        tone: 'plain',
      },
    },
    {
      type: 'tile-gallery',
      props: {
        title: 'Our year',
        items: [
          {
            src: pic('travel-1'),
            alt: 'An illustration of mountains and the sea',
            span: '2x2',
            caption: 'The coast in March',
          },
          {
            src: pic('travel-2'),
            alt: 'An illustration of mountains and the sea',
            caption: 'The night train',
          },
          {
            src: pic('travel-3'),
            alt: 'An illustration of mountains and the sea',
            caption: 'Our first long hike',
          },
          {
            src: pic('travel-4'),
            alt: 'An illustration of mountains and the sea',
            span: '2x1',
            caption: 'Home for Christmas',
          },
        ],
      },
    },
    {
      type: 'text-block',
      props: {
        text: 'Sam,\n\nThis year we said yes to everything: the early train, the wrong turn that found the best café, the hill you said we’d never climb.\n\nI wanted one place to keep it all, so here it is. Our pictures, our song and a short video I made while you weren’t looking.\n\nThank you for every mile. Here’s to next year.\n\nMerry Christmas. All my love,\nAlex',
      },
    },
    {
      type: 'audio-player',
      props: {
        src: 'https://example.com/audio/our-song.mp3',
        title: 'Our song',
        detail: 'The one from the ferry',
        image: pic('travel-2'),
      },
    },
    {
      type: 'video-tile',
      props: {
        src: 'https://example.com/videos/our-year.mp4',
        title: 'Our year in two minutes',
        poster: pic('travel-1'),
        caption: 'Made in secret, December 2026',
      },
    },
    {
      type: 'quote-block',
      props: {
        quote: 'Let’s take the slow way home.',
        name: 'Sam',
        detail: 'On the ferry, in May',
        tone: 'muted',
      },
    },
    {
      type: 'link-list',
      props: {
        links: [
          {
            label: 'All our photos',
            href: 'https://example.com/our-photos',
          },
          {
            label: 'Our playlist',
            href: 'https://example.com/our-playlist',
          },
        ],
        variant: 'row',
        look: 'text',
        tileStyle: 'outline',
        tone: 'plain',
      },
    },
  ],
};

const FIRST_THREE: Partial<Record<CategoryId, Example[]>> = {
  food: [GUIDE],
  local: [CAFE],
  travel: [LOVED_ONE],
};

/**
 * The Christmas pages, by the category each joins: these three first, then
 * the twelve in christmas.ts.
 */
export const SEASONAL_EXAMPLES: Partial<Record<CategoryId, Example[]>> =
  Object.fromEntries(
    [
      ...new Set([
        ...Object.keys(FIRST_THREE),
        ...Object.keys(CHRISTMAS_EXAMPLES),
      ]),
    ].map((category) => [
      category,
      [
        ...(FIRST_THREE[category as CategoryId] ?? []),
        ...(CHRISTMAS_EXAMPLES[category as CategoryId] ?? []),
      ],
    ])
  );
