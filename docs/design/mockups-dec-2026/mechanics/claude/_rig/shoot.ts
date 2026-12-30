/**
 * Photographs a game's mechanic ideas (30 Dec 2026): mounts the real stage on a real deal, plays the 200 proof's own run through the
 * real sim, and shoots each idea’s frames and clip (sheet.ts then joins them).
 *   bun docs/design/mockups-dec-2026/mechanics/claude/_rig/shoot.ts <id> [--idea=a,b] [--still=0,2] [--clips] [--look=60,300,900] [--port=6400] [--scale=1]
 * --look: only the game itself at those ticks of the proof run (to play it first), as a contact strip. Frames go to .shots/mech/<id>/.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { chromium, type Page } from "playwright";
import { createCanvas, loadImage } from "@napi-rs/canvas";

const HERE = "docs/design/mockups-dec-2026/mechanics/claude";
const type = process.argv[2]!;
const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const flag = (k: string) => process.argv.includes(`--${k}`);
const ORIGIN = `http://127.0.0.1:${arg("port") ?? 6400}`;
const SHOTS = join(".shots/mech", type), OUT = join(HERE, type);
const SCALE = Number(arg("scale") ?? 1);
mkdirSync(SHOTS, { recursive: true });

interface Play { puzzle?: any; log?: any; states?: (ticks: number[]) => any[]; runMs?: number; three?: boolean; wait?: number }
const own: Play = existsSync(join(OUT, "play.ts")) ? ((await import(resolve(OUT, "play.ts"))) as { default: Play }).default : {};

async function deal() {
  let puzzle = own.puzzle, log = own.log;
  if (!puzzle) puzzle = (await import(resolve("scripts/shots/examples.ts"))).exampleFor(type);
  if (!log && !own.states) log = (await import(resolve(`scripts/shots/round-ends/${type}.ts`))).default.win?.audit?.(puzzle);
  return { puzzle, log: typeof log === "function" ? log(puzzle) : log };
}

async function open() {
  const { puzzle, log } = await deal();
  const { puzzleDef } = await import(resolve("src/lib/duel/catalogue.ts"));
  const { THREE_ENGINE_GAMES } = await import(resolve("src/config/threeConfig.ts"));
  const three = own.three ?? THREE_ENGINE_GAMES.includes(type);
  const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: SCALE, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("page error:", e.message.slice(0, 300)));
  if (flag("log")) page.on("console", (m) => console.log("page:", m.text().slice(0, 300)));
  await page.addInitScript(({ type, puzzle, three, runMs }) => {
    const w = window as any;
    w.__rig = { type, puzzle, runMs, best: 0 };
    w.__duelzEffects = "full";
    w.__DUELZ_DESK_FRAME__ = false;
    if (three) (w.__DUELZ_3D__ = [type]), (w.__DUELZ_3D_FULL__ = true);
    // The page's time: real until the rig takes it, then only what the rig pumps.
    const raf = w.requestAnimationFrame.bind(w), now = performance.now.bind(performance), date = Date.now.bind(Date), d0 = date();
    let held = false, clock = 0, queue: [number, FrameRequestCallback][] = [], n = 1e6;
    performance.now = () => (held ? clock : now());
    Date.now = () => (held ? d0 + clock : date());
    w.requestAnimationFrame = (cb: FrameRequestCallback) => { if (!held) return raf((t: number) => (held ? queue.push([0, cb]) : cb(t))); queue.push([++n, cb]); return n; };
    const cancel = w.cancelAnimationFrame.bind(w);
    w.cancelAnimationFrame = (id: number) => { queue = queue.filter((q) => q[0] !== id); cancel(id); };
    w.__take = () => { clock = now(); held = true; };
    w.__pump = (ms: number) => { clock += ms; const q = queue; queue = []; for (const [, cb] of q) cb(clock); };
    try { localStorage.setItem("duelz-arrow-control", "arrows"); } catch { /* none */ }
  }, { type, puzzle, three, runMs: own.runMs ?? (puzzleDef(type) as any).timeLimitMs });
  await page.goto(`${ORIGIN}/rig.html`);
  await page.waitForFunction(() => (window as any).__mech?.ready(), undefined, { timeout: 180_000, polling: 200 });
  if (three) await page.waitForFunction(() => document.querySelector("[data-three-shown]") !== null, undefined, { timeout: 120_000 }).catch(() => console.log("no 3D view"));
  await page.evaluate(() => document.fonts.ready.then(() => Promise.all(["400 12px 'Press Start 2P'", "800 14px Archivo"].map((f) => document.fonts.load(f)))));
  await page.waitForTimeout(own.wait ?? 600);
  const info = await page.evaluate(() => { (window as any).__take(); return (window as any).__mech.start(); });
  if (flag("log")) console.log("state:", JSON.stringify(info).slice(0, 900));
  return { page, browser, log };
}
async function prepare(page: Page, log: any, ticks: number[]) {
  ticks = [...new Set(ticks)].sort((a, b) => a - b);
  if (own.states) { const rows = own.states(ticks); return void (await page.evaluate((r) => (window as any).__mech.give(r), ticks.map((t, i) => [t, rows[i]]) as any)); }
  if (!(await page.evaluate(() => (window as any).__mech.hasGame()))) throw new Error("no sim on the page: give play.ts a states()");
  const end = await page.evaluate(([l, t]) => (window as any).__mech.play(l, t), [log, ticks] as any);
  if (end < ticks.at(-1)!) console.log(`the run ended at tick ${end}`);
}
async function draw(page: Page, t: number, tick: number, ms = 16.7) {
  await page.evaluate(([t, tick, ms]) => { const w = window as any; w.__mech.place(t, tick); w.__pump(ms); w.__mech.art(); w.__rigTick?.(); }, [t, tick, ms] as const);
}

async function sheetOf(files: string[], cols: number, out: string, w = 390, h = 844) {
  const rows = Math.ceil(files.length / cols), c = createCanvas(cols * (w + 8), rows * (h + 8)), x = c.getContext("2d");
  x.fillStyle = "#222"; x.fillRect(0, 0, c.width, c.height);
  for (const [i, f] of files.entries()) x.drawImage(await loadImage(f), (i % cols) * (w + 8) + 4, Math.floor(i / cols) * (h + 8) + 4, w, h);
  writeFileSync(out, await c.encode("jpeg", 82));
  console.log(out);
}

const { page, browser, log } = await open();
const url = `/${HERE}/${type}/scenes.ts`;
try {
  if (arg("look")) {
    const ticks = arg("look")!.split(",").map(Number), files: string[] = [];
    await prepare(page, log, ticks.flatMap((t) => [t - 2, t - 1, t].map((x) => Math.max(1, x))));
    for (const t of ticks) {
      for (const k of [2, 1, 0]) await draw(page, 0, Math.max(1, t - k));
      files.push(join(SHOTS, `look-${t}.png`));
      await page.screenshot({ path: files.at(-1)! });
    }
    if (flag("state")) console.log(await page.evaluate(() => JSON.stringify((window as any).__mech.state(), (_, v) => (Array.isArray(v) && v.length > 6 ? [...v.slice(0, 6), `… ${v.length}`] : v))).then((s) => s.slice(0, 5000)));
    await sheetOf(files, files.length, join(SHOTS, "look.jpg"), 260, 563);
  } else {
    const ids: string[] = arg("idea")?.split(",") ?? (await page.evaluate((u) => (window as any).__mech.scenes(u), url));
    for (const id of ids) {
      const info = await page.evaluate(([u, i]) => (window as any).__mech.scene(u, i), [url, id] as const);
      const tick = (t: number): Promise<number> => page.evaluate((x) => (window as any).__mech.tickAt(x), t);
      const clip = flag("clips"), fps = 20, only = arg("still")?.split(",").map(Number);
      const times: number[] = clip ? Array.from({ length: Math.round(info.secs * fps) }, (_, i) => i / fps) : info.stills.filter((_: number, i: number) => !only || only.includes(i));
      const rows: [number, number][] = [];
      for (const t of times) rows.push([t, await tick(t)]);
      const back = Array.from({ length: info.settle }, (_, i) => info.settle - i);
      await prepare(page, log, rows.flatMap(([, k], i) => [k, ...(!clip || i === 0 ? back.map((b) => Math.max(0, k - b)) : [])]));
      const dir = join(SHOTS, `clip-${id}`);
      if (clip) (rmSync(dir, { recursive: true, force: true }), mkdirSync(dir, { recursive: true }));
      const files: string[] = [];
      // The header's score follows on its own clock: let it arrive before the first picture.
      for (let i = 0; i < 8; i++) (await draw(page, rows[0]![0], rows[0]![1], 100), await page.waitForTimeout(60));
      for (const [i, [t, k]] of rows.entries()) {
        if (!clip || i === 0) for (const b of back) await draw(page, t, Math.max(0, k - b));
        await draw(page, t, k, clip ? 1000 / fps : 16.7);
        const n = clip ? i : info.stills.indexOf(t);
        files.push(clip ? join(dir, `f${String(i).padStart(4, "0")}.png`) : join(SHOTS, `${id}-${n + 1}.png`));
        await page.screenshot({ path: files.at(-1)! });
      }
      if (clip) {
        mkdirSync(OUT, { recursive: true });
        const r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(fps), "-i", join(dir, "f%04d.png"), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "27", "-preset", "slow", "-movflags", "+faststart", join(OUT, `idea-${id}.mp4`)]);
        if (r.status !== 0) throw new Error(String(r.stderr));
        rmSync(dir, { recursive: true, force: true });
        console.log(`idea-${id}.mp4`);
      } else await sheetOf(files, files.length, join(SHOTS, `strip-${id}.jpg`), 300, 649);
    }
  }
} finally {
  await browser.close();
}
