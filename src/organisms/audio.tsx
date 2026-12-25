import type { ReactNode } from 'react';
import { Block, type BlockRootProps } from '../atoms/block';
import { SiteLink } from '../atoms/link';
import { AudioBar, type AudioBarLabels } from '../molecules/audio-bar';
import { ItemHead, type HeadingTag } from '../molecules/item-head';
import { LiveData } from '../molecules/live-data';
import { editable } from '../system/edit';
import type { LiveProps } from '../system/live';
import type { ImageSrc } from '../system/image';
import { usePageWords } from '../system/page-words';
import { MediaNotice } from '../molecules/media-notice';
import type { ConsentLabels } from '../system/privacy';
import { filled } from '../system/filled';

type AudioConsent = {
  /**
   * Whether the visitor agreed to the sites the audio is on, from the page's
   * cookie notice. False shows a line on what pressing play shares; leave it
   * out on pages that don't ask. Audio on the page's own site needs none.
   */
  consent?: boolean;
  /** `load` isn't used: the play button loads the audio. */
  consentLabels?: Partial<ConsentLabels>;
};

/** One track: play, pause, a bar to move through it, and the time. */
export function AudioPlayer({
  src,
  title,
  detail,
  image,
  transcriptHref,
  heading,
  labels,
  consent,
  consentLabels,
  headingAs = 'h3',
  ...root
}: BlockRootProps &
  AudioConsent & {
    src: string;
    title: string;
    /** Such as the artist. */
    detail?: ReactNode;
    image?: ImageSrc | null;
    /** A page with the words, for visitors who can't listen. */
    transcriptHref?: string;
    /** A heading above the player, such as "My new single". */
    heading?: ReactNode;
    labels?: Partial<AudioBarLabels>;
    headingAs?: HeadingTag;
  }) {
  return (
    <Block name="audio-player" {...root}>
      {filled(heading) ? (
        <ItemHead
          title={heading}
          headingAs={headingAs}
          edit={{ title: 'heading' }}
        />
      ) : null}
      <AudioBar
        src={src}
        title={title}
        detail={detail}
        image={image}
        transcriptHref={transcriptHref}
        labels={labels}
        edit={{
          src: 'src',
          title: 'title',
          detail: 'detail',
          image: 'image',
          transcriptHref: 'transcriptHref',
          transcript: 'labels.transcript',
        }}
      />
      <MediaNotice
        sources={[src]}
        consent={consent}
        consentLabels={consentLabels}
      />
    </Block>
  );
}

/** One podcast episode, as the app reads it from the show's feed. */
export type PodcastEpisode = {
  title: string;
  audioUrl: string;
  /** As the visitor reads it, such as "12 Nov 2026 · 42 min". */
  detail?: string;
  /** The episode's own page; the episode's title links there. */
  href?: string;
  image?: ImageSrc | null;
  /** A page with the episode's words. */
  transcriptUrl?: string;
};

/**
 * The newest episodes of a podcast, each with its own player. The app reads
 * the show's feed on its server and passes the episodes in.
 */
export function PodcastEpisodes({
  data,
  loading,
  error,
  updatedAt,
  title,
  limit = 5,
  allHref,
  allLabel: allLabelProp,
  labels,
  consent,
  consentLabels,
  headingAs = 'h2',
  ...root
}: BlockRootProps &
  AudioConsent &
  LiveProps<PodcastEpisode[]> & {
    title?: ReactNode;
    limit?: number;
    /** The show's page, for a link under the list. */
    allHref?: string;
    allLabel?: ReactNode;
    labels?: Partial<AudioBarLabels>;
    headingAs?: HeadingTag;
  }) {
  const own = usePageWords('props');
  const allLabel = allLabelProp === undefined ? own.allEpisodes : allLabelProp;
  return (
    <Block name="podcast-episodes" {...root}>
      {filled(title) ? (
        <ItemHead
          title={title}
          headingAs={headingAs}
          edit={{ title: 'title' }}
        />
      ) : null}
      <LiveData
        data={data}
        loading={loading}
        error={error}
        updatedAt={updatedAt}
      >
        {(episodes) => (
          <>
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {episodes.slice(0, limit).map((episode) => (
                <li key={episode.audioUrl}>
                  <AudioBar
                    src={episode.audioUrl}
                    title={episode.title}
                    detail={episode.detail}
                    image={episode.image}
                    transcriptHref={episode.transcriptUrl}
                    href={episode.href}
                    labels={labels}
                    edit={{ transcript: 'labels.transcript' }}
                  />
                </li>
              ))}
            </ul>
            <MediaNotice
              sources={episodes.slice(0, limit).map((e) => e.audioUrl)}
              consent={consent}
              consentLabels={consentLabels}
            />
            {allHref ? (
              <SiteLink
                data-part="link"
                {...editable('allHref', 'link')}
                href={allHref}
                newTab
                action="podcast_all"
                className="self-start text-sm font-semibold"
              >
                <span {...editable('allLabel')}>{allLabel}</span>
              </SiteLink>
            ) : null}
          </>
        )}
      </LiveData>
    </Block>
  );
}
