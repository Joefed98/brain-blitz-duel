/**
 * The header line, every state (stage 2a, 30 Nov 2026; a design tool). Opens each live round on a running dev server, rewrites the header
 * with header-mock-lib.ts, and takes the header and the top of the world at 375×667 and 390×844, dark and light, with every measurement.
 *
 *   bun scripts/shots/header-line-mockups.ts --url=<origin> [--out=<dir>] [--only=01,02]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { chromium } from "playwright";

import { applyMock, openGame, type MockCfg } from "./header-mock-lib";

const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split("=")[1];
const origin = (arg("url") ?? "").replace(/\/$/, "");
const out = arg("out") ?? "docs/design/header-line-mockups/shots";
const ONLY = (arg("only") ?? "").split(",").filter(Boolean);
mkdirSync(out, { recursive: true });

type S = { id: string; title: string } & Omit<MockCfg, "theme">;
const STATES: S[] = [
  { id: "01-room-arcade-6", title: "Room arcade round, 6 players (Apex)", game: "racing", kind: "room-arcade", players: 6, me: 2 },
  { id: "02-room-arcade-2", title: "Room arcade round, 2 players (Breaker)", game: "breaker", kind: "room-arcade", players: 2, me: 1 },
  { id: "03-room-arcade-16", title: "Room arcade round, 16 players (Apex)", game: "racing", kind: "room-arcade", players: 16, me: 9 },
  { id: "04-room-arcade-long", title: "Room arcade round, a long name (Rainbow Bridge)", game: "inkbridge", kind: "room-arcade", players: 6, me: 3 },
  { id: "05-room-puzzle", title: "Room puzzle round (Box Six): name, timer, place", game: "sudoku", kind: "room-puzzle" },
  { id: "06-room-puzzle-long", title: "Room puzzle round, a long name (Don't Break the Chain)", game: "chain", kind: "room-puzzle" },
  { id: "07-practice-arcade", title: "Practice, arcade (Apex): the best as a cyan tick", game: "racing", kind: "practice-arcade", best: 132 },
  { id: "08-practice-arcade-new", title: "Practice, arcade, no best yet", game: "racing", kind: "practice-arcade", best: null },
  { id: "09-practice-puzzle-tick", title: "Practice, puzzle (A): the best as a tick on the fine line", game: "sudoku", kind: "practice-puzzle", best: 132 },
  { id: "10-practice-puzzle-text", title: "Practice, puzzle (B): the best as quiet text", game: "sudoku", kind: "practice-puzzle", best: 132, bestText: true },
  { id: "11-daily-arcade", title: "The Daily, arcade", game: "breaker", kind: "daily-arcade" },
  { id: "12-daily-puzzle", title: "The Daily, puzzle", game: "sudoku", kind: "daily-puzzle" },
  { id: "13-overcharge", title: "Overcharge active (room arcade, Breaker)", game: "breaker", kind: "room-arcade", players: 6, me: 2, overcharge: true },
  { id: "14-final", title: "Final round (room arcade, Apex): your own dot", game: "racing", kind: "room-arcade", players: 6, me: 2, final: true },
  { id: "15-final-score", title: "Final round, a score game (Breaker): your own dot", game: "breaker", kind: "room-arcade", players: 6, me: 2, final: true },
  { id: "16-final-overcharge", title: "Final round with Overcharge (Apex)", game: "racing", kind: "room-arcade", players: 6, me: 2, final: true, overcharge: true },
  { id: "17-timer-ring", title: "Ring timer look, smaller (room arcade)", game: "racing", kind: "room-arcade", players: 6, me: 2, timer: "ring" },
  { id: "18-timer-chip", title: "Chip timer look, quieter (room arcade)", game: "racing", kind: "room-arcade", players: 6, me: 2, timer: "chip" },
];
const SIZES: [number, number][] = [[375, 667], [390, 844]];

const browser = await chromium.launch({ executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium", args: ["--no-sandbox"] });
const report: Record<string, unknown> = {};
try {
  for (const [w, h] of SIZES) for (const theme of ["dark", "light"] as const) for (const s of STATES.filter((x) => !ONLY.length || ONLY.some((o) => x.id.startsWith(o)))) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await ctx.addInitScript((timer) => { try { localStorage.setItem("duelz-terms:v1", "{}"); if (timer) localStorage.setItem("duelz-game-timer:v1", timer); } catch { /* none */ } }, s.timer ?? "");
    const page = await ctx.newPage();
    if (!(await openGame(page, origin, s.game))) { console.log(`could not open ${s.game}`); await ctx.close(); continue; }
    const m = await applyMock(page, { ...s, theme });
    await page.waitForTimeout(200);
    await page.screenshot({ path: join(out, `${s.id}-${w}x${h}-${theme}.png`), clip: { x: 0, y: 0, width: w, height: 130 } });
    report[`${s.id}@${w}x${h}@${theme}`] = m;
    await ctx.close();
  }
} finally {
  await browser.close();
  writeFileSync(join(out, ONLY.length ? `report-${ONLY.join("-")}.json` : "report.json"), JSON.stringify(report, null, 1));
}
console.log(`wrote ${Object.keys(report).length} mock-ups to ${out}`);
