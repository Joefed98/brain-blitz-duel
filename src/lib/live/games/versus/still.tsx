/** The picture before a live round for two: the game's own table, at a moment of a real match. */
import type { ComponentType } from "react";
import { CardStill } from "@/components/puzzles/CardStill";
import type { VersusSpec } from "./spec";

export function versusStill<S extends { tick: number }>({ still, game, table }: VersusSpec<S>): ComponentType {
  let state: S | null = null;
  return function Still() {
    return (
      <CardStill
        width={still.width}
        height={still.height}
        shownW={still.shownW}
        caption={still.caption}
        draw={(ctx, size) => {
          const s = (state ??= still.state());
          const [a = 0, b = 0] = game.standing(s).points;
          const own = table("Them", false);
          own.see({ now: s, known: s, sure: s, time: s.tick, knownTime: s.tick, points: [a, b], waiting: false, over: false, away: false, still: true, as: "replay" }, 0);
          own.draw(ctx, size);
        }}
      />
    );
  };
}
