import type { AnchorHTMLAttributes, ButtonHTMLAttributes, Ref } from 'react';
import { linkAttrs, type LinkBehavior } from '../system/href';
import { linkOverlay, overlayOpener } from '../system/overlay';

/** What only a link takes, and a button can't. */
const LINK_ONLY = [
  'download',
  'hrefLang',
  'media',
  'ping',
  'referrerPolicy',
  'rel',
  'target',
  'type',
] as const;

/**
 * A link on a creator's page. It checks the address first: a link that isn't
 * safe (javascript: and the like) shows its words without a link. Other
 * sites open in a new tab unless `newTab` says otherwise. `action` names the
 * click for analytics (see useBlockActions), such as "buy". Inside
 * <PreviewMode> (the page editor) it isn't followed and isn't reported.
 *
 * With `opens` set to a sheet or pop-up and an address it can open over the
 * page (`#name` or `/path`, see overlay.ts), it's a button that opens the
 * page's <dialog> for it instead, with no script: the page draws that dialog
 * (SiteOverlay) from `pageOverlays`.
 */
export function SiteLink({
  href,
  newTab,
  sponsored,
  nofollow,
  opens,
  action,
  children,
  className,
  ref,
  ...props
}: Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> &
  LinkBehavior & {
    href: string | null | undefined;
    action?: string;
    ref?: Ref<HTMLAnchorElement>;
  }) {
  const overlay = linkOverlay(href, opens);
  if (overlay) {
    const rest: Record<string, unknown> = { ...props };
    for (const key of LINK_ONLY) delete rest[key];
    return (
      <button
        {...(rest as ButtonHTMLAttributes<HTMLButtonElement>)}
        type="button"
        {...overlayOpener(overlay.id)}
        aria-haspopup="dialog"
        data-opens={overlay.kind}
        {...(action ? { 'data-action': action } : {})}
        className={className}
      >
        {children}
      </button>
    );
  }
  const attrs = linkAttrs(href, { newTab, sponsored, nofollow });
  if (!attrs) {
    return (
      <span className={className} data-unsafe-link="">
        {children}
      </span>
    );
  }
  return (
    <a
      {...props}
      ref={ref}
      {...attrs}
      {...(action ? { 'data-action': action } : {})}
      className={className}
    >
      {children}
    </a>
  );
}
