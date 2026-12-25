import type { ReactNode } from 'react';
import { cn } from '../system/cn';
import { editable } from '../system/edit';
import { usePageLocale } from '../system/page-words';

/** One figure in a StatList. */
export type StatItem = {
  label: ReactNode;
  value: number | string;
  icon?: ReactNode;
  /** The label's setting path, for edit mode (see edit.ts). */
  edit?: string;
};

/**
 * Small figures in a row, such as followers and repos: a number, then what
 * it counts. Numbers are written short ("12K") in `locale`.
 */
export function StatList({
  items,
  locale: localeProp,
  className,
}: {
  items: StatItem[];
  locale?: string;
  className?: string;
}) {
  const locale = usePageLocale(localeProp);
  const write = (value: number | string) =>
    typeof value === 'number'
      ? new Intl.NumberFormat(locale, { notation: 'compact' }).format(value)
      : value;
  return (
    <dl className={cn('m-0 flex flex-wrap gap-x-5 gap-y-2', className)}>
      {items.map((item, n) => (
        <div key={n} className="flex flex-col-reverse">
          <dt
            data-part="label"
            className="text-site-text-2 inline-flex items-center gap-1 text-xs"
          >
            {item.icon}
            <span {...editable(item.edit)}>{item.label}</span>
          </dt>
          <dd data-part="value" className="m-0 font-bold tabular-nums">
            {write(item.value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}
