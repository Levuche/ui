import { createElement, type SVGProps } from 'react';
import { ownIconDrawing } from '../system/own-icon';

type Props = Omit<SVGProps<SVGSVGElement>, 'children'> & { size?: number };

/** SVG's attribute names as React takes them. */
const REACT_NAMES: Record<string, string> = {
  'fill-rule': 'fillRule',
  'stroke-width': 'strokeWidth',
  'stroke-linecap': 'strokeLinecap',
  'stroke-linejoin': 'strokeLinejoin',
};

/**
 * A creator's own icon (ui#325), saved as the SVG cleanOwnIcon wrote. It
 * is read again before it is drawn, so only plain shapes in `currentColor`
 * ever reach the page: it takes the colour of the words or tile around it,
 * as an icon from the set does. Decorative: the link's own words name it.
 * Draws nothing for anything that isn't a clean icon, so a page saved with
 * something else shows what it showed before.
 */
export function OwnIcon({
  svg,
  size = 20,
  ...props
}: Props & { svg: unknown }) {
  const drawing = ownIconDrawing(svg);
  if (!drawing) return null;
  return (
    <svg
      width={size}
      height={size}
      viewBox={drawing.viewBox}
      aria-hidden="true"
      focusable="false"
      data-own-icon=""
      {...props}
    >
      {drawing.shapes.map(({ tag, attrs }, i) =>
        createElement(
          tag,
          Object.fromEntries([
            ['key', i],
            ...Object.entries(attrs).map(([name, value]) => [
              REACT_NAMES[name] ?? name,
              value,
            ]),
          ])
        )
      )}
    </svg>
  );
}
