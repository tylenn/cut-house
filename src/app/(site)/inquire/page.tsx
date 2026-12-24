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
 * screen on desktop. Phones stack the form over the still.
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
            sizes="(min-width: 1024px) 47vw, 100vw"
            className="h-full w-full object-cover"
            priority
          />
        ) : null}
      </div>
    </div>
  );
}
