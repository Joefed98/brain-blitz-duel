/**
 * Rainbow Bridge inkRev 22's perfect run (tool code): each drop's proved bridges (`ref`, inkPluckDeal.ts) drawn at a finger's pace, its
 * proved pull let go on the tick the coin lands. Every input goes through the real sim, as the phone records it. The pauses are a
 * person's: `ORACLE_PACE`. ink-pluck-deal.ts keeps the seeds this takes to 200 through the server replay.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { INK_INPUT_LIFT, INK_INPUT_RELEASE, inkBridgeGameFor, INK_REV_PLUCK, type InkState } from "../src/lib/arcade/inkBridge";
import { INK_INPUT_GRAB, INK_INPUT_LET, INK_INPUT_PEN, INK_INPUT_PULL, INK_PLUCK, pluckLandings, pluckLine, pluckSpoutCoin, pluckThrowWay, pluckWay, type PluckBridge } from "../src/lib/arcade/inkPluck";
import type { Level } from "../src/lib/levels/levels";

/** Ticks to look at a new drop, px a tick the finger draws, ticks from the last line to Drop and from Drop to the touch, ticks of pulling. */
export const ORACLE_PACE = { look: 66, draw: 9, press: 16, touch: 20, pull: 14 } as const;

/** Feeds the real sim one tick at a time and keeps the log. */
export class InkHand {
  log: ArcadeInputEvent[] = [];
  readonly game;
  s: InkState;
  private n = 0;
  constructor(readonly seed: number, readonly level: Level) {
    this.game = inkBridgeGameFor(INK_REV_PLUCK, level);
    this.s = this.game.init(seed);
  }
  get over(): boolean {
    return this.game.isOver(this.s);
  }
  do(k?: number, a = 0, b = 0, c = 0): void {
    if (this.over) return;
    const e = k === undefined ? null : { t: this.s.tick + 1, k, a: Math.round(a), b: Math.round(b), c, d: 0 };
    if (e) this.log.push(e);
    this.s = this.game.step(this.s, e);
  }
  wait(ticks: number): void {
    for (let i = 0; i < ticks; i++) this.do();
  }
  press(k: number): void {
    this.do(k, (this.n = (this.n + 1) % 256));
  }
  seq(): number {
    return (this.n = (this.n + 1) % 256);
  }
  /** A straight line, drawn. */
  line(l: readonly number[], pace: number): void {
    const [ax, ay, bx, by] = l as [number, number, number, number];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / pace));
    for (let i = 0; i <= n; i++) this.do(INK_INPUT_PEN, 4 * (ax + ((bx - ax) * i) / n), 4 * (ay + ((by - ay) * i) / n), i ? 0 : 1);
    this.press(INK_INPUT_LIFT);
  }
}

/** Ticks to hold Drop back so the proved pull meets the pot and the birds where they will be; -1 if it never does. */
export function bestWait(s: InkState, bridges: readonly PluckBridge[], pull: number | undefined, lean = 0, step = 2): number {
  const lvl = s.list[s.level]!;
  for (let w = 0; w <= lvl.slidePeriod; w += step) {
    const drop = s.tick + w;
    if (pull === undefined) {
      if (pluckWay(pluckSpoutCoin(lvl), lvl, bridges, drop + INK_PLUCK.rattle, 600).end === "pot") return w;
      continue;
    }
    const lands = pluckLandings(pluckSpoutCoin(lvl), lvl, bridges, drop, INK_PLUCK.rattle);
    const on = lands[bridges.length - 1];
    if (on && on.i === bridges.length - 1 && pluckThrowWay(lvl, bridges, on.i, on.x, on.y, pull, lean, 1024, on.at, 400).end === "pot") return w;
  }
  return -1;
}

export function solveInkPluck(seed: number, level: Level): { log: ArcadeInputEvent[]; state: InkState; score: number } {
  const h = new InkHand(seed, level);
  for (let n = 0; n < 6 && !h.over; n++) {
    while (!h.over && h.s.pluck!.cheer) h.do();
    const lvl = h.s.list[h.s.level]!;
    h.wait(ORACLE_PACE.look);
    for (const l of lvl.ref) h.line(l, ORACLE_PACE.draw);
    h.wait(ORACLE_PACE.press);
    const w = bestWait(h.s, lvl.ref.map((l) => pluckLine(l[0]!, l[1]!, l[2]!, l[3]!)!), lvl.refPull);
    if (w < 0) break;
    h.wait(w);
    h.press(INK_INPUT_RELEASE);
    const last = lvl.ref.length - 1;
    for (let k = 0; h.s.dropping && k < 900; k++) {
      const p = h.s.pluck!;
      if (lvl.refPull === undefined) h.do();
      else if (!p.hold && !p.made.length && k >= ORACLE_PACE.touch && p.next?.i === last && p.next.at - h.s.tick <= ORACLE_PACE.pull + 12) {
        h.do(INK_INPUT_GRAB, 4 * 200, 4 * 560, h.seq());
        for (let i = 1; i <= ORACLE_PACE.pull && h.s.dropping; i++) h.do(INK_INPUT_PULL, (lvl.refPull * i) / ORACLE_PACE.pull);
        while (h.s.dropping && h.s.pluck!.hold && h.s.tick + 1 < h.s.pluck!.hold.at) h.do();
        h.do(INK_INPUT_LET, lvl.refPull, 0, h.seq());
      } else h.do();
    }
    if (h.s.levels !== n + 1) break;
  }
  while (!h.over) h.do();
  return { log: h.log, state: h.s, score: h.game.score(h.s) };
}
