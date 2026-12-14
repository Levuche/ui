import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { BLOCKS } from '../src/system/registry';

/*
 * What every block has besides its code, so nobody has to be reminded:
 * a story and a place in the README. The registry, export, gallery,
 * words, settings and edit marks have their own specs (registry, words,
 * every-setting, edit); the steps after this repo are in the shared skill
 * `levuche-new-section`. No browser.
 */

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path: string) => readFileSync(join(root, path), 'utf8');

/** `Name` used as a whole word, as an import, a tag or in backticks. */
const names = (text: string, name: string) =>
  new RegExp(`(^|[^A-Za-z0-9_])${name}([^A-Za-z0-9_]|$)`).test(text);

test('every block has a story', () => {
  const stories = readdirSync(join(root, 'stories'))
    .filter((file) => file.endsWith('.stories.tsx'))
    .map((file) => read(join('stories', file)));
  const missing = BLOCKS.filter(
    (block) => !stories.some((story) => names(story, block.component))
  ).map((block) => block.id);
  expect(
    missing,
    'Add stories/<Block>.stories.tsx with a play function for each'
  ).toEqual([]);
});

test('every block is named in the README', () => {
  const readme = read('README.md');
  const missing = BLOCKS.filter((block) => !names(readme, block.component)).map(
    (block) => block.id
  );
  expect(missing, 'List each under "What\'s in it" in README.md').toEqual([]);
});

test('the pull request template and CLAUDE.md point to the whole list', () => {
  // The steps after this repo (app, levuche.com, live check) live in one
  // shared skill; these two files are where a session meets it.
  expect(read('.github/pull_request_template.md')).toContain(
    'levuche-new-section'
  );
  expect(read('CLAUDE.md')).toContain('levuche-new-section');
});

test('agents and pull requests meet the scenario list', () => {
  // AGENTS.md is what agents that don't read CLAUDE.md (Codex, Cursor,
  // Copilot) open first; the scenario table is in levuche-new-section and
  // where each row is checked here is in ui-blocks (ui#373).
  const agents = read('AGENTS.md');
  expect(agents).toContain('CLAUDE.md');
  expect(agents).toContain('levuche-new-section');
  expect(agents).toContain('Test every scenario');
  expect(read('.github/pull_request_template.md')).toContain(
    'Test every scenario'
  );
  expect(read('.claude/skills/ui-blocks/SKILL.md')).toContain(
    '## Test every scenario in ui'
  );
});
