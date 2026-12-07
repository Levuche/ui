'use client';

import { useEffect, useState } from 'react';
import { type CleanBadge } from '../system/badge';
import { usePreviewMode } from '../system/preview-mode';
import { BadgeLabel } from './badge-label';

/** setTimeout can't wait longer than this (about 24 days). */
const LONGEST_WAIT = 2 ** 31 - 1;

/**
 * A badge that hides itself once its date passes (see SectionBadge). The
 * server and the first render in the browser agree on `ended`, worked out
 * where the page was drawn; the browser then checks its own clock, and
 * again at the moment the date passes. In the page editor an ended badge
 * still shows, struck through, so the creator can see and change it.
 */
export function BadgeClock({
  badge,
  ended,
  frozen = false,
  edit,
}: {
  badge: CleanBadge;
  ended: boolean;
  /** The clock is frozen (a preview or a test): don't read the real one. */
  frozen?: boolean;
  /** The setting's path, for edit mode. */
  edit?: string;
}) {
  const preview = usePreviewMode();
  const [over, setOver] = useState(ended);
  const endsAt = badge.endsAt;
  useEffect(() => {
    if (frozen || over || endsAt === undefined) return;
    const wait = endsAt - Date.now();
    const timer = setTimeout(
      () => setOver(Date.now() >= endsAt),
      Math.max(0, Math.min(wait, LONGEST_WAIT))
    );
    return () => clearTimeout(timer);
  }, [frozen, over, endsAt]);
  if (over && !preview) return null;
  return <BadgeLabel badge={badge} ended={over} edit={edit} />;
}
