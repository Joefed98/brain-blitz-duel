/**
 * A no-clock deal and everything its board needs, asked for together (practice.tsx on the press, NoClockRound for "Another
 * one"). Always a live deal: nothing saved for offline play is ever opened with no clock.
 */
import { loadPracticeRound } from "@/components/practice/practiceRound";
import { loadGameDef } from "@/lib/duel/gameLoader";
import { practiceNoClockDealFn } from "@/lib/duel/practice.functions";
import type { PuzzleData, PuzzleType } from "@/lib/duel/types";
import { NORMAL, type Level } from "@/lib/levels/levels";

export interface NoClockDeal {
  puzzle: PuzzleData;
  sealed: string;
}

/** The deal, or null when it (or the game's code) didn't come. Never rejects. */
export async function dealNoClock(type: PuzzleType, level: Level): Promise<NoClockDeal | null> {
  try {
    const [made, code] = await Promise.all([practiceNoClockDealFn({ data: { type, ...(level !== NORMAL ? { level } : {}) } }), loadGameDef(type), loadPracticeRound()]);
    return code ? (made as NoClockDeal) : null;
  } catch {
    return null;
  }
}

/** A press of "No clock" on its way to the round's screen. */
export interface NoClockPress {
  /** Its own number: a new press is a new screen. */
  id: number;
  type: PuzzleType;
  level: Level;
  deal: Promise<NoClockDeal | null>;
  /** Takes the picture of the pale page away, once the round's own screen has drawn. */
  release: () => void;
}
