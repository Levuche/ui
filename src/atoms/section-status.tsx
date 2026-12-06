import { cleanStatus, statusAt } from '../system/status';
import { StatusClock } from './status-clock';
import { StatusMark } from './status-mark';

/**
 * A live status (BlockLook.presence, see status.ts), pinned to a corner of
 * the nearest positioned box: drawn by <Block> on the card, or by a block
 * on its picture. Nothing when there's no status, or when its hours are
 * closed and it shows nothing then. One set by hand is drawn once, on the
 * server; one that follows hours checks the visitor's clock as well.
 */
export function SectionStatus({
  status,
  now,
  round = false,
  onPicture = false,
  edit = 'presence',
}: {
  /** The setting as saved. */
  status: unknown;
  /** Freeze the clock at this time (ms), for previews and tests. */
  now?: number;
  round?: boolean;
  onPicture?: boolean;
  edit?: string;
}) {
  const clean = cleanStatus(status);
  if (!clean) return null;
  if (clean.source === 'manual') {
    return (
      <StatusMark
        status={clean}
        face={clean.on}
        round={round}
        onPicture={onPicture}
        edit={edit}
      />
    );
  }
  // The server decides once, where the page is drawn; StatusClock reads
  // the visitor's clock after that, so both first renders agree.
  // eslint-disable-next-line react-hooks/purity -- see above
  const at = now ?? Date.now();
  if (now !== undefined && !statusAt(clean, at)) return null;
  return (
    <StatusClock
      status={clean}
      at={at}
      frozen={now !== undefined}
      round={round}
      onPicture={onPicture}
      edit={edit}
    />
  );
}
