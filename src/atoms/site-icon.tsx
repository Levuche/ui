import type { SVGProps } from 'react';
import {
  AppIcon,
  BagIcon,
  BookIcon,
  CalendarIcon,
  CameraIcon,
  ChatIcon,
  ClockIcon,
  CodeIcon,
  CoffeeIcon,
  DocumentIcon,
  DownloadIcon,
  EmailIcon,
  GiftIcon,
  GlobeIcon,
  HeartIcon,
  LinkIcon,
  LockIcon,
  MapPinIcon,
  MicIcon,
  MusicIcon,
  PenIcon,
  PeopleIcon,
  PhoneIcon,
  PlayIcon,
  SendIcon,
  ShareIcon,
  SparkIcon,
  StarIcon,
  TicketIcon,
  VideoIcon,
} from './icons';
import { isSiteIconName, type SiteIconName } from '../system/site-icons';

type Props = Omit<SVGProps<SVGSVGElement>, 'children'> & { size?: number };

const DRAWINGS: Record<SiteIconName, (p: Props) => React.ReactElement> = {
  link: LinkIcon,
  globe: GlobeIcon,
  mail: EmailIcon,
  chat: ChatIcon,
  send: SendIcon,
  phone: PhoneIcon,
  calendar: CalendarIcon,
  ticket: TicketIcon,
  clock: ClockIcon,
  'map-pin': MapPinIcon,
  video: VideoIcon,
  play: PlayIcon,
  camera: CameraIcon,
  music: MusicIcon,
  mic: MicIcon,
  book: BookIcon,
  document: DocumentIcon,
  shop: BagIcon,
  gift: GiftIcon,
  heart: HeartIcon,
  star: StarIcon,
  download: DownloadIcon,
  code: CodeIcon,
  app: AppIcon,
  coffee: CoffeeIcon,
  pen: PenIcon,
  people: PeopleIcon,
  spark: SparkIcon,
  lock: LockIcon,
  share: ShareIcon,
};

/**
 * One icon from the set a creator picks from (SITE_ICON_NAMES, ui#325), in
 * the colour of the words around it. Decorative: the link's own words name
 * it. Draws nothing for a name not in the set, so a page saved with an
 * unknown one shows what it showed before.
 */
export function SiteIcon({
  name,
  size = 20,
  ...props
}: Props & { name: unknown }) {
  if (!isSiteIconName(name)) return null;
  const Drawing = DRAWINGS[name];
  return <Drawing size={size} data-site-icon={name} {...props} />;
}
