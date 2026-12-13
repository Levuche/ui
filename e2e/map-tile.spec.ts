import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from '@playwright/test';
import { BLOCKS, MapCard } from '../src';
import { WORDS_DE } from '../src/system/words/de';

/*
 * A map tile shows the place's address and hours as words (ui#300): a
 * visitor sees where and when without opening a map, a screen reader hears
 * them in the link, and search engines read them in the page.
 */

const tile = (props: Partial<Parameters<typeof MapCard>[0]> = {}) =>
  renderToStaticMarkup(
    createElement(MapCard, {
      form: 'tile',
      place: 'The studio',
      lat: 9.9658,
      lng: 76.2421,
      ...props,
    })
  );

/**
 * The words a screen reader hears: the text outside any tag, skipping
 * everything inside an `aria-hidden` element or an `svg`. It walks the tags
 * one by one and never edits the markup, so nothing is half taken out.
 */
const heard = (markup: string) => {
  const words: string[] = [];
  // How deep inside a hidden element the walk is; 0 means read.
  let hidden = 0;
  for (const piece of markup.split(/(<[^>]*>)/)) {
    if (!piece.startsWith('<')) {
      if (!hidden) words.push(piece);
      continue;
    }
    const closing = piece.startsWith('</');
    const selfClosing = piece.endsWith('/>');
    if (hidden) {
      if (closing) hidden -= 1;
      else if (!selfClosing) hidden += 1;
    } else if (
      !closing &&
      !selfClosing &&
      (piece.includes('aria-hidden="true"') || piece.startsWith('<svg'))
    ) {
      hidden = 1;
    }
    words.push(' ');
  }
  return words.join('').replace(/\s+/g, ' ').replace(/ ,/g, ',').trim();
};

const HOURS = [
  { days: 'Mon–Fri', time: '10 am – 7 pm' },
  { days: 'Sat', time: '11 am – 4 pm' },
];

test('the tile shows the address and every row of hours', () => {
  const html = tile({ address: '12 High Street, Kochi', hours: HOURS });
  expect(html).toContain('>12 High Street, Kochi</span>');
  for (const { days, time } of HOURS) {
    expect(html).toContain(`>${days}</span>`);
    expect(html).toContain(`>${time}</span>`);
  }
  // Each part keeps its edit mark, the hours at their own place in the list.
  expect(html).toContain('data-edit="address"');
  expect(html).toContain('data-edit="hours.0.days"');
  expect(html).toContain('data-edit="hours.1.time"');
});

test('the link reads where, then when, and has no name that hides them', () => {
  const html = tile({ address: '12 High Street, Kochi', hours: HOURS });
  const link = html.match(/<a [^>]*>[\s\S]*<\/a>/)![0];
  expect(link.match(/<a [^>]*>/)![0]).not.toContain('aria-label');
  expect(heard(link)).toBe(
    'Get directions to The studio, 12 High Street, Kochi Opening hours: Mon–Fri 10 am – 7 pm, Sat 11 am – 4 pm'
  );
});

test('only the address, or only the hours', () => {
  const where = tile({ address: '12 High Street' });
  expect(where).toContain('>12 High Street</span>');
  expect(where).not.toContain('Opening hours');
  const when = tile({ hours: HOURS.slice(0, 1) });
  expect(when).toContain('Opening hours');
  expect(heard(when.match(/<a [^>]*>[\s\S]*<\/a>/)![0])).toBe(
    'Get directions to The studio, Opening hours: Mon–Fri 10 am – 7 pm'
  );
});

test('blank rows and an empty address are left out', () => {
  const html = tile({
    address: '  ',
    hours: [
      { days: '', time: '' },
      { days: 'Sun', time: 'Closed' },
    ],
  });
  expect(html).not.toContain('data-edit="address"');
  expect(html).not.toContain('hours.0.');
  expect(html).toContain('data-edit="hours.1.days"');
});

test('with neither, the tile is as it was: a label and a named link', () => {
  const html = tile({ hours: [] });
  expect(html).toContain('aria-label="Get directions to The studio"');
  expect(html).toContain('overflow-hidden');
  expect(html).not.toContain('data-details');
  expect(html).not.toContain('sr-only');
});

test('a square tile with words grows to fit them; other shapes already do', () => {
  const square = tile({ address: '12 High Street' });
  const classes = square.match(/<a [^>]*class="([^"]*)"/)![1].split(' ');
  expect(classes).toEqual(
    expect.arrayContaining(['aspect-square', 'min-h-fit', 'overflow-clip'])
  );
  // min-h-fit takes the place of the square's 7rem floor.
  expect(classes).not.toContain('min-h-28');
  expect(square).not.toMatch(/<a [^>]*overflow-hidden/);
  const wide = tile({ address: '12 High Street', shape: 'wide' });
  expect(wide).toContain('overflow-clip');
  expect(wide).not.toContain('min-h-fit');
  expect(wide).toContain('min-h-[max(7rem,calc((100cqw-1rem)/2))]');
});

test('long words wrap and a long address stops at two lines', () => {
  const html = tile({ address: 'x'.repeat(200), hours: HOURS });
  expect(html).toMatch(/class="[^"]*line-clamp-2[^"]*"[^>]*>x{200}</);
  expect(html).toContain('[overflow-wrap:anywhere]');
});

test('the hours are read in the page’s language', () => {
  expect(WORDS_DE.mapCard.hours).not.toBe('Opening hours');
});

test('the editor says a tile shows the address and hours', () => {
  const map = BLOCKS.find((b) => b.id === 'map-card')!;
  const form = map.settings!.find((s) => s.name === 'form') as {
    help?: string;
  };
  expect(form.help).toContain('address and hours');
  expect(map.accessibility!.screenReader).toContain('A tile is one link');
});
