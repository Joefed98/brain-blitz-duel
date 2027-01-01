/**
 * The Action 2D looks' frames (the December 2026 looks build): a real run of a game stepped through its own sim and drawn by
 * its own renderer in the browser, beside its signed pictures. A design tool, not a check: nothing is stored or graded.
 *
 * The page is the dev server's; each game's adapter (action-frames/<game>.ts, served by Vite) steps the sim over the input
 * log it is given and draws one frame. The clock the finishes read (`performance.now`) is the tool's own, so a finish frame
 * lands exactly where it is asked for.
 *
 *   bun scripts/shots/action-frames.ts <game> [--level=normal] [--size=390x844] [--input=oracle|idle|<adapter's own>]
 *       [--ticks=300,1500] [--end=0,0.5,1.6,9] [--seed=n] [--scale=1] [--clip=from:to[:every]] [--url=http://127.0.0.1:5191]
 *       [--reveal=390x600] [--still=390x500] [--box='{"score":184,"parts":[["Shards",100,100]],"line":"Storm cleared"}'] [--out=.shots/action-2d]
 *
 * --ticks: play frames at those ticks. --end: frames that many seconds after the run ended. --clip: frames every
 * `every` ticks (2) from one tick to another, written as an mp4 (ffmpeg); past the run's end it runs on into the finish.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { chromium } from "playwright";

import type { ActionFrameRun } from "./action-frames/types";

const args = process.argv.slice(2);
const opt = (name: string, or = "") => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or;
const game = args.find((a) => !a.startsWith("--"));
const ORIGIN = opt("url", "http://127.0.0.1:5191").replace(/\/$/, "");
const OUT = opt("out", ".shots/action-2d");
const LEVEL = opt("level", "normal");
const INPUT = opt("input", "oracle");
const SCALE = Number(opt("scale", "1"));
const [W, H] = opt("size", "390x844").split("x").map(Number) as [number, number];
/** The game header over the play area (px). */
const HEADER = 52;

async function main(): Promise<void> {
  if (!game) throw new Error("name a game");
  mkdirSync(OUT, { recursive: true });
  const { run } = (await import(`./action-frames/${game}.node.ts`)) as { run: (level: string, input: string, seed: number | null) => ActionFrameRun };
  const made = run(LEVEL, INPUT, opt("seed") ? Number(opt("seed")) : null);
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM ?? "/opt/pw-browsers/chromium" });
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: SCALE });
  page.on("console", (m) => { if (m.type() === "error") console.log("console", m.text().slice(0, 300)); });
  page.on("pageerror", (e) => console.log("pageerror", e.message.split("\n")[0]));
  await page.route("**/__action-frames", (r) => r.fulfill({ contentType: "text/html", body: "<!doctype html><meta charset=utf-8><style>@font-face{font-family:Archivo;font-weight:100 900;font-stretch:62% 125%;src:url(/fonts/archivo-var-latin.woff2)}body{margin:0;background:#06080f}canvas{display:block}#h{height:52px}</style><div id=h></div><canvas id=c></canvas>" }));
  await page.goto(`${ORIGIN}/__action-frames`);
  await page.evaluate(
    async ({ game, made, W, H, SCALE }) => {
      const w = window as unknown as Record<string, unknown>;
      let clock = 1000;
      performance.now = () => clock;
      const url = `/scripts/shots/action-frames/${game}.ts`;
      const mod = (await import(/* @vite-ignore */ url)) as { adapter: (run: unknown) => { step: (e: unknown) => boolean; tick: () => number; draw: (ctx: CanvasRenderingContext2D, size: { width: number; height: number }) => void; ready?: () => void; reveal?: (ctx: CanvasRenderingContext2D, size: { width: number; height: number }) => void; still?: (ctx: CanvasRenderingContext2D, size: { width: number; height: number }) => void } };
      const a = mod.adapter(made);
      const canvas = document.getElementById("c") as HTMLCanvasElement;
      canvas.width = W * SCALE;
      canvas.height = H * SCALE;
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      const ctx = canvas.getContext("2d")!;
      const at = new Map((made.events as { t: number }[]).map((e) => [e.t, e]));
      let over = false;
      const draw = () => {
        ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
        ctx.clearRect(0, 0, W, H);
        a.draw(ctx, { width: W, height: H });
      };
      a.ready?.();
      draw();
      for (let i = 0; i < 60; i++) {
        await new Promise((r) => setTimeout(r, 50));
      }
      w.__to = (tick: number, drawEvery: number) => {
        while (!over && a.tick() < tick) {
          over = a.step(at.get(a.tick() + 1) ?? null);
          clock += 1000 / 60;
          // The look remembers the last second or so of what it drew.
          if (tick - a.tick() < 120 || a.tick() % drawEvery === 0) draw();
        }
        draw();
        return { tick: a.tick(), over };
      };
      w.__alone = (kind: string, cw: number, ch: number) => {
        const c = document.createElement("canvas");
        c.width = cw * 2;
        c.height = ch * 2;
        const g = c.getContext("2d")!;
        g.scale(2, 2);
        a[kind as "reveal" | "still"]?.(g, { width: cw, height: ch });
        return c.toDataURL("image/png");
      };
      let endAt = 0;
      w.__end = (s: number) => {
        (w.__to as (t: number, d: number) => void)(1e9, 6);
        if (!endAt) endAt = clock;
        clock = endAt + s * 1000;
        draw();
        return a.tick();
      };
    },
    { game, made, W, H: H - HEADER, SCALE },
  );
  // A 3D view is made in its own time.
  if (made.data?.["solid"]) await page.waitForFunction(() => (window as unknown as Record<string, unknown>)["__ready"] === true, undefined, { timeout: 90_000 });
  const tag = `${game}-${LEVEL}-${INPUT}-${W}x${H}`;
  const call = (fn: string, ...a: number[]) => page.evaluate(([f, b]) => (window as unknown as Record<string, (...x: number[]) => unknown>)[f as string]!(...(b as number[])), [fn, a] as const);
  for (const t of opt("ticks").split(",").filter(Boolean).map(Number).sort((a, b) => a - b)) {
    const r = await call("__to", t, 6);
    const file = join(OUT, `${tag}-t${t}.png`);
    await page.screenshot({ path: file });
    console.log(file, JSON.stringify(r));
  }
  const clip = opt("clip");
  if (clip) {
    const [from, to, every = 2] = clip.split(":").map(Number) as [number, number, number?];
    const dir = join(OUT, `${tag}-clip`);
    mkdirSync(dir, { recursive: true });
    let n = 0;
    let ended = -1;
    for (let t = from; t <= to; t += every) {
      if (ended < 0) {
        const r = (await call("__to", t, 6)) as { tick: number; over: boolean };
        if (r.over) ended = r.tick;
      }
      if (ended >= 0) await call("__end", Math.max(0, (t - ended) / 60));
      const url = await page.evaluate(() => (document.getElementById("c") as HTMLCanvasElement).toDataURL("image/jpeg", 0.9));
      writeFileSync(join(dir, `${String(n++).padStart(4, "0")}.jpg`), Buffer.from(url.split(",")[1]!, "base64"));
    }
    const file = join(OUT, `${tag}-${from}-${to}.mp4`);
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(60 / every), "-i", join(dir, "%04d.jpg"), "-vf", "pad=ceil(iw/2)*2:ceil(ih/2)*2", "-pix_fmt", "yuv420p", "-crf", "23", file]);
    rmSync(dir, { recursive: true });
    console.log(file, `${n} frames`);
  }
  for (const s of opt("end").split(",").filter(Boolean).map(Number).sort((a, b) => a - b)) {
    const r = await call("__end", s);
    const file = join(OUT, `${tag}-end${s}.png`);
    await page.screenshot({ path: file });
    console.log(file, JSON.stringify(r));
  }
  const box = opt("box");
  if (box) {
    // The game's registered box over the last frame drawn, on made-up values.
    await page.evaluate(
      async ({ game, shot, header, win }) => {
        const w = window as unknown as Record<string, unknown>;
        w.$RefreshReg$ = () => {};
        w.$RefreshSig$ = () => (t: unknown) => t;
        w.__vite_plugin_react_preamble_installed__ = true;
        const load = (url: string) => import(/* @vite-ignore */ url);
        const { mountBox } = await load("/scripts/shots/action-frames/mountBox.tsx");
        mountBox((await load(`/src/puzzles/boxes/${game}Box.tsx`)).Box, shot, win, header);
      },
      { game, shot: JSON.parse(box), header: HEADER, win: INPUT === "oracle" },
    );
    await page.waitForTimeout(600);
    const file = join(OUT, `${tag}-box${opt("boxname")}.png`);
    await page.screenshot({ path: file });
    console.log(file);
  }
  // The answer reveal's run picture and the intro still, each alone at its own size.
  for (const kind of ["reveal", "still"]) {
    const size = opt(kind);
    if (!size) continue;
    const [w, h] = size.split("x").map(Number) as [number, number];
    if (kind === "reveal") await call("__end", 9);
    const url = await page.evaluate(([k, a, b]) => (window as unknown as { __alone: (k: string, w: number, h: number) => string }).__alone(k as string, a as number, b as number), [kind, w, h] as const);
    const file = join(OUT, `${tag}-${kind}.png`);
    writeFileSync(file, Buffer.from(url.split(",")[1]!, "base64"));
    console.log(file);
  }
  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
