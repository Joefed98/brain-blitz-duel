/**
 * What the phone downloads to play each game, measured on the built app (a tool, not a check;
 * docs/build-dec-2026/server-cost-size.md).
 *
 *   NITRO_PRESET=node-server bun run build
 *   bun scripts/server-cost/downloads.ts <out.json> [--out=.output] [--port=4491] [--tabs=3] [--3d] [--common=<out.json>] [games…]
 *
 * --common takes the app's own files from an earlier run of every game (hashes aside), so a run of a few games, or of
 * another build, is judged against the same list.
 *
 * --3d switches every 3D view on, as if THREE_ENGINE_GAMES held them all (without it, the config decides).
 *
 * Every active game is opened in headless Chromium from its /practice?game= link in a fresh context (no cache, no
 * service worker), Ready is pressed and the round runs for a few seconds. Every file asked for is listed, with its size
 * on disk and, for text, at gzip 9. Files every game asked for are the app's (`common`); the rest are the game's own, so
 * a part that several games share (the 3D engine, a card face) counts in each of them: whichever is opened first pays.
 */
import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { chromium, type Browser } from "playwright";
import { ACTIVE_PUZZLE_TYPES } from "../../src/lib/duel/catalogue";
import { THREE_VIEWS } from "../../src/lib/three/gate";
import { practiceGameUrl } from "../practice-side-lib";

const args = process.argv.slice(2);
const opt = (name: string, or: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or;
const [target, ...only] = args.filter((a) => !a.startsWith("--"));
const OUT = opt("out", ".output");
const PORT = opt("port", "4491");
const ORIGIN = `http://127.0.0.1:${PORT}`;
const games: string[] = only.length ? only : [...ACTIVE_PUZZLE_TYPES];

/** A built file's name without its content hash. */
const plain = (f: string) => f.replace(/-[\w-]{8}(\.(?:js|css))$/, "$1");

const sizes = new Map<string, { raw: number; gzip: number }>();
function sizeOf(path: string): { raw: number; gzip: number } {
  let s = sizes.get(path);
  if (!s) {
    const bytes = readFileSync(join(OUT, "public", path));
    s = { raw: bytes.length, gzip: /\.(js|css|svg|json|webmanifest)$/.test(path) ? gzipSync(bytes, { level: 9 }).length : bytes.length };
    sizes.set(path, s);
  }
  return s;
}

async function open(browser: Browser, game: string): Promise<{ files: string[]; error?: string }> {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: "block" });
  const files = new Set<string>();
  context.on("request", (r) => {
    const u = new URL(r.url());
    const path = decodeURIComponent(u.pathname);
    if (u.origin === ORIGIN && /\.\w+$/.test(path) && existsSync(join(OUT, "public", path))) files.add(path);
  });
  if (args.includes("--3d")) await context.addInitScript((ids) => Object.assign(window, { __DUELZ_3D__: ids }), Object.keys(THREE_VIEWS));
  const page = await context.newPage();
  let error: string | undefined;
  try {
    await page.goto(practiceGameUrl(ORIGIN, game), { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: /^Ready/ }).first().click({ timeout: 25_000 });
    await page.locator("[data-game-stage], [data-arcade-play]").first().waitFor({ timeout: 25_000 });
    await page.waitForTimeout(5_000);
  } catch (e) {
    error = String(e).split("\n")[0];
  }
  await context.close();
  return { files: [...files].sort(), error };
}

const server = spawn("node", [`${OUT}/server/index.mjs`], {
  stdio: "ignore",
  env: { ...process.env, PORT, HOST: "127.0.0.1", NITRO_PORT: PORT, NITRO_HOST: "127.0.0.1", SUPABASE_SERVICE_ROLE_KEY: "server-cost-downloads", SUPABASE_URL: "" },
});
try {
  for (let i = 0; i < 80; i++) {
    if (await fetch(`${ORIGIN}/practice`).then((r) => r.ok, () => false)) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM ?? "/opt/pw-browsers/chromium", args: ["--no-sandbox"] });
  const got: Record<string, { files: string[]; error?: string }> = {};
  const queue = [...games];
  await Promise.all(
    Array.from({ length: Number(opt("tabs", "3")) }, async () => {
      for (let g = queue.shift(); g; g = queue.shift()) {
        got[g] = await open(browser, g);
        if (got[g].error) got[g] = await open(browser, g); // once more: a first deal can be slow on a busy machine
      }
    }),
  );
  await browser.close();
  const all = Object.values(got).filter((g) => !g.error);
  // A file nearly every game asked for is the app's: the odd game closes before its last one is asked for.
  const seen = new Map<string, number>();
  for (const g of all) for (const f of g.files) seen.set(f, (seen.get(f) ?? 0) + 1);
  const from = opt("common", "");
  const known = from ? new Set((JSON.parse(readFileSync(from, "utf8")) as { common: { list: string[] } }).common.list.map(plain)) : null;
  const common = [...seen].filter(([f, n]) => (known ? known.has(plain(f)) : n >= all.length * 0.95)).map(([f]) => f).sort();
  const sum = (files: string[]) => files.reduce((t, f) => ({ raw: t.raw + sizeOf(f).raw, gzip: t.gzip + sizeOf(f).gzip }), { raw: 0, gzip: 0 });
  const rows = games.map((game) => {
    const own = got[game]!.files.filter((f) => !common.includes(f));
    return { game, error: got[game]!.error, ...sum(own), files: own.map((f) => [f, sizeOf(f).raw, sizeOf(f).gzip] as const).sort((a, b) => b[1] - a[1]) };
  });
  writeFileSync(target!, JSON.stringify({ common: { files: common.length, ...sum(common), list: common }, rows }));
  console.log(`${rows.length} games, ${rows.filter((r) => r.error).length} errors, common ${common.length} files ${JSON.stringify(sum(common))}`);
} finally {
  server.kill("SIGKILL"); // the built server does not stop on a plain kill while a browser held it open
}
process.exit(0);
