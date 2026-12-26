/**
 * Coral Pop's proved deal on bubbleRev 16 (docs/arcade-standard/bubble.md "bubbleRev 16"): the seeds a level deals are
 * those whose planned run (scripts/coral-roots-oracle.ts: angles a finger can repeat, 36 ticks before every shot against
 * HUMAN_LIMITS' 24) the server grades exactly 200, with at least two shots to spare under the level's par, and that are
 * not cleared in a handful of shots. See scripts/strategy-deal-lib.ts.
 */
import { decodeInputEvents, encodeInputEvents, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { bubbleRootsGame, bubbleStdParts, bubCheckpoint, BUB_CHECKPOINT_INTERVAL, BUB_INPUT_SHOT, BUB_REV_ROOTS, BUB_V16_LEVELS, type BubCheckpoint, type BubState } from "../src/lib/arcade/bubble";
import { encodeBubbleRun, replayBubbleRun } from "../src/lib/duel/bubble";
import { coralLog, coralPlan } from "./coral-roots-oracle";
import { dealMain, type BankLevel, type DealBank } from "./strategy-deal-lib";

/** The least ticks a stored run leaves between the gun being free and its next input. */
export const CORAL_GAP_TICKS = 36;
/** Shots a stored run must have to spare under par, and the fewest it may need. */
export const CORAL_SPARE = 2;
export const CORAL_LEAST: Readonly<Record<BankLevel, number>> = { easy: 8, normal: 12, hard: 14, expert: 14 };

/** The run string the phone sends for these inputs, played to its end, and the shortest pause before an input. */
export function coralRunString(seed: number, level: BankLevel, events: readonly ArcadeInputEvent[]): { raw: string; pause: number } {
  const game = bubbleRootsGame(level);
  const at = new Map(events.map((e) => [e.t, e]));
  const checkpoints: BubCheckpoint[] = [];
  let s = game.init(seed) as BubState;
  let free = 0;
  let pause = Infinity;
  while (!game.isOver(s)) {
    const e = at.get(s.tick + 1) ?? null;
    if (e) pause = Math.min(pause, e.t - free);
    s = game.step(s, e) as BubState;
    if (e || s.flightColour) free = s.tick;
    if (s.tick % BUB_CHECKPOINT_INTERVAL === 0) checkpoints.push(bubCheckpoint(s));
  }
  return { raw: encodeBubbleRun({ seed, claimedScore: game.score(s), events: [...events], endTick: s.tick, checkpoints }), pause };
}

export const CORAL_BANK: DealBank = {
  script: import.meta.url,
  out: new URL("../src/lib/duel/bubbleDealV16.server.ts", import.meta.url),
  witness: new URL("./fixtures/coral-roots-witness.json.gz", import.meta.url),
  constant: "BUBBLE_DEAL_V16",
  about: "Coral Pop's deals on bubbleRev 16 (coral roots, Stage 1): every seed has a legal run the server grades exactly 200.",
  want: 120,
  solve: (seed, level) => {
    const most = BUB_V16_LEVELS[level].par - CORAL_SPARE;
    for (const beam of [5, 12]) {
      const plan = coralPlan(seed, level, beam, most);
      if (plan) return plan.length < CORAL_LEAST[level] ? null : encodeInputEvents(coralLog(seed, level, plan, CORAL_GAP_TICKS));
    }
    return null;
  },
  problem: (seed, level, log) => {
    const events = decodeInputEvents(log);
    const { raw, pause } = coralRunString(seed, level, events);
    const r = replayBubbleRun(seed, raw, BUB_REV_ROOTS, level);
    if (r.score !== 200 || r.flagged) return `replays to ${r.score}${r.flagged ? ` (flagged: ${r.reason ?? "desync"})` : ""}`;
    if ((bubbleStdParts(r.state) ?? []).some((p) => p.points !== p.max)) return "a part is short";
    if (pause < CORAL_GAP_TICKS) return `an input ${pause} ticks after the gun was free`;
    const shots = events.filter((e) => e.k === BUB_INPUT_SHOT).length;
    if (shots < CORAL_LEAST[level] || shots > BUB_V16_LEVELS[level].par - CORAL_SPARE) return `${shots} shots`;
    return null;
  },
};

if (import.meta.main) await dealMain(CORAL_BANK);
