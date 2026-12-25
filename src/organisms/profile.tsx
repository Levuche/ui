import type { CSSProperties, ReactNode } from 'react';
import { Avatar } from '../atoms/avatar';
import { Block, type BlockRootProps } from '../atoms/block';
import { CheckIcon } from '../atoms/icons';
import { SectionStatus } from '../atoms/section-status';
import { HighlightedText } from '../molecules/highlighted-text';
import { WordRing, type WordRingLabels } from '../molecules/word-ring';
import { cn } from '../system/cn';
import {
  cleanHeaderStyle,
  nameSizeStyle,
  photoRingReach,
  photoRingStyle,
  tickStyle,
  type HeaderStyle,
} from '../system/header-style';
import { verifiedTickStyle } from '../system/link-marker';
import { editable } from '../system/edit';
import { toImageSource, type ImageSrc } from '../system/image';
import {
  nameLook,
  type NameCase,
  type NameColor,
  type NameWeight,
} from '../system/name-style';
import { filled } from '../system/filled';
import { cleanStatus } from '../system/status';

const NAME_SIZES = {
  md: 'text-block-title',
  lg: 'text-3xl tracking-tight',
  xl: 'text-4xl tracking-tight',
} as const;

/** The top of a creator's page: profile picture, name, tagline and more. */
export function CreatorHeader({
  name,
  tagline,
  avatar,
  avatarSize = 76,
  avatarShape = 'circle',
  avatarRing = false,
  initialsFont = 'body',
  badge,
  verified = false,
  verifiedLabel: verifiedLabelProp,
  verifiedColor,
  nameSize = 'md',
  nameColor,
  nameTint,
  nameCase,
  nameWeight,
  highlight,
  layout = 'stack',
  headingAs: Heading = 'h1',
  wordRing,
  wordRingSpeed,
  wordRingLabels,
  headerStyle,
  children,
  ...root
}: BlockRootProps & {
  name: string;
  tagline?: ReactNode;
  avatar?: ImageSrc | null;
  avatarSize?: number;
  avatarShape?: 'circle' | 'rounded' | 'square';
  avatarRing?: boolean;
  /**
   * The font of the initials shown when there's no picture: the page's own,
   * or the theme's display font.
   */
  initialsFont?: 'body' | 'display';
  /** Beside the name, after the verified tick. */
  badge?: ReactNode;
  /**
   * A tick in the button colour beside the name. The creator switches it on
   * and Levuche doesn't check anything, so it's a plain mark: no "Verified"
   * word is shown, and screen readers skip it unless `verifiedLabel` is set.
   */
  verified?: boolean;
  /**
   * What a screen reader says for the tick, as the creator typed it. Left
   * out or blank, the tick is decorative and screen readers skip it.
   */
  verifiedLabel?: string;
  /**
   * The tick's own colour, as "#1d9bf0" for a blue tick. Left out, the
   * button colour. Its check stays readable (see verifiedTickStyle).
   */
  verifiedColor?: string;
  /** `lg` and `xl` make the name bigger, for a page that leads with it. */
  nameSize?: 'md' | 'lg' | 'xl';
  /** The name's colour from the theme: text (as the rest), accent or links. */
  nameColor?: NameColor;
  /**
   * A colour of the creator's own for the name, in place of `nameColor`.
   * Only a plain colour is used (isSafeColor); nameColorIssue says whether
   * it can be read on the block.
   */
  nameTint?: string;
  /** `upper` writes the name in capitals; screen readers hear it as typed. */
  nameCase?: NameCase;
  /** How heavy the name is: bold if left out. */
  nameWeight?: NameWeight;
  /**
   * Words of the tagline to set apart, in italics and the theme's display
   * font. The tagline must be text that contains them; its **bold** and
   * *italic* marks are drawn, and the words match with or without them.
   */
  highlight?: string;
  /** `stack` puts the picture above the name; `row` beside it. */
  layout?: 'stack' | 'row';
  /** 'h1' on the creator's own page; 'p' inside a preview on another page. */
  headingAs?: 'h1' | 'h2' | 'p';
  /**
   * Words that turn slowly in a ring around the picture, such as "Chai •
   * Stories • Since 2019". It has a pause button and stays still for
   * visitors who ask for less motion; screen readers hear the words once.
   */
  wordRing?: string;
  /** Seconds for one turn of the ring, at least 5. */
  wordRingSpeed?: number;
  /** What the ring's pause button says. */
  wordRingLabels?: Partial<WordRingLabels>;
  /** Under the tagline, such as social icons or a button. */
  /**
   * The photo's ring and gap, where the tick sits with its size and line,
   * and the name's exact size and letter spacing (see header-style.ts).
   */
  headerStyle?: HeaderStyle;
  children?: ReactNode;
}) {
  const nameStyle = nameLook({
    color: nameColor,
    tint: nameTint,
    case: nameCase,
    weight: nameWeight,
  });
  // Only the creator's own words name the tick: Levuche checks nothing, so
  // it never says "Verified" for them (issue #295).
  const verifiedLabel = verifiedLabelProp?.trim() || undefined;
  const look = cleanHeaderStyle(headerStyle);
  const ownName = nameSizeStyle(look);
  const ownTick = tickStyle(look);
  const ring = photoRingStyle(look);
  const tickOnPhoto = verified && look?.tickPlace === 'photo';
  const tick = verified ? (
    <span
      {...(verifiedLabel
        ? { role: 'img', 'aria-label': verifiedLabel }
        : { 'aria-hidden': true })}
      data-tick=""
      className="bg-site-button text-site-on-button inline-flex size-5 flex-none items-center justify-center rounded-full"
      {...(ownTick ? { 'data-tick-own': '' } : {})}
      {...(tickOnPhoto ? { 'data-tick-on-photo': '' } : {})}
      style={
        ownTick
          ? { ...verifiedTickStyle(verifiedColor), ...ownTick }
          : verifiedTickStyle(verifiedColor)
      }
    >
      <CheckIcon size={13} strokeWidth={3} />
    </span>
  ) : null;
  // The header is at the top of the page, so its picture loads at once.
  const source = toImageSource(avatar);
  const picture = source ? { priority: true, ...source } : null;
  const words = (
    <>
      <Heading
        className={cn(
          'm-0 inline-flex flex-wrap items-center gap-x-1.5 gap-y-1',
          NAME_SIZES[nameSize] ?? NAME_SIZES.md,
          nameStyle.className
        )}
        style={ownName ? { ...nameStyle.style, ...ownName } : nameStyle.style}
      >
        {tick && !tickOnPhoto ? (
          // The tick stays with the name's last word when the name takes two
          // lines (#560, drawn by tokens.css). Room for it is kept after
          // that word, so it can't go to a line of its own.
          <span
            data-name-tick=""
            style={
              ownTick?.width
                ? ({ '--tick-size': ownTick.width } as CSSProperties)
                : undefined
            }
          >
            <span>
              <span data-part="name" {...editable('name')}>
                {name}
              </span>
            </span>
            {tick}
          </span>
        ) : (
          <span data-part="name" {...editable('name')}>
            {name}
          </span>
        )}
        {filled(badge) ? (
          // A small pill, not words at the name's size, so a longer badge
          // goes under the name instead of squeezing it. The space keeps the
          // heading's words apart for screen readers and search results; in
          // a flex row it takes no room.
          <>
            {' '}
            <span
              data-part="tag"
              {...editable('badge')}
              className="bg-site-surface-2 text-site-text-2 rounded-full px-2 py-0.5 text-xs leading-normal font-semibold"
            >
              {badge}
            </span>
          </>
        ) : null}
      </Heading>
      {filled(tagline) ? (
        <p
          data-part="detail"
          {...editable('tagline', 'longText')}
          className="text-site-text-2 m-0 text-sm whitespace-pre-line"
        >
          {typeof tagline === 'string' ? (
            <HighlightedText text={tagline} highlight={highlight} />
          ) : (
            tagline
          )}
        </p>
      ) : null}
    </>
  );
  const avatarImage = (
    <Avatar
      name={name}
      src={picture}
      // The photo is the first thing on the page, so a screen reader says
      // whose it is (#501). Initials stay silent: the name beside them says it.
      alt={picture ? name.trim() : ''}
      size={avatarSize}
      // On a page of tiles it grows into the tile's free room (#273).
      sizes={`(min-width: 672px) 224px, ${avatarSize}px`}
      shape={avatarShape}
      ring={avatarRing}
      initialsFont={initialsFont}
      marks={editable('avatar', 'picture')}
    />
  );
  // A live status set to go on the picture sits on the profile photo, and
  // so does the verified tick when the creator puts it there. Its own ring
  // and gap (header-style.ts) are drawn around it by tokens.css.
  const presence = root.presence;
  const onPhoto = cleanStatus(presence)?.target === 'picture';
  const framed =
    onPhoto || tickOnPhoto || ring ? (
      <span
        className="relative inline-flex flex-none"
        {...(ring ? { 'data-photo-ring': '', style: ring } : {})}
      >
        {avatarImage}
        {onPhoto ? (
          <SectionStatus
            status={presence}
            round={avatarShape === 'circle'}
            onPicture
          />
        ) : null}
        {tickOnPhoto ? tick : null}
      </span>
    ) : (
      avatarImage
    );
  const photo = wordRing?.trim() ? (
    <WordRing
      words={wordRing}
      size={avatarSize}
      // The words clear the photo's ring: its own ring and gap when it has
      // one (tokens.css draws it in place of the outline), else the
      // outline, 2px wide 2px out (ui#482).
      reach={ring ? photoRingReach(look) : avatarRing ? 4 : 0}
      speed={wordRingSpeed}
      labels={wordRingLabels}
      edit="wordRing"
    >
      {framed}
    </WordRing>
  ) : (
    framed
  );
  return (
    <Block
      as="header"
      name="creator-header"
      defaults={{ tone: 'plain', align: 'center' }}
      presenceOnPicture
      {...root}
    >
      {layout === 'row' ? (
        <div className="flex items-center gap-3 text-start">
          {photo}
          <div className="flex min-w-0 flex-col gap-1">{words}</div>
        </div>
      ) : (
        // Lines up with the block's own align. Tailwind has no items-inherit
        // class, so the style says it.
        <div
          data-profile-stack=""
          className="flex flex-col gap-2"
          style={{ alignItems: 'inherit' }}
        >
          {photo}
          {words}
        </div>
      )}
      {children}
    </Block>
  );
}
