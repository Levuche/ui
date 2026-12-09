import { ArrowRightIcon, ExternalIcon } from '../atoms/icons';
import type { ShownLinkMarker } from '../system/link-marker';
import { usePageWords } from '../system/page-words';

/**
 * What a link shows at its far end (see link-marker.ts). The round arrow is
 * decoration, since the link already says it goes somewhere; ↗ is read out
 * after the link's words as "(another site)", so it isn't told by its look
 * alone. Spans only, since it sits inside the link.
 */
export function LinkMarkerView({ marker }: { marker: ShownLinkMarker }) {
  const words = usePageWords('linkMarker');
  if (marker === 'external') {
    return (
      <span
        data-link-marker="external"
        data-part="arrow-circle"
        className="text-site-text-2 flex size-8 flex-none items-center justify-center"
      >
        <ExternalIcon size={18} className="rtl:-scale-x-100" />
        <span className="sr-only">{words.otherSite}</span>
      </span>
    );
  }
  return (
    <span
      aria-hidden
      data-part="arrow-circle"
      className="bg-site-surface-2 flex size-8 flex-none items-center justify-center rounded-full"
    >
      <ArrowRightIcon size={16} className="rtl:-scale-x-100" />
    </span>
  );
}
