import { FOOD, FITNESS, MUSIC, ART, BEAUTY } from './content-a';
import { COACHING, DIGITAL, WRITERS, LOCAL, TRAVEL } from './content-b';
import { RECIPES } from './layouts';
import { COLUMN_EXAMPLES } from './columns';
import { SEASONAL_EXAMPLES } from './seasonal';
import { themeById } from './themes';
import { TILE_BRANDS } from './tiles';
import type { CategoryContent, CategoryId, Example } from './types';

/*
 * The example pages: 10 categories of 20 made-up brands, each a page layout
 * (layouts.ts) in a brand theme (themes.ts), built the same way every time
 * so each example keeps its address (levuche.com/examples/<category>/<slug>).
 */

export const CATEGORIES: CategoryContent[] = [
  FOOD,
  FITNESS,
  MUSIC,
  ART,
  BEAUTY,
  COACHING,
  DIGITAL,
  WRITERS,
  LOCAL,
  TRAVEL,
];

export const slugify = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’']/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/**
 * The theme for the brand at `index`: the category's themes in turn, moved
 * on by one each time the layouts come round again, so no two brands in a
 * category share both layout and theme.
 */
function themeFor(category: CategoryContent, index: number) {
  const round = Math.floor(index / category.recipes.length);
  return category.themes[(index + round) % category.themes.length];
}

/**
 * A renamed brand keeps the address it had, so its page, its share picture
 * and the links people saved still work (website#455).
 */
const KEPT_SLUGS: Record<string, string> = {
  'Hearthwood Loaves': 'crumb-and-ember',
  'Slow Jar Ferments': 'pickle-lantern',
};
const slugOf = (name: string) => KEPT_SLUGS[name] ?? slugify(name);

function build(category: CategoryContent): Example[] {
  return category.brands.map(([name, tagline, highlight], index) => {
    const recipe = RECIPES[category.recipes[index % category.recipes.length]];
    return {
      slug: slugOf(name),
      name,
      tagline,
      category: category.id,
      recipe: recipe.id,
      theme: themeFor(category, index),
      goals: recipe.goals,
      blocks: recipe.build({
        content: category,
        index,
        name,
        tagline,
        highlight,
      }),
    };
  });
}

/**
 * The pages of tiles: two more brands in each category, after its 20, so
 * no earlier example's address, layout or theme moves. Their themes are
 * taken from the middle of the category's list, a different one each.
 */
function buildTiles(category: CategoryContent): Example[] {
  const recipe = RECIPES.tiles;
  return TILE_BRANDS[category.id].map(([name, tagline, highlight], at) => {
    const index = category.brands.length + at;
    return {
      slug: slugOf(name),
      name,
      tagline,
      category: category.id,
      recipe: recipe.id,
      theme: category.themes[(at * 3 + 1) % category.themes.length],
      goals: recipe.goals,
      blocks: recipe.build({
        content: category,
        index,
        name,
        tagline,
        highlight,
      }),
      grid: recipe.grid,
    };
  });
}

// The Christmas pages (seasonal.ts) go after the pages of tiles, and the
// pages in columns (columns.ts) last, so no earlier example moves.
export const EXAMPLES: Example[] = CATEGORIES.flatMap((category) => [
  ...build(category),
  ...buildTiles(category),
  ...(SEASONAL_EXAMPLES[category.id] ?? []),
  ...(COLUMN_EXAMPLES[category.id] ?? []),
]);

export function categoryById(id: string): CategoryContent | undefined {
  return CATEGORIES.find((category) => category.id === id);
}

export function examplesIn(category: CategoryId): Example[] {
  return EXAMPLES.filter((example) => example.category === category);
}

export function exampleBySlug(
  category: string,
  slug: string
): Example | undefined {
  return EXAMPLES.find(
    (example) => example.category === category && example.slug === slug
  );
}

/**
 * Examples for a mixed row (the home page): `perCategory` from each
 * category, alternating categories, so neighbours never share a category.
 * Each pick is the one in its category whose theme, then layout, the row
 * has shown least, so the row shows as many looks as it can.
 */
export function mixedExamples(perCategory = 2): Example[] {
  const rows: Example[] = [];
  const themes = new Map<string, number>();
  const layouts = new Map<string, number>();
  for (let round = 0; round < perCategory; round++) {
    for (const category of CATEGORIES) {
      const list = examplesIn(category.id).filter(
        (example) => !rows.includes(example)
      );
      const score = (example: Example) =>
        (themes.get(example.theme) ?? 0) * 10 +
        (layouts.get(example.recipe) ?? 0) * 3 +
        (rows.at(-1)?.theme === example.theme ? 100 : 0);
      const picked = list.reduce<Example | undefined>(
        (best, example) =>
          !best || score(example) < score(best) ? example : best,
        undefined
      );
      if (!picked) continue;
      rows.push(picked);
      themes.set(picked.theme, (themes.get(picked.theme) ?? 0) + 1);
      layouts.set(picked.recipe, (layouts.get(picked.recipe) ?? 0) + 1);
    }
  }
  return rows;
}

/** Examples like this one: the same layout elsewhere, then the same category. */
export function relatedExamples(example: Example, count = 6): Example[] {
  const sameLayout = EXAMPLES.filter(
    (other) =>
      other.recipe === example.recipe && other.category !== example.category
  );
  const sameCategory = examplesIn(example.category).filter(
    (other) => other.slug !== example.slug
  );
  const start = EXAMPLES.indexOf(example);
  const picked: Example[] = [];
  for (let step = 0; picked.length < count && step < 40; step++) {
    const list = step % 2 ? sameLayout : sameCategory;
    const next = list[(start + step * 3) % list.length];
    if (next && next !== example && !picked.includes(next)) picked.push(next);
  }
  return picked;
}

export { themeById };
