// @ts-check
// This site is the GitHub Pages user site; other repos are served as project
// pages under the same domain. Their paths are taken:
// astro.config.mjs fails the build when a page would use one, and the
// content schema accepts a live app or a system's live demo on this domain
// only at one of them.
// Plain JS, so astro.config.mjs can import it too.

export const SITE = "https://pero-grubac.github.io";

/** The other repos' paths, case-sensitive as GitHub Pages serves them */
export const OTHER_REPOS = [
  "arcane-keep",
  "devkit",
  "github-dashboard",
  "dev-timeline",
  "countdown",
  "catan-map-generator",
  "excuse-generator",
  "sedmica",
  "lora-score-table",
  "yamb-table",
  "brick-breaker",
  "Monte-Carlo-based-Pi-Calculator-py",
  // Incident Alert's old demo apps (see UNLINKED_REPOS)
  "IncidentAlertFrontend",
  "IncidentAlertFrontend-Mangement",
  // Bookstore's live demo
  "bookstore-demo-web",
  // eMobilityHub's live demo launcher
  "e-Mobility-Hub",
];

/**
 * Paths in OTHER_REPOS that stay reserved but that the site no longer links:
 * Incident Alert's demo moved to Render, and the old apps still run here
 * until they become redirect pages. The build test expects every other
 * path in OTHER_REPOS to be linked, and these not to be.
 */
export const UNLINKED_REPOS = ["IncidentAlertFrontend", "IncidentAlertFrontend-Mangement"];
