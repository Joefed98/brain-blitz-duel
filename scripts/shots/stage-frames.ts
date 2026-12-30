/**
 * Frames of a game's real stage without the app (a tool, not a check; 30 Dec 2026): the game's own Stage component is bundled
 * by Bun in under a second and mounted in a page the size of its play area, so a look can be tried in seconds and several
 * worktrees can work at once (the dev server takes minutes and 6 GB a tree).
 *
 *   bun scripts/shots/stage-frames.ts <spec.json> [--out=<dir>] [--tag=after] [--dpr=1] [--strip]
 *
 * The spec: { "shots": [{ "id": "flail", "name": "expert", "size": "390x784", "puzzle": {…}, "events": [{ t, k, a, b, c, d }],
 *   "ticks": [612, 620], "frames": 0 }] }. `puzzle` is the deal as the phone gets it, `events` the input log a player's run
 * would hold (replayed tick by tick, auditInput.ts); a frame is shot as the sim reaches each tick of `ticks`, and `frames`
 * says how many more are shot a frame apart after the last (a clip). `touches`: [[tick, "down" | "move" | "up", x, y], …] plays
 * a real finger instead, x and y in px of the play area (or x a selector: its middle). Files are <out>/<id>-<name>-<tick>-<tag>.png; --strip lays a shot's
 * frames side by side in one file. The header is not drawn: the frame is the play area alone.
 */
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { chromium } from "playwright";

export interface FrameShot {
  id: string;
  name: string;
  size?: string;
  puzzle: Record<string, unknown>;
  events?: { t: number; k: number; a: number; b: number; c: number; d: number }[];
  touches?: [tick: number, kind: "down" | "move" | "up", x: number | string, y: number][];
  ticks: number[];
  frames?: number;
}

const ROOT = resolve(import.meta.dir, "../..");
const TYPES: Record<string, string> = { webp: "image/webp", png: "image/png", jpg: "image/jpeg", svg: "image/svg+xml", woff2: "font/woff2", css: "text/css", json: "application/json" };

async function bundle(): Promise<{ files: Map<string, { body: Blob | string; type: string }>; entry: string }> {
  let entry = "";
  const files = new Map<string, { body: Blob | string; type: string }>();
  const stub = 'export default {}; export const startInstance = undefined; export const getRouter = () => ({});';
  const built = await Bun.build({
    entrypoints: [join(ROOT, "scripts/shots/stage-frames-page.tsx")],
    target: "browser",
    format: "esm",
    splitting: true,
    naming: "[name]-[hash].[ext]",
    define: { "import.meta.env.DEV": "true", "import.meta.env.PROD": "false", "import.meta.env.BASE_URL": '"/"', "import.meta.env": "{}", "process.env.NODE_ENV": '"development"' },
    plugins: [
      {
        name: "stage-frames",
        setup(b) {
          b.onResolve({ filter: /^(#tanstack-|tanstack-start-)/ }, (a) => ({ path: a.path, namespace: "stub" }));
          // The server's side of a call is left out, as the app's own build does: its names are there and do nothing.
          b.onLoad({ filter: /\.functions\.ts$/ }, (a) => {
            const names = [...readFileSync(a.path, "utf8").matchAll(/^export (?:const|async function|function|class) (\w+)/gm)].map((m) => m[1]!);
            return { contents: names.map((n) => `export const ${n} = () => new Promise(() => {});`).join("\n"), loader: "js" };
          });
          b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: `${stub} export class AsyncLocalStorage { getStore() {} run(_, f) { return f(); } }`, loader: "js" }));
          b.onResolve({ filter: /^\/.*\.(webp|png|jpg|svg|mp3|woff2)$/ }, (a) => (a.path.startsWith(ROOT) ? undefined : { path: a.path, external: true }));
          b.onResolve({ filter: /\?(url|raw)$/ }, (a) => ({ path: a.path, namespace: "stub" }));
        },
      },
    ],
    throw: false,
  });
  if (!built.success) throw new Error(built.logs.map(String).join("\n"));
  for (const o of built.outputs) {
    const name = o.path.replace(/^\.?\//, "");
    files.set(`/${name}`, { body: o, type: o.type });
    if (o.kind === "entry-point") entry = `/${name}`;
  }
  return { files, entry };
}

/** The app's stylesheet for the classes src/ uses, built once a tree by Tailwind's own compiler. */
async function styles(): Promise<string> {
  // Kept for an hour: a class added since is the one reason to delete it.
  const kept = join(tmpdir(), `stage-frames-${Bun.hash(ROOT).toString(36)}.css`);
  if (existsSync(kept) && Date.now() - statSync(kept).mtimeMs < 3_600_000) return readFileSync(kept, "utf8");
  const { compile } = await import("@tailwindcss/node");
  const { Scanner } = await import("@tailwindcss/oxide");
  const css = readFileSync(join(ROOT, "src/styles.css"), "utf8");
  const compiler = await compile(css, { base: join(ROOT, "src"), onDependency: () => {} });
  const built = compiler.build(new Scanner({ sources: [{ base: join(ROOT, "src"), pattern: "**/*.{ts,tsx}", negated: false }] }).scan());
  writeFileSync(kept, built);
  return built;
}

export async function stageFrames(shots: readonly FrameShot[], o: { out: string; tag: string; dpr?: number; strip?: boolean }): Promise<string[]> {
  mkdirSync(o.out, { recursive: true });
  const t0 = performance.now();
  const { files, entry } = await bundle();
  const t1 = performance.now();
  const css = await styles();
  if (process.env["FRAMES_TIME"]) console.log(`bundle ${Math.round(t1 - t0)} ms, styles ${Math.round(performance.now() - t1)} ms`);
  const server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch(req) {
      const path = decodeURIComponent(new URL(req.url).pathname);
      if (path === "/") return new Response(`<!doctype html><html lang="en" class="dark"><head><meta charset="utf-8"><link rel="stylesheet" href="/app.css">${[...files.keys()].filter((f) => f.endsWith(".css")).map((f) => `<link rel="stylesheet" href="${f}">`).join("")}<style>html,body{margin:0;background:#06080F;height:100%}#root{position:fixed;inset:0;display:flex;flex-direction:column;color:#fff}</style></head><body><div id="root"></div><script type="module" src="${entry}"></script></body></html>`, { headers: { "content-type": "text/html" } });
      if (path === "/app.css") return new Response(css, { headers: { "content-type": "text/css" } });
      const own = files.get(path);
      if (own) return new Response(own.body, { headers: { "content-type": path.endsWith(".css") ? "text/css" : own.type } });
      const pub = join(ROOT, "public", path);
      if (existsSync(pub) && !path.includes("..")) return new Response(Bun.file(pub), { headers: { "content-type": TYPES[path.split(".").pop()!] ?? "application/octet-stream" } });
      return new Response("", { status: 404 });
    },
  });
  const browser = await chromium.launch({ executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium", args: ["--no-sandbox"] });
  const made: string[] = [];
  try {
    const queue = [...shots];
    const work = async () => {
      for (let shot = queue.shift(); shot; shot = queue.shift()) {
        const [w, h] = (shot.size ?? "390x784").split("x").map(Number) as [number, number];
        const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: o.dpr ?? 1 });
        const errors: string[] = [];
        page.on("pageerror", (e) => errors.push(String(process.env["FRAMES_TIME"] ? e.stack : e.message)));
        await page.goto(`http://127.0.0.1:${server.port}/`);
        await page.waitForFunction(() => "stageFrames" in window, null, { timeout: 20_000 }).catch(() => { throw new Error(`${shot!.id}: the page never loaded: ${errors.join("; ")}`); });
        const api = <T>(name: string, ...args: unknown[]) => page.evaluate(([n, a]) => (window as unknown as { stageFrames: Record<string, (...x: unknown[]) => unknown> }).stageFrames[n as string]!(...(a as unknown[])), [name, args] as const) as Promise<T>;
        await api("mount", shot.id, shot.puzzle, shot.events ?? [], shot.touches ?? null);
        const shoot = async (label: string) => {
          const file = join(o.out, `${shot!.id}-${shot!.name}-${label}-${o.tag}.png`);
          await page.screenshot({ path: file });
          made.push(file);
          return file;
        };
        const own: string[] = [];
        for (const tick of shot.ticks) {
          await api("to", tick);
          own.push(await shoot(String(tick).padStart(4, "0")));
        }
        for (let i = 1; i <= (shot.frames ?? 0); i++) {
          await api("frame");
          own.push(await shoot(`${String(shot.ticks.at(-1)).padStart(4, "0")}+${String(i).padStart(2, "0")}`));
        }
        if (o.strip && own.length > 1) {
          const sheet = await browser.newPage({ viewport: { width: Math.min(8, own.length) * (w + 8), height: 100 } });
          await sheet.setContent(`<body style="margin:0;background:#000;display:flex;flex-wrap:wrap;gap:8px">${own.map((f) => `<img width="${w}" src="data:image/png;base64,${readFileSync(f).toString("base64")}">`).join("")}</body>`);
          await sheet.screenshot({ path: join(o.out, `${shot.id}-${shot.name}-strip-${o.tag}.png`), fullPage: true });
          await sheet.close();
        }
        if (errors.length) console.log(`${shot.id} ${shot.name}: page errors: ${[...new Set(errors)].join("; ").slice(0, 1500)}`);
        await page.close();
      }
    };
    await Promise.all([work(), work()]);
  } finally {
    await browser.close();
    server.stop(true);
  }
  return made;
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
  const spec = JSON.parse(readFileSync(args.find((a) => !a.startsWith("--"))!, "utf8")) as { shots: FrameShot[] };
  const made = await stageFrames(spec.shots, { out: opt("out") ?? ".shots", tag: opt("tag") ?? "after", dpr: Number(opt("dpr") ?? 1), strip: args.includes("--strip") });
  console.log(made.join("\n"));
  writeFileSync(join(opt("out") ?? ".shots", "last.json"), JSON.stringify(made));
}
