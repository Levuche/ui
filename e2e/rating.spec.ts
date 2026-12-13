import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from '@playwright/test';
import { Rating } from '../src/molecules/rating';
import { Testimonials } from '../src/organisms/trust';
import { ReviewSummary } from '../src/organisms/feeds';

/*
 * A star rating is read once, as words ("4 out of 5 stars"), and never star
 * by star (ui#304). The stars are drawn inside one named picture, and each
 * star, whole or part filled, is hidden from screen readers.
 */

const draw = (type: never, props: Record<string, unknown>) =>
  renderToStaticMarkup(createElement(type, props as never));

/** Every svg in the HTML, and whether each is hidden. */
const svgs = (html: string) =>
  [...html.matchAll(/<svg\b[^>]*>/g)].map((m) => m[0]);

test('a rating is one picture named in words, with every star hidden', () => {
  for (const value of [5, 4, 4.8, 3.25, 0]) {
    const html = draw(Rating as never, { value });
    // One named picture, the only role in it.
    expect(html.match(/role="img"/g), String(value)).toHaveLength(1);
    expect(html).toMatch(/^<span role="img" aria-label="[^"]+ out of 5 stars"/);
    const stars = svgs(html);
    expect(stars.length, String(value)).toBeGreaterThanOrEqual(5);
    for (const star of stars) {
      expect(star, String(value)).toContain('aria-hidden="true"');
      expect(star).toContain('focusable="false"');
      expect(star).not.toContain('role=');
      expect(star).not.toContain('aria-label');
    }
    // Nothing inside has words a screen reader could find.
    expect(html.replace(/<[^>]+>/g, '').trim()).toBe('');
  }
});

test('testimonials read each rating once, as words', () => {
  const html = draw(Testimonials as never, {
    items: [
      { quote: 'Lovely work.', name: 'Sam', rating: 5 },
      { quote: 'Quick and kind.', name: 'Ari', rating: 4 },
    ],
  });
  expect(html.match(/role="img"/g)).toHaveLength(2);
  expect(html).toContain('aria-label="5 out of 5 stars"');
  expect(html).toContain('aria-label="4 out of 5 stars"');
  for (const star of svgs(html)) expect(star).toContain('aria-hidden="true"');
});

test('a review summary reads its score and each review’s stars once', () => {
  const html = draw(ReviewSummary as never, {
    attribution: 'Reviews from a review site',
    data: {
      rating: 4.8,
      count: 120,
      url: 'https://example.com/reviews',
      reviews: [{ author: 'Sam', rating: 5, text: 'Lovely.' }],
    },
  });
  expect(html).toContain('aria-label="4.8 out of 5 stars"');
  expect(html).toContain('aria-label="5 out of 5 stars"');
  for (const star of svgs(html)) expect(star).toContain('aria-hidden="true"');
});
