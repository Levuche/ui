import { expect, test } from '@playwright/test';
import { fitLayout, GRID_SCREENS } from '../src/system/grid';
import { blockGridSize, blockInfo } from '../src/system/registry';
import { EXAMPLES, exampleBySlug } from '../src/system/examples/catalog';
import { COLUMN_EXAMPLES } from '../src/system/examples/columns';
import { exampleIssues } from '../src/system/examples/starter';
import { EXAMPLE_GOALS } from '../src/system/examples/types';

/* The example pages in columns (ui#509). No browser. */

const ALL = Object.values(COLUMN_EXAMPLES).flat();

test('five pages in columns, each in the catalog with its own theme', () => {
  expect(ALL.map((example) => example.slug)).toEqual([
    'lantern-letters',
    'basil-and-brass',
    'quarry-press',
    'clearwater-coaching',
    'night-tram-sound',
  ]);
  expect(new Set(ALL.map((example) => example.theme)).size).toBe(ALL.length);
  for (const example of ALL) {
    expect(exampleBySlug(example.category, example.slug)).toBe(example);
    expect(exampleIssues(example)).toEqual([]);
    for (const goal of example.goals) expect(EXAMPLE_GOALS).toContain(goal);
  }
  // Last in their categories, so no earlier example moves.
  for (const example of ALL) {
    const own = EXAMPLES.filter((one) => one.category === example.category);
    expect(own.at(-1)).toBe(example);
  }
});

test('every place is one the grid keeps as it is, with even rows', () => {
  for (const example of ALL) {
    const specs = example.blocks.map((block, index) => ({
      i: String(index),
      kind: blockInfo(block.type)!.kind,
      size: blockGridSize(block.type, block.props),
    }));
    for (const screen of GRID_SCREENS) {
      const layout = example.grid![screen].map((at, index) => ({
        i: String(index),
        ...at,
      }));
      expect({ example: example.slug, screen, layout }).toEqual({
        example: example.slug,
        screen,
        layout: fitLayout(layout, specs, screen, 'even').sort(
          (a, b) => Number(a.i) - Number(b.i)
        ),
      });
    }
  }
});

test('each page shows its own columns on a computer', () => {
  const widths = (slug: string) =>
    ALL.find((example) => example.slug === slug)!.grid!.desktop.map(
      (at) => at.w
    );
  expect(new Set(widths('lantern-letters').slice(0, 6))).toEqual(new Set([5]));
  expect(widths('basil-and-brass').slice(0, 3)).toEqual([4, 3, 3]);
  expect(widths('quarry-press').slice(2)).toEqual(Array(10).fill(2));
  expect(widths('clearwater-coaching').slice(0, 2)).toEqual([3, 7]);
  // The profile is big: a 136 px photo.
  for (const example of ALL) {
    expect(example.blocks[0].type).toBe('creator-header');
    expect(example.blocks[0].props.avatarSize).toBe(136);
  }
});
