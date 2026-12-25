'use client';

import { useEffect, useRef } from 'react';
import { BACKGROUND_POSITIONS, type BackgroundMotion } from './background';
import { isSafeMediaSrc } from './href';
import { cssImageUrl } from './image';

/**
 * Words a background's pause button used to say to screen readers. The
 * button is gone (ui#482); the type stays so saved settings still load.
 */
export type BackgroundPauseLabels = {
  /** Said while it moves. */
  pause: string;
  /** Said while it's paused. */
  play: string;
};

/** The clips of video backgrounds inside a block or page. */
const CLIPS = '[data-background-video-layer] video';

/** A focal point as pictureFocus writes it: "30% 20%", each 0 to 100. */
const FOCUS_POSITION = /^(100|\d{1,2}(\.\d)?)% (100|\d{1,2}(\.\d)?)%$/;

/** Text made safe to sit inside an HTML attribute in double quotes. */
const attribute = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

/**
 * The clip of a video background (ui#367), under the words: muted, round
 * and round, inline on phones, with its still as the poster. It's written
 * as HTML so the page's HTML carries `muted` (React leaves it out), which
 * browsers ask for before a clip may play by itself, with no script. The
 * clip is only fetched for visitors who don't ask for less motion, where
 * the browser reads the <source>'s media. It checks what it's given
 * again, so a caller that skips cleanBackground can't put HTML in: a
 * still or clip that isn't a safe address draws nothing, and a position
 * that isn't one of the five words or a focal point ("30% 20%") is the
 * centre.
 */
export function BackgroundVideo({
  video,
}: {
  video: NonNullable<BackgroundMotion['video']>;
}) {
  const still = typeof video?.still === 'string' ? video.still.trim() : '';
  const src = typeof video?.src === 'string' ? video.src.trim() : '';
  if (
    !cssImageUrl(still) ||
    /[\s"'<>]/.test(still) ||
    !isSafeMediaSrc(src, 'video') ||
    /[\s"'<>]/.test(src)
  ) {
    return null;
  }
  const position =
    (BACKGROUND_POSITIONS as readonly string[]).includes(video.position) ||
    FOCUS_POSITION.test(String(video.position))
      ? video.position
      : 'center';
  const html =
    `<video autoplay muted loop playsinline disablepictureinpicture disableremoteplayback preload="auto"` +
    ` poster="${attribute(still)}" style="object-position:${position}">` +
    `<source src="${attribute(src)}" media="(prefers-reduced-motion: no-preference)">` +
    `</video>`;
  return (
    <span
      aria-hidden="true"
      data-background-video-layer=""
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

/**
 * The marker a background that keeps moving, a drift or a video's clip,
 * sits beside. It shows nothing: the owner asked for no pause button on
 * any moving part (ui#482), so the motion keeps running. Visitors who ask
 * for less motion still see none, as the drift and the clip only run for
 * prefers-reduced-motion: no-preference (see tokens.css). The drift's CSS
 * looks for this marker, so it stays in the page. For a visitor whose
 * device asks to save data, a clip stops loading and its still takes its
 * place. While the tab is hidden, a clip that was playing stops, and plays
 * on when the visitor is back.
 */
export function BackgroundPause({
  page = false,
  labels,
}: {
  /** The page's own marker, for the page's background. */
  page?: boolean;
  /** No longer used: there's no button to label. */
  labels?: Partial<BackgroundPauseLabels>;
}) {
  void page;
  void labels;
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scope = box.current?.parentElement;
    const saving = (
      navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection?.saveData;
    if (!scope || !saving) return;
    scope
      .querySelectorAll<HTMLElement>('[data-background-video-layer]')
      .forEach((layer) => {
        const clip = layer.querySelector('video');
        clip?.pause();
        clip?.querySelectorAll('source').forEach((source) => source.remove());
        clip?.load();
        layer.hidden = true;
      });
  }, []);

  // A clip stops while the visitor's tab is hidden and goes on when they
  // come back, so a page left open in a tab doesn't keep playing a video
  // nobody sees. Only the clips that were playing stop, and only those
  // start again. A drift needs nothing: browsers don't run CSS animations
  // in a hidden tab.
  useEffect(() => {
    const scope = box.current?.parentElement;
    if (!scope) return;
    const onVisibility = () => {
      const clips = scope.querySelectorAll<HTMLVideoElement>(CLIPS);
      if (document.visibilityState === 'hidden') {
        clips.forEach((clip) => {
          if (clip.paused) return;
          clip.dataset.hiddenPause = '';
          clip.pause();
        });
        return;
      }
      clips.forEach((clip) => {
        if (clip.dataset.hiddenPause === undefined) return;
        delete clip.dataset.hiddenPause;
        clip.play().catch(() => undefined);
      });
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  return <div ref={box} data-background-pause="" hidden aria-hidden="true" />;
}
