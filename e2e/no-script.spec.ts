import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from '@playwright/test';
import {
  Countdown,
  countdownDate,
  countdownTicks,
} from '../src/organisms/countdown';
import { TikTokVideo } from '../src/organisms/embeds';
import { LocalTime } from '../src/organisms/local-time';
import { clockFace } from '../src/system/local-time';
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
  // A form posts to its own page, as the app sets it up (C7), and a locked
  // link posts its code there.
  if (['form-section', 'contact-form', 'newsletter-band'].includes(block.id))
    props.action = '?form=b1';
  if (block.id === 'locked-link') props.unlockAction = '?unlock=b1';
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
    // A GET form that opens a page on this site: the buy page's zone list.
    '<form method="get" action="/buy/b1"><select name="tz"><option>UTC</option></select><button type="submit">Show times</button></form>',
    '<form method="get" action="?"><select name="tz"><option>UTC</option></select><button type="submit">Show times</button></form>',
    // Hidden until a script shows it: a visitor with none never meets it.
    '<button hidden="" type="button" data-action="copy">Copy</button>',
    // A closed sale is words, drawn like a button that can't be pressed.
    '<span data-sell-state="sold_out" class="rounded-site-button">Sold out</span>',
    // A choice CSS alone reads, as PricingTable's monthly or yearly (ui#199).
    '<fieldset class="rounded-site-button"><label class="rounded-site-button"><input type="radio" name="p" value="yearly" data-css-switch=""/>Yearly</label></fieldset>',
  ];
  for (const html of ok) expect(noScriptProblems(html), html).toEqual([]);
  const bad: [string, string][] = [
    ['<a>Go</a>', 'a link with no address'],
    ['<a href="#">Go</a>', 'a link to “#”'],
    ['<a href="javascript:void(0)">Go</a>', 'a link to “javascript:void(0)”'],
    ['<button type="button">Pick</button>', 'a <button>'],
    ['<dialog></dialog>', 'a <dialog>'],
    ['<form><input name="email"/></form>', 'a <form>'],
    [
      '<form method="get" action="https://example.com/x"><input name="q"/></form>',
      'a <form>',
    ],
    ['<iframe src="https://example.com"></iframe>', 'a <iframe>'],
    ['<label><input type="radio" name="p"/>Yearly</label>', 'a <input>'],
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
    if (block.needsScript) {
      expect(block.needsScript.trim().length, block.id).toBeGreaterThan(10);
      if (!problems.length) fixed.push(block.id);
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
    // Both sell, and wait for selling (ui#193, #194).
    'pack-checkout',
    'slot-picker',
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

test('a countdown on a live page counts from when the page was made', () => {
  const to = '2026-12-31T18:00:00Z';
  const draw = (drawnAt: number, more = {}) =>
    renderToStaticMarkup(createElement(Countdown, { to, drawnAt, ...more }));
  const html = draw(Date.UTC(2026, 11, 29, 14, 56, 57));
  expect(html).toContain('data-css-clock');
  expect(html.match(/data-clock-number="padded"/g)).toHaveLength(4);
  // Its end is still written, for screen readers and older browsers.
  expect(html).toContain('December 31, 2026 at 6:00 PM UTC');
  expect(draw(Date.UTC(2026, 11, 29), { showSeconds: false })).not.toContain(
    'steps(60, jump-none);animation-iteration-count:infinite'
  );
  // Over when the page was made: the end words, and no numbers.
  const over = draw(Date.UTC(2027, 0, 1), { doneLabel: 'We are open' });
  expect(over).toContain('We are open');
  expect(over).not.toContain('data-css-clock');

  // Each number, worked out as the style sheet does: where its round is, and
  // the step that lands on.
  const shown = (left: number, later: number) =>
    countdownTicks(left).map(({ from, every, into, times }) => {
      const round = (from + 1) * every;
      const at = Math.min(into + later, times * round - 1);
      return from - Math.floor((at % round) / every);
    });
  const left = ((2 * 24 + 3) * 60 + 3) * 60_000 + 3_500;
  expect(shown(left, 0)).toEqual([2, 3, 3, 3]);
  expect(shown(left, 4_000)).toEqual([2, 3, 2, 59]);
  expect(shown(left, 3 * 3_600_000 + 4 * 60_000)).toEqual([1, 23, 59, 3]);
  // It stops at nothing left.
  expect(shown(left, left + 90_000)).toEqual([0, 0, 0, 0]);
});

test('a live page’s local time moves from when the page was made', () => {
  const draw = (drawnAt: number | undefined, more = {}) =>
    renderToStaticMarkup(
      createElement(LocalTime, { city: 'mumbai', drawnAt, ...more })
    );
  // 21:05:30 in Mumbai.
  const at = Date.UTC(2026, 11, 28, 15, 35, 30);
  const html = draw(at);
  expect(html).toContain('data-css-clock');
  expect(html.match(/data-clock-number="/g)).toHaveLength(2);
  expect(html).toContain('Dec 28');
  expect(draw(undefined)).not.toContain('data-css-clock');
  expect(clockFace(at, 'Asia/Kolkata', 'en-US')).toEqual({
    between: ':',
    hours: { from: 1, to: 12, pad: false },
    hoursInto: (8 * 60 + 5) * 60_000 + 30_000,
    minutesInto: 5 * 60_000 + 30_000,
    dayInto: (21 * 60 + 5) * 60_000 + 30_000,
    periods: { morning: 'AM', afternoon: 'PM', first: false },
  });
  expect(clockFace(at, 'Asia/Kolkata', 'en-US', 24)?.hours).toEqual({
    from: 0,
    to: 23,
    pad: true,
  });
  // Midnight and noon are twelve: the last step of the round.
  for (const hour of [0, 12])
    expect(
      clockFace(Date.UTC(2026, 11, 28, hour), 'UTC', 'en-US')?.hoursInto
    ).toBe(11 * 3_600_000);
  // Digits a counter doesn't write keep the words.
  expect(clockFace(at, 'Asia/Kolkata', 'ar-EG')).toBeNull();
});

test('a player that opens in place has a way to its own page', () => {
  const html = renderToStaticMarkup(
    createElement(TikTokVideo, {
      url: 'https://www.tiktok.com/@maya/video/7300000000000000000',
      title: 'Folding dough',
    })
  );
  expect(html).toContain('data-player="in-place"');
  expect(html).toMatch(
    /<a href="https:\/\/www\.tiktok\.com\/@maya[^>]*data-player-page=""[^>]*>Open on TikTok<\/a>/
  );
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

/* Each section the flag came off (ui#149), in every way it can be set. */

const draw = (id: string, props: Record<string, unknown>) => {
  const block = BLOCKS.find((b) => b.id === id)!;
  return renderToStaticMarkup(createElement(BLOCK_COMPONENT(block), props));
};
const PICTURE = { src: '/p/chai.jpg', alt: 'Chai', width: 800, height: 600 };

test('a video shows the browser’s own player until a script runs', () => {
  for (const loop of [false, true]) {
    const html = draw('video-tile', {
      src: '/v/pour.mp4',
      title: 'Pouring chai',
      loop,
    });
    expect(noScriptProblems(html), `loop ${loop}`).toEqual([]);
    expect(html).toMatch(/<video[^>]* controls=""/);
    // The play button is in the page for the script, but out of sight.
    expect(html).toMatch(/<button[^>]* hidden=""[^>]*data-action="video_play"/);
  }
  const gallery = draw('tile-gallery', {
    items: [
      { video: '/v/pour.mp4', alt: 'Pouring chai' },
      { src: PICTURE.src, alt: 'Chai' },
    ],
  });
  expect(noScriptProblems(gallery)).toEqual([]);
  expect(gallery).toContain(' controls=""');
});

test('a track and podcast episodes play on the browser’s own player', () => {
  const track = draw('audio-player', { src: '/a/song.mp3', title: 'Song' });
  expect(noScriptProblems(track)).toEqual([]);
  expect(track).toMatch(/<audio[^>]* controls=""/);
  expect(track).toMatch(/<audio[^>]* preload="none"/);
  expect(track).not.toContain('type="range"');
  const show = draw('podcast-episodes', {
    data: [
      { title: 'One', audioUrl: '/a/1.mp3', href: 'https://example.com/1' },
      { title: 'Two', audioUrl: '/a/2.mp3' },
    ],
  });
  expect(noScriptProblems(show)).toEqual([]);
  expect(show.match(/<audio[^>]* controls=""/g)).toHaveLength(2);
});

test('a carousel scrolls by hand: every slide open, no arrows, dots or counter', () => {
  const html = draw('image-carousel', {
    slides: [
      { ...PICTURE, button: { label: 'Shop', href: 'https://example.com/a' } },
      { ...PICTURE, alt: 'Two', button: { label: 'More', href: '/more' } },
    ],
    autoplay: 4,
    counter: true,
    showDots: true,
  });
  expect(noScriptProblems(html)).toEqual([]);
  expect(html).not.toContain('<button');
  expect(html).not.toContain('inert');
  expect(html).not.toContain('aria-hidden="true" data-carousel-counter');
  // The second slide's button can be reached and pressed.
  expect(html).toContain('href="/more"');
  // The scroll bar isn't hidden, so a mouse can move the slides.
  expect(html).not.toContain('scrollbar-width:none');
});

test('before and after stand side by side, each named', () => {
  const html = draw('before-after', {
    before: { src: '/p/before.jpg', alt: 'The room before' },
    after: { src: '/p/after.jpg', alt: 'The room after' },
  });
  expect(noScriptProblems(html)).toEqual([]);
  expect(html).toContain('data-compare="side-by-side"');
  expect(html).not.toContain('type="range"');
  expect(html).toContain('alt="The room before"');
  expect(html).toContain('alt="The room after"');
  expect(html).toContain('>Before<');
  expect(html).toContain('>After<');
});

test('a moving strip has no tick box and no button (ui#482)', () => {
  const logos = draw('logo-strip', {
    mode: 'scroll',
    logos: [
      { src: '/l/a.svg', alt: 'Acme' },
      { src: '/l/b.svg', alt: 'Birch' },
    ],
  });
  const words = draw('text-strip', { items: ['Tea', 'Spice', 'Calm'] });
  for (const html of [logos, words]) {
    expect(noScriptProblems(html)).toEqual([]);
    expect(html).not.toContain('data-css-switch');
    expect(html).not.toContain('<input');
    expect(html).not.toContain('<button');
    // It still moves only for visitors who don't ask for less motion.
    expect(html).toContain('motion-safe:animate-[levuche-marquee');
  }
  expect(logos).not.toContain('Stop the moving logos');
  // The check still refuses any other tick box outside a form.
  expect(noScriptProblems('<input type="checkbox"/>')).toEqual(['a <input>']);
});

test('a contact form and a newsletter band post to the page they are on', () => {
  const contact = draw('contact-form', { title: 'Write', action: '?form=b1' });
  expect(noScriptProblems(contact)).toEqual([]);
  expect(contact).toMatch(/<form[^>]*action="\?form=b1"[^>]*method="post"/);
  const band = draw('newsletter-band', { title: 'News', action: '?form=b2' });
  expect(noScriptProblems(band)).toEqual([]);
  // With nowhere to post (an app that hasn't set it up) both are caught.
  expect(
    noScriptProblems(draw('contact-form', { title: 'Write' }))
  ).not.toEqual([]);
  expect(
    noScriptProblems(draw('newsletter-band', { title: 'News' }))
  ).not.toEqual([]);
});

test('a newsletter tile opens its form in the page, not in a pop-up', () => {
  const html = draw('newsletter-band', {
    title: 'News',
    display: 'tile',
    action: '?form=b2',
  });
  expect(noScriptProblems(html)).toEqual([]);
  expect(html).toContain('<details data-opens="in-place"');
  expect(html).toMatch(/<summary[^>]*data-action="newsletter_open"/);
  expect(html).not.toContain('<dialog');
  expect(html).toContain('name="email"');
});

test('a newsletter tile opens on its thanks once sent, with no script (ui#264)', () => {
  const tile = (status?: string) =>
    draw('newsletter-band', {
      title: 'News',
      display: 'tile',
      action: '?form=b2',
      ...(status ? { status } : {}),
    });
  expect(tile()).not.toMatch(/<details[^>]*\sopen/);
  for (const status of ['sent', 'error']) {
    const html = tile(status);
    expect(html).toMatch(/<details[^>]*\sopen=""/);
    expect(noScriptProblems(html)).toEqual([]);
  }
});

test('a locked link opens under its button: a link for an age check or a warning, a posted code', () => {
  const age = draw('locked-link', {
    label: 'The tasting notes',
    mode: 'age',
    minAge: 21,
    href: 'https://example.com/notes',
  });
  expect(noScriptProblems(age)).toEqual([]);
  expect(age).toContain('Are you 21 or older?');
  expect(age).toMatch(/<a[^>]*href="https:\/\/example.com\/notes"/);
  expect(age).not.toContain('<dialog');

  const warning = draw('locked-link', {
    label: 'Behind the scenes',
    mode: 'warning',
    href: 'https://example.com/bts',
    message: 'Flashing lights.',
  });
  expect(noScriptProblems(warning)).toEqual([]);
  expect(warning).toContain('Flashing lights.');
  expect(warning).toContain('href="https://example.com/bts"');

  const code = draw('locked-link', {
    label: 'Early access',
    mode: 'code',
    unlockAction: '?unlock=b1',
  });
  expect(noScriptProblems(code)).toEqual([]);
  expect(code).toMatch(/<form[^>]*action="\?unlock=b1"[^>]*method="post"/);
  expect(code).toContain('name="code"');
  // The link's address is never in the page.
  expect(code).not.toContain('example.com');
  expect(code).not.toContain('<details data-opens="in-place" open');

  // The app sent the visitor back: the box is open, with the words for it.
  const wrong = draw('locked-link', {
    label: 'Early access',
    mode: 'code',
    unlockAction: '?unlock=b1',
    unlockFailed: true,
  });
  expect(wrong).toContain('<details data-opens="in-place" open=""');
  expect(wrong).toContain('That code didn');

  // With nowhere to post, a code can't work with no script, and is caught.
  expect(
    noScriptProblems(draw('locked-link', { label: 'Early', mode: 'code' }))
  ).not.toEqual([]);
});

test('a local time with no clock shows the place, never dashes', () => {
  const html = draw('local-time', { city: 'mumbai' });
  expect(html).toContain('data-no-clock=""');
  expect(html).toContain('Mumbai');
  expect(html).not.toContain('--:--');
  // Said once: not again on the line under it.
  expect(html.match(/Mumbai/g)).toHaveLength(1);
  // With a clock (the app's, or the browser's once it runs) it's the time.
  const ticking = draw('local-time', {
    city: 'mumbai',
    now: Date.UTC(2026, 11, 7, 6, 30),
    live: false,
  });
  expect(ticking).toContain('<time');
  expect(ticking).not.toContain('data-no-clock');
});

test('the check asks for the browser’s own player on sound and video', () => {
  expect(noScriptProblems('<video src="/v.mp4"></video>')).toEqual([
    'a <video> with no controls',
  ]);
  expect(noScriptProblems('<audio src="/a.mp3"></audio>')).toEqual([
    'a <audio> with no controls',
  ]);
  expect(noScriptProblems('<video controls="" src="/v.mp4"></video>')).toEqual(
    []
  );
  expect(
    noScriptProblems(
      '<details><summary class="rounded-site-button">Open</summary></details>'
    )
  ).toEqual([]);
});

test('a summary promises playing in place only where a live page plays it (website#434)', () => {
  // What plays on a live page is the browser's own <video> or <audio>, or
  // another site's player that a press on its cover opens in place
  // (ui#495). Every other block's summary says what visitors really get,
  // such as a button that opens the service.
  const promises =
    /\bplay(s|ed|er|ing)?\b|in place|in the page|on your page|pop-up/;
  const plays = /<(video|audio)\b|<details[^>]*data-player="in-place"/;
  const overpromise = BLOCKS.filter((block) => {
    const html = liveHtml(block);
    return promises.test(block.summary) && !plays.test(html);
  }).map((block) => `${block.id}: ${block.summary}`);
  expect(overpromise).toEqual([]);
  // And the other way round: a section whose live page plays another
  // site's player in place says so, not that it opens the service.
  const undersold = BLOCKS.filter(
    (block) =>
      /data-player="in-place"/.test(liveHtml(block)) &&
      /\bopens\b/.test(block.summary)
  ).map((block) => `${block.id}: ${block.summary}`);
  expect(undersold).toEqual([]);
});

test('another site’s player plays in place on a live page (ui#495)', () => {
  const html = draw('youtube-video', {
    video: 'https://www.youtube.com/watch?v=M7lc1UVf-VE',
    title: 'How tea came to India',
  });
  // The cover is the summary of a <details>; the press that opens it needs
  // no script, and the player is inside, not yet drawn.
  expect(html).toMatch(
    /<details[^>]*data-player="in-place"[^>]*><summary[^>]*data-action="[^"]+"[^>]*aria-label="[^"]*How tea came to India"/
  );
  expect(html).toMatch(
    /<summary[\s\S]*<\/summary><object[^>]*data="https:\/\/www\.youtube-nocookie\.com\/embed\/M7lc1UVf-VE/
  );
  expect(html).not.toMatch(/<details[^>]* open/);
  expect(html).not.toContain('<iframe');
  expect(noScriptProblems(html)).toEqual([]);
  // Only the fixed players pass: any other <object> still needs a script.
  expect(
    noScriptProblems(
      '<object data="https://evil.example/embed" type="text/html"></object>'
    )
  ).toEqual(['a <object>']);
  expect(
    noScriptProblems(
      '<object data="https://www.youtube-nocookie.com/v/x" type="application/x-shockwave-flash"></object>'
    )
  ).toEqual(['a <object>']);
});
