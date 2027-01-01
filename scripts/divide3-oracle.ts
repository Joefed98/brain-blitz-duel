/**
 * The Divide's proving player on divideRev 3 (1 Jan 2027; docs/arcade-standard/divide.md): it plays the real sim ahead, so
 * it knows where every spark will be, and looks for a run worth exactly 200. Its swipes are ones a hand can make: never two
 * within DIVIDE3_SWIPE_GAP ticks. What it finds is encoded as the phone does and scored by the server's own replay.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { divide3Advance, divide3Init, divide3Score, divide3Thaw, DIVIDE3_BEACON, DIVIDE3_CAGE, DIVIDE3_CAGES, DIVIDE3_CUTS_MAX, divide3StdParts, type Divide3State } from "../src/lib/arcade/divide3";
import type { Level } from "../src/lib/levels/levels";
import { pictureRoute, steer, type Turn } from "./divide3-bots";

/** The least ticks between two of its swipes: 150 ms. */
export const DIVIDE3_SWIPE_GAP = 9;

function prng(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
interface Trip { state: Divide3State; events: ArcadeInputEvent[]; v: number }

const left = (s: Divide3State) => {
  const [core, cages, beacons] = divide3StdParts(s).map((p) => p.points) as [number, number, number];
  return DIVIDE3_CUTS_MAX - core + (DIVIDE3_CAGE * DIVIDE3_CAGES - cages) + (3 * DIVIDE3_BEACON - beacons);
};
/** One trip played to its end from `s`; null when it is no good (a life lost, nowhere, swipes too close, or an end with points left). */
function trip(s: Divide3State, plan: readonly Turn[], last: number): Trip | null {
  const q = divide3Thaw(s);
  const todo = plan.map((t) => ({ ...t }));
  const events: ArcadeInputEvent[] = [];
  const cuts = q.loops.length;
  for (let n = 0; n < 420 && !q.ended && q.loops.length === cuts; n++) {
    const input = steer(q, todo);
    if (input) {
      if (q.tick + 1 - last < DIVIDE3_SWIPE_GAP) return null;
      last = q.tick + 1;
      events.push({ t: last, k: 11, a: input, b: 0, c: 0, d: 0 });
    }
    divide3Advance(q, input);
    if (q.lives < s.lives) return null;
  }
  if (q.loops.length === cuts) return null;
  const short = left(q);
  if (q.ended && short) return null;
  // What is left of the field must still hold what is left to earn.
  return { state: q, events, v: left(s) - short + (q.cages > s.cages && q.cages <= DIVIDE3_CAGES ? 10 : 0) - ((q.tick - s.tick) / 60) * 1.5 - (q.charge && !s.charge ? -8 : 0) };
}

/** A run of 200 on the seed, or the best found in `tries` goes. */
export function divide3Prove(seed: number, level: Level, tries = 60): { state: Divide3State; events: ArcadeInputEvent[]; goes: number } {
  let best: { state: Divide3State; events: ArcadeInputEvent[]; goes: number } | null = null;
  for (let go = 0; go < tries; go++) {
    const r = prng(Math.imul(seed, 31) + go * 7919);
    let s = divide3Thaw(divide3Init(seed, level));
    const events: ArcadeInputEvent[] = [];
    while (!s.ended && s.tick < 75 * 60 - 400) {
      let pick: Trip | null = null;
      for (let i = 0; i < 90; i++) {
        const plan = pictureRoute(s, { deep: 20 }, r);
        const t = plan && trip(s, plan, events[events.length - 1]?.t ?? -99);
        if (t && (!pick || t.v > pick.v)) pick = t;
      }
      if (pick && pick.v > 4) {
        s = pick.state;
        events.push(...pick.events);
      }
      // Nothing good yet: watch a moment longer, and see to the patrol.
      for (let i = 0; i < (pick && pick.v > 4 ? 10 : 15) && !s.ended; i++) divide3Advance((s = divide3Thaw(s)), 0);
      if (s.lives < 3 || s.tick > 40 * 60) break;
    }
    if (!best || divide3Score(s) > divide3Score(best.state)) best = { state: s, events, goes: go + 1 };
    if (divide3Score(best.state) === 200) break;
  }
  return best!;
}

if (import.meta.main) {
  const [level, from, n] = [process.argv[2] as Level, Number(process.argv[3] ?? 1000), Number(process.argv[4] ?? 20)];
  const t0 = Date.now();
  const goes: number[] = [];
  let short = 0;
  for (let i = 0; i < n; i++) {
    const r = divide3Prove(from + i, level);
    if (divide3Score(r.state) !== 200) {
      short++;
      console.log(`${level} ${from + i}: ${divide3Score(r.state)} ${divide3StdParts(r.state).map((p) => p.points)}`);
    }
    goes.push(r.goes);
  }
  console.log(`${level}: ${n - short} of ${n} at 200, goes ${goes.sort((a, b) => a - b)[n >> 1]} (most ${goes[n - 1]}), ${((Date.now() - t0) / n).toFixed(0)} ms each`);
}
