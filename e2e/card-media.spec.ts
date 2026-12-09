import { expect, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import {
  CARD_MEDIA_PLACES,
  CARD_MEDIA_SETTING,
  CARD_MEDIA_SIZES,
  CARD_MEDIA_TYPES,
  cleanCardMedia,
  settingsToJsonSchema,
  type CardMedia,
} from '../src';
import {
  BLOCKS,
  BLOCK_COMPONENT,
  appProps,
  sampleProps,
  withBuyLinks,
} from './setting-samples';

/* Media beside a card's words (C4): a picture, icon, photo, stack or fan. No browser. */

/** The cards that take the shared media group. */
const CARDS = [
  'action-card',
  'featured-link',
  'link-card',
  'booking-card',
  'membership-card',
  'text-block',
];

const block = (id: string) => {
  const found = BLOCKS.find((b) => b.id === id);
  if (!found) throw new Error(`No block ${id}`);
  return found;
};

/** A card's HTML with its sample settings, and `media` as given. */
function render(id: string, media?: unknown, extra: object = {}) {
  const info = block(id);
  const props: Record<string, unknown> = {
    ...appProps(info),
    ...withBuyLinks(info, sampleProps(info.settings, info.id)),
    ...extra,
  };
  delete props.media;
  if (media !== undefined) props.media = media;
  return renderToString(createElement(BLOCK_COMPONENT(info), props));
}

/** Whether any link holds another link, which HTML doesn't allow. */
function linkInLink(html: string) {
  let depth = 0;
  for (const tag of html.matchAll(/<(\/?)a[\s>]/g)) {
    depth += tag[1] ? -1 : 1;
    if (depth > 1) return true;
  }
  return false;
}

/** Where the card's own title starts in its HTML. */
const titleAt = (id: string, html: string) =>
  html.indexOf(id === 'text-block' ? 'data-edit="text"' : 'data-edit="title"');

const PICTURE: CardMedia = {
  type: 'picture',
  src: 'https://example.com/cover.jpg',
  alt: 'The album cover',
};
const THREE = [
  { src: 'https://example.com/a.jpg', alt: 'First guide' },
  { src: 'https://example.com/b.jpg' },
  { src: 'https://example.com/c.jpg', alt: 'Third guide' },
];

test('the cards named take the shared media group, and only those', () => {
  for (const info of BLOCKS) {
    const takes = info.settings.some((field) => field === CARD_MEDIA_SETTING);
    expect(takes, info.id).toBe(CARDS.includes(info.id));
  }
});

test('a card with no media draws exactly as before', () => {
  for (const id of CARDS) {
    const before = render(id);
    expect(before, id).not.toContain('data-card-media');
    expect(before, id).not.toContain('media.src');
    for (const none of [
      null,
      'picture',
      42,
      [],
      [PICTURE],
      { type: 'video', src: 'https://example.com/x.jpg' },
      { type: 'stack' },
      { type: 'covers', covers: [] },
      { type: 'covers', covers: 'nope' },
      { type: 'stack', covers: [null, 7] },
      { type: 'icon' },
      { type: 'icon', icon: '   ' },
      { type: 'photo' },
      {},
    ]) {
      expect(render(id, none), `${id} ${JSON.stringify(none)}`).toBe(before);
    }
  }
});

test('an action card saved before keeps its look: after the words, the same sizes', () => {
  const picture = render('action-card', {
    type: 'picture',
    src: 'https://example.com/p.jpg',
  });
  expect(picture).not.toContain('data-card-media');
  expect(picture).toMatch(/<\/div><img [^>]*size-18 flex-none/);
  const covers = render('action-card', { type: 'covers', covers: THREE });
  expect(covers).toContain('relative isolate block h-20 w-24 flex-none');
  expect(covers.match(/ring-site-surface absolute top-1 w-13/g)).toHaveLength(
    3
  );
  // Left out, the type is a photo, as the action card always drew it.
  const photo = render('action-card', { name: 'Gui Paulino', live: true });
  expect(photo).toContain('width:64px;height:64px');
  expect(photo).toContain('>GP<');
  expect(photo).toContain('aria-label="Live now"');
});

test('every card draws each kind, read by its alt text or skipped', () => {
  for (const id of CARDS) {
    const picture = render(id, PICTURE);
    expect(picture, id).toContain('src="https://example.com/cover.jpg"');
    expect(picture, id).toContain('alt="The album cover"');
    expect(picture, id).toContain('data-edit="media.src"');

    const icon = render(id, { type: 'icon', icon: '📦' });
    expect(icon, id).toContain('data-card-media-icon=""');
    expect(icon, id).toMatch(
      /<span aria-hidden="true" data-part="icon" data-edit="media.icon" data-edit-kind="text">📦<\/span>/
    );

    const logo = render(id, {
      type: 'icon',
      icon: '📦',
      src: 'https://example.com/logo.png',
    });
    expect(logo, id).toContain('src="https://example.com/logo.png"');
    expect(logo, id).toContain('object-contain');
    expect(logo, id).not.toContain('📦');

    const photo = render(id, { type: 'photo', name: 'Gui Paulino' });
    expect(photo, id).toContain('>GP<');

    const stack = render(id, { type: 'stack', covers: THREE });
    expect(stack, id).toContain('data-card-media-stack=""');
    expect(stack.match(/data-edit="media\.covers\.\d\.src"/g), id).toHaveLength(
      3
    );
    expect(stack, id).toContain('alt="First guide"');
    expect(stack, id).toContain('alt="Third guide"');

    // A fan takes three at most.
    const fan = render(id, {
      type: 'covers',
      covers: [...THREE, { src: 'https://example.com/d.jpg' }],
    });
    expect(fan, id).toContain('rotate-8');
    expect(fan, id).not.toContain('https://example.com/d.jpg');
    expect(linkInLink(fan), `${id}: a link inside a link`).toBe(false);
  }
});

test('the media sits before the words, after them or on top', () => {
  for (const id of CARDS) {
    for (const place of CARD_MEDIA_PLACES) {
      const html = render(id, { ...PICTURE, place });
      const media = html.indexOf('data-edit="media.src"');
      const title = titleAt(id, html);
      expect(media, `${id} ${place}`).toBeGreaterThan(-1);
      expect(title, `${id} ${place}`).toBeGreaterThan(-1);
      if (place === 'end') expect(media, id).toBeGreaterThan(title);
      else expect(media, `${id} ${place}`).toBeLessThan(title);
      if (id !== 'link-card') {
        expect(html, `${id} ${place}`).toContain(`data-card-media="${place}"`);
      }
    }
    // Left unset: after the words on an action card, before them elsewhere.
    const usual = render(id, PICTURE);
    const before = usual.indexOf('data-edit="media.src"') < titleAt(id, usual);
    expect(before, id).toBe(id !== 'action-card');
  }
});

test('each size draws the media at its own size', () => {
  const sizes = CARD_MEDIA_SIZES.map((size) =>
    render('booking-card', { ...PICTURE, size })
  );
  expect(sizes[0]).toContain('size-12 flex-none');
  expect(sizes[1]).toContain('size-18 flex-none');
  expect(sizes[2]).toContain('size-24 flex-none');
  expect(new Set(sizes).size).toBe(3);
});

test('a link card keeps one link and drops its preview picture for the media', () => {
  const html = render('link-card', PICTURE, {
    look: 'preview',
    image: 'https://example.com/preview.jpg',
    actions: [],
  });
  expect(html).toContain('https://example.com/cover.jpg');
  expect(html).not.toContain('https://example.com/preview.jpg');
  expect(html.match(/<a /g)).toHaveLength(1);
  // The media is inside the link, so it's spans and pictures only.
  const link = html.slice(html.indexOf('<a '), html.indexOf('</a>'));
  expect(link).toContain('data-edit="media.src"');
  expect(link).not.toMatch(/<div/);
});

test('a featured link and a booking card hold the media inside their own parts', () => {
  const featured = render('featured-link', PICTURE);
  const link = featured.slice(
    featured.indexOf('<a '),
    featured.indexOf('</a>')
  );
  expect(link).toContain('data-edit="media.src"');
  expect(link).not.toMatch(/<div/);
  // The media takes the place of the booking card's own small picture.
  const booking = render('booking-card', PICTURE, {
    image: 'https://example.com/me.jpg',
  });
  expect(booking).not.toContain('https://example.com/me.jpg');
  expect(booking).toContain('https://example.com/cover.jpg');
});

test('a picture a page may not load is no picture', () => {
  const clean = cleanCardMedia({
    type: 'stack',
    src: 'javascript:alert(1)',
    covers: [
      { src: 'javascript:alert(1)' },
      { src: 'https://example.com/a.jpg' },
    ],
  });
  expect(clean?.src).toBeNull();
  expect(clean?.covers.map((cover) => cover.src)).toEqual([
    null,
    'https://example.com/a.jpg',
  ]);
  for (const id of CARDS) {
    const html = render(id, {
      type: 'picture',
      src: 'javascript:alert(1)',
    });
    expect(html, id).not.toContain('javascript:');
  }
  // An icon whose only logo can't load, and no emoji, shows nothing.
  expect(cleanCardMedia({ type: 'icon', src: 'javascript:x' })).toBeNull();
});

test('agents are told the same group, in plain JSON Schema', () => {
  for (const id of CARDS) {
    const schema = settingsToJsonSchema(block(id).settings);
    const media = schema.properties?.media;
    expect(media?.type, id).toBe('object');
    expect(media?.additionalProperties, id).toBe(false);
    expect(media?.properties?.type?.enum, id).toEqual([...CARD_MEDIA_TYPES]);
    expect(media?.properties?.place?.enum, id).toEqual([...CARD_MEDIA_PLACES]);
    expect(media?.properties?.size?.enum, id).toEqual([...CARD_MEDIA_SIZES]);
    expect(media?.properties?.covers?.maxItems, id).toBe(3);
    // Every part is optional, so a page without it is unchanged.
    expect(schema.required ?? [], id).not.toContain('media');
    expect(media?.required ?? [], id).toEqual([]);
    // Editor hints never reach the schema.
    expect(JSON.stringify(media), id).not.toContain('"when"');
  }
});
