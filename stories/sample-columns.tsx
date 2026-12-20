import { SiteColumns, blockColumnSpan, type SiteColumnsBlock } from '../src';
import { SAMPLE_GRID_BLOCKS } from './sample-grid';

/*
 * The sample creator's sections as a column page (ui#507): the grid sample's
 * sections, each as wide as its kind asks, with Testimonials as wide as the
 * registry says (two columns).
 */
const OWN_SPANS: Record<string, string> = { reviews: 'testimonials' };

export const SAMPLE_COLUMN_BLOCKS: SiteColumnsBlock[] = SAMPLE_GRID_BLOCKS.map(
  ({ id, kind, children }) => ({
    id,
    kind,
    ...(OWN_SPANS[id] ? { span: blockColumnSpan(OWN_SPANS[id]) } : {}),
    children,
  })
);

export function SampleColumnsPage({
  blocks = SAMPLE_COLUMN_BLOCKS,
}: {
  blocks?: SiteColumnsBlock[];
}) {
  return <SiteColumns as="main" id="top" blocks={blocks} />;
}
