import {
  useId,
  type ChangeEvent,
  type HTMLAttributes,
  type ReactNode,
} from 'react';
import { SiteInput, SiteTextarea } from '../atoms/input';
import { cn } from '../system/cn';

/**
 * The "Required" beside a question's label. The space before it keeps it a
 * word of its own in the box's accessible name ("Your email Required", not
 * "Your emailRequired", ui#297); a margin alone doesn't count as one. The
 * box itself also carries `required`, so it's announced as required too.
 */
export function RequiredMark({ children }: { children: ReactNode }) {
  return (
    <>
      {' '}
      <span className="text-site-text-2 ms-1 text-xs font-normal">
        {children}
      </span>
    </>
  );
}

/**
 * A labelled text box: the label above, an optional hint under it. `multiline`
 * makes it a bigger box for a message. `error` says what to fix, under the
 * box, and marks the box as invalid, for a form a server checked. Everything
 * else goes to the input.
 */
export function Field({
  label,
  hint,
  error,
  multiline = false,
  id,
  className,
  ...input
}: {
  label: ReactNode;
  hint?: ReactNode;
  /** What to fix, as "Add your name.": shown under the box, read with it. */
  error?: ReactNode;
  multiline?: boolean;
  id?: string;
  name: string;
  type?: string;
  required?: boolean;
  autoComplete?: string;
  placeholder?: string;
  defaultValue?: string;
  /** With onChange, the field's value, for a field the block keeps. */
  value?: string;
  onChange?: (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => void;
  rows?: number;
  maxLength?: number;
  readOnly?: boolean;
  /** The keyboard a phone shows, as `decimal` for an amount. */
  inputMode?: HTMLAttributes<HTMLInputElement>['inputMode'];
  /** A number box's step and least value, as "0.01" and "0". */
  step?: string;
  min?: string;
  /** A number box's most, as "10". */
  max?: string;
  /** The form the box belongs to, when it sits outside it. */
  form?: string;
  className?: string;
}) {
  const auto = useId();
  const fieldId = id ?? auto;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  const described = [hintId, errorId].filter(Boolean).join(' ') || undefined;
  const invalid = error ? true : undefined;
  return (
    <div data-part="field" className={cn('flex flex-col gap-1', className)}>
      <label
        htmlFor={fieldId}
        data-part="label"
        className="text-sm font-semibold"
      >
        {label}
      </label>
      {multiline ? (
        <SiteTextarea
          id={fieldId}
          aria-describedby={described}
          aria-invalid={invalid}
          {...input}
        />
      ) : (
        <SiteInput
          id={fieldId}
          aria-describedby={described}
          aria-invalid={invalid}
          {...input}
        />
      )}
      {hint ? (
        <p
          id={hintId}
          data-part="detail"
          className="text-site-text-2 m-0 text-xs"
        >
          {hint}
        </p>
      ) : null}
      {error ? (
        <p
          id={errorId}
          data-part="message"
          className="m-0 text-sm font-semibold"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
