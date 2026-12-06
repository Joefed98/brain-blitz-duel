/**
 * Review shots for the TV as the show (5 Dec 2026; src/lib/tv/tvShow.ts, src/components/tv/TvScreen.tsx): the /tv
 * route on the safe-area harness at 1920×1080 in every room moment, each caught at a set time into its phase (the view
 * built by the server's own buildTvView from a fixture room on the real clock, then handed to the TV's poll), and, with
 * --clip, one round from its title to the standings as a video (the views changing as the room's phases would, every
 * hand-over a cross-fade). Frames and a contact sheet to screenshots/room-tv-show-dec-2026/ (or --out=<dir>).
 *
 *   bun scripts/shots/tv-show-shots.ts [--out=<dir>] [--clip] [--only=<name>]
 */
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { chromium, type Page } from "playwright";

import { buildTvView } from "../../src/lib/tv/tv.server";
import { chromiumPath, puzzleFor } from "../arcade-viewport-lib";
import { DEVICE_INIT } from "../device-emulation";
import { startSafeAreaServer } from "../safe-area-server";

const args = process.argv.slice(2);
const OUT = args.find((a) => a.startsWith("--out="))?.slice(6) ?? "screenshots/room-tv-show-dec-2026";
const ONLY = args.find((a) => a.startsWith("--only="))?.slice(7);
const CLIP = args.includes("--clip");
const ROOM = "d0000000-0000-4000-8000-000000000001";
const NAMES = ["Me", "Ali", "Sam", "Kit", "Jo", "Priya"];
const MORE = ["Rowan", "Tamsin", "Bilal", "Nkechi", "Oskar", "Freya", "Dev", "Bartholomew_Smit", "Lu", "Hana"];
const card = (colour: number, cardArt: string, frame: string, extra: Record<string, unknown> = {}) => ({
  card: { avatarId: "captain-joulz", colour, gem: null, cardArt, frame, nameColour: null, badges: [], title: "rookie", ...extra },
  playerNumber: 40 + colour,
  tier: null as string | null,
});
/** Stage 6's fixture cards by seat slot (as tv-shots.ts); slots 6, 10, 15 and 16 are guests. */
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
  [76, 183, 118, 101, 95, 130],
  [139, 95, 87, 126, 110, 99],
  [111, 123, 140, 90, 128, 84],
  [128, 117, 136, 99, 105, 121],
];
const iso = (ms: number) => new Date(ms).toISOString();
/** Round 3's winner (Ali, slot 2, 183) for the results' replay: a stored rally run at today's revision that scores 183. */
const RALLY = (JSON.parse(readFileSync("scripts/fixtures/replay-runs.json", "utf8")) as { runs: { type: string; puzzle: { rallyRev?: number }; answer: string; score: number | string }[] }).runs.find(
  (r) => r.type === "rally" && r.puzzle.rallyRev === 14 && Number(r.score) === 183,
)!;
const REPLAY = {
  round: 3,
  puzzle: RALLY.puzzle,
  winner: { slot: 2, name: "Ali", score: 183, isCorrect: true, answer: RALLY.answer, extra: null, reactionAvgMs: null, msRemaining: 0 },
  runnerUp: 130,
  answered: 6,
};

interface Spec {
  status: string;
  phase: string;
  round: number;
  finished?: (slot: number) => number;
  count?: number;
  /** ms into the phase the frame is caught at. */
  at: number;
}

/** The view at `startedAt`, built as the server builds it. */
function view(s: Spec, startedAt: number) {
  const count = s.count ?? 6;
  const names = [...NAMES, ...MORE].slice(0, count);
  const finished = s.finished ?? (() => s.round);
  const now = Date.now();
  const players = names.map((name, i) => ({
    id: `p${i + 1}`, duel_id: ROOM, player_slot: i + 1, display_name: name, user_id: `u${i + 1}`, public_id: `x${i + 1}`, ready_round: s.round,
    intro_ready_round: s.round, muted_by_host: false, last_reaction_at: null, last_seen_at: iso(now), status: "active", joined_at: iso(now - 600_000),
    colour: (i * 3) % 32, icon: null, submitted_round: finished(i + 1),
  }));
  const results = [];
  for (let r = 1; r <= 6; r++)
    for (let p = 1; p <= names.length; p++)
      if (r < s.round || (r === s.round && finished(p) >= r))
        results.push({ id: `q${p}-${r}`, duel_id: ROOM, player_slot: p, round_number: r, score: SCORES[r - 1]![(p - 1) % 6]! - Math.floor((p - 1) / 6) * 7, is_correct: true, ms_remaining: 9_000, extra: null, answer: "", submitted_at: iso(now) });
  const duel = {
    id: ROOM, room_code: "ZK4P", status: s.status, current_round: s.round, phase: s.phase, phase_started_at: iso(startedAt), round_count: 6, disbanded_at: null,
    round_order: TYPES, puzzles_public: TYPES.map((t) => puzzleFor(t)), selected_categories: [],
  };
  return buildTvView(duel as never, players as never, results as never, now);
}

const MOMENTS: { name: string; spec: Spec; show: string }[] = [
  { name: "lobby", show: "lobby", spec: { status: "waiting", phase: "starting", round: 0, finished: () => 0, at: 1500 } },
  { name: "prepare to duel", show: "prepare", spec: { status: "in_progress", phase: "starting", round: 1, finished: () => 0, at: 4200 } },
  { name: "prepare to duel, two players", show: "prepare", spec: { status: "in_progress", phase: "starting", round: 1, finished: () => 0, count: 2, at: 4200 } },
  { name: "round 3 title", show: "title", spec: { status: "in_progress", phase: "round_title", round: 3, finished: () => 2, at: 1400 } },
  { name: "round 3 intro", show: "intro", spec: { status: "in_progress", phase: "intro", round: 3, finished: () => 2, at: 8000 } },
  { name: "round 3 live", show: "live", spec: { status: "in_progress", phase: "puzzle", round: 3, finished: (p) => (p === 2 || p === 5 ? 3 : 2), at: 41_000 } },
  { name: "round 3 time's up", show: "reveal", spec: { status: "in_progress", phase: "reveal", round: 3, at: 1500 } },
  { name: "round 3 scores", show: "round", spec: { status: "in_progress", phase: "result", round: 3, at: 2600 } },
  { name: "round 3 scores, the winner’s replay", show: "round", spec: { status: "in_progress", phase: "result", round: 3, at: 4200 } },
  { name: "standings after round 3", show: "standings", spec: { status: "in_progress", phase: "standings", round: 3, at: 2600 } },
  { name: "final round title", show: "title", spec: { status: "in_progress", phase: "round_title", round: 6, finished: () => 5, at: 1400 } },
  { name: "final round scores are in", show: "held", spec: { status: "in_progress", phase: "result", round: 6, at: 1500 } },
  { name: "winner reveal, drumroll", show: "winner", spec: { status: "in_progress", phase: "winner_reveal", round: 6, at: 2200 } },
  { name: "winner reveal, names landed", show: "winner", spec: { status: "in_progress", phase: "winner_reveal", round: 6, at: 9200 } },
  { name: "podium", show: "podium", spec: { status: "finished", phase: "winner_reveal", round: 6, at: 1500 } },
  { name: "16 players standings", show: "standings", spec: { status: "in_progress", phase: "standings", round: 4, count: 16, at: 2600 } },
];

async function openTv(page: Page, origin: string): Promise<void> {
  await page.addInitScript((v) => {
    const w = window as unknown as Record<string, unknown>;
    w["__harness"] = { puzzles: {}, verdict: { isCorrect: true, score: 0 }, latencyMs: 0, submissions: [], verdictAt: null, search: { code: "K7MQ3X" } };
    w["__harnessTv"] = v;
  }, view({ status: "waiting", phase: "starting", round: 0, finished: () => 0, at: 0 }, Date.now()) as never);
  await page.addInitScript((c) => ((window as unknown as { __harnessTvCards?: unknown }).__harnessTvCards = c), CARDS as never);
  await page.addInitScript((r) => ((window as unknown as { __harnessTvReplay?: unknown }).__harnessTvReplay = r), REPLAY as never);
  // The room's live channel stood in: every seat sends its live run score each 400 ms, as the race feed does (the TV
  // shows only the players still playing). Never in a production build (checkOverride).
  await page.addInitScript(() => {
    const base = [38, 52, 61, 47, 29, 55, 44, 33, 58, 40, 36, 50, 31, 42, 48, 27];
    const rate = [1.6, 2.1, 1.2, 1.9, 2.4, 1.4, 1.8, 2.0, 1.1, 1.7, 1.5, 1.3, 2.2, 1.6, 1.0, 1.9];
    (window as unknown as Record<string, unknown>)["__DUELZ_LIVE_OPENER__"] = {
      open(topic: string) {
        let cb: ((m: { payload?: unknown }) => void) | null = null;
        let timer = 0;
        const from = Date.now();
        const ch = {
          on(_t: string, _f: unknown, fn: (m: { payload?: unknown }) => void) {
            cb = fn;
            return ch;
          },
          subscribe(done?: (s: string) => void) {
            done?.("SUBSCRIBED");
            if (!topic.startsWith("room-live-")) return;
            timer = window.setInterval(() => {
              const s = (Date.now() - from) / 1000 + 40;
              for (let k = 1; k <= 16; k++) cb?.({ payload: { k: String(k), t: Date.now(), sc: Math.min(200, Math.round(base[k - 1]! + s * rate[k - 1]!)) } });
            }, 400);
          },
          send: async () => "ok",
          stop: () => window.clearInterval(timer),
        };
        return ch;
      },
      close(ch: { stop(): void }) {
        ch.stop();
      },
    };
  });
  await page.goto(`${origin}/safe-area.html?mode=tv`, { timeout: 180_000 });
  await page.waitForSelector("[data-tv-screen]", { timeout: 60_000 });
}

/** Hands the TV's poll a view whose phase started `at` ms before it shows, then waits for the moment and its time. */
async function show(page: Page, spec: Spec, moment: string, at = spec.at): Promise<void> {
  // The poll comes every 2 s: the phase starts as the TV will first see it, give or take.
  const startedAt = Date.now() - at + 1000;
  await page.evaluate((v) => ((window as unknown as { __harnessTv?: unknown }).__harnessTv = v), view(spec, startedAt) as never);
  await page.waitForSelector(`[data-tv-show="${moment}"]`, { timeout: 15_000 });
  const wait = startedAt + at - Date.now();
  if (wait > 0) await page.waitForTimeout(wait);
  // The hand-over's fade has finished.
  await page.waitForTimeout(700);
}

async function sheetOf(frames: { label: string; png: Buffer }[], file: string): Promise<void> {
  const imgs = await Promise.all(frames.map((f) => loadImage(f.png)));
  const scale = 0.33;
  const gap = 20;
  const label = 38;
  const cw = 1920 * scale;
  const ch = 1080 * scale;
  const perRow = 3;
  const rows = Math.ceil(imgs.length / perRow);
  const c = createCanvas(Math.round(gap + perRow * (cw + gap)), Math.round(gap + rows * (ch + label + gap)));
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#04060C";
  ctx.fillRect(0, 0, c.width, c.height);
  imgs.forEach((img, i) => {
    const x = gap + (i % perRow) * (cw + gap);
    const y = gap + Math.floor(i / perRow) * (ch + label + gap);
    ctx.fillStyle = "#EEF2FF";
    ctx.font = "600 20px sans-serif";
    ctx.fillText(frames[i]!.label, x, y + 26);
    ctx.drawImage(img, x, y + label, cw, ch);
  });
  writeFileSync(file, c.toBuffer("image/jpeg", 86));
}

async function jpeg(png: Buffer): Promise<Buffer> {
  const img = await loadImage(png);
  const c = createCanvas(img.width, img.height);
  c.getContext("2d").drawImage(img, 0, 0);
  return c.toBuffer("image/jpeg", 88);
}

mkdirSync(OUT, { recursive: true });
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-tv-shots", buildId: "tv-shots" });
const browser = await chromium.launch({ executablePath: chromiumPath() });
try {
  const frames: { label: string; png: Buffer }[] = [];
  for (const m of MOMENTS.filter((x) => !ONLY || x.name.includes(ONLY))) {
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    await context.addInitScript(DEVICE_INIT);
    const page = await context.newPage();
    await openTv(page, server.origin);
    if (m.show !== "lobby") await show(page, m.spec, m.show);
    else await page.waitForTimeout(m.spec.at);
    const png = await page.screenshot();
    writeFileSync(`${OUT}/tv-show-1920x1080-${m.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.jpg`, await jpeg(png));
    frames.push({ label: m.name, png });
    await context.close();
  }
  if (!ONLY) await sheetOf(frames, `${OUT}/tv-show-sheet.jpg`);
  console.log(`  ${frames.length} TV frames at 1920×1080`);

  if (CLIP) {
    // One round from its title to the standings, the views changing as the room's phases would.
    // Recorded as a screencast (Chromium's own frames with their times; Playwright's video needs a download this
    // environment doesn't have), then encoded by the system's ffmpeg.
    const frameDir = `${OUT}/.frames`;
    rmSync(frameDir, { recursive: true, force: true });
    mkdirSync(frameDir, { recursive: true });
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    await context.addInitScript(DEVICE_INIT);
    const page = await context.newPage();
    await openTv(page, server.origin);
    await page.waitForTimeout(1500);
    const cdp = await context.newCDPSession(page);
    const shots: { file: string; t: number }[] = [];
    cdp.on("Page.screencastFrame", (f: { data: string; sessionId: number; metadata: { timestamp?: number } }) => {
      const file = `${frameDir}/f${String(shots.length).padStart(5, "0")}.jpg`;
      writeFileSync(file, Buffer.from(f.data, "base64"));
      shots.push({ file, t: f.metadata.timestamp ?? Date.now() / 1000 });
      void cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => undefined);
    });
    await cdp.send("Page.startScreencast", { format: "jpeg", quality: 82, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
    const finishedAfter = (k: number) => (p: number) => (p <= k ? 3 : 2);
    await show(page, { status: "in_progress", phase: "round_title", round: 3, finished: () => 2, at: 0 }, "title", 0);
    await page.waitForTimeout(2200);
    await show(page, { status: "in_progress", phase: "intro", round: 3, finished: () => 2, at: 27_000 }, "intro", 27_000);
    await page.waitForTimeout(3000);
    for (let k = 0; k <= 6; k += 2) {
      await page.evaluate((v) => ((window as unknown as { __harnessTv?: unknown }).__harnessTv = v), view({ status: "in_progress", phase: "puzzle", round: 3, finished: finishedAfter(k), at: 0 }, Date.now() - 50_000 - k * 1500) as never);
      await page.waitForTimeout(2200);
    }
    await show(page, { status: "in_progress", phase: "reveal", round: 3, at: 0 }, "reveal", 0);
    await page.waitForTimeout(2200);
    await show(page, { status: "in_progress", phase: "result", round: 3, at: 0 }, "round", 0);
    await page.waitForTimeout(8000);
    await show(page, { status: "in_progress", phase: "standings", round: 3, at: 0 }, "standings", 0);
    await page.waitForTimeout(4500);
    await cdp.send("Page.stopScreencast");
    await context.close();
    // Each frame held until the next one's time (the concat demuxer), then 30 fps.
    const list = shots.map((s, i) => `file '${s.file.split("/").pop()}'\nduration ${Math.max(0.001, ((shots[i + 1]?.t ?? s.t + 0.5) - s.t)).toFixed(3)}`).join("\n");
    writeFileSync(`${frameDir}/list.txt`, `${list}\nfile '${shots.at(-1)!.file.split("/").pop()}'\n`);
    const mp4 = `${OUT}/tv-show-round-clip.mp4`;
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", `${frameDir}/list.txt`, "-vf", "scale=1280:-2,fps=30", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "28", "-preset", "slow", "-movflags", "+faststart", mp4]);
    rmSync(frameDir, { recursive: true, force: true });
    console.log(`  clip: ${mp4}`);
  }
} finally {
  await browser.close();
  await server.close();
}
process.exit(0);
