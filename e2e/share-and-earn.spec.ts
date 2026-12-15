import { expect, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  CreatorTheme,
  SHARE_AND_EARN_LABELS,
  ShareAndEarn,
  affiliateRate,
  cleanAffiliateProgram,
} from '../src';
import { BLOCKS } from '../src/system/registry';
import { noScriptProblems } from '../src/system/no-script';
import { WORDS_DE } from '../src/system/words/de';
import { WORDS_ES } from '../src/system/words/es';
import { WORDS_FR } from '../src/system/words/fr';
import { WORDS_HI } from '../src/system/words/hi';
import { WORDS_PT } from '../src/system/words/pt';

/*
 * The Share and earn card (ui#430): invites fans to join the creator's own
 * affiliate program, with one link to its join page in the app. Drawn to a
 * string, as a live page is.
 */

const JOIN = 'https://app.levuche.com/affiliates/join/p_1';

const card = (props: Record<string, unknown> = {}) =>
  renderToStaticMarkup(
    createElement(ShareAndEarn, {
      program: { joinHref: JOIN, rate: 20 },
      ...props,
    })
  );

const links = (html: string) =>
  [...html.matchAll(/<a [^>]*href="([^"]*)"/g)].map((match) => match[1]);

test('it is in the registry as a free offer drawn on the server', () => {
  const block = BLOCKS.find((entry) => entry.id === 'share-and-earn');
  expect(block?.component).toBe('ShareAndEarn');
  expect(block?.group).toBe('offers');
  expect(block?.pack).toBe('core');
  expect(block?.client).toBe(false);
  expect(block!.settings.map((field) => field.name)).toEqual([
    'title',
    'highlight',
    'detail',
    'buttonLabel',
    'labels',
  ]);
  // The join page and the rate are set up in the app, never typed.
  expect(block!.appOnly).toEqual(['program', 'locale', 'headingAs']);
});

test('the press is one link to the join page, with no form and no script', () => {
  const html = card();
  expect(html).toContain('data-block="share-and-earn"');
  expect(links(html)).toEqual([JOIN]);
  expect(html).toContain('data-action="affiliate_join"');
  expect(html).not.toContain('<form');
  expect(html).not.toContain('<button');
  expect(noScriptProblems(html)).toEqual([]);
});

test('the default words: title, rate and how fans get in', () => {
  const open = card();
  expect(open).toContain('>Share and earn<');
  expect(open).toContain('Earn 20% on every sale you bring');
  expect(open).toContain('Join the program');
  const approval = card({
    program: { joinHref: JOIN, rate: 20, joining: 'approval' },
  });
  expect(approval).toContain('Apply to join');
  expect(approval).not.toContain('Join the program');
  // A way in the card doesn't know reads as open.
  expect(card({ program: { joinHref: JOIN, joining: 'invite' } })).toContain(
    'Join the program'
  );
});

test('the creator’s own words win over the defaults', () => {
  const html = card({
    title: 'Earn with my presets',
    highlight: 'presets',
    detail: 'Share them with friends.\nGet paid every month.',
    buttonLabel: 'Become a partner',
    program: { joinHref: JOIN, rate: 20, joining: 'approval' },
  });
  expect(html).not.toContain('Share and earn');
  expect(html).toContain('Earn with my');
  expect(html).toContain('<em');
  expect(html).toContain('Share them with friends.\nGet paid every month.');
  expect(html).toContain('Become a partner');
  expect(html).not.toContain('Apply to join');
  // Only spaces is the same as empty.
  const blank = card({ title: '  ', buttonLabel: ' ', detail: ' ' });
  expect(blank).toContain('>Share and earn<');
  expect(blank).toContain('Join the program');
  expect(blank).not.toContain('data-part="detail"');
});

test('each creator part is marked for editing in place', () => {
  const html = card({ detail: 'Share them.' });
  expect(html).toContain('data-edit="title"');
  expect(html).toContain('data-edit="detail"');
  expect(html).toContain('data-edit="buttonLabel"');
});

test('a title is a heading, h3 unless the app says otherwise', () => {
  expect(card()).toMatch(/<h3 [^>]*data-part="title"/);
  expect(card({ headingAs: 'h2' })).toMatch(/<h2 [^>]*data-part="title"/);
});

test('no program, or no safe join page, shows nothing', () => {
  expect(card({ program: undefined })).toBe('');
  expect(card({ program: null })).toBe('');
  expect(card({ program: 'p_1' })).toBe('');
  expect(card({ program: {} })).toBe('');
  for (const joinHref of [
    'javascript:alert(1)',
    'http://app.levuche.com/affiliates/join/p_1',
    'mailto:me@example.com',
    'tel:+15550100',
    '//evil.example/join',
    '/\\evil.example',
    'https://good.example@evil.example/join',
    ' ',
    42,
  ]) {
    expect(card({ program: { joinHref, rate: 20 } }), String(joinHref)).toBe(
      ''
    );
  }
  // A path on this same site is fine, as the app may serve the page there.
  expect(links(card({ program: { joinHref: '/join/p_1' } }))).toEqual([
    '/join/p_1',
  ]);
});

test('a rate that can’t be right is left out, and the rest still shows', () => {
  for (const rate of [0, -5, 101, Number.NaN, Infinity, '20', null]) {
    const html = card({ program: { joinHref: JOIN, rate } });
    expect(html, String(rate)).not.toContain('Earn ');
    expect(links(html)).toEqual([JOIN]);
  }
  expect(card({ program: { joinHref: JOIN, rate: 100 } })).toContain(
    'Earn 100%'
  );
  expect(card({ program: { joinHref: JOIN, rate: 12.46 } })).toContain(
    'Earn 12.5%'
  );
});

test('the cleaner keeps only what the card can show', () => {
  expect(
    cleanAffiliateProgram({
      joinHref: ` ${JOIN} `,
      rate: 7.25,
      joining: 'approval',
      payout: 'wise',
    })
  ).toEqual({ joinHref: JOIN, rate: 7.3, joining: 'approval' });
  expect(cleanAffiliateProgram({ joinHref: JOIN, joining: 'invite' })).toEqual({
    joinHref: JOIN,
  });
  expect(affiliateRate(10, 'not a language tag!')).toBeUndefined();
});

test('the words follow the page language, in all six', () => {
  const cases = [
    ['de', WORDS_DE],
    ['es', WORDS_ES],
    ['fr', WORDS_FR],
    ['hi', WORDS_HI],
    ['pt', WORDS_PT],
  ] as const;
  for (const [language, words] of cases) {
    const html = renderToStaticMarkup(
      createElement(
        CreatorTheme,
        { theme: { language }, words },
        createElement(ShareAndEarn, {
          program: { joinHref: JOIN, rate: 12.5, joining: 'approval' },
        })
      )
    );
    const own = words.shareAndEarn;
    expect(html, language).toContain(own.title);
    expect(html, language).toContain(own.apply);
    // The rate in that language's way of writing a percent.
    const rate = new Intl.NumberFormat(language, {
      style: 'percent',
      maximumFractionDigits: 1,
    }).format(0.125);
    expect(html, language).toContain(
      own.rate.replace('{percent}', rate).replace(/'/g, '&#x27;')
    );
  }
  expect(SHARE_AND_EARN_LABELS.title).toBe('Share and earn');
});

test('labels change one word and keep the rest', () => {
  const html = card({ labels: { join: 'Count me in' } });
  expect(html).toContain('Count me in');
  expect(html).toContain('Share and earn');
});
