/** Hover hoverRev 17. Good and master: the repo's own beam-search pilots (scripts/hoverSkim-players.ts). The beginner here is a plainer one: both thumbs only. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { HK_START_TICKS, hkNear, type HoverSkimState } from "../../../src/lib/arcade/hoverSkim";
import { ARCADE_INPUT_BUTTON } from "../../../src/lib/arcade/engine";
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { HK_PLAYERS, hkFly } from "../../hoverSkim-players";
import { arcade, fromEvents, type Level, type Players, type Rng, type Who } from "../lib";

const key = (t: number, a: number): ArcadeInputEvent => ({ t, k: ARCADE_INPUT_BUTTON, a, b: 0, c: 0, d: 0 });
const rnd = (rng: Rng) => rng.next();
/** The height to fly at, read off the nearest opening ahead (px): the middle of the widest air at the next solid. */
function aim(s: HoverSkimState, ahead: number): number {
  const x = s.x / 256, y = s.y / 256;
  for (let d = 0; d <= ahead; d += 12) {
    const at = x + d;
    const shut = hkNear(s.course, Math.round(at * 256)).filter((q) => q.x - 14 < at && q.x + q.w + 14 > at).map((q) => [q.y, q.y + q.h] as const).sort((a, b) => a[0] - b[0]);
    if (!shut.length) continue;
    let from = 0, best = 430, far = Infinity;
    const air = (a: number, b: number) => { if (b - a < 60) return; const m = Math.max(a + Math.min(75, (b - a) / 2), Math.min(b - Math.min(75, (b - a) / 2), y)); if (Math.abs(m - y) < far) { far = Math.abs(m - y); best = m; } };
    for (const [a, b] of shut) { if (a > from) air(from, a); from = Math.max(from, b); }
    if (from < 930) air(from, 930);
    return best;
  }
  return Math.min(y, 560);
}
/** Both thumbs or none: climb when it is heading below the middle of the next opening, let go when above. Sees `ahead` px, acts `late` ticks late, misses a change now and then. */
function bothThumbs(late: number, ahead: number, lapse: number, lead: number): Who {
  return seen((see) => arcade((_p, rng) => {
    let held = 0, due: [number, number] | null = null;
    return (t: number, s: any) => {
      see(s);
      if (t <= HK_START_TICKS + late) return null;
      const where = s.y / 256 + (s.vy / 65536) * lead;
      const want = where > aim(s, ahead) ? 3 : 0;
      if (!due && want !== held) due = [t + Math.round(late * (0.8 + 0.5 * rnd(rng))) + (rnd(rng) < lapse ? 14 : 0), want];
      if (due && t >= due[0]) { const a = due[1]; due = null; if (a !== held) { held = a; return key(t, a); } }
      return null;
    };
  }));
}
const pilot = (id: string): Who => (p, rng, level: Level) => {
  const f = hkFly(p.seed, level, HK_PLAYERS[id]!, 1 + Math.floor(rnd(rng) * 1000), p.raceBest ?? 60, { rev: p.hoverRev });
  return { ...fromEvents(p, f.events), facts: { done: f.state.ended === 1 ? 1 : 0, crashes: f.state.crashes, skips: f.state.skips, rolls: f.state.rolls } };
};
/** Adds what the last state shows to a run's facts. */
const seen = (who: (see: (s: any) => void) => Who): Who => async (p, rng, level) => { let s: any = null; const run = await who((q) => (s = q))(p, rng, level); return { ...run, facts: { done: s.tick < 5575 ? 1 : 0, crashes: s.crashes, skips: s.skips, rolls: s.rolls } }; };
const steady = (every: number, on: number): Who => arcade(() => { let h = 0; return (t: number) => { const a = t % every < on ? 3 : 0; if (a !== h) { h = a; return key(t, a); } return null; }; });
export default {
  about: "Beginner: both thumbs together or none, steers for the next opening, sees 200 px ahead, acts 0.38 s late, never rolls and skips only by luck. Good and master: the repo's own pilots, which search the real sim up to one screen ahead with hands 1.7 and 1.1 ticks out.",
  beginner: bothThumbs(18, 200, 0.06, 10),
  good: pilot("good"),
  master: pilot("master"),
  rules: {
    "one dab, then nothing": arcade(() => (t: number) => (t === 200 ? key(t, 3) : t === 210 ? key(t, 0) : null)),
    "both thumbs held all race": arcade(() => (t: number) => (t === 185 ? key(t, 3) : null)),
    "tap both in a steady beat, eyes shut": steady(30, 12),
    "both thumbs, aim for the gap, quick hands": bothThumbs(9, 330, 0, 14),
    "the repo's beginner": pilot("beginner"),
  },
} satisfies Players;
