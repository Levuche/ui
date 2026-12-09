'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import {
  SiteButton,
  siteButtonClasses,
  type SiteButtonVariant,
} from '../atoms/button';
import { useHydrated } from '../system/locale';
import { SiteDialog } from './dialog';
import { usePreviewMode } from '../system/preview-mode';

/** A `<summary>` drawn as a button: no triangle before its words. */
export const NO_MARKER = 'list-none [&::-webkit-details-marker]:hidden';

/**
 * A button that opens a pop-up holding `children`, with a close button under
 * them. Focus goes back to the button when the pop-up closes. The children
 * can come from a server component, so a block stays server-rendered and only
 * this button runs in the browser. In preview mode (the page editor) the
 * button opens nothing.
 *
 * A pop-up needs a script. Until the page runs one, as on a live creator
 * page, the button is the summary of a `<details>`: a press opens
 * `children` right under it, in the page (ui#149).
 *
 * `open` starts it open, such as a form's pop-up on the page drawn after
 * the form was sent, so the visitor sees how it went (ui#264).
 */
export function DialogButton({
  label,
  title,
  closeLabel,
  variant,
  icon,
  action = 'open',
  fullWidth = true,
  size = 'sm',
  onOpen,
  open = false,
  children,
}: {
  /** The words on the button. */
  label: ReactNode;
  /** The pop-up's heading, which also names it for screen readers. */
  title: ReactNode;
  /** The words on the close button. */
  closeLabel: ReactNode;
  variant?: SiteButtonVariant;
  icon?: ReactNode;
  /** What the press is called in `onAction`. */
  action?: string;
  fullWidth?: boolean;
  size?: 'sm' | 'lg';
  onOpen?: () => void;
  /** Starts open: the `<details>` with no script, the pop-up with one. */
  open?: boolean;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const preview = usePreviewMode();
  const hydrated = useHydrated();
  useEffect(() => {
    const node = dialog.current;
    if (open && hydrated && !preview && node && !node.open) node.showModal();
  }, [open, hydrated, preview]);
  if (!hydrated) {
    return (
      <details data-opens="in-place" open={open} className="flex flex-col">
        <summary
          data-action={action}
          data-part="button"
          className={siteButtonClasses({
            variant,
            fullWidth,
            className: NO_MARKER,
          })}
        >
          {icon}
          {label}
        </summary>
        <div className="flex flex-col gap-4 pt-3">{children}</div>
      </details>
    );
  }
  return (
    <>
      <SiteButton
        ref={trigger}
        variant={variant}
        icon={icon}
        action={action}
        aria-haspopup="dialog"
        fullWidth={fullWidth}
        onClick={() => {
          if (preview) return;
          dialog.current?.showModal();
          onOpen?.();
        }}
      >
        {label}
      </SiteButton>
      <SiteDialog
        ref={dialog}
        title={title}
        size={size}
        onClose={() => trigger.current?.focus()}
      >
        {children}
        <SiteButton
          variant="outline"
          action={`${action}_close`}
          fullWidth
          onClick={() => dialog.current?.close()}
        >
          {closeLabel}
        </SiteButton>
      </SiteDialog>
    </>
  );
}
