'use client';

import { PauseIcon, PlayIcon } from '../atoms/icons';
import { cn } from '../system/cn';
import { useHydrated } from '../system/locale';

/** What the pause button says to screen readers. */
export type MotionToggleLabels = {
  /** Said while it moves. */
  pause: string;
  /** Said while it's paused. */
  play: string;
};

const LOOK =
  'text-site-text size-control inline-flex flex-none cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 motion-reduce:hidden';

/**
 * The pause button every block that keeps moving shows, as WCAG 2.2.2 asks
 * for anything that moves for more than five seconds. Hidden for visitors
 * who ask for less motion, since nothing moves for them.
 *
 * A button needs a script. Until the page runs one, as on a live creator
 * page, it is a tick box drawn the same way: ticking it pauses the row with
 * CSS alone (the row's `group-has-[[data-css-switch]:checked]/motion:` class,
 * inside a `group/motion` wrapper that holds both), so
 * what moves can always be stopped (ui#149).
 */
export function MotionToggle({
  playing,
  onToggle,
  labels,
  className,
}: {
  playing: boolean;
  onToggle: () => void;
  labels: MotionToggleLabels;
  className?: string;
}) {
  const hydrated = useHydrated();
  if (!hydrated) {
    return (
      <label
        className={cn(
          LOOK,
          'relative has-focus-visible:outline-2 has-focus-visible:outline-offset-2',
          className
        )}
      >
        <input
          type="checkbox"
          data-css-switch=""
          aria-label={labels.pause}
          className="peer absolute inset-0 m-0 size-full cursor-pointer opacity-0"
        />
        <PauseIcon size={18} className="peer-checked:hidden" />
        <PlayIcon size={18} className="hidden peer-checked:block" />
      </label>
    );
  }
  return (
    <button
      type="button"
      aria-label={playing ? labels.pause : labels.play}
      data-action={playing ? 'motion_pause' : 'motion_play'}
      onClick={onToggle}
      className={cn(LOOK, className)}
    >
      {playing ? <PauseIcon size={18} /> : <PlayIcon size={18} />}
    </button>
  );
}
