/**
 * Cue Ball live as its screens draw it: the table, as Practice's own state, in every moment of a match (the wait, the lag, a turn,
 * the end), and the other player's cue, glided between the ten times a second it is heard of. Drawing only.
 */
import { POOL_AIM, POOL_BLACK, POOL_CUE, POOL_DONE, POOL_ROLL, type PoolState } from "@/lib/arcade/pool";
import { POOL_PRESENT } from "@/lib/arcade/poolV6.renderer";
import { poolWrapAngle } from "@/lib/arcade/poolCue";
import { opened } from "../opener";
import { cueBallOwns, type CueBallLiveState, type CueBallTable } from "./game";
import { cueBallPoolState, type CueBallShown } from "./view";

/** How long a shown cue takes to come most of the way to where it was last said to be, ms. */
const GLIDE_MS = 70;

/** A table on its own clock, seen by `seat`. What a shot has dropped is given to the views as solo's own state would. */
export function cueBallTableState(table: CueBallTable, seat: number, turns: number, white: { x: number; y: number } | null = null): PoolState {
  const s = cueBallPoolState(table, seat, turns);
  const dropped = table.shot?.dropped ?? [];
  return {
    ...s,
    // The rail under the table says what a foul was, not a chip on it.
    foulTick: 0,
    shotSpots: dropped.filter((id) => cueBallOwns(seat, id)).length,
    shotStripes: dropped.filter((id) => cueBallOwns(1 - seat, id)).length,
    shotBlack: dropped.includes(POOL_BLACK) ? 1 : 0,
    shotCue: dropped.includes(POOL_CUE) ? 1 : 0,
    ...(white ? { balls: s.balls.map((b) => (b.id === POOL_CUE && !b.down ? { ...b, ...white } : b)) } : null),
  };
}

/** The moment `state` is at. `over`: the match is, so the black's pocket is lit for its winner and the room dims for the other. */
export function cueBallDrawn(state: CueBallLiveState, seat: number, { white = null, over = false }: { white?: { x: number; y: number } | null; over?: boolean } = {}): PoolState {
  const { table, turns } = state.play;
  const s = cueBallTableState(table, seat, turns, white);
  // Until the lag is settled the white waits: each player has one of their own (marks.renderer.ts).
  if (!opened(state)) return { ...s, phase: POOL_AIM, balls: s.balls.map((b) => (b.id === POOL_CUE ? { ...b, down: 1 } : b)) };
  if (over && table.blackTo !== null) return { ...s, phase: POOL_DONE, over: 1, black: table.blackTo === seat ? 1 : 0, shotBlack: 1 };
  return s;
}
export const cueBallRolling = (s: PoolState): boolean => s.phase === POOL_ROLL;

/** The other player's cue, between one word of it and the next. */
export class CueGlide {
  private at: CueBallShown | null = null;

  next(to: CueBallShown | null, ms: number): CueBallShown | null {
    const from = this.at;
    if (!to || !from || from.turns !== to.turns) return (this.at = to);
    const k = 1 - Math.exp(-ms / GLIDE_MS);
    const mix = (a: number, b: number) => a + (b - a) * k;
    return (this.at = {
      ...to,
      angle: poolWrapAngle(from.angle + poolWrapAngle(to.angle - from.angle) * k),
      power: mix(from.power, to.power),
      white: to.white && from.white ? { x: Math.round(mix(from.white.x, to.white.x)), y: Math.round(mix(from.white.y, to.white.y)) } : to.white,
    });
  }
}

/** The camera over the table at once: a match opens on the whole of it. */
export function cueBallFromAbove(): void {
  const { cam } = POOL_PRESENT;
  const was = cam.behindOk;
  cam.behindOk = true;
  cam.follow(true, -1e9);
  cam.behindOk = was;
}
