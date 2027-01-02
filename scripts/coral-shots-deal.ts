/**
 * Coral Pop's proved deal on bubbleRev 17 (docs/arcade-standard/bubble.md "bubbleRev 17"): the seeds a level deals are
 * those whose planned run (scripts/coral-shots-oracle.ts: angles a finger can repeat, 36 ticks before every input against
 * HUMAN_LIMITS' 24) the server grades exactly 200, with at least two shots to spare under the level's par, and that are
 * not cleared in a handful of shots. See scripts/strategy-deal-lib.ts.
 */
import { decodeInputEvents, encodeInputEvents, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { bubbleShotsGame, bubbleStdParts, bubCheckpoint, BUB_CHECKPOINT_INTERVAL, BUB_REV_SHOTS, BUB_V17_LEVELS, type BubCheckpoint, type BubState } from "../src/lib/arcade/bubble";
import { encodeBubbleRun, replayBubbleRun } from "../src/lib/duel/bubble";
import { coralLog, coralPlan } from "./coral-shots-oracle";
import { dealMain, type BankLevel, type DealBank } from "./strategy-deal-lib";

/** The least ticks a stored run leaves between the gun being free and its next input. */
export const SHOTS_GAP_TICKS = 36;
/** Shots a stored run must have to spare under par, and the fewest it may need. */
export const SHOTS_SPARE = 2;
export const SHOTS_LEAST: Readonly<Record<BankLevel, number>> = { easy: 5, normal: 8, hard: 9, expert: 9 };

/** The run string the phone sends for these inputs, played to its end, the shortest pause before an input, and its state. */
export function shotsRunString(seed: number, level: BankLevel, events: readonly ArcadeInputEvent[]): { raw: string; pause: number; state: BubState } {
  const game = bubbleShotsGame(level);
  const at = new Map(events.map((e) => [e.t, e]));
  const checkpoints: BubCheckpoint[] = [];
  let s = game.init(seed) as BubState;
  let free = 0;
  let pause = Infinity;
  while (!game.isOver(s)) {
    const e = at.get(s.tick + 1) ?? null;
    if (e) pause = Math.min(pause, e.t - free);
    s = game.step(s, e) as BubState;
    if (e || s.flightColour || s.busy) free = s.tick;
    if (s.tick % BUB_CHECKPOINT_INTERVAL === 0) checkpoints.push(bubCheckpoint(s));
  }
  return { raw: encodeBubbleRun({ seed, claimedScore: game.score(s), events: [...events], endTick: s.tick, checkpoints }), pause, state: s };
}

export const SHOTS_BANK: DealBank = {
  script: import.meta.url,
  out: new URL("../src/lib/duel/bubbleDealV17.server.ts", import.meta.url),
  witness: new URL("./fixtures/coral-shots-witness.json.gz", import.meta.url),
  constant: "BUBBLE_DEAL_V17",
  about: "Coral Pop's deals on bubbleRev 17 (earned shots and swinging roots): every seed has a legal run the server grades exactly 200.",
  want: 120,
  solve: (seed, level) => {
    for (const beam of [4, 10]) {
      const plan = coralPlan(seed, level, beam, BUB_V17_LEVELS[level].par - SHOTS_SPARE);
      if (plan) return encodeInputEvents(coralLog(seed, level, plan, SHOTS_GAP_TICKS));
    }
    return null;
  },
  problem: (seed, level, log) => {
    const { raw, pause, state } = shotsRunString(seed, level, decodeInputEvents(log));
    const r = replayBubbleRun(seed, raw, BUB_REV_SHOTS, level);
    if (r.score !== 200 || r.flagged) return `replays to ${r.score}${r.flagged ? ` (flagged: ${r.reason ?? "desync"})` : ""}`;
    if ((bubbleStdParts(r.state) ?? []).some((p) => p.points !== p.max)) return "a part is short";
    if (pause < SHOTS_GAP_TICKS) return `an input ${pause} ticks after the gun was free`;
    if (state.shots < SHOTS_LEAST[level] || state.shots > BUB_V17_LEVELS[level].par - SHOTS_SPARE) return `${state.shots} shots`;
    return null;
  },
};

if (import.meta.main) await dealMain(SHOTS_BANK);
