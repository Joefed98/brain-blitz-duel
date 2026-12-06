/**
 * Review shots for stage 3 PR 10 (the final round's results held on the server): a six-round room on the safe-area
 * harness at 375×667 and 390×844, dark and light, fed exactly what the server's read policy now returns
 * (20261204130100_final_round_results_held.sql): in the last round's results screen ("result") the room's rows for
 * rounds 1–5 and only this player's own row for round 6 (everyone has finished: `submitted_round` 6, no score), so
 * "Scores are in" must read who finished from `submitted_round`. One contact sheet to screenshots/final-hold-dec-2026/
 * (or --out=<dir>).
 *
 *   bun scripts/shots/final-hold-shots.ts [--out=<dir>]
 */
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium, type Browser, type Page } from "playwright";

import { chromiumPath, puzzleFor } from "../arcade-viewport-lib";
import { DEVICE_INIT } from "../device-emulation";
import { startSafeAreaServer } from "../safe-area-server";

const args = process.argv.slice(2);
const OUT = args.find((a) => a.startsWith("--out="))?.slice(6) ?? "screenshots/final-hold-dec-2026";
const SIZES = [[375, 667], [390, 844]] as const;
const THEMES = ["dark", "light"] as const;
const NAMES = ["Me", "Ali", "Sam", "Kit"];
const ROOM = "d0000000-0000-4000-8000-000000000001";
const SCORES = [
  [104, 131, 92, 140],
  [120, 88, 133, 97],
  [76, 142, 118, 101],
  [139, 95, 87, 126],
  [111, 123, 140, 90],
  [128, 117, 136, 99],
];

const iso = (ms: number) => new Date(ms).toISOString();
function room(type: string, puzzle: unknown, phase: "result" | "winner_reveal") {
  const now = Date.now();
  const player = (slot: number) => ({
    id: `p${slot}`, duel_id: ROOM, player_slot: slot, display_name: NAMES[slot - 1], user_id: `u${slot}`, ready_round: 6,
    intro_ready_round: 6, muted_by_host: false, last_reaction_at: null, last_seen_at: iso(now + 600_000), status: "active", joined_at: iso(now - 600_000),
    submitted_round: 6,
  });
  const row = (slot: number, round: number) => ({
    id: `q${slot}-${round}`, duel_id: ROOM, player_slot: slot, round_number: round, answer: "", is_correct: true, ms_remaining: 15_000,
    reaction_avg_ms: null, correct_count: null, errors: null, extra: null, score: SCORES[round - 1]![slot - 1]!, submitted_at: iso(now - 120_000),
  });
  const results = [];
  for (let round = 1; round <= 6; round++)
    for (let slot = 1; slot <= 4; slot++)
      // The held last round: only this player's own row reaches the phone before the winner reveal.
      if (round < 6 || slot === 1 || phase === "winner_reveal") results.push(row(slot, round));
  return {
    duel: {
      id: ROOM, room_code: "SAFE", status: "in_progress", selected_categories: [], tournament_history: [], disbanded_at: null,
      host_user_id: "u1", max_players: 10, round_count: 6, round_order: Array(6).fill(type), no_maths: false,
      puzzles_public: Array(6).fill(puzzle), current_round: 6, phase, phase_started_at: iso(now - 1_500),
      round_started_at: iso(now - 90_000), next_duel_id: null, created_at: iso(now - 600_000),
    },
    players: [1, 2, 3, 4].map(player),
    results,
  };
}

async function shot(browser: Browser, origin: string, w: number, h: number, theme: string, phase: "result" | "winner_reveal"): Promise<Buffer> {
  const puzzle = puzzleFor("breaker");
  const context = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, reducedMotion: "reduce" });
  await context.addInitScript(DEVICE_INIT);
  if (theme === "light") await context.addInitScript(`try { localStorage.setItem("duelz-appearance:v1", "light"); } catch {} document.addEventListener("DOMContentLoaded", () => document.documentElement.setAttribute("data-theme", "light"));`);
  const page: Page = await context.newPage();
  await page.addInitScript(
    (r) => {
      (window as unknown as Record<string, unknown>)["__harness"] = { puzzles: r.puzzles, verdict: { isCorrect: true, score: 128 }, latencyMs: 50, submissions: [], verdictAt: null, room: r.room };
      try {
        localStorage.setItem("duelz_onboarding_seen", "1");
      } catch {
        /* the harness works without it */
      }
    },
    { puzzles: { breaker: puzzle }, room: room("breaker", puzzle, phase) },
  );
  await page.goto(`${origin}/safe-area.html?mode=room`, { timeout: 180_000 });
  await page.waitForTimeout(phase === "winner_reveal" ? 14_000 : 6000);
  const png = await page.screenshot();
  await context.close();
  return png;
}

async function sheet(frames: { label: string; png: Buffer }[], file: string): Promise<void> {
  const imgs = await Promise.all(frames.map((f) => loadImage(f.png)));
  const gap = 24;
  const label = 44;
  const scale = 0.5;
  const W = imgs.reduce((s, i) => s + i.width * scale + gap, gap);
  const H = Math.max(...imgs.map((i) => i.height * scale)) + label + gap;
  const c = createCanvas(Math.round(W), Math.round(H));
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#04060C";
  ctx.fillRect(0, 0, c.width, c.height);
  let x = gap;
  imgs.forEach((img, i) => {
    ctx.fillStyle = "#EEF2FF";
    ctx.font = "600 22px sans-serif";
    ctx.fillText(frames[i]!.label, x, 30);
    ctx.drawImage(img, x, label, img.width * scale, img.height * scale);
    x += img.width * scale + gap;
  });
  writeFileSync(file, c.toBuffer("image/jpeg", 88));
}

mkdirSync(OUT, { recursive: true });
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-final-hold-shots", buildId: "final-hold-shots" });
const browser = await chromium.launch({ executablePath: chromiumPath() });
try {
  for (const phase of ["result"] as const) {
    const frames: { label: string; png: Buffer }[] = [];
    for (const [w, h] of SIZES) for (const theme of THEMES) frames.push({ label: `${w}×${h} ${theme}`, png: await shot(browser, server.origin, w, h, theme, phase) });
    await sheet(frames, `${OUT}/final-round-${phase.replace("_", "-")}.jpg`);
    console.log(`  final-round-${phase}: ${frames.length} frames`);
  }
} finally {
  await browser.close();
  await server.close();
}
process.exit(0);
