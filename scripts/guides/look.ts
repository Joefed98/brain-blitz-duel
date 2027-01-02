/**
 * Exact moments of a game's recorded clips, its whole play region with a ruler (px of the region), to choose a step's moments,
 * boxes and camera from. A tool.
 *
 *   bun scripts/guides/look.ts <type> "<caption>" ["<caption>@<from>-<to>" ...] [--n=8]     ms of the clip
 *   bun scripts/guides/look.ts <type> t<from>-<to> [--src=demo] [--run=0]                    sim ticks of a run
 *   --out=<dir>; each clip is <out>/<type>-look-<i>.jpg, and all of them <out>/<type>-look.jpg
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

import type { PuzzleType } from "../../src/lib/duel/types";
import { stepMs, type Guide } from "../../src/lib/guides/types";
import { closePages, makeGuide, pagesNow } from "./bake";
import { OWN_DIR } from "./build";
import { existsSync } from "node:fs";
import type { StepSpec } from "./lib";
import { openGuide } from "./page";
import { fixturePath, type StagedFixture } from "../staged-demos/lib";

const args = process.argv.slice(2);
const opt = (n: string) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const [type, ...wanted] = args.filter((a) => !a.startsWith("--")) as [PuzzleType, ...string[]];
const n = Number(opt("n") ?? 8);
const out = opt("out") ?? "node_modules/.cache/guide-sheets";
mkdirSync(out, { recursive: true });
const read = (p: string) => (existsSync(p) ? (JSON.parse(readFileSync(p, "utf8")) as StagedFixture) : null);
const own = read(`${OWN_DIR}/${type}.json`);
const demo = read(fixturePath(type));
const clips = wanted.length ? wanted : [...(own?.log.clips ?? []), ...(demo?.log.clips ?? [])].map((c) => c.caption);

const steps: (StepSpec & { label: string; sheet: number })[] = [];
for (const [sheet, want] of clips.entries()) {
  const run = /^t(\d+)-(\d+)$/.exec(want);
  if (run) {
    const [a, b] = [Number(run[1]), Number(run[2])];
    for (let i = 0; i < n; i++) {
      const at = Math.round((((b - a) * i) / (n - 1)) * (1000 / 60));
      steps.push({ kind: "goal", title: `${sheet}.${i}`, words: "", sheet, label: `${at} ms, tick ${a + Math.round((at * 60) / 1000)}`, still: [0, at], play: { ticks: [a, b + 1], run: Number(opt("run") ?? 0), ...(opt("src") ? { src: opt("src") as "demo" } : {}), cam: "all" } });
    }
    continue;
  }
  const [, caption, from, to] = /^(.*?)(?:@(\d+)-(\d+))?$/.exec(want)!;
  const [name, nth = "1"] = caption!.split("#") as [string, string?];
  const clip = [own, demo].map((r) => r?.log.clips.filter((c) => c.caption === name)[Number(nth) - 1]).find(Boolean);
  if (!clip) throw new Error(`no clip "${caption}"`);
  const [a, b] = [Number(from ?? 0), Number(to ?? clip.ms - 20)];
  for (let i = 0; i < n; i++) {
    const at = Math.round(a + ((b - a) * i) / (n - 1));
    steps.push({ kind: "goal", title: `${sheet}.${i}`, words: "", sheet, label: `${at} ms${clip.from !== undefined ? `, tick ${clip.from + Math.round((at * 60) / 1000)}` : ""}`, still: [0, at], play: { clip: caption!, cam: "all", tail: 1 } });
  }
}
const guide: Guide = await makeGuide(type, { steps, score: {}, master: [] }, true);
const pages = await pagesNow();
const { w, h } = guide.log;
// Three pages at once, each its own stretch of the moments.
const jobs = steps.map((_, i) => i);
const shots: string[] = [];
await Promise.all(
  [0, 1, 2].map(async (lane) => {
    const mine = jobs.filter((i) => i % 3 === lane);
    if (!mine.length) return;
    const { page, errors } = await openGuide(pages, { ...guide, steps: mine.map((i) => guide.steps[i]!) }, { size: [w + 32, h + 320], calm: true });
    await page.locator("[data-guide='alone']").waitFor({ timeout: 90_000 });
    for (const [at, i] of mine.entries()) {
      if (at) await page.getByRole("button", { name: "Next step" }).click();
      await page.waitForFunction((k) => new RegExp(`^${k}\\..*:1$`).test(document.querySelector("[data-guide-at]")?.getAttribute("data-guide-at") ?? "") && !document.querySelector("[data-guide-ghost]"), at, { timeout: 30_000 });
      await page.waitForTimeout(guide.log.runs ? 250 : 500);
      shots[i] = `${out}/.${type}-${i}.png`;
      await page.locator(".guide-picture").screenshot({ path: shots[i]! });
    }
    if (errors.length) console.log(errors.join("\n"));
    await page.context().close();
  }),
);
void stepMs;
for (const [sheet, want] of clips.entries()) {
  const mine = steps.flatMap((s, i) => (s.sheet === sheet ? [{ file: shots[i]!, label: s.label }] : []));
  const meta = `${out}/.${type}-look.json`;
  const path = `${out}/${type}-look-${sheet}.jpg`;
  writeFileSync(meta, JSON.stringify({ name: `${type}  ${want}`, w, h, shots: mine, path }));
  const made = spawnSync("python3", ["scripts/guides/look.py", meta], { encoding: "utf8" });
  console.log(made.status ? made.stderr : `${want}: ${path}`);
}
const all = spawnSync("python3", ["scripts/guides/look.py", "--join", `${out}/${type}-look.jpg`, ...clips.map((_, i) => `${out}/${type}-look-${i}.jpg`)], { encoding: "utf8" });
console.log(all.status ? all.stderr : `all: ${out}/${type}-look.jpg`);
await closePages();
process.exit(0);
