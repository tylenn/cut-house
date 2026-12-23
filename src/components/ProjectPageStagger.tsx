import { type ReactNode } from "react";

type Props = {
  children: ReactNode;
  /** The lead film's width over height, used to centre it on desktop. */
  filmRatio?: number;
};

/**
 * Semantic wrapper for project page content. Enter motion is handled by page
 * transitions. On desktop it centres the page on the screen (see
 * .project-column in globals.css).
 */
export function ProjectPageStagger({ children, filmRatio }: Props) {
  return (
    <article
      className="project-column"
      style={
        filmRatio
          ? ({ "--film-ratio": filmRatio } as React.CSSProperties)
          : undefined
      }
    >
      {children}
    </article>
  );
}
