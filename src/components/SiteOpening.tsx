"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";

import {
  SITE_INTRO_PAGE_AT_MS,
  clearSiteIntro,
  getSiteIntroDoneAtMs,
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
 * The clip is fetched only when the opening runs, and shown only once it is
 * playing. A blocked autoplay (iPhone Low Power Mode) or a slow network
 * leaves a plain white card with dark type, which lifts the same way.
 */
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

    const clip = clipRef.current;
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

    // The page is put in place, still covered; the card lifts off it a
    // moment later (see .site-opening-backdrop in globals.css).
    const toPage = window.setTimeout(() => {
      setSiteIntroPhase("lift");
    }, SITE_INTRO_PAGE_AT_MS);

    const done = window.setTimeout(() => {
      clip?.pause();
      clearSiteIntro();
      markSiteIntroPlayed();
    }, getSiteIntroDoneAtMs());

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
        <p
          className="site-opening-logo"
          aria-hidden
        >
          {name}
        </p>
      </div>
    </>
  );
}
