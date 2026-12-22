import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import {
  CreatorTheme,
  missingScripts,
  textReadabilityIssues,
  textScripts,
  textStyleCss,
  type ReadabilityIssue,
  type TextStyle,
} from '../src';

/*
 * Warnings for text that's hard to read (ui#467, Levuche/app#1141). Each
 * comes with a fix, and none stops a page from being saved: an editor shows
 * them beside the setting. Here each sample is drawn with its style, with
 * the warnings an editor would show under it. A colour too faint to read is
 * drawn as a plain swatch beside the words, not on them, so this page itself
 * stays readable (as in System/Contrast).
 */
type Sample = {
  label: string;
  style: TextStyle;
  kind: 'title' | 'body' | 'small';
  text?: string;
};

const SAMPLES: Sample[] = [
  {
    label: 'Grey, thin, 12 px paragraph',
    style: { size: 12, weight: '200', color: '#bbbbbb' },
    kind: 'body',
  },
  {
    label: 'A readable paragraph',
    style: { size: 16, weight: '400', color: '#222222' },
    kind: 'body',
  },
  {
    label: 'नमस्ते, Hindi words in a font without Devanagari',
    style: { family: 'g:playfair-display', size: 18 },
    kind: 'body',
    text: 'नमस्ते',
  },
];

function issuesFor(sample: Sample): ReadabilityIssue[] {
  return textReadabilityIssues(sample.style, {
    kind: sample.kind,
    fill: '#ffffff',
    text: sample.text,
  });
}

function Warnings() {
  return (
    <CreatorTheme
      theme={{ font: 'g:inter', catalogueFonts: ['playfair-display'] }}
      className="flex flex-col gap-6 bg-white p-6"
    >
      {SAMPLES.map((sample) => {
        const issues = issuesFor(sample);
        return (
          <div key={sample.label} data-sample={sample.label}>
            <div className="flex items-center gap-2">
              {sample.style.color ? (
                <span
                  aria-hidden="true"
                  data-swatch={sample.style.color}
                  className="inline-block size-5 rounded border border-black/20"
                  style={{ background: sample.style.color }}
                />
              ) : null}
              <p style={textStyleCss({ ...sample.style, color: undefined })}>
                {sample.label}
              </p>
            </div>
            {issues.length ? (
              <ul className="mt-1 text-sm text-amber-800">
                {issues.map((issue) => (
                  <li key={issue.kind} data-issue={issue.kind}>
                    {issue.message} {issue.fix}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-sm text-green-800" data-no-issues="">
                No warnings.
              </p>
            )}
          </div>
        );
      })}
    </CreatorTheme>
  );
}

const meta = {
  title: 'System/Readability warnings',
  component: Warnings,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Warnings>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Contrast, size, weight and missing letters, each with its fix. */
export const EveryWarning: Story = {
  name: 'Every warning, with its fix',
  play: async ({ canvasElement }) => {
    const kinds = (label: string) =>
      [
        ...canvasElement.querySelectorAll<HTMLElement>(
          `[data-sample="${label}"] [data-issue]`
        ),
      ].map((li) => li.dataset.issue);
    await expect(kinds('Grey, thin, 12 px paragraph')).toEqual([
      'contrast',
      'small',
      'thin',
    ]);
    await expect(
      canvasElement.querySelector(
        '[data-sample="A readable paragraph"] [data-no-issues]'
      )
    ).not.toBeNull();
    await expect(
      kinds('नमस्ते, Hindi words in a font without Devanagari')
    ).toContain('script');
    await expect(textScripts('नमस्ते')).toContain('devanagari');
    await expect(missingScripts('g:playfair-display', ['devanagari'])).toEqual([
      'devanagari',
    ]);
  },
};
