import { expect, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { TechStack, settingsToJsonSchema } from '../src';
import { BLOCKS } from '../src/system/registry';
import { CHIP_LAYOUTS, chipLayout } from '../src/system/item-layout';

/*
 * A section of chips (ui#284): the tech stack keeps its chips wrapping as
 * before, and takes the shared layouts, each chip filling its place.
 */

const items = [
  { name: 'TypeScript', href: 'https://example.com/ts' },
  { name: 'Rust' },
  { name: 'Postgres' },
];

const html = (props: Record<string, unknown>) =>
  renderToString(createElement(TechStack, { items, ...props }));

test('a tech stack saved before draws exactly as before', () => {
  const before = html({});
  expect(before).toContain('flex-wrap');
  expect(before).not.toContain('data-items');
  for (const itemLayout of ['wrap', 'junk', '', 7, null]) {
    expect(html({ itemLayout }), String(itemLayout)).toBe(before);
  }
  // The counts alone, with no layout, change nothing either.
  expect(html({ perPhone: 3, perComputer: 6 })).toBe(before);
});

test('every shared layout gives each chip the same width', () => {
  for (const itemLayout of ['stack', 'grid', 'carousel', 'masonry']) {
    const out = html({ itemLayout, title: 'What I use' });
    expect(out, itemLayout).toContain(`data-items="${itemLayout}"`);
    expect(out, itemLayout).toContain('w-full');
    expect(out.match(/<li/g), itemLayout).toHaveLength(3);
  }
  // A grid starts two to a row on a phone, three on a tablet, four on a computer.
  expect(chipLayout({ itemLayout: 'grid' })).toMatchObject({
    as: 'grid',
    phone: 2,
    tablet: 3,
    computer: 4,
  });
  expect(chipLayout({})).toBeNull();
  // A row to swipe is named by the section's title.
  expect(html({ itemLayout: 'carousel', title: 'What I use' })).toContain(
    'aria-label="What I use"'
  );
});

test('the editor and agents get wrap first, as the default', () => {
  const block = BLOCKS.find((one) => one.id === 'tech-stack')!;
  const field = block.settings.find((one) => one.name === 'itemLayout') as {
    options: readonly string[];
    default: string;
  };
  expect(field.options).toEqual(CHIP_LAYOUTS);
  expect(field.default).toBe('wrap');
  const schema = settingsToJsonSchema(block.settings) as {
    properties: Record<string, { enum?: unknown[] }>;
  };
  expect(schema.properties.itemLayout.enum).toEqual([...CHIP_LAYOUTS]);
  expect(Object.keys(schema.properties)).toEqual(
    expect.arrayContaining(['perPhone', 'perTablet', 'perComputer', 'peek'])
  );
});
