/** One older Return to Sender run as the legacy fixture keeps it (scripts/sender-legacy-record.ts), and how it is replayed. */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { SENDER_RUN_TICKS, senderCheckpoint, senderGameFor, type SenderCheckpoint, type SenderRev, type SenderState } from "../src/lib/arcade/sender";
import { gradeAnswer } from "../src/lib/duel/generate.server";
import { encodeSenderRun } from "../src/lib/duel/sender";
import type { Level } from "../src/lib/levels/levels";

export interface SenderLegacyRow {
  rev: SenderRev;
  level: Level;
  seed: number;
  play: string;
  score: number;
  /** The stored parts: core, to sender, city. */
  parts: number[];
  flagged: boolean;
  /** A running mark over the checksum of every tick, and the tick it ended on. */
  mark: number;
  end: number;
  answer: string;
}

export function senderLegacyGrade(rev: SenderRev, level: Level, seed: number, answer: string): { score: number; parts: number[]; flagged: boolean } {
  const g = gradeAnswer({ type: "sender", seed, senderRev: rev, ...(level === "normal" ? {} : { level }) } as never, answer, 0) as unknown as { score: number; extra: Record<string, unknown> };
  return { score: g.score, parts: ["core", "sender", "city"].map((k) => Number(g.extra[`part_${k}`])), flagged: Boolean(g.extra["flagged"]) };
}
/** Steps a log on the live game and marks every state on the way. */
export function senderLegacyMark(rev: SenderRev, level: Level, seed: number, events: readonly ArcadeInputEvent[]): { mark: number; state: SenderState; checkpoints: SenderCheckpoint[] } {
  const g = senderGameFor(level, rev);
  const at = new Map(events.map((e) => [e.t, e]));
  let s = g.init(seed) as SenderState;
  let mark = 0;
  const checkpoints: SenderCheckpoint[] = [];
  while (!g.isOver(s) && s.tick < SENDER_RUN_TICKS) {
    s = g.step(s, at.get(s.tick + 1) ?? null) as SenderState;
    const c = senderCheckpoint(s);
    mark = (Math.imul(mark, 31) + c.checksum) >>> 0;
    if (s.tick % 300 === 0) checkpoints.push(c);
  }
  return { mark, state: s, checkpoints };
}
export function senderLegacyRow(rev: SenderRev, level: Level, seed: number, play: string, events: ArcadeInputEvent[]): SenderLegacyRow {
  const { mark, state, checkpoints } = senderLegacyMark(rev, level, seed, events);
  const sent = events.filter((e) => e.t <= state.tick);
  const answer = encodeSenderRun({ seed, claimedScore: senderGameFor(level, rev).score(state), events: sent, endTick: state.tick, checkpoints });
  return { rev, level, seed, play, ...senderLegacyGrade(rev, level, seed, answer), mark, end: state.tick, answer };
}
