/**
 * Lookout, Roundabout, Nucleus and Word Thief at rest (the December looks build, Word part B), a tool: the real play
 * screen (looks-word-b-page.tsx) on real deals, at 375x667 and 390x844, on every level: mid-play, the round's last board,
 * the finish at its peak and settled, and the performance box. Word checks and moves are the real server's.
 *
 *   bun scripts/shots/looks-word-b.ts <type> [--shots=play,full,win,lose,box] [--levels=easy,expert] [--sizes=390x844] [--dpr=2] [--seed=7] [--out=<dir>]
 */
import { existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { mergePuzzle, splitPuzzle } from "../../src/lib/duel/secrets";
import { checkPuzzleMoves } from "../../src/lib/duel/moves.server";
import type { PuzzleData, PuzzleType } from "../../src/lib/duel/types";
import type { Level } from "../../src/lib/levels/levels";
import { looksRounds, wordCheckFor } from "./looks-word-b-rounds";
import { newGamesPage } from "./new-games-page";

const arg = (name: string, fallback: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const type = process.argv[2] as PuzzleType;
const levels = arg("levels", "easy,normal,hard,expert").split(",") as Level[];
const sizes = arg("sizes", "390x844,375x667").split(",").map((s) => s.split("x").map(Number) as [number, number]);
const only = arg("shots", "").split(",").filter(Boolean);
const dpr = Number(arg("dpr", "1"));
const seed = Number(arg("seed", "7"));
const OUT = resolve(arg("out", `screenshots/looks-word-b/${type}`));
const CHROMIUM = [process.env["PLAYWRIGHT_CHROMIUM"], "/opt/pw-browsers/chromium"].find((p): p is string => Boolean(p && existsSync(p)));

mkdirSync(OUT, { recursive: true });
const { origin, close } = await newGamesPage("/looks-word-b.html", "scripts/shots/looks-word-b-page.tsx");
const { chromium } = await import("playwright");
const browser = await chromium.launch(CHROMIUM ? { executablePath: CHROMIUM } : {});
const jobs = sizes.flatMap(([w, h]) => levels.flatMap((level) => looksRounds(type, level, seed).filter((r) => !only.length || only.some((o) => r.name.startsWith(o))).map((r) => ({ w, h, level, r }))));
const run = async ({ w, h, level, r }: (typeof jobs)[number]) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: true, isMobile: true, reducedMotion: r.reduced ? "reduce" : "no-preference" });
  const pg = await ctx.newPage();
  pg.on("pageerror", (e) => console.log(`page error ${type} ${level} ${r.name} ${w}x${h}:`, String(e).slice(0, 400)));
  const { pub, priv } = splitPuzzle(r.round.puzzle as PuzzleData);
  const full = mergePuzzle(pub, priv);
  await pg.exposeFunction("__lookWord", (word: string, found: string[], path: number[]) => wordCheckFor(full, word, found, path));
  await pg.exposeFunction("__lookMoves", (moves: string) => checkPuzzleMoves(full, r.round.played && !/[a-z]{3}/i.test(moves) ? r.round.played : moves, r.round.limitMs - r.round.msLeft, { practice: true }));
  await pg.addInitScript((s: unknown) => {
    (window as unknown as { __look: unknown }).__look = s;
  }, { ...r.round, puzzle: r.round.view === "reveal" ? full : pub, ...(r.round.knows ? { answers: full } : {}) });
  await pg.goto(`${origin}/looks-word-b.html`, { waitUntil: "load", timeout: 120_000 });
  await pg.waitForSelector(r.round.view === "play" ? "[data-game-arena]" : "#root > *", { timeout: 60_000 });
  await pg.evaluate(() => document.fonts.ready);
  await pg.waitForTimeout(500);
  if (r.act) await r.act(pg);
  const file = `${OUT}/${r.name}-${level}-${w}x${h}.png`;
  await pg.screenshot({ path: file });
  await ctx.close();
  console.log(file);
};
// The first alone (Vite compiles once), then a few at a time.
if (jobs[0]) await run(jobs[0]);
const rest = jobs.slice(1);
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let j = rest.shift(); j; j = rest.shift()) await run(j).catch((e: unknown) => console.log("failed:", String(e).slice(0, 300)));
}));
await browser.close();
await close();
process.exit(0);
