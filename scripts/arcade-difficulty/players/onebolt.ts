import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { playAs2 } from "../../onebolt2-lib";
import { play, stampOf } from "../bands";
import type { Player } from "../lib";

export const player: Player = (p, strength, level) => {
  const events: ArcadeInputEvent[] = [];
  playAs2(strength === "master" ? "great" : strength, p.seed, level, 1, events, stampOf(p)!);
  return play(p, { events });
};
