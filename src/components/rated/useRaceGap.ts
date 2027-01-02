/**
 * The seconds between this player and their opponent in a ranked race, a few times a second, for the score bar's event line
 * (raceGap.ts). Null when there is nothing to say: not a ranked race, its dark last game or hidden last fifth, or the opponent's
 * run not known yet. Display only.
 */
import { useEffect, useState } from "react";

import { rivalRaceNow } from "@/lib/live/rival/store";
import { raceGap, type RaceGap } from "@/lib/rated/raceGap";

const GAP_EVERY_MS = 250;

/** `on`: whether the line is up at all (off, nothing is measured). */
export function useRaceGap(on = true): RaceGap | null {
  const [gap, setGap] = useState<RaceGap | null>(null);
  useEffect(() => {
    if (!on) return;
    const look = () => {
      const race = rivalRaceNow(), next = race ? raceGap(race.mine, race.source.samples(race.now), race.now) : null;
      setGap((was) => (was?.seconds === next?.seconds && was?.side === next?.side ? was : next));
    };
    look();
    const id = setInterval(look, GAP_EVERY_MS);
    return () => {
      clearInterval(id);
      setGap(null);
    };
  }, [on]);
  return gap;
}
