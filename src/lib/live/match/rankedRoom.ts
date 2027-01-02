/**
 * The ranked match a live game's screens stand in, for what they then say differently (docs/rated/live-ranked.md): the room gives
 * it, and every live game's shared screens (../games/kit) read it, so a game itself has nothing to pass on. Null everywhere else.
 */
import { createContext } from "react";
import type { LiveRanked } from "./people";

export const RankedRoom = createContext<LiveRanked | null>(null);
