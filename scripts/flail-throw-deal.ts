/**
 * Builds Flail's deal on the thrown ball (flailRev 3): 120 seeds a level, each proved to score exactly 200 through the server
 * replay (proved-deal-lib.ts). The winning run is a computer player's with a sure hand (flail-throw-bots.ts), tried a few times.
 *
 *   bun scripts/flail-throw-deal.ts           # write the files (four processes)
 *   bun scripts/flail-throw-deal.ts --check   # fail if they differ from a rebuild
 */
import { ARCADE_INPUT_DRAG, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { FLAIL_CHECKPOINT_INTERVAL, type FlailCheckpoint } from "../src/lib/arcade/flail";
import { FLAIL_REV_THROW, flailThrowScore } from "../src/lib/arcade/flailThrow";
import { flailAnyCheckpoint, flailAnyGameFor } from "../src/lib/arcade/flailGame";
import { encodeFlailRun, replayFlailRun } from "../src/lib/duel/flail";
import type { Level } from "../src/lib/levels/levels";
import { playThrow, type ThrowPilot } from "./flail-throw-bots";
import { buildDeal, readWitness } from "./proved-deal-lib";

export const FLAIL_WITNESS_V3 = "scripts/fixtures/flail-rev3-witness.json.gz";

/** A log with its thumb as whole-number steps: ticks since the last event, the change in a and b, and down or up. */
export function packThumb(log: readonly ArcadeInputEvent[]): number[] {
  let [t, a, b] = [0, 0, 0];
  return log.flatMap((e) => {
    const step = [e.t - t, e.a - a, e.b - b, e.c];
    [t, a, b] = [e.t, e.a, e.b];
    return step;
  });
}
export function unpackThumb(packed: readonly number[]): ArcadeInputEvent[] {
  const out: ArcadeInputEvent[] = [];
  let [t, a, b] = [0, 0, 0];
  for (let i = 0; i < packed.length; i += 4) {
    t += packed[i]!;
    a += packed[i + 1]!;
    b += packed[i + 2]!;
    out.push({ t, k: ARCADE_INPUT_DRAG, a, b, c: packed[i + 3]!, d: 0 });
  }
  return out;
}

/** A log as the phone sends it, with its checkpoints, replayed by the server. */
export function flailThrowThroughServer(seed: number, level: Level, log: readonly ArcadeInputEvent[]) {
  const g = flailAnyGameFor(level, FLAIL_REV_THROW);
  const at = new Map(log.map((e) => [e.t, e]));
  const checkpoints: FlailCheckpoint[] = [];
  let s = g.init(seed);
  while (!g.isOver(s)) {
    s = g.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % FLAIL_CHECKPOINT_INTERVAL === 0 || g.isOver(s)) checkpoints.push(flailAnyCheckpoint(s));
  }
  const raw = encodeFlailRun({ seed, claimedScore: g.score(s), events: [...log], endTick: s.tick, checkpoints });
  return { raw, claimed: g.score(s), result: replayFlailRun(seed, raw, level, undefined, FLAIL_REV_THROW) };
}

/** A sure hand: no slip, a look at more places than a person has time for. */
const MASTER: ThrowPilot = { off: 0, wait: [6, 11], want: 0.97, speed: 13, looks: 24, spots: 16 };
const TRIES = 16;
/** A run at 200 on this seed, or null. */
export function solveThrow(seed: number, level: Level, tries = TRIES): ArcadeInputEvent[] | null {
  for (let salt = 0; salt < tries; salt++) {
    const p = playThrow(seed, level, { ...MASTER, want: 0.85 + (salt % 4) * 0.05 }, salt * 101 + 7);
    if (flailThrowScore(p.s) !== 200) continue;
    const r = flailThrowThroughServer(seed, level, p.log).result;
    if (r.score === 200 && !r.flagged) return p.log;
  }
  return null;
}

let witness: ReturnType<typeof readWitness> | undefined;
/** The stored run at 200 on a dealt seed; another seed is worked out. */
export function flailThrowProof(seed: number, level: Level = "normal"): ArcadeInputEvent[] {
  witness ??= readWitness(FLAIL_WITNESS_V3);
  const own = witness[level].find((r) => r.seed === seed);
  return own ? unpackThumb(own.log) : (solveThrow(seed, level, 60) ?? playThrow(seed, level, MASTER, 7).log);
}

if (import.meta.main) {
  await buildDeal({
    script: import.meta.path, name: "Flail", constant: "FLAIL_THROW", stamp: "flailRev 3", when: "Jan 2027", salt: 0xf1a3, out: "src/lib/duel/flailDealV3.server.ts", witness: FLAIL_WITNESS_V3, oracle: "scripts/flail-throw-deal.ts", dealSeedName: "flailThrowDealSeed",
    pack: packThumb, prove: solveThrow,
  });
}
