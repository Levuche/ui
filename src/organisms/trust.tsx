import { useId, type ReactNode } from 'react';
import { Avatar } from '../atoms/avatar';
import { Block, type BlockRootProps } from '../atoms/block';
import { ChevronDownIcon } from '../atoms/icons';
import { cn } from '../system/cn';
import { editPath, editable } from '../system/edit';
import { autoDir } from '../system/language';
import { Rating } from '../molecules/rating';
import type { ImageSrc } from '../system/image';
import { RichText } from '../molecules/rich-text';
import { ItemList } from '../molecules/item-list';
import {
  itemLayout,
  takeItemLayout,
  type ItemLayoutProps,
} from '../system/item-layout';

/** What buyers and fans say: a quote, who said it and an optional rating. */
export function Testimonials(
  props: BlockRootProps &
    ItemLayoutProps & {
      items: {
        quote: ReactNode;
        name: string;
        /** As "Bought the reel pack". */
        detail?: string;
        avatar?: ImageSrc | null;
        /** 1 to 5 stars. */
        rating?: number;
      }[];
      /** `filled` puts each quote on a card; `outline` draws a line round it. */
      cardTone?: 'filled' | 'outline';
    }
) {
  const [layoutProps, { items, cardTone = 'filled', ...root }] =
    takeItemLayout(props);
  const layout = itemLayout(layoutProps);
  return (
    <Block name="testimonials" defaults={{ tone: 'plain' }} {...root}>
      <ItemList layout={layout}>
        {items.map((item, i) => (
          <figure
            data-part="item"
            key={`${i}-${item.name}`}
            className={cn(
              'text-site-text rounded-block m-0 flex h-full flex-col gap-2.5 p-3.5',
              cardTone === 'outline'
                ? 'border-site-border border-2'
                : 'bg-site-surface'
            )}
          >
            {item.rating !== undefined ? (
              <p
                {...editable(editPath('items', i, 'rating'), 'setting')}
                className="m-0"
              >
                <Rating value={item.rating} />
              </p>
            ) : null}
            <blockquote
              data-part="quote"
              {...editable(editPath('items', i, 'quote'), 'longText')}
              className="m-0 leading-relaxed whitespace-pre-line"
            >
              {item.quote}
            </blockquote>
            <figcaption className="mt-auto flex items-center gap-2 text-sm">
              <Avatar
                name={item.name}
                src={item.avatar}
                size={32}
                marks={editable(editPath('items', i, 'avatar'), 'picture')}
              />
              <span className="flex min-w-0 flex-col">
                <span
                  data-part="name"
                  {...editable(editPath('items', i, 'name'))}
                  className="font-semibold"
                >
                  {item.name}
                </span>
                {item.detail ? (
                  <span
                    data-part="detail"
                    {...editable(editPath('items', i, 'detail'))}
                    className="text-site-text-2"
                  >
                    {item.detail}
                  </span>
                ) : null}
              </span>
            </figcaption>
          </figure>
        ))}
      </ItemList>
    </Block>
  );
}

/** One question of a FaqList. */
export type FaqItem = {
  question: string;
  answer: ReactNode;
  /** Shown open when the page loads. */
  open?: boolean;
};

/**
 * Which questions start open: those marked `open`, and the one at
 * `defaultOpen` (from 0; one past the last opens the last). With
 * `exclusive`, only the first of them, as the browser would.
 */
export function faqOpenAtFirst(
  items: readonly Pick<FaqItem, 'open'>[],
  exclusive = false,
  defaultOpen?: number
): boolean[] {
  const at =
    typeof defaultOpen === 'number' &&
    Number.isFinite(defaultOpen) &&
    defaultOpen >= 0 &&
    items.length
      ? Math.min(Math.floor(defaultOpen), items.length - 1)
      : -1;
  const open = items.map((item, i) => item.open === true || i === at);
  if (!exclusive) return open;
  const first = open.indexOf(true);
  return open.map((_, i) => i === first);
}

/**
 * Questions a visitor can open. `exclusive` lets only one be open at a time
 * (the browser closes the others; no JavaScript). A question marked `open`
 * starts open.
 */
export function FaqList(
  props: BlockRootProps &
    ItemLayoutProps & {
      items: FaqItem[];
      exclusive?: boolean;
      /**
       * For an app: the question open at first, by position from 0. One past
       * the last opens the last. Creators mark a question `open` instead.
       */
      defaultOpen?: number;
    }
) {
  const [layoutProps, { items, exclusive = false, defaultOpen, ...root }] =
    takeItemLayout(props);
  const layout = itemLayout(layoutProps);
  // Its own name, so two lists on a page don't close each other's questions.
  const id = useId();
  const group = exclusive ? `faq-${root.id ?? id}` : undefined;
  const open = faqOpenAtFirst(items, exclusive, defaultOpen);
  const questions = items.map((item, i) => (
    <details
      data-part="item"
      key={`${i}-${item.question}`}
      name={group}
      open={open[i] || undefined}
      className="bg-site-surface text-site-text rounded-block group"
    >
      <summary
        {...autoDir(item.question)}
        className="min-h-control-md flex cursor-pointer list-none items-center justify-between gap-3 p-3 font-semibold [&::-webkit-details-marker]:hidden"
      >
        <span data-part="title" {...editable(editPath('items', i, 'question'))}>
          {item.question}
        </span>
        <ChevronDownIcon
          size={20}
          className="flex-none transition-transform group-open:rotate-180 motion-reduce:transition-none"
        />
      </summary>
      {typeof item.answer === 'string' ? (
        // Typed words: bold, links and lists as a text block draws them.
        <RichText
          text={item.answer}
          marks={editable(editPath('items', i, 'answer'), 'longText')}
          className="text-site-text-2 px-3 pb-3 text-sm"
        />
      ) : (
        <div
          data-part="text"
          {...editable(editPath('items', i, 'answer'), 'longText')}
          className="text-site-text-2 px-3 pb-3 text-sm leading-relaxed whitespace-pre-line"
        >
          {item.answer}
        </div>
      )}
    </details>
  ));
  return (
    <Block
      name="faq-list"
      defaults={{ tone: 'plain' }}
      {...root}
      className={cn('gap-2', root.className)}
    >
      {layout.as === 'stack' ? (
        // One under another, as before the layouts: the questions themselves.
        questions
      ) : (
        <ItemList layout={layout} className="items-start">
          {questions}
        </ItemList>
      )}
    </Block>
  );
}
