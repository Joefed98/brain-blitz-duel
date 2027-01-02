/**
 * One style (2 Jan 2027): every app screen drawn from this tree's bundled harness, measured and photographed.
 * A design tool, not a check. Run it with the tree to draw as the working directory (a worktree at the base commit
 * for "before"):
 *
 *   bun <repo>/scripts/shots/one-style.ts measure <out.json> [--only=<regex>]
 *   bun <repo>/scripts/shots/one-style.ts shots <dir> --list=<file, one screen name a line> [--sizes=375x667,390x844] [--themes=dark,light]
 *
 * `measure` reads the type sizes, weights, corner radii and control heights app chrome draws at 375×667 (not a game's
 * own art, the player card or anything hidden), with the class that draws each.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { chromium, type Page } from "playwright";

import { allThemeScreens } from "../area-screens";
import { ensureHarness, serveHarness } from "../harness-bundle";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, room, type ThemeScreen } from "../theme-screens";
import { existsSync } from "node:fs";

const [what, target] = process.argv.slice(2);
const opt = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
if ((what !== "measure" && what !== "shots") || !target) throw new Error("one-style.ts measure <out.json> | shots <dir>");

export const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** What one screen's chrome draws. Runs in the page. */
const READ = () => {
  const ART = ".pcard, [data-skin-off], [data-game-arena], [data-game-stage], .game-icon, svg, canvas, .sr-only, [aria-hidden='true'] .pcard";
  const out: Record<"size" | "weight" | "radius" | "control" | "gap", Record<string, string[]>> = { size: {}, weight: {}, radius: {}, control: {}, gap: {} };
  const add = (k: keyof typeof out, v: string, el: Element) => {
    const c = (typeof el.className === "string" && el.className.trim().split(/\s+/).slice(0, 3).join(".")) || el.tagName.toLowerCase();
    const p = el.parentElement && typeof el.parentElement.className === "string" ? el.parentElement.className.trim().split(/\s+/)[0] : "";
    const list = (out[k][v] ??= []);
    const at = `${p ? `${p} > ` : ""}${c}`;
    if (list.length < 6 && !list.includes(at)) list.push(at);
  };
  const shown = (el: Element) => {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    const s = getComputedStyle(el);
    return s.visibility !== "hidden" && s.display !== "none" && Number(s.opacity) > 0.02;
  };
  for (const el of document.querySelectorAll<HTMLElement>("#root *, [role='dialog'], [role='dialog'] *")) {
    if (el.closest(ART) || !shown(el)) continue;
    const s = getComputedStyle(el);
    if ([...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim())) {
      add("size", s.fontSize, el);
      add("weight", s.fontWeight, el);
    }
    const painted = s.backgroundColor !== "rgba(0, 0, 0, 0)" || s.backgroundImage !== "none" || s.borderTopWidth !== "0px" || s.boxShadow !== "none";
    if (painted && s.borderRadius !== "0px") add("radius", s.borderRadius, el);
    if (el.matches("button, a[href], [role='button'], input, select, [role='tab'], [role='radio'], [role='switch']")) {
      const r = el.getBoundingClientRect();
      add("control", `${Math.round(r.height * 10) / 10}`, el);
    }
  }
  return out;
};

const only = opt("only") ? new RegExp(opt("only")!, "i") : null;
const list = opt("list") ? new Set(readFileSync(opt("list")!, "utf8").split("\n").map((l) => l.trim()).filter(Boolean)) : null;
/** The frame round a game, which the named screens don't show: Prepare to Duel, the ready page and the live round. */
const FRAME: ThemeScreen[] = [
  { name: "frame: ready page, a puzzle", mode: "room", room: room("in_progress", "intro"), waitMs: 1200, plain: true },
  { name: "frame: ready page, an arcade game", mode: "room", room: room("in_progress", "intro", { arcade: true, arcadeType: "breaker" }), waitMs: 1200, plain: true },
  { name: "frame: prepare to duel", mode: "room", room: room("in_progress", "starting"), waitMs: 1200, plain: true },
  { name: "frame: live puzzle", mode: "room", room: room("in_progress", "puzzle", { puzzleType: "balance", rounds: 1 }), waitMs: 900, plain: true },
  { name: "frame: live arcade game", mode: "room", room: room("in_progress", "puzzle", { arcade: true, arcadeType: "breaker" }), waitMs: 1500, plain: true },
];
const all = [...(await allThemeScreens()), ...FRAME];
if (list) for (const name of list) if (!all.some((s) => s.name === name)) throw new Error(`no screen called "${name}"`);
const screens = all.filter((s) => (!only || only.test(s.name)) && (!list || list.has(s.name)));

fixThemeClock();
const harness = serveHarness(ensureHarness());
const origin = harness.originFor("one-style");
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p) => existsSync(p)) });

type Job = { screen: ThemeScreen; w: number; h: number; theme: string };
const sizes = (opt("sizes") ?? (what === "measure" ? "375x667" : "375x667,390x844")).split(",").map((s) => s.split("x").map(Number) as [number, number]);
const themes = (opt("themes") ?? (what === "measure" ? "dark" : "dark,light")).split(",");
const jobs: Job[] = screens.flatMap((screen) => sizes.flatMap(([w, h]) => themes.map((theme) => ({ screen, w, h, theme }))));
const results: Record<string, unknown> = {};
const failed: string[] = [];
if (what === "shots") mkdirSync(target, { recursive: true });

async function draw(job: Job): Promise<void> {
  const { theme, w, h } = job;
  const screen = theme === "light" ? { ...job.screen, globals: { ...(job.screen.globals ?? {}), __harnessTheme: "light" } } : job.screen;
  const { context, page } = await openThemeScreen(browser, origin, screen, { name: `${w}x${h}`, w, h, ...(what === "shots" ? { scale: 2 } : {}) });
  try {
    if (what === "measure") results[job.screen.name] = await (page as Page).evaluate(READ);
    else await page.screenshot({ path: join(target!, `${slug(job.screen.name)}--${w}-${theme}.png`), animations: "disabled" });
  } finally {
    await context.close();
  }
}
const queue = [...jobs];
await Promise.all(
  Array.from({ length: Number(opt("lanes") ?? 10) }, async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      try {
        await draw(job);
      } catch {
        try {
          await draw(job);
        } catch (error) {
          failed.push(`${job.screen.name} ${job.w} ${job.theme}: ${String((error as Error).message).split("\n")[0]}`);
        }
      }
    }
  }),
);
await browser.close();
harness.stop();
if (what === "measure") writeFileSync(resolve(target), JSON.stringify(results));
console.log(`${jobs.length - failed.length} of ${jobs.length} drawn`);
for (const f of failed) console.log(`FAILED ${f}`);
process.exit(failed.length ? 1 : 0);
