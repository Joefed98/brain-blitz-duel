import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { playAs } from "../../hitme-lib";
import { play, stampOf } from "../bands";
import type { Player } from "../lib";

export const player: Player = (p, strength, level) => {
  const events: ArcadeInputEvent[] = [];
  playAs(strength === "master" ? "great" : strength, p.seed, level, 1, events, stampOf(p)!);
  return play(p, { events });
};
