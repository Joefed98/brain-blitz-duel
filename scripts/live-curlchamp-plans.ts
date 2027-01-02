/**
 * Whole matches of live Curl Champ worked out beforehand, for its screen check and its compare sheets: where each player asks each stone to
 * stop, so that the ends come out as wanted. Nobody sweeps, no stone touches another, and no count hangs on a few centimetres. Not a check.
 */
import { CU, CURL_INPUT_THROW, curlCall, curlDist } from "../src/lib/arcade/curling";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { curlChampLiveGame2, type CurlChampLiveState } from "../src/lib/live/games/curlchamp/game";
import { CURL_CHAMP_INPUT_ORDER } from "../src/lib/live/games/curlchamp/opener";

export interface PlannedStone {
  x: number;
  y: number;
  turn: 0 | 1;
}
/** Each seat's stones in the order it throws them, the opening stone first; null is one left to the clock. */
export type CurlPlan = [(PlannedStone | null)[], (PlannedStone | null)[]];

const throwOf = ({ x, y, turn }: PlannedStone): readonly number[] => {
  const { broomX, weight } = curlCall(0, x, y, turn);
  return [broomX, 0, weight * 2 + turn, 0];
};
const game = curlChampLiveGame2;
/** Plays on until `stop`, `at` giving what a seat does when it may throw. */
function run(s: CurlChampLiveState, stone: (seat: number) => PlannedStone | null, stop: (s: CurlChampLiveState) => boolean): CurlChampLiveState | null {
  const done = new Set<string>();
  while (!stop(s) && !game.isOver(s)) {
    const inputs = [0, 1].map((seat): ArcadeInputEvent | null => {
      const o = s.opener;
      const event = (k: number, p: readonly number[]) => ({ t: s.tick + 1, k, a: p[0] ?? 0, b: p[1] ?? 0, c: p[2] ?? 0, d: p[3] ?? 0 });
      if (!s.openedAt) {
        if (o.winner !== null) return o.winner === seat ? event(CURL_CHAMP_INPUT_ORDER, [1]) : null;
        const key = `o${seat}${o.retakes}`;
        if (o.stage[seat] !== 0 || s.tick <= o.since || done.has(key)) return null;
        done.add(key);
        const p = stone(seat);
        return p && event(CURL_INPUT_THROW, throwOf(p));
      }
      const { play } = s;
      const key = `t${play.turns}`;
      if (play.turn !== seat || play.moving || play.table.clearAt || s.tick < s.openedAt + 2 || play.tick < play.since + 2 || done.has(key)) return null;
      done.add(key);
      const p = stone(seat);
      return p && event(CURL_INPUT_THROW, throwOf(p));
    });
    s = game.step(s, inputs);
    if ((s.openedAt ? s.play.table.sheet : s.opener.sheets[0]!).hits > 0) return null;
  }
  return s;
}
/** The stones' distances, nearest first, are well apart. */
const clear = (s: CurlChampLiveState): boolean => {
  const { sheet } = s.play.table;
  const d = sheet.x.flatMap((x, i) => (sheet.live[i] ? [curlDist(x, sheet.y[i]!) / CU] : [])).sort((a, b) => a - b);
  return d.every((n, i) => !i || n - d[i - 1]! > 9) && d.every((n) => Math.abs(n - 183) > 12);
};

/** `gains`: each end's points for seat 0 (below nothing: seat 1's), then each pair of extra stones' (0: both are left to the clock). `opener`: who is nearer. */
export function curlPlan(seed: number, gains: readonly number[], { opener = 0, decider = false }: { opener?: 0 | 1; decider?: boolean } = {}): CurlPlan {
  let r = seed;
  const roll = (n: number): number => ((r = (Math.imul(r, 1103515245) + 12345) >>> 0) >>> 8) % n;
  const plan: CurlPlan = [[], []];
  const near = { x: 0, y: 0, turn: 0 as const };
  const far = { x: 30, y: 95, turn: 1 as const };
  plan[opener].push(near);
  plan[1 - opener]!.push(far);
  let s = run(game.init(seed, { level: "normal", decider }), (seat) => plan[seat as 0 | 1][0]!, (at) => at.openedAt > 0 && at.tick > at.openedAt)!;
  gains.forEach((gain, i) => {
    const extra = i >= 2;
    for (let tries = 0; ; tries++) {
      if (tries > 4000) throw new Error(`no plan for an end of ${gain}`);
      const mine: CurlPlan = [[], []];
      const banked = s.play.table.banked;
      const end = run(s, (seat) => {
        const p = extra && gain === 0 ? null : { x: roll(221) - 110, y: roll(191) - 110, turn: roll(2) as 0 | 1 };
        mine[seat as 0 | 1].push(p);
        return p;
      }, (at) => at.play.table.ends > i || at.play.table.over);
      if (!end || (!(extra && gain === 0) && !clear(end))) continue;
      const { points } = end.play.table;
      if (points[0] - banked[0] - (points[1] - banked[1]) !== gain) continue;
      for (const seat of [0, 1] as const) plan[seat].push(...mine[seat]);
      s = end;
      return;
    }
  });
  return plan;
}

if (import.meta.main) {
  const from = Date.now();
  console.log(JSON.stringify(curlPlan(120, [-1, 2])), Date.now() - from, "ms");
  console.log(JSON.stringify(curlPlan(7, [1, -1, 0, 1])), Date.now() - from, "ms");
}
