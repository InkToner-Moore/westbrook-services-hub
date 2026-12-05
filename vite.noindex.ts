import { writeFile, rm } from "node:fs/promises";
import path from "node:path";
import type { Plugin } from "vite";

// Keeps staging out of search engines. Staging (dev.inktonermoore.ca and
// ink-toner-moore.pages.dev) is the git-connected Cloudflare Pages project, whose
// builds always run with CF_PAGES=1. Prod is built in GitHub Actions and uploaded,
// so CF_PAGES is never set there and this plugin does nothing for the live site.
// SITE_NOINDEX=1 forces it on for any other build (e.g. a local check).
export function isNoindexBuild(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.CF_PAGES === "1" || env.SITE_NOINDEX === "1";
}

const ROBOTS = "User-agent: *\nDisallow: /\n";
const HEADERS = "/*\n  X-Robots-Tag: noindex, nofollow, noarchive\n";

export function stagingNoindex(): Plugin {
  const on = isNoindexBuild();
  let outDir = "dist";
  return {
    name: "staging-noindex",
    apply: "build",
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    transformIndexHtml() {
      if (!on) return [];
      return [{ tag: "meta", attrs: { name: "robots", content: "noindex, nofollow, noarchive" }, injectTo: "head-prepend" }];
    },
    // Runs after Vite copied public/, so these replace the prod robots.txt and drop
    // the sitemap from staging output.
    async writeBundle() {
      if (!on) return;
      await writeFile(path.join(outDir, "robots.txt"), ROBOTS);
      await writeFile(path.join(outDir, "_headers"), HEADERS);
      await rm(path.join(outDir, "sitemap.xml"), { force: true });
    },
  };
}
