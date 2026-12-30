/** A one-button line for Hover 17. Scripts only. No corrections to the
 * simulation state. Search hold lengths on a human input grid, leave air
 * around the hull, then send the real encoded log through server replay. */
import type { Level } from "../src/lib/levels/levels";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  HR_CHECKPOINT_INTERVAL, HR_FALL, HR_FLOOR, HR_INPUT, HR_RISE, HR_SHIP_R, HR_SHIP_X,
} from "../src/lib/arcade/hoverRace";
import {
  HP_PRESS, HP_RELEASE, hoverPitchCheckpoint, hoverPitchGameFor, hpTouches, type HoverPitchState,
} from "../src/lib/arcade/hoverPitch";
import { encodeHoverPitchRun, replayHoverPitchRun } from "../src/lib/duel/hoverPitch";

const ev = (t: number, a: number): ArcadeInputEvent => ({ t, k: HR_INPUT, a, b: 0, c: 0, d: 0 });
export const HP_MARGIN = 6 * 256;

type Path = { s: HoverPitchState; events: ArcadeInputEvent[]; weight: number };

export function pitchPlay(seed: number, level: Level, events: ArcadeInputEvent[], claim?: number) {
  const g = hoverPitchGameFor(level);
  const checks = [];
  let s = g.init(seed);
  let ix = 0;
  while (!g.isOver(s)) {
    s = g.step(s, events[ix]?.t === s.tick + 1 ? events[ix++]! : null);
    if (!(s.tick % HR_CHECKPOINT_INTERVAL)) checks.push(hoverPitchCheckpoint(s));
  }
  const raw = encodeHoverPitchRun({ seed, claimedScore: claim ?? g.score(s), events: events.slice(0, ix), endTick: s.tick, checkpoints: checks });
  return { raw, events: events.slice(0, ix), result: replayHoverPitchRun(seed, raw, level) };
}

export function pitchPilot(seed: number, level: Level, wide = false, gap = 10, keep = 12) {
  const g = hoverPitchGameFor(level);
  let start = g.init(seed);
  for (let i = 0; i < 12; i++) start = g.step(start, null);
  const radius = HR_SHIP_R + HP_MARGIN;
  let paths: Path[] = [{ s: start, events: [], weight: 0 }];
  while (paths.length > 0) {
    const best = new Map<number, Path>();
    for (const p of paths) {
      choice: for (const change of [false, true]) {
        let s = p.s;
        const e = change ? ev(s.tick + 1, s.pressed ? HP_RELEASE : HP_PRESS) : null;
        for (let j = 0; j < gap; j++) {
          const it = s.course.items[s.next];
          const before = s.verdict;
          s = g.step(s, j === 0 ? e : null);
          if (s.used || s.wrecks || s.y < radius || s.y > HR_FLOOR * 256 - radius) continue choice;
          if (it && hpTouches(it, s.distance, s.y, radius)) continue choice;
          if (it && before < 0 && s.verdict >= 0) {
            if (s.verdict !== (it.narrow !== undefined && wide ? 1 : 0)) continue choice;
            if (it.narrow === undefined) {
              if (Math.abs(s.y - it.top - (it.h >> 1)) > s.centre - HP_MARGIN) continue choice;
              if (it.ask === HR_RISE ? s.vy > -396 : it.ask === HR_FALL ? s.vy < 396 : Math.abs(s.vy) > s.tolerance - 136) continue choice;
            }
          }
          if (s.ended) return pitchPlay(seed, level, e ? [...p.events, e] : p.events);
        }
        const it = s.course.items[s.next];
        const low = it && it.narrow === (wide ? 0 : 1);
        const y = !it ? (HR_FLOOR << 7) : low ? it.top2! + (it.h2! >> 1) : it.top + (it.h >> 1);
        const sign = it?.ask === HR_RISE ? -1 : it?.ask === HR_FALL ? 1 : 0;
        const remaining = it ? Math.max(0, (it.x + it.w / 2 - s.distance - HR_SHIP_X) * s.duration / (232 * 256)) : 30;
        const prefer = sign * 610;
        const v = Math.max(-900, Math.min(1000, (y - s.y - prefer * Math.min(remaining, 10)) / Math.max(10, remaining - 8)));
        const weight = Math.abs(s.y - y) / 256 + Math.abs(s.vy - (remaining < 10 ? prefer : v)) / 32;
        const key = (s.y >> 12) * 64 + ((s.vy + 1536) >> 8) * 2 + s.pressed;
        if ((best.get(key)?.weight ?? Infinity) <= weight) continue;
        best.set(key, { s, weight, events: e ? [...p.events, e] : p.events });
      }
    }
    paths = [...best.values()].sort((a, b) => a.weight - b.weight).slice(0, keep);
  }
  return null;
}

export function pitchLine(seed: number, level: Level, wide = false) {
  return pitchPilot(seed, level, wide) ?? pitchPilot(seed, level, wide, 9, 32) ?? pitchPilot(seed, level, wide, 8, 72) ?? pitchPilot(seed, level, wide, 12, 120);
}
