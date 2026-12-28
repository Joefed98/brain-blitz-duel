/**
 * standard-live-check (29 Oct 2026): the scoring standard as the live app grades it.
 *
 * Joe's Colour Flood round on the live app (par 12, 13 moves, 56.8 s) scored "120 + 2 speed" = 122: the deal was the
 * standard's (the par + 6 limit), the grade the pre-standard formula. Cause: the standard's graders were registered by
 * side-effect imports (`import "./standard/games.server"` → `import "./word.server"` …), and package.json's
 * "sideEffects": false let the production build drop them, so `gradeStandard` found no game and every standard puzzle
 * fell back to the older path. Every check passed because bun and the Vite dev server never tree-shake. This check runs
 * what the phone talks to:
 *
 *   1. builds the app for production (`vite build`, Nitro's node-server preset: the same Vite and Rollup bundling and
 *      tree-shaking as Lovable's Cloudflare build, in a form Node can run here) into .output (gitignored);
 *   2. starts that server and, in headless Chromium, plays practice rounds through the app: the Practice list, the
 *      game's live practice deal (whose sealed half the check opens with the server's secret, set by the check, to know
 *      the solution), Ready, then either
 *        - "ui": the game's real-UI solve driver (scripts/shots/drivers), the round submitted by its solving input, or
 *        - "answer": the round runs to the buzzer and the full answer (word-answers.ts for the Word games, the fairness
 *          kits' perfect play otherwise) is swapped into the practice grade request, as the screenshot tool's "full"
 *          phase does: the real server grades it and the real reveal shows it;
 *   3. fails unless the server's stored breakdown (the grade response's parts) is a finish on the standard's 150 base,
 *      the stored score is at least 150, and any breakdown the reveal prints starts "150 + ".
 *
 * Arcade and engine games: every stored run in replay-runs.json (all replayable arcade games and the engine games, every
 * recorded revision) graded by the built bundle's gradeAnswer must score exactly as the source does, and a finished
 * Mixed Signals (clashRev 10) and Tenfall (tenRev 5) run, graded by the built room grader, must be a finish of 150+.
 *
 * Room rounds: the production bundle's own room deal (`buildRoomPuzzles`, rooms of every puzzle category from fixed
 * seeds) and room grader (`gradeRoomAnswer`, an answer received in the puzzle phase), so the room path is proved on the
 * built code too; only the database round trip is left out. The daily and challenges grade through the same function.
 *
 * Default games: at least one from each standard category (Logic, Pattern, Number, Word, Speed and Attention), so every
 * category's grader module is proved present in the production bundle. Rooms, the daily and challenges grade through
 * the same gradeAnswer in the same server chunk (a room needs the database, which a check cannot reach). Pass game ids
 * to play only those; `--all` plays every standard puzzle that grades on the standard's modules (Mixed Signals and
 * Tenfall score in their sims and are left out).
 *
 *   bun scripts/standard-live-check.ts [games…] [--all] [--shots=<dir>]
 */
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import type { Browser, Page } from "playwright";

import { usesPatternDec22 } from "../src/lib/duel/patternDec22";
import { encodePipesLog, quarterTurns, runPipes, type PipesEvent } from "../src/lib/duel/pipesValve";
import { decodeSides, rotateMask, tileOpenings } from "../src/lib/duel/logic";
import { encodePipesTapAnswer, pipesAfterTaps } from "../src/lib/duel/depth4/pipesTaps";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { gameDisplayName } from "../src/lib/duel/gameNames";
import { encodeLamps } from "../src/lib/duel/lightUp";
import { withSeededRandom } from "../src/lib/duel/random";
import { encodeGradient } from "../src/lib/duel/jumbled";
import { gradientRoute } from "../src/lib/duel/jumbled.server";
import { topsyStart, topsyTilt } from "../src/lib/duel/topsy";
import { topsySearch } from "../src/lib/duel/topsy.server";
import { isPlayable, puzzleTimeLimitMs } from "../src/lib/duel/registry";
import { STANDARD_STAMPS } from "../src/lib/duel/standard/stamps";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";
import { makeRng, type Skill } from "./puzzle-fairness/kit";
import { KITS } from "./puzzle-fairness/kits";
import type { Driver } from "./shots/driver";
import { DRIVERS } from "./shots/drivers";
import { wordAnswer } from "./shots/word-answers";
import { playTenDropPerfect } from "./tendrop-depth-player";
import { tenStagesOf } from "../src/lib/duel/tenDrop";
import { playFromCatalogue } from "./practice-side-lib";
import { pressBoxContinue, waitThroughBox } from "./round-end-lib";

const args = process.argv.slice(2);
/**
 * In thirds since 25 Dec 2026 (~7.5 min whole against run-checks' 300 s limit: Pipeline and Maze wait out their real clocks).
 * Each part builds and serves the app, then plays its share of the practice rounds, dealt out longest first (SECONDS), so
 * together the parts play every one; the room rounds and the stored arcade runs are graded once, in the last part.
 */
const PART = args.find((a) => a.startsWith("--part="))?.slice(7).split("/").map(Number);
if (PART && !(PART[0]! >= 1 && PART[0]! <= PART[1]!)) throw new Error("standard-live-check: --part=k/n with k from 1 to n");
const SECONDS: Partial<Record<PuzzleType, number>> = { pipes: 130, maze: 72, flood: 47, tower: 23 };
function share(list: PuzzleType[]): PuzzleType[] {
  if (!PART) return list;
  const parts = Array.from({ length: PART[1]! }, (_, i) => ({ games: [] as PuzzleType[], seconds: i === PART[1]! - 1 ? 40 : 0 }));
  for (const game of [...list].sort((a, b) => (SECONDS[b] ?? 13) - (SECONDS[a] ?? 13))) {
    const lightest = parts.reduce((a, b) => (b.seconds < a.seconds ? b : a));
    lightest.games.push(game);
    lightest.seconds += SECONDS[game] ?? 13;
  }
  return parts[PART[0]! - 1]!.games;
}
const ALL = args.includes("--all");
/** `--shots=<dir>`: a screenshot of any round that fails. */
const SHOTS = args.find((a) => a.startsWith("--shots="))?.slice(8);
/** Engine games: scored in their sims (tenRev 5, clashRev 10), never by the standard's grader modules. */
const SIM_SCORED = new Set<PuzzleType>(["tendrop", "stroop"]);
/** At least one per category: Logic, Pattern, Number, Word, Speed and Attention; real-UI solves where a driver has one. */
// The four grid puzzles born on the standard (1 Nov 2026: Fences, Fillomino, Bridges, Kakuro) are always played, and
// dealt and graded as room rounds on the built bundle below (NEW_GRID_GAMES), so the production build keeps their graders.
const NEW_GRID_GAMES: PuzzleType[] = ["fences", "fillomino", "bridges", "kakuro"];
// Changed with Joe's approval, 13 Nov 2026: Blackout and Gradient retired (Practice refuses them), so Hanoi (Logic) and Pipeline (Pattern) stand in.
for (const old of ["equation", "codeword", "symscan"] as const)
  if (isPlayable(old)) throw new Error(`${old} unexpectedly selectable`);
const DEFAULT_GAMES: PuzzleType[] = ["flood", "tower", "unblock", "pipes", "target", "wordsearch", "maze", "chain", ...NEW_GRID_GAMES];
const named = args.filter((a) => !a.startsWith("--")) as PuzzleType[];
const games: PuzzleType[] = share(named.length
  ? named
  : ALL
    ? (Object.keys(STANDARD_STAMPS) as PuzzleType[]).filter((t) => !SIM_SCORED.has(t) && isPlayable(t)) // Changed with Joe's approval, 13 Nov 2026: live games only
    : DEFAULT_GAMES);

const CHROMIUM = [process.env.PLAYWRIGHT_CHROMIUM, "/opt/pw-browsers/chromium", "/usr/bin/chromium"].find((p) => p && existsSync(p));
/** The build's own output folder (gitignored); the Nitro node-server preset writes here. */
const OUT = ".output";
const PORT = 4391;
const ORIGIN = `http://127.0.0.1:${PORT}`;
/** The server's sealing secret here, so the check can open a deal's sealed half (its solution) as the server does. */
const SEAL_SECRET = "standard-live-check";
const PERFECT: Skill = { level: "near", pace: 0.3, err: 0, reactionMs: 150, reactionSd: 1 };

const failures: string[] = [];
const report: string[] = [];

function build(): void {
  const res = spawnSync("bunx", ["vite", "build"], {
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, NITRO_PRESET: "node-server" },
    encoding: "utf8",
    timeout: 600_000,
  });
  if (res.status !== 0 || !existsSync(`${OUT}/server/index.mjs`)) {
    console.log(`${res.stdout?.slice(-2000) ?? ""}\n${res.stderr?.slice(-2000) ?? ""}`);
    throw new Error("production build failed");
  }
}

async function startServer(): Promise<ChildProcess> {
  const proc = spawn("node", [`${OUT}/server/index.mjs`], {
    stdio: "ignore",
    // Practice's own sealing key (it seals the private half), and no database at all: with a service key and no database
    // a round can't be saved, so it stays "Score pending" (#999). Changed with Joe's approval, 28 Dec 2026.
    env: { ...process.env, PORT: String(PORT), HOST: "127.0.0.1", NITRO_PORT: String(PORT), NITRO_HOST: "127.0.0.1", PRACTICE_SEAL_KEY: SEAL_SECRET, SUPABASE_SERVICE_ROLE_KEY: "", SUPABASE_URL: "" },
  });
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(`${ORIGIN}/practice`)).ok) return proc;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  proc.kill();
  throw new Error("production server did not start");
}

/** Pipeline's kit sends side-sets; its stamp grades the tap log (as standard-pattern-check converts them). */
function pipesTapAnswer(p: Extract<PuzzleData, { type: "pipes" }>, sidesAnswer: string): string {
  const start = p.tiles.map(tileOpenings);
  const want = decodeSides(p.tiles, sidesAnswer).map(tileOpenings);
  const taps: number[] = [];
  want.forEach((mask, cell) => {
    for (let t = 0; t < 4; t++)
      if (rotateMask(start[cell]!, t) === mask) {
        for (let k = 0; k < t; k++) taps.push(cell);
        break;
      }
  });
  return encodePipesTapAnswer(pipesAfterTaps(p.tiles, taps), taps);
}

/** Pipeline on pipesRev 6: every turn of the solution, one each 100 ms, then the valve. */
function pipesValveAnswer(p: Extract<PuzzleData, { type: "pipes" }>): string {
  const log: PipesEvent[] = [];
  let t = 0;
  p.tiles.forEach((tile, cell) => {
    const from = tileOpenings(tile), q = quarterTurns(from, p.solution![cell]!), dir = rotateMask(from, q) === p.solution![cell] ? 1 : -1;
    for (let k = 0; k < q; k++) log.push({ t: (t += 100), k: "turn", cell, dir });
  });
  log.push({ t: t + 100, k: "open" });
  return encodePipesLog(runPipes(p, log, Infinity).sides, log);
}

/** Topsy-Turvy (gravityRev 3+): each board's shortest tilt route, boards one after another (as standard-pattern-check). */
function topsyAnswer(p: Extract<PuzzleData, { type: "gravity" }>): string {
  const tokens: string[] = [];
  for (const board of p.boards ?? []) {
    let state = topsyStart(board);
    const route = topsySearch({ ...board, starts: state.balls, stars: [] }, false, 12, 200_000)?.solution ?? [];
    const walls = new Set(board.walls);
    for (const dir of route) {
      tokens.push(dir);
      state = topsyTilt(board, walls, state, dir).state;
    }
  }
  return tokens.join("");
}

/** The full answer a phone sends for a perfect run of the example (null when no source can build one). */
function fullAnswer(type: PuzzleType, p: PuzzleData): string | null {
  const word = wordAnswer(p);
  if (word) return word;
  // The D5 remodels: the kits play the legacy boards, so today's Gradient and Topsy-Turvy answers are built here.
  if (p.type === "tiles" && p.frame) return encodeGradient(gradientRoute(p.frame).map((n) => ({ a: Math.floor(n / 100), b: n % 100 })));
  // The Pattern games' 22 Dec 2026 stamps: switch cups play par's stored routes; the released water plays its timed log.
  if (p.type === "gravity" && usesPatternDec22(p, "gravity")) return (p.boardSolutions ?? []).join("");
  if (p.type === "pipes" && usesPatternDec22(p, "pipes")) return pipesValveAnswer(p);
  if (p.type === "gravity" && p.boards) return topsyAnswer(p);
  // Lamplighter lampRev 1 (22 Dec 2026): a corner lamp is sent with its facing, as the stage sends it.
  if (p.type === "lightup" && p.brackets) return encodeLamps(p.solution ?? [], []);
  const kit = KITS[type];
  if (!kit) return null;
  const steps = kit.play(p, makeRng(1), PERFECT, puzzleTimeLimitMs(p)).steps;
  const last = steps[steps.length - 1]?.answer ?? null;
  return last !== null && type === "pipes" ? pipesTapAnswer(p as Extract<PuzzleData, { type: "pipes" }>, last) : last;
}

interface Round {
  page: Page;
  close: () => Promise<void>;
  errors: string[];
  /** The practice grade response's body, once it arrives. */
  graded: () => string | null;
  /** The live deal, public and sealed halves together (what the server grades). */
  deal: PuzzleData;
}

/** A server function's response node (seroval): the objects, arrays, strings, numbers and constants a deal holds. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function decodeNode(node: any): unknown {
  switch (node?.t) {
    case 0:
    case 1:
      return node.s;
    case 2:
      return node.s === 2 ? true : node.s === 3 ? false : node.s === 0 ? null : undefined;
    case 9:
      return (node.a as unknown[]).map(decodeNode);
    case 10: {
      const out: Record<string, unknown> = {};
      (node.p.k as string[]).forEach((k, i) => (out[k] = decodeNode(node.p.v[i])));
      return out;
    }
    default:
      return undefined;
  }
}

/** The practice deal's response → the whole puzzle: its public half and its sealed half opened with the secret. */
async function openDeal(text: string): Promise<PuzzleData> {
  const out = decodeNode(JSON.parse(text)) as { result: { puzzle: Record<string, unknown>; sealed: string } };
  const [iv, cipher] = out.result.sealed.replace(/^k2\./, "").split(".");
  const bytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("raw", await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`practice-seal:${SEAL_SECRET}`)), "AES-GCM", false, ["decrypt"]);
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes(iv!) }, key, bytes(cipher!));
  const { __example: _example, ...priv } = JSON.parse(new TextDecoder().decode(plain)) as Record<string, unknown>;
  return { ...out.result.puzzle, ...priv } as unknown as PuzzleData;
}

/** Opens a practice round of `game` on the fixed intro example and presses Ready; `answer` swaps the graded answer. */
async function openRound(browser: Browser, game: PuzzleType, clock: boolean, swap: (() => string | null) | null): Promise<Round> {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await context.addInitScript(() => {
    try {
      localStorage.setItem("duelz-arrow-control", "arrows");
    } catch {
      /* ignore */
    }
  });
  const page = await context.newPage();
  const errors: string[] = [];
  let gradeBody: string | null = null;
  let deal: PuzzleData | null = null;
  page.on("pageerror", (e) => errors.push(String(e.message ?? e).split("\n")[0]!));
  if (clock) await page.clock.install();
  // A production build names server functions by hash: the practice deal is found by its body ({type, example}),
  // the practice grade by its {puzzle, sealed, answer}. The deal is the live one (the bank seed, the depth and standard
  // stamps, exactly Joe's path); its sealed half is opened with the server's secret so the solution is known.
  await page.route("**/_serverFn/**", async (route) => {
    const body = route.request().postData() ?? "";
    if (/"k":\["type","example"\]/.test(body)) {
      const response = await route.fetch();
      const text = await response.text();
      try {
        deal = await openDeal(text);
      } catch (e) {
        errors.push(`deal: ${(e as Error).message} (${text.slice(0, 200)})`);
      }
      return route.fulfill({ response, body: text });
    }
    if (/"sealed"/.test(body) && /"answer"/.test(body)) {
      let postData = body;
      const answer = swap?.();
      if (answer != null) {
        // Seroval body: data's keys and values sit side by side; swap the answer string (screenshot tool's "full").
        const parsed = JSON.parse(body) as { t: { p: { v: { p: { k: string[]; v: unknown[] } }[] } } };
        const inner = parsed.t.p.v[0]!.p;
        const at = inner.k.indexOf("answer");
        if (at >= 0) inner.v[at] = { t: 1, s: answer };
        postData = JSON.stringify(parsed);
      }
      const response = await route.fetch({ postData });
      gradeBody = await response.text();
      return route.fulfill({ response, body: gradeBody });
    }
    return route.continue();
  });
  await page.goto(`${ORIGIN}/practice`, { waitUntil: "domcontentloaded" });
  // Changed with Joe's approval, 14 Nov 2026 (routine consequence of the Games catalogue, phase 2 step 3): the game's
  // tile opens its page, whose Play opens the round's intro already counting down (no Ready to press).
  await playFromCatalogue(page, game);
  await page.locator("[data-game-stage], [data-arcade-play]").first().waitFor({ timeout: 30_000 });
  await page.waitForTimeout(1200);
  if (!deal) throw new Error(`no practice deal opened${errors.length ? `: ${errors.join(" | ")}` : ""}`);
  return { page, close: () => context.close(), errors, graded: () => gradeBody, deal };
}

const REVEAL_SCORE = "[data-reveal-score]:not([data-reveal-score='pending'])";

/** The buzzer: jump the page clock past the round, stepping it for games whose loop needs frames. */
async function timeUp(page: Page) {
  await page.clock.fastForward(300_000);
  for (let i = 0; i < 400 && !(await page.locator(REVEAL_SCORE).count()); i++) {
    await pressBoxContinue(page);
    await page.clock.runFor(500);
  }
}

/** The stored parts in a grade response (the result's extraJson, escaped inside the seroval body): kind, base, standard. */
function storedParts(body: string | null): { kind: string; base: number; standard: boolean } | null {
  const flat = (body ?? "").replace(/\\+"/g, '"');
  const m = flat.match(/"parts":\{"kind":"(\w+)","base":(\d+)/);
  return m ? { kind: m[1]!, base: Number(m[2]), standard: /"standard":1\b/.test(flat) } : null;
}

/** Whether a game's driver can solve a fresh production round through the UI (seeded drivers need the dev server). */
function hasUiSolve(game: PuzzleType): boolean {
  if (game === "wordsearch") return true;
  const driver = DRIVERS[game];
  return Boolean(driver?.solve && !driver.seedNearSolved && !driver.seedMid);
}

async function playOne(browser: Browser, game: PuzzleType, ui: boolean): Promise<void> {
  const driver: Driver | undefined = DRIVERS[game];
  let answer: string | null = null;
  // A page clock jump cannot advance a trusted server receipt. Keep the normal
  // round duration and the original 30 s reveal wait for these live deals.
  const realRound = ["maze", "target", "wordsearch", "pipes"].includes(game);
  const run = await openRound(browser, game, !ui && !realRound, ui ? null : () => answer);
  const full = run.deal;
  if (!ui) {
    answer = fullAnswer(game, full);
    if (answer === null) {
      await run.close();
      report.push(`${game.padEnd(12)} not played (no solve driver and no full answer)`);
      failures.push(`${game}: no way to play a full round`);
      return;
    }
  }
  let step = ui ? "solve" : "buzzer";
  try {
    if (ui && full.type === "wordsearch") {
      // Play the listed words on this live board. The shot driver expects seeded selections.
      const { page } = run;
      for (const { cells } of full.placements ?? []) {
        const points = await page.evaluate((path) => path.map((cell) => {
          const tile = document.querySelector(`[data-ws-cell="${cell}"]`);
          if (!tile) throw new Error(`Lookout: missing cell ${cell}`);
          const box = tile.getBoundingClientRect();
          return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
        }), cells);
        for (const [i, point] of points.entries()) {
          await page.mouse.move(point.x, point.y);
          if (i === 0) await page.mouse.down();
        }
        await page.mouse.up();
        await page.waitForTimeout(100);
      }
      const done = page.locator("[data-ws-done]:enabled");
      if (await done.count()) await done.click({ timeout: 5000 });
    } else if (ui) {
      const ctx = { page: run.page, puzzle: full, wait: (ms: number) => run.page.waitForTimeout(ms) };
      if (!driver!.solveFromStart && driver!.partial) await driver!.partial(ctx);
      await driver!.solve!(ctx);
    } else {
      if (realRound) await run.page.waitForTimeout(puzzleTimeLimitMs(full));
      else await timeUp(run.page);
    }
    step = "reveal";
    const scoreEl = run.page.locator(REVEAL_SCORE).first();
    await waitThroughBox(run.page, REVEAL_SCORE, 30_000);
    await run.page.waitForTimeout(600);
    const score = Number(await scoreEl.getAttribute("data-reveal-score"));
    const text = ((await run.page.locator("body").innerText()) || "").replace(/\s+/g, " ");
    // The breakdown the reveal prints from the stored parts (scorePartsText): "150 + 40 par + 10 speed", "120 + 2 speed".
    const shown = text.match(/\b(\d{2,3}) \+ \d+ [a-z][a-z ]*?(?: \+ \d+ [a-z][a-z ]*?)*(?= [A-Z0-9]|$)/);
    const parts = storedParts(run.graded());
    const ok = parts?.kind === "finish" && parts.base === 150 && parts.standard && score >= 150 && (!shown || shown[1] === "150");
    report.push(
      `${game.padEnd(12)} ${ui ? "ui    " : "answer"} score ${String(score).padStart(3)}  stored ${parts ? `${parts.kind} base ${parts.base}${parts.standard ? " standard" : ""}` : "(no parts)"}  ${shown?.[0] ?? "(reveal prints no breakdown)"}`,
    );
    if (!ok)
      failures.push(
        `${game}: stored ${parts ? `${parts.kind} on base ${parts.base}` : "no parts"}, score ${score}, reveal "${shown?.[0] ?? "-"}": not the standard's 150 + speed + bonus`,
      );
    if (run.errors.length) failures.push(`${game}: page errors: ${run.errors.slice(0, 3).join(" | ")}`);
  } catch (e) {
    if (SHOTS) await run.page.screenshot({ path: `${SHOTS}/${game}-${step}.png` }).catch(() => {});
    throw new Error(`${step}: ${(e as Error).message.split("\n")[0]}${run.errors.length ? ` (page errors: ${run.errors.slice(0, 2).join(" | ")})` : ""}`);
  } finally {
    await run.close();
  }
}

/** Room seeds whose rooms (every puzzle category) the room rounds are dealt from. */
const ROOM_SEEDS = [6100, 6107, 6114];
const ROOM_CATEGORIES = ["word", "number", "speed", "attention", "pattern", "logic"] as const;

/**
 * Room rounds on the production bundle: the built server chunks' own `buildRoomPuzzles` deals a room from a seed (what
 * startGameFn stores) and their `gradeRoomAnswer` grades each round's full answer, received in the puzzle phase
 * half-way through the clock (what submitAnswerFn calls). Only the database round trip is left out.
 */
async function roomRounds(): Promise<number> {
  const dir = resolve(OUT, "server/_ssr");
  const chunk = (prefix: string) => {
    const name = readdirSync(dir).find((f) => f.startsWith(prefix) && f.endsWith(".mjs"));
    if (!name) throw new Error(`no ${prefix}*.mjs in the production build`);
    return resolve(dir, name);
  };
  const gen = (await import(chunk("generate.server-"))) as {
    buildRoomPuzzles: (o: object) => { puzzles: PuzzleData[] };
    gradeAnswer: (p: PuzzleData, a: string, ms: number) => { score: number };
  };
  const room = (await import(chunk("roomGrade.server-"))) as {
    gradeRoomAnswer: (p: PuzzleData, r: { phase: string; phaseStartedAt: string | null; nowMs: number }, a: string, ms: number) => { graded: { score: number; isCorrect: boolean; extra?: Record<string, unknown> } };
  };
  let rounds = 0;
  // Every stored arcade and engine run (replay-runs.json: all replayable games, every revision recorded) graded by the
  // built bundle's gradeAnswer must score exactly what the source's does: arcade scoring is present and identical in
  // the production build (the daily and challenges grade arcade rounds through the same function).
  const fixture = JSON.parse(readFileSync("scripts/fixtures/replay-runs.json", "utf8")) as { runs: { type: PuzzleType; label: string; puzzle: PuzzleData; answer: string }[] };
  const builtGrade = gen.gradeAnswer;
  let arcadeRuns = 0;
  for (const run of fixture.runs) {
    const built = builtGrade(run.puzzle, run.answer, 0).score;
    const source = gradeAnswer(run.puzzle, run.answer, 0).score;
    if (built !== source) failures.push(`${run.type} (${run.label}): the production bundle scores the stored run ${built}, the source ${source}`);
    arcadeRuns++;
  }
  report.push(`arcade       ${arcadeRuns} stored runs graded identically by the production bundle (${new Set(fixture.runs.map((r) => r.type)).size} games)`);
  // Mixed Signals (clashRev 10) and Tenfall (tenRev 5) score the standard in their sims: a finished run on today's deal,
  // graded by the built room grader, must be a finish of 150 or more and match the source.
  for (const type of ["stroop", "tendrop"] as const) {
    const p = withSeededRandom(6100, () => generatePuzzle(type, { bankSeed: 6100 }));
    const answer = type === "tendrop" ? playTenDropPerfect((p as unknown as { seed: number }).seed, (p as unknown as { tenRev: number }).tenRev, undefined, tenStagesOf(p as never)).raw : fullAnswer(type, p);
    if (answer === null) {
      failures.push(`${type}: no finished run to grade`);
      continue;
    }
    const { graded } = room.gradeRoomAnswer(p, { phase: "reveal", phaseStartedAt: null, nowMs: Date.now() }, answer, 0);
    const source = gradeAnswer(p, answer, 0).score;
    const stamp = type === "tendrop" ? `tenRev ${(p as unknown as { tenRev: number }).tenRev}` : `clashRev ${(p as unknown as { clashRev: number }).clashRev}`;
    report.push(`${type.padEnd(12)} engine score ${String(graded.score).padStart(3)}  ${graded.isCorrect ? "finished" : "unfinished"} on ${stamp} (the sim's standard score; source ${source})`);
    if (!graded.isCorrect || graded.score < 150 || graded.score !== source) failures.push(`${type}: the production bundle graded a finished ${stamp} run ${graded.score} (finished: ${graded.isCorrect}; source ${source}), not a finish of 150 or more`);
  }
  // The new grid puzzles: a room round of each, dealt by the built bundle from a room seed (roundOrder, as a settings
  // room deals it) and graded by the built room grader, whatever the seeded rooms below happen to draw.
  const dealt: { seed: number; puzzles: PuzzleData[] }[] = NEW_GRID_GAMES.map((type, i) => ({ seed: ROOM_SEEDS[i % ROOM_SEEDS.length]!, puzzles: gen.buildRoomPuzzles({ seed: ROOM_SEEDS[i % ROOM_SEEDS.length], roundOrder: [type] }).puzzles }));
  for (const seed of ROOM_SEEDS) dealt.push({ seed, puzzles: gen.buildRoomPuzzles({ seed, categories: ROOM_CATEGORIES }).puzzles });
  const gridRooms = new Set<PuzzleType>();
  for (const { seed, puzzles } of dealt) {
    for (const p of puzzles) {
      if (!STANDARD_STAMPS[p.type] || SIM_SCORED.has(p.type)) continue;
      const answer = fullAnswer(p.type, p);
      if (answer === null) continue;
      const limit = puzzleTimeLimitMs(p);
      const now = Date.now();
      // Received with half the clock left (the prep time before the clock starts is added back by the receipt).
      const { graded } = room.gradeRoomAnswer(p, { phase: "puzzle", phaseStartedAt: new Date(now - limit / 2 - 10_000).toISOString(), nowMs: now }, answer, limit / 2);
      const parts = graded.extra?.["parts"] as { kind?: string; base?: number } | undefined;
      const ok = graded.isCorrect && parts?.kind === "finish" && parts.base === 150 && graded.extra?.["standard"] === 1 && graded.score >= 150;
      report.push(`${p.type.padEnd(12)} room   score ${String(graded.score).padStart(3)}  stored ${parts ? `${parts.kind} base ${parts.base}${graded.extra?.["standard"] === 1 ? " standard" : ""}` : "(no parts)"}  (room seed ${seed})`);
      if (ok && NEW_GRID_GAMES.includes(p.type)) gridRooms.add(p.type);
      if (!ok) failures.push(`${p.type} (room seed ${seed}): the production room grade stored ${parts ? `${parts.kind} on base ${parts.base}` : "no parts"}, score ${graded.score}: not the standard's 150 + speed + bonus`);
      rounds++;
    }
  }
  for (const type of NEW_GRID_GAMES) if (!gridRooms.has(type)) failures.push(`${type}: no room round of it was dealt and graded on the standard by the production bundle`);
  return rounds;
}

if (!CHROMIUM) {
  console.log("FAIL: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
  process.exit(1);
}
console.log(`building the production server (${OUT})…`);
build();
const server = await startServer();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM });
try {
  for (const game of games) {
    console.log("Practice", game, new Date().toISOString());
    // A real-UI solve where the driver has one; when it cannot finish this live board (drivers were written for the
    // fixed intro example), the same game is played again with the full answer at the buzzer, and the report says so.
    const tries = hasUiSolve(game) ? [true, false] : [false];
    for (const [i, ui] of tries.entries()) {
      try {
        await playOne(browser, game, ui);
        break;
      } catch (e) {
        const message = (e as Error).message.split("\n")[0]!;
        if (i < tries.length - 1) {
          report.push(`${game.padEnd(12)} ui solve did not finish (${message}); playing the full answer instead`);
          continue;
        }
        failures.push(`${game}: ${message}`);
        report.push(`${game.padEnd(12)} ERROR ${message}`);
      }
    }
  }
} finally {
  await browser.close();
  server.kill();
}
let roomCount = 0;
try {
  if (!PART || PART[0] === PART[1]) roomCount = await roomRounds();
} catch (e) {
  failures.push(`room rounds: ${(e as Error).message.split("\n")[0]}`);
}
console.log(report.join("\n"));
if (failures.length) {
  console.log(failures.map((f) => `FAIL ${f}`).join("\n"));
  console.log(`FAIL standard-live-check: ${failures.length} problem(s) in ${games.length} practice and ${roomCount} room round(s) on the production build`);
  process.exit(1);
}
console.log(`PASS standard-live-check: ${games.length} practice rounds (through the app) and ${roomCount} room rounds (the built room deal and grader) on the production build score the standard's 150 + speed + bonus`);
// Changed with Joe's approval, 14 Nov 2026 (routine: the check's shutdown): the production server child can outlive its
// kill() and hold the process open after the summary, so the check ends here (the failure path already exits).
process.exit(0);
