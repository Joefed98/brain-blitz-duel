import { FH_INPUT_PICK, fhPicking, type FhState } from "../../../src/lib/arcade/cards/fiveHands";
import { FH_INPUT_DRAFT, fhBestColumnOf, fhDraftApply, fhDraftScore, fhPair, fhSquareGain } from "../../../src/lib/arcade/cards/fiveHandsDraft";
import { driveEvents } from "../../arcade-skill-bands/bot";
import { FH_DRAFT_PLAYERS, fhDraftMove } from "../../cards/fiveHandsDraftBots";
import { gameOf, play } from "../bands";
import { personFor, type Player } from "../lib";

/** An average player's think for a turn: two cards, a grid to look over. */
const THINK_MS = 3200;

/** How many ways the unseen cards are dealt in the practised player's head. */
const DEALS = 30;

/**
 * What a practised player feels for: the grid each likely move leads to. The best few moves are each finished off many times
 * with the unseen cards in another order (they know which are left, never where), and the best average wins.
 */
function foresee(s: FhState, rand: () => number): [number, number] {
  const pair = fhPair(s.deck, s.turn)!;
  const moves: { card: number; sq: number; v: number }[] = [];
  for (let card = 0; card < 2; card++) for (let sq = 0; sq < 25; sq++) if (s.grid![sq]! < 0) moves.push({ card, sq, v: fhSquareGain(s.grid!, pair[card]!, sq) });
  moves.sort((a, b) => b.v - a.v);
  const top = moves.slice(0, 12);
  // In sight: the five first cards, every pair so far and the next one.
  const known = 5 + 2 * (s.turn + 2);
  const totals = top.map(() => 0);
  for (let k = 0; k < DEALS; k++) {
    const seen = new Set(s.deck.slice(0, known));
    const rest = Array.from({ length: 52 }, (_, c) => c).filter((c) => !seen.has(c));
    for (let i = rest.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [rest[i], rest[j]] = [rest[j]!, rest[i]!];
    }
    const deck = [...s.deck.slice(0, known), ...rest].slice(0, s.deck.length);
    top.forEach((m, i) => {
      let q = fhDraftApply({ ...s, deck }, m.card, m.sq)!;
      while (!fhPicking(q)) q = fhDraftApply(q, ...fhDraftMove(q, FH_DRAFT_PLAYERS.good))!;
      totals[i] = totals[i]! + fhDraftScore({ ...q, acted: 1, pick: fhBestColumnOf(q).column, ended: 1 } as FhState);
    });
  }
  const best = totals.indexOf(Math.max(...totals));
  return [top[best]!.card, top[best]!.sq];
}

/**
 * Five Hands: the draft players of scripts/cards/fiveHandsDraftBots.ts at a person's pace. A beginner reads the rows, a good
 * player the columns too, a master also what each move leads to; each slips as often as its strength does.
 */
export const player: Player = (p, strength) => {
  const human = personFor("fivehands", p.seed, strength);
  const reads = strength === "beginner" ? FH_DRAFT_PLAYERS.weak : FH_DRAFT_PLAYERS.good;
  let due = human.thinkTicks(THINK_MS * 1.3);
  const { events } = driveEvents<FhState>(
    gameOf(p),
    (s, t) => {
      if (t < due) return null;
      due = t + 9 + human.thinkTicks(THINK_MS);
      if (fhPicking(s)) return { k: FH_INPUT_PICK, a: fhBestColumnOf(s).column, b: 0, c: 0, d: 0 };
      let [card, sq] = strength === "master" ? foresee(s, () => human.u()) : fhDraftMove(s, reads);
      if (human.slip()) {
        const open = s.grid!.flatMap((c, i) => (c < 0 ? [i] : []));
        [card, sq] = [human.int(0, 1), open[human.int(0, open.length - 1)]!];
      }
      return { k: FH_INPUT_DRAFT, a: card, b: sq, c: 0, d: 0 };
    },
    gameOf(p).init(p.seed),
  );
  return play(p, { events });
};
