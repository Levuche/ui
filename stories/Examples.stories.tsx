import type { Meta, StoryObj } from '@storybook/react-vite';
import { createElement } from 'react';
import { expect } from 'storybook/test';
import {
  CreatorTheme,
  EXAMPLES,
  EXAMPLE_THEMES,
  PreviewMode,
  SitePage,
  blockInfo,
  contrastIssues,
  exampleBySlug,
  exampleIssues,
  exampleSiteTheme,
  exampleStarter,
  exampleTheme,
  type Example,
  type ExampleBlock,
} from '../src';
import { SAMPLE_PICTURE, blockComponent } from './block-samples';

/*
 * The example pages levuche.com shows (EXAMPLES), a few drawn whole in their
 * brand themes, and checks on all 220: every section is a block in BLOCKS
 * with settings it takes, every theme reads well, and a page started from an
 * example (exampleStarter) keeps none of its made-up words.
 */

/** Pictures are levuche.com's illustrations; here, a plain one drawn here. */
function herePictures(value: unknown): unknown {
  if (typeof value === 'string') {
    return value.startsWith('/examples/') ? SAMPLE_PICTURE : value;
  }
  if (Array.isArray(value)) return value.map(herePictures);
  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, herePictures(item)])
    );
  }
  return value;
}

function ExampleSection({ block }: { block: ExampleBlock }) {
  const info = blockInfo(block.type);
  const component = info && blockComponent(info);
  if (!component) return null;
  return createElement(
    component,
    herePictures(block.props) as Record<string, unknown>
  );
}

function ExamplePage({ example }: { example: Example }) {
  return (
    <CreatorTheme
      theme={exampleTheme(example)}
      data-testid="example"
      className="min-h-dvh px-4 py-8"
    >
      <PreviewMode>
        <SitePage as="main">
          {example.blocks.map((block, index) => (
            <ExampleSection key={index} block={block} />
          ))}
        </SitePage>
      </PreviewMode>
    </CreatorTheme>
  );
}

const meta = {
  title: 'Pages/Example pages',
  component: ExamplePage,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof ExamplePage>;

export default meta;
type Story = StoryObj<typeof meta>;

const exampleStory = (category: string, slug: string): Story => {
  const example = exampleBySlug(category, slug)!;
  return {
    name: `${example.name} (${example.theme})`,
    args: { example },
    play: async ({ canvas, canvasElement }) => {
      const page = canvasElement.querySelector<HTMLElement>(
        '[data-testid="example"]'
      )!;
      const theme = exampleTheme(example);
      await expect(page).toHaveAttribute('data-site', theme.scheme);
      await expect(page.style.getPropertyValue('--site-accent')).toBe(
        theme.colors?.accent
      );
      const [heading] = canvas.getAllByRole('heading', { level: 1 });
      await expect(heading).toHaveTextContent(example.name);
      // Every section is drawn.
      for (const block of example.blocks) {
        await expect(
          page.querySelector(`[data-block="${block.type}"]`)
        ).not.toBeNull();
      }
    },
  };
};

/** A club: a heading, a membership, what members say, questions. */
export const Club = exampleStory('coaching', 'maths-made-kind');
/** A hub on a dark, glowing theme. */
export const DarkHub = exampleStory('music', 'dj-monsoon');
/** A booking page. */
export const Booking = exampleStory('fitness', 'strong-at-home');
/** A story: a big picture, the words, a quote and the links. */
export const StoryPage = exampleStory('writers', 'the-long-way-round');

/** Every section of every example is one the editor could have made. */
export const EverySectionFits: Story = {
  name: 'Every example fits the registry',
  args: { example: EXAMPLES[0] },
  render: () => (
    <p className="p-4">
      {EXAMPLES.length} examples in {EXAMPLE_THEMES.length} themes.
    </p>
  ),
  play: async () => {
    await expect(EXAMPLES.length).toBe(220);
    const slugs = new Set(EXAMPLES.map((e) => `${e.category}/${e.slug}`));
    await expect(slugs.size).toBe(EXAMPLES.length);
    for (const example of EXAMPLES) {
      await expect({
        example: example.slug,
        issues: exampleIssues(example),
      }).toEqual({ example: example.slug, issues: [] });
    }
    for (const theme of EXAMPLE_THEMES) {
      await expect({
        theme: theme.id,
        issues: contrastIssues(exampleSiteTheme(theme)),
      }).toEqual({ theme: theme.id, issues: [] });
    }
  },
};

/** Strings anywhere in a value. */
function words(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(words);
  if (typeof value === 'object' && value !== null) {
    return Object.values(value).flatMap(words);
  }
  return [];
}

/** A page started from an example keeps the design and none of the words. */
export const StarterKeepsNoMadeUpWords: Story = {
  name: 'Starting from an example',
  args: { example: EXAMPLES[0] },
  render: () => <p className="p-4">Starting a page from an example.</p>,
  play: async () => {
    for (const example of EXAMPLES) {
      const starter = exampleStarter(example, { name: 'My page' });
      await expect(starter.map((block) => block.type)).toEqual(
        example.blocks.map((block) => block.type)
      );
      const left = words(starter.map((block) => block.props)).filter(
        (text) => text !== '' && text !== 'My page'
      );
      // Only choices and colours remain, as 'stack', 'accent' or '#0f766e'.
      for (const text of left) {
        await expect(text).toMatch(/^(#[0-9a-f]{3,8}|[a-z0-9][a-zA-Z0-9-]*)$/i);
      }
      await expect(starter[0].props.name).toBe('My page');
      await expect(starter[0].props.verified).toBeUndefined();
      await expect(exampleIssues({ blocks: starter })).toEqual([]);
    }
  },
};
