/**
 * Review shots for stage 3 PR 5 (live standings after finishing, chat held): a room's live round on the safe-area harness
 * after this device's answer is stored, at 375×667 and 390×844, dark and light (game screens stay dark in the light theme,
 * DESIGN.md §2): Breaker with five players (two finished, three still playing with live scores), the same with the chat
 * sheet open, and Box Six (a puzzle round: no live scores). The live scores are put into the page's live-seats store (the
 * race feed's readings, liveSeats.ts), since the harness opens no live channel. One contact sheet each to
 * screenshots/live-standings-dec-2026/ (or --out=<dir>).
 *
 *   bun scripts/shots/live-standings-shots.ts [--out=<dir>] [--only=breaker,breaker-chat,box-six,breaker-reactions]
 */
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium, type Browser, type Page } from "playwright";

import { chromiumPath, puzzleFor } from "../arcade-viewport-lib";
import { DEVICE_INIT } from "../device-emulation";
import { startSafeAreaServer } from "../safe-area-server";

const args = process.argv.slice(2);
const OUT = args.find((a) => a.startsWith("--out="))?.slice(6) ?? "screenshots/live-standings-dec-2026";
const SIZES = [[375, 667], [390, 844]] as const;
const THEMES = ["dark", "light"] as const;
const NAMES = ["Me", "Ali", "Sam", "Kit", "Jo"];
// The room's player cards by seat (window.__harnessRoomCards): four accounts on their card bands, Jo a guest on the plain chip.
const card = (colour: number, cardArt: string, frame: string) => ({ avatarId: "captain-joulz", colour, gem: null, cardArt, frame, nameColour: null, badges: [], title: "rookie" });
const ROOM_CARDS = {
  cards: {
    p1: { card: card(7, "card-art.neon-skyline", "frame.gold"), playerNumber: 42, tier: "volt" },
    p2: { card: card(12, "card-art.neon-city", "frame.neon-circuit"), playerNumber: 44, tier: null },
    p3: { card: card(20, "card-art.sunset", "frame.bronze"), playerNumber: 45, tier: "surge" },
    p4: { card: card(3, "card-art.galaxy", "frame.silver"), playerNumber: 51, tier: "spark" },
  },
  hiddenOutside: [],
};

const iso = (ms: number) => new Date(ms).toISOString();
function room(type: string, puzzle: unknown) {
  const now = Date.now();
  const player = (slot: number) => ({
    id: `p${slot}`, duel_id: "d0000000-0000-4000-8000-000000000001", player_slot: slot, display_name: NAMES[slot - 1], user_id: `u${slot}`, ready_round: 2,
    intro_ready_round: 2, muted_by_host: false, last_reaction_at: null, last_seen_at: iso(now), status: "active", joined_at: iso(now - 60_000),
    // Me and Ali have finished round 2; Sam, Kit and Jo still play.
    submitted_round: slot <= 2 ? 2 : 1,
  });
  return {
    duel: {
      id: "d0000000-0000-4000-8000-000000000001", room_code: "SAFE", status: "in_progress", selected_categories: [], tournament_history: [], disbanded_at: null,
      host_user_id: "u1", max_players: 10, round_count: 6, round_order: Array(6).fill(type), no_maths: false,
      puzzles_public: Array(6).fill(puzzle), current_round: 2, phase: "puzzle", phase_started_at: iso(now - 30_000),
      round_started_at: iso(now - 30_000), next_duel_id: null, created_at: iso(now - 60_000),
    },
    players: [1, 2, 3, 4, 5].map(player),
    // Round 1's stored scores, so the header shows a real room total (it counts rounds up to the last one fully over).
    results: [
      ...[104, 131, 92, 140, 77].map((score, i) => ({ id: `q${i + 1}`, duel_id: "d0000000-0000-4000-8000-000000000001", player_slot: i + 1, round_number: 1, answer: "", is_correct: true, ms_remaining: 15_000, reaction_avg_ms: null, correct_count: null, errors: null, extra: null, score, submitted_at: iso(now - 120_000) })),
      { id: "r1", duel_id: "d0000000-0000-4000-8000-000000000001", player_slot: 1, round_number: 2, answer: "", is_correct: true, ms_remaining: 20_000, reaction_avg_ms: null, correct_count: null, errors: null, extra: null, score: 118, submitted_at: iso(now - 2_000) },
    ],
  };
}

const MESSAGES = [
  { id: "m1", duel_id: "d0000000-0000-4000-8000-000000000001", sender_user_id: "u2", sender_name: "Ali", text: "That last ball was so close", created_at: iso(Date.now() - 9_000) },
  { id: "m2", duel_id: "d0000000-0000-4000-8000-000000000001", sender_user_id: "u1", sender_name: "Me", text: "Sam’s catching up", created_at: iso(Date.now() - 6_000) },
];

async function shot(browser: Browser, origin: string, type: string, w: number, h: number, theme: string, chat: boolean, reactions = false): Promise<Buffer> {
  const puzzle = puzzleFor(type);
  const context = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  await context.addInitScript(DEVICE_INIT);
  if (theme === "light") await context.addInitScript(`try { localStorage.setItem("duelz-appearance:v1", "light"); } catch {} document.addEventListener("DOMContentLoaded", () => document.documentElement.setAttribute("data-theme", "light"));`);
  const page: Page = await context.newPage();
  await page.addInitScript(
    (r) => {
      (window as unknown as Record<string, unknown>)["__harness"] = { puzzles: r.puzzles, verdict: { isCorrect: true, score: 118 }, latencyMs: 50, submissions: [], verdictAt: null, room: r.room };
      // The harness's chat: the sheet drawn open with messages (scripts/safe-area-harness.tsx).
      if (r.messages.length) Object.assign(window, { __harnessChatMessages: r.messages, __harnessChatOpen: true });
      Object.assign(window, { __harnessRoomCards: r.cards });
      try {
        localStorage.setItem("duelz_onboarding_seen", "1");
      } catch {
        /* the harness works without it */
      }
    },
    { puzzles: { [type]: puzzle }, room: room(type, puzzle), messages: chat ? MESSAGES : [], cards: ROOM_CARDS },
  );
  await page.goto(`${origin}/safe-area.html?mode=room`, { timeout: 180_000 });
  await page.waitForSelector("[data-live-standings]", { timeout: 120_000 });
  // The three players still playing, with live scores where the round has them (an arcade round): kept in the store over the
  // race feed's own (empty, with no channel) readings.
  if (type === "breaker")
    await page.evaluate(async () => {
      const store = (await import(/* @vite-ignore */ "/src/lib/live/liveSeats.ts")) as {
        setLiveSeats: (s: unknown) => void;
        subscribeLiveSeats: (fn: () => void) => () => void;
      };
      const mine = { readings: [{ key: "3", sc: 104 }, { key: "4", sc: 87 }, { key: "5", sc: 62 }], hidden: false };
      store.subscribeLiveSeats(() => store.setLiveSeats(mine));
      store.setLiveSeats(mine);
    });
  if (chat) await page.waitForSelector("[data-chat-held-note]", { timeout: 20_000 });
  // Stage 3 PR 6: two reactions caught mid-rise from Ali's and Sam's rows, and the line a player sees as they finish. The
  // harness opens no Realtime channel and stubs the server, so they are drawn here with the components' own markup and
  // classes (ReactionFloat.tsx, LiveStandings.tsx), each frozen part-way through its rise.
  if (reactions)
    await page.evaluate(() => {
      const layer = document.querySelector("[data-reaction-floats]");
      const title = document.querySelector(".live-standings-title");
      if (title && !document.querySelector("[data-live-reactions-line]")) {
        const line = document.createElement("p");
        line.setAttribute("data-live-reactions-line", "");
        line.className = "live-standings-note";
        line.textContent = "3 reactions while you played";
        title.before(line);
      }
      for (const [slot, emoji, name, at] of [["2", "🔥", "Ali", 300], ["1", "😂", "You", 230]] as const) {
        const row = document.querySelector<HTMLElement>(`[data-live-slot="${slot}"]`);
        const list = row?.parentElement;
        if (!layer || !row || !list) continue;
        const top = list.offsetTop + row.offsetTop - list.scrollTop + row.offsetHeight / 2;
        const float = document.createElement("span");
        float.className = "live-reaction-float";
        float.setAttribute("data-reaction-float", emoji);
        float.style.cssText = `top:${top}px;--live-reaction-rise:${top}px;animation-delay:-${at}ms;animation-play-state:paused`;
        float.innerHTML = `<span class="live-reaction-emoji" style="font-size:21px">${emoji}</span><span class="live-reaction-name">${name}</span>`;
        layer.append(float);
      }
    });
  await page.waitForTimeout(900);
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
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-live-standings-shots", buildId: "live-standings-shots" });
const browser = await chromium.launch({ executablePath: chromiumPath() });
try {
  const only = args.find((a) => a.startsWith("--only="))?.slice(7).split(",");
  for (const [name, type, chat, reactions] of [["breaker", "breaker", false, false], ["breaker-chat", "breaker", true, false], ["box-six", "sudoku", false, false], ["breaker-reactions", "breaker", false, true]] as const) {
    if (only && !only.includes(name)) continue;
    const frames: { label: string; png: Buffer }[] = [];
    for (const [w, h] of SIZES) for (const theme of THEMES) frames.push({ label: `${w}×${h} ${theme}`, png: await shot(browser, server.origin, type, w, h, theme, chat, reactions) });
    await sheet(frames, `${OUT}/${name}.jpg`);
    console.log(`  ${name}: ${frames.length} frames`);
  }
} finally {
  await browser.close();
  await server.close();
}
process.exit(0);
