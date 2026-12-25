import { Block, type BlockRootProps } from '../atoms/block';
import { SiteLink } from '../atoms/link';
import { Thumb } from '../atoms/thumb';
import { editable, editPath } from '../system/edit';
import { PlayFrame } from '../molecules/play-frame';
import { CardActions } from '../molecules/card-actions';
import type { CardAction } from '../system/card-actions';
import type { ImageSrc } from '../system/image';
import { ItemList } from '../molecules/item-list';
import {
  PICTURE_MIN_WIDTH,
  REEL_LAYOUT,
  itemLayout,
  itemPictureSizes,
  takeItemLayout,
  type ItemLayoutProps,
} from '../system/item-layout';
import { OUTSIDE_SERVICES, type ConsentLabels } from '../system/privacy';
import { youtubePlaylistId } from '../system/embeds';
import { usePageWords } from '../system/page-words';

/** Reel thumbnails (9:14), three to a row unless set otherwise, each one a link if given. */
export function ReelGrid(
  props: BlockRootProps &
    ItemLayoutProps & {
      reels: { image?: ImageSrc | null; label?: string; href?: string }[];
    }
) {
  const [layoutProps, { reels, ...root }] = takeItemLayout(props);
  const layout = itemLayout(layoutProps, REEL_LAYOUT);
  const own = usePageWords('props');
  return (
    <Block name="reel-grid" defaults={{ tone: 'plain' }} {...root}>
      <ItemList
        layout={layout}
        minWidth={PICTURE_MIN_WIDTH}
        className="[--items-gap:0.5rem]"
      >
        {reels.map((reel, i) => {
          const tile = (
            <Thumb
              src={reel.image}
              ratio="reel"
              sizes={itemPictureSizes(layout)}
              className="w-full"
              marks={editable(editPath('reels', i, 'image'), 'picture')}
            />
          );
          return reel.href ? (
            <SiteLink
              key={i}
              href={reel.href}
              newTab
              action="open_reel"
              data-part="card"
              {...editable(editPath('reels', i, 'href'), 'link')}
              aria-label={
                reel.label?.trim() || own.reel.replace('{n}', String(i + 1))
              }
              className="block"
            >
              {tile}
            </SiteLink>
          ) : (
            <div key={i}>{tile}</div>
          );
        })}
      </ItemList>
    </Block>
  );
}

/**
 * The 11-character video id from a YouTube address the creator pastes:
 * youtube.com/watch?v=, youtu.be/, /shorts/, /embed/ or /live/. Null when it
 * isn't a YouTube video.
 */
export function youtubeId(input: string): string | null {
  const ID = /^[\w-]{11}$/;
  const value = input.trim();
  if (ID.test(value)) return value;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m|music)\./, '');
  let id: string | null = null;
  if (host === 'youtu.be') {
    id = url.pathname.split('/')[1] ?? null;
  } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const [, kind, rest] = url.pathname.split('/');
    id =
      kind === 'watch'
        ? url.searchParams.get('v')
        : ['shorts', 'embed', 'live'].includes(kind ?? '')
          ? (rest ?? null)
          : null;
  }
  return id && ID.test(id) ? id : null;
}

/** True for a YouTube Shorts address (youtube.com/shorts/…). */
export function isShortsLink(input: string): boolean {
  try {
    const url = new URL(input.trim());
    const host = url.hostname.replace(/^(www|m)\./, '');
    return host === 'youtube.com' && url.pathname.split('/')[1] === 'shorts';
  } catch {
    return false;
  }
}

/**
 * A YouTube video on the creator's page. It shows the video's picture and a
 * play button first, and loads YouTube (in its privacy-enhanced mode) only
 * when the visitor presses play, so the page stays fast and sets no YouTube
 * cookies until then. With `consent={false}` it also skips YouTube's picture
 * and says what loading will share before the visitor presses Load.
 *
 * A playlist's link (youtube.com/playlist?list=…) plays the playlist, and a
 * video's link inside a playlist plays that video, then the rest of the
 * list. A playlist's own link has no video to take a picture from, so it
 * shows the cover picture, or none, until play.
 */
export function YouTubeVideo({
  video,
  title,
  poster,
  vertical = false,
  start,
  playLabel,
  actions,
  consent,
  consentLabels,
  ...root
}: BlockRootProps & {
  /** The video's or playlist's address, or a video's id. */
  video: string;
  /** What the video is, for screen readers, such as "How tea came to India". */
  title: string;
  /** A picture to show before play; defaults to YouTube's own. */
  poster?: ImageSrc | null;
  /** True for a Short (9:16). A Shorts link is upright without it. */
  vertical?: boolean;
  /** Start this many seconds in. */
  start?: number;
  /** The play button's name; defaults to "Play: {title}" in the page’s language. */
  playLabel?: string;
  /** Up to two buttons under the video (see card-actions.ts). */
  actions?: CardAction[];
  /**
   * Whether the visitor agreed to YouTube, from the page's cookie notice.
   * False shows a notice and a Load button first; leave it out on pages
   * that don't ask.
   */
  consent?: boolean;
  consentLabels?: Partial<ConsentLabels>;
}) {
  const id = youtubeId(video);
  const list = youtubePlaylistId(video);
  if (!id && !list) return null;
  // A Shorts link is upright however the toggle was left.
  const upright = Boolean(id) && (vertical || isShortsLink(video));
  const seconds = id && start && start > 0 ? Math.floor(start) : 0;
  const inList = list ? `&list=${list}` : '';
  // The player: the video (in its playlist, when the link has one), or
  // the playlist from its first video.
  const src = id
    ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0${inList}${seconds ? `&start=${seconds}` : ''}`
    : `https://www.youtube-nocookie.com/embed/videoseries?list=${list}&autoplay=1&rel=0`;
  // The video or playlist on YouTube itself, for a page that runs no script.
  const watch = !id
    ? `https://www.youtube.com/playlist?list=${list}`
    : upright
      ? `https://www.youtube.com/shorts/${id}`
      : `https://www.youtube.com/watch?v=${id}${inList}${seconds ? `&t=${seconds}` : ''}`;
  return (
    <Block name="youtube-video" defaults={{ tone: 'plain' }} {...root}>
      {/* The cover picture, or YouTube's own when it's left empty. */}
      {/* In a tile taller than the video, the cover takes the room left
          (tokens.css, #273). */}
      <div
        data-part="media"
        {...editable('poster', 'picture')}
        className="lv-tile-fill"
      >
        <PlayFrame
          className="lv-tile-grow"
          src={src}
          title={title}
          playLabel={playLabel}
          poster={
            poster === undefined && consent !== false && id
              ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
              : poster
          }
          blank={{ title, edit: 'title', site: OUTSIDE_SERVICES.youtube.name }}
          ratio={upright ? 'vertical' : 'video'}
          href={watch}
          consent={consent}
          site={OUTSIDE_SERVICES.youtube.name}
          consentLabels={consentLabels}
        />
      </div>
      <CardActions actions={actions} />
    </Block>
  );
}
