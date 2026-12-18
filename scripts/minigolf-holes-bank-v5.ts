/**
 * Builds Crazy Golf golfRev 5's hole bank (the signed Sports redesign, gallery #715, Dec 2026; docs/arcade-standard/
 * minigolf.md "golfRev 5"). Two passes over every hole in the catalogue (minigolfHolesV3.ts ids, built as golfRev 5's
 * holes by minigolf.ts mgHoleV5: the redundant obstacles cut, the landing pads laid):
 *
 * 1. **Proof.** The shot oracle (scripts/minigolf-oracle.ts bestRouteV3: putts, chips and chips aimed at the pads, on the
 *    sim's clock) finds each hole's best route at each level; a hole is kept when every level has one of at most 4
 *    strokes. Its witness goes to scripts/fixtures/minigolf-holes-witness-v5.json.
 * 2. **Par** (Joe, 18 Dec 2026: par is what a strong human-limit player scores). The skill-band elite bot held to
 *    HUMAN_LIMITS (scripts/arcade-skill-bands/bots/minigolfV3.ts, reading the golfRev 5 witnesses) plays the hole
 *    ELITE_RUNS times at each level from its first tee shot; par is the median of its strokes (a run that runs out of
 *    strokes counts its limit), never below the proven best route and at most 6. The runs go to
 *    scripts/fixtures/minigolf-elite-pars-v5.json.
 *
 * The bank (src/lib/duel/minigolfHolesBankV5.server.ts) lists the kept holes by slot with their pars, best routes and
 * witness times per level; `playCourseV5` plays five witnesses back to back, and crazy-golf-v5-check proves every course
 * the deal can make scores 200 at every level through the server's replay.
 *
 *   bun scripts/minigolf-holes-bank-v5.ts [--jobs=4] [--check] [--pars-only]
 *
 * `--pars-only` keeps the stored witnesses and re-runs pass 2. `--check` rebuilds (both passes) and compares byte for byte.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  mgHoleV5,
  minigolfCheckpoint,
  minigolfGameFor,
  mgStrokeLimit,
  MG_AIM,
  MG_HOLE_PAUSE,
  MG_INPUT_PUTT,
  MG_LEVEL_NAMES,
  MG_PAUSE,
  MINIGOLF_REV_SIG,
  type MgLevel,
  type MinigolfState,
} from "../src/lib/arcade/minigolf";
import { holeIdsForSlot } from "../src/lib/arcade/minigolfHolesV3";
import { SPORTS_CHECKPOINT_INTERVAL, type SportsCheckpoint } from "../src/lib/arcade/sportsKit";
import { bestRouteV3, type Shot } from "./minigolf-oracle";
import { millPeriodFor, witnessKey, PROOF_TICK, type HoleWitness, type WitnessFile } from "./minigolf-holes-bank";
import { botV3 } from "./arcade-skill-bands/bots/minigolfV3";
import { Human, HUMAN_LIMITS } from "./arcade-skill-bands/human";

export const WITNESS_FILE_V5 = new URL("./fixtures/minigolf-holes-witness-v5.json", import.meta.url);
export const ELITE_FILE_V5 = new URL("./fixtures/minigolf-elite-pars-v5.json", import.meta.url);
const BANK_FILE = new URL("../src/lib/duel/minigolfHolesBankV5.server.ts", import.meta.url);
/** The realistic elite's runs a hole and level (par is their median). */
export const ELITE_RUNS = 5;
/** The highest par a hole carries (the sim clamps a stored par to 1–6). */
export const PAR_MAX = 6;

const ALL = [0, 1, 2, 3, 4].flatMap((slot) => holeIdsForSlot(slot));
const slotOf = (id: number) => [0, 1, 2, 3, 4].find((s) => holeIdsForSlot(s).includes(id))!;
/** A filler hole for the other four places when one hole is played on its own (never reached: the run stops after hole 1). */
const FILLER = [0, 1, 2, 3, 4].map((s) => holeIdsForSlot(s)[0]!);

function proveHole(id: number): { id: number; witness: Record<string, HoleWitness> } | { id: number; dropped: string } {
  const witness: Record<string, HoleWitness> = {};
  const done = new Map<string, HoleWitness>();
  for (const level of MG_LEVEL_NAMES) {
    const h = mgHoleV5(id, 0, level);
    const sig = JSON.stringify(h);
    let w = done.get(sig);
    if (!w) {
      const r = bestRouteV3(h, 4, 14, PROOF_TICK);
      if (!r) return { id, dropped: `no route (${level})` };
      if (r.strokes > 4) return { id, dropped: `best route ${r.strokes} (${level})` };
      w = { shots: (r.putts as Shot[]).map((p) => [p.k ?? MG_INPUT_PUTT, p.a, p.b, p.c, p.w ?? 0]), holed: r.holedTick! };
      done.set(sig, w);
    }
    witness[witnessKey(id, level)] = w;
  }
  return { id, witness };
}

/** One realistic-elite run on hole `id` alone (the first hole of a course, the run stopping when it ends): its strokes. */
export function eliteStrokes(id: number, level: MgLevel, run: number): number {
  const holes = [id, ...FILLER.slice(1)];
  const base = minigolfGameFor([PAR_MAX, PAR_MAX, PAR_MAX, PAR_MAX, PAR_MAX], MINIGOLF_REV_SIG, { holes, level });
  const game = { ...base, isOver: (s: MinigolfState) => s.over === 1 || s.hole > 0 || s.phase === MG_PAUSE };
  const seed = (id * 7919 + MG_LEVEL_NAMES.indexOf(level) * 104729 + run * 15485863) >>> 0;
  const out = botV3({ game, seed, rev: MINIGOLF_REV_SIG, human: new Human("minigolf", seed, "elite", HUMAN_LIMITS), fixes: true }) as { state: MinigolfState };
  const s = out.state;
  return s.holed[0] ? s.taken[0]! : mgStrokeLimit(MINIGOLF_REV_SIG, PAR_MAX, level);
}

/** Par from the elite's runs: their median, never below the best route, at most PAR_MAX. */
export function parFromRuns(runs: readonly number[], best: number): number {
  const sorted = [...runs].sort((a, b) => a - b);
  const med = sorted[Math.floor(sorted.length / 2)]!;
  return Math.min(PAR_MAX, Math.max(best, med));
}

/** A hole's witness time at a level, the worst inside any course (ticks): as golfRev 3's (minigolf-holes-bank.ts). */
export function witnessTicksV5(w: WitnessFile, id: number, level: MgLevel): number {
  const mill = (mgHoleV5(id, 0, level).windmills?.length ?? 0) > 0;
  return w[witnessKey(id, level)]!.holed - PROOF_TICK + 1 + (mill ? millPeriodFor(level) - 1 : 0) + MG_HOLE_PAUSE;
}

/** Plays five holes' golfRev 5 witnesses back to back on the real game (the phone's recording path), as playCourseV3. */
export function playCourseV5(holes: readonly number[], pars: readonly number[], level: MgLevel, w: WitnessFile): { events: ArcadeInputEvent[]; state: MinigolfState; checkpoints: SportsCheckpoint[] } {
  const game = minigolfGameFor(pars, MINIGOLF_REV_SIG, { holes, level });
  const P = millPeriodFor(level);
  let s = game.init(1);
  const events: ArcadeInputEvent[] = [];
  const byTick = new Map<number, ArcadeInputEvent>();
  const checkpoints: SportsCheckpoint[] = [];
  let hole = -1;
  let next = 0;
  let aimSince = -1;
  let first = -1;
  while (!game.isOver(s)) {
    if (s.hole !== hole) {
      hole = s.hole;
      next = 0;
      first = -1;
    }
    const t = s.tick + 1;
    if (s.phase !== MG_AIM) aimSince = -1;
    else if (aimSince < 0) aimSince = s.tick;
    const wit = w[witnessKey(holes[s.hole]!, level)];
    if (s.phase === MG_AIM && wit && next < wit.shots.length) {
      const [k, a, b, c, wait] = wit.shots[next]!;
      let due = aimSince + 1 + wait;
      if (next === 0) {
        if (first < 0) {
          const ta = aimSince + 1;
          const mill = (s.course[s.hole]!.windmills?.length ?? 0) > 0;
          first = mill ? ta + ((((PROOF_TICK - ta) % P) + P) % P) : ta;
        }
        due = first + wait;
      }
      if (t >= due) {
        recordInput(events, { t, k, a, b, c, d: 0 }, game.inputRanges);
        byTick.set(t, events[events.length - 1]!);
        next++;
        aimSince = -1;
      }
    }
    s = game.step(s, byTick.get(t) ?? null);
    if (s.tick % SPORTS_CHECKPOINT_INTERVAL === 0) checkpoints.push(minigolfCheckpoint(s));
  }
  return { events, state: s, checkpoints };
}

export interface BankRowV5 {
  id: number;
  pars: number[];
  best: number[];
  t: number[];
}

function bankBody(bySlot: BankRowV5[][], tried: number): string {
  const rows = bySlot
    .map((slot, i) => `  // Slot ${i + 1}: ${slot.length} holes.\n  [\n${slot.map((e) => `    { id: ${e.id}, pars: [${e.pars.join(", ")}], best: [${e.best.join(", ")}], t: [${e.t.join(", ")}] },`).join("\n")}\n  ],`)
    .join("\n");
  const total = bySlot.reduce((a, s) => a + s.length, 0);
  return `/**
 * Crazy Golf golfRev 5's hole bank (the signed Sports redesign, gallery #715, Dec 2026): ${total} holes (of ${tried} in the
 * catalogue) built as golfRev 5's holes (minigolf.ts mgHoleV5: the redundant obstacles cut, the landing pads laid), each
 * with a route the shot oracle proved at every level (scripts/fixtures/minigolf-holes-witness-v5.json). Per level (Easy,
 * Normal, Hard, Expert): \`pars\`, the realistic elite's median score on the hole (the skill-band elite bot under
 * HUMAN_LIMITS, ${ELITE_RUNS} runs, scripts/fixtures/minigolf-elite-pars-v5.json; never below the best route, at most ${PAR_MAX});
 * \`best\`, the proven route's strokes; \`t\`, the witness's worst time in a course (ticks). The deal
 * (sports.server.ts pickMinigolfHolesV5) keeps a course's witnesses within the level's Speed time and under par on enough
 * holes, so every dealt course scores 200 through the server's replay (crazy-golf-v5-check). Built by
 * \`bun scripts/minigolf-holes-bank-v5.ts\`. Server-only.
 */
export interface MinigolfHoleEntryV5 {
  /** The hole's catalogue id (minigolfHolesV3.ts). */
  id: number;
  /** Par at Easy, Normal, Hard and Expert (the realistic elite's median). */
  pars: readonly number[];
  /** The proven best route's strokes at each level. */
  best: readonly number[];
  /** The witness's worst time in a course at each level (ticks). */
  t: readonly number[];
}

export const MINIGOLF_HOLES_BANK_V5: readonly (readonly MinigolfHoleEntryV5[])[] = [
${rows}
];
`;
}

async function fanOut(mode: string, jobs: number): Promise<string[]> {
  const outs = await Promise.all(
    Array.from({ length: jobs }, async (_, part) => {
      const proc = Bun.spawn(["bun", new URL(import.meta.url).pathname, mode, `--part=${part}`, `--jobs=${jobs}`], { stdout: "pipe", stderr: "inherit" });
      return await new Response(proc.stdout).text();
    }),
  );
  return outs.flatMap((o) => o.split("\n").filter((l) => l.startsWith("{")));
}

const args = process.argv.slice(2);
const JOBS = Number(args.find((a) => a.startsWith("--jobs="))?.slice(7) ?? 4);
const PART = Number(args.find((a) => a.startsWith("--part="))?.slice(7) ?? 0);

if (import.meta.main && args.includes("--child-prove")) {
  for (let i = PART; i < ALL.length; i += JOBS) console.log(JSON.stringify(proveHole(ALL[i]!)));
} else if (import.meta.main && args.includes("--child-elite")) {
  const witness = JSON.parse(readFileSync(WITNESS_FILE_V5, "utf8")) as WitnessFile;
  const ids = ALL.filter((id) => MG_LEVEL_NAMES.every((lv) => witness[witnessKey(id, lv)]));
  for (let i = PART; i < ids.length; i += JOBS) {
    const id = ids[i]!;
    console.log(JSON.stringify({ id, runs: MG_LEVEL_NAMES.map((lv) => Array.from({ length: ELITE_RUNS }, (_, r) => eliteStrokes(id, lv, r))) }));
  }
} else if (import.meta.main) {
  const started = Date.now();
  const CHECK = args.includes("--check");
  let witness: WitnessFile = {};
  if (args.includes("--pars-only")) witness = JSON.parse(readFileSync(WITNESS_FILE_V5, "utf8")) as WitnessFile;
  else {
    const proved = (await fanOut("--child-prove", JOBS)).map((l) => JSON.parse(l) as ReturnType<typeof proveHole>).sort((a, b) => a.id - b.id);
    for (const r of proved) {
      if ("dropped" in r) console.log(`hole ${r.id}: dropped (${r.dropped})`);
      else Object.assign(witness, r.witness);
    }
    witness = Object.fromEntries(Object.entries(witness).sort(([a], [b]) => a.localeCompare(b, "en", { numeric: true })));
    if (!CHECK) writeFileSync(WITNESS_FILE_V5, JSON.stringify(witness) + "\n");
    console.log(`proof pass: ${((Date.now() - started) / 1000).toFixed(0)} s`);
  }
  const elite = (await fanOut("--child-elite", JOBS)).map((l) => JSON.parse(l) as { id: number; runs: number[][] }).sort((a, b) => a.id - b.id);
  const eliteFile: Record<string, number[]> = {};
  const bySlot: BankRowV5[][] = [[], [], [], [], []];
  for (const e of elite) {
    const best = MG_LEVEL_NAMES.map((lv) => witness[witnessKey(e.id, lv)]!.shots.length);
    MG_LEVEL_NAMES.forEach((lv, i) => (eliteFile[witnessKey(e.id, lv)] = e.runs[i]!));
    bySlot[slotOf(e.id)]!.push({
      id: e.id,
      pars: MG_LEVEL_NAMES.map((_, i) => parFromRuns(e.runs[i]!, best[i]!)),
      best,
      t: MG_LEVEL_NAMES.map((lv) => witnessTicksV5(witness, e.id, lv)),
    });
  }
  for (let i = 0; i < 5; i++) console.log(`slot ${i + 1}: ${bySlot[i]!.length} holes`);
  const body = bankBody(bySlot, ALL.length);
  const ejson = JSON.stringify(eliteFile) + "\n";
  const wjson = JSON.stringify(witness) + "\n";
  if (CHECK) {
    const same = readFileSync(BANK_FILE, "utf8") === body && readFileSync(ELITE_FILE_V5, "utf8") === ejson && readFileSync(WITNESS_FILE_V5, "utf8") === wjson;
    console.log(same ? "PASS: the golfRev 5 hole bank rebuilds byte for byte" : "FAIL: the golfRev 5 hole bank differs from a rebuild");
    process.exit(same ? 0 : 1);
  }
  writeFileSync(BANK_FILE, body);
  writeFileSync(ELITE_FILE_V5, ejson);
  console.log(`${ALL.length} holes in ${((Date.now() - started) / 1000).toFixed(0)} s; kept ${bySlot.reduce((a, s) => a + s.length, 0)}`);
}
