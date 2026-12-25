import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  ReactNode,
  Ref,
} from 'react';
import { cn } from '../system/cn';
import type { LinkBehavior } from '../system/href';
import { ArrowRightIcon, Spinner } from './icons';
import { SiteLink } from './link';

export type SiteButtonVariant = 'solid' | 'outline' | 'soft' | 'text';
export type SiteButtonSize = 'sm' | 'md' | 'lg';

const variants: Record<SiteButtonVariant, string> = {
  solid: 'bg-site-button text-site-on-button border-2 border-transparent',
  outline: 'border-site-button text-site-link border-2 bg-transparent',
  soft: 'bg-site-surface-2 text-site-text border-2 border-transparent',
  text: 'text-site-link border-2 border-transparent bg-transparent underline-offset-4 hover:underline',
};

const sizes: Record<SiteButtonSize, string> = {
  sm: 'min-h-control px-4 text-sm',
  md: 'min-h-control-md px-5 text-sm',
  lg: 'min-h-control-lg px-6 text-base',
};

/** How a button looks. */
export type ButtonLook = {
  variant?: SiteButtonVariant;
  size?: SiteButtonSize;
  fullWidth?: boolean;
  /** An icon before the words. */
  icon?: ReactNode;
  /** An icon after the words, such as an arrow. */
  iconEnd?: ReactNode;
  /**
   * Ends the button with an arrow (gap 1 of the reference page rebuild, 6 Dec
   * 2026). On a full-width button the words go to the start and the arrow
   * to the far end, as a bar across a card; it turns in right-to-left text.
   */
  arrow?: boolean;
};

/** The arrow at a button's end (ButtonLook `arrow`): only for looks, hidden. */
export function ButtonArrow() {
  return (
    <ArrowRightIcon
      size={18}
      data-button-arrow=""
      data-part="button-icon"
      className="shrink-0 rtl:-scale-x-100"
    />
  );
}

/**
 * The classes for a button or a link that looks like one, in the creator's
 * colours and button shape. Inside a block with a coloured tone, solid
 * buttons turn inside out so they still stand out. Heights come from the
 * control presets: 40 to 48 px with a mouse, 44 to 52 px on touch screens.
 */
export function siteButtonClasses({
  variant = 'solid',
  size = 'md',
  fullWidth = false,
  arrow = false,
  className,
}: {
  variant?: SiteButtonVariant;
  size?: SiteButtonSize;
  fullWidth?: boolean;
  /** Words at the start and an arrow at the end, on a full-width button. */
  arrow?: boolean;
  className?: string;
} = {}) {
  return cn(
    'rounded-site-button inline-flex cursor-pointer items-center justify-center gap-2 font-[inherit] font-bold no-underline transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 aria-busy:cursor-progress motion-reduce:transition-none',
    variants[variant] ?? variants.solid,
    sizes[size] ?? sizes.md,
    fullWidth && 'w-full',
    fullWidth && arrow && 'justify-between text-start',
    className
  );
}

/**
 * A button on a creator's page. `loading` shows a spinner, keeps the words
 * and stops a second press, for a form that's sending.
 */
export function SiteButton({
  variant,
  size,
  fullWidth,
  icon,
  iconEnd,
  arrow,
  loading = false,
  action,
  className,
  type = 'button',
  disabled,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> &
  ButtonLook & {
    loading?: boolean;
    /** Names the press for analytics (see useBlockActions). */
    action?: string;
    ref?: Ref<HTMLButtonElement>;
  }) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      data-part="button"
      {...(action ? { 'data-action': action } : {})}
      className={siteButtonClasses({
        variant,
        size,
        fullWidth,
        arrow,
        className,
      })}
      {...props}
    >
      {loading ? <Spinner size={18} /> : icon}
      {children}
      {iconEnd}
      {arrow ? <ButtonArrow /> : null}
    </button>
  );
}

/**
 * A link that looks like a button, such as "Shop my presets" or "Book a
 * call". Unsafe addresses show the words without a link; other sites open in
 * a new tab unless `newTab` says otherwise.
 */
export function SiteLinkButton({
  variant,
  size,
  fullWidth,
  icon,
  iconEnd,
  arrow,
  className,
  children,
  ...props
}: Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> &
  ButtonLook &
  LinkBehavior & {
    href: string | null | undefined;
    action?: string;
    ref?: Ref<HTMLAnchorElement>;
  }) {
  return (
    <SiteLink
      data-part="button"
      className={siteButtonClasses({
        variant,
        size,
        fullWidth,
        arrow,
        className,
      })}
      {...props}
    >
      {icon}
      {children}
      {iconEnd}
      {arrow ? <ButtonArrow /> : null}
    </SiteLink>
  );
}
