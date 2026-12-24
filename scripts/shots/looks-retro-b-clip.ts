/**
 * A clip of one run of a signed Retro look, from its first tick to RUN BANKED: every tick drawn by the game's own renderer
 * at 60 frames a second (the finish on the renderer's own clock). For checking movement against the feel notes. A tool,
 * not a check.
 *
 *   RETRO_PIXEL_FONT=<woff2> bun scripts/shots/looks-retro-b-clip.ts <game> --out=<file.mp4> [--from=<s>] [--to=<s>] [--fps=30]
 */
import { spawn } from "node:child_process";
import { GlobalFonts } from "@napi-rs/canvas";
import { createCanvas } from "../retro-render-lib";

GlobalFonts.registerFromPath("public/fonts/archivo-var-latin.woff2", "Archivo");
const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const GAME = args.find((a) => !a.startsWith("--")) ?? "burst";
const FPS = Number(opt("fps") ?? 30);
const W = 390;
const H = 792;
let now = 10_000;
Object.defineProperty(globalThis, "performance", { configurable: true, value: { now: () => now } });
type Draw = (ctx: CanvasRenderingContext2D, size: { width: number; height: number }) => void;
const { film } = (await import(`./looks-retro-b/${GAME}`)) as { film: (name?: string) => Draw[] };
const ticks = film(opt("run"));
const canvas = createCanvas(W, H);
const ctx = canvas.getContext("2d") as unknown as CanvasRenderingContext2D;
const out = opt("out") ?? `.shots/looks-retro-b/${GAME}.mp4`;
const ff = spawn("ffmpeg", ["-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${W}x${H}`, "-r", String(FPS), "-i", "-", "-pix_fmt", "yuv420p", "-crf", "23", out], { stdio: ["pipe", "inherit", "inherit"] });
const first = Math.round(Number(opt("from") ?? 0) * 60);
const last = Math.min(ticks.length + 60 * 5, Math.round(Number(opt("to") ?? 1e6) * 60));
for (let i = Math.max(0, first - 40); i < last; i++) {
  now += 1000 / 60;
  ticks[Math.min(i, ticks.length - 1)]!(ctx, { width: W, height: H });
  if (i < first || i % Math.round(60 / FPS)) continue;
  const data = (canvas as unknown as { data: () => Buffer }).data();
  if (!ff.stdin.write(Buffer.from(data))) await new Promise((r) => ff.stdin.once("drain", r));
}
ff.stdin.end();
await new Promise((r) => ff.on("close", r));
console.log(out);
