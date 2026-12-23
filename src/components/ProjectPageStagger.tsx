import { type ReactNode } from "react";

type Props = {
  children: ReactNode;
};

/**
 * Semantic wrapper for project page content. Enter motion is handled by page
 * transitions. On desktop it centres the page on the screen (see
 * .project-column in globals.css).
 */
export function ProjectPageStagger({ children }: Props) {
  return <article className="project-column">{children}</article>;
}
