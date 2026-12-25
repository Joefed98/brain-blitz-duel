/**
 * Polypotions on its agreed rules (tubesRev 4, 22 Dec 2026; docs/gameplay/games/tubes.md): one marked spare, the vial,
 * takes a set number of incoming pours all game (agreed/vials.ts), every layer shows at every level, Undo gives the pour
 * and the use back, and an unfinished rack counts full flasks and unlike layers parted, half each. Pure; shared.
 */
import type { PuzzleInstructions } from "../instructions";
import { puzzleScoreList } from "../scoreList";
import type { TubesPuzzleData } from "../types";
import type { VialRules } from "./vials";

export const TUBES_REV_AGREED = 4;

export type PotionsLevel = "easy" | "normal" | "hard" | "expert";

export interface PotionsLevelRules {
  flasks: number;
  colours: number;
  capacity: number;
  /** Incoming pours the vial takes all game. */
  uses: number;
  /** Expert: the second spare takes only its marked colour. */
  only: boolean;
  /** The exact par's band. */
  par: readonly [number, number];
  /**
   * What opening with the vial must cost: `none` no test; `some`: at least one way of pouring into it first loses to
   * par; `all`: every way does, and the par route first uses it a quarter of the way in or later.
   */
  saving: "none" | "some" | "all";
  timeLimitMs: number;
  fullByS: number;
}

/** Trial values, for Joe's tuning. The racks are built to them by scripts/tubes-agreed-bank.ts. */
export const POTIONS_AGREED = {
  speed: 30,
  pours: 20,
  /** The pours bonus reaches 0 this many over par, and the rack takes no more pours there. */
  spare: 6,
  unfinished: 130,
  levels: {
    easy: { flasks: 6, colours: 4, capacity: 4, uses: 2, only: false, par: [8, 12], saving: "none", timeLimitMs: 90_000, fullByS: 45 },
    normal: { flasks: 10, colours: 8, capacity: 5, uses: 1, only: false, par: [16, 24], saving: "some", timeLimitMs: 90_000, fullByS: 45 },
    hard: { flasks: 12, colours: 10, capacity: 6, uses: 1, only: false, par: [24, 34], saving: "all", timeLimitMs: 90_000, fullByS: 40 },
    expert: { flasks: 12, colours: 10, capacity: 6, uses: 1, only: true, par: [24, 34], saving: "all", timeLimitMs: 120_000, fullByS: 62 },
  } satisfies Record<PotionsLevel, PotionsLevelRules> as Record<PotionsLevel, PotionsLevelRules>,
} as const;

export function usesPotionsAgreed(p: { type?: string; tubesRev?: number } | null | undefined): boolean {
  return p?.type === "tubes" && (p.tubesRev ?? 0) >= TUBES_REV_AGREED;
}

/** The rack's vial rules, or null before tubesRev 4. */
export function vialRulesOf(p: TubesPuzzleData): VialRules | null {
  return usesPotionsAgreed(p) && p.vial ? { vial: p.vial, ...(p.only ? { only: p.only } : {}) } : null;
}

export const POTIONS_AGREED_INTRO = "Sort every flask; bonuses for speed and few pours. Up to 200.";

export function potionsAgreedInstructions(): PuzzleInstructions {
  const { easy, normal, hard, expert } = POTIONS_AGREED.levels;
  const s = (ms: number) => `${ms / 1000} seconds`;
  return {
    goal: "Pour until every flask holds one colour.",
    how: [
      { action: "Tap a flask,", detail: "then where to pour: onto the same colour or into an empty flask." },
      { action: "The vial", detail: `is the spare with studs on its gold cap. It takes one pour in all game (${easy.uses} on Easy), so save it. Each bright stud is a pour left.` },
      { action: "Pouring out of the vial", detail: "is a normal pour, but emptying it gives no use back.", helpOnly: true },
      { action: "As many matching layers as fit", detail: "move together, as one pour. A refused pour costs nothing.", helpOnly: true },
      { action: "Undo and Reset", detail: "are free: they take back the pour, the vial’s use and the count, even after your last pour. The clock runs on.", helpOnly: true },
      { action: "Par", detail: `is the fewest pours that sort the rack, vial and all. You get ${POTIONS_AGREED.spare} more than par.`, helpOnly: true },
      { action: "Levels:", detail: `Easy is ${easy.flasks} flasks and a vial that takes ${easy.uses} pours, ${s(easy.timeLimitMs)}; Normal ${normal.flasks} flasks and one pour, ${s(normal.timeLimitMs)}; Hard ${hard.flasks} flasks of ${hard.capacity} layers, ${s(hard.timeLimitMs)}; Expert the same, but the second spare takes only the colour on its cap, ${s(expert.timeLimitMs)}.`, helpOnly: true },
    ],
    score: puzzleScoreList({
      finish: "sort every flask",
      speed: { max: POTIONS_AGREED.speed, fullByS: normal.fullByS, note: `Hard ${hard.fullByS} s, Expert ${expert.fullByS} s` },
      bonuses: [{ label: "Pours", how: `all at par or under, none at ${POTIONS_AGREED.spare} over`, max: POTIONS_AGREED.pours }],
      unfinished: "half for full flasks, half for unlike layers parted",
      total: 200,
    }),
  };
}
