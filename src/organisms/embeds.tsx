import type { ReactNode } from 'react';
import { Block, type BlockRootProps } from '../atoms/block';
import { LinkIcon, PlayIcon } from '../atoms/icons';
import { ItemHead, type HeadingTag } from '../molecules/item-head';
import { LinkTile } from '../molecules/link-tile';
import { PlayFrame } from '../molecules/play-frame';
import {
  amazonMusicEmbed,
  appleMusicEmbed,
  deezerEmbed,
  embedFor,
  instagramEmbed,
  soundcloudEmbed,
  spotifyEmbed,
  tiktokEmbed,
  type Embed,
  type EmbedService,
} from '../system/embeds';
import { youtubeId } from './media';
import { editable } from '../system/edit';
import type { ImageSrc } from '../system/image';
import { WORDS_EN } from '../system/words/en';
import { usePageWords } from '../system/page-words';
import { OUTSIDE_SERVICES, type ConsentLabels } from '../system/privacy';
import { filled } from '../system/filled';

/** What every player from another site may do inside its frame. */
const SANDBOX =
  'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation';

export type EmbedLabels = {
  /** The play button's name. {title} is filled in. */
  play: string;
};

export const EMBED_LABELS: EmbedLabels = WORDS_EN.embed;

type EmbedProps = BlockRootProps & {
  /** The link the creator pasted. */
  url: string;
  /** What's playing, for screen readers and the heading. */
  title: string;
  /** Shows the title above the player. */
  showTitle?: boolean;
  detail?: ReactNode;
  /** A picture shown until the visitor presses play. */
  poster?: ImageSrc | null;
  labels?: Partial<EmbedLabels>;
  /**
   * Whether the visitor agreed to the service, from the page's cookie
   * notice. False shows a notice and a Load button first; leave it out on
   * pages that don't ask.
   */
  consent?: boolean;
  consentLabels?: Partial<ConsentLabels>;
  headingAs?: HeadingTag;
};

/**
 * The player for an embed, or the link as a plain tile when the link isn't
 * one the block can play. Loads the other site only after a press.
 */
function EmbedBody({
  name,
  embed,
  url,
  title,
  showTitle = false,
  detail,
  poster,
  labels,
  consent,
  consentLabels,
  headingAs = 'h3',
  ...root
}: EmbedProps & { name: string; embed: Embed | null }) {
  const words = usePageWords('embed', labels);
  return (
    <Block name={name} data-service={embed?.service} {...root}>
      {/* A plain link's tile shows its own title and detail. */}
      {showTitle && embed ? (
        <ItemHead
          title={title}
          detail={detail}
          headingAs={headingAs}
          edit={{ title: 'title', detail: 'detail' }}
        />
      ) : null}
      {embed ? (
        // The cover picture shows until play is pressed: a click on it
        // changes the picture.
        <div data-part="media" {...editable('poster', 'picture')}>
          <PlayFrame
            src={embed.src}
            title={title}
            poster={poster}
            blank={{
              // Said once: not again under the title above the player.
              title: showTitle ? undefined : title,
              edit: 'title',
              site: OUTSIDE_SERVICES[embed.service].name,
            }}
            ratio={embed.shape}
            playLabel={words.play.replace('{title}', title)}
            playIcon={<PlayIcon size={28} />}
            sandbox={SANDBOX}
            href={url}
            hrefEdit="url"
            action={`play_${embed.service}`}
            tint={embed.tint}
            host={embed.host}
            consent={consent}
            site={OUTSIDE_SERVICES[embed.service].name}
            consentLabels={consentLabels}
          />
        </div>
      ) : (
        <LinkTile
          href={url}
          icon={<LinkIcon size={20} />}
          detail={
            filled(detail) ? (
              <span data-part="detail" {...editable('detail', 'longText')}>
                {detail}
              </span>
            ) : undefined
          }
          tileStyle="soft"
          edit={{ href: 'url' }}
        >
          <span data-part="title" {...editable('title')}>
            {title}
          </span>
        </LinkTile>
      )}
      {/* Without the title above the player, its detail sits under it. */}
      {embed && !showTitle && filled(detail) ? (
        <p
          data-part="detail"
          {...editable('detail', 'longText')}
          className="text-site-text-2 m-0 text-sm whitespace-pre-line"
        >
          {detail}
        </p>
      ) : null}
    </Block>
  );
}

/** A Spotify track, album, playlist, podcast show or episode. */
export function SpotifyEmbed(props: EmbedProps) {
  return (
    <EmbedBody
      name="spotify-embed"
      embed={spotifyEmbed(props.url)}
      {...props}
    />
  );
}

/** How a SoundCloud player looks: a slim bar, or big artwork. */
export type SoundCloudPlayer = 'compact' | 'visual';

/**
 * A SoundCloud track or playlist, in the page's button colour. `player`
 * picks the slim compact player (the default) or the one with big artwork.
 */
export function SoundCloudEmbed({
  player = 'compact',
  ...props
}: EmbedProps & { player?: SoundCloudPlayer }) {
  return (
    <EmbedBody
      name="soundcloud-embed"
      embed={soundcloudEmbed(props.url, { visual: player === 'visual' })}
      {...props}
    />
  );
}

/** An Apple Music song, album or playlist. */
export function AppleMusicEmbed(props: EmbedProps) {
  return (
    <EmbedBody
      name="apple-music-embed"
      embed={appleMusicEmbed(props.url)}
      {...props}
    />
  );
}

/** A Deezer track, album or playlist. */
export function DeezerEmbed(props: EmbedProps) {
  return (
    <EmbedBody name="deezer-embed" embed={deezerEmbed(props.url)} {...props} />
  );
}

/**
 * An Amazon Music song, album or playlist, from any of Amazon Music's
 * country sites (ui#498).
 */
export function AmazonMusicEmbed(props: EmbedProps) {
  return (
    <EmbedBody
      name="amazon-music-embed"
      embed={amazonMusicEmbed(props.url)}
      {...props}
    />
  );
}

/**
 * One TikTok video. Visitors see its cover, and tapping it plays the video
 * in place, also on a live page, which runs no script (ui#495).
 */
export function TikTokVideo(props: EmbedProps) {
  return (
    <EmbedBody name="tiktok-video" embed={tiktokEmbed(props.url)} {...props} />
  );
}

/** One Instagram post or reel. */
export function InstagramPost(props: EmbedProps) {
  return (
    <EmbedBody
      name="instagram-post"
      embed={instagramEmbed(props.url)}
      {...props}
    />
  );
}

/**
 * Any link from a service on the list (YouTube, Spotify, TikTok, Instagram,
 * Vimeo, SoundCloud, Loom, Apple Music, Deezer, Amazon Music, Apple
 * Podcasts, Twitch videos and clips, and X and Threads posts) shows a cover, and a press
 * plays it in place, also on a live page, which runs no script (ui#495).
 * Twitch must be told the page's host, which takes script, so on a live
 * page its cover opens Twitch in a new tab. Anything else is shown as a
 * link. `services` narrows the list; empty allows all.
 */
export function LinkEmbed({
  services,
  ...props
}: EmbedProps & { services?: readonly EmbedService[] }) {
  return (
    <EmbedBody
      name="link-embed"
      embed={embedFor(props.url, { services, youtubeId })}
      {...props}
    />
  );
}
