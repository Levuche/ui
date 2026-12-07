import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { BLOCKS, sourceId, type SourceKind } from '../src';
import type { BlockInfo } from '../src/system/registry';
import type { SettingField } from '../src/system/settings';

/*
 * Links a section loads its data from (ui#147): a GitHub profile or
 * repository, an npm package, a YouTube or Twitch channel, a feed. Each
 * setting names what its link must be (`source`), and `sourceId` turns a
 * pasted link into the one id the app fetches by, or null. The table shows
 * what a creator might paste and what the app keeps.
 */

const PASTED: Record<SourceKind, string[]> = {
  'github-user': [
    'https://github.com/Levuche',
    '@levuche',
    'https://github.com/settings',
    'https://gitlab.com/levuche',
  ],
  'github-repo': [
    'https://github.com/Levuche/ui/issues/147',
    'levuche/ui',
    'https://github.com/levuche',
  ],
  'npm-package': [
    'https://www.npmjs.com/package/@levuche/ui',
    'react',
    'https://www.npmjs.com/~levuche',
  ],
  channel: [
    'https://www.youtube.com/@LevuChe/videos',
    'https://www.twitch.tv/LevuChe',
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  ],
  feed: [
    'blog.example.org/atom.xml',
    'http://example.org/feed.xml',
    'https://127.0.0.1/feed',
  ],
};

/** Every setting that names a source, as "block: Label". */
const FIELDS = (BLOCKS as readonly BlockInfo[]).flatMap((block) =>
  (block.settings as readonly SettingField[]).flatMap((field) =>
    field.type === 'link' && field.source
      ? [{ block: block.id, label: field.label, source: field.source }]
      : []
  )
);

const meta = {
  title: 'System/Source links',
  parameters: { layout: 'padded' },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const cell = 'border-site-border border-b p-2 text-start align-top';

/** What a pasted link becomes, for each kind of source. */
export const WhatTheAppKeeps: Story = {
  render: () => (
    <table className="text-site-text w-full border-collapse text-sm">
      <caption className="mb-2 text-start font-semibold">
        A pasted link, and the id the app fetches by
      </caption>
      <thead>
        <tr>
          <th scope="col" className={cell}>
            Kind
          </th>
          <th scope="col" className={cell}>
            Pasted
          </th>
          <th scope="col" className={cell}>
            Kept
          </th>
        </tr>
      </thead>
      <tbody>
        {(Object.keys(PASTED) as SourceKind[]).flatMap((kind) =>
          PASTED[kind].map((link) => {
            const id = sourceId(kind, link);
            return (
              <tr
                key={`${kind}-${link}`}
                data-kind={kind}
                data-ok={id !== null}
              >
                <th scope="row" className={`${cell} font-medium`}>
                  {kind}
                </th>
                <td className={`${cell} break-all`}>{link}</td>
                <td className={`${cell} break-all`}>
                  {id ?? <span className="text-site-text-2">Not taken</span>}
                </td>
              </tr>
            );
          })
        )}
      </tbody>
    </table>
  ),
  play: async ({ canvasElement }) => {
    const kept = (link: string) =>
      Array.from(canvasElement.querySelectorAll('tbody tr')).find(
        (row) => row.children[1]?.textContent === link
      )?.children[2]?.textContent;
    await expect(kept('https://github.com/Levuche')).toBe('levuche');
    await expect(kept('https://github.com/Levuche/ui/issues/147')).toBe(
      'levuche/ui'
    );
    await expect(kept('https://www.npmjs.com/package/@levuche/ui')).toBe(
      '@levuche/ui'
    );
    await expect(kept('https://www.youtube.com/@LevuChe/videos')).toBe(
      'youtube:@levuche'
    );
    await expect(kept('blog.example.org/atom.xml')).toBe(
      'https://blog.example.org/atom.xml'
    );
    // A page that isn't one, another site, and a private address.
    await expect(kept('https://github.com/settings')).toBe('Not taken');
    await expect(kept('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe(
      'Not taken'
    );
    await expect(kept('https://127.0.0.1/feed')).toBe('Not taken');
    // Each kind takes at least one link and refuses at least one.
    for (const kind of Object.keys(PASTED)) {
      const rows = canvasElement.querySelectorAll(`tr[data-kind="${kind}"]`);
      const ok = canvasElement.querySelectorAll(
        `tr[data-kind="${kind}"][data-ok="true"]`
      );
      await expect(ok.length).toBeGreaterThan(0);
      await expect(ok.length).toBeLessThan(rows.length);
    }
  },
};

/** The settings whose link is checked, and as what. */
export const SettingsThatNameASource: Story = {
  render: () => (
    <table className="text-site-text w-full border-collapse text-sm">
      <caption className="mb-2 text-start font-semibold">
        Settings checked as a source ({FIELDS.length})
      </caption>
      <thead>
        <tr>
          <th scope="col" className={cell}>
            Section
          </th>
          <th scope="col" className={cell}>
            Setting
          </th>
          <th scope="col" className={cell}>
            Must be
          </th>
        </tr>
      </thead>
      <tbody>
        {FIELDS.map((field) => (
          <tr key={`${field.block}-${field.label}`}>
            <th scope="row" className={`${cell} font-medium`}>
              {field.block}
            </th>
            <td className={cell}>{field.label}</td>
            <td className={cell}>{field.source}</td>
          </tr>
        ))}
      </tbody>
    </table>
  ),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll('tbody tr')).toHaveLength(9);
  },
};
