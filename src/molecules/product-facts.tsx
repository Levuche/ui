/*
 * What a shipped product's card says beyond its title and price: its
 * pictures, the options it comes in, how few are left and a shipping line.
 * All of it is the app's (ui#205), read from the product as the page was
 * published; the card only draws it and decides nothing. FeaturedPack and
 * PackGrid use these, and nothing here runs a script: the gallery is a row
 * of pictures that scrolls and snaps with CSS alone.
 */

import { Thumb, type ThumbRatio } from '../atoms/thumb';
import { cn } from '../system/cn';
import type { ImageSrc } from '../system/image';
import { usePageLocale, usePageWords } from '../system/page-words';
import { WORDS_EN, type PageWords } from '../system/words/en';

/** One of a product's pictures, from the app. */
export type ProductImage = {
  src: ImageSrc;
  /** What the picture shows; empty when it only repeats the title. */
  alt?: string;
};

/** One way a product comes, as "Size" with "S", "M" and "L". */
export type ProductOption = {
  name: string;
  values: readonly string[];
};

/** The facts the app passes for a shipped product. */
export type ProductFactsProps = {
  /** Up to 6 pictures; more than one draws a row to swipe. */
  images?: readonly ProductImage[];
  /** Up to 3 ways it comes, each shown as its name and its values. */
  options?: readonly ProductOption[];
  /** How many are left, from the app. */
  stockLeft?: number;
  /** "Only {n} left" shows when `stockLeft` is this many or fewer. */
  lowStockAt?: number;
  /** The app's own words about shipping, as "Free shipping over $50". */
  shippingLine?: string;
  /** The price is the lowest of several: "From {price}". */
  priceFrom?: boolean;
};

export type ProductFactsLabels = PageWords['productFacts'];

export const PRODUCT_FACTS_LABELS: ProductFactsLabels = WORDS_EN.productFacts;

export const MOST_PRODUCT_IMAGES = 6;
export const MOST_PRODUCT_OPTIONS = 3;
/** The most values one option shows. */
export const MOST_OPTION_LABELS = 24;

const words = (value: unknown, most: number) =>
  typeof value === 'string' && value.trim()
    ? value.trim().slice(0, most)
    : undefined;

/** The pictures that can be drawn, up to 6. */
export function cleanProductImages(
  images: readonly ProductImage[] | undefined
): ProductImage[] {
  if (!Array.isArray(images)) return [];
  return images
    .filter((image) => image && image.src)
    .slice(0, MOST_PRODUCT_IMAGES)
    .map((image) => ({ src: image.src, alt: words(image.alt, 300) ?? '' }));
}

/** The options that can be shown: a name and at least one value, up to 3. */
export function cleanProductOptions(
  options: readonly ProductOption[] | undefined
): ProductOption[] {
  if (!Array.isArray(options)) return [];
  const kept: ProductOption[] = [];
  for (const option of options) {
    const name = words(option?.name, 40);
    const values = Array.isArray(option?.values)
      ? option.values
          .map((value: unknown) => words(value, 40))
          .filter((value: string | undefined): value is string =>
            Boolean(value)
          )
          .slice(0, MOST_OPTION_LABELS)
      : [];
    if (name && values.length) kept.push({ name, values });
    if (kept.length === MOST_PRODUCT_OPTIONS) break;
  }
  return kept;
}

/** How many are left to say, or undefined when it shouldn't show. */
export function fewLeft(
  stockLeft: number | undefined,
  lowStockAt: number | undefined
): number | undefined {
  const whole = (n: unknown) =>
    typeof n === 'number' && Number.isInteger(n) && n > 0 ? n : undefined;
  const left = whole(stockLeft);
  const at = whole(lowStockAt);
  return left && at && left <= at ? left : undefined;
}

/**
 * The product's pictures: one picture as it is, several as a row that
 * scrolls sideways and snaps to each, with the next one peeking in. The row
 * can be reached with Tab and scrolled with the arrow keys, and is named
 * for the product; nothing in it is a link.
 */
export function ProductGallery({
  images,
  title,
  ratio = 'square',
  sizes,
  labels,
  className,
}: {
  images: readonly ProductImage[];
  title: string;
  ratio?: ThumbRatio;
  sizes?: string;
  labels?: Partial<ProductFactsLabels>;
  className?: string;
}) {
  const own = usePageWords('productFacts', labels);
  const pictures = cleanProductImages(images);
  if (!pictures.length) return null;
  if (pictures.length === 1) {
    return (
      <Thumb
        src={pictures[0].src}
        alt={pictures[0].alt}
        ratio={ratio}
        sizes={sizes}
        className={cn('w-full', className)}
      />
    );
  }
  return (
    // A scrolling area must be reachable with the keyboard (WCAG 2.1.1).
    <div
      data-product-gallery={pictures.length}
      role="region"
      aria-label={own.pictures.replace('{title}', title)}
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      className={cn(
        'rounded-block-inner focus-visible:outline-site-button flex snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain focus-visible:outline-2 focus-visible:outline-offset-2',
        '[scrollbar-width:thin]',
        className
      )}
    >
      {pictures.map((picture, i) => (
        <Thumb
          key={`${i}-${typeof picture.src === 'string' ? picture.src : i}`}
          src={picture.src}
          alt={picture.alt}
          ratio={ratio}
          sizes={sizes}
          className="w-[88%] snap-start"
        />
      ))}
    </div>
  );
}

/**
 * The options as name and values, the "Only {n} left" line and the
 * shipping line, each only when the app gave it. `size="sm"` for a tile.
 */
export function ProductFacts({
  options,
  stockLeft,
  lowStockAt,
  shippingLine,
  labels,
  size = 'md',
  className,
}: Pick<
  ProductFactsProps,
  'options' | 'stockLeft' | 'lowStockAt' | 'shippingLine'
> & {
  labels?: Partial<ProductFactsLabels>;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const own = usePageWords('productFacts', labels);
  const locale = usePageLocale();
  const shown = cleanProductOptions(options);
  const left = fewLeft(stockLeft, lowStockAt);
  const shipping = words(shippingLine, 120);
  if (!shown.length && !left && !shipping) return null;
  const list = (values: readonly string[]) => {
    try {
      return new Intl.ListFormat(locale, {
        style: 'short',
        type: 'unit',
      }).format(values);
    } catch {
      return values.join(', ');
    }
  };
  const count = (n: number) => {
    try {
      return new Intl.NumberFormat(locale).format(n);
    } catch {
      return String(n);
    }
  };
  const text = size === 'sm' ? 'text-xs' : 'text-sm';
  return (
    <div
      data-product-facts=""
      className={cn('flex min-w-0 flex-col gap-1', text, className)}
    >
      {shown.length ? (
        <dl className="m-0 flex flex-col gap-0.5">
          {shown.map((option) => (
            <div
              key={option.name}
              data-product-option={option.name}
              className="flex min-w-0 flex-wrap gap-x-1.5"
            >
              <dt className="text-site-text font-semibold">{option.name}</dt>
              <dd className="text-site-text-2 m-0 min-w-0 break-words">
                {list(option.values)}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
      {left ? (
        <p data-few-left={left} className="text-site-text m-0 font-semibold">
          {own.onlyLeft.replace('{n}', count(left))}
        </p>
      ) : null}
      {shipping ? (
        <p data-shipping-line="" className="text-site-text-2 m-0">
          {shipping}
        </p>
      ) : null}
    </div>
  );
}
