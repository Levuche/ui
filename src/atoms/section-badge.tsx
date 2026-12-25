import { badgeEnded, cleanBadge } from '../system/badge';
import { usePage } from '../system/page-words';
import { withBadgeLook } from '../system/section-defaults';
import { BadgeClock } from './badge-clock';
import { BadgeLabel } from './badge-label';

/**
 * A section's badge (BlockLook.tag, see badge.ts), drawn by <Block> as
 * the first thing inside it, so a screen reader reads it before the
 * section. Nothing when there's no badge. A badge with a date checks the
 * clock in the visitor's browser as well, so a page that was saved or
 * cached before the date still hides it once the date has passed. The
 * page's badge look (SiteTheme.sectionDefaults.badge, ui#323) fills in what
 * the badge doesn't set itself.
 */
export function SectionBadge({
  badge,
  now,
  edit,
}: {
  badge: unknown;
  /** The setting's path, for edit mode: `tag`, or an item's own badge. */
  edit?: string;
  /** Freeze the clock at this time (ms), for previews and tests. */
  now?: number;
}) {
  const clean = cleanBadge(withBadgeLook(badge, usePage()?.sectionDefaults));
  if (!clean) return null;
  if (clean.endsAt === undefined)
    return <BadgeLabel badge={clean} edit={edit} />;
  return (
    <BadgeClock
      badge={clean}
      // The server decides once, where the page is drawn; BadgeClock reads
      // the visitor's clock after that, so this render and the browser's
      // first one agree.
      // eslint-disable-next-line react-hooks/purity -- see above
      ended={badgeEnded(clean, now ?? Date.now())}
      frozen={now !== undefined}
      edit={edit}
    />
  );
}
