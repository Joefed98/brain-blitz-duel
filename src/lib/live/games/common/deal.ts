/**
 * Common Ground's live table (docs/live/versus/common.md, common-room.md): one big card, the ground, and small cards that each share
 * exactly one picture with it, no two the same one. Worked out from the match's seed on every device alike, in whole numbers.
 */
import { rngBelow } from "@/lib/arcade/engine";
import { COMMON_GROUND_GLYPHS } from "@/lib/duel/commonGroundCount";
import type { Level } from "@/lib/levels/levels";

export interface CgCard {
  pics: readonly number[];
  /** The picture it shares with the ground. */
  answer: number;
}
export interface CgGround {
  /** Which ground of the match, from 0. */
  n: number;
  pics: readonly number[];
  cards: readonly CgCard[];
}
/** Pictures on the ground and on a small card. */
export const CG_LEVELS: Readonly<Record<Level, readonly [ground: number, card: number]>> = { easy: [7, 4], normal: [9, 5], hard: [10, 5], expert: [10, 6] };

/** A small mixing of two numbers into a seed for the engine's own draws. */
export const mixSeed = (seed: number, n: number): number => (Math.imul(seed ^ Math.imul(n + 1, 0x9e3779b1), 0x85ebca6b) ^ (seed >>> 13)) >>> 0 || 1;

/** The first `most` of a shuffled 0 … `of` − 1. */
export function drawn(seed: number, of: number, most: number): number[] {
  const all = Array.from({ length: of }, (_, i) => i);
  let state = seed;
  for (let i = 0; i < most; i++) {
    const r = rngBelow(state, of - i);
    state = r.state;
    [all[i], all[i + r.value]] = [all[i + r.value]!, all[i]!];
  }
  return all.slice(0, most);
}

/** Ground `n` with `cards` small cards. Every picture on the table is different but for the answers. */
export function cgGround(seed: number, n: number, [ground, card]: readonly [number, number], cards: number): CgGround {
  const all = drawn(mixSeed(seed, n), COMMON_GROUND_GLYPHS, ground + cards * (card - 1));
  const pics = all.slice(0, ground);
  // The first drawn are the answers; the ground shows its pictures in an order that says nothing of it.
  const order = drawn(mixSeed(seed, n + 5_000), ground, ground);
  return {
    n,
    pics: order.map((i) => pics[i]!),
    cards: Array.from({ length: cards }, (_, k) => {
      const own = [pics[k]!, ...all.slice(ground + k * (card - 1), ground + (k + 1) * (card - 1))];
      return { answer: pics[k]!, pics: drawn(mixSeed(seed, n * 64 + k + 9_000), card, card).map((i) => own[i]!) };
    }),
  };
}
