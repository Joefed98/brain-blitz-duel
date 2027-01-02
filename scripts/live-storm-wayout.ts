/**
 * The proof behind The Storm live's `roomFor` (docs/live/games/storm.md): on a fine grid of the arena, from which places can the spark
 * still come through the storm, tick by tick, without and with the lightning sent at that moment? Worked back from a second after
 * it is over. Steps of 9 px straight or slanted a tick are under the spark's own 13, so a way found here is a way a player has.
 */
import { STORM_EDGE, STORM_H, STORM_TOP, STORM_W, stormClear, stormLive, type StormPlan } from "../src/lib/arcade/storm";
import { inColumn } from "../src/lib/live/games/storm/game";
import { STORM_LIVE_TUNING as T } from "../src/lib/live/games/storm/tuning";

const STEP = 9;
const X0 = STORM_EDGE;
const Y0 = STORM_TOP + STORM_EDGE;
const COLS = Math.floor((STORM_W - 2 * STORM_EDGE) / STEP) + 1;
const ROWS = Math.floor((STORM_H - STORM_EDGE - Y0) / STEP) + 1;

export interface WayOut {
  /** Places from which the storm alone can be outlasted, and of those the ones from which it can't be once the strikes are in it. */
  open: number;
  shut: number;
  /** The same, asked only `late` ticks before they strike. */
  lateOpen: number;
  lateShut: number;
}
export function wayOut(plan: StormPlan, tick: number, xs: readonly number[], late = 30): WayOut {
  const go = tick + T.mark;
  const end = go + T.strike - 1;
  const last = end + 60;
  const near = plan.threats.filter((th) => th.go <= last && th.end >= tick);
  const columns = Uint8Array.from({ length: COLS }, (_, i) => (xs.some((x) => inColumn(x, (X0 + i * STEP) * 256)) ? 1 : 0));
  const size = COLS * ROWS;
  const back = (strikes: boolean, clear: readonly Uint8Array[]): [Uint8Array, Uint8Array] => {
    let on = new Uint8Array(size).fill(1);
    let atLate = on;
    for (let t = last; t >= tick; t--) {
      const safe = clear[t - tick]!;
      const now = new Uint8Array(size);
      const struck = strikes && t >= go && t <= end;
      for (let y = 0; y < ROWS; y++)
        for (let x = 0; x < COLS; x++) {
          const i = y * COLS + x;
          if (!safe[i] || (struck && columns[x])) continue;
          for (let dy = y ? -1 : 0; dy <= (y < ROWS - 1 ? 1 : 0) && !now[i]; dy++) for (let dx = x ? -1 : 0; dx <= (x < COLS - 1 ? 1 : 0); dx++) if (on[i + dy * COLS + dx]) { now[i] = 1; break; }
        }
      on = now;
      if (t === go - late) atLate = now;
    }
    return [on, atLate];
  };
  const clear = Array.from({ length: last - tick + 1 }, (_, n) => {
    const t = tick + n;
    const live = near.filter((th) => stormLive(th, t));
    const safe = new Uint8Array(size);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) safe[y * COLS + x] = live.every((th) => stormClear(th, t, (X0 + x * STEP) * 256, (Y0 + y * STEP) * 256) > 0) ? 1 : 0;
    return safe;
  });
  const [a, aLate] = back(false, clear);
  const [b, bLate] = back(true, clear);
  const count = (p: Uint8Array, q: Uint8Array): [number, number] => [p.reduce((n, v) => n + v, 0), p.reduce((n, v, i) => n + (v && !q[i] ? 1 : 0), 0)];
  const [open, shut] = count(a, b);
  const [lateOpen, lateShut] = count(aLate, bLate);
  return { open, shut, lateOpen, lateShut };
}
