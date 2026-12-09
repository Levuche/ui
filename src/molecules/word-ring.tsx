'use client';

import { useId, useRef, useState, type ReactNode } from 'react';
import { cn } from '../system/cn';
import { editable } from '../system/edit';
import { useOnScreen } from '../system/effects';
import {
  motionSeconds,
  noScriptTurnSeconds,
  wordRingShape,
} from '../system/motion';
import { useHydrated } from '../system/locale';
import { MotionToggle, type MotionToggleLabels } from './motion-toggle';
import { WORDS_EN } from '../system/words/en';
import { usePageWords } from '../system/page-words';

export type WordRingLabels = MotionToggleLabels;

export const WORD_RING_LABELS: WordRingLabels = WORDS_EN.wordRing;

/**
 * Words in a ring that turns slowly around a picture, as CreatorHeader's
 * `wordRing` draws them. Once the page runs its script, it turns on with a
 * pause button and holds still while it's off screen. A page that runs no
 * script, such as a published creator page, can't pause it, so there the
 * ring turns once in under five seconds, stops on its first word and shows
 * no button. It doesn't turn for visitors who ask for less motion. Screen
 * readers hear the words once, in order; the drawn ring is hidden from them.
 */
export function WordRing({
  words,
  size,
  speed,
  separator = '•',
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
  labels?: Partial<WordRingLabels>;
  /** The words' setting path, for edit mode (see edit.ts). */
  edit?: string;
  className?: string;
  /** The picture. */
  children: ReactNode;
}) {
  const text = usePageWords('wordRing', labels);
  // useId's characters aren't all safe in a url(#id) reference.
  const pathId = `ring-${useId().replace(/[^\w-]/g, '')}`;
  const box = useRef<HTMLDivElement>(null);
  const onScreen = useOnScreen(box);
  const [playing, setPlaying] = useState(true);
  // Until the script runs, nothing can pause the ring, so it stops by itself.
  const hydrated = useHydrated();
  const shape = wordRingShape(size, words, separator);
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
          animationPlayState:
            !hydrated || (playing && onScreen) ? undefined : 'paused',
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
      {hydrated ? (
        <MotionToggle
          playing={playing}
          onToggle={() => setPlaying(!playing)}
          labels={text}
          className="bg-site-surface absolute -end-1 -bottom-1 shadow-sm"
        />
      ) : null}
    </div>
  );
}
