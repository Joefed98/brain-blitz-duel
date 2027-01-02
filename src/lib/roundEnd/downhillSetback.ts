/** Downhill's last setback (setbacks.ts says what one is). Its own file: it reads the hill, so it imports the sim. */
import {
  downhillGatePassed,
  downhillSplitGates,
  downhillSplitPar,
  type DownhillState,
} from "@/lib/arcade/downhill";
import { raceTakenRows } from "@/lib/arcade/downhillRaceShow";

/**
 * The last gate missed ("penalty") or the last split behind par ("slower"), whichever is further down the hill; the
 * missed gate when both are the same gate, "clock" when neither happened.
 */
export function downhillSetback(
  s: Pick<DownhillState, "next" | "gmask" | "gmaskHi" | "splits" | "plan">,
): "penalty" | "slower" | "clock" {
  const race = s.plan.race;
  if (race) {
    // The race: where the last gate went by on the way he took, against where the last part he was slower in ended.
    let gate = -1, part = -1;
    raceTakenRows(s as DownhillState).forEach((q) => {
      if (q.now === "lost") gate = race.gates[q.gate]!.y;
    });
    (s.splits ?? []).forEach((t, i) => {
      if (t > downhillSplitPar(s.plan, i)) part = race.parts[i]!.y1;
    });
    return gate < 0 && part < 0 ? "clock" : gate >= part ? "penalty" : "slower";
  }
  let missed = s.next - 1;
  while (missed >= 0 && downhillGatePassed(s, missed)) missed--;
  let slow = -1;
  (s.splits ?? []).forEach((t, i) => {
    if (t > downhillSplitPar(s.plan, i)) slow = downhillSplitGates(s.plan.gates.length)[i]! - 1;
  });
  if (missed < 0 && slow < 0) return "clock";
  return missed >= slow ? "penalty" : "slower";
}
