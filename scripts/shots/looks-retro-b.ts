/**
 * Frames of the signed December 2026 Retro looks (Tempo, Fission, Spacewalk, Rally, Wavefront, Pinball), drawn by each
 * game's own renderer in Node from a real run (scripts/retro-render-lib.ts), to lay beside the signed pictures while
 * building: play on every level, the finishes at set moments, both phone sizes. A tool, not a check.
 *
 *   RETRO_PIXEL_FONT=<Press Start 2P woff2> bun scripts/shots/looks-retro-b.ts <game> [--out=<dir>] [--only=<name>,<name>] [--size=390x844]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { GlobalFonts } from "@napi-rs/canvas";
import { createCanvas } from "../retro-render-lib";
import { setRoundEndMoment } from "../../src/lib/roundEnd/moment";
import type { RoundOutcome } from "../../src/lib/roundEnd/types";

GlobalFonts.registerFromPath("public/fonts/archivo-var-latin.woff2", "Archivo");

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const GAME = args.find((a) => !a.startsWith("--")) ?? "beat";
const OUT = opt("out") ?? `.shots/looks-retro-b/${GAME}`;
const ONLY = opt("only")?.split(",");
const DPR = 2;
/** The app's header over the play area, CSS px. */
const HEADER = 52;
const SIZES = (opt("size") ? [opt("size")!.split("x").map(Number)] : [[390, 844], [375, 667]]) as [number, number][];
mkdirSync(OUT, { recursive: true });

export interface Scene {
  name: string;
  /** Draws one frame. The state is final before it is called. */
  draw: (ctx: CanvasRenderingContext2D, size: { width: number; height: number }) => void;
  /** Earlier frames for what a renderer remembers (a strike's light, a trail), drawn first. */
  warm?: ((ctx: CanvasRenderingContext2D, size: { width: number; height: number }) => void)[];
  end?: { outcome: RoundOutcome; ms: number; length: number; phase?: "finish" | "marquee" | "box" };
}

/** A look's clock: a renderer reads performance.now(), held still here at a set time. */
let now = 10_000;
Object.defineProperty(globalThis, "performance", { configurable: true, value: { now: () => now } });

const { scenes } = (await import(`./looks-retro-b/${GAME}`)) as { scenes: () => Promise<Scene[]> };
for (const scene of await scenes()) {
  if (ONLY && !ONLY.some((o) => scene.name.includes(o))) continue;
  for (const [W, H] of SIZES) {
    const size = { width: W, height: H - HEADER };
    const canvas = createCanvas(size.width * DPR, size.height * DPR);
    const ctx = canvas.getContext("2d") as unknown as CanvasRenderingContext2D;
    ctx.scale(DPR, DPR);
    now = 10_000;
    setRoundEndMoment(null);
    for (const warm of scene.warm ?? []) {
      now += 1000 / 60;
      warm(ctx, size);
    }
    if (scene.end) {
      const phase = scene.end.phase ?? "finish";
      setRoundEndMoment({ type: GAME, phase, outcome: scene.end.outcome, startedAt: now - (phase === "box" ? 0 : scene.end.ms), ms: phase === "box" ? Infinity : scene.end.length, still: false });
    }
    scene.draw(ctx, size);
    writeFileSync(join(OUT, `${scene.name}-${W}x${H}.png`), canvas.toBuffer("image/png" as never));
  }
}
console.log(`${GAME}: ${OUT}`);
