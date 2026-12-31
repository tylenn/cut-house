export const SITE_INTRO_KEY = "site-intro-played";
export const SITE_INTRO_GRID_CLASS = "site-intro-grid";

/**
 * "splash": the opening card covers the page: the clip in a white border, the
 * tagline, then the wordmark. "lift": the page is in place underneath and the
 * card slides up off the screen. ("grid" and "chrome" are the older staged
 * page reveal, kept for the styles that still key on them.)
 */
export type SiteIntroPhase = "splash" | "lift" | "grid" | "chrome";

/** The card alone, clip fading in, before the tagline — keep in sync with
 *  globals.css. */
export const SITE_INTRO_TAGLINE_IN_DELAY_MS = 400;

/** Tagline left-to-right reveal — keep in sync with globals.css. */
export const SITE_INTRO_TAGLINE_IN_DURATION_MS = 2400;

/** How long the tagline sits fully visible. */
export const SITE_INTRO_TAGLINE_HOLD_MS = 1100;

/** Tagline fade-out — keep in sync with globals.css. */
export const SITE_INTRO_TAGLINE_OUT_DURATION_MS = 640;

export const SITE_INTRO_TAGLINE_OUT_AT_MS =
  SITE_INTRO_TAGLINE_IN_DELAY_MS +
  SITE_INTRO_TAGLINE_IN_DURATION_MS +
  SITE_INTRO_TAGLINE_HOLD_MS;

/** The wordmark fades in just after the tagline has gone — keep in sync with
 *  globals.css. */
export const SITE_INTRO_WORDMARK_IN_AT_MS =
  SITE_INTRO_TAGLINE_OUT_AT_MS + SITE_INTRO_TAGLINE_OUT_DURATION_MS + 120;
export const SITE_INTRO_WORDMARK_IN_DURATION_MS = 900;

/** How long the wordmark holds before the card lifts. */
export const SITE_INTRO_WORDMARK_HOLD_MS = 1500;

/** The card slides up off the screen — keep in sync with globals.css. */
export const SITE_INTRO_LIFT_DURATION_MS = 900;

/** The card starts to lift, uncovering the page. */
export const SITE_INTRO_PAGE_AT_MS =
  SITE_INTRO_WORDMARK_IN_AT_MS +
  SITE_INTRO_WORDMARK_IN_DURATION_MS +
  SITE_INTRO_WORDMARK_HOLD_MS;

/** Drop the intro attributes once the card is off the screen. */
export function getSiteIntroDoneAtMs(): number {
  return SITE_INTRO_PAGE_AT_MS + SITE_INTRO_LIFT_DURATION_MS + 100;
}

export function hasSiteIntroPlayed(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return sessionStorage.getItem(SITE_INTRO_KEY) === "1";
  } catch {
    return true;
  }
}

export function markSiteIntroPlayed(): void {
  try {
    sessionStorage.setItem(SITE_INTRO_KEY, "1");
  } catch {
    // Private browsing can block sessionStorage — intro still runs once this load.
  }
}

export function formatSiteTitle(name: string): string {
  return name.replace(/\b\w/g, (char) => char.toUpperCase());
}

/** Runs before paint on the home page so the first view can open cold. */
export const SITE_INTRO_BOOTSTRAP = `(function(){try{if(sessionStorage.getItem("${SITE_INTRO_KEY}"))return;if(location.pathname==="/")document.documentElement.dataset.siteIntro="splash"}catch(e){}})();`;

export function setSiteIntroPhase(phase: SiteIntroPhase): void {
  document.documentElement.dataset.siteIntro = phase;
  if (phase === "grid" || phase === "chrome") {
    document.documentElement.classList.add(SITE_INTRO_GRID_CLASS);
  }
}

export function clearSiteIntro(): void {
  delete document.documentElement.dataset.siteIntro;
  document.documentElement.classList.remove(SITE_INTRO_GRID_CLASS);
}

export function clearHomeEnter(): void {
  delete document.documentElement.dataset.homeEnter;
}
