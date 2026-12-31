"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";
import { preconnect } from "react-dom";

import {
  SITE_INTRO_FADE_PAGE_AT_MS,
  SITE_INTRO_WARM_ATTR,
  SITE_INTRO_WARM_LEAD_MS,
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
 * white border, with the tagline revealed left to right over it and held,
 * and the logo in white where the site's own logo sits.
 * Then the whole card, tagline and all, slides up off the screen and the page
 * is simply there underneath.
 *
 * Phones fade instead: the tagline on plain white (no clip, no logo) fades
 * out, then right after the white fades out as the page fades in.
 *
 * On tablets and desktops the clip It is fetched only when the opening runs, and shown only once it is
 * playing. A blocked autoplay (iPhone Low Power Mode) or a slow network
 * leaves a plain white card with dark type, which lifts the same way.
 */
/** Where the opening clip, logo and lift play: tablets and desktops, not
 *  phones. Keep in sync with the phone rules in globals.css. */
const CLIP_MEDIA = "(min-width: 768px)";

const CLIP_START_SCRIPT = `(function(){try{var v=document.currentScript.previousElementSibling;if(!document.documentElement.dataset.siteIntro||!matchMedia(${JSON.stringify(
  CLIP_MEDIA,
)}).matches)return;v.muted=true;v.preload="auto";var p=v.play();if(p)p.catch(function(){})}catch(e){}})();`;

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
  // Open the connection to the clip's host while the page is still arriving.
  if (clipUrl) preconnect(new URL(clipUrl).origin);
  const clipRef = useRef<HTMLVideoElement>(null);
  const taglineRef = useRef<HTMLParagraphElement>(null);
  const logoRef = useRef<HTMLParagraphElement>(null);

  // Lay the card's white logo exactly over the site's own logo: same place,
  // same type. As the card wipes up, its edge passes over the logo and the
  // site's black one is simply there underneath.
  useLayoutEffect(() => {
    const logo = logoRef.current;
    if (!logo) return;
    const place = () => {
      const brand = document.querySelector<HTMLElement>(
        "[data-opening-brand] a",
      );
      if (!brand || !brand.offsetParent) return;
      const rect = brand.getBoundingClientRect();
      const style = getComputedStyle(brand);
      Object.assign(logo.style, {
        left: `${rect.left}px`,
        top: `${rect.top}px`,
        fontFamily: style.fontFamily,
        fontSize: style.fontSize,
        fontWeight: style.fontWeight,
        letterSpacing: style.letterSpacing,
        lineHeight: style.lineHeight,
      });
      // How far the card travels, so the logo can hold still against it.
      logo.parentElement?.style.setProperty(
        "--opening-card-height",
        `${logo.parentElement.clientHeight}px`,
      );
    };
    place();
    window.addEventListener("resize", place);
    void document.fonts?.ready.then(place);
    return () => window.removeEventListener("resize", place);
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
      // The inline script below may have started it already, before the
      // page's JavaScript arrived.
      if (!clip.paused && clip.readyState >= 3) onPlaying();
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

    // Desktop: let the grid's loops start under the card ahead of the lift.
    const warm = phone
      ? 0
      : window.setTimeout(
          () => document.documentElement.setAttribute(SITE_INTRO_WARM_ATTR, ""),
          SITE_INTRO_PAGE_AT_MS - SITE_INTRO_WARM_LEAD_MS,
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
      window.clearTimeout(warm);
      window.clearTimeout(done);
    };
  }, [pathname]);

  return (
    <>
      <div
        className="site-opening-backdrop"
        data-has-clip={clipUrl && pathname === "/" ? "" : undefined}
      >
        {clipUrl && pathname === "/" ? (
          <>
            {/* preload="none": nothing is fetched unless the opening plays
                it. */}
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
            {/* Starts the clip the moment the page arrives, while the rest
                of it is still loading, rather than waiting for the site's
                JavaScript. Only when the opening runs, and not on phones. */}
            <script
              dangerouslySetInnerHTML={{ __html: CLIP_START_SCRIPT }}
            />
          </>
        ) : null}
        {/* Inside the card, so it rides up with the film. */}
        <p ref={taglineRef} className="site-opening-tagline">
          {tagline}
        </p>
        {/* The logo, white over the film, where the site's own logo sits. */}
        <p ref={logoRef} className="site-opening-logo" aria-hidden>
          {name}
        </p>
      </div>
    </>
  );
}
