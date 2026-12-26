/**
 * Vertigo's proved deal on vertigoRev 2 (22 Dec 2026, docs/arcade-standard/vertigo.md "vertigoRev 2"): writes
 * src/lib/duel/vertigoDealV2.server.ts. A seed is kept for a level only when the reference racer (vertigoRaceLine.ts: the
 * short roads, every strip and every boost) scores exactly 200 through the server's grade of the dealt puzzle, never
 * flagged, and the course can be flown clean by the wide roads without spending a boost.
 *
 *   bun scripts/vertigo-race-deal.ts [--check]
 */
import { VG_CHECKPOINT_INTERVAL, vertigoGameFor, vgCheckpoint } from "../src/lib/arcade/vertigo";
import { vgRaceRun, type VgRacePlan } from "../src/lib/arcade/vertigoRaceLine";
import { encodeVertigoRun } from "../src/lib/duel/vertigo";
import type { PuzzleData } from "../src/lib/duel/types";
import { asPhone, dealCandidates, graded, runDealScript, type ActionLevel } from "./action-gameplay-lib";

export const vertigoRacePuzzle = (seed: number, level: ActionLevel): PuzzleData => ({ type: "vertigo", seed, vertigoRev: 2, ...(level === "normal" ? {} : { level }) }) as PuzzleData;

/** A reference run through the server's grade. */
export function vertigoRaceProof(seed: number, level: ActionLevel, plan: VgRacePlan = {}) {
  const { events, state } = vgRaceRun(seed, level, plan);
  const { raw } = asPhone({ game: vertigoGameFor(level, 2), checkpoint: vgCheckpoint, interval: VG_CHECKPOINT_INTERVAL, encode: encodeVertigoRun as never }, seed, events);
  return { raw, events, state, ...graded(vertigoRacePuzzle(seed, level), raw) };
}

export const WIDE_NO_BOOST: VgRacePlan = { boost: false, wide: () => true };

if (import.meta.main)
  runDealScript({
    file: "src/lib/duel/vertigoDealV2.server.ts",
    doc: `Vertigo's proved deal on vertigoRev 2 (the race, 22 Dec 2026; built by \`bun scripts/vertigo-race-deal.ts\`, do not\n * edit): for each level, the seeds on which the reference racer scores exactly 200 through the server's grade of the dealt\n * puzzle, and the wide roads can be flown clean without a boost.`,
    name: "VERTIGO_V2_DEAL",
    pick: "vertigoDealSeedV2",
    candidates: dealCandidates(260, 0x5647),
    keep: (level, seed) => {
      const r = vertigoRaceProof(seed, level);
      if (r.score !== 200 || r.flagged) return false;
      const w = vgRaceRun(seed, level, WIDE_NO_BOOST).state;
      return w.ended === 1 && w.falls === 0;
    },
  });
