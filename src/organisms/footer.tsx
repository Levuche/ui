import type { ReactNode } from 'react';
import { Block, type BlockRootProps } from '../atoms/block';
import { SiteLink } from '../atoms/link';
import { cn } from '../system/cn';
import { EDIT_START_ATTR, editable, editPath } from '../system/edit';
import {
  cleanFooter,
  footerCopyright,
  hasFooterContent,
  type FooterLink,
} from '../system/footer';
import { usePageWords } from '../system/page-words';

/**
 * The page footer: policy links and "Made with Levuche", and, when the
 * creator writes them (C13), a row of small links, a copyright line and
 * their own credits. A footer with none of those draws exactly as before.
 */
export function CreatorFooter({
  links,
  label: labelProp,
  credit: creditProp,
  creditHref,
  menu,
  menuLabel: menuLabelProp,
  copyright,
  credits,
  year,
  divider,
  ...root
}: BlockRootProps & {
  links: { label: string; href: string }[];
  /** The policy links' name for screen readers. */
  label?: string;
  /** The words at the end; `null` for none. */
  credit?: ReactNode;
  /** Makes the credit a link. */
  creditHref?: string;
  /** Small links in their own row: other pages, a handle, an email. */
  menu?: FooterLink[];
  /** The small links' name for screen readers. */
  menuLabel?: string;
  /** The copyright line; `{year}` becomes `year`. */
  copyright?: string;
  /** The creator's own credits, such as "Photos by Ana". */
  credits?: string;
  /** The year `{year}` becomes; left out, this year (UTC). */
  year?: number;
  /** `false` leaves out the line above the footer (ui#316). */
  divider?: boolean;
}) {
  const own = usePageWords('props');
  const label = labelProp === undefined ? own.policies : labelProp;
  const credit = creditProp === undefined ? own.madeWith : creditProp;
  // Without links the credit keeps its place at the end of the row.
  const alone = links.length === 0;
  // The line above, unless turned off; a footer saved before keeps it.
  const line = divider === false ? undefined : 'border-t';
  const lineOff = divider === false ? { 'data-footer-divider': 'off' } : {};

  const policyLinks =
    // No links, no navigation: an empty landmark only adds noise for
    // screen readers.
    links.length > 0 ? (
      <nav aria-label={label} className="flex flex-wrap gap-3">
        {links.map((link, i) => (
          <SiteLink
            key={`${link.label} ${link.href}`}
            href={link.href}
            data-part="link"
            {...editable(editPath('links', i, 'href'), 'link')}
            className="text-site-link"
          >
            <span {...editable(editPath('links', i, 'label'))}>
              {link.label}
            </span>
          </SiteLink>
        ))}
      </nav>
    ) : null;

  const content = cleanFooter({ menu, copyright, credits });

  if (!hasFooterContent(content)) {
    // The footer as it always was: one row.
    return (
      <Block
        as="footer"
        name="creator-footer"
        defaults={{ tone: 'plain', radius: 'none' }}
        {...root}
        {...lineOff}
        className={cn(
          'border-site-border text-site-text-2 flex-row flex-wrap justify-between gap-3 px-4 py-3 text-xs',
          line,
          root.className
        )}
      >
        {policyLinks}
        {credit ? (
          creditHref ? (
            <SiteLink
              href={creditHref}
              data-part="link"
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

  // The creator's own footer, as a column: small links, then the policy
  // row, then the copyright and credits.
  const menuLabel = menuLabelProp === undefined ? own.siteLinks : menuLabelProp;
  const shownYear = year ?? new Date().getUTCFullYear();
  // The look's alignment lays out each row too; left out, the policy row
  // spreads across as it always has.
  const center = root.align === 'center';
  const row = center
    ? 'justify-center'
    : root.align === 'end'
      ? 'justify-end'
      : 'justify-between';
  return (
    <Block
      as="footer"
      name="creator-footer"
      defaults={{ tone: 'plain', radius: 'none' }}
      {...root}
      {...lineOff}
      className={cn(
        'border-site-border text-site-text-2 gap-3 px-4 py-3 text-xs',
        line,
        root.className
      )}
    >
      {content.menu ? (
        <nav
          aria-label={menuLabel}
          data-footer-menu=""
          className={cn('flex flex-wrap items-center gap-x-2 gap-y-1', row)}
        >
          {content.menu.map((link, i) => (
            <span
              key={`${i} ${link.href}`}
              className="inline-flex items-center gap-x-2"
            >
              {/* A dot between links, as typed; screen readers skip it. */}
              {i > 0 ? <span aria-hidden="true">·</span> : null}
              <SiteLink
                href={link.href}
                data-part="link"
                {...editable(editPath('menu', i, 'href'), 'link')}
                className="text-site-text hover:text-site-link inline-flex min-h-6 items-center"
              >
                <span {...editable(editPath('menu', i, 'label'))}>
                  {link.label}
                </span>
              </SiteLink>
            </span>
          ))}
        </nav>
      ) : null}
      {policyLinks || credit ? (
        <div className={cn('flex flex-wrap items-center gap-3', row)}>
          {policyLinks}
          {credit ? (
            creditHref ? (
              <SiteLink
                href={creditHref}
                data-part="link"
                {...editable('creditHref', 'link')}
                className={cn(
                  'text-site-text-2',
                  alone && !center && 'ms-auto'
                )}
              >
                <span {...editable('credit')}>{credit}</span>
              </SiteLink>
            ) : (
              <span
                {...editable('credit')}
                className={cn(alone && !center && 'ms-auto')}
              >
                {credit}
              </span>
            )
          ) : null}
        </div>
      ) : null}
      {content.copyright || content.credits ? (
        <p
          data-footer-note=""
          className={cn('m-0 flex flex-wrap items-center gap-x-2 gap-y-1', row)}
        >
          {content.copyright ? (
            // Typing in place starts from the saved words, {year} and all.
            <span
              data-part="meta"
              {...editable('copyright')}
              {...{ [EDIT_START_ATTR]: content.copyright }}
            >
              {footerCopyright(content.copyright, shownYear)}
            </span>
          ) : null}
          {content.copyright && content.credits ? (
            <span aria-hidden="true">·</span>
          ) : null}
          {content.credits ? (
            <span data-part="value" {...editable('credits')}>
              {content.credits}
            </span>
          ) : null}
        </p>
      ) : null}
    </Block>
  );
}
