"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { TransitionLink } from "@/components/TransitionLink";
import { formatSiteTitle } from "@/lib/site-intro";
import { COPYRIGHT_HOLDER } from "@/lib/site";
import { RAIL_CAPTION_ID } from "@/components/RailCaption";
import { Wordmark } from "@/components/Wordmark";

type NavItem =
  | { href: "/" | "/inquire" | "/info"; label: string }
  /** Shown ahead of its page existing; not a link. */
  | { href: null; label: string };

const NAV: readonly NavItem[] = [
  { href: "/", label: "projects" },
  { href: "/inquire", label: "inquire" },
  { href: "/info", label: "information" },
];

/**
 * Desktop: wordmark pinned top-left, nav at 50vh in the rail, copyright at the
 * foot.
 *
 * Mobile: the rail collapses to a sticky bar and the nav moves behind a `+`
 * that pushes the page down when opened, per the client's mockup.
 */
export function Rail({ name }: { name: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const mobileTitle = formatSiteTitle(name);

  // Warm the intercepted overlay so the sheet is not waiting on a cold fetch.
  useEffect(() => {
    router.prefetch("/info");
  }, [router]);

  // Storing *which* page the menu was opened on, rather than a bare boolean,
  // means a navigation closes it for free — no effect resetting state, and so
  // no extra render on every route change.
  const [openFor, setOpenFor] = useState<string | null>(null);
  const [infoOrigin, setInfoOrigin] = useState<string | null>(null);
  const open = openFor === pathname;

  const infoOpen =
    pathname === "/info" || pathname.startsWith("/info/");

  // On a project page (or with the info sheet open over one), "projects"
  // steps across into the caption column on wide screens, heading the
  // project's title and credits.
  const onProject =
    pathname.startsWith("/work/") ||
    (infoOpen && (infoOrigin?.startsWith("/work/") ?? false));

  // On the inquire page, "inquire" steps across towards the form.
  const onInquire =
    pathname === "/inquire" || (infoOpen && infoOrigin === "/inquire");

  const isActive = (href: string) => {
    if (href === "/info") return false;
    if (href === "/") {
      return pathname === "/" || (infoOpen && infoOrigin === "/");
    }
    return pathname.startsWith(href);
  };

  return (
    <aside
      // Held still across navigations by ::view-transition-group(rail).
      style={{ viewTransitionName: "rail" }}
      className="site-chrome md:fixed md:inset-y-0 md:left-0 md:z-40 md:h-screen md:w-(--spacing-rail) md:py-5"
    >
      {/* Mobile bar — the whole strip toggles the menu. Home is "projects"
          in the open nav, so the name is not a second, nested control. */}
      <button
        type="button"
        onClick={() => setOpenFor(open ? null : pathname)}
        aria-expanded={open}
        aria-controls="mobile-nav"
        aria-label={open ? "Close menu" : "Open menu"}
        className="site-chrome-mobile stagger-rail bg-(--color-page)/90 sticky top-0 z-30 flex w-full cursor-pointer items-start justify-between px-(--spacing-edge) py-4 text-left backdrop-blur-md md:hidden"
        style={{ "--i": 0 } as React.CSSProperties}
      >
        <div className="site-opening-brand min-w-0 flex-1">
          {/* 1px over the title size. */}
          <span className="site-opening-mobile-name text-[length:calc(var(--text-title)+1px)] leading-(--text-title--line-height) font-normal tracking-[-0.02em]">
            {mobileTitle}
          </span>
        </div>

        <span
          aria-hidden
          className="site-opening-menu-toggle relative -mr-0.5 mt-0.5 size-[18px] shrink-0"
        >
          {/* Two strokes that rotate into an ×, rather than swapping glyphs. */}
          <span
            className="absolute top-1/2 left-1/2 -mt-[0.75px] -ml-[7px] block h-[1.5px] w-[14px] bg-current transition-transform duration-(--duration-base) ease-(--ease-out-soft)"
            style={{ transform: open ? "rotate(45deg)" : "none" }}
          />
          <span
            className="absolute top-1/2 left-1/2 -mt-[0.75px] -ml-[7px] block h-[1.5px] w-[14px] bg-current transition-transform duration-(--duration-base) ease-(--ease-out-soft)"
            style={{ transform: open ? "rotate(-45deg)" : "rotate(90deg)" }}
          />
        </span>
      </button>

      {/* Mobile menu: grid-rows 0fr -> 1fr animates height without a magic max-height. */}
      <div
        id="mobile-nav"
        className="site-chrome-nav grid transition-[grid-template-rows] duration-(--duration-base) ease-(--ease-out-soft) md:hidden"
        style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
      >
        <nav className="overflow-hidden">
          <div className="px-(--spacing-edge) pt-1 pb-4">
            {NAV.map((item, index) => {
              if (!item.href) {
                return (
                  <span
                    key={item.label}
                    className="stagger-rail font-nav block w-fit py-0.5 text-(--color-ink-muted)"
                    style={{ "--i": index } as React.CSSProperties}
                  >
                    {item.label}
                  </span>
                );
              }
              const active = isActive(item.href);
              return (
                <TransitionLink
                  key={item.href}
                  href={item.href}
                  onClick={
                    item.href === "/info"
                      ? () => setInfoOrigin(pathname)
                      : undefined
                  }
                  // The current page reads in black, the rest in grey; no bold.
                  className={`stagger-rail font-nav block w-fit py-0.5 transition-colors duration-(--duration-fast) ${
                    active ? "text-(--color-ink)" : "text-(--color-ink-muted)"
                  }`}
                  style={{ "--i": index } as React.CSSProperties}
                >
                  {item.label}
                </TransitionLink>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Desktop logo, top-left */}
      <div
        className="site-opening-brand stagger-rail hidden px-(--spacing-edge) md:block"
        style={{ "--i": NAV.length } as React.CSSProperties}
      >
        <Wordmark name={name} className="md:text-(length:--text-wordmark-desktop)" />
      </div>

      {/* Desktop nav, centred down the left edge */}
      <nav
        className="site-chrome-nav site-rail-nav hidden px-(--spacing-edge) md:block"
        data-project={onProject ? "" : undefined}
        data-inquire={onInquire ? "" : undefined}
      >
        {NAV.map((item, index) => {
          if (!item.href) {
            return (
              <span
                key={item.label}
                className="stagger-rail font-nav -mx-1.5 block w-fit px-1.5 py-0.5 text-(--color-ink-muted)"
                style={{ "--i": index } as React.CSSProperties}
              >
                {item.label}
              </span>
            );
          }
          const active = isActive(item.href);
          return (
            <TransitionLink
              key={item.href}
              href={item.href}
              onClick={
                item.href === "/info"
                  ? () => setInfoOrigin(pathname)
                  : undefined
              }
              className={`stagger-rail font-nav -mx-1.5 block w-fit px-1.5 py-0.5 transition-colors duration-(--duration-fast) hover:text-(--color-ink) ${
                active ? "text-(--color-ink)" : "text-(--color-ink-muted)"
              } ${item.href === "/" ? "rail-nav-projects" : ""} ${
                item.href === "/inquire" ? "rail-nav-inquire" : ""
              }`}
              style={{ "--i": index } as React.CSSProperties}
            >
              {item.label}
            </TransitionLink>
          );
        })}
        {/* A project page's title and credits, beside the nav on wide
            screens. Filled by the page through RailCaption. */}
        <div id={RAIL_CAPTION_ID} className="rail-caption" />
      </nav>

      <p
        className="site-chrome-meta stagger-rail absolute right-0 bottom-0 left-0 hidden px-(--spacing-edge) text-(length:--text-meta) whitespace-nowrap text-(--color-ink-faint) md:block"
        style={{ "--i": NAV.length + 1 } as React.CSSProperties}
      >
        © {new Date().getFullYear()} {COPYRIGHT_HOLDER}. All rights reserved.
      </p>
    </aside>
  );
}
