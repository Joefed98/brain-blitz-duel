/**
 * Outpost's proved deal on outpostRev 2 (docs/arcade-standard/outpost.md "outpostRev 2"): the seeds a level deals are those
 * one of the players in scripts/outpost-crossing-player.ts takes to exactly 200 through the server's replay, acting at a
 * person's pace: OP_ACT ticks (HUMAN_LIMITS: 0.25 s to react, 0.15 s to move) between touches, OP_ACT_TRAY before a build
 * or an upgrade. See scripts/strategy-deal-lib.ts.
 */
import { decodeInputEvents, encodeInputEvents, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  opCheckpoint, opCrossingDeal, outpostGameFor, OP_BUILD, OP_CHECKPOINT_INTERVAL, OP_UPGRADE, OUTPOST_REV_CROSSING, type OpCheckpoint, type OpState,
} from "../src/lib/arcade/outpost";
import { encodeOutpostRun, replayOutpostRun } from "../src/lib/duel/outpost";
import { dealMain, type BankLevel, type DealBank } from "./strategy-deal-lib";
import { opFull, playCrossing, OP_ACT, OP_ACT_TRAY, OP_STYLE, type OpStyle } from "./outpost-crossing-player";

/** The run string the phone sends for these inputs, played to its end. */
export function crossingRunString(seed: number, level: BankLevel, events: readonly ArcadeInputEvent[]): string {
  const game = outpostGameFor(level, OUTPOST_REV_CROSSING);
  const at = new Map(events.map((e) => [e.t, e]));
  const checkpoints: OpCheckpoint[] = [];
  let s: OpState = game.init(seed);
  while (!game.isOver(s)) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % OP_CHECKPOINT_INTERVAL === 0) checkpoints.push(opCheckpoint(s));
  }
  return encodeOutpostRun({ seed, claimedScore: game.score(s), events: [...events], endTick: s.tick, checkpoints });
}

/** The players tried on a deal, the plain reader of the strip first. */
export const OP_PROOF_STYLES: readonly OpStyle[] = [
  OP_STYLE,
  { ...OP_STYLE, pack: 3 },
  { ...OP_STYLE, buildFirst: 2 },
  { ...OP_STYLE, towers: "bfbmbfbb" },
  { ...OP_STYLE, buildFirst: 4, pack: 2 },
  { ...OP_STYLE, shift: 1 },
  { ...OP_STYLE, towers: "bbfmbbfb" },
  { ...OP_STYLE, nerve: 0.7 },
];

/** The shortest gap between two touches, over what a person needs for the later one (0 or more: legal). */
export function crossingPace(events: readonly ArcadeInputEvent[]): number {
  let spare = Infinity;
  let last = 0;
  for (const e of events) {
    spare = Math.min(spare, e.t - last - (e.a === OP_BUILD || e.a === OP_UPGRADE ? OP_ACT_TRAY : OP_ACT));
    last = e.t;
  }
  return spare;
}

export const OUTPOST_CROSSING_BANK: DealBank = {
  script: import.meta.url,
  out: new URL("../src/lib/duel/outpostDealCrossing.server.ts", import.meta.url),
  witness: new URL("./fixtures/outpost-crossing-witness.json.gz", import.meta.url),
  constant: "OUTPOST_DEAL_CROSSING",
  about: "Outpost's deals on outpostRev 2 (The Crossing): every seed has a legal run the server grades exactly 200.",
  want: 120,
  solve: (seed, level) => {
    const deal = opCrossingDeal(seed, level);
    for (const style of OP_PROOF_STYLES) {
      const run = playCrossing(deal, seed, level, style, true);
      if (opFull(deal, run.state)) return encodeInputEvents(run.events);
    }
    return null;
  },
  problem: (seed, level, log) => {
    const events = decodeInputEvents(log);
    const r = replayOutpostRun(seed, crossingRunString(seed, level, events), OUTPOST_REV_CROSSING, level === "normal" ? undefined : level);
    if (r.score !== 200 || r.flagged) return `replays to ${r.score}${r.flagged ? ` (flagged: ${r.reason ?? "desync"})` : ""}`;
    if (r.state.rejects) return `${r.state.rejects} actions refused`;
    if (crossingPace(events) < 0) return "two touches closer than a person's pace";
    return null;
  },
};

if (import.meta.main) await dealMain(OUTPOST_CROSSING_BANK);
