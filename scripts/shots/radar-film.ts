/**
 * The radar search frame by frame on a clock of its own (docs/design/daily-card-search/README.md), so a still is always
 * the same moment: the signed sheets' stills, or a clip.
 *
 *   bun scripts/shots/radar-film.ts [--out=<dir>] [--sizes=390x844,375x667] [--only=<text>]
 *   bun scripts/shots/radar-film.ts --clip [--sizes=390x844] [--fps=25]   (<out>/<clip>.mp4, through ffmpeg)
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";

import { chromium, type Page } from "playwright";

import type { HarnessRadar } from "../rated-fixture";
import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, openThemeScreen, type ThemeViewport } from "../theme-screens";

const opt = (name: string) => process.argv.slice(2).find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const out = opt("out") ?? ".shots/radar";
const clip = process.argv.includes("--clip");
const fps = Number(opt("fps") ?? 25);
const sizes: ThemeViewport[] = (opt("sizes") ?? (clip ? "390x844" : "390x844,375x667")).split(",").map((s) => {
  const m = /^(\d+)x(\d+)$/.exec(s)!;
  return { name: s, w: Number(m[1]), h: Number(m[2]), scale: 2 };
});
interface Job {
  name: string;
  radar: HarnessRadar;
  /** Still frames: ms into the search. */
  at: Record<string, number>;
  cancelAt?: number;
  /** A clip's length. */
  ms?: number;
  reduced?: boolean;
}
const STILLS: Job[] = [
  { name: "search", radar: {}, at: { "1-start": 650, "2-5s": 5250 } },
  { name: "wait", radar: { from: 28_000 }, at: { "3-30s": 30_400 } },
  { name: "cancel", radar: { from: 10_000 }, cancelAt: 12_000, at: { "4-cancel": 12_170 } },
  { name: "found", radar: { foundAt: 5600 }, at: { "5-found": 5900, "6-landing": 6260, "7-vs": 6960 } },
  { name: "dark", radar: { from: 3000, foundAt: 5600, as: "recorded" }, at: { "8-recorded": 6920, "9-dark": 7060 } },
  { name: "reduced", radar: { from: 3000, foundAt: 5600 }, reduced: true, at: { "r1-search": 4600, "r2-found": 5900 } },
];
// The failed search stands still: scripts/screens/daily-card-search.ts draws it.
const CLIPS: Job[] = [
  { name: "search-found", radar: { foundAt: 5600 }, at: {}, ms: 7300 },
  { name: "search-long-wait-cancel", radar: { from: 5000 }, cancelAt: 16_000, at: {}, ms: 16_700 },
];
const only = opt("only");
const jobs = (clip ? CLIPS : STILLS).filter((j) => !only || j.name.includes(only)).flatMap((job) => sizes.map((viewport) => ({ job, viewport })));
mkdirSync(out, { recursive: true });
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-daily-card-shots", buildId: "radar-film" });
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p))) });

/** Runs the page's clock on in frames: a jump would skip the arm's own steps. */
const run = async (page: Page, ms: number) => {
  if (ms > 0) await page.clock.runFor(ms);
};
async function film({ job, viewport }: (typeof jobs)[number]) {
  const { context, page } = await openThemeScreen(
    browser,
    server.origin,
    { name: job.name, mode: "rated", plain: true, sizes: [], globals: { __harnessRated: { screen: "radar" }, __harnessRadar: { ...job.radar, hold: true } } },
    viewport,
    async (c) => {
      await c.clock.install();
    },
  );
  if (job.reduced) await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator("[data-radar-ready]").waitFor({ state: "attached" });
  await page.clock.pauseAt(Date.now() + 5_000);
  await page.evaluate(() => void ((window as unknown as { __radarGo: boolean }).__radarGo = true));
  let t = job.radar.from ?? 0;
  await run(page, 41);
  // The cards' pictures, before the first frame is kept.
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => undefined))));
  let cancelled = false;
  const to = async (ms: number) => {
    if (job.cancelAt !== undefined && !cancelled && ms >= job.cancelAt) {
      await run(page, job.cancelAt - t);
      t = job.cancelAt;
      await page.locator("[data-search-cancel]").evaluate((b) => (b as HTMLButtonElement).click());
      cancelled = true;
    }
    await run(page, ms - t);
    t = ms;
  };
  if (!job.ms) {
    for (const [name, ms] of Object.entries(job.at)) {
      await to(ms);
      await page.screenshot({ path: join(out, `${name}-${viewport.name}.png`) });
      console.log(`${name} ${viewport.name}: ${await page.evaluate(() => `${document.querySelector("[data-search-clock]")?.textContent}, ${document.querySelector("[data-search-range]")?.textContent}, page ${document.documentElement.scrollHeight}`)}`);
    }
  } else {
    const dir = join(out, `frames-${job.name}-${viewport.name}`);
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    const from = t;
    for (let i = 0; from + (i * 1000) / fps <= job.ms; i++) {
      await to(Math.round(from + (i * 1000) / fps));
      await page.screenshot({ path: join(dir, `${String(i).padStart(4, "0")}.jpg`), type: "jpeg", quality: 90 });
    }
    const file = join(out, `${job.name}-${viewport.name}.mp4`);
    const made = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(fps), "-i", join(dir, "%04d.jpg"), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2", "-movflags", "+faststart", file]);
    if (made.status !== 0) throw new Error(String(made.stderr));
    rmSync(dir, { recursive: true, force: true });
    console.log(file);
  }
  await context.close();
}
const worker = async () => {
  for (let job = jobs.shift(); job; job = jobs.shift()) await film(job);
};
await Promise.all([worker(), worker(), worker()]);
await browser.close();
await server.close();
process.exit(0);
