import { badgeProps, type CleanBadge } from '../system/badge';
import { editable } from '../system/edit';

/**
 * The label itself, ready to draw. The words are typed in place in the
 * editor (`tag.text`, or `<edit>.text` for an item's own badge).
 */
export function BadgeLabel({
  badge,
  ended,
  edit = 'tag',
}: {
  badge: CleanBadge;
  /** Its date has passed: only the editor still shows it, struck through. */
  ended?: boolean;
  /** The setting's path, for edit mode. */
  edit?: string;
}) {
  const { style, ...attributes } = badgeProps(badge);
  return (
    <span
      {...attributes}
      {...(ended ? { 'data-badge-ended': '' } : {})}
      data-part="tag"
      style={style}
      className="inline-flex w-fit max-w-full items-center gap-1 rounded-full px-2.5 py-1 text-xs leading-tight font-bold"
    >
      <span {...editable(`${edit}.text`)}>{badge.text}</span>
    </span>
  );
}
