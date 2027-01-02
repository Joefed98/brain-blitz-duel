/**
 * The runs the arcade playthrough plays (docs/audit-dec24/playthrough-arcade.md). A tool, not a check. For a dealt puzzle:
 *
 *   strong  the deal's own proved run (each game's stored witness or oracle);
 *   weak    the same run left at about half way, the hands off after that, so the clock or the game ends it;
 *   early   whatever play loses this deal soonest (nothing after a first input, a held or repeated control, random input),
 *           tried on the server's own sim (src/lib/replay/steppers.ts).
 *
 * Everything is worked out in Node on the puzzle the server dealt; the page plays the log through the dev-only hook
 * (src/lib/arcade/auditInput.ts), so the run, its log and the server's grade are an ordinary round's.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { readFileSync } from "node:fs";

import { decodeInputEvents, type ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import type { PuzzleData } from "../../../src/lib/duel/types";
import { puzzleLevel } from "../../../src/lib/levels/levels";
import { followSourceFor, parseRun } from "../../../src/lib/replay/steppers";

export type RunKind = "strong" | "weak" | "early";
export interface RunLog {
  events?: ArcadeInputEvent[];
  taps?: number[];
}
export interface PlannedRun extends RunLog {
  kind: RunKind;
  /** The sim's own score and end for this log, in Node. */
  score: number;
  ticks: number;
  runTicks: number;
  /** The state's `ended` field, where the game has one. */
  ended: unknown;
  how: string;
}

type Seeded = PuzzleData & { seed: number };
const full = (events: readonly any[]): ArcadeInputEvent[] => events.map((e) => ({ t: e.t, k: e.k, a: e.a ?? 0, b: e.b ?? 0, c: e.c ?? 0, d: e.d ?? 0 }));
const ofRaw = (raw: string) => full(decodeInputEvents(parseRun(raw).inputField));
const wins = async (file: string, level: string, seed: number) => {
  const rows = (await import(file)).readWins()[level] as { seed: number; raw: string }[];
  const row = rows.find((w) => w.seed === seed);
  if (!row) throw new Error(`no stored win on ${level} seed ${seed}`);
  return { events: ofRaw(row.raw) };
};
const bank = async (file: string, name: string, level: string, seed: number) => ({ events: full(decodeInputEvents((await import(file))[name].solve(seed, level) ?? "")) });
const recipe = async (type: string, puzzle: PuzzleData): Promise<RunLog> => (await import(`../../shots/round-ends/${type}`)).default.win.audit(puzzle);
const gameplay = async (dir: string, type: string, level: string, seed: number) => {
  const { proof } = await import(`../../${dir}/${type}`);
  const events = proof.oracle(level, seed);
  if (!events) throw new Error(`no oracle run on ${level} seed ${seed}`);
  return { events: full(events) };
};

const STRONG: Record<string, (p: any, level: any, seed: number) => Promise<RunLog> | RunLog> = {
  hover: async (p, l, s) => ({ events: full((await import("../../hoverSkim-proof")).hoverSkimBestRun(s, l, p.raceBest).events) }),
  breaker: async (_p, l, s) => { const r: any = (await import("../../breaker17-oracle")).breaker17Oracle(s, l); return { events: full(r.events ?? ofRaw(r.raw)) }; },
  rally: (_p, l, s) => wins("../../rally17-deal", l, s),
  wavefront: (_p, l, s) => wins("../../wavefront19-deal", l, s),
  burst: (_p, l, s) => wins("../../burst18-deal", l, s),
  cross: (_p, l, s) => wins("../../cross18-deal", l, s),
  pinball: (_p, l, s) => wins("../../pinball13-deal", l, s),
  beat: async (_p, l, s) => ({ events: full((await import("../../beat-song-player")).playEvents(s, l)) }),
  snake: async (_p, l, s) => ({ events: full((await import("../../meteor-rush-deal")).readRushWitnesses().witnesses.find((w: any) => w.level === l && w.seed === s)!.events) }),
  blockfall: async (_p, l, s) => { const r: any = (await import("../../blockzone6-oracle")).blockzone6OracleRun(s, l); return { events: full(r.events) }; },
  goldrush: async (_p, l, s) => { const r: any = (await import("../../goldrush2-oracle")).goldrush2OracleRun(s, l, 3 as never); return { events: full(r.events) }; },
  fragile: async (p, l, s) => ({ events: full((await import("../../fragile-player")).fragileOracle(s, l, (p as { fragileRev?: 1 | 2 }).fragileRev)!.events) }),
  bringdown: async (p, l, s) => ({ events: full((await import("../../bringdown-player")).bringdownOracle(s, l, (p as { bringdownRev?: 1 | 2 }).bringdownRev)!.events) }),
  touchdown: async (_p, l, s) => { const r: any = (await import("../../touchdown2-oracle")).touchdown2OracleRun(s, l); return { events: full(r.events) }; },
  pastlives: async (p, l, s) => ({ events: full((await import("../../pastlives-oracle")).pastOracleEvents(s, l, 6, p.pastRev).events) }),
  sender: async (p, l, s) => p.senderRev === 3 ? { events: (await import("../../sender-volley-runs")).volleyWin(s, l as never).events } : ({ events: ofRaw((await import("../../sender-oracle")).senderOracleRun(s, l, 3, 260, p.senderRev).answer) }),
  swallow: async (_p, l, s) => ({ events: full((await import("../../space-runs")).swallowProof(s, l)) }),
  flail: async (_p, l, s) => ({ events: full((await import("../../space-runs")).flailProof(s, l)) }),
  bullseye: (_p, l, s) => gameplay("sports-gameplay", "bullseye", l, s),
  bintoss: (_p, l, s) => gameplay("sports-controls", "bintoss", l, s),
  alleyroll: (_p, l, s) => gameplay("sports-gameplay", "alleyroll", l, s),
  landing: (p) => recipe("landing", p),
  curling: (_p, l, s) => gameplay("sports-controls", "curling", l, s),
  freekick: (_p, l, s) => gameplay("sports-controls", "freekick", l, s),
  downhill: (_p, l, s) => gameplay("downhill-race", "proof", l, s),
  minigolf: async (p, l) => {
    const { playCourseV7 } = await import("../../minigolf-v7-play");
    const { WITNESS_FILE_V6 } = await import("../../minigolf-holes-bank-v6");
    return { events: full(playCourseV7(p.holes, p.pars, l, JSON.parse(readFileSync(WITNESS_FILE_V6, "utf8"))).events) };
  },
  pool: async (_p, l, s) => {
    const { playV8, POOL_WITNESS_V8 } = await import("../../pool-bank-v8");
    const shots = (JSON.parse(readFileSync(POOL_WITNESS_V8, "utf8"))[`${l}:${s}`] as number[][]).map(([a, b, c, d]) => ({ a: a!, b: b!, c: c!, d: d! }));
    return { events: ofRaw(playV8(s, shots, l).raw) };
  },
  homerun: async (_p, l, s) => ({ events: full((await import("../../homerun-v10-oracle")).oracleRunV10(s, l).events) }),
  racing: async (p, _l, s) => ({ events: full((await import("../../racing-oracle")).oracleRun(s, 6, p.racingLevel ?? null)) }),
  stampede: async (p, l, s) => ({ events: full((await import("../../stampede-players")).stampedeProof(s, l, p.stampedeRev)) }),
  slipstream: async (_p, l, s) => {
    const { planOf, readWitness } = await import("../../slipstream-witness-v2");
    const row = (readWitness() as any)[l].find((r: number[]) => r[0] === s);
    return { events: full((await import("../../slipstream-oracle")).slipstreamRideEvents(s, planOf(row), l, 2).events) };
  },
  puckrush: async (_p, l, s) => { const r: any = (await import("../../puckrush-oracle")).puckRushOracleRun(s, l, 3); return { events: full(r.events ?? ofRaw(r.raw)) }; },
  freecell: (p) => recipe("freecell", p),
  mahjong: (p) => recipe("mahjong", p),
  tripeaks: (p) => recipe("tripeaks", p),
  fivehands: (p) => recipe("fivehands", p),
  rummy: (p) => recipe("rummy", p),
  flip: async (_p, l, s) => ({ events: full((await import("../../flip-race/best")).bestRun(l as never, s)) }),
  swing: async (p) => {
    const { swingRaceInit, SWING_REV_HERO } = await import("../../../src/lib/arcade/swingRace");
    return { events: full((await import("../../swing-race-oracle")).swingRacePlan(swingRaceInit(p.seed, puzzleLevel(p) as never, SWING_REV_HERO)).events) };
  },
  ricochet: async (p, l, s) => ({ events: full((await import("../../moon-race-oracle")).moonRacePlan(s, l, 40, 12, p.ricoRev).events) }),
  bastion: async (_p, l, s) => { const b = await import("../../bastion-valley-oracle"); return { events: full(b.valleyRun(s, l, b.PROOF_HANDS).events) }; },
  skyline: async (_p, l, s) => ({ taps: [...(await import("../../skyline-pairs-deal")).pairsOracle(s, l).taps] }),
  orbit: async (p) => {
    const { orbitStartForPuzzle } = await import("../../../src/lib/arcade/orbitRev3");
    return { events: full((await import("../../orbit-race-oracle")).racePlan(orbitStartForPuzzle(p)!() as never)!.events) };
  },
  nightshift: async (_p, l, s) => { const r: any = (await import("../../nightshift-oracle")).nightshiftOracleRun(s, l, 2); return { events: full(r.events) }; },
  storm: async (_p, l, s) => ({ events: full((await import("../../storm-oracle")).stormThreeRun(s, l).events) }),
  chargebank: async (_p, l, s) => { const { bestRun4 } = await import("../../chargebank4-lib"); const r: any = bestRun4(s, l as never); return { events: full(r.events ?? ofRaw(r.raw)) }; },
  vertigo: async (_p, l, s) => ({ events: full(((await import("../../vertigo-drag-deal")).vertigoDragProof(s, l, "drag") as any).events) }),
  swerve: async (_p, l, s) => ({ events: full((await import("../../swerve-race/proofs")).proofRun(l as never, s)) }),
  divide: async (_p, l, s) => ({ events: full((await import("../../divide3-deal")).divide3Proof(s, l).events) }),
  onebolt: async (_p, l, s) => ({ events: full((await import("../../onebolt-lib")).proveRun(s, l)!.events) }),
  hitme: async (_p, l, s) => ({ events: full((await import("../../hitme-lib")).proveRun(s, l).events) }),
  allrounder: async (_p, l, s) => ({ events: full((await import("../../allrounder-lib")).proveRun(s, l)!.events) }),
  reactor: async (p, l, s) => ({ events: full((await import("../../reactor2-lib")).provedRun(s, l, 400, p.reactorRev).events) }),
  tilt: (_p, l, s) => bank("../../tilt-plates-deal", "TILT_PLATES_BANK", l, s),
  matchup: (_p, l, s) => bank("../../gemstone-queue-deal", "GEM_BANK", l, s),
  bubble: (_p, l, s) => bank("../../coral-roots-deal", "CORAL_BANK", l, s),
  outpost: (_p, l, s) => bank("../../outpost-crossing-deal", "OUTPOST_CROSSING_BANK", l, s),
  inkbridge: async (_p, l, s) => {
    const { INK_PLUCK_WITNESS } = await import("../../ink-pluck-deal");
    const { readFeelWitness, unpackEvents } = await import("../../feel-deal-lib");
    return { events: full(unpackEvents(readFeelWitness(INK_PLUCK_WITNESS)[l].find((w) => w.seed === s)!.log)) };
  },
  circuit: async (_p, l, s) => ({ events: full((await import("../../circuit3-lib")).provedEvents3(s, l)) }),
};
export const STRONG_TYPES = Object.keys(STRONG);

/** Plays a log on the dealt puzzle's own sim. */
export function simulate(puzzle: PuzzleData, log: RunLog) {
  const src = followSourceFor(puzzle);
  if (!src) throw new Error(`${puzzle.type}: no sim`);
  const { game, taps } = src;
  const at = new Map((log.events ?? []).map((e) => [e.t, e]));
  const tapSet = new Set(log.taps ?? []);
  let s: any = game.init((puzzle as Seeded).seed);
  while (!game.isOver(s) && s.tick < game.runTicks) {
    const t = s.tick + 1;
    s = game.step(s, taps ? tapSet.has(t) : (at.get(t) ?? null));
  }
  return { score: game.score(s) as number, ticks: s.tick as number, runTicks: game.runTicks as number, ended: s.ended ?? s.outcome ?? null, state: s, taps };
}

const cut = (log: RunLog, until: number): RunLog => (log.taps ? { taps: log.taps.filter((t) => t <= until) } : { events: (log.events ?? []).filter((e) => e.t <= until) });

/** Plays that may end a run soon, each at least one input long. */
function earlyCandidates(puzzle: PuzzleData, strong: RunLog, runTicks: number, taps: boolean): { how: string; log: RunLog }[] {
  const out: { how: string; log: RunLog }[] = [];
  if (taps) {
    out.push({ how: "one tap, then nothing", log: { taps: (strong.taps ?? [30]).slice(0, 1) } });
    for (const gap of [12, 20, 35, 60]) out.push({ how: `a tap every ${gap} ticks`, log: { taps: Array.from({ length: Math.floor(runTicks / gap) }, (_, i) => (i + 1) * gap) } });
    return out;
  }
  const own = strong.events ?? [];
  out.push({ how: "the first input, then nothing", log: { events: own.slice(0, 1) } });
  for (const share of [0.1, 0.2]) out.push({ how: `the proved run's first ${share * 100}%, then nothing`, log: { events: own.slice(0, Math.max(1, Math.floor(own.length * share))) } });
  // The run's own inputs played at the wrong times, and the first input over and over.
  for (const gap of [9, 20, 45]) {
    out.push({ how: `the first input every ${gap} ticks`, log: { events: own.length ? Array.from({ length: Math.min(2000, Math.floor(runTicks / gap)) }, (_, i) => ({ ...own[0]!, t: (i + 1) * gap })) : [] } });
    out.push({ how: `the proved inputs replayed every ${gap} ticks`, log: { events: own.slice(0, 2000).map((e, i) => ({ ...e, t: (i + 1) * gap })).filter((e) => e.t < runTicks) } });
  }
  // Random legal input.
  let x = 987654321;
  const rnd = () => ((x = (Math.imul(x, 1103515245) + 12345) >>> 0) / 4294967296);
  const kinds = [...new Set(own.map((e) => e.k))];
  if (own.length) for (const gap of [10, 30]) {
    const events: ArcadeInputEvent[] = [];
    for (let t = gap; t < runTicks && events.length < 1500; t += gap) {
      const like = own[Math.floor(rnd() * own.length)]!;
      events.push({ ...like, k: kinds.length ? like.k : 0, t });
    }
    out.push({ how: `the proved inputs shuffled, one every ${gap} ticks`, log: { events } });
  }
  return out;
}

export async function planRuns(puzzle: PuzzleData): Promise<PlannedRun[]> {
  const type = puzzle.type;
  const strong = await STRONG[type]!(puzzle, puzzleLevel(puzzle), (puzzle as Seeded).seed);
  const s = simulate(puzzle, strong);
  const planned = (kind: RunKind, how: string, log: RunLog): PlannedRun => {
    const r = simulate(puzzle, log);
    return { kind, how, ...log, score: r.score, ticks: r.ticks, runTicks: r.runTicks, ended: r.ended };
  };
  const runs = [planned("strong", "the deal's proved run", strong)];
  // --leave=0.8 leaves it later, for a run that wins on the clock.
  const leave = Number(process.argv.find((v) => v.startsWith("--leave="))?.slice(8) ?? 0.5);
  runs.push(planned("weak", `the proved run left ${leave === 0.5 ? "half way" : `at ${leave} of its length`}, then nothing`, cut(strong, Math.floor(s.ticks * leave))));
  const tries = earlyCandidates(puzzle, strong, s.runTicks, s.taps).map((c) => planned("early", c.how, c.log)).sort((a, b) => a.ticks - b.ticks);
  // The soonest loss that still gives a mid-play to look at (3 s or more), else the soonest end of any kind.
  // A log the server would refuse (Fission's and Charge & Bank's checked inputs) scores 0: never a player's.
  const seen = tries.filter((r) => r.ticks >= 180 && r.score > 0);
  runs.push(seen.find((r) => r.ticks < r.runTicks - 30 && r.score < 150) ?? seen[0] ?? tries.at(-1)!);
  return runs;
}

if (import.meta.main) {
  const { dealAt } = await import("../../level-tune");
  const only = process.argv.slice(2);
  for (const type of only.length ? only : STRONG_TYPES)
    for (const level of ["easy", "expert"] as const) {
      const at = performance.now();
      try {
        const runs = await planRuns(dealAt(type as never, level, 0));
        console.log(`${type} ${level} ${((performance.now() - at) / 1000).toFixed(1)}s  ` + runs.map((r) => `${r.kind} ${r.score} at ${(r.ticks / 60).toFixed(1)}/${(r.runTicks / 60).toFixed(0)}s ended=${JSON.stringify(r.ended)}`).join(" | ") + ` [${runs[2]!.how}]`);
      } catch (e) {
        console.log(`${type} ${level} ERROR ${(e as Error).message.split("\n")[0]}`);
      }
    }
}
