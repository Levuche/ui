import type { CSSProperties } from 'react';
import { editable } from '../system/edit';
import { usePageWords } from '../system/page-words';
import { placementProps } from '../system/placement';
import {
  statusCorner,
  statusLabel,
  type CleanStatus,
  type StatusFace,
} from '../system/status';

/**
 * A status as it's drawn (see status.ts): a dot, or a pill with the dot and
 * its words, pinned to a corner of the nearest positioned box. The words
 * are always there: shown on a pill, and read by screen readers on a dot,
 * which also shows them on hover. Each state has its own shape as well as
 * its own colour (tokens.css), so it never rests on colour alone.
 */
export function StatusMark({
  status,
  face,
  round = false,
  onPicture = false,
  edit = 'presence',
}: {
  status: CleanStatus;
  /** What it shows now (statusAt). */
  face: StatusFace;
  /** It sits on a round picture: corners on the circle. */
  round?: boolean;
  /** It sits on a picture, not a card (its corner when none is picked). */
  onPicture?: boolean;
  /** The setting's path, for edit mode. */
  edit?: string;
}) {
  const words = usePageWords('status');
  const label = statusLabel(face, words);
  const pill = status.style === 'pill';
  // Only what was set, so a status with the card's 2px ring draws as before.
  const paint: Record<string, string> = {
    ...(face.color ? { '--status-color': face.color } : {}),
    ...(!pill && status.ringColor
      ? { '--status-ring-color': status.ringColor }
      : {}),
    ...(!pill && status.ringWidth !== undefined
      ? { '--status-ring-width': `${status.ringWidth}px` }
      : {}),
  };
  return (
    <span
      {...placementProps({
        anchor: statusCorner(status, onPicture),
        overlap: status.overlap,
        round,
      })}
      data-status={face.state}
      data-part="status"
      data-status-style={status.style}
      {...(!pill && status.ringWidth === 0
        ? { 'data-status-ring': 'none' }
        : {})}
      {...(status.pulse ? { 'data-status-pulse': status.pulse } : {})}
      {...(Object.keys(paint).length ? { style: paint as CSSProperties } : {})}
      {...(pill ? {} : { title: label })}
      className={
        pill
          ? 'bg-site-surface text-site-text inline-flex w-max max-w-full items-center gap-1.5 rounded-full px-2 py-0.5 text-xs leading-tight font-semibold'
          : 'inline-flex'
      }
    >
      <span data-status-dot="" aria-hidden="true" />
      {pill ? (
        <span {...(face.label ? editable(`${edit}.${face.edit}`) : {})}>
          {label}
        </span>
      ) : (
        <span className="sr-only">{label}</span>
      )}
    </span>
  );
}
