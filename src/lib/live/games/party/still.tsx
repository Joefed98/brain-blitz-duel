/** The picture before a whole-room round: the game's own table, at the start of a deal. */
import type { ComponentType } from "react";
import { CardStill } from "@/components/puzzles/CardStill";
import type { PartyState } from "./party";
import type { PartySpec } from "./spec";

export function partyStill<C>({ still, table }: PartySpec<C>): ComponentType {
  let state: PartyState<C> | null = null;
  return function Still() {
    return (
      <CardStill
        width={390} height={450} shownW={260} caption={still.caption}
        draw={(ctx, size) => {
          const s = (state ??= still.state());
          const own = table(false);
          own.see({ now: s, time: s.tick, me: -1, waiting: false, over: false, still: true, as: "replay" }, 0);
          own.draw(ctx, size);
        }}
      />
    );
  };
}
