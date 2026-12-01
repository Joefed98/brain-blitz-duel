/**
 * The header build's shots (stage 2a, 30 Nov 2026): the live round's real header (src/components/frame/*, GameLayout) in each of the 18
 * states, drawn through the room harness (scripts/safe-area-server.ts: the app's real CSS and components, only the network stubbed) at 375×667
 * and 390×844, dark and light, with the header's measurements. WebP (quality 80; Playwright takes a PNG, ffmpeg converts it).
 *
 *   bun scripts/shots/header-build-shots.ts [--out=<dir>] [--only=01,05] [--size=375x667]
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { chromium, type Page } from "playwright";

import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { withSeededRandom } from "../../src/lib/duel/random";
import { splitPuzzle } from "../../src/lib/duel/secrets";
import type { PuzzleData } from "../../src/lib/duel/types";
import { startSafeAreaServer } from "../safe-area-server";
import { room } from "../theme-screens";
import { gamesProgressFixture } from "../screens/games";
import { dailyFixture } from "../daily-fixture";

const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split("=")[1];
const out = arg("out") ?? "screenshots/frame-2a-header-build";
const ONLY = (arg("only") ?? "").split(",").filter(Boolean);
const ONLY_SIZE = arg("size");
mkdirSync(out, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), "header-build-"));
const toWebp = (png: string, webp: string) => {
  const r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-i", png, "-c:v", "libwebp", "-quality", "80", webp]);
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${r.stderr?.toString()}`);
  rmSync(png);
};

type Kind = "room-arcade" | "room-puzzle" | "practice" | "daily";
interface State {
  id: string;
  title: string;
  kind: Kind;
  game: string;
  players?: number;
  me?: number;
  final?: boolean;
  overcharge?: boolean;
  /** Practice: with a best (the games fixture's bests), or none yet. */
  best?: boolean;
  /** The game's display name (the catalogue tile). */
  name?: string;
  timer?: "ring" | "chip";
}
const STATES: State[] = [
  { id: "01-room-arcade-6", title: "Room arcade round, 6 players (Apex)", kind: "room-arcade", game: "racing", players: 6, me: 2 },
  { id: "02-room-arcade-2", title: "Room arcade round, 2 players (Breaker)", kind: "room-arcade", game: "breaker", players: 2, me: 1 },
  { id: "03-room-arcade-16", title: "Room arcade round, 16 players (Apex)", kind: "room-arcade", game: "racing", players: 16, me: 9 },
  { id: "04-room-arcade-long", title: "Room arcade round, a long name (Rainbow Bridge)", kind: "room-arcade", game: "inkbridge", players: 6, me: 3 },
  { id: "05-room-puzzle", title: "Room puzzle round (Box Six)", kind: "room-puzzle", game: "sudoku", players: 6 },
  { id: "06-room-puzzle-long", title: "Room puzzle round, a long name (Don't Break the Chain)", kind: "room-puzzle", game: "chain", players: 6 },
  { id: "07-practice-arcade", title: "Practice, arcade, with a best (Apex)", kind: "practice", game: "racing", name: "Apex", best: true },
  { id: "08-practice-arcade-new", title: "Practice, arcade, no best yet", kind: "practice", game: "racing", name: "Apex", best: false },
  { id: "09-practice-puzzle", title: "Practice, puzzle, with a best (Box Six)", kind: "practice", game: "sudoku", name: "Box Six", best: true },
  { id: "10-practice-puzzle-new", title: "Practice, puzzle, no best yet", kind: "practice", game: "sudoku", name: "Box Six", best: false },
  { id: "11-daily-arcade", title: "The Daily, arcade (same face as practice with no best)", kind: "practice", game: "breaker", name: "Breaker", best: false },
  { id: "12-daily-puzzle", title: "The Daily, puzzle", kind: "daily", game: "sudoku" },
  { id: "13-overcharge", title: "Overcharge active (room arcade, Breaker)", kind: "room-arcade", game: "breaker", players: 6, me: 2, overcharge: true },
  { id: "14-final", title: "Final round (Apex): your own dot", kind: "room-arcade", game: "racing", players: 6, me: 2, final: true },
  { id: "15-final-score", title: "Final round, a score game (Breaker)", kind: "room-arcade", game: "breaker", players: 6, me: 2, final: true },
  { id: "16-final-overcharge", title: "Final round with Overcharge (Apex)", kind: "room-arcade", game: "racing", players: 6, me: 2, final: true, overcharge: true },
  // One game from each of the six families: the category colour is the short line beside the motif, the header's only category colour.
  { id: "19-cat-word", title: "Word family (Nucleus)", kind: "room-puzzle", game: "wordsmith", players: 6 },
  { id: "20-cat-number", title: "Number family (Operator)", kind: "room-puzzle", game: "equation", players: 6 },
  { id: "21-cat-speed", title: "Speed family (Ascend)", kind: "room-puzzle", game: "numhunt", players: 6 },
  { id: "22-cat-attention", title: "Attention family (Eagle Eye)", kind: "room-puzzle", game: "symscan", players: 6 },
  { id: "23-cat-pattern", title: "Pattern family (Pipeline)", kind: "room-puzzle", game: "pipes", players: 6 },
  { id: "24-cat-logic", title: "Logic family (Box Six)", kind: "room-puzzle", game: "sudoku", players: 6 },
  { id: "25-room-puzzle-1v1", title: "Room puzzle round, two players (the opponent line)", kind: "room-puzzle", game: "sudoku", players: 2 },
  { id: "17-timer-ring", title: "Ring timer look, 28 px", kind: "room-arcade", game: "racing", players: 6, me: 2, timer: "ring" },
  { id: "18-timer-chip", title: "Chip timer look, 44 × 8 px", kind: "room-arcade", game: "racing", players: 6, me: 2, timer: "chip" },
];
const SIZES: [number, number][] = ([[375, 667], [390, 844]] as [number, number][]).filter(([w, h]) => !ONLY_SIZE || ONLY_SIZE === `${w}x${h}`);

/** The games fixture's bests plus one for Apex and Box Six (the two practice states that show a best). */
function withBests(p: ReturnType<typeof gamesProgressFixture>) {
  for (const t of ["racing", "sudoku"]) p.games[t] = JSON.parse(JSON.stringify(p.games["tilt"]));
  return p;
}
const pub = (type: string) => splitPuzzle(withSeededRandom(41, () => generatePuzzle(type as never))).pub as PuzzleData;
const PUZZLES: Record<string, PuzzleData> = Object.fromEntries(["sudoku", "racing", "breaker", "chain", "inkbridge", "wordsmith", "equation", "numhunt", "symscan", "pipes"].map((t) => [t, pub(t)]));

const COLOURS = ["#DFD855", "#E3945F", "#8A65F0", "#77C1DD", "#D45389", "#76F4F4", "#ED3920", "#8D97F4", "#4CC24A", "#F0A3C8", "#C8B66E", "#9AD1A0", "#E58FE0", "#6EA8E8", "#D9A06B", "#B0B8E8"];
function racers(n: number, me: number, own: boolean) {
  const all = Array.from({ length: n }, (_, i) => ({ id: `r${i}`, colour: COLOURS[i % COLOURS.length]!, progress: n === 1 ? 0.5 : 0.88 - (i * 0.76) / (n - 1) + ((i * 7) % 5) * 0.003, me: i === me }));
  return own ? all.filter((r) => r.me) : all;
}

function roomFor(s: State) {
  const arcade = s.kind === "room-arcade";
  const rounds = s.final ? 6 : 6;
  const r = room("in_progress", "puzzle", { arcade, arcadeType: arcade ? s.game : undefined, puzzleType: arcade ? undefined : s.game, players: Math.max(2, s.players ?? 2), rounds })();
  // The final round is round 6 of 6.
  // (the fixture deals puzzle rounds at even indexes: round 1 is the puzzle, round 2 the arcade game)
  (r.duel as { current_round: number }).current_round = s.final ? 6 : arcade ? 2 : 1;
  return r;
}

async function open(page: Page, origin: string, s: State) {
  const common = { puzzles: PUZZLES, verdict: { isCorrect: true, score: 150 }, latencyMs: 50, submissions: [], verdictAt: null };
  if (s.kind === "room-arcade" || s.kind === "room-puzzle") {
    await page.addInitScript((h) => ((window as unknown as { __harness: unknown }).__harness = h), { ...common, room: roomFor(s) });
    await page.goto(`${origin}/safe-area.html?mode=room`);
    await page.waitForSelector("[data-game-stage]", { timeout: 60_000 });
  } else if (s.kind === "practice") {
    await page.addInitScript(
      ([h, progress]) => {
        (window as unknown as { __harness: unknown }).__harness = h;
        // (the harness's stub for the progress call reads the profile fixture)
        (window as unknown as { __harnessProfile: unknown }).__harnessProfile = progress ? { progress } : undefined;
      },
      [{ ...common, search: s.best === undefined ? { game: s.game } : undefined }, s.best ? withBests(gamesProgressFixture()) : null] as const,
    );
    await page.goto(`${origin}/safe-area.html?mode=practice`);
    if (s.best === undefined) {
      await page.getByRole("button", { name: /^Ready/ }).first().click({ timeout: 60_000 });
    } else {
      // Through the catalogue, as a player does: the list loads the progress, so the round opens knowing your best (or, with none, a first run).
      await page.getByRole("button", { name: s.name!, exact: true }).first().click({ timeout: 60_000 });
      await page.getByRole("button", { name: /^Play/ }).first().click({ timeout: 60_000 });
    }
    await page.waitForSelector("[data-game-stage]", { timeout: 60_000 });
  } else {
    // The fixture's run is finished: reset it to a run about to start (round 1 a Box Six, nothing scored).
    const daily = dailyFixture().before as { view: { rounds: { type: string; score: number | null; startedAt: number | null }[]; total: number; finished: boolean } };
    for (const r of daily.view.rounds) { r.score = null; r.startedAt = null; }
    daily.view.rounds[0]!.type = "sudoku";
    daily.view.total = 0;
    daily.view.finished = false;
    await page.addInitScript((h) => ((window as unknown as { __harness: unknown }).__harness = h), { ...common, daily });
    await page.goto(`${origin}/safe-area.html?mode=daily`);
    await page.locator("[data-daily-play]").first().click({ timeout: 30_000 });
    await page.getByRole("button", { name: /^Ready/ }).first().click({ timeout: 30_000 }).catch(() => undefined);
    await page.waitForSelector("[data-game-stage]", { timeout: 60_000 });
  }
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1500);
}

async function extras(page: Page, s: State) {
  if (s.kind === "room-arcade") {
    await page.evaluate(async ([list]) => {
      const feed = (await import("/src/lib/gameFrame/raceStripFeed.ts")) as { setRaceStripFeed: (f: unknown) => void };
      feed.setRaceStripFeed({ racers: list });
    }, [racers(s.players ?? 6, s.me ?? 2, Boolean(s.final))] as const);
  }
  if (s.overcharge) {
    await page.evaluate(async () => {
      const live = (await import("/src/lib/feel/live.ts")) as { forceFeelLive: (v: boolean | null) => void };
      const oc = (await import("/src/lib/feel/overcharge.ts")) as { overchargeFrame: (g: string, st: object, over: boolean) => void };
      live.forceFeelLive(true);
      // A window of 8 s (480 ticks) with 6 s left, refreshed every 100 ms (the view goes idle after a second without a frame).
      const frame = () => oc.overchargeFrame("shots", { tick: 120, oc: { from: 0, to: 480 } }, false);
      frame();
      setInterval(frame, 100);
    });
  }
  await page.waitForTimeout(600);
}

/** In-page: every box the rules judge. */
function measure() {
  const q = (sel: string) => document.querySelector(sel) as HTMLElement | null;
  const box = (el: Element | null) => (el ? ((r) => [Math.round(r.x * 10) / 10, Math.round(r.y * 10) / 10, Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10])(el.getBoundingClientRect()) : null);
  const header = q("[data-game-frame-header]");
  const region = q("[data-game-region]");
  const arena = (document.querySelector("[data-arena-slot] > [data-game-arena]") ?? document.querySelector("[data-game-arena]")) as HTMLElement | null;
  const name = q("[data-frame-name]");
  const nameCs = name ? getComputedStyle(name) : null;
  const score = q(".game-frame-score");
  const bar = q(".game-timer-bar");
  const timer = q(".game-timer");
  const strip = q("[data-race-strip]");
  const line = q("[data-header-line]");
  const menu = q(".game-menu-button");
  const sub = q("[data-score-overcharge]");
  const tag = q("[data-final-round-tag]");
  const h = box(header);
  const s = box(score);
  const b = box(bar);
  const hit = (a: number[] | null, c: number[] | null) => Boolean(a && c && a[0]! < c[0]! + c[2]! - 0.5 && c[0]! < a[0]! + a[2]! - 0.5 && a[1]! < c[1]! + c[3]! - 0.5 && c[1]! < a[1]! + a[3]! - 0.5);
  const lineBox = box(line);
  return {
    headerH: h ? h[3] : null,
    header: h,
    label: box(q("[data-frame-label]")),
    motif: box(q("[data-frame-motif]")),
    nameText: name?.textContent ?? null,
    nameFont: nameCs ? [parseFloat(nameCs.fontSize), nameCs.fontWeight] : null,
    nameTruncated: name ? name.scrollWidth > name.clientWidth + 1 : null,
    line: lineBox,
    strip: box(strip),
    finalTag: box(tag),
    score: s,
    sub: box(sub),
    menu: box(menu),
    bar: b,
    timerLook: timer?.getAttribute("data-timer-look") ?? null,
    timerBox: box(timer),
    region: box(region),
    arena: box(arena),
    scoreClearOfBar: Boolean(s && b) && s![1]! + s![3]! <= b![1]! + 0.01,
    airAboveBar: s && b ? Math.round((b[1]! - (s[1]! + s[3]!)) * 10) / 10 : null,
    stripClearOfScore: !hit(lineBox, s),
    lineClearOfBar: Boolean(lineBox && b) && lineBox![1]! + lineBox![3]! <= b![1]! + 0.01,
    best: Boolean(q("[data-score-best]")),
    bestText: Array.from(document.querySelectorAll(".game-frame-score-note")).map((e) => e.textContent),
    catLine: box(q("[data-frame-cat-line]")),
    catColour: q("[data-frame-cat-line]") ? getComputedStyle(q("[data-frame-cat-line]")!).backgroundColor : null,
    tallStripe: getComputedStyle(q("[data-header-left]")!, "::before").content,
    oldDot: Boolean(document.querySelector("[data-game-frame-header] .game-frame-dot")),
  };
}

const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-header-shots", buildId: "header-shots" });
const browser = await chromium.launch({ executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium", args: ["--no-sandbox"] });
const report: Record<string, unknown> = {};
try {
  for (const [w, h] of SIZES) for (const theme of ["dark", "light"] as const) for (const s of STATES.filter((x) => !ONLY.length || ONLY.some((o) => x.id.startsWith(o)))) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await ctx.addInitScript((timer) => { try { localStorage.setItem("duelz-terms:v1", "{}"); if (timer) localStorage.setItem("duelz-game-timer:v1", timer); } catch { /* none */ } }, s.timer ?? "");
    const page = await ctx.newPage();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message.split("\n")[0]!));
    const key = `${s.id}@${w}x${h}@${theme}`;
    try {
      await open(page, server.origin, s);
      await extras(page, s);
      await page.evaluate((t) => document.documentElement.setAttribute("data-theme", t), theme);
      await page.waitForTimeout(300);
      const m = await page.evaluate(measure);
      const shot = join(tmp, `${key.replace(/@/g, "-")}.png`);
      await page.screenshot({ path: shot, clip: { x: 0, y: 0, width: w, height: 120 } });
      toWebp(shot, join(out, `${s.id}-${w}x${h}-${theme}.webp`));
      report[key] = { ...m, errors };
    } catch (error) {
      report[key] = { error: String((error as Error).message).split("\n")[0] };
      console.log(`${key}: ${(report[key] as { error: string }).error}`);
    }
    await ctx.close();
  }
} finally {
  await browser.close();
  await server.close();
  writeFileSync(join(out, `report-${ONLY_SIZE ?? "all"}${ONLY.length ? "-" + ONLY.join("-") : ""}.json`), JSON.stringify(report, null, 1));
}
console.log(`wrote ${Object.keys(report).length} shots to ${out}`);
