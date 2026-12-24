/**
 * Plays staged intro demos (scripts/fixtures/staged-demos/) in the real intro screen and saves what a player sees as
 * contact strips: a row a clip, a frame just after each stage change, at every press and lift, at even steps between and
 * just before the change, with the caption under it as the intro draws it. A tool, not a check.
 *
 *   bun scripts/staged-demos-watch.ts <game ...> [--out=<dir>] [--view=390x844] [--loops=1] [--serve]
 *
 * The intro is scripts/safe-area-harness.tsx's (the app's own component and styles, the network stubbed). `--serve` keeps
 * the harness server up and prints its address; `--url=` uses one already up.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium, type Page } from "playwright";

import { usesArcadeClock } from "../src/lib/duel/catalogue";
import { gameDisplayName } from "../src/lib/duel/gameNames";
import type { PuzzleType } from "../src/lib/duel/types";
import { ONBOARDING_KEY } from "../src/lib/onboarding";
import { startSafeAreaServer } from "./safe-area-server";
import { exampleFor } from "./shots/examples";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { fixturePath, type StagedFixture } from "./staged-demos/lib";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const out = opt("out") ?? "test-results/staged-demos";
const [vw, vh] = (opt("view") ?? "390x844").split("x").map(Number) as [number, number];
const games = args.filter((a) => !a.startsWith("--"));

let origin = opt("url") ?? "";
let close = async () => undefined as void;
if (!origin) {
  const server = await startSafeAreaServer({ cacheDir: `node_modules/.vite-staged-watch${args.includes("--serve") ? "-serve" : `-${process.pid}`}`, buildId: "staged-watch" });
  origin = server.origin;
  close = server.close;
}
if (args.includes("--serve")) {
  console.log(origin);
  await new Promise(() => undefined);
}
mkdirSync(out, { recursive: true });

interface Shot {
  clip: number;
  ms: number;
  png: string;
  why: string;
}

/** The moments worth a look in a clip: just in, every press and lift, even steps between, just before the change. */
function moments(clip: StagedFixture["log"]["clips"][number], max: number): { ms: number; why: string }[] {
  const at: { ms: number; why: string }[] = [
    { ms: 60, why: "in" },
    { ms: Math.max(80, clip.ms - 90), why: "out" },
  ];
  for (const [kind, t] of clip.touches) if (kind === 0) at.push({ ms: t + 50, why: "press" });
  for (const [kind, t] of clip.touches) if (kind === 2 && t + 220 < clip.ms) at.push({ ms: t + 220, why: "lift" });
  for (let i = 1; i < 6; i++) at.push({ ms: (clip.ms * i) / 6, why: "" });
  const kept: typeof at = [];
  for (const m of at) if (kept.length < max && m.ms < clip.ms - 30 && kept.every((k) => Math.abs(k.ms - m.ms) > 200)) kept.push(m);
  return kept.sort((a, b) => a.ms - b.ms);
}

async function watch(page: Page, f: StagedFixture, errors: string[]): Promise<Shot[]> {
  const type = f.game as PuzzleType;
  const stepped = usesArcadeClock(type);
  const row = { game_type: type, seed: 0, puzzle: f.puzzle, input_log: f.log, start_tick: 0, length_ticks: 0 };
  await page.addInitScript(
    ({ h, onboarding }) => {
      localStorage.setItem(onboarding, "1");
      (window as unknown as { __harness: unknown }).__harness = JSON.parse(h);
    },
    {
      onboarding: ONBOARDING_KEY,
      h: JSON.stringify({ puzzles: { [type]: splitPuzzle(exampleFor(type)).pub }, verdict: { isCorrect: true, score: 150 }, latencyMs: 20, submissions: [], verdictAt: null, room: null, search: { game: type }, demos: { [type]: row }, demoDelayMs: 100 }),
    },
  );
  if (stepped) await page.clock.install();
  await page.goto(`${origin}/safe-area.html?mode=practice`, { timeout: 60_000 });
  await page.waitForSelector(".round-intro", { timeout: 60_000 });
  await page.waitForSelector('[data-intro-stage][data-intro-demo="playing"]', { timeout: 25_000 }).catch(() => {
    throw new Error(`the demo never played (${errors.slice(0, 2).join(" | ") || "no error shown"})`);
  });
  const read = () => page.evaluate(() => (document.querySelector("[data-staged-at]")?.getAttribute("data-staged-at") ?? "0:0:0").split(":").map(Number) as [number, number, number]);
  const box = (await page.locator("[data-intro-stage]").boundingBox())!;
  const clipBox = { x: Math.max(0, box.x), y: box.y - 6, width: Math.min(box.width, vw), height: box.height + 12 };
  if (stepped) await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 300);
  const shots: Shot[] = [];
  const perClip = f.log.clips.length > 5 ? 6 : 8;
  // From the first showing's second clip on, then the loop's first clip: the first may have begun before we looked.
  const n = f.log.clips.length;
  const first = await read();
  let want = f.log.clips.flatMap((clip, i) => moments(clip, perClip).map((m) => ({ ...m, clip: i, turn: i + 1 })));
  want = want.map((w) => (w.turn < first[0] || (w.turn === first[0] && w.ms < first[2] + 30) ? { ...w, turn: w.turn + n } : w)).sort((a, b) => a.turn - b.turn || a.ms - b.ms);
  const deadline = Date.now() + 100_000;
  for (const w of want) {
    for (;;) {
      if (Date.now() > deadline) throw new Error("watching took too long");
      const [turn, , ms] = await read();
      if (turn > w.turn || (turn === w.turn && ms >= w.ms - 8)) break;
      const left = turn === w.turn ? w.ms - ms : 120;
      if (stepped) await page.clock.runFor(Math.max(16, Math.min(500, Math.floor(left / 16) * 16)));
      else await page.waitForTimeout(Math.max(5, Math.min(120, left - 25)));
    }
    const png = await page.screenshot({ clip: clipBox, scale: "device" });
    const [, clip, ms] = await read();
    shots.push({ clip: w.clip, ms: stepped ? ms : Math.round(w.ms), png: png.toString("base64"), why: clip === w.clip ? w.why : `${w.why} (late)` });
  }
  if (stepped) await page.clock.resume();
  return shots.sort((a, b) => a.clip - b.clip || a.ms - b.ms);
}

const browser = await chromium.launch({ executablePath: process.env["CHROMIUM"] ?? "/opt/pw-browsers/chromium", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
let failed = 0;
try {
  for (const game of games) {
    const f = JSON.parse(readFileSync(fixturePath(game), "utf8")) as StagedFixture;
    const context = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message.split("\n")[0]!));
    page.on("console", (m) => {
      if (m.type() === "error" && /intro demo/.test(m.text())) errors.push(m.text().split("\n")[0]!);
    });
    try {
      const shots = await watch(page, f, errors);
      const sheet = await browser.newPage({ viewport: { width: 1500, height: 400 } });
      const rows = f.log.clips
        .map((clip, i) => {
          const cells = shots.filter((s) => s.clip === i).map((s) => `<figure><img src="data:image/png;base64,${s.png}"><figcaption>${(s.ms / 1000).toFixed(2)} s ${s.why}</figcaption></figure>`).join("");
          return `<h2>${i + 1}. ${clip.caption} · ${(clip.ms / 1000).toFixed(1)} s</h2><div class="r">${cells}</div>`;
        })
        .join("");
      const total = f.log.clips.reduce((s, c) => s + c.ms, 0) / 1000;
      await sheet.setContent(`<style>body{margin:14px;background:#15171c;color:#eee;font:13px sans-serif}h1{font-size:18px;margin:0 0 6px}h2{font-size:14px;margin:12px 0 4px}.r{display:flex;gap:6px}figure{margin:0;flex:0 1 auto;max-width:${100 / 8}%}img{width:100%;display:block}figcaption{font-size:11px;color:#aab}</style><h1>${gameDisplayName(f.game as PuzzleType)} (${f.game}) · ${f.stamps || "no stamp"} · ${total.toFixed(1)} s · ${vw}×${vh}</h1>${rows}`);
      const path = `${out}/${game}${vw === 390 ? "" : `-${vw}`}.jpg`;
      writeFileSync(path, await sheet.screenshot({ fullPage: true, type: "jpeg", quality: 78 }));
      await sheet.close();
      console.log(`watched ${game}: ${path}${errors.length ? ` ERRORS ${[...new Set(errors)].slice(0, 3).join(" | ")}` : ""}`);
    } catch (error) {
      failed++;
      console.log(`FAILED ${game}: ${error instanceof Error ? error.message.split("\n")[0] : String(error)}`);
      writeFileSync(`${out}/${game}-failed.png`, await page.screenshot().catch(() => Buffer.alloc(0)));
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
  await close();
}
process.exit(failed ? 1 : 0);
