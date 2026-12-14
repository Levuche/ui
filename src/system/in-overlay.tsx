'use client';

import { createContext, use, type ReactNode } from 'react';

/*
 * Whether a block is drawn inside a sheet or pop-up (SiteOverlay). A closed
 * sheet isn't drawn, so a player inside one can sit ready in the page's HTML
 * and load only when the visitor opens it, with no script (ui#364).
 */

/** True inside a sheet or pop-up. Read it with useInOverlay(). */
export const InOverlayContext = createContext(false);

/** Whether the block is inside a sheet or pop-up. */
export function useInOverlay(): boolean {
  return use(InOverlayContext);
}

/** Marks the blocks inside as being in a sheet or pop-up. */
export function InOverlay({ children }: { children: ReactNode }) {
  return <InOverlayContext value={true}>{children}</InOverlayContext>;
}
