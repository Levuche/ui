import { cn } from '../system/cn';
import type { ShownCardPrice } from '../system/card-price';
import { Price } from './price';

/**
 * A card's own price (see card-price.ts), on a line of its own: the old
 * price struck through, the price, its period, the words after it and the
 * saving worked out from the two prices. Spans only, so it can sit inside a
 * card's link. Pass what cleanCardPrice gives; it draws nothing for null.
 */
export function CardPriceView({
  price,
  edit = 'price',
  className,
}: {
  price: ShownCardPrice | null;
  /** The group's setting path, for edit mode (see edit.ts). */
  edit?: string;
  className?: string;
}) {
  if (!price) return null;
  return (
    <span data-card-price="" className={cn('block', className)}>
      <Price
        value={price.value}
        was={price.was}
        period={price.period}
        note={price.note}
        saveLabel={price.saveLabel}
        size={price.size}
        edit={{
          value: `${edit}.value`,
          was: `${edit}.was`,
          period: `${edit}.period`,
          note: `${edit}.note`,
          save: `${edit}.saveLabel`,
        }}
      />
    </span>
  );
}
