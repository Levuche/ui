import type { AnchorHTMLAttributes, ButtonHTMLAttributes, Ref } from 'react';
import { cn } from '../system/cn';
import { linkAttrs, paidLinkLabel, type LinkBehavior } from '../system/href';
import { linkOverlay, overlayOpener } from '../system/overlay';
import { usePageWords } from '../system/page-words';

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
 *
 * A paid or affiliate link (`sponsored`) shows a small "Ad" or "Affiliate"
 * label after its words, in the page's language, unless it's `'hidden'`.
 * It sits inside the link, so a screen reader reads it with the link's name.
 */
export function SiteLink({
  href,
  newTab,
  sponsored,
  nofollow,
  opens,
  action,
  paidLabelClassName,
  children,
  className,
  ref,
  ...props
}: Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> &
  LinkBehavior & {
    href: string | null | undefined;
    action?: string;
    /**
     * Where a paid link's label sits when "after the words" doesn't suit
     * the link, as a card that is one big link with a picture on top.
     */
    paidLabelClassName?: string;
    ref?: Ref<HTMLAnchorElement>;
  }) {
  const words = usePageWords('paidLink');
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
  const paid = paidLinkLabel(sponsored);
  if (!attrs) {
    return (
      <span className={className} data-unsafe-link="">
        {children}
      </span>
    );
  }
  // A link named by `aria-label` (a linked picture) is read by that name
  // alone, so the label's word joins it: what's seen is what's read.
  const named = props['aria-label'];
  const name =
    paid && named ? { 'aria-label': `${named}, ${words[paid]}` } : {};
  return (
    <a
      {...props}
      {...name}
      ref={ref}
      {...attrs}
      {...(action ? { 'data-action': action } : {})}
      className={className}
    >
      {children}
      {paid ? (
        <PaidLinkLabel className={paidLabelClassName}>
          {words[paid]}
        </PaidLinkLabel>
      ) : null}
    </a>
  );
}

/**
 * The small label a paid link shows: an outlined pill in the link's own
 * colour (`currentColor`), so it reads wherever the link's words do: on a
 * button, an accent card or plain text. No fill of its own: every tone
 * remaps the surface colours, and a filled pill vanished on an accent card.
 */
export function PaidLinkLabel({
  children,
  className,
}: {
  children: string;
  className?: string;
}) {
  return (
    <span
      data-paid-link=""
      className={cn(
        'ms-2 inline-flex flex-none items-center self-center rounded-full border border-current px-1.5 py-0.5 align-middle text-xs leading-none font-medium whitespace-nowrap no-underline',
        className
      )}
    >
      {children}
    </span>
  );
}
