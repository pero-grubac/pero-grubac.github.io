// The old addresses of apps that moved (REDIRECT_ONLY): their redirect page
// and the 404 page send the visitor to the same rest of the path on the new
// host, with the query and the hash. The new hosts are answered here, so the
// test never leaves this machine.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test, expect, type Page } from "@playwright/test";
import { REDIRECT_ONLY } from "../src/lib/other-repos.mjs";

const HOSTS = Object.values(REDIRECT_ONLY);
const dist = join(process.cwd(), "dist");

/**
 * Serves a missing page as GitHub Pages does: dist/404.html, status 404, at any
 * path. astro preview does that only for paths that end in a slash
 * (trailingSlash: "always"), and the apps' deep links don't.
 */
async function likeGitHubPages(page: Page) {
  await page.route(
    // the preview server (playwright.config.ts)
    (url) => url.hostname === "127.0.0.1",
    (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname);
      const file = join(dist, path.endsWith("/") ? path + "index.html" : path);
      if (route.request().resourceType() !== "document" || existsSync(file)) return route.continue();
      return route.fulfill({ status: 404, contentType: "text/html", body: readFileSync(join(dist, "404.html"), "utf8") });
    }
  );
}

async function landsOn(page: Page, path: string): Promise<string> {
  await page.route(/^https:\/\/[^/]+\.onrender\.com\//, (route) =>
    route.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>new host</title><p>new host</p>" })
  );
  await likeGitHubPages(page);
  await page.goto(path);
  await page.waitForURL((url) => HOSTS.some((host) => url.href.startsWith(host + "/")), { timeout: 10_000 });
  return page.url();
}

for (const [old, to] of Object.entries(REDIRECT_ONLY)) {
  test.describe(`/${old}/`, () => {
    test("the old root goes to the new root", async ({ page }) => {
      expect(await landsOn(page, `/${old}/`)).toBe(`${to}/`);
    });

    test("the query and the hash come along", async ({ page }) => {
      expect(await landsOn(page, `/${old}/?ref=old-link#top`)).toBe(`${to}/?ref=old-link#top`);
    });

    test("a deep link keeps its path (through the 404 page)", async ({ page }) => {
      expect(await landsOn(page, `/${old}/location/Ilid%C5%BEa%2C%20Sarajevo?x=1#map`)).toBe(
        `${to}/location/Ilid%C5%BEa%2C%20Sarajevo?x=1#map`
      );
    });
  });
}

test("the moderation app's old path is not mistaken for the public app's", async ({ page }) => {
  expect(await landsOn(page, "/IncidentAlertFrontend-Mangement/statistics")).toBe(
    `${REDIRECT_ONLY["IncidentAlertFrontend-Mangement"]}/statistics`
  );
});

test("other missing pages stay on the 404 page", async ({ page }) => {
  await likeGitHubPages(page);
  for (const path of ["/no-such-page", "/IncidentAlertFrontendX/location/x", "/projects/IncidentAlertFrontend/x"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: "This page doesn't exist." }), path).toBeVisible();
    expect(new URL(page.url()).pathname, path).toBe(path);
  }
  for (const path of ["/no-such-page/", "/IncidentAlertFrontendX/", "/projects/IncidentAlertFrontend/"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: "This page doesn't exist." }), path).toBeVisible();
    expect(new URL(page.url()).pathname, path).toBe(path);
  }
});
