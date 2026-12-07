'use client';

import { useEffect, useState } from 'react';
import { nextStatusChange, statusAt, type CleanStatus } from '../system/status';
import { StatusMark } from './status-mark';

/** setTimeout can't wait longer than this (about 24 days). */
const LONGEST_WAIT = 2 ** 31 - 1;

/** Check again at least this often, in case the device's clock moved. */
const RECHECK = 60 * 60 * 1000;

/**
 * A status that follows opening hours (see SectionStatus). The server and
 * the browser's first render agree, both working it out at `at`, when the
 * page was drawn; the browser then reads its own clock, and again at the
 * moment the hours open or close, so a cached page stays right.
 */
export function StatusClock({
  status,
  at,
  frozen = false,
  round,
  onPicture,
  edit,
}: {
  status: CleanStatus;
  /** When the page was drawn, in ms. */
  at: number;
  /** The clock is frozen (a preview or a test): don't read the real one. */
  frozen?: boolean;
  round?: boolean;
  onPicture?: boolean;
  edit?: string;
}) {
  const [now, setNow] = useState(at);
  useEffect(() => {
    if (frozen) return;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const time = Date.now();
      setNow(time);
      const next = nextStatusChange(status, time);
      const wait = next === null ? RECHECK : Math.min(next - time, RECHECK);
      timer = setTimeout(tick, Math.max(1000, Math.min(wait, LONGEST_WAIT)));
    };
    tick();
    return () => clearTimeout(timer);
  }, [frozen, status]);
  const face = statusAt(status, now);
  if (!face) return null;
  return (
    <StatusMark
      status={status}
      face={face}
      round={round}
      onPicture={onPicture}
      edit={edit}
    />
  );
}
