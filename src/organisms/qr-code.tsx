import qrcode from 'qrcode-generator';
import type { CSSProperties, ReactNode } from 'react';
import { Block, type BlockRootProps } from '../atoms/block';
import { siteButtonClasses, type SiteButtonVariant } from '../atoms/button';
import { DownloadIcon } from '../atoms/icons';
import { ItemHead, type HeadingTag } from '../molecules/item-head';
import { cn } from '../system/cn';
import { editable } from '../system/edit';
import { safeImageSource } from '../system/image';
import { isSafeColor } from '../system/safe-color';
import { usePageWords } from '../system/page-words';
import { filled } from '../system/filled';

/**
 * How much of the code can be covered or damaged and still scan: about 7%
 * (L), 15% (M), 25% (Q) or 30% (H). Higher makes a denser code.
 */
export type QrLevel = 'L' | 'M' | 'Q' | 'H';

/**
 * Turns text into a QR code's squares, row by row, true for dark. The
 * block uses `qrEncode`; pass your own to draw codes another way.
 */
export type QrEncoder = (text: string, level?: QrLevel) => boolean[][];

/**
 * Encodes text as a QR code in the smallest size that fits, reading it as
 * UTF-8 so any language scans. Returns no squares when the text is too long
 * for a QR code (about 2,300 bytes at level M).
 */
export const qrEncode: QrEncoder = (text, level = 'M') => {
  const bytes = new TextEncoder().encode(text);
  // The largest QR code holds 2,953 bytes, at level L.
  if (bytes.length === 0 || bytes.length > 2953) return [];
  const code = qrcode(0, level);
  // The encoder takes one character per byte, so hand it the UTF-8 bytes.
  code.addData(String.fromCharCode(...bytes), 'Byte');
  try {
    code.make();
  } catch {
    return [];
  }
  const count = code.getModuleCount();
  return Array.from({ length: count }, (_, y) =>
    Array.from({ length: count }, (_, x) => code.isDark(y, x))
  );
};

/** Levels from the least damage survived to the most. */
export const QR_LEVELS: readonly QrLevel[] = ['L', 'M', 'Q', 'H'];

/**
 * The level a code for `text` is drawn at: `level` when the text fits, else
 * the highest lower level it fits at. Null when it fits at none, as a link
 * over about 2,900 bytes, or empty text. For an editor's "Needs a fix": a
 * lower level than chosen means the code survives less damage.
 */
export function qrLevelFor(
  text: string,
  level: QrLevel = 'M',
  encode: QrEncoder = qrEncode
): QrLevel | null {
  const top = QR_LEVELS.indexOf(level);
  for (let at = top < 0 ? 1 : top; at >= 0; at--) {
    const tried = QR_LEVELS[at]!;
    if (encode(text, tried).length) return tried;
  }
  return null;
}

/** The QR code as an SVG file, with a quiet border of 4 squares. */
export function qrSvg(
  modules: boolean[][],
  {
    dark = '#000000',
    light = '#ffffff',
    title,
  }: { dark?: string; light?: string; title?: string } = {}
) {
  const size = modules.length + 8;
  let path = '';
  modules.forEach((row, y) =>
    row.forEach((on, x) => {
      if (on) path += `M${x + 4} ${y + 4}h1v1h-1z`;
    })
  );
  const name = title
    ? `<title>${title.replace(/[<&>]/g, (c) => `&#${c.charCodeAt(0)};`)}</title>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">${name}<rect width="${size}" height="${size}" fill="${light}"/><path d="${path}" fill="${dark}"/></svg>`;
}

/**
 * A code visitors scan to open a link on their phone, with a button that
 * saves it. The code is drawn from `value`; give `src` instead for a picture
 * of a code made elsewhere. It stays dark on light whatever the block's
 * tone, since scanners need that; `dark` and `light` change it, and keep
 * enough contrast between them for a phone to read it.
 */
/** A picture's own file type from its address, for the saved file's name. */
export function pictureExtension(src: string | null | undefined): string {
  if (!src) return 'png';
  const data = /^data:image\/(png|jpe?g|gif|webp|avif|svg)/i.exec(src);
  const path = data
    ? null
    : /\.(png|jpe?g|gif|webp|avif|svg)(?:[?#]|$)/i.exec(src);
  const kind = (data?.[1] ?? path?.[1] ?? 'png').toLowerCase();
  return kind === 'jpeg' ? 'jpg' : kind;
}

export function QrCode({
  value,
  encode = qrEncode,
  level = 'M',
  src,
  title,
  detail,
  caption,
  dark = '#000000',
  light = '#ffffff',
  size,
  download = true,
  downloadLabel: downloadLabelProp,
  fileName = 'qr-code',
  buttonVariant = 'outline',
  headingAs = 'h3',
  ...root
}: BlockRootProps & {
  /** What the code opens, usually the page's address. */
  value: string;
  /** Draws the code. Defaults to `qrEncode`. */
  encode?: QrEncoder;
  /**
   * How much damage the code survives. Defaults to M. A link too long for it
   * is drawn at the highest lower level it fits (see qrLevelFor).
   */
  level?: QrLevel;
  /**
   * A picture of the code, instead of `encode`. An address a page may not
   * load is ignored, and the code is drawn from `value`.
   */
  src?: string | null;
  title?: ReactNode;
  detail?: ReactNode;
  /** Under the code. Defaults to `value`, without "https://". */
  caption?: ReactNode;
  dark?: string;
  light?: string;
  /** The block's size, as on every block; it also sets the code's width. */
  size?: 'sm' | 'md' | 'lg';
  download?: boolean;
  downloadLabel?: ReactNode;
  /** Without ".svg" or ".png". */
  fileName?: string;
  buttonVariant?: SiteButtonVariant;
  headingAs?: HeadingTag;
}) {
  const own = usePageWords('props');
  const downloadLabel =
    downloadLabelProp === undefined ? own.saveQr : downloadLabelProp;
  const ink = isSafeColor(dark) ? dark : '#000000';
  const paper = isSafeColor(light) ? light : '#ffffff';
  const name = own.qrFor.replace(
    '{address}',
    value.replace(/^https?:\/\//, '')
  );
  const ownPicture = safeImageSource(src)?.src ?? null;
  // A link too long for the chosen level drops to one it fits at, so the
  // code is still drawn; qrLevelFor tells an editor when that happens.
  const fits = ownPicture ? null : qrLevelFor(value, level, encode);
  const modules = fits ? encode(value, fits) : null;
  const svg = modules?.length
    ? qrSvg(modules, { dark: ink, light: paper, title: name })
    : null;
  const picture = svg
    ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
    : ownPicture;
  const width = { sm: 'w-32', md: 'w-44', lg: 'w-60' }[size ?? 'md'];
  const file = `${fileName.replace(/[\\/:*?"<>|]/g, '')}.${svg ? 'svg' : pictureExtension(ownPicture)}`;
  return (
    <Block name="qr-code" defaults={{ align: 'center' }} size={size} {...root}>
      {filled(title) ? (
        <ItemHead
          title={title}
          detail={detail}
          headingAs={headingAs}
          edit={{ title: 'title', detail: 'detail' }}
        />
      ) : filled(detail) ? (
        <p
          data-part="detail"
          {...editable('detail', 'longText')}
          className="text-site-text-2 m-0 text-sm whitespace-pre-line"
        >
          {detail}
        </p>
      ) : null}
      {picture ? (
        // The box only matters in a tile with room to spare (even rows):
        // there the code grows into it, see tokens.css.
        <div data-qr-box="" className="mx-auto max-w-full">
          <img
            data-part="picture"
            {...(ownPicture
              ? editable('src', 'picture')
              : editable('value', 'link'))}
            src={picture}
            alt={name}
            className={cn(
              'rounded-block-inner mx-auto aspect-square h-auto',
              width
            )}
            style={
              {
                background: paper,
                '--qr-size': { sm: '8rem', md: '11rem', lg: '15rem' }[
                  size ?? 'md'
                ],
              } as CSSProperties
            }
          />
        </div>
      ) : null}
      <p
        data-part="caption"
        {...(caption === undefined || caption === null
          ? editable('value', 'link')
          : editable('caption'))}
        className="text-site-text-2 m-0 text-sm break-all"
      >
        {caption ?? value.replace(/^https?:\/\//, '')}
      </p>
      {download && picture ? (
        <a
          href={picture}
          download={file}
          // A picture from another site can't be saved by the link alone
          // (browsers ignore `download` across sites), so it opens in a new
          // tab to save from there instead of leaving the page (ui#302).
          {...(svg ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
          data-action="qr_download"
          data-part="button"
          className={siteButtonClasses({
            variant: buttonVariant,
            fullWidth: true,
          })}
        >
          <DownloadIcon size={18} />
          <span {...editable('downloadLabel')}>{downloadLabel}</span>
        </a>
      ) : null}
    </Block>
  );
}
