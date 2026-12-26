/**
 * A small complete game for a room, to prove the shared field with something Hundred Metres hasn't got: players who act on
 * the same things and get in each other's way. Everybody steers a disc after the same coins; discs push apart; the first to
 * touch a coin has it. Only the newest steer counts ("latest"). For live-crowd-check.ts; not a game for players.
 */
import { isqrt, rngBelow } from "../src/lib/arcade/engine";
import { CROWD_SEATS, type CrowdGame, type CrowdSetup } from "../src/lib/live/crowd/game";
import { CrowdPhone } from "../src/lib/live/crowd/phone";
import type { CrowdBot } from "./live-crowd-sim";
import { simRandom } from "./live-field-sim";

const W = 1_000 * 256;
const R = 24 * 256;
const SPEED = 6 * 256;

interface Disc { x: number; y: number; tx: number; ty: number; coins: number; here: number }
export interface ToyState { tick: number; rng: number; coin: [number, number]; taken: number; discs: (Disc | null)[] }

const spot = (rng: number): { rng: number; at: [number, number] } => {
  const x = rngBelow(rng, W);
  const y = rngBelow(x.state, W);
  return { rng: y.state, at: [x.value, y.value] };
};

export const scrambleGame: CrowdGame<ToyState> = {
  id: "scramble", rev: 1, runTicks: 40 * 60, enterTicks: 20 * 60, delayTicks: 12, late: "latest",
  inputRanges: [{ k: 1, a: [0, W], b: [0, W], c: [0, 0], d: [0, 0] }],
  init: (seed: number, _setup: CrowdSetup) => {
    const first = spot(seed | 0);
    return { tick: 0, rng: first.rng, coin: first.at, taken: 0, discs: Array.from({ length: CROWD_SEATS }, () => null) };
  },
  step: (prev, { inputs, enter, leave }) => {
    const s: ToyState = { ...prev, tick: prev.tick + 1, discs: prev.discs.map((d) => d && { ...d }) };
    for (const seat of enter) {
      const x = ((seat + 1) * W) / 17 | 0;
      s.discs[seat] = { ...(s.discs[seat] ?? { x, y: W / 2, tx: x, ty: W / 2, coins: 0 }), here: 1 };
    }
    for (const seat of leave) if (s.discs[seat]) s.discs[seat].here = 0;
    const out = s.discs.flatMap((d, seat) => (d?.here ? [{ d, seat }] : []));
    for (const { d, seat } of out) {
      const e = inputs[seat];
      if (e) [d.tx, d.ty] = [e.a, e.b];
      const [dx, dy] = [d.tx - d.x, d.ty - d.y];
      const far = isqrt(dx * dx + dy * dy);
      const go = Math.min(far, SPEED);
      if (far) [d.x, d.y] = [d.x + Math.trunc((dx * go) / far), d.y + Math.trunc((dy * go) / far)];
    }
    // Each pair pushes apart alike, all worked out from where they stood, so no seat has an edge.
    const push = out.map(() => [0, 0] as [number, number]);
    out.forEach((a, i) => out.forEach((b, j) => {
      const [dx, dy] = [a.d.x - b.d.x, a.d.y - b.d.y];
      const far = isqrt(dx * dx + dy * dy);
      if (i === j || far >= 2 * R || !far) return;
      push[i]![0] += Math.trunc((dx * (2 * R - far)) / (2 * far));
      push[i]![1] += Math.trunc((dy * (2 * R - far)) / (2 * far));
    }));
    out.forEach(({ d }, i) => [d.x, d.y] = [Math.min(W, Math.max(0, d.x + push[i]![0])), Math.min(W, Math.max(0, d.y + push[i]![1]))]);
    const reach = out.map(({ d }) => isqrt((d.x - s.coin[0]) ** 2 + (d.y - s.coin[1]) ** 2));
    const best = Math.min(...reach);
    if (best < R) {
      // Two there at once share nothing: the coin goes to both.
      reach.forEach((far, i) => far === best && out[i]!.d.coins++);
      s.taken++;
      const next = spot(s.rng);
      [s.rng, s.coin] = [next.rng, next.at];
    }
    return s;
  },
  isOver: (s) => s.tick >= 40 * 60,
  standing: (s) => {
    const points = s.discs.map((d) => d?.coins ?? 0);
    return { points, places: s.discs.map((d) => (d ? 1 + s.discs.filter((o) => o && o.coins > d.coins).length : 0)) };
  },
  marks: (s) => s.discs.map((d) => (d ? d.coins : -1)),
  sums: (s) => [s.tick, s.rng, ...s.coin, s.taken, ...s.discs.flatMap((d) => (d ? [d.x, d.y, d.tx, d.ty, d.coins, d.here] : [-1]))],
};

/** Goes for the coin its phone shows, a little off. */
export class ScrambleBot implements CrowdBot<ToyState> {
  readonly phone = new CrowdPhone(scrambleGame);
  private readonly below: (n: number) => number;
  private next = 0;
  constructor(seed: number) {
    this.below = simRandom(seed);
  }
  frame(now: number): void {
    const s = this.phone.phase === "playing" && this.phone.playing ? this.phone.frames(now).at(-1) : null;
    if (!s || now < this.next) return;
    this.next = now + 60 + this.below(120);
    const near = (v: number) => Math.min(W, Math.max(0, v + this.below(8_000) - 4_000));
    this.phone.input(1, [near(s.coin[0]), near(s.coin[1])], now);
  }
}
