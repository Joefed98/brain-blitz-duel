import { matchupBusy, matchupFindSwapV16, matchupHintSwap, MATCHUP_INPUT_SWAP, type MatchupState } from "../../../src/lib/arcade/matchup";
import { bot } from "../../arcade-skill-bands/bots/matchup";
import { band } from "../arcade-kit";
import { arcade, type Players, type Who } from "../lib";

const facts = (s: Record<string, unknown>) => Object.fromEntries(["gemsCleared", "treasures", "iceBroken", "bigLines"].filter((k) => typeof s[k] === "number").map((k) => [k, s[k] as number]));
type Swap = { row1: number; col1: number; row2: number; col2: number } | null;
/** A swap `gap` ticks after the board is still, with no thought to goals or chests. */
const anyMove = (gap: number, find: (s: MatchupState) => Swap): Who => arcade(() => {
  let next = 40;
  return (t, st) => {
    const s = st as unknown as MatchupState;
    if (matchupBusy(s)) { next = t + gap; return null; }
    if (t < next) return null;
    next = t + gap;
    const m = find(s);
    return m ? { t, k: MATCHUP_INPUT_SWAP, a: m.row1, b: m.col1, c: m.row2, d: m.col2 } : null;
  };
});
export default {
  beginner: band(bot, "matchup", "weak", 16, facts),
  good: band(bot, "matchup", "good", 16, facts),
  master: band(bot, "matchup", "near", 16, facts),
  rules: {
    "always the first match from the top, one a second after the board stops": anyMove(60, (s) => matchupFindSwapV16(s.cells, s.ice ?? [])),
    "always the move the game's own hint would show, half a second after the board stops": anyMove(30, (s) => matchupHintSwap(s)),
  },
  about: "The repo's own Gemstone computer player on the dealt board: it scans for moves, weighs what each clears and swipes at its own pace.",
} satisfies Players;
