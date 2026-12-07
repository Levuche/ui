import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect } from 'storybook/test';
import { BLOCKS, Countdown, DiscountCode, noScriptProblems } from '../src';
import type { BlockInfo } from '../src/system/registry';

/*
 * A live creator page runs no script (ui#149). These stories draw sections
 * the way such a page does: as plain HTML that never wakes up. What you see
 * here is what a visitor sees there.
 */

/** Draws `children` as HTML only, with no script behind it. */
function AsLivePage({ children }: { children: ReactElement }) {
  return (
    <div
      data-live-page=""
      // The HTML is ours: a block drawn to a string a moment ago.
      dangerouslySetInnerHTML={{ __html: renderToStaticMarkup(children) }}
    />
  );
}

const meta = {
  title: 'Pages/With no script',
  parameters: { layout: 'padded' },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** A countdown shows the date and time it ends, not numbers that can't move. */
export const CountdownEnds: Story = {
  render: () => (
    <AsLivePage>
      <Countdown to="2026-12-31T18:00:00+05:30" title="The sale ends" />
    </AsLivePage>
  ),
  play: async ({ canvasElement }) => {
    const time = canvasElement.querySelector('time')!;
    await expect(time.textContent).toBe(
      'December 31, 2026 at 6:00 PM GMT+5:30'
    );
    await expect(time.getAttribute('datetime')).toBe(
      '2026-12-31T12:30:00.000Z'
    );
    await expect(canvasElement.querySelector('[role="timer"]')).toBeNull();
  },
};

/** A discount code is the code to select; the Copy button stays out of sight. */
export const DiscountCodeToSelect: Story = {
  render: () => (
    <AsLivePage>
      <DiscountCode code="ORIGINS10" detail="10% off the reel pack" />
    </AsLivePage>
  ),
  play: async ({ canvasElement }) => {
    const button = canvasElement.querySelector('button')!;
    await expect(button).not.toBeVisible();
    const code = canvasElement.querySelector('code')!;
    await expect(code).toBeVisible();
    await expect(getComputedStyle(code).userSelect).toBe('all');
    await expect(
      noScriptProblems(
        canvasElement.querySelector('[data-live-page]')!.innerHTML
      )
    ).toEqual([]);
  },
};

const WAITING: readonly BlockInfo[] = (BLOCKS as readonly BlockInfo[]).filter(
  (block) => block.needsScript
);

/** The sections an app keeps off live pages for now, and why. */
export const StillNeedAScript: Story = {
  render: () => (
    <table className="text-site-text w-full border-collapse text-start text-sm">
      <caption className="mb-2 text-start font-semibold">
        Sections that need a script ({WAITING.length})
      </caption>
      <thead>
        <tr>
          <th
            scope="col"
            className="border-site-border border-b p-2 text-start"
          >
            Section
          </th>
          <th
            scope="col"
            className="border-site-border border-b p-2 text-start"
          >
            What stays dead with no script
          </th>
        </tr>
      </thead>
      <tbody>
        {WAITING.map((block) => (
          <tr key={block.id}>
            <th
              scope="row"
              className="border-site-border border-b p-2 text-start align-top font-medium"
            >
              {block.id}
            </th>
            <td className="border-site-border border-b p-2">
              {block.needsScript}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  ),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll('tbody tr')).toHaveLength(
      WAITING.length
    );
    await expect(WAITING.length).toBeGreaterThan(0);
  },
};
