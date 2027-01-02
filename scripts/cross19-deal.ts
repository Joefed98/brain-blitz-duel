/**
 * Spacewalk crossRev 19's deal (docs/arcade-standard/cross.md "crossRev 19"). A seed is dealt at a level only if
 *  - its crossings pass crossRev 18's proof with every bay shut: a person can dock at each of the five bays on every
 *    crossing, even the slowest order fits the 75 s clock, and from the first deck, setting off every 4 s, each bay is
 *    docked within CONNECT_SECONDS;
 *  - every bay opens twice: its two openings are at least two seconds apart;
 *  - the order matters: at a steady ORDER_JOURNEY seconds a journey, waiting for each bay to open, at least one and at
 *    most ORDERS_MAX of the 120 orders dock all five cargoes at open bays before the clock runs out;
 *  - a person's quickest run through five open bays, inside the level's par, scores exactly 200 through the server's
 *    replay, unflagged, with no life lost.
 *
 *   bun scripts/cross19-deal.ts --level=normal --out=<file>  finds one level's seeds (a few minutes)
 *   bun scripts/cross19-deal.ts --build <file…>              writes the deal and its witnesses
 *   bun scripts/cross19-deal.ts --check                      proves the committed deal is the one the witnesses build
 */
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { crossGameFor } from "../src/lib/arcade/cross";
import { CROSS_REV_KEPT, CROSS_REV_TIMETABLE, CROSS_TIMETABLE_RUN_TICKS, type BayWindow } from "../src/lib/arcade/crossCargo";
import { CROSS_CARGO_TUNING, CROSS_TIMETABLE_LEVELS } from "../src/lib/arcade/crossCargoTuning";
import { decodeCrossRun } from "../src/lib/duel/cross";
import type { Level } from "../src/lib/levels/levels";
import { logOf } from "./arcade-difficulty/bands";
import { roomSeed } from "./arcade-skill-bands/games";
import { cargoRoute, LOOK_TICKS, openPlan, playRoutes, replayed, routeTable, type CargoRun } from "./cross-cargo-routes";
import { CONNECT_SECONDS, LEVELS, slowest, type Wins } from "./cross18-deal";

export const CROSS19_FIXTURE = "scripts/fixtures/cross19-wins.json.gz";
export const CROSS19_DEAL = "src/lib/duel/crossTimetableDeals.server.ts";
export const CROSS19_PER_LEVEL = 120;
export const ORDER_JOURNEY = 10;
export const ORDERS_MAX = 12;
export const REST_TICKS = 120;

const ORDERS: number[][] = [];
const all = (order: number[]) => {
  if (order.length === 5) ORDERS.push(order);
  for (let b = 0; b < 5; b++) if (!order.includes(b)) all([...order, b]);
};
all([]);

/** A witness's own swipes on crossRev 20, which deals the same seeds: the log a phone writes there (its checkpoints hold the kept swipe). */
export function onKept(level: Level, win: { seed: number; raw: string }): string {
  return logOf({ type: "cross", seed: win.seed, crossRev: CROSS_REV_KEPT, ...(level === "normal" ? {} : { level }) }, { events: decodeCrossRun(win.raw).events }).raw;
}

/** How many of the 120 orders dock all five cargoes at open bays, at a steady journey. */
export function ordersThatMeet(table: readonly BayWindow[], journey = ORDER_JOURNEY * 60): number {
  return ORDERS.filter((order) => {
    let at = 0;
    for (const bay of order) {
      const here = at + journey;
      const dock = Math.min(...table.filter((w) => w.bay === bay && w.to > here).map((w) => Math.max(here, w.from)));
      if (dock > CROSS_TIMETABLE_RUN_TICKS) return false;
      at = dock + CROSS_CARGO_TUNING.waitTicks;
    }
    return true;
  }).length;
}

/** Why a seed is not dealt at a level, or its witness. */
export function prove(seed: number, level: Level): { reason: string } | { run: CargoRun; order: number[] } {
  const state = crossGameFor(CROSS_REV_TIMETABLE, level).init(seed);
  const meet = ordersThatMeet(state.timetable!);
  if (state.timetable!.some((a) => state.timetable!.some((b) => b.bay === a.bay && b.from > a.from && b.from - a.to < REST_TICKS))) return { reason: "a bay's openings run into each other" };
  if (meet < 1 || meet > ORDERS_MAX) return { reason: "the order hardly matters" };
  const table = routeTable(seed, level);
  if (table.flat().some((r) => !r)) return { reason: "a bay cannot be reached" };
  if (slowest(table) > CROSS_TIMETABLE_RUN_TICKS) return { reason: "the slowest order runs out of time" };
  for (const course of state.courses.slice(0, 5))
    for (let bay = 0; bay < 5; bay++)
      for (let from = 240; from <= 1440; from += 240)
        if (!cargoRoute(course, { row: 4, col: 6, carry: -1 }, from, bay, 31, CONNECT_SECONDS * 60)) return { reason: "a bay's connections are too far apart" };
  const plan = openPlan(seed, level);
  if (!plan || plan.ticks > CROSS_TIMETABLE_LEVELS[level].parSeconds * 60) return { reason: "five open bays do not fit the par" };
  const run = playRoutes(seed, level, plan.routes, LOOK_TICKS, CROSS_REV_TIMETABLE);
  const server = replayed(seed, level, run, CROSS_REV_TIMETABLE);
  if (run.score !== 200 || server.score !== 200 || server.flagged || server.livesLost) return { reason: `the witness scored ${server.score}` };
  return { run, order: plan.order };
}

export function dealSource(wins: Wins): string {
  const lines = LEVELS.map((l) => `  ${l}: [${wins[l].map((w) => w.seed).join(",")}],`).join("\n");
  return `import type { Level } from "../levels/levels";
// Generated by scripts/cross19-deal.ts. Every seed has a 200-point server replay, every bay reachable on every crossing and a timetable whose order matters.
export const CROSS_TIMETABLE_DEALS: Record<Level, readonly number[]> = {
${lines}
};
export function crossTimetableDealSeed(level: Level | undefined, seed: number): number {
  const list = CROSS_TIMETABLE_DEALS[level ?? "normal"];
  return list[Math.abs(seed) % list.length]!;
}
`;
}
export const readWins = (): Wins => JSON.parse(gunzipSync(readFileSync(CROSS19_FIXTURE)).toString()) as Wins;

if (import.meta.main) {
  const opt = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];
  if (process.argv.includes("--check")) {
    const same = readFileSync(CROSS19_DEAL, "utf8") === dealSource(readWins());
    console.log(same ? "cross19-deal: the deal matches its witnesses" : "FAIL: the deal does not match its witnesses");
    process.exit(same ? 0 : 1);
  }
  if (process.argv.includes("--build")) {
    const wins = Object.assign({}, ...process.argv.slice(process.argv.indexOf("--build") + 1).map((f) => JSON.parse(readFileSync(f, "utf8")) as object)) as Wins;
    for (const level of LEVELS) if (wins[level]?.length !== CROSS19_PER_LEVEL) throw new Error(`${level}: ${wins[level]?.length ?? 0} seeds`);
    writeFileSync(CROSS19_FIXTURE, gzipSync(JSON.stringify(wins)));
    writeFileSync(CROSS19_DEAL, dealSource(wins));
    process.exit(0);
  }
  const level = opt("level") as Level;
  const list: Wins[Level] = [];
  const dropped: Record<string, number> = {};
  const ends: number[] = [];
  let n = 0;
  for (; list.length < CROSS19_PER_LEVEL && n < 2000; n++) {
    const seed = roomSeed(n);
    const r = prove(seed, level);
    if ("reason" in r) { dropped[r.reason] = (dropped[r.reason] ?? 0) + 1; continue; }
    ends.push(r.run.state.tick / 60);
    list.push({ seed, raw: r.run.raw });
  }
  ends.sort((a, b) => a - b);
  console.log(level, JSON.stringify({ dealt: list.length, tried: n, dropped, quickestS: ends[0], middleS: ends[ends.length >> 1], slowestS: ends.at(-1) }));
  writeFileSync(opt("out")!, JSON.stringify({ [level]: list }));
}
