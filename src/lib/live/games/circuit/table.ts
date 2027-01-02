/** Circuit Duel live's table: the board as drawn, a tap on a tile, and the sounds of what happens. */
import { circuitLiveSounds } from "@/lib/fx/gameSounds";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import type { FingerKind, Look, VersusInput, VersusTable } from "../versus/spec";
import { clTileAt, drawCircuitLive, type CircuitLivePicture, type ClFresh } from "./board.renderer";
import { CIRCUIT_LIVE_TAP, CL_CELLS, CL_COLS, CL_ROWS, clCanTurn, clX, clY, type CircuitLiveState } from "./game";

type S = CircuitLiveState;
type Kept = ClFresh extends infer F ? (F extends ClFresh ? Omit<F, "age"> & { at: number } : never) : never;
const MOVES: Record<string, readonly [number, number]> = { ArrowUp: [0, -1], ArrowRight: [1, 0], ArrowDown: [0, 1], ArrowLeft: [-1, 0] };

export class CircuitTable implements VersusTable<S> {
  private picture: CircuitLivePicture | null = null;
  private was: { now: S; known: S } | null = null;
  private fresh: Kept[] = [];
  private acted = false;
  private cursor = -1;
  private at = 0;
  private readonly sounds: ReturnType<typeof circuitLiveSounds> | null;
  constructor(private readonly rival: string, sounds: boolean) {
    this.sounds = sounds ? circuitLiveSounds() : null;
  }
  forget(): void {
    this.was = null;
    this.fresh = [];
  }
  see(look: Look<S>, at: number): void {
    const { now, known } = look;
    const { was, sounds } = this;
    this.at = at;
    if (was && now.tick >= was.now.tick && now.tick - was.now.tick < 30) {
      // My own doings at once; the rival's once they are known.
      for (const [s, before, seat] of [[now, was.now, 0], [known, was.known, 1]] as const) {
        const mine = seat === 0;
        const { gold, loop, burn } = s.news[seat];
        const old = before.news[seat];
        if (gold && gold.t > (old.gold?.t ?? 0)) {
          sounds?.gold(mine);
          this.fresh.push({ kind: "gold", mine, at, i: gold.i });
        }
        if (loop && loop.t > (old.loop?.t ?? 0)) {
          sounds?.loop(mine, loop.points);
          this.fresh.push({ kind: "loop", mine, at, ring: loop.ring, inside: loop.inside, points: loop.points });
        }
        if (burn && burn.t > (old.burn?.t ?? 0)) {
          sounds?.burn(mine);
          this.fresh.push({ kind: "burn", mine, at, i: burn.i, trail: burn.trail });
        }
        if (mine && s.s[0].trail.length && !before.s[0].trail.length) sounds?.launch();
      }
      if (now.turned.some((t, i) => t > was.now.tick && now.hand[i]! & 1)) sounds?.turn(true);
      else if (known.turned.some((t, i) => t > was.known.tick && known.hand[i]! & 2)) sounds?.turn(false);
    }
    this.was = { now, known };
    this.fresh = this.fresh.filter((f) => at - f.at < 1_200);
    this.picture = {
      s: now, time: look.time, rival: look.as === "player" ? this.rival : "", words: look.as !== "tv", away: look.away, waiting: look.waiting, over: look.over, still: look.still, low: arcadeReducedEffects(),
      fresh: this.fresh.map(({ at: from, ...f }) => ({ ...f, age: at - from }) as ClFresh),
      hint: !this.acted && !look.waiting && !look.over && look.as === "player" && now.tick < 480, cursor: this.cursor,
    };
  }
  draw(ctx: CanvasRenderingContext2D, size: { width: number; height: number }): void {
    if (this.picture) drawCircuitLive(ctx, this.picture, size);
  }
  private tap(i: number): VersusInput | null {
    const s = this.was?.now;
    if (!s || i < 0) return null;
    this.acted = true;
    if (clCanTurn(s, 0, i)) return [CIRCUIT_LIVE_TAP, [i]];
    this.sounds?.refused();
    this.fresh.push({ kind: "refused", mine: true, at: this.at, i });
    return null;
  }
  finger(kind: FingerKind, x: number, y: number, size: { width: number; height: number }): VersusInput | null {
    if (kind !== "down") return null;
    this.cursor = -1;
    return this.tap(clTileAt(size, x, y));
  }
  key(kind: "down" | "up", key: string): VersusInput | boolean {
    const move = MOVES[key];
    if (!move && key !== " " && key !== "Enter") return false;
    if (kind === "up") return true;
    const on = this.cursor < 0 ? (CL_CELLS - 1) / 2 : this.cursor;
    if (!move) return this.tap(on) ?? true;
    const [x, y] = [clX(on) + move[0], clY(on) + move[1]];
    this.cursor = x < 0 || y < 0 || x >= CL_COLS || y >= CL_ROWS ? on : y * CL_COLS + x;
    return true;
  }
}
