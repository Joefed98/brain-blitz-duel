/**
 * Review shots for stage 3 PR 4 (course ghosts): each course game in a room's live round on the safe-area harness, at 375×667
 * and 390×844, dark and light (game screens stay dark in the light theme, DESIGN.md §2; the header follows it), with two
 * live ghosts (Jo and Sam) placed near the player through the live ghost store; then a recorded run's "Ghost" in a few games.
 * Writes one contact sheet a game to screenshots/live-ghosts-dec-2026/ (or --out=<dir>).
 *
 *   bun scripts/shots/ghost-shots.ts [game ids…] [--out=<dir>]
 */
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium, type Browser, type Page } from "playwright";

import { freezeClock } from "../browser-load";
import { chromiumPath, puzzleFor } from "../arcade-viewport-lib";
import { DEVICE_INIT } from "../device-emulation";
import { startSafeAreaServer } from "../safe-area-server";

const args = process.argv.slice(2);
const OUT = args.find((a) => a.startsWith("--out="))?.slice(6) ?? "screenshots/live-ghosts-dec-2026";
const named = args.filter((a) => !a.startsWith("--"));
const GAMES = (named.length ? named : ["flip", "swing", "ricochet", "orbit", "cross", "hover", "racing"]) as string[];
const SIZES = [[375, 667], [390, 844]] as const;
const THEMES = ["dark", "light"] as const;
const FP = 256;

const iso = (ms: number) => new Date(ms).toISOString();
function room(type: string, puzzle: unknown) {
  const now = Date.now();
  const names = ["Me", "Jo", "Sam"];
  const player = (slot: number) => ({
    id: `p${slot}`, duel_id: "d", player_slot: slot, display_name: names[slot - 1], user_id: `u${slot}`, ready_round: 2,
    intro_ready_round: 2, muted_by_host: false, last_reaction_at: null, last_seen_at: iso(now), status: "active", joined_at: iso(now - 60_000),
  });
  return {
    duel: {
      id: "d", room_code: "SAFE", status: "in_progress", selected_categories: [], tournament_history: [], disbanded_at: null,
      host_user_id: "u1", max_players: 10, round_count: 6, round_order: Array(6).fill(type), no_maths: false,
      puzzles_public: Array(6).fill(puzzle), current_round: 2, phase: "intro", phase_started_at: iso(now + 500),
      round_started_at: iso(now + 500), next_duel_id: null, created_at: iso(now - 60_000),
    },
    players: [player(1), player(2), player(3)],
    results: [],
  };
}

/** Two live ghosts near the player (offset per game from its own reading), or one recorded. */
function ghostsFor(type: string, me: { gx: number; gy: number }, recorded: boolean) {
  const at = (dx: number, dy: number) => ({ gx: me.gx + dx, gy: me.gy + dy });
  const offsets: Record<string, [[number, number], [number, number]]> = {
    flip: [[70 * FP, 0], [-35 * FP, 0]],
    swing: [[60 * FP, -40 * FP], [-45 * FP, 20 * FP]],
    ricochet: [[0, 90 * FP], [0, 170 * FP]],
    orbit: [[-80, -60], [-55, 40]].map(([x, y]) => [x * FP, y * FP]) as [[number, number], [number, number]],
    cross: [[52, 0], [-104, 0]],
    hover: [[0, -70 * FP], [-40 * FP, -30 * FP]],
    racing: [[3 * 4_096, 500], [5 * 4_096, -600]],
  };
  const [a, b] = offsets[type]!;
  if (type === "ricochet") {
    // Moon Climb's walls: the ghosts climb the other wall, above.
    const other = 390 - me.gx;
    return recorded ? [{ ...at(0, 0), gx: other, gy: me.gy + 120 * FP }] : [{ gx: other, gy: me.gy + a[1] }, { gx: me.gx, gy: me.gy + b[1] }];
  }
  return recorded ? [at(a[0], a[1])] : [at(a[0], a[1]), at(b[0], b[1])];
}

async function shot(browser: Browser, origin: string, type: string, w: number, h: number, theme: string, recorded: boolean): Promise<Buffer> {
  const puzzle = puzzleFor(type);
  const context = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  await context.addInitScript(DEVICE_INIT);
  if (theme === "light") await context.addInitScript(`try { localStorage.setItem("duelz-appearance:v1", "light"); } catch {} document.addEventListener("DOMContentLoaded", () => document.documentElement.setAttribute("data-theme", "light"));`);
  const page: Page = await context.newPage();
  await page.addInitScript(
    (r) => {
      (window as unknown as Record<string, unknown>)["__harness"] = { puzzles: r.puzzles, verdict: { isCorrect: false, score: 40 }, latencyMs: 50, submissions: [], verdictAt: null, room: r.room };
      try {
        localStorage.setItem("duelz_onboarding_seen", "1");
      } catch {
        /* the harness works without it */
      }
    },
    { puzzles: { [type]: puzzle }, room: room(type, puzzle) },
  );
  await page.clock.install();
  await page.goto(`${origin}/safe-area.html?mode=room`, { timeout: 180_000 });
  await page.waitForSelector(".round-intro", { timeout: 120_000 });
  await page.evaluate(() =>
    (window as unknown as { __harness: { update: (f: (r: { duel: Record<string, unknown> }) => void) => void } }).__harness.update((r) => {
      const at = new Date(Date.now() + 300).toISOString();
      r.duel["phase"] = "puzzle";
      r.duel["phase_started_at"] = at;
      r.duel["round_started_at"] = at;
    }),
  );
  await page.waitForSelector("[data-arcade-play] [data-game-stage]", { timeout: 60_000 });
  await page.waitForTimeout(400);
  // Freeze the round, ask the stage for its own position (the live feed's reading, liveGhost.ts), then place the ghosts
  // relative to where the player really is.
  await freezeClock(page);
  await page.evaluate(async () => {
    const own = (await import(/* @vite-ignore */ "/src/lib/live/liveGhost.ts")) as { wantLiveGhost: () => () => void };
    own.wantLiveGhost();
  });
  await page.clock.runFor(600);
  const read = () =>
    page.evaluate(async () => {
      const own = (await import(/* @vite-ignore */ "/src/lib/live/liveGhost.ts")) as { readLiveGhost: () => { gx: number; gy: number } | null };
      return own.readLiveGhost();
    });
  // Step a frame at a time until a fresh reading lands, so the ghosts sit where they are meant to on the frame drawn.
  let me = await read();
  for (let i = 0; i < 40; i++) {
    await page.clock.runFor(16);
    const next = await read();
    if (next && (!me || next.gx !== me.gx || next.gy !== me.gy)) {
      me = next;
      break;
    }
  }
  // Apex keeps its own live channel (raceGhosts.ts, unchanged here) and publishes no reading; its car waits on the grid
  // through the start lights, at the course's start.
  if (!me && type === "racing") me = { gx: 0, gy: 0 };
  if (!me) throw new Error(`${type}: the stage published no position`);
  const ghosts = ghostsFor(type, me, recorded);
  await page.evaluate(
    async ({ ghosts, recorded }) => {
      const store = (await import(/* @vite-ignore */ "/src/lib/live/ghosts.ts")) as {
        setLiveGhostSource: (f: unknown) => void;
        setRecordedGhostSource: (f: unknown) => void;
      };
      const names = ["Jo", "Sam"];
      const colours = ["#4FA3FF", "#FF7A59"];
      if (recorded) {
        store.setLiveGhostSource(null);
        store.setRecordedGhostSource(() => ({ key: "ghost", name: "Ghost", colour: "", recorded: true, ...ghosts[0] }));
      } else {
        store.setRecordedGhostSource(null);
        store.setLiveGhostSource(() => ghosts.map((g, i) => ({ key: String(i + 2), name: names[i], colour: colours[i], recorded: false, ...g })));
      }
    },
    { ghosts, recorded },
  );
  // Apex merges its recorded ghost into its own list every 150 ms; its car waits on the grid, so a longer step is harmless.
  await page.clock.runFor(type === "racing" ? 200 : 16);
  await page.waitForTimeout(250);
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
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-ghost-shots", buildId: "ghost-shots" });
const browser = await chromium.launch({ executablePath: chromiumPath() });
try {
  await shot(browser, server.origin, GAMES[0]!, 390, 844, "dark", false).catch(() => null);
  for (const type of GAMES) {
    const frames: { label: string; png: Buffer }[] = [];
    // Apex: only its recorded ghost is new in this PR.
    if (type === "racing") for (const [w, h] of SIZES) for (const theme of THEMES) frames.push({ label: `recorded, ${w}×${h} ${theme}`, png: await shot(browser, server.origin, type, w, h, theme, true) });
    else {
      for (const [w, h] of SIZES) for (const theme of THEMES) frames.push({ label: `${w}×${h} ${theme}`, png: await shot(browser, server.origin, type, w, h, theme, false) });
      for (const theme of THEMES) frames.push({ label: `recorded, 390×844 ${theme}`, png: await shot(browser, server.origin, type, 390, 844, theme, true) });
    }
    await sheet(frames, `${OUT}/${type}.jpg`);
    console.log(`  ${type}: ${frames.length} frames`);
  }
} finally {
  await browser.close();
  await server.close();
}
process.exit(0);
