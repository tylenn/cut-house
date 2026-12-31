export const SITE_INTRO_KEY = "site-intro-played";
export const SITE_INTRO_GRID_CLASS = "site-intro-grid";

/** Set on <html> once the grid's loops may start under the opening card. */
export const SITE_INTRO_WARM_ATTR = "data-site-intro-warm";

/** Desktop: the loops load this long before the card lifts, and show their
 *  first frame under it; they play once it has gone. */
export const SITE_INTRO_WARM_LEAD_MS = 3000;

/**
 * "splash": the opening card covers the page: the clip in a white border with
 * the tagline over it. "lift": the page is put in place underneath, still
 * covered, and a moment later the card, tagline and all, slides up off the
 * screen. "chrome": phones only, the page fades in in stages on white, as
 * the original opening did. ("grid" is kept for the styles that key on it.)
 */
export type SiteIntroPhase = "splash" | "lift" | "grid" | "chrome";

/** The card alone, clip fading in, before the tagline — keep in sync with
 *  globals.css. */
export const SITE_INTRO_TAGLINE_IN_DELAY_MS = 400;

/** Tagline left-to-right reveal — keep in sync with globals.css. */
export const SITE_INTRO_TAGLINE_IN_DURATION_MS = 3000;

/** How long the tagline holds on the film before the card lifts. */
export const SITE_INTRO_TAGLINE_HOLD_MS = 2100;

/** The page is put in place under the card this long before it moves, so the
 *  page's own work is done before the slide starts — keep in sync with
 *  globals.css. */
export const SITE_INTRO_LIFT_SETTLE_MS = 300;

/** The card slides up off the screen — keep in sync with globals.css. */
export const SITE_INTRO_LIFT_DURATION_MS = 800;

/** The page is put in place under the card. */
export const SITE_INTRO_PAGE_AT_MS =
  SITE_INTRO_TAGLINE_IN_DELAY_MS +
  SITE_INTRO_TAGLINE_IN_DURATION_MS +
  SITE_INTRO_TAGLINE_HOLD_MS -
  SITE_INTRO_LIFT_SETTLE_MS;

/** Drop the intro attributes once the card is off the screen. */
export function getSiteIntroDoneAtMs(): number {
  return (
    SITE_INTRO_PAGE_AT_MS +
    SITE_INTRO_LIFT_SETTLE_MS +
    SITE_INTRO_LIFT_DURATION_MS +
    100
  );
}

/* Phones fade instead of the lift: at the end of its hold the tagline fades
   out, then the white card fades out as the page fades in, in its staged
   order ("chrome"). */

/** Phones: the tagline starts in almost at once, so there is little plain
 *  white on arrival — keep in sync with globals.css. */
export const SITE_INTRO_FADE_TAGLINE_IN_DELAY_MS = 100;

/** Phones: a slower left-to-right reveal — keep in sync with globals.css. */
export const SITE_INTRO_FADE_TAGLINE_IN_DURATION_MS = 3600;

/** Phones: a brief hold before the tagline fades out, at 3.8s. */
export const SITE_INTRO_FADE_TAGLINE_HOLD_MS = 100;


/** Staged page fade, phones — keep in sync with globals.css. */
export const SITE_INTRO_OPENING_GRID_DURATION_MS = 1800;
export const SITE_INTRO_OPENING_CHROME_DURATION_MS = 1350;
export const SITE_INTRO_OPENING_STAGGER_GRID_MS = 90;
export const SITE_INTRO_OPENING_STAGGER_CHROME_MS = 180;
export const SITE_INTRO_OPENING_CHROME_STEP_MS = 35;

/** Max `--i` on rail/footer chrome during the intro (nav + meta + footer). */
export const SITE_INTRO_OPENING_CHROME_ITEM_COUNT = 5;

/** Phones: the tagline fades out on the white, just before the page fades
 *  in — keep in sync with globals.css. */
export const SITE_INTRO_FADE_TAGLINE_OUT_DURATION_MS = 700;

/** Phones: the page starts fading in, and the white card out. */
export const SITE_INTRO_FADE_PAGE_AT_MS =
  SITE_INTRO_FADE_TAGLINE_IN_DELAY_MS +
  SITE_INTRO_FADE_TAGLINE_IN_DURATION_MS +
  SITE_INTRO_FADE_TAGLINE_HOLD_MS +
  SITE_INTRO_FADE_TAGLINE_OUT_DURATION_MS;

/** Phones: drop the intro attributes once the staged fade has finished. */
export function getSiteIntroFadeDoneAtMs(): number {
  const gridEnd =
    SITE_INTRO_OPENING_STAGGER_GRID_MS + SITE_INTRO_OPENING_GRID_DURATION_MS;
  const chromeEnd =
    SITE_INTRO_OPENING_STAGGER_CHROME_MS +
    Math.max(0, SITE_INTRO_OPENING_CHROME_ITEM_COUNT - 1) *
      SITE_INTRO_OPENING_CHROME_STEP_MS +
    SITE_INTRO_OPENING_CHROME_DURATION_MS;
  return SITE_INTRO_FADE_PAGE_AT_MS + Math.max(gridEnd, chromeEnd) + 100;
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
  document.documentElement.removeAttribute(SITE_INTRO_WARM_ATTR);
  document.documentElement.classList.remove(SITE_INTRO_GRID_CLASS);
}

export function clearHomeEnter(): void {
  delete document.documentElement.dataset.homeEnter;
}
