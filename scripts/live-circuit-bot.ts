/** The Circuit Duel live's scripted player: it looks a few tiles ahead of its spark for gold or a loop worth closing, and turns the tiles on the way one tap at a time. */
import { CT_CROSS, CT_OPP, ctAccepts, ctExitFor, ctRotate } from "../src/lib/arcade/circuitBase";
import { FieldPhone } from "../src/lib/live/field/phone";
import { CIRCUIT_LIVE_TAP, circuitLiveGame, circuitLiveTurn, CL_CELLS, CL_COLS, CL_ROWS, clAhead, clCanTurn, clInside, clRoute, clTurnCell, clWires, clX, clY, type CircuitLiveState } from "../src/lib/live/games/circuit/game";
import { simRandom, type SimBot } from "./live-field-sim";

export interface CircuitSkill {
  /** Tiles it looks ahead; ticks between taps; how often it slips, percent. */
  depth: number;
  rest: number;
  slip: number;
  /** How often, with nothing to do for itself, it turns a tile on the rival's way, percent. */
  spoil: number;
}
export const CIRCUIT_EVEN: CircuitSkill = { depth: 7, rest: 13, slip: 4, spoil: 50 };
export const CIRCUIT_WEAK: CircuitSkill = { depth: 3, rest: 30, slip: 22, spoil: 0 };
const step = (i: number, side: number): number => {
  const x = clX(i) + (side === 2 ? 1 : side === 8 ? -1 : 0);
  const y = clY(i) + (side === 4 ? 1 : side === 1 ? -1 : 0);
  return x < 0 || y < 0 || x >= CL_COLS || y >= CL_ROWS ? -1 : y * CL_COLS + x;
};

/** Thinks as seat 0 (the bottom). */
export class CircuitMind {
  private next = 0;
  private readonly below: (n: number) => number;
  constructor(seed: number, private readonly skill: CircuitSkill = CIRCUIT_EVEN) {
    this.below = simRandom(seed * 17 + 3);
  }
  /** The tile to tap now, or -1. */
  think(s: CircuitLiveState): number {
    if (s.tick < this.next) return -1;
    const wires = clWires(s);
    const spark = s.s[0];
    const { depth } = this.skill;
    let best = { worth: -1e9, taps: [] as number[] };
    const path: number[] = [];
    const them = s.s[1].trail.at(-1)?.i ?? -1;
    const go = (i: number, from: number, left: number, worth: number, taps: number[]): void => {
      const done = (w: number) => void (w > best.worth && (best = { worth: w, taps }));
      if (i < 0 || wires[i] === 2) return done(worth - 60 + path.length * 8);
      const own = spark.trail.findIndex((e) => e.i === i);
      const again = path.indexOf(i);
      if (own >= 0 || again >= 0) {
        const ring = own >= 0 ? [...spark.trail.slice(own).map((e) => e.i), ...path] : path.slice(again);
        const inside = clInside(ring);
        const golds = inside.filter((c) => s.gold[c]).length;
        return done(worth + (inside.length ? 32 * inside.length + 32 * inside.filter((c) => wires[c] === 2).length + 64 * golds + (inside.includes(them) ? 64 : 0) : -30) - path.length * 2 - taps.length * 2);
      }
      if (left === 0) {
        const near = Math.min(...s.gold.flatMap((g, c) => (g ? [Math.abs(clX(c) - clX(i)) + Math.abs(clY(c) - clY(i))] : [])), 12);
        return done(worth - near * 4 - taps.length * 2);
      }
      path.push(i);
      const gain = s.gold[i] ? 34 - path.length * 2 : 0;
      const m = s.grid[i]!;
      const free = clCanTurn(s, 0, i, wires);
      const seen = new Set<number>();
      let tile = m;
      for (let k = 0; k < (free && m !== CT_CROSS ? 4 : 1); k++, tile = ctRotate(tile)) {
        if (!ctAccepts(tile, from)) continue;
        const to = ctExitFor(tile, from);
        if (seen.has(to)) continue;
        seen.add(to);
        // There has to be time for the taps before the spark is there.
        if ((taps.length + k) * this.skill.rest > path.length * 52) continue;
        go(step(i, to), CT_OPP[to]!, left - 1, worth + gain, k ? [...taps, ...Array<number>(k).fill(i)] : taps);
      }
      if (!seen.size) done(worth - 60 + path.length * 8);
      path.pop();
    };
    const a = clAhead(s, 0);
    go(a.i, a.from, depth, 0, []);
    const tap = best.taps[0];
    if (tap === undefined) {
      const theirs = clRoute(s, 1, 4, wires).steps.slice(1).find((e) => clCanTurn(s, 0, e.i, wires))?.i;
      if (theirs === undefined || path.includes(theirs)) return -1;
      this.next = s.tick + 2 * this.skill.rest + this.below(40);
      return this.below(100) < this.skill.spoil ? theirs : -1;
    }
    this.next = s.tick + this.skill.rest + this.below(8);
    return this.below(100) < this.skill.slip ? this.below(CL_CELLS) : tap;
  }
}

export class CircuitLiveBot implements SimBot<CircuitLiveState> {
  readonly phone: FieldPhone<CircuitLiveState>;
  private readonly mind: CircuitMind;
  constructor(seed: number, skill: CircuitSkill = CIRCUIT_EVEN, game = circuitLiveGame) {
    this.phone = new FieldPhone(game);
    this.mind = new CircuitMind(seed, skill);
  }
  frame(now: number): void {
    const { phone } = this;
    const frames = phone.phase === "playing" && phone.startsIn(now) === 0 ? phone.frames(now) : [];
    const s = frames[frames.length - 1];
    if (!s) return;
    const i = this.mind.think(phone.seat === 1 ? circuitLiveTurn(s) : s);
    if (i >= 0) phone.input(CIRCUIT_LIVE_TAP, [phone.seat === 1 ? clTurnCell(i) : i], now);
  }
}
