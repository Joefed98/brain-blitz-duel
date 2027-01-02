/** A race's own cues, from sounds the app already has: the game underneath makes all of its own. */
import { liveCue } from "@/lib/fx/momentCues";
import type { RaceWord } from "./hud";

export function raceCue(cue: RaceWord["cue"] | "won"): void {
  if (cue === "pass" || cue === "lead") liveCue("shared.celebrate.overtake");
  else if (cue === "last") liveCue("shared.overchargeStart");
  else if (cue === "won") liveCue("shared.celebrate.victory");
}
