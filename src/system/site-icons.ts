/**
 * The icon set a creator picks from for a link row (ui#325): plain line
 * icons drawn in the row's own colours, kept in this package as inline SVG
 * so a page loads nothing more for them. Their drawings are in
 * atoms/site-icon.tsx. An uploaded icon of the creator's own is an app
 * feature that comes later.
 */
export const SITE_ICON_NAMES = [
  'link',
  'globe',
  'mail',
  'chat',
  'send',
  'phone',
  'calendar',
  'ticket',
  'clock',
  'map-pin',
  'video',
  'play',
  'camera',
  'music',
  'mic',
  'book',
  'document',
  'shop',
  'gift',
  'heart',
  'star',
  'download',
  'code',
  'app',
  'coffee',
  'pen',
  'people',
  'spark',
  'lock',
  'share',
] as const;
export type SiteIconName = (typeof SITE_ICON_NAMES)[number];

/** What each icon shows, for the editor's list and for screen readers. */
export const SITE_ICON_LABELS: Record<SiteIconName, string> = {
  link: 'Link',
  globe: 'Website',
  mail: 'Email',
  chat: 'Chat',
  send: 'Send',
  phone: 'Phone',
  calendar: 'Calendar',
  ticket: 'Ticket',
  clock: 'Clock',
  'map-pin': 'Place',
  video: 'Video',
  play: 'Play',
  camera: 'Camera',
  music: 'Music',
  mic: 'Microphone',
  book: 'Book',
  document: 'Document',
  shop: 'Shop',
  gift: 'Gift',
  heart: 'Heart',
  star: 'Star',
  download: 'Download',
  code: 'Code',
  app: 'App',
  coffee: 'Coffee',
  pen: 'Writing',
  people: 'People',
  spark: 'Sparkle',
  lock: 'Lock',
  share: 'Share',
};

/** Whether `value` names an icon in the set. */
export function isSiteIconName(value: unknown): value is SiteIconName {
  return (
    typeof value === 'string' &&
    (SITE_ICON_NAMES as readonly string[]).includes(value)
  );
}
