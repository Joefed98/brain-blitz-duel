/**
 * The header line, every state (stage 2a, 30 Nov 2026; a design tool). Opens each live round on a running dev server, rewrites the header
 * with header-mock-lib.ts, and takes the header and the top of the world at 375×667 and 390×844, dark and light, with every measurement.
 *
 *   bun scripts/shots/header-line-mockups.ts --url=<origin> [--out=<dir>] [--only=01,02] [--layout=A|B] [--height=52] [--size=375x667]
 *
 * Shots are written as WebP (quality 80; Playwright takes a PNG, ffmpeg converts it), as the other review shots are.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { chromium } from "playwright";

import { applyMock, openGame, type MockCfg } from "./header-mock-lib";

const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split("=")[1];
const origin = (arg("url") ?? "").replace(/\/$/, "");
const out = arg("out") ?? "docs/design/header-line-mockups/shots";
const ONLY = (arg("only") ?? "").split(",").filter(Boolean);
mkdirSync(out, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), "header-mock-"));
function toWebp(png: string, webp: string): void {
  const r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-i", png, "-c:v", "libwebp", "-quality", "80", webp]);
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${r.stderr?.toString()}`);
  rmSync(png);
}

type S = { id: string; title: string } & Omit<MockCfg, "theme" | "layout" | "height">;
const STATES: S[] = [
  { id: "01-room-arcade-6", title: "Room arcade round, 6 players (Apex)", game: "racing", kind: "room-arcade", players: 6, me: 2 },
  { id: "02-room-arcade-2", title: "Room arcade round, 2 players (Breaker)", game: "breaker", kind: "room-arcade", players: 2, me: 1 },
  { id: "03-room-arcade-16", title: "Room arcade round, 16 players (Apex)", game: "racing", kind: "room-arcade", players: 16, me: 9 },
  { id: "04-room-arcade-long", title: "Room arcade round, a long name (Rainbow Bridge)", game: "inkbridge", kind: "room-arcade", players: 6, me: 3 },
  { id: "05-room-puzzle", title: "Room puzzle round (Box Six): label, timer, place", game: "sudoku", kind: "room-puzzle" },
  { id: "06-room-puzzle-long", title: "Room puzzle round, a long name (Don't Break the Chain)", game: "chain", kind: "room-puzzle" },
  { id: "07-practice-arcade", title: "Practice, arcade (Apex): the best as a cyan tick", game: "racing", kind: "practice-arcade", best: 132 },
  { id: "08-practice-arcade-new", title: "Practice, arcade, no best yet", game: "racing", kind: "practice-arcade", best: null },
  { id: "09-practice-puzzle", title: "Practice, puzzle (Box Six): quiet Best 132", game: "sudoku", kind: "practice-puzzle", best: 132 },
  { id: "10-practice-puzzle-new", title: "Practice, puzzle, no best yet", game: "sudoku", kind: "practice-puzzle", best: null },
  { id: "11-daily-arcade", title: "The Daily, arcade", game: "breaker", kind: "daily-arcade" },
  { id: "12-daily-puzzle", title: "The Daily, puzzle", game: "sudoku", kind: "daily-puzzle" },
  { id: "13-overcharge", title: "Overcharge active (room arcade, Breaker)", game: "breaker", kind: "room-arcade", players: 6, me: 2, overcharge: true },
  { id: "14-final", title: "Final round (Apex): your own dot", game: "racing", kind: "room-arcade", players: 6, me: 2, final: true },
  { id: "15-final-score", title: "Final round, a score game (Breaker): your own dot", game: "breaker", kind: "room-arcade", players: 6, me: 2, final: true },
  { id: "16-final-overcharge", title: "Final round with Overcharge (Apex)", game: "racing", kind: "room-arcade", players: 6, me: 2, final: true, overcharge: true },
  { id: "17-timer-ring", title: "Ring timer look, 28 px (room arcade)", game: "racing", kind: "room-arcade", players: 6, me: 2, timer: "ring" },
  { id: "18-timer-chip", title: "Chip timer look, 44 × 8 px (room arcade)", game: "racing", kind: "room-arcade", players: 6, me: 2, timer: "chip" },
];
const LAYOUT = (arg("layout") ?? "A") as "A" | "B";
const HEIGHT = Number(arg("height") ?? 50);
const ONLY_SIZE = arg("size");
const SIZES: [number, number][] = ([[375, 667], [390, 844]] as [number, number][]).filter(([w, h]) => !ONLY_SIZE || ONLY_SIZE === `${w}x${h}`);

const browser = await chromium.launch({ executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium", args: ["--no-sandbox"] });
const report: Record<string, unknown> = {};
try {
  for (const [w, h] of SIZES) for (const theme of ["dark", "light"] as const) for (const s of STATES.filter((x) => !ONLY.length || ONLY.some((o) => x.id.startsWith(o)))) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await ctx.addInitScript((timer) => { try { localStorage.setItem("duelz-terms:v1", "{}"); if (timer) localStorage.setItem("duelz-game-timer:v1", timer); } catch { /* none */ } }, s.timer ?? "");
    const page = await ctx.newPage();
    if (!(await openGame(page, origin, s.game))) { console.log(`could not open ${s.game}`); await ctx.close(); continue; }
    const m = await applyMock(page, { ...s, theme, layout: LAYOUT, height: HEIGHT });
    await page.waitForTimeout(200);
    const shot = join(tmp, `${LAYOUT}-${s.id}-${w}x${h}-${theme}.png`);
    await page.screenshot({ path: shot, clip: { x: 0, y: 0, width: w, height: LAYOUT === "B" ? 120 : 130 } });
    toWebp(shot, join(out, `${LAYOUT}-${s.id}-${w}x${h}-${theme}.webp`));
    report[`${LAYOUT}:${s.id}@${w}x${h}@${theme}`] = m;
    await ctx.close();
  }
} finally {
  await browser.close();
  writeFileSync(join(out, `report-${LAYOUT}-${ONLY_SIZE ?? "all"}.json`), JSON.stringify(report, null, 1));
}
console.log(`wrote ${Object.keys(report).length} mock-ups to ${out}`);
