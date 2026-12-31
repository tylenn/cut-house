"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";

import {
  SITE_INTRO_FADE_PAGE_AT_MS,
  SITE_INTRO_PAGE_AT_MS,
  clearSiteIntro,
  getSiteIntroDoneAtMs,
  getSiteIntroFadeDoneAtMs,
  hasSiteIntroPlayed,
  markSiteIntroPlayed,
  setSiteIntroPhase,
} from "@/lib/site-intro";

/**
 * Once-per-session opening on the home page, phones and desktop alike.
 *
 * A card covers the page: the opening clip (set in the Studio) inside a thin
 * white border, with the tagline revealed left to right over it and held.
 * Then the whole card, tagline and all, slides up off the screen and the page
 * is simply there underneath.
 *
 * Phones fade instead: the tagline on plain white (no clip, no logo), then
 * the white and the tagline fade out together as the page fades in.
 *
 * On tablets and desktops the clip It is fetched only when the opening runs, and shown only once it is
 * playing. A blocked autoplay (iPhone Low Power Mode) or a slow network
 * leaves a plain white card with dark type, which lifts the same way.
 */
/** Where the opening clip, logo and lift play: tablets and desktops, not
 *  phones. Keep in sync with the phone rules in globals.css. */
const CLIP_MEDIA = "(min-width: 768px)";

/** How far the logo's baseline sits below the border's inner edge, in em
 *  (0: on it). */
const LOGO_BLEED_EM = 0;
/** Then lifted by this much, so the round C is not buried in the border. */
const LOGO_RAISE_PX = 0.5;

export function SiteOpening({
  tagline,
  name,
  clipUrl,
}: {
  tagline: string;
  name: string;
  clipUrl?: string;
}) {
  const pathname = usePathname();
  const clipRef = useRef<HTMLVideoElement>(null);
  const taglineRef = useRef<HTMLParagraphElement>(null);
  const logoRef = useRef<HTMLParagraphElement>(null);

  // Sit the logo's letters on the border: measure, in this browser's own
  // Helvetica, how far the ink starts from the text box's left edge and how
  // far the baseline sits above its bottom. In em, so they hold at any
  // screen size.
  useLayoutEffect(() => {
    const logo = logoRef.current;
    if (!logo) return;
    const context = document.createElement("canvas").getContext("2d");
    if (!context) return;
    const style = getComputedStyle(logo);
    const size = parseFloat(style.fontSize);
    if (!size) return;
    context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    context.letterSpacing = style.letterSpacing;
    const metrics = context.measureText(logo.textContent ?? "");
    const inkLeft = -metrics.actualBoundingBoxLeft;
    // The baseline goes on the border's inner edge, so flat-bottomed letters
    // (H, u, t) meet it and round ones (C, o, e) dip just into the white.
    const drop =
      metrics.fontBoundingBoxDescent + size * LOGO_BLEED_EM - LOGO_RAISE_PX;
    if (Number.isFinite(inkLeft) && Number.isFinite(drop)) {
      logo.style.setProperty("--logo-ink-left", `${inkLeft / size}em`);
      logo.style.setProperty("--logo-drop", `${drop / size}em`);
    }
  }, []);

  useLayoutEffect(() => {
    if (hasSiteIntroPlayed()) return;

    if (pathname !== "/") {
      markSiteIntroPlayed();
      clearSiteIntro();
      return;
    }

    if (!document.documentElement.dataset.siteIntro) {
      setSiteIntroPhase("splash");
    }
  }, [pathname]);

  useEffect(() => {
    if (pathname !== "/") {
      clearSiteIntro();
      return;
    }

    if (!document.documentElement.dataset.siteIntro) return;

    // Phones get the original fade on plain white: no clip is fetched there.
    const phone = !window.matchMedia(CLIP_MEDIA).matches;
    const clip = phone ? null : clipRef.current;
    const onPlaying = () => {
      if (!clip) return;
      clip.dataset.state = "ready";
      // Light type over the film; dark stays for the plain white card.
      taglineRef.current?.setAttribute("data-on-clip", "");
      taglineRef.current?.parentElement?.setAttribute("data-on-clip", "");
    };
    if (clip) {
      clip.addEventListener("playing", onPlaying);
      clip.muted = true; // Autoplay is only allowed muted.
      clip.preload = "auto";
      void clip.play().catch(() => {});
    }

    // Desktop: the page is put in place, still covered, and the card lifts
    // off it a moment later (see .site-opening-backdrop in globals.css).
    // Phones: once the tagline has faded, the page fades in in stages.
    const toPage = window.setTimeout(
      () => setSiteIntroPhase(phone ? "chrome" : "lift"),
      phone ? SITE_INTRO_FADE_PAGE_AT_MS : SITE_INTRO_PAGE_AT_MS,
    );

    const done = window.setTimeout(() => {
      clip?.pause();
      clearSiteIntro();
      markSiteIntroPlayed();
    }, phone ? getSiteIntroFadeDoneAtMs() : getSiteIntroDoneAtMs());

    return () => {
      clip?.removeEventListener("playing", onPlaying);
      clip?.pause();
      window.clearTimeout(toPage);
      window.clearTimeout(done);
    };
  }, [pathname]);

  return (
    <>
      <div className="site-opening-backdrop">
        {clipUrl && pathname === "/" ? (
          // preload="none": nothing is fetched unless the opening plays it.
          <video
            ref={clipRef}
            aria-hidden
            className="site-opening-clip"
            src={clipUrl}
            muted
            loop
            playsInline
            preload="none"
          />
        ) : null}
        {/* Inside the card, so it rides up with the film. */}
        <p ref={taglineRef} className="site-opening-tagline">
          {tagline}
        </p>
        {/* The logo, large and still in the card's bottom-left corner. */}
        <p ref={logoRef} className="site-opening-logo" aria-hidden>
          {name}
        </p>
      </div>
    </>
  );
}
