/**
 * Before, signed and built, side by side (a tool, not a check):
 *   bun scripts/moment-stage/film.ts <mockups checkout> <before dir> <out dir> [name,...]
 * Films the app's own moment frame by frame at 390 x 844, then sets it beside the look it replaces and the signed clip
 * (round 2, 25 Dec 2026). The before panel is the "Built" panel of an earlier run's clip of the same name in <before dir>
 * (docs/design/room-moments/built/ as it stood); a clip that has none there leaves the panel out. A panel that ends first
 * holds its last frame.
 */
import { createCanvas } from "@napi-rs/canvas";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

import { startStageServer } from "./server";

const [mock, before, out, filter = ""] = process.argv.slice(2);
const DIR = join(mock!, "docs/design/mockups-dec-2026/room-moments"), FPS = 30;
mkdirSync(out!, { recursive: true });
/** name, the signed clip, the app's query, ms */
const JOBS: [string, string, string, number][] = [
  ["1-room-starting-2-players", "c-start", "scene=start&n=2", 1600],
  ["1-room-starting", "c-start-8", "scene=start&n=8", 1600],
  ["1-room-starting-16-players", "c-start-16", "scene=start&n=16", 1600],
  ["2-prepare-2-players", "c-prepare", "scene=prepare&n=2", 6000],
  ["2-prepare-8-players", "c-prepare-8", "scene=prepare&n=8", 6000],
  ["2-prepare-16-players", "c-prepare-16", "scene=prepare&n=16", 6000],
  ["3-round-title", "c-title1", "scene=title&r=1", 3000],
  ["3-round-title-short", "c-title1-short", "scene=title&r=2&mode=short", 1200],
  ["4-final-round", "c-final", "scene=final&n=2&r=6", 4000],
  ["4-final-round-8-players", "c-final-8", "scene=final&n=8&r=6", 4000],
  ["5-game-to-result", "c-hand", "scene=hand&r=1", 1100],
  ["6-lead-change", "c-lead", "scene=lead&n=2", 2000],
  ["6-lead-change-8-players", "c-lead-8", "scene=lead&n=8", 2000],
  ["7-scores-sealed", "c-seal", "scene=seal&n=2&r=6", 3500],
  ["7-scores-sealed-8-players", "c-seal-8", "scene=seal&n=8&r=6", 3500],
  ["7-scores-sealed-16-players", "c-seal-16", "scene=seal&n=16&r=6", 3500],
  ["8-match-found", "c-found", "scene=found", 1500],
  ["9-rank-up", "c-rank", "scene=rank", 3600],
];
const jobs = JOBS.filter((j) => !filter || filter.split(",").some((f) => j[0].includes(f)));
const W = 390, H = 844, HEAD = 40;
/** The heads over the panels: three, or two where there is no clip of the look before. */
for (const heads of [["Before", "Signed (round 2)", "Built"], ["Signed (round 2)", "Built"]]) {
  const label = createCanvas(W * heads.length + 10 * (heads.length - 1), HEAD), g = label.getContext("2d");
  g.fillStyle = "#111";
  g.fillRect(0, 0, label.width, HEAD);
  g.fillStyle = "#fff";
  g.font = "600 20px sans-serif";
  heads.forEach((t, i) => g.fillText(t, i * (W + 10) + 12, 27));
  writeFileSync(join(out!, `label-${heads.length}.png`), await label.encode("png"));
}
const run = (args: string[]) => {
  const p = spawn("ffmpeg", ["-y", "-loglevel", "error", ...args], { stdio: ["pipe", "inherit", "inherit"] });
  return { p, done: new Promise<void>((ok, no) => p.on("close", (c) => (c ? no(new Error(`ffmpeg ${c}`)) : ok()))) };
};
const server = await startStageServer("stage-film", join(DIR, "source"));
await Promise.all(Array.from({ length: 3 }, async () => {
  // A browser each: software light is drawn by one process a browser.
  const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  for (let j = jobs.shift(); j; j = jobs.shift()) {
    const [name, signed, query, ms] = j, old = join(before!, `${name}.mp4`), had = existsSync(old), n = had ? 3 : 2, mine = join(out!, `built-${name}.mp4`);
    const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    await p.goto(`${server.origin}/stage.html?${query}`, { timeout: 120_000 });
    await p.waitForFunction("window.ready", null, { timeout: 60_000 });
    const film = run(["-f", "image2pipe", "-c:v", "mjpeg", "-r", String(FPS), "-i", "-", "-c:v", "libx264", "-crf", "20", "-pix_fmt", "yuv420p", mine]);
    for (let i = 0; i < (ms / 1000) * FPS; i++) {
      await p.evaluate(`window.seek(${(i * 1000) / FPS})`);
      if (!film.p.stdin!.write(await p.screenshot({ type: "jpeg", quality: 94 }))) await new Promise((r) => film.p.stdin!.once("drain", r));
    }
    film.p.stdin!.end();
    await film.done;
    await p.close();
    const panel = (i: number, crop = "") => `[${i}:v]fps=${FPS},${crop}scale=${W}:${H},setsar=1,tpad=stop_mode=clone:stop_duration=12,pad=${i < n - 1 ? W + 10 : W}:${H}[v${i}]`;
    const all = Array.from({ length: n }, (_, i) => i), wide = W * n + 10 * (n - 1);
    await run([
      ...(had ? ["-i", old] : []), "-i", join(DIR, "assets/clips", `${signed}.mp4`), "-i", mine, "-i", join(out!, `label-${n}.png`),
      "-filter_complex", `${all.map((i) => panel(i, had && !i ? `crop=${W}:${H}:${(W + 10) * 2}:${HEAD},` : "")).join(";")};${all.map((i) => `[v${i}]`).join("")}hstack=inputs=${n},pad=${wide}:${H + HEAD}:0:${HEAD}[x];[x][${n}:v]overlay=0:0`,
      "-t", String(ms / 1000 + 0.6), "-c:v", "libx264", "-crf", "24", "-pix_fmt", "yuv420p", "-movflags", "+faststart", join(out!, `${name}.mp4`),
    ]).done;
    console.log(name);
  }
  await b.close();
}));
await server.close();
process.exit(0);
