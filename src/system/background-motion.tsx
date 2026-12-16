'use client';

import { useEffect, useRef, useState } from 'react';
import { BACKGROUND_POSITIONS, type BackgroundMotion } from './background';
import { cn } from './cn';
import { isSafeMediaSrc } from './href';
import { cssImageUrl } from './image';
import { useHydrated } from './locale';
import { usePageWords } from './page-words';

/** What a background's pause button says to screen readers. */
export type BackgroundPauseLabels = {
  /** Said while it moves. */
  pause: string;
  /** Said while it's paused. */
  play: string;
};

/**
 * The pause button's look, as MotionToggle's (the moving strips' pause
 * button), over a fill of its own so it shows on any background.
 */
const LOOK =
  'text-site-text size-control bg-site-surface/85 border-site-border inline-flex flex-none cursor-pointer items-center justify-center rounded-full border border-solid p-0 shadow-sm backdrop-blur-md';

/** MotionToggle's icons, drawn here, as the system can't use atoms. */
const Pause = ({ className }: { className?: string }) => (
  <svg
    width={18}
    height={18}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    aria-hidden="true"
    focusable="false"
    className={className}
  >
    <path d="M9 5v14M15 5v14" />
  </svg>
);
const Play = ({ className }: { className?: string }) => (
  <svg
    width={18}
    height={18}
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    focusable="false"
    className={className}
  >
    <path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5z" />
  </svg>
);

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
 * The pause button for a background that keeps moving, a drift or a
 * video's clip, as WCAG 2.2.2 asks for anything that moves for more than
 * five seconds. A section's sits at its bottom end, in a row of its own so
 * it never covers the words; the page's sits in the bottom end corner of
 * the screen and pauses every moving background on the page. Before the
 * page runs a script it's a tick box that pauses with CSS alone (see
 * tokens.css), as MotionToggle is; hidden for visitors who ask for less motion, as nothing
 * moves for them. For a visitor whose device asks to save data, a clip
 * stops loading and its still takes its place. While the tab is hidden,
 * a clip that was playing stops, and plays on when the visitor is back.
 */
export function BackgroundPause({
  page = false,
  labels,
}: {
  /** The page's own button, fixed to the screen's corner. */
  page?: boolean;
  labels?: Partial<BackgroundPauseLabels>;
}) {
  const words = usePageWords('background', labels);
  const hydrated = useHydrated();
  const box = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(true);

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
  // start again, so a clip paused with its button stays paused. A drift
  // needs nothing: browsers don't run CSS animations in a hidden tab.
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

  const toggle = () => {
    const next = !playing;
    setPlaying(next);
    box.current?.parentElement
      ?.querySelectorAll<HTMLVideoElement>(CLIPS)
      .forEach((clip) => {
        if (next) clip.play().catch(() => undefined);
        else clip.pause();
      });
  };

  return (
    <div
      ref={box}
      data-background-pause=""
      data-paused={playing ? undefined : ''}
      className={cn(
        'motion-reduce:hidden',
        page ? 'fixed end-3 bottom-3 z-40' : 'flex justify-end'
      )}
    >
      {hydrated ? (
        <button
          type="button"
          aria-label={playing ? words.pause : words.play}
          data-action={playing ? 'background_pause' : 'background_play'}
          onClick={toggle}
          className={LOOK}
        >
          {playing ? <Pause /> : <Play />}
        </button>
      ) : (
        <label
          className={cn(
            LOOK,
            'relative has-focus-visible:outline-2 has-focus-visible:outline-offset-2'
          )}
        >
          <input
            type="checkbox"
            data-css-switch=""
            aria-label={words.pause}
            className="peer absolute inset-0 m-0 size-full cursor-pointer opacity-0"
          />
          <Pause className="peer-checked:hidden" />
          <Play className="hidden peer-checked:block" />
        </label>
      )}
    </div>
  );
}
