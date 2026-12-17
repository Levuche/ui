import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import {
  CreatorTheme,
  FONT_PAIRS,
  catalogueFamily,
  fontRefCss,
  resolveFont,
  type FontChoice,
  type UploadedFont,
} from '../src';

/*
 * Font references (ui#463): how a setting names a font. The page's heading
 * and words fonts, a device font, a family from the free catalogue or an
 * uploaded font, each with its weight and style. A reference to a font that
 * doesn't exist keeps the font around it, and a font list saved before
 * references reads as it always did.
 *
 * Catalogue fonts load from fonts.levuche.page; until a file arrives, words
 * show in the device font of the same kind.
 */
const UPLOADS: UploadedFont[] = [
  { id: 'f1', family: 'Georgia', kind: 'serif' },
];

/** Seven general pairs and the Hindi ones: at most 20 families to load. */
const SHOWN_PAIRS = [
  ...FONT_PAIRS.filter((pair) => !pair.script).slice(0, 7),
  ...FONT_PAIRS.filter((pair) => pair.script),
];

const ROWS: { label: string; choice: FontChoice }[] = [
  { label: 'heading: the page’s heading font', choice: { font: 'heading' } },
  { label: 'text: the page’s words font', choice: { font: 'text' } },
  { label: 'd:typewriter: a device font', choice: { font: 'd:typewriter' } },
  {
    label: 'g:playfair-display, 700, italic: a catalogue family',
    choice: { font: 'g:playfair-display', weight: 700, italic: true },
  },
  {
    label: 'g:pacifico, 700: has only 400, so it draws 400',
    choice: { font: 'g:pacifico', weight: 700 },
  },
  {
    label: 'g:hind: हिन्दी भी, a Devanagari family',
    choice: { font: 'g:hind' },
  },
  { label: 'u:f1: an uploaded font', choice: { font: 'u:f1' } },
  {
    label: "'Sora', sans-serif: a font list saved before references",
    choice: { font: "'Sora', sans-serif" },
  },
  {
    label: 'g:no-such-font: missing, keeps the words font',
    choice: { font: 'g:no-such-font' },
  },
];

function References() {
  return (
    <CreatorTheme
      theme={{
        font: 'g:inter',
        headingFont: 'g:playfair-display',
        catalogueFonts: ['pacifico', 'hind'],
      }}
      className="flex flex-col gap-3 p-6"
    >
      {ROWS.map(({ label, choice }) => (
        <p
          key={label}
          data-font={String(choice.font)}
          className="text-lg"
          style={fontRefCss(choice, { uploads: UPLOADS })}
        >
          {label}
        </p>
      ))}
    </CreatorTheme>
  );
}

const meta = {
  title: 'System/Font references',
  component: References,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof References>;

export default meta;
type Story = StoryObj<typeof meta>;

export const EveryKind: Story = {
  name: 'Every kind of reference',
  play: async ({ canvasElement }) => {
    const row = (font: string) =>
      canvasElement.querySelector<HTMLElement>(`[data-font="${font}"]`)!;
    await expect(row('g:playfair-display').style.fontFamily).toContain(
      'Playfair Display'
    );
    await expect(row('g:playfair-display').style.fontWeight).toBe('700');
    await expect(row('g:playfair-display').style.fontStyle).toBe('italic');
    await expect(row('g:pacifico').style.fontWeight).toBe('400');
    await expect(row('u:f1').style.fontFamily).toContain('Georgia');
    await expect(row("'Sora', sans-serif").style.fontFamily).toContain('Sora');
    await expect(row('g:no-such-font').style.fontFamily).toBe('');
    // The theme drew the rules for the catalogue families it uses.
    const rules = canvasElement.querySelector('style[data-site-fonts]');
    await expect(rules?.textContent).toContain('font-family:"Pacifico"');
    await expect(rules?.textContent).toContain('font-family:"Hind"');
  },
};

/** Ready-made pairs, Hindi ones too: the heading font over the words font. */
export const Pairs: Story = {
  name: 'Ready-made pairs',
  render: () => (
    <CreatorTheme
      theme={{
        catalogueFonts: SHOWN_PAIRS.flatMap((pair) => [
          pair.heading,
          pair.text,
        ]),
      }}
      className="grid gap-4 p-6 sm:grid-cols-2"
    >
      {SHOWN_PAIRS.map((pair) => (
        <div key={pair.id} data-pair={pair.id} className="flex flex-col gap-1">
          <p
            className="text-2xl"
            style={{ fontFamily: resolveFont(`g:${pair.heading}`) }}
          >
            {pair.name}
          </p>
          <p style={{ fontFamily: resolveFont(`g:${pair.text}`) }}>
            {catalogueFamily(pair.heading)?.family} with{' '}
            {catalogueFamily(pair.text)?.family}
            {pair.script === 'devanagari' ? ': नमस्ते, आपका स्वागत है' : ''}
          </p>
        </div>
      ))}
    </CreatorTheme>
  ),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll('[data-pair]').length).toBe(
      SHOWN_PAIRS.length
    );
  },
};
