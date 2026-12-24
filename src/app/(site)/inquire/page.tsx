import type { Metadata } from "next";

import { SanityImage } from "@/components/SanityImage";
import { pageMetadata } from "@/lib/seo";
import { sanityFetch } from "@/sanity/lib/live";
import { INQUIRE_PAGE_QUERY } from "@/sanity/lib/queries";

import { InquireForm } from "./InquireForm";

export async function generateMetadata(): Promise<Metadata> {
  const { data: page } = await sanityFetch({
    query: INQUIRE_PAGE_QUERY,
    stega: false,
  });

  return pageMetadata({
    title: page?.seo?.title ?? "Inquire",
    description: page?.seo?.description ?? undefined,
    path: "/inquire",
    noIndex: Boolean(page?.seo?.noIndex),
  });
}

/**
 * The inquiry form beside the nav, with a still filling the right of the
 * screen on desktop. Phones and narrow windows show the form alone.
 */
export default async function InquirePage() {
  const { data: page } = await sanityFetch({
    query: INQUIRE_PAGE_QUERY,
    stega: false,
  });

  return (
    <div className="inquire-page">
      <h1 className="sr-only">Inquire</h1>
      <div className="inquire-column">
        <InquireForm />
      </div>
      <div className="inquire-still">
        {page?.image?.asset ? (
          <SanityImage
            image={page.image}
            // The frame is 47vw wide and full height, and the still is
            // cropped to cover it, so a landscape still is drawn wider than
            // the frame. Ask for the width it is actually drawn at.
            sizes={`max(47vw, ${Math.ceil(
              100 * (page.image.dimensions?.aspectRatio ?? 1),
            )}vh)`}
            className="h-full w-full object-cover"
            priority
          />
        ) : null}
      </div>
    </div>
  );
}
