"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { SITE_INTRO_WARM_ATTR } from "@/lib/site-intro";

type Props = {
  /** Static frame. Always rendered; the loop fades in on top once it arrives. */
  posterUrl: string;
  /** An uploaded MP4/WebM, or a Mux animated WebP. */
  loopUrl?: string;
  alt: string;
  sizes: string;
  aspectRatio?: number;
  priority?: boolean;
};

/**
 * A grid tile.
 *
 * The client's mockups show every tile playing at once, which is the look — so
 * these autoplay rather than waiting for a hover. The cost is controlled by only
 * ever fetching a loop while its tile is actually on screen: an eight-tile grid
 * on a phone would otherwise pull eight clips the visitor never scrolls to.
 *
 * The loop is mounted on first intersection and then left mounted, so scrolling
 * back up does not re-fetch.
 */
export function ProjectMedia({
  posterUrl,
  loopUrl,
  alt,
  sizes,
  aspectRatio,
  priority = false,
}: Props) {
  const frameRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [mounted, setMounted] = useState(false);
  const [ready, setReady] = useState(false);

  const isVideo = loopUrl ? /\.(mp4|webm)($|\?)/i.test(loopUrl) : false;
  const introGate = useSiteIntroGate();

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame || !loopUrl || introGate === "wait") return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const video = videoRef.current;
        if (entry.isIntersecting) {
          setMounted(true);
          // Mounting starts playback once; coming back on screen has to ask again.
          if (video && introGate === "play") void video.play().catch(() => {});
        } else {
          video?.pause();
        }
      },
      // A little margin so a tile is already running by the time it is read.
      { rootMargin: "200px 0px", threshold: 0.01 },
    );

    observer.observe(frame);
    return () => observer.disconnect();
  }, [loopUrl, introGate]);

  useEffect(() => {
    if (!mounted || !isVideo || introGate !== "play") return;
    videoRef.current?.play().catch(() => {
      // Refused (low power mode, data saver). The poster underneath is fine.
    });
  }, [mounted, isVideo, introGate]);

  return (
    <div
      ref={frameRef}
      className="relative overflow-hidden bg-(--color-rule)"
      style={{ aspectRatio: aspectRatio ?? 16 / 9 }}
    >
      <Image
        src={posterUrl}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        className="object-cover"
      />

      {loopUrl && mounted ? (
        <div
          className="absolute inset-0 transition-opacity duration-(--duration-slow) ease-(--ease-out-soft)"
          // Held back until the first frame is decoded, otherwise the tile
          // flashes white between poster and loop.
          style={{ opacity: ready ? 1 : 0 }}
        >
          {isVideo ? (
            <video
              ref={videoRef}
              src={loopUrl}
              muted
              loop
              playsInline
              // Under the opening card: load fully, show the first frame, but
              // do not play until the card has gone.
              preload={introGate === "load" ? "auto" : "metadata"}
              aria-hidden
              onLoadedData={() => setReady(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <Image
              src={loopUrl}
              alt=""
              fill
              sizes={sizes}
              // Animated WebP: Next's optimiser would flatten it to one frame.
              unoptimized
              aria-hidden
              onLoad={() => setReady(true)}
              className="object-cover"
            />
          )}
        </div>
      ) : null}
    </div>
  );
}

/**
 * How the opening card lets the grid's loops go:
 * - "wait": the card covers the grid; nothing loads yet.
 * - "load": SiteOpening has marked the page warm, a few seconds before the
 *   card lifts. Loops load and show their first frame under the card, but
 *   hold still, so no video is decoding while the card slides.
 * - "play": the card has gone (or there is no opening); loops play.
 */
type IntroGate = "wait" | "load" | "play";

function useSiteIntroGate(): IntroGate {
  return useSyncExternalStore(subscribeSiteIntroGate, getSiteIntroGate, () => "play");
}

function getSiteIntroGate(): IntroGate {
  const root = document.documentElement;
  const phase = root.dataset.siteIntro;
  if (phase !== "splash" && phase !== "lift") return "play";
  return root.hasAttribute(SITE_INTRO_WARM_ATTR) ? "load" : "wait";
}

function subscribeSiteIntroGate(onStoreChange: () => void): () => void {
  const root = document.documentElement;
  const observer = new MutationObserver(onStoreChange);
  observer.observe(root, {
    attributes: true,
    attributeFilter: ["data-site-intro", SITE_INTRO_WARM_ATTR],
  });
  return () => observer.disconnect();
}
