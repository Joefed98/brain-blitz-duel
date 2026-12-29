import { TD_FP, TD_INPUT, TD_SLIDER_LEVEL, touchdownCraftGrid, touchdownGrade, touchdownStep, type TouchdownState } from "../../../src/lib/arcade/touchdown";
import type { Driver, Play } from "../lib";

const LEFT = '[data-touchdown-turn="left"]';
const RIGHT = '[data-touchdown-turn="right"]';
const FLAME = "button[data-touchdown-thrust]";
type Key = "left" | "right" | "flame";
const SEL: Record<Key, string> = { left: LEFT, right: RIGHT, flame: FLAME };
/** One thumb: a key held for `n` ticks, `gap` ticks after the last one lifted. */
export interface Hold {
  key: Key;
  gap: number;
  n: number;
}

const state = (d: Driver) => d.state<TouchdownState>();
const FEET = Math.max(...touchdownCraftGrid(0).map((c) => (c.j - 11) * 3 + 1.5));
/** px between the craft's feet and the pad. */
const height = (s: TouchdownState) => s.deal.padY - (s.y / TD_FP + FEET);

/** The state `n` ticks on with this key held (null: none). */
export function on(s: TouchdownState, key: Key | null, n: number): TouchdownState {
  const a = key === "left" ? 0 : key === "right" ? 8 : TD_SLIDER_LEVEL;
  const b = key === "flame" ? 1 : 0;
  for (let i = 0; i < n && s.phase === 0; i++) s = touchdownStep(s, i ? null : { t: s.tick + 1, k: TD_INPUT, a, b, c: 0, d: 0 });
  return s;
}

/** A landing from here: a lean right, a burn that pushes along it, level again, then short burns down to the pad. */
export function landing(from: TouchdownState): Hold[] {
  let best: { holds: Hold[]; cost: number } | null = null;
  for (const n1 of [8, 12, 16, 20])
    for (const m of [14, 20, 30, 40, 50])
      for (const brake of [0.0008, 0.0014, 0.002])
        for (const land of [0.12, 0.16, 0.2]) {
          const holds: Hold[] = [];
          let s = from;
          const go = (key: Key, gap: number, n: number) => {
            s = on(on(s, null, gap), key, n);
            holds.push({ key, gap, n });
          };
          go("right", 14, n1);
          go("flame", 14, m);
          go("left", 14, n1);
          for (let gap = 0; s.phase === 0 && holds.length < 16; ) {
            const want = (t: TouchdownState) => land + Math.sqrt(2 * brake * Math.max(0, height(t) - 3));
            s = on(s, null, 1);
            gap += 1;
            if (s.phase !== 0 || gap < 14 || s.vy / 4096 <= want(s)) continue;
            let n = 0;
            while (s.phase === 0 && (n < 12 || s.vy / 4096 > want(s) - 0.12)) {
              s = on(s, "flame", 1);
              n += 1;
            }
            holds.push({ key: "flame", gap, n });
            gap = 0;
          }
          const l = s.landings.at(-1);
          if (s.phase !== 1 || !l || touchdownGrade(l) < 1) continue;
          // Not too long, not too many taps, and the thumb up a little before the touch down (the next stage begins there).
          const glide = s.tick - from.tick - holds.reduce((t, h) => t + h.gap + h.n, 0);
          const cost = Math.abs(s.tick - from.tick - 290) + holds.length * 12 + (touchdownGrade(l) < 2 ? 80 : 0) + (glide < 20 ? 120 : 0);
          if (!best || cost < best.cost) best = { holds, cost };
        }
  if (!best) throw new Error("no landing");
  return best.holds;
}

/** Holds a key from a set tick, so what the finger does is on the planned ticks. */
async function hold(d: Driver, h: Hold): Promise<void> {
  await d.step(h.gap);
  await d.press(SEL[h.key]);
  await d.step(h.n);
  await d.release();
}

export default (async (d) => {
  await d.clip("Hold an arrow to turn", async () => {
    await hold(d, { key: "left", gap: 20, n: 24 });
    await hold(d, { key: "right", gap: 20, n: 24 });
    await d.step(24);
  });
  await d.clip("Hold the flame to slow down", async () => {
    const s = await state(d);
    let n = 0;
    for (let t = on(s, null, 12); t.vy > 0.1 * 4096; t = on(t, "flame", 1)) n += 1;
    await hold(d, { key: "flame", gap: 12, n });
    await d.step(12);
  });
  const s = await state(d);
  const plan = landing(s);
  let end = s;
  for (const h of plan) end = on(on(end, null, h.gap), h.key, h.n);
  end = on(end, null, 400);
  const down = end.landings.length ? end.tick : 0;
  d.log("landing", plan, `down at ${down}`);
  let over: Hold | null = null;
  await d.clip("Slow, level, on the green", async () => {
    for (const h of plan) {
      const now = await d.tick();
      if (now + h.gap + h.n >= down - 14) {
        over = h;
        break;
      }
      await hold(d, h);
    }
    if (!over) await d.step(Math.max(0, down - 22 - (await d.tick())));
  });
  await d.clip("Each pad puts some fuel back", async () => {
    if (over) await hold(d, over);
    await d.skipTo((x) => x.phase === 1, 60);
    d.log("landed", (await state(d)).landings);
    // The tank fills from 8 to 36 ticks after the touch down.
    await d.light("pulse", [{ box: [366, 109, 18, 265] }], 1500);
    await d.skipTo((x) => x.pad === 1, 90);
    await d.step(98);
  });
  // Nothing held: on to just before it hits the ground.
  let fall = await state(d);
  const now = fall.tick;
  while (fall.phase === 0) fall = touchdownStep(fall, null);
  await d.step(fall.tick - now - 105);
  await d.clip("Red dial means a crash", async () => {
    await d.skipTo((x) => x.phase !== 0, 140);
    d.log("fell", (await state(d)).phase, (await state(d)).crashes);
    await d.step(72);
  });
}) satisfies Play;
