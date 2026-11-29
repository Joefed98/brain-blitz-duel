/**
 * Identity art (S5 step 2): before/after phone shots of every screen that draws the art, and the largest size it is
 * drawn at. Not a check.
 *
 *   bun scripts/shots/identity-shots.ts --tag=before|after [--out=<dir>] [--kind=avatar|reward|trophy|medal|podium|award|captain] [--measure]
 *
 * Opens every harness screen (scripts/theme-screens.ts and the area files, dark and light; the real routes with the
 * network stubbed) and finds the art by its own markup: an avatar is an svg holding the avatar drawing's clip
 * (`…av<n>c`) or the layered drawing's `data-avatar-layers`. Shots: each screen that shows the art, at 375 × 667,
 * dark and light, DPR 2, saved as <out>/<tag>/<screen>.png. --measure then draws the screens that show it at every
 * other size the checks use (VIEWPORTS and ALL_SIZES) and prints the largest box the art takes.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

import { startSafeAreaServer } from "../safe-area-server";
import { ALL_SIZES, CHROMIUM_PATHS, VIEWPORTS, fixThemeClock, openThemeScreen, type ThemeScreen, type ThemeViewport } from "../theme-screens";
import { allThemeScreens, lightScreens } from "../area-screens";

const args = process.argv.slice(2);
const opt = (k: string) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const tag = opt("tag") ?? "shot";
const out = opt("out") ?? ".shots/identity";
const measure = args.includes("--measure");
const only = opt("only")?.split(",");
/** --measure-only=<sizes.json>: skip the phone pass; measure, at the other sizes, only the screens that file lists. */
const measureOnly = opt("measure-only");

const PHONE: ThemeViewport = { name: "375x667", w: 375, h: 667, scale: 2 };

/** In-page: every avatar drawing's box (w, h) on the page. */
function avatarBoxes(): { w: number; h: number }[] {
  const out: { w: number; h: number }[] = [];
  for (const svg of Array.from(document.querySelectorAll("svg"))) {
    if (svg.parentElement?.closest("svg")) continue;
    const html = svg.innerHTML;
    if (!/av\d+c"/.test(html) && !svg.hasAttribute("data-avatar-layers")) continue;
    const r = svg.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    out.push({ w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 });
  }
  return out;
}

/** In-page: every emblem and badge on the page (S5 PR B: `--kind=reward`), drawn or rendered. */
function rewardBoxes(): { w: number; h: number }[] {
  const out: { w: number; h: number }[] = [];
  const els = document.querySelectorAll(
    "[data-jz='emblem'] > svg:first-child, img[src*='/art/badges/'], img[src*='/identity/badges/'], img[src*='/art/emblems/'], img[src*='/identity/emblems/']",
  );
  for (const el of Array.from(els)) {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    out.push({ w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 });
  }
  return out;
}
/** In-page, one selector's elements (S5 lane E, PR C): their boxes, drawn or rendered, flat or Blender. */
function boxesOf(selector: string): { w: number; h: number }[] {
  const out: { w: number; h: number }[] = [];
  for (const el of Array.from(document.querySelectorAll(selector))) {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    out.push({ w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 });
  }
  return out;
}
/** PR C's kinds, each found by its own markup (the same on the base commit and on the branch). */
const SELECTORS: Record<string, string> = {
  trophy: "[data-jz='trophy'] > svg",
  medal: "[data-jz='medal'][data-medal] > svg",
  podium: "[data-podium-place], .lb-podium-step",
  award: "[data-award]",
  captain: "img[data-captain]",
  cabinet: "[data-trophy-cabinet], [data-trophy-shelf]",
};
const kind = opt("kind") ?? "avatar";
const kinds = kind.split(",");
const selector = kinds.every((k) => SELECTORS[k]) ? kinds.map((k) => SELECTORS[k]).join(", ") : undefined;
const findBoxes = (page: import("playwright").Page) =>
  selector ? page.evaluate(boxesOf, selector) : page.evaluate(kind === "reward" ? rewardBoxes : avatarBoxes);

const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) throw new Error("no Chromium");
const dark = await allThemeScreens();
const screens: ThemeScreen[] = [...dark, ...lightScreens(dark)].filter((s) => !only || only.some((o) => s.name.includes(o)));
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-identity-shots", buildId: "identity-shots" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM });
mkdirSync(`${out}/${tag}`, { recursive: true });
const largest: { screen: string; viewport: string; w: number }[] = [];
const shot: string[] = [];
const sizes = measure ? [...VIEWPORTS, ...ALL_SIZES.filter((s) => !VIEWPORTS.some((v) => v.name === s.name))] : [];
// The phone pass first (every screen: the shots, and which screens show the art), then the other sizes only for those.
const known = measureOnly ? new Set((JSON.parse(readFileSync(measureOnly, "utf8")) as { screen: string }[]).map((r) => r.screen)) : null;
const draws: { screen: ThemeScreen; viewport: ThemeViewport }[] = known ? [] : screens.map((screen) => ({ screen, viewport: PHONE }));
const found = new Set<string>(known ?? []);
if (known) for (const s of screens) if (found.has(s.name)) for (const v of sizes) draws.push({ screen: s, viewport: v });
for (let i = 0; ; i++) {
  if (!known && i === screens.length) for (const s of screens) if (found.has(s.name)) for (const v of sizes) draws.push({ screen: s, viewport: v });
  if (i >= draws.length) break;
  const { screen, viewport } = draws[i]!;
  {
    const { context, page } = await openThemeScreen(browser, server.origin, screen, viewport).catch(() => ({ context: null, page: null }));
    if (!page || !context) continue;
    try {
      await page.waitForTimeout(screen.waitMs ?? 400);
      const boxes = await findBoxes(page).catch(() => []);
      if (boxes.length) {
        const w = Math.max(...boxes.map((b) => b.w));
        largest.push({ screen: screen.name, viewport: viewport.name, w });
        found.add(screen.name);
        writeFileSync(`${out}/${tag}/sizes.json`, JSON.stringify(largest, null, 1)); // as it goes: a long run may be stopped
        if (viewport === PHONE) {
          const file = `${out}/${tag}/${screen.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.png`;
          await page.screenshot({ path: file, fullPage: true });
          shot.push(file);
        }
      }
    } catch (e) {
      console.log(`skipped ${screen.name} (${viewport.name}): ${(e as Error).message.split("\n")[0]}`);
    }
    await context.close().catch(() => {});
  }
}
await browser.close();
await server.close();
largest.sort((a, b) => b.w - a.w);
writeFileSync(`${out}/${tag}/sizes.json`, JSON.stringify(largest, null, 1));
console.log(`${shot.length} shots in ${out}/${tag}`);
if (measure) for (const l of largest.slice(0, 12)) console.log(`${l.w} px  ${l.screen} (${l.viewport})`);
process.exit(0);
