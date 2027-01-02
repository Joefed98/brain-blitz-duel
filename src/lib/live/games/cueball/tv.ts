/** Cue Ball live on the room's TV: the line under the table. Pure. */
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { opened } from "../opener";
import { cueBallBlackOpen, cueBallDown, cueBallSum, HAND_NONE, type CueBallLiveState } from "./game";

const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven"];
/** What the last turn came to is said this long into the next one, ticks. */
const LATELY = 3 * TICKS_PER_SECOND;

export function cueBallTvLine(s: CueBallLiveState, names: readonly [string, string], { extra = false, over = false }: { extra?: boolean; over?: boolean } = {}): string {
  const { table, turn, tick, since } = s.play;
  if (over) {
    const sums = [cueBallSum(table, 0), cueBallSum(table, 1)] as const;
    const won = table.blackTo ?? (sums[0] === sums[1] ? null : sums[0] > sums[1] ? 0 : 1);
    return won === null ? "Level on points" : table.blackTo === null ? `${names[won]} wins on points` : table.call?.what === "black-won" ? `${names[won]} wins on the black` : `${names[1 - won]}’s black went down wrongly`;
  }
  if (!opened(s)) return s.opener.first === null ? "Nearest the foot breaks" : `${names[s.opener.first]} breaks`;
  const [who, other] = [names[turn]!, names[1 - turn]!];
  const black = [cueBallBlackOpen(table, turn), cueBallBlackOpen(table, 1 - turn)];
  if (black[0] && black[1]) return "Both on the black. This one wins it";
  if (extra) return "Level. The next lead wins";
  if (table.breaking) return `${who}’s break`;
  if (table.hand !== HAND_NONE && tick - since < LATELY) return `${other} fouled, so ${who} places the white`;
  if (black[0]) return `${who} is on the black`;
  if (black[1]) return `${who}’s shot. ${other} is on the black`;
  const left = table.need - cueBallDown(table, turn);
  return `${who}’s shot. ${WORDS[left]![0]!.toUpperCase()}${WORDS[left]!.slice(1)} more, then the black`;
}
