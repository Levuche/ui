import { Block, type BlockRootProps } from '../atoms/block';
import { SiteLink } from '../atoms/link';
import { Thumb, type ThumbRatio } from '../atoms/thumb';
import { editable, editPath } from '../system/edit';
import type { LinkBehavior } from '../system/href';
import type { ImageSrc } from '../system/image';
import { ItemList } from '../molecules/item-list';
import {
  PICTURE_LAYOUT,
  PICTURE_MIN_WIDTH,
  itemLayout,
  itemPictureSizes,
  takeItemLayout,
  type ItemLayoutProps,
} from '../system/item-layout';

/** Pictures in a grid, three to a row unless set otherwise, each one a link if given. */
export function ImageGrid(
  props: BlockRootProps &
    ItemLayoutProps & {
      /** `alt` describes the picture; it also names the link. */
      images: (LinkBehavior & {
        src?: ImageSrc | null;
        alt: string;
        href?: string;
      })[];
      ratio?: ThumbRatio;
    }
) {
  const [layoutProps, { images, ratio = 'square', ...root }] =
    takeItemLayout(props);
  const layout = itemLayout(layoutProps, PICTURE_LAYOUT);
  return (
    <Block name="image-grid" defaults={{ tone: 'plain' }} {...root}>
      <ItemList
        layout={layout}
        minWidth={PICTURE_MIN_WIDTH}
        className="[--items-gap:0.5rem]"
      >
        {images.map(({ src, alt, href, ...link }, i) => {
          const picture = (
            <Thumb
              src={src}
              alt={alt}
              ratio={ratio}
              sizes={itemPictureSizes(layout)}
              className="w-full"
              marks={editable(editPath('images', i, 'src'), 'picture')}
            />
          );
          return href ? (
            <SiteLink
              key={`${i}-${alt}`}
              href={href}
              action="image_click"
              data-lift=""
              className="rounded-block-inner block"
              {...link}
              data-part="link"
              {...editable(editPath('images', i, 'href'), 'link')}
            >
              {picture}
            </SiteLink>
          ) : (
            <div key={`${i}-${alt}`}>{picture}</div>
          );
        })}
      </ItemList>
    </Block>
  );
}
