/**
 * Records bastion-big-check's legacy fixture (scripts/fixtures/bastion-big-legacy.json.gz): Iron Wall runs on bastionRev 6
 * (the stamp rooms dealt before bastionRev 7's larger far tanks, the Action redesign review, 18 Dec 2026) at every level
 * on its proved deal seeds: the paced oracle's log and a ragged one (every third input dropped, so shells miss and tanks
 * reach the wall), each with its server score, flag, parts, final-state digest and checkpoints digest, so the check
 * proves bastionRev 6 replays exactly as before.
 *
 *   bun scripts/bastion-big-legacy-record.ts        # recorded on main bf811eed, before bastionRev 7
 *
 * Run once; never re-record over it.
 */
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { bastionTankCheckpoint, bastionTankGameFor, BASTION_LADDER_LEVELS, BT2_CHECKPOINT_INTERVAL, type BastionLadderLevel } from "../src/lib/arcade/bastionTank";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { encodeBastionTankRun, replayBastionTankRun } from "../src/lib/duel/bastion";
import { BASTION_DEAL_V5 } from "../src/lib/duel/bastionDealV5.server";
import { bastionPacedRun } from "./bastion-ladder-oracle";

export const BASTION_BIG_LEGACY = "scripts/fixtures/bastion-big-legacy.json.gz";
/** The stamp the fixture's runs were dealt on (bastionRev 6, Overcharge). */
export const BASTION_BIG_LEGACY_REV = 6;

export interface BastionLegacyRow {
  level: BastionLadderLevel;
  seed: number;
  kind: string;
  raw: string;
  score: number;
  flagged: boolean;
  parts: string;
  state: string;
  checkpoints: string;
}

/** FNV-1a over a string (the digests). */
export function digest(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16);
}

/** Plays a log on a stamp and level, then replays it as the server does: the row the fixture keeps. */
export function bastionLegacyRow(rev: number, level: BastionLadderLevel, seed: number, kind: string, events: readonly ArcadeInputEvent[]): BastionLegacyRow {
  const game = bastionTankGameFor(rev, level);
  const at = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed);
  const checkpoints: ReturnType<typeof bastionTankCheckpoint>[] = [];
  while (!game.isOver(s) && s.tick < game.runTicks) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % BT2_CHECKPOINT_INTERVAL === 0) checkpoints.push(bastionTankCheckpoint(s));
  }
  const raw = encodeBastionTankRun({ seed, claimedScore: game.score(s), events: [...events], endTick: s.tick, checkpoints });
  const r = replayBastionTankRun(seed, raw, rev, level);
  return {
    level,
    seed,
    kind,
    raw,
    score: r.score,
    flagged: Boolean(r.flagged),
    parts: r.parts.map((p) => `${p.key} ${p.points}`).join(", "),
    state: digest(JSON.stringify(s)),
    checkpoints: digest(JSON.stringify(checkpoints)),
  };
}

if (import.meta.main) {
  const runs: BastionLegacyRow[] = [];
  for (const level of BASTION_LADDER_LEVELS) {
    for (let k = 0; k < 6; k++) {
      const seed = BASTION_DEAL_V5[level][k * 7]!;
      const paced = bastionPacedRun(seed, level, BASTION_BIG_LEGACY_REV);
      runs.push(bastionLegacyRow(BASTION_BIG_LEGACY_REV, level, seed, "paced oracle", paced));
      runs.push(bastionLegacyRow(BASTION_BIG_LEGACY_REV, level, seed, "ragged", paced.filter((_, i) => i % 3 !== 1)));
    }
  }
  writeFileSync(BASTION_BIG_LEGACY, gzipSync(JSON.stringify({ recordedOn: "main bf811eed (bastionRev 6, before bastionRev 7)", runs })));
  console.log(`wrote ${runs.length} runs`);
}
