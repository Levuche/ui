'use client';

import { useId, useRef, type ReactNode } from 'react';
import { cn } from '../system/cn';
import { editable } from '../system/edit';
import { useOnScreen } from '../system/effects';
import {
  motionSeconds,
  noScriptTurnSeconds,
  wordRingShape,
} from '../system/motion';
import { useHydrated } from '../system/locale';
import { type MotionToggleLabels } from './motion-toggle';
import { WORDS_EN } from '../system/words/en';

export type WordRingLabels = MotionToggleLabels;

export const WORD_RING_LABELS: WordRingLabels = WORDS_EN.wordRing;

/**
 * Words in a ring that turns slowly around a picture, as CreatorHeader's
 * `wordRing` draws them. The words sit a small gap past the photo's ring
 * (`reach`), so they never touch it. Once the page runs its script, it
 * turns on and holds still while it's off screen; there's no pause button
 * (ui#482). A page that runs no script, such as a published creator page,
 * turns it once in under five seconds and stops on its first word. It
 * doesn't turn for visitors who ask for less motion. Screen readers hear
 * the words once, in order; the drawn ring is hidden from them.
 */
export function WordRing({
  words,
  size,
  speed,
  separator = '•',
  reach = 0,
  labels,
  edit,
  className,
  children,
}: {
  words: string;
  /** The picture's width in px; the ring sits just outside it. */
  size: number;
  /** Seconds for one turn, at least 5. 24 when left out. */
  speed?: number;
  /** Drawn between each time the words go round. */
  separator?: string;
  /** How far the photo's own ring reaches past its edge, in px. */
  reach?: number;
  /** No longer used: there's no pause button to label (ui#482). */
  labels?: Partial<WordRingLabels>;
  /** The words' setting path, for edit mode (see edit.ts). */
  edit?: string;
  className?: string;
  /** The picture. */
  children: ReactNode;
}) {
  void labels;
  // useId's characters aren't all safe in a url(#id) reference.
  const pathId = `ring-${useId().replace(/[^\w-]/g, '')}`;
  const box = useRef<HTMLDivElement>(null);
  const onScreen = useOnScreen(box);
  // Until the script runs, the ring turns once and stops by itself.
  const hydrated = useHydrated();
  const shape = wordRingShape(size, words, separator, reach);
  return (
    <div
      ref={box}
      data-word-ring=""
      className={cn(
        'relative inline-grid flex-none place-items-center',
        className
      )}
      style={{ width: shape.size, height: shape.size }}
    >
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox={`0 0 ${shape.size} ${shape.size}`}
        width={shape.size}
        height={shape.size}
        data-turns={hydrated ? 'on' : 'once'}
        className={cn(
          'text-site-text absolute inset-0',
          hydrated
            ? 'motion-safe:animate-[levuche-turn_var(--ring-turn)_linear_infinite]'
            : 'motion-safe:animate-[levuche-turn_var(--ring-once)_ease-in-out_1]'
        )}
        style={{
          ['--ring-turn' as string]: `${motionSeconds(speed, 24)}s`,
          ['--ring-once' as string]: `${noScriptTurnSeconds(speed, 24)}s`,
          animationPlayState: !hydrated || onScreen ? undefined : 'paused',
        }}
      >
        <defs>
          <path id={pathId} d={shape.path} fill="none" />
        </defs>
        <text
          data-part="caption"
          {...editable(edit)}
          fill="currentColor"
          fontSize={shape.fontSize}
          fontWeight={700}
          letterSpacing="0.08em"
        >
          <textPath
            href={`#${pathId}`}
            textLength={shape.length}
            lengthAdjust="spacing"
          >
            {shape.text}
          </textPath>
        </text>
      </svg>
      {children}
      <span {...editable(edit)} className="sr-only">
        {words}
      </span>
    </div>
  );
}
