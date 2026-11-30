/**
 * The combined header line, mocked (stage 2a, 30 Nov 2026; a design tool, nothing here ships). Opens the live round of Apex (a course game),
 * Breaker (a score game) and Box Six (a puzzle) on a running dev server, rewrites the header's text and adds the strip in the page as the
 * proposal says (real CSS, fonts, timer bar, approved score bug and the race strip's own dots), then takes the header and the top of the
 * world at 375×667 and 390×844, dark and light, and measures that the header stays 60 px, the world's box does not move and nothing
 * overlaps or is cut.
 *
 *   bun scripts/shots/header-line-mockups.ts --url=<origin> [--out=<dir>]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { chromium, type Page } from "playwright";

const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split("=")[1];
const origin = (arg("url") ?? "").replace(/\/$/, "");
const out = arg("out") ?? "docs/design/header-line-mockups/shots";
mkdirSync(out, { recursive: true });

type Mode = "today" | "normal" | "overcharge" | "final" | "final-overcharge" | "puzzle";
type Strip = "full" | "own" | "empty" | "none";
interface State { id: string; title: string; game: string; mode: Mode; strip: Strip; timer?: string }
const STATES: State[] = [
  { id: "00-today", title: "Today (main): Apex, Round 2 of 6", game: "racing", mode: "today", strip: "none" },
  { id: "01-normal-course", title: "Normal round, a course game (Apex)", game: "racing", mode: "normal", strip: "full" },
  { id: "02-normal-score", title: "Normal round, a score game (Breaker)", game: "breaker", mode: "normal", strip: "full" },
  { id: "03-overcharge", title: "Overcharge active (Apex): your own dot only", game: "racing", mode: "overcharge", strip: "own" },
  { id: "04-final-course", title: "Final round, a course game: your own dot only", game: "racing", mode: "final", strip: "own" },
  { id: "05-final-score", title: "Final round, a score game: the strip is empty", game: "breaker", mode: "final", strip: "empty" },
  { id: "06-final-overcharge", title: "Final round and Overcharge together (Apex)", game: "racing", mode: "final-overcharge", strip: "own" },
  { id: "07-puzzle", title: "A puzzle (Box Six): no strip", game: "sudoku", mode: "puzzle", strip: "none" },
  { id: "08-normal-ring", title: "Normal round, Ring timer look: your own dot only", game: "racing", mode: "normal", strip: "own", timer: "ring" },
  { id: "09-normal-chip", title: "Normal round, Chip timer look: your own dot only", game: "racing", mode: "normal", strip: "own", timer: "chip" },
];
const ONLY = (arg("only") ?? "").split(",").filter(Boolean);
const SIZES: [number, number][] = [[375, 667], [390, 844]];

const MOCK_CSS = `
.mock-oc { color: var(--jz-gold); font-weight: 600; letter-spacing: 0; white-space: nowrap; }
.mock-final { color: var(--jz-gold); font-size: 0.8em; font-weight: 700; letter-spacing: 0.1em; white-space: nowrap; }
.mock-strip.race-strip { position: absolute; z-index: 2; height: 16px; padding: 0; gap: 4px; flex: none; }
.mock-final-line { box-shadow: 0 1px 0 var(--jz-gold); }
.mock-glow .game-frame-score-line { box-shadow: 0 0 6px 1px var(--jz-gold); }
.mock-glow .game-frame-score-line-fill { filter: brightness(1.35); }
`;

async function open(page: Page, game: string): Promise<void> {
  await page.goto(`${origin}/practice?game=${game}`, { waitUntil: "domcontentloaded" });
  const ready = page.getByRole("button", { name: /^Ready/ }).first();
  await ready.waitFor({ timeout: 120_000 });
  await ready.click();
  await page.locator("[data-game-region]").first().waitFor({ timeout: 30_000 });
  await page.waitForTimeout(2500);
}

const apply = async (page: Page, s: State, theme: string) => page.evaluate(
  ([state, theme, css]) => {
    const s = state as { mode: string; strip: string; game: string };
    document.documentElement.setAttribute("data-theme", theme as string);
    const style = document.createElement("style");
    style.textContent = css as string;
    document.head.appendChild(style);
    const q = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T | null;
    const header = q(".game-frame-header")!;
    const ctx = q(".game-frame-context")!;
    const left = q(".game-frame-left")!;
    const score = q(".game-frame-score")!;
    const region = q("[data-game-region]")!;
    const arcade = s.game !== "sudoku";
    const regionBefore = JSON.stringify(region.getBoundingClientRect());
    const text = q(".game-frame-context-text")!;
    // Stop the live score and timer from moving under the shot.
    q(".game-timer-bar-fill")?.setAttribute("style", "transform: scaleX(0.72)");
    if (s.mode !== "today") q(".game-frame-level")?.setAttribute("style", "display:none");
    if (s.mode === "today") text.innerHTML = '<span class="game-frame-cat">Arcade, </span>Round 2 of 6';
    else if (s.mode === "normal") text.textContent = arcade ? "2/6" : "Logic, Round 2 of 6";
    else if (s.mode === "puzzle") text.innerHTML = '<span class="game-frame-cat">Logic, </span>Round 2 of 6';
    else if (s.mode === "final" || s.mode === "final-overcharge") text.innerHTML = '<span class="mock-final">FINAL ROUND</span>';
    if (s.mode === "overcharge" || s.mode === "final-overcharge") {
      ctx.innerHTML = '<span class="mock-oc">Double points · 6s</span>';
      score.classList.add("mock-glow");
    }
    if (s.mode === "final" || s.mode === "final-overcharge") header.classList.add("mock-final-line");
    // The score bug (as approved): a live score and its fine line on an arcade game, the room place on a puzzle.
    if (arcade) {
      const v = score.querySelector(".game-frame-score-value");
      if (v) v.textContent = "86";
      const fill = score.querySelector<HTMLElement>(".game-frame-score-line-fill");
      if (fill) fill.style.transform = "scaleX(0.43)";
    } else {
      score.removeAttribute("data-score-empty");
      score.innerHTML = '<span class="game-frame-score-context game-frame-score-note">2nd</span>';
    }
    // The strip, in the round line: from the end of what the line says to the edge of the free space.
    let stripBox: number[] | null = null;
    if (s.strip !== "none") {
      const lab = (ctx.querySelector(".game-frame-context-text, .mock-oc, .mock-final") as HTMLElement | null) ?? ctx;
      const labR = (s.mode === "overcharge" || s.mode === "final-overcharge" ? ctx.querySelector(".mock-oc")! : lab).getBoundingClientRect();
      const leftR = left.getBoundingClientRect();
      const rightR = q(".game-frame-right")!.getBoundingClientRect();
      const ctxR = ctx.getBoundingClientRect();
      const x0 = labR.right + 10;
      // With the bar timer the centre column is empty; a ring or chip sits there, so the strip stops short of it.
      const timerEl = q(".game-timer");
      const look = timerEl?.getAttribute("data-timer-look");
      const x1 = (look && look !== "bar" && timerEl ? timerEl.getBoundingClientRect().left : rightR.left) - 8;
      const strip = document.createElement("div");
      strip.className = "race-strip mock-strip";
      strip.setAttribute("data-mock-strip", "");
      strip.style.left = `${x0 - leftR.left}px`;
      strip.style.top = `${ctxR.top - leftR.top + (ctxR.height - 16) / 2}px`;
      strip.style.width = `${x1 - x0}px`;
      const colours = ["#DFD855", "#E3945F", "#8A65F0", "#77C1DD", "#D45389"];
      const racers = s.strip === "full" ? [[0.7, 0], [0.58, 1], [0.44, 2, 1], [0.31, 3], [0.14, 4]] : s.strip === "own" ? [[0.44, 2, 1]] : [];
      strip.innerHTML =
        '<span aria-hidden="true" class="race-strip-track">' +
        racers.map(([p, c, me]) => `<span class="race-strip-dot" ${me ? "data-me" : ""} style="--racer-at:${p};--racer-colour:${colours[c as number]}"></span>`).join("") +
        '</span><svg aria-hidden="true" class="race-strip-flag" viewBox="0 0 16 22" width="16" height="22"><rect class="race-flag-pole" x="1" y="2" width="1.6" height="19"/><rect class="race-flag-dark" x="3" y="2" width="5" height="4.5"/><rect class="race-flag-light" x="8" y="2" width="5" height="4.5"/><rect class="race-flag-light" x="3" y="6.5" width="5" height="4.5"/><rect class="race-flag-dark" x="8" y="6.5" width="5" height="4.5"/><rect class="race-flag-dark" x="3" y="11" width="5" height="4.5"/><rect class="race-flag-light" x="8" y="11" width="5" height="4.5"/></svg>';
      left.appendChild(strip);
      const r = strip.getBoundingClientRect();
      stripBox = [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)];
    }
    const box = (el: Element | null) => (el ? ((r) => [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)])(el.getBoundingClientRect()) : null);
    const name = q(".game-frame-name")!;
    const cut = [name, text, ctx.querySelector(".mock-oc"), ctx.querySelector(".mock-final"), score.querySelector(".game-frame-score-value"), score.querySelector(".game-frame-score-note")]
      .filter((e): e is HTMLElement => Boolean(e))
      .filter((e) => e.scrollWidth > e.clientWidth + 1)
      .map((e) => e.className || e.tagName);
    const rects = (a: number[] | null, b: number[] | null) => Boolean(a && b && a[0]! < b[0]! + b[2]! && b[0]! < a[0]! + a[2]! && a[1]! < b[1]! + b[3]! && b[1]! < a[1]! + a[3]!);
    const scoreBox = box(score);
    const timerBox = box(q(".game-timer"));
    const labelBox = box(ctx);
    return {
      headerH: Math.round(header.getBoundingClientRect().height),
      regionMoved: JSON.stringify(region.getBoundingClientRect()) !== regionBefore,
      regionTop: Math.round(region.getBoundingClientRect().top),
      strip: stripBox,
      stripHitsScore: rects(stripBox, scoreBox),
      stripHitsName: rects(stripBox, box(name)),
      lineHitsScore: rects(labelBox, scoreBox),
      cut,
      leftCell: box(left),
      stripLimit: Math.round(((q(".game-timer")?.getAttribute("data-timer-look") ?? "bar") !== "bar" ? q(".game-timer")!.getBoundingClientRect().left : q(".game-frame-right")!.getBoundingClientRect().left) - 8),
      timer: timerBox,
    };
  },
  [s, theme, MOCK_CSS] as const,
);

const browser = await chromium.launch({ executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium", args: ["--no-sandbox"] });
const report: Record<string, unknown> = {};
try {
  for (const [w, h] of SIZES) for (const theme of ["dark", "light"]) for (const s of STATES.filter((x) => !ONLY.length || ONLY.some((o) => x.id.startsWith(o)))) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await ctx.addInitScript((timer) => { try { localStorage.setItem("duelz-terms:v1", "{}"); if (timer) localStorage.setItem("duelz-game-timer:v1", timer); } catch { /* none */ } }, s.timer ?? "");
    const page = await ctx.newPage();
    await open(page, s.game);
    const m = await apply(page, s, theme);
    await page.waitForTimeout(200);
    const file = `${s.id}-${w}x${h}-${theme}.png`;
    await page.screenshot({ path: join(out, file), clip: { x: 0, y: 0, width: w, height: 130 } });
    report[`${s.id}@${w}x${h}@${theme}`] = m;
    await ctx.close();
  }
} finally {
  await browser.close();
  writeFileSync(join(out, "report.json"), JSON.stringify(report, null, 1));
}
console.log(`wrote ${Object.keys(report).length} mock-ups to ${out}`);
