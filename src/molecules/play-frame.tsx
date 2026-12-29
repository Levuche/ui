'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { PlayIcon } from '../atoms/icons';
import { cn } from '../system/cn';
import { editable } from '../system/edit';
import { isExternalHref, safeHref } from '../system/href';
import { hostedSrc, playsInPage, tintedSrc } from '../system/embeds';
import { consentNotice, siteName, type ConsentLabels } from '../system/privacy';
import { ConsentCover } from './consent-cover';
import { NO_MARKER } from './dialog-button';
import {
  focusStyle,
  columnSizes,
  imageAttrs,
  toImageSource,
  type ImageSrc,
} from '../system/image';
import { useHydrated } from '../system/locale';
import { usePageWords } from '../system/page-words';
import { usePreviewMode } from '../system/preview-mode';
import { useInOverlay } from '../system/in-overlay';
import { filled } from '../system/filled';

/** The shape of an embedded player. */
export type FrameRatio =
  'video' | 'vertical' | 'square' | 'audio' | 'track' | 'tall';

const FRAME_RATIOS: Record<FrameRatio, string> = {
  video: 'aspect-video',
  vertical: 'mx-auto aspect-[9/16] max-w-90',
  square: 'aspect-square',
  audio: 'h-38',
  track: 'h-44',
  tall: 'h-88',
};

/* The consent cover grows to fit its words, so heights are minimums. */
const COVER_RATIOS: Record<FrameRatio, string> = {
  ...FRAME_RATIOS,
  audio: 'min-h-38',
  tall: 'min-h-88',
};

/**
 * A player from another site (YouTube, Spotify, a podcast) that loads only
 * when the visitor presses play. Until then it's a picture and a button, so
 * the page stays fast and the other site sets no cookies. `autoLoad` skips
 * the button, for players that are only a few kilobytes.
 *
 * With `consent={false}` (the visitor hasn't agreed to the site yet) it shows
 * a line on what loading will share, and a Load button instead;
 * the press loads it.
 * In preview mode (the page editor) it never loads: the picture and button
 * stay as a still placeholder, and a press does nothing.
 *
 * On a page that runs no script, such as a live levuche.page, it plays in
 * place too (ui#495): the picture and button are the `<summary>` of a
 * `<details>`, and the player is an <object> inside it that isn't drawn,
 * so hasn't loaded, until the visitor's press opens the `<details>`. Then
 * the player takes the picture's place. As in a sheet (below), an <object>
 * takes no allow list, so the visitor presses play once more in the player
 * itself, full screen stays on the other site, and only the fixed players
 * in embeds.ts load this way (IN_PAGE_PLAYER_ORIGINS). Once the page runs
 * script, the picture and button are drawn as before and a press plays at
 * once.
 *
 * With `href` (the thing's own page at the other site) the play button of
 * any other player is a link to that page: with script the press plays
 * here, and on a page that runs no script it opens the other site, so the
 * button is never dead. A player that plays in place keeps that link
 * inside its <object>, for a browser that can't load it.
 *
 * In a sheet or pop-up (SiteOverlay) it plays in the page with no script
 * (ui#364): the player is an <object> in the page's HTML. A closed sheet
 * isn't drawn, and an <object> that hasn't been drawn hasn't loaded, so
 * nothing loads from the other site until the visitor opens the sheet.
 * Closing the sheet doesn't stop it: Chrome keeps a hidden <object>'s page
 * running, so a playing song or video goes on until the visitor opens the
 * sheet again and pauses it (chosen over reloading the page on
 * close; ui#364). A link to the thing's own
 * page is inside, for a browser that can't load it. An <object> takes no
 * sandbox or allow list, so the visitor presses play in the player, and
 * full screen stays on the other site; only the fixed players in embeds.ts
 * reach it (IN_PAGE_PLAYER_ORIGINS), each at its own privacy-friendly
 * address; any other player in a sheet works as it does elsewhere.
 *
 * Where a player can't say so itself, a visitor may meet an empty frame: a
 * service their country blocks, or one that's down. So once one plays in
 * place, a link under it opens the thing's own page.
 *
 * With no picture, `blank` writes what it is beside the button: its title
 * and the service it's from (app#1501). A frame too narrow for words keeps
 * the button alone. With a picture nothing changes.
 */
export function PlayFrame({
  src,
  title,
  poster,
  blank,
  drawing,
  playLabel,
  ratio = 'video',
  allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen',
  autoLoad = false,
  playIcon,
  sandbox,
  href,
  hrefEdit,
  action = 'play',
  tint,
  host,
  onPlay,
  consent,
  site,
  notice,
  consentLabels,
  className,
  frameClassName,
}: {
  /** The player's address, from a trusted maker (see each block). */
  src: string;
  /** What's playing, for screen readers, such as "How tea came to India". */
  title: string;
  poster?: ImageSrc | null;
  /**
   * What the frame says when it has no picture: the title (leave it out
   * when it's already above the frame), the setting it comes from, and the
   * service's name.
   */
  blank?: { title?: string; edit?: string; site: string };
  /** Drawn behind the button when there's no picture, such as a map. */
  drawing?: ReactNode;
  /** The play button's name; defaults to "Play: {title}" in the page's language. */
  playLabel?: string;
  ratio?: FrameRatio;
  allow?: string;
  autoLoad?: boolean;
  playIcon?: ReactNode;
  /** Limits what the player may do, as the iframe's sandbox. */
  sandbox?: string;
  /**
   * The thing's own page at the other site (https or http), opened in a new
   * tab when the page runs no script. See above.
   */
  href?: string;
  /**
   * The setting `href` comes from, when the creator typed it (as 'url'),
   * so the link is marked as that setting like any other link on the page.
   */
  hrefEdit?: string;
  /** What the press is called in `onAction`. */
  action?: string;
  /**
   * For a player that takes a colour: the setting in `src` that gets the
   * page's button colour, as #rrggbb, when play is pressed.
   */
  tint?: string;
  /**
   * For a player that must be told which site it's on (Twitch): the setting
   * in `src` that gets the page's own host when play is pressed (so it
   * never loads with `autoLoad`).
   */
  host?: string;
  onPlay?: () => void;
  /** False until the visitor agrees to the site; see above. */
  consent?: boolean;
  /** The site's name in the notice, such as "YouTube"; defaults to its host. */
  site?: string;
  /** What loading shares; defaults to the page's notice for `site`. */
  notice?: string;
  consentLabels?: Partial<ConsentLabels>;
  className?: string;
  /** Classes on the player itself, not on the picture before it loads. */
  frameClassName?: string;
}) {
  const preview = usePreviewMode();
  const hydrated = useHydrated();
  const consentWords = usePageWords('consent', consentLabels);
  const embedWords = usePageWords('embed');
  const [playing, setPlaying] = useState(
    autoLoad && consent !== false && !preview
  );
  // Read from the page when play is pressed, so the server and the first
  // render agree and the player matches the theme around it.
  const [color, setColor] = useState<string | null>(null);
  const [pressed, setPressed] = useState(false);
  // Like the colour, read in the browser when play is pressed: the server
  // doesn't know which address the page is opened at. So a player with
  // `host` loads on a press only, never with autoLoad.
  const [pageHost, setPageHost] = useState<string | null>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  // After a press, focus moves into what loaded, not back to the page.
  useEffect(() => {
    if (pressed) frameRef.current?.focus();
  }, [pressed]);
  const frame = cn(
    'bg-site-surface-2 rounded-block-inner relative block w-full overflow-hidden',
    FRAME_RATIOS[ratio] ?? FRAME_RATIOS.video,
    className
  );
  const cover = toImageSource(poster);
  const inSheet = useInOverlay();
  const page = safeHref(href);
  if (inSheet && !preview && consent !== false && playsInPage(src)) {
    const label = playLabel ?? embedWords.play.replace('{title}', title);
    return (
      <div className={frame} data-player="in-page">
        <object
          data={src}
          type="text/html"
          title={title}
          aria-label={title}
          className={cn('absolute inset-0 size-full border-0', frameClassName)}
        >
          {page && isExternalHref(page) ? (
            <a
              href={page}
              target="_blank"
              rel="noopener noreferrer"
              data-action={action}
              aria-label={label}
              className="text-site-link absolute inset-0 flex items-center justify-center underline"
              {...editable(hrefEdit, 'link')}
            >
              {title}
            </a>
          ) : null}
        </object>
      </div>
    );
  }
  if (playing && !preview) {
    return (
      <div className={frame}>
        {/* A player that needs the host waits the moment it takes to read it. */}
        {host && !pageHost ? null : (
          <iframe
            ref={frameRef}
            src={hostedSrc(tintedSrc(src, tint, color), host, pageHost)}
            sandbox={sandbox}
            title={title}
            allow={allow}
            allowFullScreen
            loading={autoLoad ? 'lazy' : undefined}
            className={cn(
              'absolute inset-0 size-full border-0',
              frameClassName
            )}
          />
        )}
      </div>
    );
  }
  const press = (event?: { currentTarget: Element }) => {
    if (preview) return;
    if (tint && event) {
      setColor(
        getComputedStyle(event.currentTarget)
          .getPropertyValue('--site-button')
          .trim() || null
      );
    }
    if (host) setPageHost(window.location.hostname);
    setPlaying(true);
    setPressed(true);
    onPlay?.();
  };
  if (consent === false) {
    return (
      <ConsentCover
        notice={
          notice ?? consentNotice(site ?? siteName(src) ?? src, consentWords)
        }
        load={consentWords.load}
        title={title}
        action={action}
        onLoad={press}
        className={cn(COVER_RATIOS[ratio] ?? COVER_RATIOS.video, className)}
        cover={
          cover ? (
            <img
              {...imageAttrs(cover, columnSizes())}
              alt=""
              style={focusStyle(cover)}
              className="rounded-block-inner absolute inset-0 size-full object-cover"
            />
          ) : null
        }
      />
    );
  }
  const play = playLabel ?? embedWords.play.replace('{title}', title);
  // Every word on the frame is in its name, for a visitor who speaks it.
  const label = blank && !cover ? `${play}, ${blank.site}` : play;
  const button = 'bg-site-button text-site-on-button';
  /** The cover again, with no words: what an <object> falls back to. */
  const face = (
    <>
      {cover ? (
        <img
          {...imageAttrs(cover, columnSizes())}
          alt=""
          style={focusStyle(cover)}
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        drawing
      )}
      <span
        aria-hidden
        className={cn(
          button,
          'absolute top-1/2 left-1/2 flex size-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full'
        )}
      >
        {playIcon ?? <PlayIcon size={28} />}
      </span>
    </>
  );
  // The control's own name (aria-label) says these words already.
  const front =
    blank && !cover ? (
      <span
        aria-hidden
        data-blank-cover=""
        className="@container absolute inset-0"
      >
        <span
          className={cn(
            'flex size-full items-center justify-center gap-3 p-3',
            ratio === 'vertical' || ratio === 'square'
              ? 'flex-col text-center'
              : 'text-start'
          )}
        >
          <span
            className={cn(
              button,
              'flex size-16 flex-none items-center justify-center rounded-full'
            )}
          >
            {playIcon ?? <PlayIcon size={28} />}
          </span>
          <span className="flex max-w-full min-w-0 flex-col gap-0.5 @max-[11rem]:hidden">
            {filled(blank.title) ? (
              <span
                data-part="title"
                {...editable(blank.edit)}
                className="text-site-text line-clamp-3 text-base leading-tight font-bold [overflow-wrap:anywhere]"
              >
                {blank.title}
              </span>
            ) : null}{' '}
            <span className="text-site-text-2 text-sm leading-tight">
              {blank.site}
            </span>
          </span>
        </span>
      </span>
    ) : (
      face
    );
  if (!hydrated && !preview && playsInPage(src)) {
    // No script yet, and on a live page there never is: the press opens the
    // <details>, and only then is the player drawn, so only then loaded.
    const player = (
      <details
        className={cn(frame, 'group/player peer/player')}
        data-player="in-place"
      >
        <summary
          data-action={action}
          data-part="media"
          aria-label={label}
          className={cn(
            'absolute inset-0 cursor-pointer group-open/player:hidden',
            NO_MARKER
          )}
        >
          {front}
        </summary>
        <object
          data={src}
          type="text/html"
          title={title}
          aria-label={title}
          className={cn(
            'absolute inset-0 hidden size-full border-0 group-open/player:block',
            frameClassName
          )}
        >
          {/* A browser that can't load it gets what every live page had
              before: the cover as a link to the thing's own page. */}
          {page && isExternalHref(page) ? (
            <a
              href={page}
              target="_blank"
              rel="noopener noreferrer"
              data-action={action}
              aria-label={label}
              className="absolute inset-0 block"
              {...editable(hrefEdit, 'link')}
            >
              {face}
            </a>
          ) : null}
        </object>
      </details>
    );
    if (!page || !isExternalHref(page)) return player;
    return (
      <div className="w-full">
        {player}
        <a
          href={page}
          target="_blank"
          rel="noopener noreferrer"
          data-action={action}
          data-player-page=""
          className="text-site-link mt-2 hidden min-h-6 w-fit text-sm underline peer-open/player:block"
        >
          {embedWords.open.replace('{site}', site ?? siteName(src) ?? page)}
        </a>
      </div>
    );
  }
  if (page && isExternalHref(page) && !preview) {
    return (
      <a
        href={page}
        target="_blank"
        rel="noopener noreferrer"
        data-action={action}
        onClick={(event) => {
          // With script, play here; without, the link opens the other site.
          event.preventDefault();
          press(event);
        }}
        aria-label={label}
        className={cn(frame, 'cursor-pointer')}
        data-part="media"
        {...editable(hrefEdit, 'link')}
      >
        {front}
      </a>
    );
  }
  return (
    <button
      type="button"
      data-action={action}
      data-preview-placeholder={preview ? '' : undefined}
      onClick={press}
      aria-label={label}
      className={cn(frame, 'cursor-pointer border-0 p-0')}
    >
      {front}
    </button>
  );
}
