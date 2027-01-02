/**
 * One bundled copy of the safe-area harness for a whole shard (24 Dec 2026; docs/checks/suite-speed-dec24.md).
 *
 * A check that draws screens through scripts/safe-area-server.ts used to start a Vite dev server of its own, and every
 * page it opened fetched ~2,100 separate modules from it (each draw is a fresh browser context, so nothing is cached):
 * about 4 s a page on two cores, for ~6,400 theme-check and no-wrap-check draws. This builds the SAME page once (the same
 * entry, the same plugins and stubs, from harnessEdge) and serves the files.
 *
 * It is the development page in fewer files, not a production build: development React, import.meta.env.DEV true, nothing
 * minified, no tree-shaking, no CSS or syntax down-levelling, no inlined assets; lazily imported parts stay lazy. Each check
 * keeps its own build id (Settings prints it), so every build id gets a port, and so an origin and storage, of its own.
 *
 * Only the checks in SHARED_HARNESS use it, only when scripts/full-suite-local/share.ts runs the shard. Before a check joins the
 * list it passes 10 times out of 10 this way (one that already fails alone: the same report, line for line); a check that
 * measures frames, or imports source files by URL in the page, stays on its own dev server.
 *
 *   bun scripts/harness-bundle.ts --serve    # builds if needed, serves, prints one JSON line {"control": <port>}
 *   bun scripts/harness-bundle.ts --prepare  # builds if needed and leaves it for later --serve runs in this worktree
 *   bun scripts/harness-bundle.ts --build=<dir>
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

import type { Plugin } from "vite";
import { HARNESS_ENTRY, harnessEdge, harnessPage } from "./safe-area-server";

/** The checks that draw the bundled page in a shared shard, each proved there first (docs/checks/suite-speed-dec24.md). */
export const SHARED_HARNESS: readonly string[] = [
  "theme-check.tsx",
  "no-wrap-check.tsx",
  "names-fit-check.ts",
  "desktop-layout-check.ts",
  "arena-world-check.ts",
  "goal-line-check.ts",
  "demo-intro-check.ts",
  "reveal-reduced-fit-check.ts",
  "hud-contrast-check.ts",
  "screen-bottom-check.tsx",
  "touch-highlight-check.tsx",
  "room-extras-check.ts",
  "desktop-geometry-check.tsx",
  "safe-area-screens-check.tsx",
  "share-check.ts",
  "first-impressions-screens-check.ts",
  "arcade-room-practice-check.ts",
  "desktop-fairness-check.ts",
  "onboarding-check.ts",
  "leaderboards-daily-fit-check.ts",
  "intro-category-line-check.ts",
  "winner-name-fit-check.ts",
  "nav-check.ts",
  "play-tab-shift-check.ts",
  "duel-bar-room-check.ts",
];

/**
 * Of those, the ones that take well over 1 GB (many live demos on one page, or a dev server of the real app too): a shard
 * with one of them never runs beside another shard.
 */
export const HUNGRY_HARNESS: readonly string[] = ["demo-intro-check.ts", "nav-check.ts", "play-tab-shift-check.ts"];

const CACHE = "node_modules/.joulz-harness";
type Chunk = { file: string; css?: string[] };

export async function buildHarness(outDir: string): Promise<void> {
  process.env["NODE_ENV"] = "development";
  const { build } = await import("vite");
  const react = (await import("@vitejs/plugin-react")).default;
  const tailwind = (await import("@tailwindcss/vite")).default;
  const entry = resolve(HARNESS_ENTRY);
  // Everything the page imports statically in one file; without this the build cuts it into ~420 shared chunks.
  let page: Set<string> | null = null;
  const isPage = (id: string, info: (id: string) => { importedIds: readonly string[] } | null) => {
    if (!page) {
      page = new Set([entry]);
      const queue = [entry];
      while (queue.length)
        for (const next of info(queue.pop()!)?.importedIds ?? [])
          if (!page.has(next)) {
            page.add(next);
            queue.push(next);
          }
    }
    return page.has(id);
  };
  await build({
    configFile: false,
    root: process.cwd(),
    mode: "development",
    logLevel: "error",
    publicDir: false, // served from public/ as it is
    // optimize: false keeps the CSS as the dev server writes it (the build would respell its colours).
    plugins: [harnessEdge(), drawerStylesFirst, react(), tailwind({ optimize: false })],
    resolve: { alias: { "@": resolve("src") } },
    define: { __DUELZ_BUILD_ID__: "globalThis.__harnessBuildId" },
    build: {
      outDir,
      emptyOutDir: true,
      manifest: "manifest.json",
      minify: false,
      cssMinify: false,
      target: "esnext",
      cssTarget: "esnext",
      assetsInlineLimit: 0,
      modulePreload: false,
      reportCompressedSize: false,
      rollupOptions: {
        input: HARNESS_ENTRY,
        treeshake: false,
        output: { codeSplitting: { groups: [{ name: (id, ctx) => (isPage(id, (x) => ctx.getModuleInfo(x)) ? "page" : null) }] } },
      },
    },
  });
}

/**
 * The drawer library adds its own <style> to the head as it loads. On the dev server that is before the app's styles (which
 * then win a tie); beside a <link> already in the head it would come after them. This keeps the dev server's order.
 */
const drawerStylesFirst: Plugin = {
  name: "drawer-styles-first",
  enforce: "pre",
  transform(code, id) {
    if (!/\/vaul\/dist\/index\.m?js/.test(id)) return null;
    const append = "head.appendChild(style)";
    if (code.split(append).length !== 2) throw new Error("vaul adds its styles in a new way: look at drawerStylesFirst");
    return { code: code.replace(append, `head.insertBefore(style, head.querySelector('link[rel="stylesheet"]'))`), map: null };
  },
};

/** What the bundle is made of: the commit, this tree's changes to it, and where it stands (the stubs name files by path). */
function treeKey(): string {
  const git = (...args: string[]) => {
    const r = spawnSync("git", args, { encoding: "utf8", maxBuffer: 1 << 30 });
    if (r.status !== 0) throw new Error(`git ${args[0]}: ${r.stderr}`);
    return r.stdout;
  };
  const paths = ["--", "src", "public", "scripts", "package.json", "bun.lock"];
  const hash = createHash("sha256").update(process.cwd()).update(git("rev-parse", "HEAD")).update(git("diff", "HEAD", "--binary", ...paths));
  for (const file of git("ls-files", "--others", "--exclude-standard", ...paths).split("\n").filter(Boolean)) hash.update(file).update(readFileSync(file));
  return hash.digest("hex").slice(0, 20);
}

/** The built bundle of this very tree: the kept one, or a new one (in a process of its own, which gives its 2 GB back). */
export function ensureHarness(): string {
  const dir = resolve(CACHE, treeKey());
  if (existsSync(join(dir, "manifest.json"))) return dir;
  if (existsSync(CACHE)) for (const old of readdirSync(CACHE)) rmSync(join(CACHE, old), { recursive: true, force: true });
  const making = `${dir}.making`;
  const r = spawnSync(process.execPath, ["scripts/harness-bundle.ts", `--build=${making}`], { stdio: ["ignore", "ignore", "inherit"] });
  if (r.status !== 0) throw new Error("the harness bundle did not build");
  renameSync(making, dir); // whole or not at all: a build that was cut short is never served
  return dir;
}

const TYPES: Record<string, string> = { js: "text/javascript", css: "text/css", html: "text/html", json: "application/json", svg: "image/svg+xml" };

/** Serves a bundle: `originFor(buildId)` is an origin of its own for each build id. */
export function serveHarness(dir: string): { originFor: (buildId: string) => string; stop: () => void } {
  const entry = (JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8")) as Record<string, Chunk>)[HARNESS_ENTRY]!;
  const roots = [dir, resolve("public")];
  const servers = new Map<string, ReturnType<typeof Bun.serve>>();
  const file = (path: string): string | null => {
    for (const root of roots) {
      const f = join(root, path);
      if (f.startsWith(`${root}/`) && existsSync(f) && statSync(f).isFile()) return f;
    }
    return null;
  };
  const start = (buildId: string) => {
    const id = `<script>globalThis.__harnessBuildId = ${JSON.stringify(buildId)};</script>`;
    const html = harnessPage(id + (entry.css ?? []).map((c) => `<link rel="stylesheet" href="/${c}">`).join(""), `/${entry.file}`);
    return Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      fetch(request) {
        const path = decodeURIComponent(new URL(request.url).pathname);
        if (path === "/safe-area.html") return new Response(html, { headers: { "content-type": "text/html" } });
        const found = file(path);
        if (!found) return new Response(null, { status: 404 });
        const { size, mtimeMs } = statSync(found);
        const etag = `W/"${size}-${Math.floor(mtimeMs)}"`; // as the dev server: always asked again, not sent again
        if (request.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers: { etag } });
        const body = Bun.file(found);
        return new Response(body, { headers: { etag, "cache-control": "no-cache", "content-type": TYPES[found.split(".").pop()!] ?? body.type } });
      },
    });
  };
  return {
    originFor(buildId) {
      if (!servers.has(buildId)) servers.set(buildId, start(buildId));
      return `http://127.0.0.1:${servers.get(buildId)!.port}`;
    },
    stop() {
      for (const s of servers.values()) s.stop(true);
    },
  };
}

if (import.meta.main) {
  const build = process.argv.find((a) => a.startsWith("--build="))?.slice(8);
  if (build) {
    await buildHarness(build);
    process.exit(0);
  }
  if (process.argv.includes("--prepare")) {
    ensureHarness();
    process.exit(0);
  }
  const harness = serveHarness(ensureHarness());
  const control = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch(request) {
      const query = new URL(request.url).searchParams;
      const shared = SHARED_HARNESS.includes(query.get("check") ?? "") && !!query.get("build");
      return Response.json({ origin: shared ? harness.originFor(query.get("build")!) : null });
    },
  });
  console.log(JSON.stringify({ control: control.port }));
}
