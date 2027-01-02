/** The Divide live's scripted player: it sees the board from its own end, goes out for land, cuts a wire it can reach and runs home from danger. */
import { FieldPhone } from "../src/lib/live/field/phone";
import { DIVIDE_LIVE_COLS as COLS, DIVIDE_LIVE_INPUT, DIVIDE_LIVE_ROWS as ROWS, divideClaim, divideLiveCan, divideLiveGame, divideLiveNext, divideLiveTurn, divideLiveTurnDir, type DivideLiveState } from "../src/lib/live/games/divide/game";
import { simRandom, type SimBot } from "./live-field-sim";

export interface DivideSkill {
  /** How far out it goes, squares at most; how likely it is to go for a wire (percent); how close danger comes before it turns home. */
  reach: number;
  hunt: number;
  nerve: number;
}
export const DIVIDE_EVEN: DivideSkill = { reach: 9, hunt: 60, nerve: 4 };
const N = COLS * ROWS;
const far = (a: number, b: number) => Math.abs((a % COLS) - (b % COLS)) + Math.abs(Math.floor(a / COLS) - Math.floor(b / COLS));

/** Thinks as seat 0 (the bottom), whichever seat it has: give it the turned state. */
export class DivideMind {
  private path: number[] = [];
  private at = -1;
  private hunting = false;
  private readonly below: (n: number) => number;
  constructor(seed: number, private readonly skill: DivideSkill = DIVIDE_EVEN) {
    this.below = simRandom(seed * 13 + 5);
  }
  /** The shortest way to a square `goal` likes, never over `not`. */
  private way(from: number, goal: (cell: number) => boolean, not: (cell: number) => boolean): number[] | null {
    const back = new Int32Array(N).fill(-2);
    back[from] = -1;
    const queue = [from];
    for (let i = 0; i < queue.length; i++) {
      const cell = queue[i]!;
      if (cell !== from && goal(cell)) {
        const out = [cell];
        for (let c = back[cell]!; c >= 0 && c !== from; c = back[c]!) out.push(c);
        return out.reverse();
      }
      for (let d = 1; d <= 4; d++) {
        if (!divideLiveCan(0, cell, d)) continue;
        const next = divideLiveNext(cell, d);
        if (back[next] !== -2 || not(next)) continue;
        back[next] = cell;
        queue.push(next);
      }
    }
    return null;
  }
  /** A trip: out from the land's edge, across, and back to it. The best of a few by what it takes for its length. */
  private trip(s: DivideLiveState, from: number): number[] {
    let best: { path: number[]; worth: number } | null = null;
    const edge: number[] = [];
    for (let i = 0; i < N; i++) if (s.owner[i] === 1 && [1, 2, 3, 4].some((d) => divideLiveCan(0, i, d) && s.owner[divideLiveNext(i, d)] !== 1)) edge.push(i);
    for (let n = 0; n < 14 && edge.length; n++) {
      const start = edge[this.below(edge.length)]!;
      const out = 1 + this.below(4);
      const turn = out % 2 ? (this.below(2) ? 2 : 4) : this.below(2) ? 1 : 3;
      const legs = [[out, 2 + this.below(this.skill.reach - 1)], [turn, 2 + this.below(this.skill.reach - 1)], [divideLiveTurnDir(out), ROWS]] as const;
      const line: number[] = [];
      let cell = start;
      let home = false;
      for (const [dir, steps] of legs) {
        for (let i = 0; i < steps && !home; i++) {
          if (!divideLiveCan(0, cell, dir)) break;
          cell = divideLiveNext(cell, dir);
          if (s.owner[cell] === 1) home = line.length > 2;
          else line.push(cell);
          if (line.length > 40) break;
        }
      }
      if (!home || line.length < 4) continue;
      const to = start === from ? [] : this.way(from, (c) => c === start, (c) => s.owner[c] !== 1);
      if (!to) continue;
      const took = divideClaim(s.owner, 0, line);
      const stolen = took.filter((c) => s.owner[c] === 2).length;
      const beacons = s.beacons.filter((b) => took.includes(b)).length;
      const worth = ((took.length + stolen + 20 * beacons) * 100) / (line.length + to.length / 2 + 4) + this.below(60);
      if (!best || worth > best.worth) best = { path: [...to, ...line, cell], worth };
    }
    return best?.path ?? [];
  }
  /** The way to go now, or 0 for nothing new. Asked once a frame. */
  think(s: DivideLiveState): number {
    const [me, them] = s.p;
    if (me.down) {
      this.path = [];
      this.at = -1;
      return 0;
    }
    const here = me.to >= 0 ? me.to : me.cell;
    if (here === this.at && !(me.to < 0)) return 0;
    this.at = here;
    while (this.path.length && this.path[0] !== here && this.path.includes(here)) this.path.shift();
    if (this.path[0] === here) this.path.shift();
    const mine = (c: number) => s.owner[c] === 1;
    if (me.trail.length || s.owner[here] !== 1) {
      const on = new Set(me.trail);
      const near = them.down ? 99 : Math.min(...[...on].map((c) => far(c, them.cell)), far(here, them.cell));
      const spark = Math.min(99, ...s.sparks.filter((q) => !q.out).flatMap((q) => me.trail.map((c) => far(c, Math.floor((q.y / 256 - 8) / 24 + 1) * COLS + Math.floor((q.x / 256 - 8) / 24 + 1)))));
      if (me.fire || (near <= this.skill.nerve && !this.hunting) || spark <= 3) {
        const back = this.way(here, mine, (c) => on.has(c));
        if (back) this.path = back;
        this.hunting = false;
      }
    } else this.hunting = false;
    if (!me.fire && !this.hunting && them.trail.length > 2 && !them.down && this.below(100) < this.skill.hunt) {
      const on = new Set(me.trail);
      const wire = new Set(them.trail.slice(0, -1));
      const go = this.way(here, (c) => wire.has(c), (c) => on.has(c));
      if (go && go.length < 9 && go.length < 3 + far(them.cell, them.anchor)) {
        this.path = go;
        this.hunting = true;
      }
    }
    if (!this.path.length) {
      this.hunting = false;
      if (s.owner[here] === 1) this.path = this.trip(s, here);
      else this.path = this.way(here, mine, (c) => me.trail.includes(c)) ?? [];
    }
    const next = this.path[0];
    if (next === undefined) return 0;
    const dir = next === here - COLS ? 1 : next === here + 1 ? 2 : next === here + COLS ? 3 : next === here - 1 ? 4 : 0;
    if (!dir) this.path = [];
    return dir;
  }
}

export class DivideLiveBot implements SimBot<DivideLiveState> {
  readonly phone: FieldPhone<DivideLiveState>;
  private readonly mind: DivideMind;
  private last = 0;
  constructor(seed: number, skill: DivideSkill = DIVIDE_EVEN, game = divideLiveGame) {
    this.phone = new FieldPhone(game);
    this.mind = new DivideMind(seed, skill);
  }
  frame(now: number): void {
    const { phone } = this;
    const frames = phone.phase === "playing" && phone.startsIn(now) === 0 ? phone.frames(now) : [];
    const s = frames[frames.length - 1];
    if (!s) return;
    const mine = phone.seat === 1 ? divideLiveTurn(s) : s;
    const dir = this.mind.think(mine);
    const r = mine.p[0];
    if (!dir || (dir === r.dir && r.to >= 0 && !r.want && !this.last)) return void (this.last = 0);
    this.last = dir === r.dir ? 0 : dir;
    phone.input(DIVIDE_LIVE_INPUT, [phone.seat === 1 ? divideLiveTurnDir(dir) : dir], now);
  }
}
