"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** The slot in the desktop rail, beside the nav, that a page can fill. */
export const RAIL_CAPTION_ID = "rail-caption";

/**
 * Renders its children into the rail's caption slot, beside the nav.
 *
 * The page keeps its own copy under the film too: it is the one that is
 * server-rendered, and the one shown below the width where the side column
 * fits (see .rail-caption and .project-caption-inline in globals.css).
 */
export function RailCaption({ children }: { children: ReactNode }) {
  // False during server rendering and hydration, true after: a portal needs
  // the real DOM, and the rail's slot is in the layout, so it is there by then.
  const hydrated = useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );
  const slot = hydrated ? document.getElementById(RAIL_CAPTION_ID) : null;

  return slot ? createPortal(children, slot) : null;
}

function subscribeNever() {
  return () => {};
}
