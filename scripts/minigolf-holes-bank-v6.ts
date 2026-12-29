/**
 * Builds Crazy Golf golfRev 6's hole bank (22 Dec 2026, docs/gameplay/games/minigolf.md; docs/arcade-standard/minigolf.md
 * "golfRev 6"): the golfRev 5 catalogue built as golfRev 6's holes (minigolf.ts mgHoleV6), proved and given its calibrated
 * targets exactly as golfRev 5's bank was (scripts/minigolf-holes-bank-v5.ts): the shot oracle's best route a level, then
 * par, the median of the human-limited elite bot's strokes, never below that route. Easy and Normal are golfRev 5's holes
 * to the unit, so their routes and pars are carried over (compared hole by hole); Hard and Expert are proved afresh.
 *
 * `f` marks what each hole holds (FEATURES), so the Normal deal can bring in every surface, obstacle and shortcut.
 *
 * `--cache=<folder>` keeps each finished hole there, so a stopped build carries on (leave it out for a clean rebuild).
 *
 *   bun scripts/minigolf-holes-bank-v6.ts [--jobs=4] [--check] [--cache=<folder>]
 */
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  mgHoleV5,
  mgHoleV6,
  minigolfCheckpoint,
  minigolfGameFor,
  mgStrokeLimit,
  MG_AIM,
  MG_HOLE_PAUSE,
  MG_INPUT_PUTT,
  MG_LEVEL_NAMES,
  MG_PAUSE,
  MINIGOLF_REV_AGREED,
  type MgHole,
  type MgLevel,
  type MinigolfState,
} from "../src/lib/arcade/minigolf";
import { decodeHoleId, holeIdsForSlot } from "../src/lib/arcade/minigolfHolesV3";
import { templateV5 } from "../src/lib/arcade/minigolfHolesV5";
import { SPORTS_CHECKPOINT_INTERVAL, type SportsCheckpoint } from "../src/lib/arcade/sportsKit";
import { bestRouteV3, type Shot } from "./minigolf-oracle";
import { millPeriodFor, witnessKey, PROOF_TICK, type HoleWitness, type WitnessFile } from "./minigolf-holes-bank";
import { ELITE_FILE_V5, ELITE_RUNS, PAR_MAX, parFromRuns, WITNESS_FILE_V5 } from "./minigolf-holes-bank-v5";
import { botV3 } from "./arcade-skill-bands/bots/minigolfV3";
import { Human, HUMAN_LIMITS } from "./arcade-skill-bands/human";

export const WITNESS_FILE_V6 = new URL("./fixtures/minigolf-holes-witness-v6.json", import.meta.url);
export const ELITE_FILE_V6 = new URL("./fixtures/minigolf-elite-pars-v6.json", import.meta.url);
const BANK_FILE = new URL("../src/lib/duel/minigolfHolesBankV6.server.ts", import.meta.url);
/** The levels whose holes differ from golfRev 5's. */
const FRESH: readonly MgLevel[] = ["hard", "expert"];
/** A person's pause on every stroke of the proof runs: 0.75 s to look and pull after the ball stops or the tee comes up. */
export const HUMAN_PAUSE = 45;

const ALL = [0, 1, 2, 3, 4].flatMap((slot) => holeIdsForSlot(slot));
const slotOf = (id: number) => [0, 1, 2, 3, 4].find((s) => holeIdsForSlot(s).includes(id))!;
const FILLER = [0, 1, 2, 3, 4].map((s) => holeIdsForSlot(s)[0]!);

/** What a hole can hold, a bit each, in this order. */
export const FEATURES = ["windmill", "castle gate", "tunnel", "loop", "bridge", "hill", "banked curve", "ramp", "water", "sand", "cup bowl", "absorbing turf", "spring turf", "bank plate"] as const;
export function featuresOf(id: number, level: MgLevel = "normal"): number {
  const h = mgHoleV6(id, 0, level);
  const t = templateV5(decodeHoleId(id)!.template);
  const mills = h.windmills?.length ?? 0;
  const pad = (k: number) => (h.pads ?? []).some((p) => p.kind === k);
  const has = [mills > 0, (t.gates ?? []).some((g) => g[0] === "castle"), !!h.tunnels?.length, !!h.loops?.length, !!h.bridges?.length, !!h.hills?.length, !!h.curves?.length, h.slopes.length > 0, !!t.ponds?.length, !!t.sands?.length, !!t.bowls?.length, pad(1), pad(2), pad(3)];
  return has.reduce((m, v, i) => m | ((v ? 1 : 0) << i), 0);
}

function proveHole(id: number): { id: number; witness: Record<string, HoleWitness> } | { id: number; dropped: string } {
  const witness: Record<string, HoleWitness> = {};
  for (const level of FRESH) {
    const r = bestRouteV3(mgHoleV6(id, 0, level) as MgHole, 4, 14, PROOF_TICK);
    if (!r) return { id, dropped: `no route (${level})` };
    if (r.strokes > 4) return { id, dropped: `best route ${r.strokes} (${level})` };
    witness[witnessKey(id, level)] = { shots: (r.putts as Shot[]).map((p) => [p.k ?? MG_INPUT_PUTT, p.a, p.b, p.c, p.w ?? 0]), holed: r.holedTick! };
  }
  return { id, witness };
}

/** One human-limited elite run on hole `id` alone (the first hole of a course): its strokes. */
export function eliteStrokesV6(id: number, level: MgLevel, run: number): number {
  const holes = [id, ...FILLER.slice(1)];
  const base = minigolfGameFor([PAR_MAX, PAR_MAX, PAR_MAX, PAR_MAX, PAR_MAX], MINIGOLF_REV_AGREED, { holes, level });
  const game = { ...base, isOver: (s: MinigolfState) => s.over === 1 || s.hole > 0 || s.phase === MG_PAUSE };
  const seed = (id * 7919 + MG_LEVEL_NAMES.indexOf(level) * 104729 + run * 15485863) >>> 0;
  const out = botV3({ game, seed, rev: MINIGOLF_REV_AGREED, human: new Human("minigolf", seed, "elite", HUMAN_LIMITS), fixes: true }) as { state: MinigolfState };
  const s = out.state;
  return s.holed[0] ? s.taken[0]! : mgStrokeLimit(MINIGOLF_REV_AGREED, PAR_MAX, level);
}

const hasMill = (id: number, level: MgLevel) => (mgHoleV6(id, 0, level).windmills?.length ?? 0) > 0;

/**
 * Plays five holes' routes back to back on the real game (the phone's recording path), a person's pause before every
 * stroke. On a windmill hole the pause is rounded up to whole turns of the sails, so each stroke meets the sails as proved.
 */
export function playCourseV6(holes: readonly number[], pars: readonly number[], level: MgLevel, w: WitnessFile, pause = HUMAN_PAUSE): { events: ArcadeInputEvent[]; state: MinigolfState; checkpoints: SportsCheckpoint[]; holeTicks: number[] } {
  const game = minigolfGameFor(pars, MINIGOLF_REV_AGREED, { holes, level });
  const P = millPeriodFor(level);
  let s = game.init(1);
  const events: ArcadeInputEvent[] = [];
  const byTick = new Map<number, ArcadeInputEvent>();
  const checkpoints: SportsCheckpoint[] = [];
  const holeTicks: number[] = [];
  let hole = -1;
  let next = 0;
  let due = -1;
  let from = 0;
  while (!game.isOver(s)) {
    if (s.hole !== hole) {
      if (hole >= 0) holeTicks.push(s.tick - from);
      from = s.tick;
      hole = s.hole;
      next = 0;
      due = -1;
    }
    const t = s.tick + 1;
    const wit = w[witnessKey(holes[s.hole]!, level)];
    if (s.phase === MG_AIM && wit && next < wit.shots.length) {
      const [k, a, b, c, wait] = wit.shots[next]!;
      if (due < 0) {
        const mill = (s.course[s.hole]!.windmills?.length ?? 0) > 0;
        if (next === 0) {
          const ta = t + pause;
          due = (mill ? ta + ((((PROOF_TICK - ta) % P) + P) % P) : ta) + wait;
        } else due = t + wait + (mill ? Math.ceil(Math.max(0, pause - wait) / P) * P : Math.max(0, pause - wait));
      }
      if (t >= due) {
        recordInput(events, { t, k, a, b, c, d: 0 }, game.inputRanges);
        byTick.set(t, events[events.length - 1]!);
        next++;
        due = -1;
      }
    }
    s = game.step(s, byTick.get(t) ?? null);
    if (s.tick % SPORTS_CHECKPOINT_INTERVAL === 0) checkpoints.push(minigolfCheckpoint(s));
  }
  holeTicks.push(s.tick - from);
  return { events, state: s, checkpoints, holeTicks };
}

/** A hole's worst time in any course with a person's pauses (ticks, the pause before the next tee included). */
export function witnessTicksV6(w: WitnessFile, id: number, level: MgLevel): number {
  const wit = w[witnessKey(id, level)]!;
  const P = hasMill(id, level) ? millPeriodFor(level) : 1;
  const later = wit.shots.slice(1).reduce((a, s) => a + Math.ceil(Math.max(0, HUMAN_PAUSE - s[4]) / P) * P, 0);
  return wit.holed - PROOF_TICK + 1 + HUMAN_PAUSE + later + (P - 1) + MG_HOLE_PAUSE;
}

interface Row {
  id: number;
  pars: number[];
  best: number[];
  t: number[];
  f: number;
}

function bankBody(bySlot: Row[][]): string {
  const total = bySlot.reduce((a, s) => a + s.length, 0);
  const rows = bySlot
    .map((slot, i) => `  // Slot ${i + 1}: ${slot.length} holes.\n  [\n${slot.map((e) => `    { id: ${e.id}, pars: [${e.pars.join(", ")}], best: [${e.best.join(", ")}], t: [${e.t.join(", ")}], f: ${e.f} },`).join("\n")}\n  ],`)
    .join("\n");
  return `/**
 * Crazy Golf golfRev 6's hole bank (22 Dec 2026, the agreed gameplay decisions): ${total} holes built as golfRev 6's holes
 * (minigolf.ts mgHoleV6), each with a route the shot oracle proved at every level (scripts/fixtures/
 * minigolf-holes-witness-v6.json). Per level (Easy, Normal, Hard, Expert): \`pars\`, the calibrated target (the human-limited
 * elite bot's median strokes, never below the proved route, at most ${PAR_MAX}); \`best\`, the proved route's strokes; \`t\`, that
 * route's worst time in any course with a person's 0.75 s pause before every stroke (ticks); \`f\`, what the hole holds
 * (${FEATURES.join(", ")}: a bit each). Any five holes fit the 90 s at every level (minigolf-v6-check), so
 * every course the deal can make reaches 200. Built by \`bun scripts/minigolf-holes-bank-v6.ts\`. Server-only.
 */
export interface MinigolfHoleEntryV6 {
  id: number;
  pars: readonly number[];
  best: readonly number[];
  t: readonly number[];
  f: number;
}

/** Every feature bit: what a Normal course has to bring in between its five holes. */
export const MG_V6_ALL_FEATURES = ${(1 << FEATURES.length) - 1};

export const MINIGOLF_HOLES_BANK_V6: readonly (readonly MinigolfHoleEntryV6[])[] = [
${rows}
];
`;
}

/** The rows a stopped build left in the cache (none without one). */
const cacheFile = (mode: string) => (CACHE ? `${CACHE}/${mode.replace("--child-", "")}.jsonl` : null);
function cached(mode: string): string[] {
  const f = cacheFile(mode);
  return f && existsSync(f) ? readFileSync(f, "utf8").split("\n").filter((l) => l.startsWith("{")) : [];
}
function emit(mode: string, row: unknown): void {
  const line = JSON.stringify(row);
  const f = cacheFile(mode);
  if (f) appendFileSync(f, line + "\n");
  console.log(line);
}

async function fanOut(mode: string, jobs: number): Promise<string[]> {
  const before = cached(mode);
  const outs = await Promise.all(
    Array.from({ length: jobs }, async (_, part) => {
      const proc = Bun.spawn(["bun", new URL(import.meta.url).pathname, mode, `--part=${part}`, `--jobs=${jobs}`, `--had=${before.length}`, ...(CACHE ? [`--cache=${CACHE}`] : [])], { stdout: "pipe", stderr: "inherit" });
      return await new Response(proc.stdout).text();
    }),
  );
  return [...before, ...outs.flatMap((o) => o.split("\n").filter((l) => l.startsWith("{")))];
}

const args = process.argv.slice(2);
const JOBS = Number(args.find((a) => a.startsWith("--jobs="))?.slice(7) ?? 4);
const CACHE = args.find((a) => a.startsWith("--cache="))?.slice(8) ?? null;
const HAD = Number(args.find((a) => a.startsWith("--had="))?.slice(6) ?? 0);
const PART = Number(args.find((a) => a.startsWith("--part="))?.slice(7) ?? 0);

if (import.meta.main && args.includes("--child-prove")) {
  // The parent says how many cached rows there were at the start, so the parts agree on what is left.
  const had = new Set(cached("--child-prove").slice(0, HAD).map((l) => (JSON.parse(l) as { id: number }).id));
  const left = ALL.filter((id) => !had.has(id));
  for (let i = PART; i < left.length; i += JOBS) emit("--child-prove", proveHole(left[i]!));
} else if (import.meta.main && args.includes("--child-elite")) {
  const witness = JSON.parse(readFileSync(WITNESS_FILE_V6, "utf8")) as WitnessFile;
  const ids = ALL.filter((id) => MG_LEVEL_NAMES.every((lv) => witness[witnessKey(id, lv)]));
  const had = new Set(cached("--child-elite").slice(0, HAD).map((l) => (JSON.parse(l) as { id: number }).id));
  const left = ids.filter((id) => !had.has(id));
  for (let i = PART; i < left.length; i += JOBS) emit("--child-elite", { id: left[i]!, runs: FRESH.map((lv) => Array.from({ length: ELITE_RUNS }, (_, r) => eliteStrokesV6(left[i]!, lv, r))) });
} else if (import.meta.main) {
  const started = Date.now();
  const CHECK = args.includes("--check");
  const v5 = JSON.parse(readFileSync(WITNESS_FILE_V5, "utf8")) as WitnessFile;
  const elite5 = JSON.parse(readFileSync(ELITE_FILE_V5, "utf8")) as Record<string, number[]>;
  let witness: WitnessFile = {};
  for (const r of (await fanOut("--child-prove", JOBS)).map((l) => JSON.parse(l) as ReturnType<typeof proveHole>)) {
    if ("dropped" in r) {
      console.log(`hole ${r.id}: dropped (${r.dropped})`);
      continue;
    }
    if (!v5[witnessKey(r.id, "normal")]) continue;
    for (const lv of ["easy", "normal"] as const) {
      if (JSON.stringify(mgHoleV5(r.id, 0, lv)) !== JSON.stringify(mgHoleV6(r.id, 0, lv))) throw new Error(`hole ${r.id} ${lv} is not golfRev 5's`);
      r.witness[witnessKey(r.id, lv)] = v5[witnessKey(r.id, lv)]!;
    }
    Object.assign(witness, r.witness);
  }
  witness = Object.fromEntries(Object.entries(witness).sort(([a], [b]) => a.localeCompare(b, "en", { numeric: true })));
  const wjson = JSON.stringify(witness) + "\n";
  if (CHECK && readFileSync(WITNESS_FILE_V6, "utf8") !== wjson) {
    console.log("FAIL: the golfRev 6 routes differ from a rebuild");
    process.exit(1);
  }
  if (!CHECK) writeFileSync(WITNESS_FILE_V6, wjson);
  console.log(`proof pass: ${((Date.now() - started) / 1000).toFixed(0)} s`);
  const eliteFile: Record<string, number[]> = {};
  const bySlot: Row[][] = [[], [], [], [], []];
  for (const e of (await fanOut("--child-elite", JOBS)).map((l) => JSON.parse(l) as { id: number; runs: number[][] }).sort((a, b) => a.id - b.id)) {
    const runs = MG_LEVEL_NAMES.map((lv) => (FRESH.includes(lv) ? e.runs[FRESH.indexOf(lv)]! : elite5[witnessKey(e.id, lv)]!));
    MG_LEVEL_NAMES.forEach((lv, i) => (eliteFile[witnessKey(e.id, lv)] = runs[i]!));
    const best = MG_LEVEL_NAMES.map((lv) => witness[witnessKey(e.id, lv)]!.shots.length);
    bySlot[slotOf(e.id)]!.push({ id: e.id, pars: runs.map((r, i) => parFromRuns(r, best[i]!)), best, t: MG_LEVEL_NAMES.map((lv) => witnessTicksV6(witness, e.id, lv)), f: featuresOf(e.id) });
  }
  const body = bankBody(bySlot);
  const ejson = JSON.stringify(eliteFile) + "\n";
  MG_LEVEL_NAMES.forEach((lv, i) => console.log(`${lv}: the slowest five holes ${(bySlot.reduce((a, s) => a + Math.max(...s.map((e) => e.t[i]!)), 0) / 60).toFixed(1)} s, pars ${[1, 2, 3, 4, 5, 6].map((p) => bySlot.flat().filter((e) => e.pars[i] === p).length).join("/")}`));
  if (CHECK) {
    const same = readFileSync(BANK_FILE, "utf8") === body && readFileSync(ELITE_FILE_V6, "utf8") === ejson;
    console.log(same ? "PASS: the golfRev 6 hole bank rebuilds byte for byte" : "FAIL: the golfRev 6 hole bank differs from a rebuild");
    process.exit(same ? 0 : 1);
  }
  writeFileSync(BANK_FILE, body);
  writeFileSync(ELITE_FILE_V6, ejson);
  console.log(`${bySlot.map((s) => s.length).join("/")} holes a slot in ${((Date.now() - started) / 1000).toFixed(0)} s`);
}
