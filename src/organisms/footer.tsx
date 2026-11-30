import type { ReactNode } from 'react';
import { Block, type BlockRootProps } from '../atoms/block';
import { SiteLink } from '../atoms/link';
import { cn } from '../system/cn';
import { editable, editPath } from '../system/edit';
import { usePageWords } from '../system/page-words';

/** The page footer: policy links and "Made with Levuche". */
export function CreatorFooter({
  links,
  label: labelProp,
  credit: creditProp,
  creditHref,
  ...root
}: BlockRootProps & {
  links: { label: string; href: string }[];
  /** The policy links' name for screen readers. */
  label?: string;
  /** The words at the end; `null` for none. */
  credit?: ReactNode;
  /** Makes the credit a link. */
  creditHref?: string;
}) {
  const own = usePageWords('props');
  const label = labelProp === undefined ? own.policies : labelProp;
  const credit = creditProp === undefined ? own.madeWith : creditProp;
  // Without links the credit keeps its place at the end of the row.
  const alone = links.length === 0;
  return (
    <Block
      as="footer"
      name="creator-footer"
      defaults={{ tone: 'plain', radius: 'none' }}
      {...root}
      className={cn(
        'border-site-border text-site-text-2 flex-row flex-wrap justify-between gap-3 border-t px-4 py-3 text-xs',
        root.className
      )}
    >
      {/* No links, no navigation: an empty landmark only adds noise for
          screen readers. */}
      {links.length > 0 ? (
        <nav aria-label={label} className="flex flex-wrap gap-3">
          {links.map((link, i) => (
            <SiteLink
              key={`${link.label} ${link.href}`}
              href={link.href}
              {...editable(editPath('links', i, 'href'), 'link')}
              className="text-site-link"
            >
              <span {...editable(editPath('links', i, 'label'))}>
                {link.label}
              </span>
            </SiteLink>
          ))}
        </nav>
      ) : null}
      {credit ? (
        creditHref ? (
          <SiteLink
            href={creditHref}
            {...editable('creditHref', 'link')}
            className={cn('text-site-text-2', alone && 'ms-auto')}
          >
            <span {...editable('credit')}>{credit}</span>
          </SiteLink>
        ) : (
          <span {...editable('credit')} className={cn(alone && 'ms-auto')}>
            {credit}
          </span>
        )
      ) : null}
    </Block>
  );
}
