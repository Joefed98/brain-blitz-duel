/**
 * Pictures and clips of Hover's hoverRev 17 as the game draws it, from a computer player's own run (a tool, not a check).
 *   bun scripts/shots/hover-skim-clip.ts <out.png|out.mp4> [--seed=] [--level=normal] [--who=best] [--at=t1,t2,…|from-to seconds] [--size=390x784] [--cost]
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import type { Level } from "../../src/lib/levels/levels";
import { HK_PLAYERS, hkFly } from "../hoverSkim-players";

const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const out = process.argv[2]!;
const seed = Number(arg("seed", "1000"));
const level = arg("level", "normal") as Level;
const [W, H] = arg("size", "390x784").split("x").map(Number) as [number, number];
const f = hkFly(seed, level, HK_PLAYERS[arg("who", "best")]!, 1, 52, { keep: true });
const acts = f.states.slice(1).map((s) => s.act);
console.log(f.finish.toFixed(1), "s,", f.state.skips, "skips,", f.state.rolls, "rolls,", f.state.crashes, "crashes", `rolls at ${f.states.filter((s, i) => i && s.rolls > f.states[i - 1]!.rolls).slice(0, 8).map((s) => (s.tick / 60).toFixed(1))}`, `crash at ${f.states.filter((s, i) => i && s.crashes > f.states[i - 1]!.crashes).map((s) => (s.tick / 60).toFixed(1))}`);
const built = await Bun.build({ entrypoints: [join(import.meta.dir, "hover-skim-page.ts")], target: "browser", define: { "import.meta.env": "{}", "process.env.NODE_ENV": '"production"' } });
if (!built.success) throw new Error(built.logs.join("\n"));
const browser = await chromium.launch({ executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium" });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
page.on("pageerror", (e) => console.error(String(e)));
await page.setContent('<body style="margin:0;background:#000"><canvas></canvas></body>');
await page.addScriptTag({ content: await built.outputs[0]!.text() });
await page.evaluate(([a, b, c]) => (window as never as { load: (...v: unknown[]) => void }).load(a, b, 52, c), [seed, level, acts] as const);
const frame = (i: number) => page.evaluate(([a, w, h]) => (window as never as { frame: (...v: number[]) => void }).frame(a!, w!, h!, 2), [i, W, H]);
const grab = async (): Promise<Buffer> => Buffer.from((await page.evaluate(() => document.querySelector("canvas")!.toDataURL("image/jpeg", 0.9))).split(",")[1]!, "base64");
const dir = mkdtempSync(join(tmpdir(), "hover-skim-"));
const at = arg("at", "4,8,12,16");
if (process.argv.includes("--cost")) console.log("ms a frame:", await page.evaluate(([w, h]) => (window as never as { cost: (...v: number[]) => number }).cost(600, 240, w!, h!, 2), [W, H]));
if (out.endsWith(".mp4")) {
  const [a, b] = at.split("-").map(Number) as [number, number];
  let n = 0;
  for (let i = Math.round(a * 60) - 40; i < b * 60; i++) {
    await frame(i);
    if (i >= a * 60 && i % 2 === 0) writeFileSync(join(dir, `f${String(n++).padStart(4, "0")}.jpg`), await grab());
  }
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-r", "30", "-i", join(dir, "f%04d.jpg"), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", out]);
} else {
  const times = at.split(",").map(Number);
  for (const [j, t] of times.entries()) {
    for (let i = Math.round(t * 60) - 44; i <= Math.round(t * 60); i++) await frame(Math.max(0, i));
    writeFileSync(join(dir, `s${j}.jpg`), await grab());
  }
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...times.flatMap((_, j) => ["-i", join(dir, `s${j}.jpg`)]), ...(times.length > 1 ? ["-filter_complex", `hstack=inputs=${times.length}`] : []), out]);
}
rmSync(dir, { recursive: true });
await browser.close();
