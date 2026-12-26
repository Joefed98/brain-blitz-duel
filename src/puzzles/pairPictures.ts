/**
 * Matchmaker's card pictures (Dec 2026): each different card of a dealt board stands for one painted picture. Worked out
 * from the stored cards alone, so every phone in a room, and the answer reveal, shows the same ones; nothing is stored, and
 * the deal, the matching and the grading still read the card itself.
 */
import { paintedSet } from "@/components/puzzles/attention/paintedSet";
import type { PairCard } from "@/lib/duel/types";

/** The files in public/attention/pairmatch/pictures/<name>.webp. An Expert board needs 28. */
export const PAIR_PICTURES = [
  "cherry", "strawberry", "cupcake", "pineapple", "watermelon", "grapes", "icecream", "sweet", "egg", "octopus", "flower", "apple", "carrot", "butterfly",
  "mug", "rabbit", "pizza", "pear", "doughnut", "cheese", "lemon", "lollipop", "acorn", "owl", "banana", "ladybird", "mushroom", "fish",
  "croissant", "popsicle", "pretzel", "soda",
] as const;

export type PairPicture = (typeof PAIR_PICTURES)[number];

export const pairPictureUrl = (name: PairPicture) => `/attention/pairmatch/pictures/${name}.webp`;

export const pairPictureSet = paintedSet(PAIR_PICTURES.map(pairPictureUrl));

const faceOf = (c: PairCard) => `${c.shape}-${c.colour}`;

/** Each card's picture, in board order. */
export function pairPicturesOf(cards: readonly PairCard[]): PairPicture[] {
  let mix = 2166136261;
  for (const c of cards) for (const ch of faceOf(c)) mix = Math.imul(mix ^ ch.charCodeAt(0), 16777619) >>> 0;
  const order: PairPicture[] = [...PAIR_PICTURES];
  for (let i = order.length - 1; i > 0; i--) {
    mix = Math.imul(mix ^ (mix >>> 15), 2246822519) >>> 0;
    const j = mix % (i + 1);
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  const given = new Map<string, PairPicture>();
  return cards.map((c) => {
    const key = faceOf(c);
    if (!given.has(key)) given.set(key, order[given.size % order.length]!);
    return given.get(key)!;
  });
}
