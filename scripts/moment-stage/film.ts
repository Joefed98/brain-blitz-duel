/**
 * Before, signed and built, side by side (a tool, not a check):
 *   bun scripts/moment-stage/film.ts <mockups checkout> <out dir> [name,...]
 * Films the app's own moment frame by frame at 390 x 844, then sets it beside the mockup page's film of today's screen and
 * the signed clip. A panel that ends first holds its last frame.
 */
import { createCanvas } from "@napi-rs/canvas";
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

import { startStageServer } from "./server";

const [mock, out, filter = ""] = process.argv.slice(2);
const DIR = join(mock!, "docs/design/mockups-dec-2026/room-moments"), FPS = 30;
mkdirSync(out!, { recursive: true });
/** name, the signed clip, today's film, the app's query, ms */
const JOBS: [string, string, string, string, number][] = [
  ["1-room-starting", "start-A-8", "8-lobby", "scene=start&n=8", 1600],
  ["2-prepare-2-players", "prepare-A", "2-prepare", "scene=prepare&n=2", 6000],
  ["2-prepare-8-players", "prepare-A-8", "8-prepare", "scene=prepare&n=8", 6000],
  ["2-prepare-16-players", "prepare-A-16", "8-prepare", "scene=prepare&n=16", 6000],
  ["3-round-title", "title-A", "2-r1-title", "scene=title&r=1", 3000],
  ["3-round-title-short", "title-A-r2", "2-r1-title", "scene=title&r=2&mode=short", 1200],
  ["4-final-round", "final-C", "2-r6-title", "scene=final&n=2&r=6", 4000],
  ["5-game-to-result", "hand-A", "2-r1-end", "scene=hand&r=1", 1100],
  ["6-lead-change", "lead-A", "2-r3-standings", "scene=lead&n=2", 2000],
  ["7-scores-sealed", "seal-A", "2-r6-scores-in", "scene=seal&n=2&r=6", 3500],
  ["7-scores-sealed-16-players", "seal-A-16", "8-r6-scores-in", "scene=seal&n=16&r=6", 3500],
  ["8-match-found", "found-A", "rated-searching", "scene=found", 1500],
  ["9-rank-up", "rank-A", "rated-result-promoted", "scene=rank", 3600],
];
const jobs = JOBS.filter((j) => !filter || filter.split(",").some((f) => j[0].includes(f)));
const W = 390, H = 844, HEAD = 40, label = createCanvas(W * 3 + 20, HEAD), g = label.getContext("2d");
g.fillStyle = "#111";
g.fillRect(0, 0, label.width, HEAD);
g.fillStyle = "#fff";
g.font = "600 20px sans-serif";
["Before (today)", "Signed", "Built"].forEach((t, i) => g.fillText(t, i * (W + 10) + 12, 27));
writeFileSync(join(out!, "label.png"), await label.encode("png"));
const run = (args: string[]) => {
  const p = spawn("ffmpeg", ["-y", "-loglevel", "error", ...args], { stdio: ["pipe", "inherit", "inherit"] });
  return { p, done: new Promise<void>((ok, no) => p.on("close", (c) => (c ? no(new Error(`ffmpeg ${c}`)) : ok()))) };
};
const server = await startStageServer("stage-film", join(DIR, "source"));
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
await Promise.all(Array.from({ length: 3 }, async () => {
  for (let j = jobs.shift(); j; j = jobs.shift()) {
    const [name, signed, today, query, ms] = j, mine = join(out!, `built-${name}.mp4`);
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
    const panel = (i: number, last = "") => `[${i}:v]fps=${FPS},scale=${W}:${H},setsar=1,tpad=stop_mode=clone:stop_duration=12${last}[v${i}]`;
    const total = String(Math.max(ms, today === "2-r1-end" ? 4000 : ms) / 1000 + 0.6);
    await run([
      "-i", join(DIR, "assets/today", `${today}.mp4`), "-i", join(DIR, "assets/clips", `${signed}.mp4`), "-i", mine, "-i", join(out!, "label.png"),
      "-filter_complex", `${[0, 1, 2].map((i) => panel(i)).join(";")};[v0]pad=${W + 10}:${H}[a];[v1]pad=${W + 10}:${H}[s];[a][s][v2]hstack=inputs=3,pad=${W * 3 + 20}:${H + HEAD}:0:${HEAD}[x];[x][3:v]overlay=0:0`,
      "-t", total, "-c:v", "libx264", "-crf", "24", "-pix_fmt", "yuv420p", "-movflags", "+faststart", join(out!, `${name}.mp4`),
    ]).done;
    console.log(name);
  }
}));
await b.close();
await server.close();
process.exit(0);
