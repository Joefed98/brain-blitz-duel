/**
 * Plays a real round of each Logic part C game to every one of its ends in the running app, and prints what the screen did in
 * order: the finish, the performance box, then the answer reveal. Real deals, real taps (round-ends/<id>.ts), the page's
 * clock running at its own speed except for the jump to the end of a round that is lost on time.
 *
 *   bun scripts/shots/looks-logic-c-live.ts [game…] [--only=win,loss-clock] [--sizes=390x844] [--reduced] --url=<dev server>
 *
 * Fails when a part is missing, out of order or shown under another, when a figure in the box is empty, or when the box's
 * score is not the reveal's.
 */
import { mkdirSync, writeFileSync } from "node:fs";

import { chromium, type Browser } from "playwright";

import type { PuzzleType } from "../../src/lib/duel/types";
import { OUTCOMES } from "../../src/lib/roundEnd/outcomes.data";
import { newRun, ready, startServer } from "./capture";
import type { FullPuzzle } from "./driver";
import type { Recipe, Recipes } from "./round-ends/recipe";

const opt = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const GAMES = ["shikaku", "sudoku", "tents", "tower", "trail", "tubes"] as const;
const asked = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const games = GAMES.filter((g) => !asked.length || asked.includes(g));
const sizes = (opt("sizes") ?? "390x844").split(",");
const only = opt("only")?.split(",");
const OUT = ".shots/looks-c-live";
mkdirSync(OUT, { recursive: true });

interface Seen {
  t: number;
  what: string;
}

let failed = 0;
async function play(browser: Browser, origin: string, id: PuzzleType, size: string, shot: string, recipe: Recipe): Promise<void> {
  const [w, h] = size.split("x").map(Number) as [number, number];
  const run = await newRun(browser, origin, id, [w, h], { clock: true, level: recipe.level ?? null });
  const { page } = run;
  const bad: string[] = [];
  const name = `${OUT}/${id}-${shot}-${size}${process.argv.includes("--reduced") ? "-still" : ""}`;
  try {
    if (process.argv.includes("--reduced")) await page.emulateMedia({ reducedMotion: "reduce" });
    await ready(run);
    page.setDefaultTimeout(8000);
    await page.evaluate(async (type) => {
      const m = (await import(/* @vite-ignore */ "/src/lib/roundEnd/moment.ts" as string)) as { roundEndNow: (t: string) => { phase: string; outcome: { result: string; cause?: string } } | null };
      const log: { t: number; what: string }[] = [];
      (window as unknown as { __seen: typeof log }).__seen = log;
      const from = performance.now();
      const last = new Set<string>();
      setInterval(() => {
        const now = m.roundEndNow(type);
        const box = document.querySelector("[data-round-end-box]");
        const at = new Set<string>();
        if (now?.phase === "finish") at.add(`finish ${now.outcome.result}${now.outcome.cause ? ` (${now.outcome.cause})` : ""}`);
        if (box) at.add("box");
        if (box?.getAttribute("data-stage") === "ready") at.add("box counted");
        if (document.querySelector("[data-reveal-score]")) at.add("reveal");
        for (const what of at) if (!last.has(what)) log.push({ t: Math.round(performance.now() - from), what });
        for (const what of last) if (!at.has(what)) log.push({ t: Math.round(performance.now() - from), what: `end of ${what}` });
        last.clear();
        for (const what of at) last.add(what);
      }, 25);
    }, id);
    await recipe.play!({ page, puzzle: null as unknown as FullPuzzle, wait: (ms) => page.waitForTimeout(ms) });
    const seen = () => page.evaluate(() => (window as unknown as { __seen: Seen[] }).__seen);
    const waitFor = async (what: string, ms: number) => {
      for (const until = Date.now() + ms; Date.now() < until; await page.waitForTimeout(100)) if ((await seen()).some((s) => s.what.startsWith(what))) return true;
      return false;
    };
    if (!(await waitFor("finish", shot === "win" ? 8000 : 1500))) await page.clock.fastForward(200_000);
    if (!(await waitFor("finish", 8000))) throw new Error("no finish");
    if (!(await waitFor("box counted", 20_000))) throw new Error("no counted box");
    // The line and the button have faded in.
    await page.waitForTimeout(900);
    const box = await page.evaluate(() => {
      const el = document.querySelector("[data-round-end-box]")!;
      return { text: (el as HTMLElement).innerText.replace(/\s+/g, " ").trim(), unseen: Array.from(el.querySelectorAll("*")).filter((x) => x.childElementCount === 0 && !x.closest("svg, [aria-hidden]") && /^(b|strong|p|span|button)$/i.test(x.tagName)).flatMap((x) => {
          const text = (x.textContent ?? "").trim();
          let opacity = 1;
          for (let up: Element | null = x; up; up = up.parentElement) opacity *= Number(getComputedStyle(up).opacity);
          return !text || opacity < 0.9 ? [`${x.parentElement?.className ?? ""} > ${x.className || x.tagName.toLowerCase()} "${text}" at ${opacity.toFixed(2)}`] : [];
        }) };
    });
    await page.screenshot({ path: `${name}-box.png` });
    if ((await seen()).some((s) => s.what === "reveal")) bad.push("the reveal was up before the box was closed");
    await page.locator("[data-round-end-box]").getByRole("button", { name: /Continue/ }).click();
    if (!(await waitFor("reveal", 8000))) bad.push("no reveal after Continue");
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${name}-reveal.png` });
    const score = await page.locator("[data-reveal-score]").first().innerText().catch(() => "");
    const log = await seen();
    const order = log.map((s) => s.what.replace(/ (win|loss).*/, "")).filter((s) => ["finish", "box", "reveal"].includes(s)).join(" > ");
    if (order !== "finish > box > reveal") bad.push(`order: ${order}`);
    const outcome = log.find((s) => s.what.startsWith("finish"))!.what;
    const want = shot === "win" ? "finish win" : `finish loss (${shot.slice(5)})`;
    if (outcome !== want) bad.push(`${outcome}, wanted ${want}`);
    if (box.unseen.length) bad.push(`not showing in the box: ${box.unseen.join("; ")}`);
    const figure = /\d+/.exec(score)?.[0];
    if (!figure || !new RegExp(`(^|\\D)${figure}(\\D|$)`).test(id === "sudoku" ? box.text.replace(/^(\d) (\d) (\d)/, "$1$2$3").replace(/^0+(?=\d)/, "") : box.text)) bad.push(`the reveal says ${JSON.stringify(score)}`);
    if (run.errors.length) bad.push(`page errors: ${[...new Set(run.errors)].join("; ")}`);
    const cues = run.cues.filter((c) => /\.(finish\.\w+|box)$/.test(c)).join(", ");
    console.log(`${bad.length ? "FAIL" : "ok  "} ${id} ${shot} ${size}: ${log.map((s) => `${s.what} @${s.t}`).join(", ")}\n       box: ${box.text}\n       reveal: ${score.replace(/\s+/g, " ")}   cues: ${cues}${bad.map((b) => `\n       ${b}`).join("")}`);
  } catch (error) {
    bad.push(String((error as Error).message ?? error).split("\n")[0]!);
    await page.screenshot({ path: `${name}-failed.png` }).catch(() => {});
    console.log(`FAIL ${id} ${shot} ${size}: ${bad.join("; ")}`);
  } finally {
    if (bad.length) failed++;
    await run.close();
  }
}

const { origin, proc } = await startServer();
const browser = await chromium.launch({ executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium" });
const jobs: (() => Promise<void>)[] = [];
for (const id of games) {
  const recipes = ((await import(`./round-ends/${id}.ts`)) as { default: Recipes }).default;
  for (const shot of ["win", ...OUTCOMES[id].losses.map((c) => `loss-${c}` as const)] as const)
    if (!only || only.includes(shot)) for (const size of sizes) jobs.push(() => play(browser, origin, id, size, shot, recipes[shot]!));
}
const work = async () => {
  for (let job = jobs.shift(); job; job = jobs.shift()) await job();
};
await Promise.all([work(), work(), work()]);
await browser.close();
if (proc?.pid) process.kill(-proc.pid);
console.log(failed ? `${failed} failed` : "every end played: finish, then box, then reveal");
writeFileSync(`${OUT}/last.txt`, String(failed));
process.exit(failed ? 1 : 0);
