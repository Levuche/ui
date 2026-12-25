import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { CreatorTheme, textStyleCss, type TextStyle } from '../src';

/*
 * Font width and OpenType features in text styles (ui#472,
 * Levuche/app#1152): a free font that keeps its width axis draws any width
 * in its range, and a text style can pick a way of drawing numbers, small
 * capitals and ligatures. An editor offers each only for a free font that
 * has it (catalogueChoicesWith).
 */
const ROWS: { label: string; style: TextStyle }[] = [
  {
    label: 'Archivo at 62% width',
    style: { family: 'g:archivo', size: 28, width: 62 },
  },
  {
    label: 'Archivo at 100% width',
    style: { family: 'g:archivo', size: 28, width: 100 },
  },
  {
    label: 'Archivo at 125% width',
    style: { family: 'g:archivo', size: 28, width: 125 },
  },
  {
    label: 'Prices 1,111.11 and 8,888.88 in tabular numbers',
    style: { family: 'g:montserrat', size: 20, numbers: 'tabular' },
  },
  {
    label: 'Old-style numbers 1234567890',
    style: { family: 'g:playfair-display', size: 20, numbers: 'oldstyle' },
  },
  {
    label: 'Small capitals in Cormorant Garamond',
    style: { family: 'g:cormorant-garamond', size: 22, smallCaps: true },
  },
  {
    label: 'Fancy ligatures: The office of fifty affairs',
    style: { family: 'g:playfair-display', size: 22, ligatures: 'fancy' },
  },
  {
    label: 'No ligatures: The office of fifty affairs',
    style: { family: 'g:playfair-display', size: 22, ligatures: 'none' },
  },
];

function Samples() {
  return (
    <CreatorTheme
      theme={{
        font: 'g:inter',
        catalogueFonts: [
          'archivo',
          'montserrat',
          'playfair-display',
          'cormorant-garamond',
        ],
      }}
      className="flex flex-col gap-3 p-6"
    >
      {ROWS.map(({ label, style }) => (
        <p key={label} data-sample={label} style={textStyleCss(style)}>
          {label}
        </p>
      ))}
    </CreatorTheme>
  );
}

const meta = {
  title: 'System/Font width and features',
  component: Samples,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Samples>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Three widths of one font, then numbers, small capitals and ligatures. */
export const WidthAndFeatures: Story = {
  name: 'Widths, numbers, small capitals and ligatures',
  play: async ({ canvasElement }) => {
    const sample = (start: string) =>
      [...canvasElement.querySelectorAll<HTMLElement>('[data-sample]')].find(
        (el) => el.dataset.sample!.startsWith(start)
      )!;
    await expect(sample('Archivo at 62%').style.fontStretch).toBe('62%');
    await expect(sample('Archivo at 125%').style.fontStretch).toBe('125%');
    await expect(sample('Prices').style.fontVariantNumeric).toBe(
      'tabular-nums'
    );
    await expect(sample('Old-style').style.fontVariantNumeric).toBe(
      'oldstyle-nums'
    );
    await expect(sample('Small capitals').style.fontVariantCaps).toBe(
      'small-caps'
    );
    await expect(sample('No ligatures').style.fontVariantLigatures).toBe(
      'none'
    );
    // The width axis reaches the font's own rule.
    const rules = canvasElement.querySelector('style[data-site-fonts]');
    await expect(rules?.textContent).toContain('font-stretch:62% 125%');
  },
};
