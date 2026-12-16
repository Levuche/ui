import { expect, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { Avatar } from '../src/atoms/avatar';
import {
  backgroundMotion,
  backgroundProps,
  BackgroundVideo,
  Collection,
  isSavedPicture,
  pageBackgroundProps,
  pictureFocus,
  picturePosition,
  Thumb,
  type SettingField,
} from '../src';
import { fitsSetting } from '../src/system/settings';

/*
 * A picture's focal point (ui#326): the point to keep in view when a
 * picture is cropped to fit, saved with the picture and drawn as
 * object-position at every size. A page saved before draws the same.
 */

const SRC = 'https://example.com/chai.jpg';

test('the focal point is a pair of percents, or nothing', () => {
  expect(pictureFocus(SRC)).toBeUndefined();
  expect(pictureFocus({ src: SRC })).toBeUndefined();
  expect(pictureFocus({ src: SRC, focus: { x: 30, y: 20 } })).toBe('30% 20%');
  // The middle is as before, so nothing is written.
  expect(pictureFocus({ src: SRC, focus: { x: 50, y: 50 } })).toBeUndefined();
  // Outside 0 to 100 is brought inside; junk is dropped.
  expect(pictureFocus({ src: SRC, focus: { x: -5, y: 140 } })).toBe('0% 100%');
  expect(pictureFocus({ src: SRC, focus: { x: 12.345, y: 0 } })).toBe(
    '12.3% 0%'
  );
  for (const focus of [
    null,
    'top',
    { x: '30', y: 20 },
    { x: Number.NaN, y: 2 },
    { x: 3 },
    [10, 20],
  ]) {
    expect(
      pictureFocus({ src: SRC, focus } as never),
      JSON.stringify(focus)
    ).toBeUndefined();
  }
});

test('a picture saved before draws exactly as before', () => {
  const draw = (src: unknown) =>
    renderToString(createElement(Thumb, { src: src as never, alt: 'Chai' }));
  const before = draw(SRC);
  expect(before).not.toContain('object-position');
  expect(draw({ src: SRC })).toBe(before);
  expect(draw({ src: SRC, focus: { x: 50, y: 50 } })).toBe(before);
  expect(draw({ src: SRC, focus: 'junk' })).toBe(before);
});

test('a card, an avatar and a collection keep the focal point in view', () => {
  const focus = { x: 25, y: 10 };
  expect(
    renderToString(createElement(Thumb, { src: { src: SRC, focus }, alt: '' }))
  ).toContain('object-position:25% 10%');
  expect(
    renderToString(
      createElement(Avatar, {
        src: { src: SRC, focus },
        alt: 'Asha',
        size: 64,
      } as never)
    )
  ).toContain('object-position:25% 10%');
  const collection = renderToString(
    createElement(Collection, {
      itemLayout: 'grid',
      items: [{ title: 'Chai', image: { src: SRC, focus } }],
    } as never)
  );
  expect(collection).toContain('object-position:25% 10%');
  // A logo shown whole isn't cropped, so it has no focal point.
  expect(
    renderToString(
      createElement(Thumb, {
        src: { src: SRC, focus },
        alt: '',
        fit: 'contain',
      })
    )
  ).not.toContain('object-position');
});

test('a page may save a picture as an address or with its focal point', () => {
  const field = { name: 'image', label: 'Picture', type: 'picture' } as const;
  const ok = (value: unknown) => fitsSetting(field as SettingField, value);
  expect(ok(SRC)).toBe(true);
  expect(ok('')).toBe(true);
  expect(ok({ src: SRC })).toBe(true);
  expect(ok({ src: SRC, focus: { x: 0, y: 100 } })).toBe(true);
  for (const bad of [
    { src: 'javascript:alert(1)' },
    { src: SRC, focus: { x: 101, y: 0 } },
    { src: SRC, focus: { x: 1, y: 2, z: 3 } },
    { src: SRC, crop: [0, 0, 1, 1] },
    { focus: { x: 1, y: 2 } },
    [SRC],
    null,
  ]) {
    expect(ok(bad), JSON.stringify(bad)).toBe(false);
    expect(isSavedPicture(bad)).toBe(false);
  }
});

const FOCUSED = { src: SRC, focus: { x: 30, y: 20 } };

test('a picture background keeps its focal point in view, on a block and the page', () => {
  const block = backgroundProps({
    type: 'image',
    src: FOCUSED,
    position: 'top',
  });
  expect(block.style).toMatchObject({
    '--block-picture': `url("${SRC}")`,
    '--block-picture-position': '30% 20%',
  });
  const page = pageBackgroundProps({ type: 'image', src: FOCUSED });
  expect(page.style).toMatchObject({ '--page-picture-position': '30% 20%' });
  expect(picturePosition({ src: FOCUSED, position: 'bottom' })).toBe('30% 20%');
});

test('a background saved before keeps its position word', () => {
  for (const src of [
    SRC,
    { src: SRC },
    { src: SRC, focus: { x: 50, y: 50 } },
  ]) {
    expect(
      backgroundProps({ type: 'image', src, position: 'bottom' }).style
    ).toMatchObject({ '--block-picture-position': 'bottom' });
    expect(pageBackgroundProps({ type: 'image', src }).style).toMatchObject({
      '--page-picture-position': 'center',
    });
  }
  // Junk in the focal point is dropped, not written into the style.
  const junk = backgroundProps({
    type: 'image',
    src: { src: SRC, focus: { x: '1;color:red', y: 2 } } as never,
  });
  expect(junk.style).toMatchObject({ '--block-picture-position': 'center' });
});

test('a video background keeps its still and clip on the focal point', () => {
  const motion = backgroundMotion({
    type: 'video',
    src: FOCUSED,
    video: 'https://example.com/garden.mp4',
  });
  expect(motion?.video?.position).toBe('30% 20%');
  const html = renderToString(
    createElement(BackgroundVideo, { video: motion!.video! })
  );
  expect(html).toContain('object-position:30% 20%');
  // Anything else handed to it straight is the centre.
  for (const position of ['30% 20%;color:red', '1000% 2%', 'middle', '"><b>']) {
    const drawn = renderToString(
      createElement(BackgroundVideo, {
        video: { ...motion!.video!, position },
      })
    );
    expect(drawn, position).toContain('object-position:center"');
  }
});
