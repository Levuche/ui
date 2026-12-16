import { SiteLinkButton } from '../atoms/button';
import { OwnIcon } from '../atoms/own-icon';
import { SiteIcon } from '../atoms/site-icon';
import { cardActions, type CardAction } from '../system/card-actions';
import { cn } from '../system/cn';
import { editable, editPath } from '../system/edit';
import { ownIconDrawing } from '../system/own-icon';
import { isSiteIconName } from '../system/site-icons';

/**
 * A card's own buttons, in a row under its words (see card-actions.ts):
 * the first is the main one, filled unless the creator picks a style. They
 * wrap onto a second line when there isn't room. A button can start with an
 * icon from the set (ui#325), or the creator's own, in its own text colour. With none set, nothing is
 * drawn. Each button is a plain link, so it works on a page that runs no
 * script; never put it inside the card's own link (a link in a link isn't
 * allowed): draw it beside that link, inside the card.
 */
export function CardActions({
  actions,
  edit = 'actions',
  className,
}: {
  actions: readonly CardAction[] | null | undefined;
  /** The setting's path, for edit mode. */
  edit?: string;
  className?: string;
}) {
  const shown = cardActions(actions);
  if (!shown.length) return null;
  return (
    <div data-card-actions="" className={cn('flex flex-wrap gap-2', className)}>
      {shown.map((action) => (
        <SiteLinkButton
          key={action.index}
          href={action.href}
          newTab={action.newTab}
          sponsored={action.sponsored}
          nofollow={action.nofollow}
          opens={action.opens}
          variant={action.style}
          size="sm"
          fullWidth={action.width === 'full'}
          arrow={action.arrow === true}
          icon={
            ownIconDrawing(action.iconSvg) ? (
              <OwnIcon
                svg={action.iconSvg}
                size={16}
                className="shrink-0"
                {...editable(editPath(edit, action.index, 'iconSvg'))}
              />
            ) : isSiteIconName(action.icon) ? (
              <SiteIcon
                name={action.icon}
                size={16}
                className="shrink-0"
                {...editable(editPath(edit, action.index, 'icon'))}
              />
            ) : undefined
          }
          action={action === shown[0] ? 'card_button' : 'card_button_2'}
          data-card-action={action === shown[0] ? 'main' : 'second'}
          {...editable(editPath(edit, action.index, 'href'), 'link')}
        >
          <span {...editable(editPath(edit, action.index, 'label'))}>
            {action.label}
          </span>
        </SiteLinkButton>
      ))}
    </div>
  );
}
