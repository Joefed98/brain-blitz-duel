/**
 * The app's moments beside the signed ones, frame by frame (a tool, not a check):
 *   bun scripts/moment-stage/compare.ts <mockups checkout> <out dir> [filter] [w>xh,...] [step ms]
 * Both are drawn at the same time in the same browser. For every job: each frame's mean difference (0 to 255) and share
 * of pixels more than 24 off, the worst frames, and a sheet of the key frames: signed above, the app's below.
 */
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

import { startStageServer } from "./server";

const [mock, out, filter = "", sizes = "390x844,375x667", stepArg = "100"] = process.argv.slice(2);
const SRC = join(mock!, "docs/design/mockups-dec-2026/room-moments/source");
mkdirSync(out!, { recursive: true });
interface Job { name: string; signed: string; mine: string; keys: number[]; reduced?: boolean }
const J = (name: string, signed: string, mine: string, keys: number[]): Job => ({ name, signed, mine, keys });
export const JOBS: Job[] = [
  ...[2, 8, 16].map((n) => J(`start-${n}`, `scene=start-A&n=${n}`, `scene=start&n=${n}`, [0, 260, 520, 800, 1150, 1550])),
  J("start-short", "scene=start-A&n=2&mode=short", "scene=start&n=2&mode=short", [0, 150, 300, 420, 560]),
  ...[2, 8, 16].map((n) => J(`prepare-${n}`, `scene=prepare-A&n=${n}`, `scene=prepare&n=${n}`, [300, 900, 1700, 2100, 2700, 4200, 5700])),
  J("prepare-short", "scene=prepare-A&n=2&mode=short", "scene=prepare&n=2&mode=short", [100, 500, 900, 1400, 2300]),
  ...[1, 2, 4, 5].map((r) => J(`title-r${r}`, `scene=title-A&r=${r}`, `scene=title&r=${r}`, [120, 300, 760, 1300, 2300, 2900])),
  J("title-short", "scene=title-A&r=2&mode=short", "scene=title&r=2&mode=short", [100, 300, 600, 900, 1150]),
  ...[2, 8].map((n) => J(`final-${n}`, `scene=final-C&n=${n}&r=6`, `scene=final&n=${n}&r=6`, [200, 600, 780, 900, 1500, 1720, 2700, 3700])),
  J("hand", "scene=hand-A&r=1", "scene=hand&r=1", [0, 140, 300, 520, 760, 1000]),
  J("hand-short", "scene=hand-A&r=3&mode=short", "scene=hand&r=3&mode=short", [0, 100, 200, 300, 450, 580]),
  ...[2, 8].map((n) => J(`lead-${n}`, `scene=lead-A&n=${n}`, `scene=lead&n=${n}`, [220, 640, 920, 1080, 1500, 1920])),
  J("lead-short", "scene=lead-A&n=2&mode=short", "scene=lead&n=2&mode=short", [100, 300, 420, 600, 850]),
  ...[2, 8, 16].map((n) => J(`seal-${n}`, `scene=seal-A&n=${n}&r=6`, `scene=seal&n=${n}&r=6`, [300, 560, 900, 1500, 2600, 3100, 3450])),
  J("found", "scene=found-A", "scene=found", [120, 420, 600, 820, 1150, 1440]),
  J("found-short", "scene=found-A&mode=short", "scene=found&mode=short", [60, 150, 300, 500, 740]),
  J("rank", "scene=rank-A", "scene=rank", [300, 900, 1280, 1400, 2100, 3400]),
  J("rank-short", "scene=rank-A&mode=short", "scene=rank&mode=short", [100, 430, 500, 900, 1500]),
  ...["up", "down"].map((x) => J(`division-${x}`, `scene=rank-${x}`, `scene=rank-${x}`, [100, 400, 700, 1000, 1300])),
  // The still forms. Reduce Motion's keys are read from the signed scene: each held state, once it has faded in.
  ...["start", "prepare", "title", "final", "hand", "lead", "seal", "found", "rank"].flatMap((m) => {
    const id = `scene=${m}-${m === "final" ? "C" : "A"}${m === "final" || m === "seal" ? "&r=6" : ""}`, own = `scene=${m}${m === "final" || m === "seal" ? "&r=6" : ""}`;
    return [
      J(`battery-${m}`, `${id}&mode=battery`, `${own}&mode=battery`, [0, 400, 900, 1400, 2200, 3000]),
      { ...J(`reduced-${m}`, id, own, []), reduced: true },
    ];
  }),
];
process.on("exit", () => proc?.kill());
let proc: { kill(): void; stdout: ReadableStream<Uint8Array> } | null = null;
const T0 = Date.now();
const jobs = JOBS.filter((j) => !filter || filter.split(",").some((f) => j.name === f || j.name.startsWith(`${f}-`)));
process.chdir(join(import.meta.dir, "../.."));
const mine = await startStageServer("stage", SRC);
// The mockup's own server, from its own checkout.
proc = Bun.spawn(["bun", "-e", `process.chdir(${JSON.stringify(mock)}); const { startMomentServer } = await import(${JSON.stringify(join(SRC, "server.ts"))}); const s = await startMomentServer("node_modules/.vite-signed"); console.log(s.origin); await new Promise(() => {});`], { cwd: mock, stdout: "pipe", stderr: "inherit" });
const signed = await (async () => {
  let text = "";
  for await (const c of proc!.stdout) if ((text += new TextDecoder().decode(c)).includes("\n")) return text.trim();
  throw new Error("no signed server");
})();
const b = await chromium.launch({ executablePath: ["/opt/pw-browsers/chromium"].find(existsSync)!, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const report: Record<string, unknown> = {};
async function run(job: Job, size: string) {
  const [W, H] = size.split("x").map(Number) as [number, number];
  const open = async (url: string, ready: string) => {
    const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1, reducedMotion: job.reduced && url.startsWith(mine.origin) ? "reduce" : "no-preference" });
    p.on("pageerror", (e) => console.log("ERR", job.name, e.message));
    await p.goto(url, { timeout: 120_000 });
    await p.waitForFunction(ready, null, { timeout: 40_000 });
    return p;
  };
  const [a, c] = await Promise.all([open(`${signed}/scene.html?${job.signed}`, "window.done"), open(`${mine.origin}/stage.html?${job.mine}`, "window.ready")]);
  const { ms, holds } = (await a.evaluate("window.info")) as { ms: number; holds: [number, number][] };
  if (job.reduced) job = { ...job, keys: holds.map(([from], i) => Math.min(from + 200, (holds[i + 1]?.[0] ?? ms) - 10)) };
  const signedAt = (t: number) => (job.reduced ? holds.findLast(([from]) => t >= from)![1] : t);
  const step = Number(stepArg), times = job.reduced ? job.keys : [...new Set([...job.keys, ...Array.from({ length: Math.ceil(ms / step) }, (_, i) => i * step), ms - 10])].sort((x, y) => x - y);
  const rows: { t: number; mean: number; share: number }[] = [];
  const sheet = createCanvas(job.keys.length * (W / 2 + 4), H + 24), g = sheet.getContext("2d");
  g.fillStyle = "#222";
  g.fillRect(0, 0, sheet.width, sheet.height);
  for (const t of times) {
    const shots = await Promise.all([a, c].map(async (p) => {
      await p.evaluate(`window.seek(${p === a ? signedAt(t) : t})`);
      return loadImage(await p.screenshot());
    }));
    const px = shots.map((s) => {
      const k = createCanvas(W, H), x = k.getContext("2d");
      x.drawImage(s, 0, 0);
      return x.getImageData(0, 0, W, H).data;
    });
    let sum = 0, far = 0;
    for (let i = 0; i < px[0]!.length; i += 4) {
      const d = Math.max(Math.abs(px[0]![i]! - px[1]![i]!), Math.abs(px[0]![i + 1]! - px[1]![i + 1]!), Math.abs(px[0]![i + 2]! - px[1]![i + 2]!));
      sum += d;
      if (d > 24) far++;
    }
    rows.push({ t, mean: +(sum / (W * H)).toFixed(2), share: +((far / (W * H)) * 100).toFixed(2) });
    const at = job.keys.indexOf(t);
    if (at >= 0) {
      shots.forEach((s, i) => g.drawImage(s, at * (W / 2 + 4), 20 + i * (H / 2 + 4), W / 2, H / 2));
      g.fillStyle = "#fff";
      g.font = "14px sans-serif";
      g.fillText(`${t}`, at * (W / 2 + 4) + 4, 15);
    }
  }
  await Promise.all([a.close(), c.close()]);
  writeFileSync(join(out!, `${job.name}-${size}.png`), await sheet.encode("png"));
  const worst = [...rows].sort((x, y) => y.share - x.share).slice(0, 4);
  report[`${job.name}-${size}`] = rows;
  console.log(`${`${job.name} ${size}`.padEnd(24)} mean ${(rows.reduce((s, r) => s + r.mean, 0) / rows.length).toFixed(2).padStart(6)}  worst ${worst.map((r) => `${r.t}:${r.share}%`).join("  ")}`);
}
const queue = sizes.split(",").flatMap((s) => jobs.map((j) => [j, s] as const));
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let q = queue.shift(); q; q = queue.shift()) await run(...q).catch((e: Error) => console.log("FAILED", q![0].name, e.message.slice(0, 300)));
}));
writeFileSync(join(out!, `report${filter ? `-${filter.replace(/\W/g, "_")}` : ""}.json`), JSON.stringify(report));
await b.close();
await mine.close();

console.log(`${((Date.now() - T0) / 1000).toFixed(0)} s`);
process.exit(0);
