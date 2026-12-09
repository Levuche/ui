import { TitleWords } from '../molecules/highlighted-text';
import type { ReactNode } from 'react';
import { Block, type BlockRootProps } from '../atoms/block';
import { ArrowRightIcon } from '../atoms/icons';
import { Ribbon } from '../atoms/text';
import { MediaBeside } from '../molecules/card-media';
import { CardPriceView } from '../molecules/card-price';
import { SellButton, type SellProps } from '../molecules/sell-button';
import type { HeadingTag } from '../molecules/item-head';
import { cleanCardMedia, type CardMedia } from '../system/card-media';
import { cleanCardPrice, type CardPrice } from '../system/card-price';
import { cn } from '../system/cn';
import { textStyleCss, type TextStyle } from '../system/text-style';
import { editable } from '../system/edit';
import type { LinkBehavior } from '../system/href';
import { sellJson } from '../system/sell';
import { filled } from '../system/filled';

/**
 * What sits beside an action card's title: the shared card media (see
 * card-media.ts), which grew out of this card's own picture, covers and
 * photo. Kept under this name for code that already uses it.
 */
export type ActionCardMedia = CardMedia;

/**
 * A bold card that leads the eye to one of the creator's main offers: a
 * title, a line of detail, something to look at beside them, and a bar
 * across the bottom that says what happens next. It's in the accent colour
 * unless the creator picks another tone.
 *
 * The whole card is one press: a link to `href`, or with `sell` a link to
 * the app's buy page, as the selling blocks do.
 */
export function ActionCard({
  title,
  highlight,
  detail,
  buttonLabel,
  href,
  media,
  price,
  titleStyle,
  detailStyle,
  ribbon,
  headingAs: Heading = 'h2',
  action,
  sell,
  sellState,
  sellLabels,
  buyHref,
  renderBuy,
  newTab,
  sponsored,
  nofollow,
  opens,
  ...root
}: BlockRootProps &
  LinkBehavior &
  SellProps & {
    title: string;
    /** Words of the title to set apart (see HIGHLIGHT_SETTING). */
    highlight?: string;
    detail?: ReactNode;
    /** The words on the bar, such as "Book a call". */
    buttonLabel: ReactNode;
    /** Where the card goes. Not needed with `sell`. */
    href?: string | null;
    media?: ActionCardMedia;
    /**
     * A price under the words, with the saving worked out (see
     * card-price.ts). Not shown with `sell`: a product brings its own price.
     */
    price?: CardPrice;
    /** The title's own font, size, weight, spacing and colour (text-style.ts). */
    titleStyle?: TextStyle;
    /** The detail line's own text style. */
    detailStyle?: TextStyle;
    /** A small tilted label over the top corner, such as "Most popular". */
    ribbon?: ReactNode;
    headingAs?: HeadingTag;
    /** The press's name in tracking. Defaults to buy with `sell`, else link_click. */
    action?: string;
  }) {
  // A sell that can't check out falls back to the link, as SellButton does.
  const selling = Boolean(sellJson(sell));
  // SellButton passes no marks on, so the bar's inside carries them.
  const bar = selling ? editable('sell', 'setting') : editable('href', 'link');
  // After the words unless the creator picks another side (see card-media.ts).
  const shownMedia = cleanCardMedia(media);
  // A card that sells shows the product's price, never a typed one.
  const shownPrice = selling ? null : cleanCardPrice(price);
  const words = (
    <>
      <Heading
        data-part="title"
        {...editable('title')}
        className="text-block-title m-0 font-bold"
        style={textStyleCss(titleStyle)}
      >
        <TitleWords text={title} highlight={highlight} />
      </Heading>
      {filled(detail) ? (
        <p
          data-part="detail"
          {...editable('detail', 'longText')}
          className="text-site-text-2 m-0 whitespace-pre-line"
          style={textStyleCss(detailStyle)}
        >
          {detail}
        </p>
      ) : null}
      {shownPrice ? <CardPriceView price={shownPrice} /> : null}
    </>
  );
  return (
    <Block
      as="article"
      name="action-card"
      defaults={{ tone: 'accent' }}
      presenceOnPicture={shownMedia !== null}
      {...root}
      className={cn('relative', root.className)}
    >
      {filled(ribbon) ? (
        <Ribbon data-part="tag" {...editable('ribbon')}>
          {ribbon}
        </Ribbon>
      ) : null}
      {shownMedia ? (
        <MediaBeside media={shownMedia} usual="end" presence={root.presence}>
          {words}
        </MediaBeside>
      ) : (
        <div className="flex items-center gap-4">
          <div className="flex min-w-0 flex-1 flex-col gap-1">{words}</div>
        </div>
      )}
      <SellButton
        edit={{ href: 'href', sell: 'sell' }}
        href={href}
        sell={sell}
        sellState={sellState}
        sellLabels={sellLabels}
        buyHref={buyHref}
        renderBuy={renderBuy}
        action={action ?? (selling ? 'buy' : 'link_click')}
        newTab={newTab}
        sponsored={sponsored}
        nofollow={nofollow}
        opens={opens}
        // The bar's ::after covers the card, so a press anywhere on the card
        // is a press on it. The buy link is a link too, so the same holds.
        className="after:absolute after:inset-0 after:content-['']"
      >
        <span
          {...bar}
          className="flex w-full items-center justify-between gap-3"
        >
          <span {...editable('buttonLabel')}>{buttonLabel}</span>
          <span
            aria-hidden
            data-button-arrow-box=""
            className="bg-site-on-button text-site-button flex size-7 flex-none items-center justify-center rounded-full"
          >
            <ArrowRightIcon
              size={16}
              data-button-arrow=""
              className="rtl:-scale-x-100"
            />
          </span>
        </span>
      </SellButton>
    </Block>
  );
}
