/*
 * The example pages: whole creator pages made from the editor's sections,
 * each in a brand theme, to show what a Levuche page can look like. They're
 * shown on levuche.com/examples, and a creator can start a page from one in
 * the app (exampleStarter). Everything here is made up: names, offers and
 * quotes are examples, links go to example.com, and pictures are named
 * /examples/<name>.jpg, illustrations levuche.com serves (see
 * examplePictures to serve them from elsewhere).
 */

/** What an example page helps a creator do, as levuche.com's filters name it. */
export const EXAMPLE_GOALS = [
  'grow',
  'sell',
  'show',
  'trust',
  'reach',
  'links',
] as const;
export type ExampleGoal = (typeof EXAMPLE_GOALS)[number];

export type CategoryId =
  | 'food'
  | 'fitness'
  | 'music'
  | 'art'
  | 'beauty'
  | 'coaching'
  | 'digital'
  | 'writers'
  | 'local'
  | 'travel';

export type RecipeId =
  | 'hub'
  | 'shop'
  | 'book'
  | 'portfolio'
  | 'video'
  | 'story'
  | 'club'
  | 'local'
  | 'tiles';

/** One section of an example page: a block id and its settings. */
export type ExampleBlock = { type: string; props: Record<string, unknown> };

/** Where a section sits on the 10-column grid: columns and rows from 0. */
export type ExamplePlace = { x: number; y: number; w: number; h: number };

/**
 * A page of tiles: where each of the example's sections sits on a phone, a
 * tablet and a computer, in the order of its `blocks`, on even rows.
 */
export type ExampleGrid = Record<
  'phone' | 'tablet' | 'desktop',
  ExamplePlace[]
>;

export type Social =
  | 'instagram'
  | 'youtube'
  | 'tiktok'
  | 'spotify'
  | 'soundcloud'
  | 'pinterest'
  | 'twitch'
  | 'website'
  | 'email';

type Titled = { title: string; detail: string };

/** What a category's pages are made of: its words, offers and pictures. */
export type CategoryContent = {
  id: CategoryId;
  /** The category's name, as filters and headings show it. */
  title: string;
  /** Who its pages are for, in the plural ("food creators"). */
  people: string;
  /** One line under the category's heading. */
  summary: string;
  /** A longer paragraph for the category's page. */
  intro: string;
  /** The layouts its pages use, in turn. */
  recipes: RecipeId[];
  /** The themes its pages use, in turn. */
  themes: string[];
  /** Each made-up brand: name, tagline and the words to highlight. */
  brands: [name: string, tagline: string, highlight: string][];
  socials: Social[];
  links: { label: string; detail?: string }[];
  products: Titled[];
  bookings: (Titled & { duration: string; price: string })[];
  memberships: {
    title: string;
    price: string;
    period: string;
    perks: string[];
  }[];
  testimonials: { quote: string; name: string; detail: string }[];
  faqs: { question: string; answer: string }[];
  quotes: { quote: string; name: string; detail: string }[];
  /** Short About texts, in the editor's Markdown. */
  about: string[];
  headings: Titled[];
  videos: string[];
  /** A place for pages with a map. */
  place?: { place: string; address: string; lat: number; lng: number };
  message: string;
  /** Picture names in public/examples, without .jpg. */
  pictures: string[];
};

export type Example = {
  /** Its address under /examples/<category>/. */
  slug: string;
  name: string;
  tagline: string;
  category: CategoryId;
  recipe: RecipeId;
  theme: string;
  goals: ExampleGoal[];
  /** Set on a page of tiles; without it the sections go one under another. */
  grid?: ExampleGrid;
  blocks: ExampleBlock[];
};
