import type { SiteTheme } from '../theme';
import { siteThemeOf, themeById } from './themes';
import type { Example } from './types';

/*
 * The example pages, as the package exports them: 10 categories of 20
 * made-up brands, each a layout in a brand theme. levuche.com shows them;
 * the app starts a creator's page from one (exampleStarter, exampleTheme).
 */

export {
  CATEGORIES as EXAMPLE_CATEGORIES,
  EXAMPLES,
  categoryById as exampleCategory,
  exampleBySlug,
  examplesIn,
  mixedExamples,
  relatedExamples,
  slugify as exampleSlug,
} from './catalog';
export { COLUMN_EXAMPLES } from './columns';
export { SEASONAL_EXAMPLES } from './seasonal';
export {
  RECIPES as EXAMPLE_LAYOUTS,
  RECIPE_LIST as EXAMPLE_LAYOUT_LIST,
  type Recipe as ExampleLayout,
} from './layouts';
export {
  FONTS as EXAMPLE_FONTS,
  FONT_NAMES as EXAMPLE_FONT_NAMES,
  THEMES as EXAMPLE_THEMES,
  backgroundWords as exampleBackgroundWords,
  siteThemeOf as exampleSiteTheme,
  themeById as exampleThemeById,
  themeFacts as exampleThemeFacts,
  type ExampleTheme,
  type FontName as ExampleFont,
} from './themes';
export {
  exampleIssues,
  examplePicturesFrom,
  exampleStarter,
  type ExampleStarterOptions,
} from './starter';
export {
  EXAMPLE_GOALS,
  type CategoryContent as ExampleCategory,
  type CategoryId as ExampleCategoryId,
  type Example,
  type ExampleBlock,
  type ExampleGoal,
  type ExampleGrid,
  type ExamplePlace,
  type RecipeId as ExampleLayoutId,
  type Social as ExampleSocial,
} from './types';

/** The SiteTheme a creator would set to make their page look like the example. */
export function exampleTheme(example: Pick<Example, 'theme'>): SiteTheme {
  return siteThemeOf(themeById(example.theme));
}
