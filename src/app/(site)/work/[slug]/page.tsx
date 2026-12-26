import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { JsonLd } from "@/components/JsonLd";
import { PortableText } from "@/components/PortableText";
import { ProjectPageStagger } from "@/components/ProjectPageStagger";
import { RailCaption } from "@/components/RailCaption";
import { pageMetadata, projectJsonLd, projectShareImageUrl } from "@/lib/seo";
import { PRINCIPAL_CREDIT } from "@/lib/site";
import { SanityImage } from "@/components/SanityImage";
import { VideoPlayer } from "@/components/VideoPlayer";
import { client } from "@/sanity/lib/client";
import { sanityFetch } from "@/sanity/lib/live";
import {
  muxAspectRatio,
  muxPosterUrl,
  portraitFrameWidth,
  posterTimeFor,
} from "@/sanity/lib/mux";
import { PROJECT_QUERY, PROJECT_SLUGS_QUERY } from "@/sanity/lib/queries";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  // Runs outside the request lifecycle, so it uses the plain client rather than
  // sanityFetch. Deliberately not wrapped in try/catch: an empty dataset returns
  // [] cleanly, so the only thing a throw here signals is genuine
  // misconfiguration — and shipping an empty portfolio silently is worse than
  // failing the deploy.
  const slugs = await client.fetch(PROJECT_SLUGS_QUERY);
  return slugs.filter(Boolean).map((slug) => ({ slug: slug as string }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { data: project } = await sanityFetch({
    query: PROJECT_QUERY,
    params: { slug },
    stega: false,
  });

  if (!project) return {};

  const title = project.seo?.title ?? project.title ?? "Untitled";
  const description = project.seo?.description ?? project.summary ?? undefined;

  return pageMetadata({
    title,
    description,
    path: `/work/${slug}`,
    noIndex: Boolean(project.seo?.noIndex),
    ogType: project.video?.playbackId ? "video.other" : "website",
  });
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;

  const { data: project } = await sanityFetch({
    query: PROJECT_QUERY,
    params: { slug },
  });

  if (!project) notFound();

  const shareImage = projectShareImageUrl(project);

  // The main link first, then any further cuts. Each one's text is its label,
  // or "View the campaign" when that is left blank.
  const links = [
    ...(project.externalUrl
      ? [{ key: "main", url: project.externalUrl, label: project.externalLabel }]
      : []),
    ...(project.moreLinks ?? []).flatMap((link) =>
      link.url ? [{ key: link._key, url: link.url, label: link.label }] : [],
    ),
  ];

  const playbackId = project.video?.playbackId ?? undefined;
  const aspectRatio = muxAspectRatio(project.video?.aspectRatio);
  // From tablet width up, a vertical film is narrowed to fit the screen;
  // centre it, and keep the title and credits on its edges rather than the
  // column's. Phones keep the full width.
  const portraitWidth = playbackId ? portraitFrameWidth(aspectRatio) : undefined;
  const isPortraitStill = (still: { dimensions?: { aspectRatio?: number | null } | null }) =>
    (still.dimensions?.aspectRatio ?? 1) < 1;
  const portraitStills = (project.gallery ?? []).filter(isPortraitStill);
  const wideStills = (project.gallery ?? []).filter((still) => !isPortraitStill(still));

  // The side column's rows: his own first, then the crew.
  const railRows = [
    ...(project.roles?.length
      ? [{ key: "principal", role: project.roles.join(", "), name: PRINCIPAL_CREDIT, url: undefined }]
      : []),
    ...(project.credits ?? []).map((entry) => ({
      key: entry._key,
      role: entry.role,
      name: entry.name,
      url: entry.url ?? undefined,
    })),
  ];

  // The caption under the film: the server-rendered copy, shown below the
  // width where the side column fits. The title matches the nav's size; the
  // credits and links below stay at the caption size, stepped in on desktop.
  // Phones set the title in bold and give the credits more line spacing.
  const caption = (Heading: "h1") => (
    <>
      <Heading className="mb-1 text-(length:--text-body) leading-(--text-body--line-height) max-md:mb-1.5 max-md:font-bold">
        {project.title}
        {project.client ? ` — ${project.client}` : null}
      </Heading>

      {project.roles?.length || project.credits?.length ? (
        <div className="md:pl-(--spacing-caption-indent) text-(--color-ink-muted) max-md:leading-[1.8]">
          {/* His row first, and in full ink: the same role/name shape as
              everyone below, but it is the one the visitor came for.
              Phones set every row full width, role left and name right, with
              every name in ink. */}
          {project.roles?.length ? (
            <dl>
              <div className="flex items-start justify-between gap-6 md:justify-start">
                <dt className="min-w-0">{project.roles.join(", ")}</dt>
                <dd className="shrink-0 whitespace-nowrap text-right text-(--color-ink)">
                  {PRINCIPAL_CREDIT}
                </dd>
              </div>
            </dl>
          ) : null}

          {project.credits?.length ? (
            <dl className="md:max-w-[230px]">
              {project.credits.map((entry) => (
                <div key={entry._key} className="flex items-start justify-between gap-6 md:justify-start">
                  {/* The role keeps its width; a name too long for the row
                      wraps under itself rather than running over the role. */}
                  <dt className="shrink-0">{entry.role}</dt>
                  <dd className="min-w-0 text-right text-(--color-ink) md:text-left">
                    {entry.url ? (
                      <a
                        href={entry.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="transition-colors duration-(--duration-fast) hover:text-(--color-ink)"
                      >
                        {entry.name}
                      </a>
                    ) : (
                      entry.name
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}
        </div>
      ) : null}

      {links.length ? (
        // One link per line, so a second cut reads as a sibling of the first.
        <ul className="md:pl-(--spacing-caption-indent)">
          {links.map((link) => (
            <li key={link.key}>
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                // An underline draws in on hover (.campaign-link).
                className="campaign-link"
              >
                {link.label?.trim() || "View the campaign"}
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );

  return (
    <>
      <JsonLd data={projectJsonLd(project, `/work/${slug}`, shareImage)} />
      <RailCaption>
        {/* The side column on wide screens: one line per row at the nav's
            size and spacing, so it reads as the nav continued. Each row fades
            in after the one above (--i, see .rail-caption-row). */}
        <div className="rail-caption-content">
          <p className="rail-caption-row text-(--color-ink)" style={{ "--i": 0 } as React.CSSProperties}>
            {project.title}
            {project.client ? ` — ${project.client}` : null}
          </p>
          {railRows.map((row, index) => (
            <div
              key={row.key}
              className="rail-caption-row flex justify-between gap-4"
              style={{ "--i": index + 1 } as React.CSSProperties}
            >
              <span className="min-w-0">{row.role}</span>
              <span className="shrink-0 text-right">
                {row.url ? (
                  <a
                    href={row.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors duration-(--duration-fast) hover:text-(--color-ink)"
                  >
                    {row.name}
                  </a>
                ) : (
                  row.name
                )}
              </span>
            </div>
          ))}
          {links.map((link, index) => (
            <p
              key={link.key}
              className="rail-caption-row"
              style={{ "--i": railRows.length + 1 + index } as React.CSSProperties}
            >
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="campaign-link text-(--color-ink)"
              >
                {link.label?.trim() || "View the campaign"}
              </a>
            </p>
          ))}
        </div>
      </RailCaption>
      <ProjectPageStagger filmRatio={playbackId ? (aspectRatio ?? 16 / 9) : undefined}>
        <div
          className={portraitWidth ? "md:mx-auto md:w-(--portrait-width)" : undefined}
          style={
            portraitWidth
              ? ({ "--portrait-width": portraitWidth } as React.CSSProperties)
              : undefined
          }
        >
        {playbackId ? (
          <div>
            <VideoPlayer
              playbackId={playbackId}
              title={project.title ?? undefined}
              poster={muxPosterUrl(playbackId, {
                width: 1600,
                time: posterTimeFor(
                  project.video?.thumbTime,
                  project.video?.duration,
                ),
              })}
              aspectRatio={aspectRatio}
            />
          </div>
        ) : project.poster?.asset ? (
          <div>
            <SanityImage
              image={project.poster}
              alt={project.title ?? ""}
              sizes="(max-width: 768px) 100vw, 66vw"
              priority
              className="h-auto w-full"
            />
          </div>
        ) : null}

      <header className="project-caption-inline pt-2 text-(length:--text-caption) leading-(--text-caption--line-height)">
        {caption("h1")}
      </header>
        </div>

      {/* Vertical stills (a 9:16 GIF, say) sit straight under the film, four
          across on desktop and two on phones. Wider stills keep their place
          further down. */}
      {portraitStills.length ? (
        <div className="mt-2 grid grid-cols-2 gap-1 md:grid-cols-4">
          {portraitStills.map((still) => (
            <figure key={still._key}>
              <SanityImage
                image={still}
                sizes="(max-width: 768px) 50vw, 15vw"
                className="h-auto w-full"
              />
              {still.caption ? (
                <figcaption className="pt-1.5 text-(--color-ink-muted)">
                  {still.caption}
                </figcaption>
              ) : null}
            </figure>
          ))}
        </div>
      ) : null}

      {project.body?.length ? (
        <div className="mt-8 max-w-[62ch]">
          <PortableText value={project.body} />
        </div>
      ) : null}

      {project.additionalVideos?.length ? (
        <div className="mt-10 grid grid-cols-1 gap-(--spacing-gutter) md:grid-cols-2">
          {project.additionalVideos.map((clip) => {
            const clipId = clip.video?.playbackId;
            if (!clipId) return null;
            return (
              <figure key={clip._key}>
                <VideoPlayer
                  playbackId={clipId}
                  title={clip.label ?? undefined}
                  poster={muxPosterUrl(clipId, {
                    width: 900,
                    time: posterTimeFor(
                      clip.video?.thumbTime,
                      clip.video?.duration,
                    ),
                  })}
                  aspectRatio={muxAspectRatio(clip.video?.aspectRatio)}
                />
                {clip.label ? (
                  <figcaption className="pt-1.5 text-(--color-ink-muted)">
                    {clip.label}
                  </figcaption>
                ) : null}
              </figure>
            );
          })}
        </div>
      ) : null}

      {wideStills.length ? (
        <div className="mt-10 grid grid-cols-1 gap-(--spacing-gutter) md:grid-cols-2">
          {wideStills.map((still) => (
            <figure key={still._key}>
              <SanityImage
                image={still}
                sizes="(max-width: 768px) 100vw, 45vw"
                className="h-auto w-full"
              />
              {still.caption ? (
                <figcaption className="pt-1.5 text-(--color-ink-muted)">
                  {still.caption}
                </figcaption>
              ) : null}
            </figure>
          ))}
        </div>
      ) : null}
    </ProjectPageStagger>
    </>
  );
}
