/** Downhill's last setback (setbacks.ts says what one is). Its own file: it reads the hill, so it imports the sim. */
import {
  downhillGatePassed,
  downhillSplitGates,
  downhillSplitPar,
  type DownhillState,
} from "@/lib/arcade/downhill";

/**
 * The last gate missed ("penalty") or the last split behind par ("slower"), whichever is further down the hill; the
 * missed gate when both are the same gate, "clock" when neither happened.
 */
export function downhillSetback(
  s: Pick<DownhillState, "next" | "gmask" | "gmaskHi" | "splits" | "plan">,
): "penalty" | "slower" | "clock" {
  let missed = s.next - 1;
  while (missed >= 0 && downhillGatePassed(s, missed)) missed--;
  let slow = -1;
  (s.splits ?? []).forEach((t, i) => {
    if (t > downhillSplitPar(s.plan, i)) slow = downhillSplitGates(s.plan.gates.length)[i]! - 1;
  });
  if (missed < 0 && slow < 0) return "clock";
  return missed >= slow ? "penalty" : "slower";
}
