/**
 * slipstreamRev 4's oracle (2 Jan 2027, the difficulty pass; docs/arcade-standard/slipstream.md): a rider with no human limits who
 * races as a master does (recover in a wheel, attack when the bar is full enough, dive at every exit, sprint for the line
 * once the bar reaches the white mark), on a grid of plans, the first that scores 200. It also builds the stamp's own deal,
 * src/lib/duel/slipstreamDealV4.server.ts: 120 seeds a level, every one at exactly 200 through the server's replay.
 *
 *   bun scripts/slipstream4-oracle.ts [--level=hard] [seed…]   # print the winning plans
 *   bun scripts/slipstream4-oracle.ts --build | --check        # write the deal, or prove the file is what this builds
 *
 * Script-only: the result is an input log the sim replays.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  rivalAt, slipstreamDist, slipstreamExitGap, slipstreamGameFor, slipstreamInBend, slipstreamLevelRules, slipstreamRivals, slipstreamSprintNeed, SS_INPUT_RIDE, SS_INPUT_SWIPE, SS_M, SS_RIVALS, SS_SWIPE_DOWN,
  SS_SWIPE_UP, SS_WHEEL, type SlipstreamState,
} from "../src/lib/arcade/slipstream";
import type { Level } from "../src/lib/levels/levels";
import { metresToExit, slipstreamEncodeAndReplay } from "./slipstream-oracle";

const REV = 4;
export const SLIPSTREAM4_LEVELS = ["easy", "normal", "hard", "expert"] as const satisfies readonly Level[];
export const SLIPSTREAM4_DEAL_SIZE = 120;
const FILE = new URL("../src/lib/duel/slipstreamDealV4.server.ts", import.meta.url);

export interface RacePlan {
  /** Attacks with this much energy, eases off at this little, and climbs this far before a bend's exit (m). */
  hi: number;
  lo: number;
  climbM: number;
  /** Goes for the line with this much less than the white mark asks (the last of it is rolled). */
  early: number;
}
export const RACE_PLANS: readonly RacePlan[] = [20, 17, 23].flatMap((climbM) =>
  [0, 60, 120].flatMap((early) => [550, 400, 750, 250, 900].flatMap((hi) => [20, 120, 250].filter((lo) => lo < hi).map((lo) => ({ hi, lo, climbM, early })))),
);

function ride(s: SlipstreamState, plan: RacePlan, attack: boolean): { sprint: number; lane: number; swipe?: number } {
  const dist = s.rivals.dist;
  const lane = s.lane;
  const at = s.lat >= 128 ? 1 : 0;
  const ahead: { pos: number; lane: number }[] = [];
  for (let i = 0; i < SS_RIVALS; i++) {
    const o = rivalAt(s.rivals, i, s.tick);
    if (o.pos > s.pos && o.pos < dist) ahead.push({ pos: o.pos, lane: o.lat >= 128 ? 1 : 0 });
  }
  ahead.sort((a, b) => a.pos - b.pos);
  const blocked = (l: number) => ahead.some((o) => o.lane === l && o.pos - s.pos < 4 * SS_M);
  const go = attack || s.energy + plan.early >= slipstreamSprintNeed(s) ? 1 : 0;
  const toExit = metresToExit(s.pos);
  if (s.up === 0 && s.height === 0 && slipstreamInBend(s.pos) && toExit <= plan.climbM && toExit > 12 && dist - s.pos > 12 * SS_M) return { sprint: go, lane, swipe: SS_SWIPE_UP };
  if (s.up === 1) return s.height === 256 && slipstreamExitGap(s.pos) <= s.lv.swoopPerfect >> 1 ? { sprint: go, lane, swipe: SS_SWIPE_DOWN } : { sprint: go, lane };
  if (go) return { sprint: 1, lane: blocked(at) && !blocked(1 - at) ? 1 - at : at };
  const next = ahead[0];
  return { sprint: 0, lane: next && next.pos - s.pos <= 14 * SS_M ? next.lane : 0 };
}

/** A plan ridden on a seed: the phone's log and the end state. */
export function slipstream4Ride(seed: number, level: Level, plan: RacePlan): { events: ArcadeInputEvent[]; state: SlipstreamState } {
  const game = slipstreamGameFor(level === "normal" ? null : level, REV);
  let s = game.init(seed);
  let attack = false;
  const events: ArcadeInputEvent[] = [];
  while (!game.isOver(s)) {
    if (s.energy >= plan.hi) attack = true;
    else if (s.energy <= plan.lo) attack = false;
    const r = ride(s, plan, attack);
    let ev: ArcadeInputEvent | null = null;
    if (r.swipe) ev = recordInput(events, { t: s.tick + 1, k: SS_INPUT_SWIPE, a: r.swipe, b: 0, c: 0, d: 0 }, game.inputRanges);
    else if (r.sprint !== s.sprint || r.lane !== s.lane) ev = recordInput(events, { t: s.tick + 1, k: SS_INPUT_RIDE, a: r.sprint, b: r.lane, c: 0, d: 0 }, game.inputRanges);
    s = game.step(s, ev);
  }
  return { events, state: s };
}

/** The first plan at 200 on a seed, with its log as the phone sends it and the server's own score; null when no plan gets there. */
export function slipstream4Win(seed: number, level: Level): { plan: RacePlan; raw: string; score: number } | null {
  const game = slipstreamGameFor(level === "normal" ? null : level, REV);
  for (const plan of RACE_PLANS) {
    const { events, state } = slipstream4Ride(seed, level, plan);
    if (game.score(state) < 200) continue;
    const { raw, result } = slipstreamEncodeAndReplay(seed, events, level === "normal" ? null : level, REV);
    return { plan, raw, score: result.flagged ? -1 : result.score };
  }
  return null;
}

const SALT: Record<Level, number> = { easy: 0x5e41, normal: 0x5e42, hard: 0x5e43, expert: 0x5e44 };
function hashSeed(n: number, level: Level): number {
  let x = (n + 1 + SALT[level] * 7919) * 0x9e3779b1;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  x ^= x >>> 16;
  return ((x >>> 0) % 0x7ffffffe) + 1;
}

/** The race the rivals ride is a fair one: all home inside the clock, the winner neither early nor late, none inside another's wheel. */
export function slipstream4Sound(seed: number, level: Level): boolean {
  const lv = slipstreamLevelRules(level, REV);
  const r = slipstreamRivals(seed, level, REV);
  const [lo, hi] = lv.winAt!;
  if (r.first < lo || r.first > hi) return false;
  const dist = slipstreamDist(lv);
  for (let t = 1; t <= r.run; t++)
    for (let i = 0; i < SS_RIVALS; i++)
      for (let j = i + 1; j < SS_RIVALS; j++) {
        const a = rivalAt(r, i, t);
        const b = rivalAt(r, j, t);
        if (a.pos >= dist || b.pos >= dist || a.lat % 256 || b.lat % 256 || a.lat !== b.lat) continue;
        if (Math.abs(a.pos - b.pos) < SS_WHEEL) return false;
      }
  return true;
}

function build(level: Level): { seeds: number[]; dropped: number } {
  const seeds: number[] = [];
  let dropped = 0;
  for (let n = 0; seeds.length < SLIPSTREAM4_DEAL_SIZE; n++) {
    const seed = hashSeed(n, level);
    if (slipstream4Sound(seed, level) && slipstream4Win(seed, level)?.score === 200) seeds.push(seed);
    else dropped++;
  }
  return { seeds, dropped };
}

const fileText = (built: Record<string, { seeds: number[]; dropped: number }>): string => `/**
 * slipstreamRev 4's deal (2 Jan 2027, the difficulty pass): ${SLIPSTREAM4_DEAL_SIZE} seeds a level, each proved by scripts/slipstream4-oracle.ts to
 * score exactly 200 through the server replay. Built by \`bun scripts/slipstream4-oracle.ts --build\`; server-only.
 */
import type { Level } from "@/lib/levels/levels";

export const SLIPSTREAM4_DEALS: Readonly<Record<Level, readonly number[]>> = {
${SLIPSTREAM4_LEVELS.map((l) => `  // ${built[l]!.dropped} dropped.\n  ${l}: [\n${Array.from({ length: Math.ceil(built[l]!.seeds.length / 10) }, (_, i) => `    ${built[l]!.seeds.slice(i * 10, i * 10 + 10).join(", ")},`).join("\n")}\n  ],`).join("\n")}
};

/** The proved seed a room deals for its own random seed at a level. */
export function slipstream4DealSeed(roomSeed: number, level: Level = "normal"): number {
  const list = SLIPSTREAM4_DEALS[level];
  return list[(roomSeed >>> 0) % list.length]!;
}
`;

if (import.meta.main) {
  const args = process.argv.slice(2);
  const level = (args.find((a) => a.startsWith("--level="))?.slice(8) ?? "normal") as Level;
  if (args.includes("--build") || args.includes("--check")) {
    const text = fileText(Object.fromEntries(SLIPSTREAM4_LEVELS.map((l) => [l, build(l)])));
    if (args.includes("--build")) writeFileSync(FILE, text);
    const same = readFileSync(FILE, "utf8") === text;
    console.log(same ? "PASS slipstream4-oracle: the deal is what this builds" : "FAIL slipstream4-oracle: the file differs");
    process.exit(same ? 0 : 1);
  }
  const seeds = args.filter((a) => /^\d+$/.test(a)).map(Number);
  for (const seed of seeds.length ? seeds : Array.from({ length: 20 }, (_, n) => hashSeed(n, level))) {
    const w = slipstream4Win(seed, level);
    console.log(level, seed, slipstream4Sound(seed, level) ? "sound" : "UNSOUND", `rival ${(slipstreamRivals(seed, level, REV).first / 60).toFixed(1)} s`, w ? `${w.score} ${JSON.stringify(w.plan)}` : "no plan at 200");
  }
}
