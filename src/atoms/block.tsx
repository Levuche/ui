import type {
  ComponentPropsWithoutRef,
  ComponentType,
  CSSProperties,
  ElementType,
  Ref,
} from 'react';
import { SectionBadge } from './section-badge';
import { BackgroundPause, BackgroundVideo } from '../system/background-motion';
import { backgroundMotion } from '../system/background';
import { SectionStatus } from './section-status';
import { cleanBadge } from '../system/badge';
import { cn } from '../system/cn';
import {
  lookProps,
  splitLook,
  withSectionDefaults,
  type BlockLook,
} from '../system/look';
import { usePage } from '../system/page-words';
import { withBadgeLook } from '../system/section-defaults';
import { cleanStatus } from '../system/status';

/** The elements a block can be. */
export type BlockTag =
  | 'div'
  | 'section'
  | 'article'
  | 'aside'
  | 'figure'
  | 'form'
  | 'header'
  | 'footer'
  | 'nav';

/** `data-*` attributes, passed through to the block's element. */
export type DataAttributes = { [key: `data-${string}`]: string | undefined };

/**
 * What every block takes on its outermost element besides its content: the
 * creator's look (tone, size, corners, colours, motion...), plus an id, a
 * class, a style, a ref and data attributes for the app.
 */
export type BlockRootProps = BlockLook &
  DataAttributes & {
    id?: string;
    className?: string;
    style?: CSSProperties;
    ref?: Ref<HTMLElement>;
  };

/**
 * The box every block is built on: it puts the creator's look on one element
 * and lays out what's inside as a column with the block's gap.
 *
 *   <Block name="booking-card" as="article" tone="accent">...</Block>
 *
 * The look reaches everything inside through CSS variables, not React
 * context, so a Block renders on the server as well as in the browser.
 * The page's section defaults (SiteTheme.sectionDefaults, ui#323) come in
 * under its own look, read the way blocks read the page's words.
 */
export function Block({
  as = 'div',
  name,
  defaults,
  presenceOnPicture = false,
  className,
  style,
  ...props
}: BlockLook &
  Omit<ComponentPropsWithoutRef<'form'>, 'color'> & {
    as?: BlockTag;
    /** The block's id from the registry, written as data-block. */
    name: string;
    /** The block's own look where the creator set none. */
    defaults?: BlockLook;
    /**
     * The block draws a status set to go on its picture there itself (a
     * profile photo, a card's photo), so Block leaves it off the card.
     */
    presenceOnPicture?: boolean;
    ref?: Ref<HTMLElement>;
  }) {
  const [ownLook, { children, ...rest }] = splitLook(props);
  const page = usePage();
  const sectionDefaults = page?.sectionDefaults;
  const { look, defaults: drawn } = withSectionDefaults(
    ownLook,
    defaults,
    sectionDefaults
  );
  // The badge is drawn here, so every block takes it (see badge.ts); one
  // pinned to a corner or an edge needs the block to be its frame.
  const rawBadge = look.tag ?? drawn?.tag;
  const badge = cleanBadge(withBadgeLook(rawBadge, sectionDefaults));
  const pinned = badge && badge.place !== 'above' ? badge.place : undefined;
  // A status goes in a corner of the card, unless it's set to go on a
  // picture and the block has one (see status.ts).
  const rawStatus = look.presence ?? drawn?.presence;
  const cleanedStatus = cleanStatus(rawStatus);
  const status =
    cleanedStatus && !(cleanedStatus.target === 'picture' && presenceOnPicture)
      ? cleanedStatus
      : undefined;
  const looks = lookProps(
    name,
    look,
    drawn,
    cn(
      'flex flex-col gap-block-gap text-block',
      (pinned || status) && 'relative',
      className
    ),
    page?.colors
  );
  // A background that keeps moving, a drift or a clip, comes with what
  // draws it and its pause button (ui#321, ui#367).
  const motion = backgroundMotion(look.background ?? drawn?.background);
  const Tag = as as ElementType;
  return (
    <Tag
      {...rest}
      {...looks}
      {...(pinned ? { 'data-badge-place': pinned } : {})}
      {...(status ? { 'data-status-place': status.overlap } : {})}
      style={{ ...looks.style, ...style }}
    >
      {/*
       * A blurred picture gets a layer that blurs it (see tokens.css). With
       * no blur, no badge and no status the tree is the one it always was,
       * ids included; with a badge alone, the one it was before statuses.
       */}
      {motion?.video ? <BackgroundVideo video={motion.video} /> : null}
      {motion?.drift ? (
        <span aria-hidden="true" data-background-drift-layer="" />
      ) : null}
      {'data-picture-blur' in looks ? (
        <span aria-hidden="true" data-picture-blur-layer="" />
      ) : null}
      {status ? (
        <>
          {badge ? <SectionBadge badge={rawBadge} /> : null}
          <SectionStatus status={rawStatus} />
          {children}
        </>
      ) : badge ? (
        <>
          <SectionBadge badge={rawBadge} />
          {children}
        </>
      ) : (
        children
      )}
      {motion ? <BackgroundPause /> : null}
    </Tag>
  );
}

/**
 * Gives any component the block look: the creator's tone, size, corners,
 * colours and motion, the same as the built-in blocks. For an app's own
 * blocks; the component must pass className, style and data-* props to its
 * outermost element. It doesn't draw a badge (BlockLook.tag) or a status
 * (BlockLook.presence): a block built on <Block> does.
 *
 *   const MyQuote = withBlockLook(Quote, 'my-quote', { tone: 'muted' });
 *   <MyQuote tone="accent" size="lg" text="..." />
 */
export function withBlockLook<
  P extends { className?: string; style?: CSSProperties },
>(Component: ComponentType<P>, name: string, defaults?: BlockLook) {
  function WithBlockLook(props: P & BlockLook) {
    const [ownLook, rest] = splitLook(props);
    const page = usePage();
    const { look, defaults: drawn } = withSectionDefaults(
      ownLook,
      defaults,
      page?.sectionDefaults
    );
    const looks = lookProps(name, look, drawn, rest.className, page?.colors);
    return (
      <Component
        {...(rest as unknown as P)}
        {...looks}
        style={{ ...looks.style, ...rest.style }}
      />
    );
  }
  WithBlockLook.displayName = `withBlockLook(${
    Component.displayName ?? Component.name ?? 'Component'
  })`;
  return WithBlockLook;
}
