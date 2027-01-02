/**
 * Vertigo round plumbing (vertigoRev 1 to 3; 3 plays the race's rules, so only its touches and its courses are new): the phone sends its steering, hops and boosts with the sim tick each applied on; the server replays
 * them with the STORED seed and level (makeArcadeRun) and keeps its own score. The level is the stored puzzle's `level`
 * (puzzleLevel; none: Normal): its table plays in the sim, never the registry's.
 *
 * vertigoRev 4 (the rolling race, 31 Dec 2026) is a sim of its own (src/lib/arcade/vertigoRoll.ts) with the same wire format;
 * its replay is its own and no older round comes near it.
 */
import {
  VERTIGO_REV_RACE, vertigoGameFor, vertigoStdParts, vgCheckpoint, vgLevelOf, VG_CHECKPOINT_INTERVAL, VG_CHECKPOINT_KEYS, vgDeal, vgReached,
  type VgCheckpoint, type VgLevel, type VgState,
} from "@/lib/arcade/vertigo";
import {
  VERTIGO_REV_ROLL, vertigoRollGameFor, vrCheckpoint, vrRevOf, vrShare, vrStdParts, VR_CHECKPOINT_INTERVAL, VR_CHECKPOINT_KEYS, type VrRev, type VrState,
} from "@/lib/arcade/vertigoRoll";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";

const runs = new Map<string, ReturnType<typeof makeArcadeRun<VgState, VgCheckpoint>>>();
function runFor(level: VgLevel, rev = 1) {
  const key = `${level}:${rev}`;
  let r = runs.get(key);
  if (!r) {
    r = makeArcadeRun<VgState, VgCheckpoint>({ tag: "vertigo", game: vertigoGameFor(level, rev), checkpoint: vgCheckpoint, keys: VG_CHECKPOINT_KEYS, interval: VG_CHECKPOINT_INTERVAL });
    runs.set(key, r);
  }
  return r;
}

type VrCheckpoint = ReturnType<typeof vrCheckpoint>;
const rolls = new Map<string, ReturnType<typeof makeArcadeRun<VrState, VrCheckpoint>>>();
function rollFor(level: VgLevel, rev: VrRev) {
  const key = `${rev}:${level}`;
  let r = rolls.get(key);
  if (!r) rolls.set(key, (r = makeArcadeRun<VrState, VrCheckpoint>({ tag: "vertigo", game: vertigoRollGameFor(level, rev), checkpoint: vrCheckpoint, keys: VR_CHECKPOINT_KEYS, interval: VR_CHECKPOINT_INTERVAL })));
  return r;
}

/** The wire format is the same at every level and on every stamp. */
export const encodeVertigoRun = runFor("normal").encode;
export const decodeVertigoRun = runFor("normal").decode;

export interface VertigoResult extends FlatReplay<VgState, VgCheckpoint> {
  /** Gems taken of the course's; the share of the course reached (%); hops and boosts spent. */
  gems: number;
  gemsTotal: number;
  coursePct: number;
  hops: number;
  boosts: number;
  /** Through the gate. */
  finished: boolean;
  /** vertigoRev 2: falls taken (0 on rev 1), and the tick it crossed the line (null: it did not). */
  falls: number;
  finishTick: number | null;
  parts: StdPart[];
  /** vertigoRev 4 only: spins, kerb shots, sharp corners made on back spin, hooks, run ons, trips underneath. */
  roll?: { spins: number; shots: number; bites: number; hooks: number; runs: number; unders: number };
}

export interface VertigoRollResult extends FlatReplay<VrState, VrCheckpoint>, Pick<VertigoResult, "gems" | "gemsTotal" | "coursePct" | "hops" | "boosts" | "finished" | "falls" | "finishTick" | "parts"> {
  roll: NonNullable<VertigoResult["roll"]>;
}

/** The single place a rolling race's score is worked out (vertigoRev 4 and 5). */
export function replayVertigoRollRun(seed: number, raw: string, level?: unknown, observe?: (state: VrState) => void, rev?: number | null): VertigoRollResult {
  const r = rollFor(vgLevelOf(level), vrRevOf(rev)).replay(seed, raw, observe);
  const s = r.state;
  return {
    ...r, gems: 0, gemsTotal: 0, boosts: 0, coursePct: vrShare(s, 100), hops: s.hops, finished: s.ended === 1, falls: s.falls, finishTick: s.ended === 1 ? s.endTick : null, parts: vrStdParts(s),
    roll: { spins: s.spins, shots: s.shots, bites: s.bites, hooks: s.hooks, runs: s.runs, unders: s.unders },
  };
}

/** The single place a Vertigo score is worked out (`rev` and `level` the stored puzzle's, none: Normal). */
export function replayVertigoRun(seed: number, raw: string, rev?: number | null, level?: unknown, observe?: (state: VgState) => void): VertigoResult {
  const lv = vgLevelOf(level);
  // The rolling race's state is its own (`rev` 4 or 5 in it): whatever draws or reads a run's state tells them apart by that.
  if ((rev ?? 1) >= VERTIGO_REV_ROLL) return replayVertigoRollRun(seed, raw, lv, observe as unknown as (state: VrState) => void, rev) as unknown as VertigoResult;
  // `observe` (display only, the reveal's run summary): each state the replay steps to; it never changes the replay.
  const stamp = (rev ?? 1) >= VERTIGO_REV_RACE ? VERTIGO_REV_RACE : 1;
  const r = runFor(lv, stamp).replay(seed, raw, observe);
  const s = r.state;
  const deal = vgDeal(r.state.seed, lv, stamp);
  return {
    ...r, gems: s.gems, gemsTotal: deal.gems.length, coursePct: Math.floor((vgReached(s, deal) * 100) / (deal.gate - deal.s0)),
    hops: s.hops, boosts: s.boosts, finished: s.ended === 1, falls: s.falls ?? 0, finishTick: s.ended === 1 ? s.endTick : null, parts: vertigoStdParts(s) ?? [],
  };
}
