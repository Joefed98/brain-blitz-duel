/**
 * Swallow the Sun's round plumbing (swallowRev 1 and 2, Retro, Dec 2026; docs/arcade-standard/swallow.md): the phone sends its thumb's log; the
 * server replays it on the STORED seed (one from the level's proved deal, swallowDeal.server.ts) at the stored level and
 * keeps its own score (makeArcadeRun).
 */
import type { Level } from "@/lib/levels/levels";
import { LEVELS } from "@/lib/levels/levels";
import { swallowCheckpoint, swallowGameFor, swallowLevelOf, swallowRevOf, swallowStdParts, DUST, SWALLOW_CHECKPOINT_INTERVAL, SWALLOW_CHECKPOINT_KEYS, SWALLOW_REV, SWALLOW_REV2, type SwallowCheckpoint, type SwallowRev, type SwallowState } from "@/lib/arcade/swallow";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";

export type { SwallowPuzzleData } from "./types";
import type { SwallowPuzzleData } from "./types";

export { SWALLOW_TIME_MS } from "./types";

/** A stored puzzle read as Swallow the Sun's, or null. */
export function swallowDealOf(puzzle: unknown): SwallowPuzzleData | null {
  if (!puzzle || typeof puzzle !== "object") return null;
  const p = puzzle as Record<string, unknown>;
  if (p["type"] !== "swallow" || typeof p["seed"] !== "number" || !Number.isInteger(p["seed"]) || (p["swallowRev"] !== SWALLOW_REV && p["swallowRev"] !== SWALLOW_REV2)) return null;
  const level = p["level"];
  if (level !== undefined && !(typeof level === "string" && (LEVELS as readonly string[]).includes(level))) return null;
  return p as unknown as SwallowPuzzleData;
}

const runs = new Map<string, ReturnType<typeof makeArcadeRun<SwallowState, SwallowCheckpoint>>>();
function runFor(level?: Level | null, rev: SwallowRev = 1) {
  const lv = swallowLevelOf(level);
  const key = `${lv}/${rev}`;
  let r = runs.get(key);
  if (!r) {
    r = makeArcadeRun<SwallowState, SwallowCheckpoint>({ tag: "swallow", game: swallowGameFor(lv, rev), checkpoint: swallowCheckpoint, keys: SWALLOW_CHECKPOINT_KEYS, interval: SWALLOW_CHECKPOINT_INTERVAL });
    runs.set(key, r);
  }
  return r;
}

export const encodeSwallowRun = runFor("normal").encode;
export const decodeSwallowRun = runFor("normal").decode;

export interface SwallowResult extends FlatReplay<SwallowState, SwallowCheckpoint> {
  /** The sun eaten. */
  sun: boolean;
  eaten: number;
  worlds: number;
  skims: number;
  bumps: number;
  /** What ended a lost run (swallow.ts's CAUSE_*), 0 if the clock did. */
  cause: number;
  parts: StdPart[];
}

const facts = (s: SwallowState) => ({ sun: s.ended === 1, eaten: s.eaten, worlds: s.plan.worlds, skims: s.skims, bumps: s.bumps, cause: s.ended === 2 ? s.cause : 0, parts: swallowStdParts(s) ?? [] });

/** The single place a Swallow the Sun score is worked out. `observe` (display only) sees every state the replay steps to. */
export function replaySwallowRun(seed: number, raw: string, level?: Level | null, observe?: (state: SwallowState) => void, rev?: number): SwallowResult {
  const r = runFor(level, swallowRevOf(rev)).replay(seed, raw, observe);
  return { ...r, ...facts(r.state) };
}

/* ============================ The reveal's run picture ============================ */

/** The run as the reveal draws it (display only; the score is the replay's own). */
export interface SwallowRunSummary extends SwallowResult {
  /** The hole's path [x, y, radius], every eighth tick (whole world px). */
  path: (readonly [number, number, number])[];
  /** Every world but dust: where it was dealt, its radius, whether it was eaten and whether it was skimmed. */
  marks: { x: number; y: number; r: number; kind: number; eaten: boolean; skimmed: boolean }[];
  tears: { x: number; y: number }[];
}
export function swallowRunSummary(seed: number, raw: string, level?: Level | null, rev?: number): SwallowRunSummary {
  const path: [number, number, number][] = [];
  const tears: { x: number; y: number }[] = [];
  const skimmed = new Set<number>();
  const r = replaySwallowRun(seed, raw, level, (s) => {
    if (s.tick % 8 === 0 || s.ended) path.push([s.x >> 8, s.y >> 8, s.r >> 8]);
    for (let i = s.events.length - 1; i >= 0 && s.events[i]!.t === s.tick; i--) {
      const e = s.events[i]!;
      if (e.k === "tear" || e.k === "burn") tears.push({ x: e.x >> 8, y: e.y >> 8 });
      else if (e.k === "skim") skimmed.add(e.n);
    }
  }, rev);
  const marks = r.state.plan.bodies.flatMap((b, i) => (b.kind === DUST ? [] : [{ x: b.hx >> 8, y: b.hy >> 8, r: b.r >> 8, kind: b.kind, eaten: !r.state.size[i], skimmed: skimmed.has(i) }]));
  return { ...r, path, marks, tears };
}
