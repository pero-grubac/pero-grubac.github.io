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
  // Bookstore's live demo
  "bookstore-demo-web",
  // eMobilityHub's old demo launcher (see UNLINKED_REPOS)
  "e-Mobility-Hub",
];

/**
 * Paths in OTHER_REPOS that stay reserved but that the site no longer links:
 * eMobilityHub's launcher moved to Render, and the old one still runs here
 * until its path becomes a redirect page. The build test expects every other
 * path in OTHER_REPOS to be linked, and these not to be.
 * @type {string[]}
 */
export const UNLINKED_REPOS = ["e-Mobility-Hub"];

/**
 * Old paths of repos that no longer serve a site on this domain, and where
 * they moved. This site answers them itself, so links to the old addresses
 * keep working: public/<path>/index.html redirects the path itself, and the
 * 404 page redirects anything below it to the same rest of the path on the
 * new host, with the query and the hash. Not linked, not in the sitemap, and
 * kept out of search. reservedPaths() in astro.config.mjs accepts these
 * folders in dist/, but no page of the site may use them.
 * @type {Record<string, string>}
 */
export const REDIRECT_ONLY = {
  // Incident Alert's live demo moved to Render static sites
  IncidentAlertFrontend: "https://incident-alert-web.onrender.com",
  "IncidentAlertFrontend-Mangement": "https://incident-alert-admin.onrender.com",
};
