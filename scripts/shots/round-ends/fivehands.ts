/** Five Hands' ends by real play: the deck's own proved line with its best column named, and a plain player's run left with four squares open as the clock runs out. */
import { fhBestColumnOf, fhDraftApply, fhDraftInit, fhDraftLevelOf, fhPair, fhSquareGain, FH_INPUT_DRAFT } from "../../../src/lib/arcade/cards/fiveHandsDraft";
import { FH_INPUT_PICK, type FhState } from "../../../src/lib/arcade/cards/fiveHands";
import { fhDraftProofs } from "../../cards/fiveHandsDraftBots";
import { CARD_DRIVERS } from "../drivers/cards";
import { dealOf, midPlay, played, type CardAct } from "./cardsPlay";
import type { Recipe, Recipes } from "./recipe";

/** `turns` cards placed by the proof, or each where it helps most now; the best column named when asked. */
export const drafted =
  (turns: number, proof: boolean, name: boolean): Recipe["audit"] =>
  (puzzle) => {
    const { seed, level } = dealOf(puzzle);
    const own = fhDraftLevelOf(level);
    const line = proof ? fhDraftProofs(own).find((d) => d.seed === seed)!.line : null;
    let state: FhState = fhDraftInit(seed, own);
    const acts: CardAct[] = [];
    for (let n = 0; n < turns; n++) {
      let best = { card: 0, square: 0, gain: -Infinity };
      fhPair(state.deck, n)!.forEach((card, c) =>
        state.grid!.forEach((held, square) => {
          const gain = held >= 0 ? -Infinity : fhSquareGain(state.grid!, card, square);
          if (gain > best.gain) best = { card: c, square, gain };
        }),
      );
      const [card, square] = line ? line[n]! : [best.card, best.square];
      acts.push({ k: FH_INPUT_DRAFT, a: card, b: square });
      state = fhDraftApply(state, card, square)!;
    }
    if (name) acts.push({ k: FH_INPUT_PICK, a: fhBestColumnOf(state).column });
    return played(acts, 45);
  };

export default {
  easy: midPlay("easy", CARD_DRIVERS.fivehands!),
  expert: midPlay("expert", CARD_DRIVERS.fivehands!),
  win: { audit: drafted(20, true, true) },
  "loss-clock": { audit: drafted(16, false, false) },
} satisfies Recipes;
