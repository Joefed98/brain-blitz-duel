/**
 * Review shots for the room TV (stage 3, 4 Dec 2026; the look pass, 5 Dec 2026; src/lib/tv/): the /tv route on the
 * safe-area harness at 1920×1080 and 1280×720 (dark: the TV is a game screen) in each moment from the lobby to the
 * podium (the entry, the lobby, a round in play, its scores, the standings, the final round held, the winner reveal
 * with its names landed, and 16 players playing and in the standings), each view built by the server's own buildTvView
 * from a fixture room, the players' cards from stage 6's fixture arts (some players guests, one 16-character name);
 * and, with --phone, the phone side at 390×844, dark and light: the lobby's "⋯" menu with Show on a TV, then its sheet.
 * Contact sheets to screenshots/room-tv-dec-2026/ (or --out=<dir>).
 *
 *   bun scripts/shots/tv-shots.ts [--out=<dir>] [--phone]
 */
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium, type Browser } from "playwright";

import { buildTvView } from "../../src/lib/tv/tv.server";
import { chromiumPath, puzzleFor } from "../arcade-viewport-lib";
import { DEVICE_INIT } from "../device-emulation";
import { startSafeAreaServer } from "../safe-area-server";

const args = process.argv.slice(2);
const OUT = args.find((a) => a.startsWith("--out="))?.slice(6) ?? "screenshots/room-tv-dec-2026";
const ROOM = "d0000000-0000-4000-8000-000000000001";
const NAMES = ["Me", "Ali", "Sam", "Kit", "Jo", "Priya"];
const MORE = ["Rowan", "Tamsin", "Bilal", "Nkechi", "Oskar", "Freya", "Dev", "Bartholomew_Smit", "Lu", "Hana"];
const SIZES = [[1920, 1080], [1280, 720]] as const;
const PHONE = args.includes("--phone");
/** Stage 6's fixture cards (scripts/theme-screens.ts ROOM_IDENTITY_SCREENS), by seat slot; slots 6, 10, 15 and 16 are guests. */
const card = (colour: number, cardArt: string, frame: string, extra: Record<string, unknown> = {}) => ({
  card: { avatarId: "captain-joulz", colour, gem: null, cardArt, frame, nameColour: null, badges: [], title: "rookie", ...extra },
  playerNumber: 40 + colour,
  tier: null as string | null,
});
const CARDS: Record<string, unknown> = {
  "1": { ...card(7, "card-art.neon-skyline", "frame.gold", { nameColour: "name-colour.gold-leaf" }), tier: "volt" },
  "2": card(12, "card-art.neon-city", "frame.neon-circuit"),
  "3": { ...card(20, "card-art.sunset", "frame.bronze"), tier: "top500" },
  "4": { ...card(3, "card-art.galaxy", "frame.silver"), tier: "storm" },
  "5": card(25, "card-art.neon-pulse", "frame.obsidian"),
  "7": card(15, "card-art.aurora", "frame.diamond"),
  "8": card(9, "card-art.lava", "frame.gold"),
  "9": card(18, "card-art.joulz-navy", "frame.plain"),
  "11": card(28, "card-art.sunset", "frame.silver"),
  "12": card(5, "card-art.neon-city", "frame.bronze"),
  "13": card(22, "card-art.aurora", "frame.plain"),
  "14": card(30, "card-art.galaxy", "frame.gold"),
};
const TYPES = ["breaker", "hover", "rally", "tilt", "snake", "orbit"];
const SCORES = [
  [104, 131, 92, 140, 77, 118],
  [120, 88, 133, 97, 141, 102],
  [76, 142, 118, 101, 95, 130],
  [139, 95, 87, 126, 110, 99],
  [111, 123, 140, 90, 128, 84],
  [128, 117, 136, 99, 105, 121],
];
const NOW = Date.UTC(2026, 11, 4, 20, 15, 0);
const iso = (ms: number) => new Date(ms).toISOString();

function view(status: string, phase: string, round: number, finishedUpTo: (slot: number) => number, count = 6) {
  const names = count > 6 ? [...NAMES, ...MORE].slice(0, count) : NAMES;
  const players = names.map((name, i) => ({
    id: `p${i + 1}`, duel_id: ROOM, player_slot: i + 1, display_name: name, user_id: `u${i + 1}`, public_id: `x${i + 1}`, ready_round: round,
    intro_ready_round: round, muted_by_host: false, last_reaction_at: null, last_seen_at: iso(NOW), status: "active", joined_at: iso(NOW - 600_000),
    colour: (i * 3) % 32, icon: null, submitted_round: finishedUpTo(i + 1),
  }));
  const results = [];
  for (let r = 1; r <= 6; r++)
    for (let s = 1; s <= names.length; s++)
      if (r < round || (r === round && finishedUpTo(s) >= r)) results.push({ id: `q${s}-${r}`, duel_id: ROOM, player_slot: s, round_number: r, score: SCORES[r - 1]![(s - 1) % 6]! - Math.floor((s - 1) / 6) * 7, is_correct: true, ms_remaining: 9_000, extra: null, answer: "", submitted_at: iso(NOW) });
  const duel = {
    id: ROOM, room_code: "ZK4P", status, current_round: round, phase, phase_started_at: iso(NOW - 34_000), round_count: 6, disbanded_at: null,
    round_order: TYPES, puzzles_public: TYPES.map((t) => puzzleFor(t)), selected_categories: [],
  };
  return buildTvView(duel as never, players as never, results as never, NOW);
}

const MOMENTS: { name: string; view: unknown }[] = [
  { name: "entry", view: null },
  { name: "lobby", view: view("waiting", "starting", 0, () => 0) },
  { name: "round 3 playing", view: view("in_progress", "puzzle", 3, (s) => (s === 2 || s === 5 ? 3 : 2)) },
  { name: "round 3 results", view: view("in_progress", "result", 3, () => 3) },
  { name: "standings after round 3", view: view("in_progress", "standings", 3, () => 3) },
  { name: "final round held", view: view("in_progress", "result", 6, () => 6) },
  { name: "winner reveal", view: view("in_progress", "winner_reveal", 6, () => 6) },
  { name: "16 players lobby", view: view("waiting", "starting", 0, () => 0, 16) },
  { name: "16 players playing", view: view("in_progress", "puzzle", 4, (s) => (s % 3 === 0 ? 4 : 3), 16) },
  { name: "16 players standings", view: view("in_progress", "standings", 4, () => 4, 16) },
];

async function tvShot(browser: Browser, origin: string, moment: (typeof MOMENTS)[number], w: number, h: number): Promise<Buffer> {
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await context.addInitScript(DEVICE_INIT);
  const page = await context.newPage();
  await page.addInitScript(
    (v) => {
      const w = window as unknown as Record<string, unknown>;
      w["__harness"] = { puzzles: {}, verdict: { isCorrect: true, score: 0 }, latencyMs: 0, submissions: [], verdictAt: null, search: v ? { code: "K7MQ3X" } : {} };
      w["__harnessTv"] = v;
      w["__harnessNow"] = v ? (v as { serverNowMs: number }).serverNowMs : 0;
    },
    moment.view as never,
  );
  await page.addInitScript((c) => ((window as unknown as { __harnessTvCards?: unknown }).__harnessTvCards = c), CARDS as never);
  await page.goto(`${origin}/safe-area.html?mode=tv`, { timeout: 180_000 });
  await page.waitForSelector(moment.view ? "[data-tv-screen]" : "[data-tv-entry]", { timeout: 60_000 });
  // The winner reveal lands its names last (3.1 s); every other moment is still once drawn.
  await page.waitForTimeout(moment.name === "winner reveal" ? 4500 : 2000);
  const png = await page.screenshot();
  await context.close();
  return png;
}

async function phoneShots(browser: Browser, origin: string, theme: string): Promise<Buffer[]> {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, reducedMotion: "reduce" });
  await context.addInitScript(DEVICE_INIT);
  if (theme === "light") await context.addInitScript(`try { localStorage.setItem("duelz-appearance:v1", "light"); } catch {} document.addEventListener("DOMContentLoaded", () => document.documentElement.setAttribute("data-theme", "light"));`);
  const page = await context.newPage();
  const players = NAMES.slice(0, 4).map((name, i) => ({
    id: `p${i + 1}`, duel_id: ROOM, player_slot: i + 1, display_name: name, user_id: `u${i + 1}`, ready_round: 0, intro_ready_round: 0, muted_by_host: false,
    last_reaction_at: null, last_seen_at: iso(Date.now() + 600_000), status: "active", joined_at: iso(Date.now() - 60_000), colour: [0, 3, 6, 9][i], icon: null, submitted_round: 0,
  }));
  const room = {
    duel: {
      id: ROOM, room_code: "SAFE", status: "waiting", selected_categories: [], tournament_history: [], disbanded_at: null, host_user_id: "u1", max_players: 16,
      round_count: 6, round_order: [], no_maths: false, puzzles_public: [], current_round: 0, phase: "starting", phase_started_at: iso(Date.now()),
      round_started_at: null, next_duel_id: null, created_at: iso(Date.now() - 600_000),
    },
    players,
    results: [],
  };
  await page.addInitScript(
    (r) => {
      (window as unknown as Record<string, unknown>)["__harness"] = { puzzles: {}, verdict: { isCorrect: true, score: 0 }, latencyMs: 0, submissions: [], verdictAt: null, room: r };
      try {
        localStorage.setItem("duelz_onboarding_seen", "1");
      } catch {
        /* the harness works without it */
      }
    },
    room,
  );
  await page.goto(`${origin}/safe-area.html?mode=room`, { timeout: 180_000 });
  await page.waitForTimeout(5000);
  await page.getByRole("button", { name: /more|menu|room options/i }).first().click();
  await page.waitForTimeout(800);
  const menu = await page.screenshot();
  await page.getByText("Show on a TV", { exact: true }).click();
  await page.waitForSelector('[data-tv-sheet="code"]', { timeout: 20_000 });
  await page.waitForTimeout(1200);
  const sheet = await page.screenshot();
  await context.close();
  return [menu, sheet];
}

async function sheetOf(frames: { label: string; png: Buffer }[], file: string, scale: number, perRow: number): Promise<void> {
  const imgs = await Promise.all(frames.map((f) => loadImage(f.png)));
  const gap = 24;
  const label = 44;
  const cw = Math.max(...imgs.map((i) => i.width * scale));
  const ch = Math.max(...imgs.map((i) => i.height * scale));
  const rows = Math.ceil(imgs.length / perRow);
  const c = createCanvas(Math.round(gap + perRow * (cw + gap)), Math.round(gap + rows * (ch + label + gap)));
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#04060C";
  ctx.fillRect(0, 0, c.width, c.height);
  imgs.forEach((img, i) => {
    const x = gap + (i % perRow) * (cw + gap);
    const y = gap + Math.floor(i / perRow) * (ch + label + gap);
    ctx.fillStyle = "#EEF2FF";
    ctx.font = "600 22px sans-serif";
    ctx.fillText(frames[i]!.label, x, y + 28);
    ctx.drawImage(img, x, y + label, img.width * scale, img.height * scale);
  });
  writeFileSync(file, c.toBuffer("image/jpeg", 88));
}

async function jpeg(png: Buffer): Promise<Buffer> {
  const img = await loadImage(png);
  const c = createCanvas(img.width, img.height);
  c.getContext("2d").drawImage(img, 0, 0);
  return c.toBuffer("image/jpeg", 90);
}

mkdirSync(OUT, { recursive: true });
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-tv-shots", buildId: "tv-shots" });
const browser = await chromium.launch({ executablePath: chromiumPath() });
try {
  for (const [w, h] of SIZES) {
    const tv: { label: string; png: Buffer }[] = [];
    for (const m of MOMENTS) {
      const png = await tvShot(browser, server.origin, m, w, h);
      writeFileSync(`${OUT}/tv-${w}x${h}-${m.name.replace(/ /g, "-")}.jpg`, await jpeg(png));
      tv.push({ label: `${w}×${h} · ${m.name}`, png });
    }
    await sheetOf(tv, `${OUT}/tv-sheet-${w}x${h}.jpg`, w === 1920 ? 0.4 : 0.6, 2);
    console.log(`  ${w}×${h}: ${tv.length} TV frames`);
  }
  if (PHONE) {
    const phone: { label: string; png: Buffer }[] = [];
    for (const theme of ["dark", "light"]) {
      const [menu, sheet] = await phoneShots(browser, server.origin, theme);
      phone.push({ label: `390×844 ${theme} · lobby menu`, png: menu! }, { label: `390×844 ${theme} · the TV code`, png: sheet! });
    }
    await sheetOf(phone, `${OUT}/phone-390x844.jpg`, 0.5, 4);
    console.log(`  ${phone.length} phone frames`);
  }
} finally {
  await browser.close();
  await server.close();
}
process.exit(0);
