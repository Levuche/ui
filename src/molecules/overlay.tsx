import type { ReactNode } from 'react';
import { CloseIcon } from '../atoms/icons';
import { cn } from '../system/cn';
import { InOverlay } from '../system/in-overlay';
import { overlayCloser, type LinkOverlay } from '../system/overlay';
import { usePageWords } from '../system/page-words';
import type { PageWords } from '../system/words/en';
import { WORDS_EN } from '../system/words/en';

/** The words a sheet or pop-up writes itself. */
export type OverlayLabels = PageWords['overlay'];
export const OVERLAY_LABELS: OverlayLabels = WORDS_EN.overlay;

/**
 * A sheet or pop-up over the page (see overlay.ts), holding what a link
 * opens: the sections shown in it, or another page. Draw one for each of
 * `pageOverlays(blocks)`, inside the page's theme (so it takes its colours),
 * anywhere after the page's sections. A link with the same `opens` is the
 * button that opens it.
 *
 * It's the browser's own <dialog>, opened with no script: it keeps focus
 * inside, closes on Escape, the close button, a press outside it and a
 * phone's back gesture, and gives focus back to the button that opened it.
 * Named by its heading, and described by the line under it. A sheet slides up
 * from the bottom and a pop-up sits in the middle, both still for visitors
 * who ask for less motion (tokens.css). The page behind can't scroll while
 * it's open. A player inside plays in the sheet on a page that runs no
 * script, and loads only when the sheet first opens (see PlayFrame).
 */
export function SiteOverlay({
  overlay,
  labels,
  className,
  children,
}: {
  overlay: LinkOverlay;
  labels?: Partial<OverlayLabels>;
  className?: string;
  children: ReactNode;
}) {
  const words = usePageWords('overlay', labels);
  const titleId = `${overlay.id}-title`;
  const subtitleId = `${overlay.id}-subtitle`;
  return (
    <dialog
      id={overlay.id}
      popover="auto"
      {...{ closedby: 'any' }}
      data-overlay-kind={overlay.kind}
      data-part="sheet"
      data-overlay-target={overlay.target}
      {...(overlay.motion ? { 'data-overlay-motion': overlay.motion } : {})}
      {...(overlay.title
        ? { 'aria-labelledby': titleId }
        : { 'aria-label': words.more })}
      {...(overlay.subtitle ? { 'aria-describedby': subtitleId } : {})}
      className={cn(
        'bg-site-bg text-site-text border-site-border overscroll-contain border p-0 font-[family-name:var(--site-font)] shadow-xl',
        className
      )}
    >
      {overlay.handle ? (
        // Only a look: the sheet closes with its button, Escape or a press
        // outside, so screen readers aren't told about it (ui#320 would
        // make it swipe).
        <div
          aria-hidden="true"
          data-overlay-handle=""
          className="bg-site-bg sticky top-0 z-10 flex justify-center pt-2"
        >
          <span className="bg-site-border block h-1.5 w-10 rounded-full" />
        </div>
      ) : null}
      <div
        className={cn(
          'bg-site-bg sticky top-0 z-10 flex items-start gap-3 px-4 pt-4 pb-3',
          overlay.handle && 'top-3.5 pt-2',
          overlay.divider && 'border-site-border mb-3 border-b'
        )}
        {...(overlay.divider ? { 'data-overlay-divider': '' } : {})}
      >
        <div className="flex min-w-0 flex-1 flex-col gap-1 self-center">
          {overlay.title ? (
            <h2
              id={titleId}
              data-part="title"
              className="m-0 text-lg leading-snug font-bold text-balance"
              {...(overlay.titleWeight
                ? { style: { fontWeight: Number(overlay.titleWeight) } }
                : {})}
            >
              {overlay.title}
            </h2>
          ) : null}
          {overlay.subtitle ? (
            <p
              id={subtitleId}
              data-part="detail"
              className="text-site-text-2 m-0 text-sm"
            >
              {overlay.subtitle}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          {...overlayCloser(overlay.id)}
          aria-label={words.close}
          data-action="overlay_close"
          data-part="button"
          className="bg-site-surface text-site-text border-site-border size-control inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full border"
        >
          <CloseIcon size={20} />
        </button>
      </div>
      <div data-overlay-body="" className="flex flex-col gap-4 px-4 pb-6">
        {/* A player in here plays in the page, with no script (ui#364). */}
        <InOverlay>{children}</InOverlay>
      </div>
    </dialog>
  );
}
