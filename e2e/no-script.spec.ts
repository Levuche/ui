import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from '@playwright/test';
import { Countdown, countdownDate } from '../src/organisms/countdown';
import { DiscountCode } from '../src/organisms/discount';
import { noScriptProblems } from '../src/system/no-script';
import type { BlockInfo } from '../src/system/registry';
import {
  BLOCKS as EVERY_BLOCK,
  BLOCK_COMPONENT,
  appProps,
  sampleProps,
  withBuyLinks,
} from './setting-samples';

/*
 * A live creator page runs no script (ui#149). Every block is drawn the way
 * such a page draws it, as a string with no browser, and checked for
 * anything a visitor could press that would do nothing. A block that can't
 * work there says so in the registry (`needsScript`), so an app keeps it
 * off live pages; nothing else may hold a dead control.
 */

/** The registry, read as plain entries (each may carry `needsScript`). */
const BLOCKS: readonly BlockInfo[] = EVERY_BLOCK;

/** A block as a live page draws it: every setting set, and what an app gives. */
function liveHtml(block: BlockInfo) {
  const props: Record<string, unknown> = {
    ...appProps(block),
    ...withBuyLinks(block, sampleProps(block.settings, block.id)),
  };
  // A form section posts to its own page, as the app sets it up (C7).
  if (block.id === 'form-section') props.action = '?form=b1';
  // No frozen clock: a live page gives none.
  delete props.now;
  return renderToStaticMarkup(createElement(BLOCK_COMPONENT(block), props));
}

test('the check finds presses with no link and controls that need a script', () => {
  const ok = [
    '<a href="https://example.com/x" data-action="link_click">Go</a>',
    '<a href="mailto:hello@example.com" class="rounded-site-button">Mail</a>',
    '<a href="/posts/1">Post</a>',
    '<a href="#faq">Questions</a>',
    '<a href="data:text/vcard;charset=utf-8,BEGIN" download="me.vcf">Save</a>',
    '<details><summary>Why?</summary>Because.</details>',
    '<form method="post" action="?form=b1"><input name="q0"/><button type="submit">Send</button></form>',
    // Hidden until a script shows it: a visitor with none never meets it.
    '<button hidden="" type="button" data-action="copy">Copy</button>',
    // A closed sale is words, drawn like a button that can't be pressed.
    '<span data-sell-state="sold_out" class="rounded-site-button">Sold out</span>',
  ];
  for (const html of ok) expect(noScriptProblems(html), html).toEqual([]);
  const bad: [string, string][] = [
    ['<a>Go</a>', 'a link with no address'],
    ['<a href="#">Go</a>', 'a link to “#”'],
    ['<a href="javascript:void(0)">Go</a>', 'a link to “javascript:void(0)”'],
    ['<button type="button">Pick</button>', 'a <button>'],
    ['<dialog></dialog>', 'a <dialog>'],
    ['<form><input name="email"/></form>', 'a <form>'],
    ['<iframe src="https://example.com"></iframe>', 'a <iframe>'],
    [
      '<span class="x rounded-site-button y">Send</span>',
      'a button drawn as a <span> with no link',
    ],
    [
      '<span data-action="contact">Send</span>',
      'a <span data-action="contact">',
    ],
  ];
  for (const [html, problem] of bad)
    expect(noScriptProblems(html), html).toContain(problem);
});

test('a block with nothing dead on a live page isn’t marked as needing a script, and the rest are', () => {
  const unmarked: string[] = [];
  const fixed: string[] = [];
  for (const block of BLOCKS) {
    const problems = [...new Set(noScriptProblems(liveHtml(block)))];
    // The clock blocks hold no dead control; they show no time instead.
    const dashes = block.id === 'local-time';
    if (block.needsScript) {
      expect(block.needsScript.trim().length, block.id).toBeGreaterThan(10);
      if (!problems.length && !dashes) fixed.push(block.id);
    } else if (problems.length) {
      unmarked.push(`${block.id}: ${problems.join('; ')}`);
    }
  }
  expect(
    unmarked,
    'Make each work with no script, or give its registry entry `needsScript` with the reason'
  ).toEqual([]);
  expect(
    fixed,
    'These now draw with nothing dead: take `needsScript` off their registry entries'
  ).toEqual([]);
});

test('the blocks that need a script are the ones we know of', () => {
  // Adding to this list is a decision: an app can't offer the block on a
  // live page. Taking one off is the goal (ui#149).
  expect(
    BLOCKS.filter((block) => block.needsScript)
      .map((block) => block.id)
      .sort()
  ).toEqual([
    'audio-player',
    'before-after',
    'contact-form',
    'image-carousel',
    'lead-magnet',
    'local-time',
    'locked-link',
    'logo-strip',
    'newsletter-band',
    'pack-checkout',
    'podcast-episodes',
    'pricing-table',
    'slot-picker',
    'text-strip',
    'tile-gallery',
    'tip-jar',
    'video-tile',
  ]);
});

test('a countdown with no script shows when it ends, not dashes', () => {
  const html = renderToStaticMarkup(
    createElement(Countdown, { to: '2026-12-31T18:00:00Z', title: 'Sale ends' })
  );
  expect(html).toContain(
    '<time dateTime="2026-12-31T18:00:00.000Z">December 31, 2026 at 6:00 PM UTC</time>'
  );
  expect(html).not.toContain('–');
  expect(html).not.toContain('role="timer"');
  // With a clock (the editor's preview, a browser) it counts as before.
  const ticking = renderToStaticMarkup(
    createElement(Countdown, {
      to: '2026-12-31T18:00:00Z',
      now: Date.UTC(2026, 11, 30, 18, 0, 0),
    })
  );
  expect(ticking).toContain('role="timer"');
  expect(ticking).not.toContain('<time');
  // A date that can't be read keeps its dashes and never ends.
  const unread = renderToStaticMarkup(createElement(Countdown, { to: 'soon' }));
  expect(unread).toContain('–');
});

test('the end is written as the creator wrote it, in the page’s language', () => {
  expect(countdownDate('2026-12-31T18:00:00+05:30', 'en-US')).toEqual({
    iso: '2026-12-31T12:30:00.000Z',
    text: 'December 31, 2026 at 6:00 PM GMT+5:30',
  });
  expect(countdownDate('2026-12-31T18:00', 'en-US')).toEqual({
    iso: '2026-12-31T18:00',
    text: 'December 31, 2026 at 6:00 PM',
  });
  expect(countdownDate('2026-12-31', 'en-US')).toEqual({
    iso: '2026-12-31',
    text: 'December 31, 2026',
  });
  expect(countdownDate('2026-12-31T18:00:00Z', 'de')?.text).toBe(
    '31. Dezember 2026 um 18:00 UTC'
  );
  expect(
    countdownDate(new Date(Date.UTC(2026, 11, 31, 18)), 'en-US')?.iso
  ).toBe('2026-12-31T18:00:00.000Z');
  expect(countdownDate('soon')).toBeNull();
  expect(countdownDate('2026-02-30T10:00:00Z')).toBeNull();
  expect(countdownDate(new Date(NaN))).toBeNull();
});

test('a discount code with no script is the code to select, with no dead button', () => {
  const html = renderToStaticMarkup(
    createElement(DiscountCode, { code: 'REELS10', detail: '10% off' })
  );
  expect(noScriptProblems(html)).toEqual([]);
  // The whole code is picked with one tap, to copy by hand.
  expect(html).toMatch(/<code[^>]*select-all[^>]*>REELS10<\/code>/);
  // The Copy button is in the HTML but hidden until the page runs.
  expect(html).toMatch(/<button[^>]* hidden=""/);
});
