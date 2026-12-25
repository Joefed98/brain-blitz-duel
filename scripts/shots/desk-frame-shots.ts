/**
 * The desktop game screen's review shots (24 Dec 2026; docs/desktop-layout.md "The framed game screen"): a room's live round,
 * round 4 of 6 with the signed mockup's six players and totals, drawn through the safe-area harness (the real routes,
 * network stubbed).
 *
 *   bun scripts/shots/desk-frame-shots.ts <game,…> [--sizes=1440x900,1920x1080] [--out=<dir>] [--phone] [--wait=<ms>]
 *
 * ORIGIN=<url> uses a harness server that is already running instead of starting one.
 */
import { existsSync, mkdirSync } from "node:fs";

import { puzzleDef } from "../../src/lib/duel/catalogue";
import type { PuzzleType } from "../../src/lib/duel/types";
import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, room, type ThemeScreen } from "../theme-screens";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const out = opt("out") ?? "screenshots/desk-frame";
const wait = Number(opt("wait") ?? 5000);
const sizes = (opt("sizes") ?? "1440x900,1920x1080").split(",").map((s) => s.split("x").map(Number) as [number, number]);
const phone = args.includes("--phone");
const games = args.filter((a) => !a.startsWith("--")).flatMap((a) => a.split(",")) as PuzzleType[];

/** The signed mockup's room: [name, total after round 3]; this device is Maya. */
const SEATS: readonly (readonly [string, number])[] = [["Maya", 459], ["Kit", 467], ["Jo", 441], ["Sol", 430], ["Bea", 402], ["Finn", 377]];

export function framedRound(type: PuzzleType): ThemeScreen {
  const def = puzzleDef(type);
  const arcade = Boolean(def.arcadeRun || def.category === "arcade");
  return {
    name: `framed round, ${type}`,
    mode: "room",
    plain: true,
    waitMs: wait,
    room: () => {
      const r = room("in_progress", "puzzle", { players: 6, rounds: 4, colours: (s) => s, ...(arcade ? { arcade: true, arcadeType: type } : { puzzleType: type }) })() as unknown as {
        duel: Record<string, unknown> & { puzzles_public: unknown[]; round_order: string[] };
        players: { player_slot: number; display_name: string; submitted_round?: number }[];
        results: unknown[];
      };
      // The harness deals a puzzle room's own puzzle on the even places (an arcade game on the odd ones).
      const at = r.duel.round_order.findIndex((t) => t === type);
      const own = r.duel.puzzles_public[at] as { type: string } | undefined;
      if (own?.type !== type) throw new Error(`the harness dealt no ${type}`);
      r.duel["round_count"] = 6;
      // Word, Speed, Attention, this game, two to come: the mockup's bar.
      r.duel.round_order = ["wordhunt", "stopwatch", "symscan", type, "sudoku", "pool"];
      r.duel.puzzles_public = r.duel.round_order.map(() => own);
      r.players.forEach((p, i) => {
        p.display_name = SEATS[i]![0];
        if (!arcade && SEATS[i]![0] === "Sol") p.submitted_round = 4;
      });
      r.results = SEATS.flatMap(([, total], i) =>
        [1, 2, 3].map((round) => ({
          id: `r${i + 1}-${round}`, duel_id: "duel-theme", player_slot: i + 1, round_number: round, answer: "", is_correct: true, ms_remaining: 9000, reaction_avg_ms: null, correct_count: null, errors: null, extra: null,
          score: round === 3 ? total - 2 * Math.floor(total / 3) : Math.floor(total / 3), submitted_at: new Date(Date.now() - 5000).toISOString(),
        })),
      );
      return r as never;
    },
  };
}

if (import.meta.main) {
  mkdirSync(out, { recursive: true });
  const own = process.env["ORIGIN"] ? null : await startSafeAreaServer({ cacheDir: "node_modules/.vite-desk-frame", buildId: "desk-frame-shots" });
  const origin = process.env["ORIGIN"] ?? own!.origin;
  fixThemeClock();
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p)) });
  const jobs = games.flatMap((type) => sizes.map((size) => ({ type, size })));
  const work = async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const { type, size: [w, h] } = job;
      try {
        const { context, page } = await openThemeScreen(browser, origin, framedRound(type), { name: `${w}x${h}`, w, h, ...(phone ? {} : { desktop: true }) });
        page.on("pageerror", (e) => console.log(`page error (${type}): ${e.message}`));
        await page.screenshot({ path: `${out}/${type}-${w}x${h}.png` });
        console.log(`${out}/${type}-${w}x${h}.png`);
        await context.close();
      } catch (e) {
        console.log(`FAIL ${type} ${w}x${h}: ${(e as Error).message.split("\n")[0]}`);
      }
    }
  };
  await Promise.all([work(), work(), work()]);
  await browser.close();
  await own?.close();
}
