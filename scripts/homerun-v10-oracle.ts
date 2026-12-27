/**
 * Home Run's flawless batter for homerunRev 10 (26 Dec 2026, three innings): homerun-v8-oracle.ts's batter at the same
 * limits (every ball left alone, every strike met on its arrival tick, no swing sooner than HUMAN_REACT ticks after the
 * release, an aim with HR8_AIM_ROOM either side), played as homerunRev 9's swipes (homerun-v9-oracle.ts): "contact" smooth
 * swipes alone and never a home run, "power" full swipes alone.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { homerunCheckpoint, homerunGameFor, HOMERUN_REV_10, HOMERUN_SWING_TICKS, type HomerunState } from "../src/lib/arcade/homerun";
import { homerunInningsPlan, hr5Contact, HR5_DOUBLE, HR5_HOMER, HR5_MODE_CONTACT, HR5_SINGLE, HR5_TRIPLE, type HrLevel } from "../src/lib/arcade/homerunInnings";
import { encodeHomerunRun, replayHomerunRun } from "../src/lib/duel/homerun";
import { HR8_AIM_ROOM, HUMAN_REACT, type HrStyle } from "./homerun-v8-oracle";
import { HR9_PROOF_SPEED, swipeEvents } from "./homerun-v9-oracle";

/** The best aim against the pitch being faced: the most bases, then the widest room; null if the style has none. */
export function aimV10(seed: number, s: HomerunState, style: HrStyle): number | null {
  const inn = s.inn!;
  const plan = homerunInningsPlan(seed, inn.level);
  const st = inn.release + plan.pitches[inn.i]!.flight - HOMERUN_SWING_TICKS;
  const worth = (aim: number) => {
    const o = hr5Contact(plan, inn.level, inn.i, inn.release, st, aim, HR5_MODE_CONTACT, inn.b ?? inn.i, style === "power" ? 1000 : 0);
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

/** A whole log played on rev 10 to its end. */
export function playLogV10(seed: number, events: readonly ArcadeInputEvent[], level: HrLevel, each?: (s: HomerunState) => void): HomerunState {
  const game = homerunGameFor(HOMERUN_REV_10, level);
  const at = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed);
  while (!game.isOver(s)) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    each?.(s);
  }
  return s;
}

/** The flawless run in one style, a swing for every strike it has an aim for. */
export function oracleRunV10(seed: number, level: HrLevel, style: HrStyle = "power"): { events: ArcadeInputEvent[]; state: HomerunState } {
  const game = homerunGameFor(HOMERUN_REV_10, level);
  const events: ArcadeInputEvent[] = [];
  let faced = -1;
  let s = game.init(seed);
  let mine = new Map<number, ArcadeInputEvent>();
  while (!game.isOver(s)) {
    const inn = s.inn!;
    if (faced !== inn.i && inn.endAt === 0 && s.tick >= inn.release - 1) {
      faced = inn.i;
      const p = homerunInningsPlan(seed, inn.level).pitches[inn.i];
      const aim = p?.zone && p.flight - HOMERUN_SWING_TICKS >= HUMAN_REACT ? aimV10(seed, s, style) : null;
      if (p && aim !== null) {
        const swing = swipeEvents([{ t: inn.release + p.flight - HOMERUN_SWING_TICKS, aim, speed: HR9_PROOF_SPEED[style] }]);
        events.push(...swing);
        mine = new Map(swing.map((e) => [e.t, e]));
      }
    }
    s = game.step(s, mine.get(s.tick + 1) ?? null);
  }
  return { events, state: s };
}

/** A log as the phone sends it, its checkpoints claimed. */
export function rawV10(seed: number, events: ArcadeInputEvent[], level: HrLevel): string {
  const checkpoints: ReturnType<typeof homerunCheckpoint>[] = [];
  const s = playLogV10(seed, events, level, (x) => void (x.tick % 60 === 0 && checkpoints.push(homerunCheckpoint(x))));
  return encodeHomerunRun({ seed, claimedScore: homerunGameFor(HOMERUN_REV_10, level).score(s), events, endTick: s.tick, checkpoints });
}

/** A log's stored score at a level through the server's replay; -1 if flagged. */
export function storedScoreV10(seed: number, events: ArcadeInputEvent[], level: HrLevel): number {
  const res = replayHomerunRun(seed, rawV10(seed, events, level), HOMERUN_REV_10, level);
  return res.flagged ? -1 : res.score;
}
