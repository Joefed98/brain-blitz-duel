/**
 * Watching a puzzle shows what the player sees (2 Jan 2027, src/lib/live/look/boards.ts). For every puzzle in play, two pages: on one
 * the game's recorded intro demo's touches are played on its real board (scripts/fixtures/staged-demos/), with the real look stream
 * reading it; on the other the real watcher's board is fed the packets the first sent, through JSON, as the network would. After each
 * stretch of touches the two pictures are held side by side, and the copy must be the player's.
 *
 *   bun scripts/watching-board-check.ts [--only=<type,type>] [--out=<dir>: both pictures of each that differs] [--full: every clip]
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { chromium, type Page } from "playwright";

import type { StagedDemoLog } from "../src/lib/demo/staged";
import { ACTIVE_PUZZLE_TYPES, puzzleDef } from "../src/lib/duel/catalogue";
import type { PuzzleData } from "../src/lib/duel/types";
import { UNWATCHED_BOARDS } from "../src/lib/live/look/boards";
import { chromiumPath } from "./arcade-viewport-lib";
import { startSafeAreaServer } from "./safe-area-server";

const opt = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const only = opt("only")?.split(",");
const out = opt("out");
const full = process.argv.includes("--full") || process.env["CHECKS_FULL"] === "1";
const part = process.argv.find((a) => /^--part=\d+\/\d+$/.test(a))?.slice(7).split("/").map(Number);
/** The share of the board that may differ: a clock a beat apart, a selection's last shade. */
const MOST = 0.006;
/** Games that move by the round's clock, where the two pictures are taken a few hundredths of a second apart. */
const MOVING: Record<string, number> = { cups: 0.025, sprint: 0.05 };
const LANES = 4;
/** The player's own to press: a watcher is never shown them (watch.css), so they are left out of the player's picture too. */
const THEIRS = ["Undo", "Reset", "Restart"].map((w) => `button[aria-label^="${w}"]`).join(", ");

const types = ACTIVE_PUZZLE_TYPES.filter((t) => {
  const d = puzzleDef(t);
  return !d.arcadeRun && d.category !== "arcade" && (only ? only.includes(t) : true);
}).filter((_, i) => !part || i % part[1]! === part[0]! - 1);

async function differ(a: Buffer, b: Buffer): Promise<number> {
  const [x, y] = await Promise.all([loadImage(a), loadImage(b)]);
  const read = (img: Awaited<ReturnType<typeof loadImage>>) => {
    const c = createCanvas(x.width, x.height).getContext("2d");
    c.drawImage(img, 0, 0);
    return c.getImageData(0, 0, x.width, x.height).data;
  };
  const [p, q] = [read(x), read(y)];
  let n = 0;
  for (let i = 0; i < p.length; i += 4) if (Math.max(Math.abs(p[i]! - q[i]!), Math.abs(p[i + 1]! - q[i + 1]!), Math.abs(p[i + 2]! - q[i + 2]!)) > 40) n++;
  return n / (p.length / 4);
}

const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-watching-board", buildId: "watching-board" });
const browser = await chromium.launch({ executablePath: chromiumPath() });
const MOUNT = "/scripts/watching-board-mount.tsx";
let failed = 0;
const check = (ok: boolean, line: string) => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}: ${line}`);
};

type Mount = typeof import("./watching-board-mount");
const call = <K extends keyof Mount>(page: Page, name: K, ...args: unknown[]): Promise<Awaited<ReturnType<Extract<Mount[K], (...a: never[]) => unknown>>>> =>
  page.evaluate(async ([mount, fn, list]) => ((await import(/* @vite-ignore */ mount as string)) as Record<string, (...a: unknown[]) => unknown>)[fn as string]!(...(list as unknown[])), [MOUNT, name, args] as const) as never;

async function open(whose: "player" | "watcher"): Promise<Page> {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  await page.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    w["$RefreshReg$"] = () => undefined;
    w["$RefreshSig$"] = () => (t: unknown) => t;
    w["__vite_plugin_react_preamble_installed__"] = true;
    w["__harness"] = { call: () => () => new Promise(() => undefined), puzzles: {}, submissions: [] };
  });
  await page.route("**/watching-board", (r) => r.fulfill({ contentType: "text/html", body: "<!doctype html><html lang=en><body></body></html>" }));
  await page.goto(`${server.origin}/watching-board`);
  if (whose === "player") await page.addStyleTag({ content: `:is(${THEIRS}) { visibility: hidden !important; }` });
  return page;
}

async function one(type: string, player: Page, watcher: Page): Promise<void> {
  const { puzzle, log } = JSON.parse(readFileSync(`scripts/fixtures/staged-demos/${type}.json`, "utf8")) as { puzzle: PuzzleData; log: StagedDemoLog };
  let worst = 0;
  let where = "";
  const limit = MOVING[type] ?? MOST;
  let looks = 0;
  let most = 0;
  let names: string[] = [];
  let texts = true;
  let changed = false;
  let pressable = 0;
  for (const [i, clip] of log.clips.entries()) {
    if (!full && i > 1) break;
    const startMs = await call(player, "openClip", puzzle, log, i);
    await call(watcher, "openWatcher", puzzle, log, startMs);
    await player.waitForTimeout(300);
    const before = await call(player, "words");
    const ups = clip.touches.flatMap((t, at) => (t[0] === 2 ? [at + 1] : []));
    const middle = ups[Math.floor(ups.length / 2)] ?? clip.touches.length;
    for (const [from, to] of [[0, middle], [middle, clip.touches.length]] as const) {
      if (from === to && from > 0) continue;
      const touching = call(player, "touch", from, to);
      let over = false;
      void touching.finally(() => (over = true));
      for (let quiet = 0; quiet < 5; ) {
        const packets = await call(player, "takeSent");
        for (const p of packets) most = Math.max(most, JSON.stringify(p).length);
        await call(watcher, "hear", packets);
        await player.waitForTimeout(200);
        if (over) quiet++;
      }
      await touching;
      const clipBox = { x: 0, y: 0, width: Math.round(log.w), height: Math.round(log.h) };
      // A clock may be a beat apart; nothing else may.
      const plain = (t: string) => t.replace(/\d+(:\d\d|\.\d)|\b\d+ ?s\b/g, "#");
      // A picture still moving is given time to come to rest: the nearest of seven goes over three seconds (a marble still rolling), one of them with its effects running.
      let [a, b] = [Buffer.alloc(0), Buffer.alloc(0)];
      let d = 1;
      let [said, heard] = ["", "?"];
      for (let go = 0; go < 7 && (d > limit || plain(said) !== plain(heard)); go++) {
        if (go) {
          await player.waitForTimeout(500);
          await call(watcher, "hear", await call(player, "takeSent"));
        }
        const pair = await Promise.all([player, watcher].map((p) => p.screenshot({ clip: clipBox, animations: go === 1 ? "allow" : "disabled" })));
        const apart = await differ(pair[0]!, pair[1]!);
        if (apart < d || !a.length) [d, a, b] = [apart, pair[0]!, pair[1]!];
        [said, heard] = await Promise.all([call(player, "words"), call(watcher, "words")]);
      }
      looks++;
      pressable += await watcher.locator(`:is(${THEIRS}):visible`).count();
      if (plain(said) !== plain(heard)) {
        texts = false;
        if (out) writeFileSync(`${out}/${type}-words.txt`, `${said}\n---\n${heard}`);
      }
      if (said !== before) changed = true;
      if (d > worst) {
        worst = d;
        where = `clip ${i + 1}, touches to ${to}`;
        const [p, w] = await Promise.all([call(player, "values", "player"), call(watcher, "values", "watcher")]);
        names = [...new Set([...Object.keys(p), ...Object.keys(w)])].filter((k) => p[k] !== w[k]);
        if (out) {
          mkdirSync(out, { recursive: true });
          writeFileSync(`${out}/${type}-player.png`, a);
          writeFileSync(`${out}/${type}-watcher.png`, b);
        }
      }
    }
  }
  const same = worst <= limit && texts && pressable === 0;
  const note = `${type}: ${(worst * 100).toFixed(2)}% of the picture differs at most in ${looks} looks, packets up to ${(most / 1000).toFixed(1)} kB${same ? "" : ` (${where}${names.length ? `; inputs apart: ${names.join(", ")}` : ""}${texts ? "" : "; words apart"}${pressable ? "; shown a button that is the player's" : ""})`}${changed ? "" : " [words unchanged by play]"}`;
  if (UNWATCHED_BOARDS.has(type as never)) console.log(`note: ${note} (not watched)`);
  else check(same, `the watcher sees the player's board, ${note}`);
}

try {
  const queue = [...types];
  // The first page to load builds the harness's modules for the rest.
  await Promise.all(
    Array.from({ length: Math.min(LANES, queue.length) }, async () => {
      const [player, watcher] = [await open("player"), await open("watcher")];
      for (let type = queue.shift(); type; type = queue.shift()) {
        try {
          await one(type, player, watcher);
        } catch (error) {
          check(false, `${type}: ${String(error).split("\n")[0]}`);
        }
      }
    }),
  );
  check(types.length > 0, `${types.length} puzzles played`);
} finally {
  await browser.close();
  await server.close();
}
console.log(failed ? `FAIL: ${failed} failed` : "PASS: watching-board-check");
process.exit(failed ? 1 : 0);
