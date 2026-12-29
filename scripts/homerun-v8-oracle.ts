/**
 * Home Run's flawless batter for homerunRev 8 (22 Dec 2026, the agreed gameplay decisions): every ball left alone, every
 * strike met on its arrival tick, in one of the two batting styles the page asks to be proved:
 *
 * - "power": Power only, aimed over the wall (away from a centre fielder who climbs it);
 * - "contact": Contact only and never a home run: the aim in the widest run of aims that takes the most bases.
 *
 * Both must fill ten runs and ten hits or walks in one innings, inside the clock and before three outs. The batter plays
 * at a person's limits: one input at a time (the choice a second before the pitch), the swing at least HUMAN_REACT ticks
 * after the release, and an aim with room either side (`HR8_AIM_ROOM`), so no result hangs on a tenth of a degree.
 * Used by homerun-v8-deal.ts (the proved deal), homerun-v8-check and arcade-standard/homerun.ts.
 */
import { recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { homerunGameFor, HOMERUN_INPUT_RANGES_V5, HOMERUN_REV_8, type HomerunState } from "../src/lib/arcade/homerun";
import { hr5Contact, homerunInningsPlan, HR5_DOUBLE, HR5_HOMER, HR5_INPUT_MODE, HR5_INPUT_SWING, HR5_MODE_CONTACT, HR5_MODE_POWER, HR5_SINGLE, HR5_TRIPLE, type HrLevel } from "../src/lib/arcade/homerunInnings";

export type HrStyle = "power" | "contact";
export const HR_STYLES: readonly HrStyle[] = ["power", "contact"];
/** 0.25 s to see the pitch and 0.15 s to move: no swing sooner than this after the release. */
export const HUMAN_REACT = 24;
/** The aim's room either side (tenths of a degree): 3 degrees for Power, 2 for Contact. */
export const HR8_AIM_ROOM = { power: 30, contact: 20 } as const;
const SWING_TICKS = 6;

/** The best aim against the pitch being faced: the most bases, then the widest room; null if the style has none. */
function aimFor(seed: number, s: HomerunState, style: HrStyle): number | null {
  const inn = s.inn!;
  const plan = homerunInningsPlan(seed, inn.level);
  const p = plan.pitches[inn.i]!;
  const st = inn.release + p.flight - SWING_TICKS;
  const mode = style === "power" ? HR5_MODE_POWER : HR5_MODE_CONTACT;
  const worth = (aim: number) => {
    const o = hr5Contact(plan, inn.level, inn.i, inn.release, st, aim, mode, inn.b ?? inn.i);
    if (style === "power") return o.out === HR5_HOMER ? 4 : 0;
    return o.out === HR5_TRIPLE ? 3 : o.out === HR5_DOUBLE ? 2 : o.out === HR5_SINGLE && o.feet >= 120 ? 1 : 0;
  };
  const step = 5;
  const w: number[] = [];
  for (let a = -450; a <= 450; a += step) w.push(worth(a));
  let best: number | null = null;
  let bestR = 0;
  for (let i = 0; i < w.length; i++) {
    if (!w[i]) continue;
    let room = 0;
    while (w[i - room - 1] === w[i] && w[i + room + 1] === w[i]) room++;
    if (room * step < HR8_AIM_ROOM[style]) continue;
    const r = w[i]! * 1000 + room;
    if (r > bestR) {
      bestR = r;
      best = -450 + i * step;
    }
  }
  return best;
}

export function oracleRunV8(seed: number, level: HrLevel, style: HrStyle = "power"): { events: ArcadeInputEvent[]; state: HomerunState } {
  const game = homerunGameFor(HOMERUN_REV_8, level);
  const mode = style === "power" ? HR5_MODE_POWER : HR5_MODE_CONTACT;
  const events: ArcadeInputEvent[] = [];
  let s = game.init(seed);
  let faced = -1;
  let swingAt = -1;
  let aim = 0;
  while (!game.isOver(s)) {
    const inn = s.inn!;
    const t = s.tick + 1;
    let e: ArcadeInputEvent | null = null;
    if (inn.endAt === 0) {
      if (faced !== inn.i) {
        faced = inn.i;
        const p = homerunInningsPlan(seed, inn.level).pitches[inn.i]!;
        const at = p.zone ? aimFor(seed, s, style) : null;
        swingAt = at === null || p.flight - SWING_TICKS < HUMAN_REACT ? -1 : inn.release + p.flight - SWING_TICKS;
        aim = at ?? 0;
      }
      if (inn.mode !== mode && t === inn.release - 60) e = { t, k: HR5_INPUT_MODE, a: mode, b: 0, c: 0, d: 0 };
      else if (t === swingAt) e = { t, k: HR5_INPUT_SWING, a: aim, b: 0, c: 0, d: 0 };
    }
    if (e) recordInput(events, e, HOMERUN_INPUT_RANGES_V5);
    s = game.step(s, e);
  }
  return { events, state: s };
}

if (import.meta.main) {
  for (const level of ["easy", "normal", "hard", "expert"] as const)
    for (const style of HR_STYLES) {
      const game = homerunGameFor(HOMERUN_REV_8, level);
      const n = Number(process.argv[2] ?? 100);
      let ok = 0;
      const ends: number[] = [];
      for (let i = 1; i <= n; i++) {
        const r = oracleRunV8(i * 7919, level, style);
        if (game.score(r.state) === 200) ok++;
        ends.push(r.state.inn!.endAt / 60);
      }
      ends.sort((a, b) => a - b);
      console.log(`${level} ${style}: ${ok}/${n} at 200; the innings over at ${ends[0]!.toFixed(0)}–${ends[n - 1]!.toFixed(0)} s (median ${ends[n >> 1]!.toFixed(0)} s)`);
    }
}

/** A whole log played on rev 8 to its end. */
export function playLogV8(seed: number, events: readonly ArcadeInputEvent[], level: HrLevel): HomerunState {
  const game = homerunGameFor(HOMERUN_REV_8, level);
  const at = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed);
  while (!game.isOver(s)) s = game.step(s, at.get(s.tick + 1) ?? null);
  return s;
}
