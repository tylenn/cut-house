/**
 * "The first row of films has loaded" — the cue the desktop logo fades in on.
 *
 * Lead tiles (the above-the-fold row) register while their loop is loading
 * and settle once its first frame is up. When the last one settles,
 * `data-media-ready` goes on <html> and stays for the rest of the visit.
 *
 * Pages without a grid, and loops that stall or fail, must not leave the logo
 * hidden: `watchSiteMedia` reveals it anyway after a short wait or a cap,
 * neither of which counts down while the opening splash is covering the page.
 */

const pending = new Set<symbol>();
let registeredAny = false;

/** No grid tiles registered by then: a page without films. */
const NO_GRID_AFTER_MS = 250;
/** Never wait longer than this for slow or failed loops. */
const CAP_MS = 4000;

function isRevealed(): boolean {
  return "mediaReady" in document.documentElement.dataset;
}

function reveal() {
  document.documentElement.dataset.mediaReady = "";
}

/**
 * A lead tile's loop is on its way. `settle` once its first frame shows;
 * `cancel` if the tile goes away first, which leaves the reveal to the others
 * or to the cap.
 */
export function registerLeadMedia(): { settle: () => void; cancel: () => void } {
  const token = Symbol("lead-media");
  pending.add(token);
  registeredAny = true;
  return {
    settle: () => {
      if (!pending.delete(token)) return;
      if (pending.size === 0) reveal();
    },
    cancel: () => {
      pending.delete(token);
    },
  };
}

function inSplash(): boolean {
  return document.documentElement.dataset.siteIntro === "splash";
}

/**
 * Runs the fallbacks. Call once from a component that is on every page.
 * Returns a cleanup for unmount.
 */
export function watchSiteMedia(): () => void {
  if (isRevealed()) return () => {};

  const timers: number[] = [];
  let observer: MutationObserver | null = null;

  const start = () => {
    timers.push(
      window.setTimeout(() => {
        if (!registeredAny || pending.size === 0) reveal();
      }, NO_GRID_AFTER_MS),
      window.setTimeout(reveal, CAP_MS),
    );
  };

  if (inSplash()) {
    // The grid does not load under the splash; start counting once it lifts.
    observer = new MutationObserver(() => {
      if (inSplash()) return;
      observer?.disconnect();
      observer = null;
      start();
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-site-intro"],
    });
  } else {
    start();
  }

  return () => {
    observer?.disconnect();
    timers.forEach((id) => window.clearTimeout(id));
  };
}
