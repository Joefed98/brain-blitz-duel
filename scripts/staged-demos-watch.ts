/**
 * Plays staged intro demos (scripts/fixtures/staged-demos/) in the app's real intro and saves what a player sees as contact
 * strips: a row a clip, a frame just after each stage change, at every press and lift, at even steps between and just
 * before the change, with the caption under it as the intro draws it. A tool, not a check.
 *
 *   bun scripts/staged-demos-watch.ts <game ...> [--out=<dir>] [--view=390x844] [--url=http://127.0.0.1:5397]
 *     [--limit=<seconds a game, 330>] [--dpr=<drawing scale, 1.5; 1 is quicker for a 3D game>]
 *
 * The server is one already running on a throwaway local database (bun scripts/staged-demos-serve.ts [port]); each demo
 * is saved into it first, through the app's own save (staged-demos-save.ts), so what plays is what Joe's save will show.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium, type Page } from "playwright";

import { gameDisplayName } from "../src/lib/duel/gameNames";
import type { PuzzleType } from "../src/lib/duel/types";
import { DEMO_STILL_MS } from "../src/lib/arcade/demoFeed";
import { ONBOARDING_KEY } from "../src/lib/onboarding";
import { devServerCall } from "./staged-demos/call";
import { saveStagedDemos } from "./staged-demos-save";
import { BOXES_DIR, fixturePath, onlyLocal, PLAY_BOXES, type StagedFixture } from "./staged-demos/lib";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const out = opt("out") ?? "test-results/staged-demos";
const [vw, vh] = (opt("view") ?? "390x844").split("x").map(Number) as [number, number];
const games = args.filter((a) => !a.startsWith("--"));

const origin = (opt("url") ?? process.env["DEMOS_URL"] ?? "http://127.0.0.1:5397").replace(/\/+$/, "");
if (!/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(origin)) throw new Error("the watcher saves into its server: a local one only");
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

/** What stands elsewhere in the demo than on the play screen (the recorder's boxes at the same moment). */
let different: string[] = [];
type Box = [string, number, number, number, number];
async function compareBoxes(page: Page, game: string): Promise<string[]> {
  const path = `${BOXES_DIR}/${game}.json`;
  if (!existsSync(path)) return ["(no recorded boxes)"];
  const real = JSON.parse(readFileSync(path, "utf8")) as Box[];
  const demo = (await page.evaluate(PLAY_BOXES)) as Box[];
  // Its name without what a move changes (a cell's label, its state).
  const key = (b: Box) => b[0].replace(/ ?(aria-label|data-(state|puzzle-state|tone|disc|count))=.*$/, "");
  const left = [...demo];
  const out: string[] = [];
  for (const r of real) {
    if (r[3] < 2 || r[4] < 2 || /thumb-row/.test(r[0])) continue;
    const same = left.filter((b) => key(b) === key(r));
    if (!same.length) {
      if (r[3] > 2 && r[4] > 2) out.push(`${r[0]} missing`);
      continue;
    }
    const off = (b: Box) => Math.max(...[1, 2, 3, 4].map((i) => Math.abs((b[i] as number) - (r[i] as number))));
    const best = same.reduce((a, b) => (off(b) < off(a) ? b : a));
    left.splice(left.indexOf(best), 1);
    if (off(best) > 2) out.push(`${r[0]} ${r.slice(1).join(",")} here ${best.slice(1).join(",")}`);
  }
  return out;
}

async function watch(page: Page, f: StagedFixture, errors: string[]): Promise<Shot[]> {
  const type = f.game as PuzzleType;
  // The clock stands still between looks, so a busy machine misses nothing.
  const stepped = true;
  await page.addInitScript((key) => localStorage.setItem(key, "1"), ONBOARDING_KEY);
  await page.routeWebSocket(() => true, () => undefined);
  await onlyLocal(page);
  different = [];
  // A 3D game's painting is most of the time on a machine without a graphics chip: between two looks it is left out.
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype as unknown as Record<string, (...a: unknown[]) => unknown>;
    for (const name of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) {
      const real = gl[name]!;
      gl[name] = function (this: unknown, ...a: unknown[]) {
        return (window as unknown as { unpainted?: boolean }).unpainted ? undefined : real.apply(this, a);
      };
    }
  });
  const paint = (on: boolean) => page.evaluate((v) => void ((window as unknown as { unpainted?: boolean }).unpainted = !v), on);
  if (stepped) await page.clock.install();
  await page.goto(`${origin}/practice?game=${encodeURIComponent(type)}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForSelector(".round-intro", { timeout: 60_000 });
  await page.waitForSelector('[data-intro-stage][data-intro-demo="playing"]', { timeout: 90_000 }).catch(() => {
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
  const deadline = Date.now() + Number(opt("limit") ?? 330) * 1000;
  for (let i = 0; i < want.length; i++) {
    const w = want[i]!;
    for (;;) {
      if (Date.now() > deadline) throw new Error("watching took too long");
      const [turn, , ms] = await read();
      if (turn > w.turn || (turn === w.turn && ms >= w.ms - 8)) break;
      const left = turn === w.turn ? w.ms - ms : 120;
      if (stepped) {
        const far = turn !== w.turn || left > 130;
        await paint(!far);
        await page.clock.runFor(Math.max(16, Math.min(500, Math.floor((far && turn === w.turn ? left - 80 : left) / 16) * 16)));
      }
      else await page.waitForTimeout(Math.max(5, Math.min(120, left - 25)));
    }
    // Gone by before we looked (a slow start): seen on the next loop instead.
    const [turn, , at] = await read();
    // (A clip that ends its round stands still for DEMO_STILL_MS and then catches up: that jump is the demo's own.)
    if (w.turn <= n && (turn > w.turn || at > w.ms + 150 + (w.clip === n - 1 ? DEMO_STILL_MS : 0))) {
      want.push({ ...w, turn: w.turn + n });
      want = [...want.slice(0, i + 1), ...want.slice(i + 1).sort((a, b) => a.turn - b.turn || a.ms - b.ms)];
      continue;
    }
    // (Landed on it without painting: one more frame.)
    if (stepped && (await page.evaluate(() => (window as unknown as { unpainted?: boolean }).unpainted))) {
      await paint(true);
      await page.clock.runFor(16);
    }
    if (w.clip === 0 && (w.why === "in" || (w.why === "press" && different.length))) {
      // The least that differs of a few looks: an entrance still moving is not a difference.
      const now = await compareBoxes(page, f.game);
      if (w.why === "in" || now.length < different.length) different = now;
    }
    const png = await page.screenshot({ clip: clipBox, scale: "device" });
    const [, clip, ms] = await read();
    shots.push({ clip: w.clip, ms: stepped ? ms : Math.round(w.ms), png: png.toString("base64"), why: clip === w.clip ? w.why : `${w.why} (late)` });
  }
  if (stepped) await page.clock.resume();
  return shots.sort((a, b) => a.clip - b.clip || a.ms - b.ms);
}

const browser = await chromium.launch({ executablePath: process.env["CHROMIUM"] ?? "/opt/pw-browsers/chromium", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const call = await devServerCall(origin);
let failed = 0;
try {
  for (const game of games) {
    const f = JSON.parse(readFileSync(fixturePath(game), "utf8")) as StagedFixture;
    const context = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: Number(opt("dpr") ?? 1.5), hasTouch: true, isMobile: true });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message.split("\n")[0]!));
    page.on("console", (m) => {
      if (m.type() === "error" && /intro demo/.test(m.text())) errors.push(m.text().split("\n")[0]!);
    });
    try {
      const [saved] = await saveStagedDemos(call, { key: process.env["INTRO_DEMO_KEY"] ?? "localdemokey", games: [game] });
      if (!saved!.ok) throw new Error(`not saved: ${saved!.text}`);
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
      const missed = await page.evaluate(() => document.querySelector("[data-staged-missed]")?.getAttribute("data-staged-missed") ?? "").catch(() => "");
      if (missed) console.log(`  presses that met nothing (showing:clip:what was there):${missed}`);
      if (different.length) console.log(`  ${different.length} boxes differ from the play screen: ${different.slice(0, Number(opt("diffs") ?? 8)).join(" | ")}`);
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
}
process.exit(failed ? 1 : 0);
