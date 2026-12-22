import js from '@eslint/js';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import storybook from 'eslint-plugin-storybook';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// App-only names from @levuche/kit (the compact app scale, its fonts and the
// product colour classes). Blocks never use them.
const APP_ONLY =
  '/(^|[\\s:"\'])(text-app-|font-app|rounded-app-|shadow-app-|[hw]-app-|max-w-app-|ease-app-|(bg|text|border)-lv-)|--lv-app-|--font-inter|--font-app/';

export default tseslint.config(
  {
    ignores: [
      'node_modules',
      'gallery-dist',
      'test-results',
      'playwright-report',
      'storybook-static',
      '!.storybook',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  jsxA11y.flatConfigs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    plugins: { 'react-hooks': reactHooks },
    rules: reactHooks.configs.recommended.rules,
  },
  // Scripts run by npm in Node, as scripts/font-catalogue.mjs.
  {
    files: ['scripts/**/*.mjs'],
    languageOptions: { globals: globals.node },
  },
  ...storybook.configs['flat/recommended'],
  // Atomic levels: each level uses only the levels below it, so a block's
  // building pieces never depend on the blocks built from them.
  ...levels(),
  // Creator blocks stay the creator's (Levuche/ui#356): the app's own compact
  // scale, fonts and product colours never reach a block, so the app's
  // redesign can't change how a creator's page looks.
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        ...['Literal', 'TemplateElement'].map((node) => ({
          selector: `${node}[${node === 'Literal' ? 'value' : 'value.raw'}=${APP_ONLY}]`,
          message:
            "That's a Levuche app token. Blocks use only --site-* tokens and the creator's theme.",
        })),
      ],
    },
  }
);

function levels() {
  const order = ['system', 'atoms', 'molecules', 'organisms', 'templates'];
  return order.slice(0, -1).map((level, i) => ({
    files: [`src/${level}/**/*.{ts,tsx}`],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: order.slice(i + 1).map((higher) => ({
            group: [`../${higher}/*`, `./${higher}/*`],
            message: `${level} can't use ${higher}: it sits higher up.`,
          })),
        },
      ],
    },
  }));
}
