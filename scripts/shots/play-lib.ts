/**
 * Real play for a review clip or frame (a tool, not a check): mounts one game's own Stage in Chromium on a fake clock,
 * reads the running sim's state after every tick and plays it with real touches (CDP), so what is filmed went through
 * the stage's own gestures. Used by scripts/shots/sports-controls-clip.ts.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, type CDPSession, type Page } from "playwright";
import { CHROMIUM_PATHS } from "../theme-screens";
import { existsSync } from "node:fs";
import { startHarnessServer } from "./downhill-harness-server";

export interface PlayOptions {
  type: string;
  puzzle: unknown;
  w: number;
  h: number;
  three: boolean;
  scale?: number;
}

export interface Play {
  page: Page;
  /** The running sim's state as last stepped (a copy). */
  state(): Promise<any>;
  /** One sim tick of page time. */
  tick(n?: number): Promise<void>;
  /** Fingers, in page px. */
  down(x: number, y: number, id?: number): Promise<void>;
  move(x: number, y: number, id?: number): Promise<void>;
  up(id?: number): Promise<void>;
  /** The play canvas's box on the page. */
  box(): Promise<{ x: number; y: number; w: number; h: number }>;
  /** Presses a control outside the canvas. */
  click(selector: string): Promise<void>;
  answer(): Promise<string | undefined>;
  frame(path: string): Promise<void>;
  close(): Promise<void>;
}

/** Finds the stage's running state through React's own tree (the sim's state ref: an object with a tick). */
const READ_STATE = () => {
  const c = document.querySelector("canvas.puzzle-board") as any;
  const key = c && Object.keys(c).find((k) => k.startsWith("__reactFiber$"));
  for (let f = key ? c[key] : null; f; f = f.return) {
    for (let m = f.memoizedState; m && typeof m === "object" && "next" in m; m = m.next) {
      const v = m.memoizedState?.current;
      if (v && typeof v === "object" && typeof v.tick === "number" && "seed" in v || (v && typeof v === "object" && typeof v.tick === "number" && ("plan" in v || "ended" in v))) return JSON.parse(JSON.stringify(v));
    }
  }
  return null;
};

export async function openPlay(o: PlayOptions): Promise<Play> {
  const { server, origin } = await startHarnessServer({ name: `play-${o.type}`, entry: "scripts/shots/play-harness.tsx" });
  const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p))!, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const ctx = await browser.newContext({ viewport: { width: o.w, height: o.h }, deviceScaleFactor: o.scale ?? 1, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("page error:", e.message.slice(0, 300)));
  await page.clock.install({ time: 1_700_000_000_000 });
  await page.addInitScript(({ type, puzzle, three }) => {
    (window as any).__play = { type, puzzle };
    // Asked for either way: the app's own switch is on for some games (threeConfig.ts).
    (window as any).__DUELZ_3D__ = three ? [type.replace(/-reveal$/, "")] : [];
    if (three) (window as any).__DUELZ_3D_FULL__ = true;
  }, { type: o.type, puzzle: o.puzzle, three: o.three });
  await page.goto(`${origin}/play-${o.type}.html`);
  const reveal = o.type.endsWith("-reveal");
  await page.waitForSelector(reveal ? "canvas, svg" : "canvas.puzzle-board", { timeout: 60_000 });
  // From here the page's time moves only when the tool says so.
  // (A busy page can pass the moment before the call lands: then ask for a later one.)
  for (let ahead = 200; ; ahead *= 4) {
    try {
      await page.clock.pauseAt((await page.evaluate(() => Date.now())) + ahead);
      break;
    } catch (e) {
      if (ahead > 10_000) throw e;
    }
  }
  if (o.three && !reveal) {
    // The 3D world arrives on real time while the page's own clock ticks along.
    for (let i = 0; i < 60 && !(await page.evaluate(() => document.querySelector("[data-three-shown]") !== null)); i++) {
      if (i % 6 === 5) await page.clock.runFor(17);
      await page.waitForTimeout(300);
    }
    console.log(`3D shown: ${await page.evaluate(() => document.querySelector("[data-three-shown]") !== null)}`);
  }
  const cdp: CDPSession = await ctx.newCDPSession(page);
  const fingers = new Map<number, { x: number; y: number }>();
  const send = (type: "touchStart" | "touchMove" | "touchEnd") => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: [...fingers].map(([id, p]) => ({ id, x: p.x, y: p.y })) });
  return {
    page,
    state: () => page.evaluate(READ_STATE),
    tick: async (n = 1) => {
      for (let i = 0; i < n; i++) await page.clock.runFor(17);
    },
    down: async (x, y, id = 1) => void (fingers.set(id, { x, y }), await send("touchStart")),
    move: async (x, y, id = 1) => void (fingers.set(id, { x, y }), await send("touchMove")),
    up: async (id = 1) => void (fingers.delete(id), await send("touchEnd")),
    box: () => page.evaluate(() => { const r = document.querySelector("canvas.puzzle-board")!.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }),
    click: (selector) => page.evaluate((q) => (document.querySelector(q) as HTMLElement).click(), selector),
    answer: () => page.evaluate(() => (window as any).__play.submitted as string | undefined),
    frame: async (path) => void (await page.screenshot({ path })),
    close: async () => {
      await browser.close();
      await server.close();
    },
  };
}

/** A folder for a clip's frames, joined by ffmpeg into an .mp4 at `fps`. */
export function film(out: string, fps: number) {
  const dir = mkdtempSync(join(tmpdir(), "play-clip-"));
  let n = 0;
  return {
    next: () => join(dir, `f${String(n++).padStart(4, "0")}.png`),
    done: () => {
      mkdirSync(join(out, ".."), { recursive: true });
      const r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(fps), "-i", join(dir, "f%04d.png"), "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "24", out]);
      rmSync(dir, { recursive: true, force: true });
      if (r.status !== 0) throw new Error(`ffmpeg: ${r.stderr}`);
      console.log(`${out}: ${n} frames at ${fps} a second, ${(statSync(out).size / 1024).toFixed(0)} KB`);
    },
  };
}
