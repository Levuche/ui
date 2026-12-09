'use client';

import { useRef, useState, type ReactNode } from 'react';
import { PauseIcon, PlayIcon } from '../atoms/icons';
import { SiteLink } from '../atoms/link';
import { Thumb } from '../atoms/thumb';
import { cn } from '../system/cn';
import { editable, type EditPaths } from '../system/edit';
import { isSafeMediaSrc } from '../system/href';
import type { ImageSrc } from '../system/image';
import { WORDS_EN } from '../system/words/en';
import { usePageWords } from '../system/page-words';
import { usePreviewMode } from '../system/preview-mode';
import { useHydrated } from '../system/locale';
import { filled } from '../system/filled';

export type AudioBarLabels = {
  /** {title} is filled in. */
  play: string;
  /** {title} is filled in. */
  pause: string;
  seek: string;
  /** {time} and {total} are filled in. */
  position: string;
  transcript: string;
};

export const AUDIO_BAR_LABELS: AudioBarLabels = WORDS_EN.audioBar;

/** Seconds as "4:05" or "1:02:03". */
export function clock(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const s = Math.floor(seconds % 60);
  const m = Math.floor(seconds / 60) % 60;
  const h = Math.floor(seconds / 3600);
  const two = (n: number) => String(n).padStart(2, '0');
  return h ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`;
}

/**
 * One track or episode: play and pause, a bar to move through it, and the
 * time. Nothing downloads until play is pressed, and starting one player on
 * the page pauses the others.
 *
 * Its own button and bar need a script, so until the page runs one they
 * stay hidden and the browser's own player shows in their place: a live
 * creator page, which runs none, still plays (ui#149).
 */
export function AudioBar({
  src,
  title,
  detail,
  image,
  transcriptHref,
  href,
  labels,
  onPlay,
  edit = {},
  className,
}: {
  /** The audio file's address. */
  src: string;
  title: string;
  /** Such as the artist, or the episode's date. */
  detail?: ReactNode;
  image?: ImageSrc | null;
  /** A page with the words, for visitors who can't listen. */
  transcriptHref?: string;
  /** The track's or episode's own page; its title links there. */
  href?: string;
  labels?: Partial<AudioBarLabels>;
  onPlay?: () => void;
  /**
   * Each part's setting path, for edit mode (see edit.ts); `src` marks the
   * whole bar and `transcript` the transcript link's words.
   */
  edit?: EditPaths<
    | 'src'
    | 'title'
    | 'detail'
    | 'image'
    | 'href'
    | 'transcriptHref'
    | 'transcript'
  >;
  className?: string;
}) {
  const words = usePageWords('audioBar', labels);
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [total, setTotal] = useState(0);
  const preview = usePreviewMode();
  const hydrated = useHydrated();
  if (!isSafeMediaSrc(src)) return null;

  const toggle = () => {
    const el = audio.current;
    // The page editor selects the block; nothing downloads or plays.
    if (!el || preview) return;
    if (el.paused) {
      document.querySelectorAll('audio').forEach((other) => {
        if (other !== el) other.pause();
      });
      // A browser may refuse to play (no tap yet, or a broken file): the
      // button then stays on Play rather than throwing.
      el.play().catch(() => setPlaying(false));
      onPlay?.();
    } else {
      el.pause();
    }
  };

  return (
    <div
      data-part="media"
      {...editable(edit.src, 'link')}
      data-audio-bar=""
      className={cn(
        'bg-site-surface-2 rounded-block-inner flex items-center gap-3 p-2',
        className
      )}
    >
      {image !== undefined ? (
        <Thumb
          src={image}
          alt=""
          ratio="square"
          sizes="56px"
          className="w-14 flex-none"
          marks={editable(edit.image, 'picture')}
        />
      ) : null}
      <button
        type="button"
        hidden={!hydrated}
        data-action={playing ? 'audio_pause' : 'audio_play'}
        aria-label={(playing ? words.pause : words.play).replace(
          '{title}',
          title
        )}
        onClick={toggle}
        className="bg-site-button text-site-on-button min-h-control min-w-control flex flex-none cursor-pointer items-center justify-center rounded-full border-0"
      >
        {playing ? <PauseIcon size={20} /> : <PlayIcon size={20} />}
      </button>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="m-0 truncate text-sm font-semibold">
          {href ? (
            <SiteLink
              {...editable(edit.href, 'link')}
              href={href}
              newTab
              action="audio_open"
            >
              <span data-part="title" {...editable(edit.title)}>
                {title}
              </span>
            </SiteLink>
          ) : (
            <span data-part="title" {...editable(edit.title)}>
              {title}
            </span>
          )}
        </p>
        {filled(detail) ? (
          <p
            data-part="detail"
            {...editable(edit.detail)}
            className="text-site-text-2 m-0 truncate text-xs"
          >
            {detail}
          </p>
        ) : null}
        {hydrated ? (
          <div className="flex items-center gap-2">
            <input
              type="range"
              min={0}
              max={total || 0}
              step={1}
              value={Math.min(time, total || 0)}
              disabled={!total}
              aria-label={words.seek}
              aria-valuetext={words.position
                .replace('{time}', clock(time))
                .replace('{total}', clock(total))}
              onChange={(event) => {
                const next = Number(event.target.value);
                if (audio.current) audio.current.currentTime = next;
                setTime(next);
              }}
              className="accent-site-button h-6 min-w-0 flex-1 cursor-pointer disabled:cursor-default"
            />
            <span className="text-site-text-2 flex-none text-xs tabular-nums">
              {clock(time)} / {clock(total)}
            </span>
          </div>
        ) : null}
        {/* Audio has no captions track; the transcript link is its text. */}
        {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
        <audio
          ref={audio}
          src={src}
          preload="none"
          // The browser's own player, only until the page runs a script.
          controls={!hydrated}
          aria-label={title}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
          onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
          onLoadedMetadata={(event) => setTotal(event.currentTarget.duration)}
          className="h-10 w-full"
        />
        {transcriptHref ? (
          <SiteLink
            data-part="link"
            {...editable(edit.transcriptHref, 'link')}
            href={transcriptHref}
            action="audio_transcript"
            className="self-start text-xs font-semibold"
          >
            <span {...editable(edit.transcript)}>{words.transcript}</span>
          </SiteLink>
        ) : null}
      </div>
    </div>
  );
}
