/**
 * What a screen says of an attack, the same in every live game that has one. A game's hud (hud.ts) asks `said` for each new moment
 * and `standing` for the line that stays while something is coming. `unit`: what the game sends, one and many.
 */
import { attackSeen, type AttackLane } from "./attack";
import type { AttackMoment } from "./attackWatch";
import type { HudWord } from "./hud";

export interface AttackTongue {
  rival: string;
  /** "row" and "rows". */
  unit: readonly [string, string];
  /** What takes it off: "Clear 2 to cancel". */
  answer: string;
  /** What keeps a streak: "Clear again: +1". */
  again: string;
  /** Room for a few letters only. */
  tight?: boolean;
}

/** How long each stays up, ms. */
export const ATTACK_WORD_MS = 1_100;

export function said(m: AttackMoment, { rival, unit, answer, tight }: AttackTongue): HudWord {
  const many = `${m.n} ${unit[m.n === 1 ? 0 : 1]}`;
  if (m.k === "send") return { tone: "you", text: many, small: `to ${rival}` };
  if (m.k === "coming") return tight ? { tone: "them", text: `Sent ${m.n}`, small: rival } : { tone: "them", text: `${rival} sent ${m.n}`, small: answer };
  if (m.k === "cancel") return { tone: "you", text: tight ? `${m.n} off` : `${m.n} cancelled`, small: m.left ? (tight ? `${m.left} to come` : `${m.left} still coming`) : "All clear" };
  return { tone: "them", text: `${m.n} landed`, small: `from ${rival}` };
}

/** While something is coming: how much and how long. Else, a streak to keep. */
export function standing(lane: AttackLane, tick: number, { unit, answer, again, tight }: AttackTongue): HudWord | null {
  const seen = attackSeen(lane, tick);
  if (seen) {
    const many = `${seen.n} ${unit[seen.n === 1 ? 0 : 1]}`;
    const when = seen.seconds ? `in ${seen.seconds}` : "now";
    return tight ? { tone: "them", text: many, small: when } : { tone: "them", text: `${many} ${when}`, small: answer };
  }
  return lane.streak > 0 ? { tone: "you", text: "Streak", small: again } : null;
}
