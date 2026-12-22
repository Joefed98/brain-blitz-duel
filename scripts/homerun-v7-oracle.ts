/**
 * Home Run's flawless batter for homerunRev 7 (Dec 2026 comeback): every ball left alone; every pitch in the zone met on
 * its arrival tick (a perfect swing), aimed by a small search over the batter's shift so the innings takes 3 home runs,
 * 5 lit-gap hits, 5 balls, 4 perfect hits and 10 runs (200). It plays live through the sim; at each pitch it chooses
 * one of "home run" (Power, an aim that clears the wall), "gap" (Contact, an aim into a lit gap) or "safe" (the
 * Contact aim that moves the runners most), searched depth first until the innings scores 200.
 * Used by homerun-v7-deal.ts (the proved deal) and homerun-v7-check.
 */
import { recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { homerunGameFor, HOMERUN_INPUT_RANGES_V5, HOMERUN_REV_7, type HomerunState } from "../src/lib/arcade/homerun";
import {
  hr5Contact,
  homerunInningsPlan,
  HR5_AIM_MAX,
  HR5_DOUBLE,
  HR5_HOMER,
  HR5_INPUT_MODE,
  HR5_INPUT_SWING,
  HR5_MODE_CONTACT,
  HR5_MODE_POWER,
  HR5_SINGLE,
  HR5_TRIPLE,
  type HrLevel,
} from "../src/lib/arcade/homerunInnings";

const SWING_TICKS = 6;
const AIMS = Array.from({ length: (2 * HR5_AIM_MAX) / 10 + 1 }, (_, k) => -HR5_AIM_MAX + k * 10);

interface Choice {
  mode: number;
  aim: number;
}

/** The pitch's choices in the order the search tries them, given what the innings still needs. */
function choices(seed: number, s: HomerunState): Choice[] {
  const inn = s.inn!;
  const plan = homerunInningsPlan(seed, inn.level);
  const p = plan.pitches[inn.i];
  if (!p || !p.zone) return [];
  const st = inn.release + p.flight - SWING_TICKS;
  const fb = inn.b ?? inn.i;
  const pick = (mode: number, ok: (o: ReturnType<typeof hr5Contact>) => boolean, rank: (o: ReturnType<typeof hr5Contact>) => number) => {
    let best: Choice | null = null;
    let bestR = -Infinity;
    for (const aim of AIMS) {
      const o = hr5Contact(plan, inn.level, inn.i, inn.release, st, aim, mode, fb);
      if (!ok(o)) continue;
      // Prefer the middle of a run of good aims: rank, then distance from the edges is approximated by |aim| small.
      const r = rank(o) * 10_000 - Math.abs(aim);
      if (r > bestR) {
        bestR = r;
        best = { mode, aim };
      }
    }
    return best;
  };
  const homer = pick(HR5_MODE_POWER, (o) => o.out === HR5_HOMER, () => 1);
  const gap = pick(HR5_MODE_CONTACT, (o) => !!o.gap && o.out >= HR5_SINGLE && o.out <= HR5_TRIPLE, (o) => o.out);
  const safe = pick(HR5_MODE_CONTACT, (o) => o.out >= HR5_SINGLE && o.out <= HR5_TRIPLE && o.feet >= 120, (o) => o.out);
  const homers = inn.hits.filter((h) => h.out === HR5_HOMER).length;
  const gaps = inn.gaps ?? 0;
  // Gaps first while the bases are empty-ish (runners for the home runs), home runs once runners are on.
  const order: (Choice | null)[] = [];
  const runners = (inn.bases & 1) + ((inn.bases >> 1) & 1) + ((inn.bases >> 2) & 1);
  if (homers < 3 && (gaps >= 5 || runners >= 2)) order.push(homer, gap, safe);
  else if (gaps < 5) order.push(gap, homer, safe);
  else order.push(homer, gap, safe);
  const out: Choice[] = [];
  for (const c of order) if (c && !out.some((o) => o.mode === c.mode && o.aim === c.aim)) out.push(c);
  return out;
}

/** The flawless batter's log at a level, or null if the search finds no 200. */
export function oracleRunV7(seed: number, level: HrLevel, budget = 4000): ArcadeInputEvent[] | null {
  const game = homerunGameFor(HOMERUN_REV_7, level);
  let nodes = 0;
  const run = (start: HomerunState, events: ArcadeInputEvent[]): ArcadeInputEvent[] | null => {
    let s = start;
    let ev = events;
    // Advance to the tick before the next release with no swing pending (the decision point), or the end.
    while (!game.isOver(s)) {
      const inn = s.inn!;
      if (inn.st < 0 && s.tick + 1 === inn.release - 1 && inn.endAt === 0) break;
      s = game.step(s, null);
    }
    if (game.isOver(s)) return game.score(s) === 200 ? ev : null;
    if (++nodes > budget) return null;
    const inn = s.inn!;
    const cs = choices(seed, s);
    const tries: (Choice | null)[] = cs.length ? cs : [null];
    for (const c of tries) {
      let t = s;
      const e2 = [...ev];
      const push = (e: ArcadeInputEvent) => {
        recordInput(e2, e, HOMERUN_INPUT_RANGES_V5);
        t = game.step(t, e);
      };
      if (c) {
        // Mode on the tick before the release (it locks at the release), the swing to meet the ball on arrival.
        const p = homerunInningsPlan(seed, inn.level).pitches[inn.i]!;
        const st = inn.release + p.flight - SWING_TICKS;
        if (t.inn!.mode !== c.mode) push({ t: t.tick + 1, k: HR5_INPUT_MODE, a: c.mode, b: 0, c: 0, d: 0 });
        while (t.tick + 1 < st && !game.isOver(t)) t = game.step(t, null);
        if (game.isOver(t)) continue;
        push({ t: t.tick + 1, k: HR5_INPUT_SWING, a: c.aim, b: 0, c: 0, d: 0 });
      } else {
        t = game.step(t, null);
      }
      const r = run(t, e2);
      if (r) return r;
      if (nodes > budget) return null;
    }
    return null;
  };
  return run(game.init(seed), []);
}

/** Plays a rev-7 log at a level and returns the final state. */
export function playLogV7(seed: number, events: ArcadeInputEvent[], level: HrLevel): HomerunState {
  const game = homerunGameFor(HOMERUN_REV_7, level);
  const at = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed);
  while (!game.isOver(s)) s = game.step(s, at.get(s.tick + 1) ?? null);
  return s;
}

if (import.meta.main) {
  const level = (process.argv[2] ?? "normal") as HrLevel;
  let ok = 0;
  const n = Number(process.argv[3] ?? 20);
  const t0 = Date.now();
  for (let seed = 1; seed <= n; seed++) {
    const log = oracleRunV7(seed * 7919, level);
    if (log) ok++;
    else {
      const s = playLogV7(seed * 7919, [], level);
      void s;
    }
  }
  console.log(`${level}: ${ok}/${n} reach 200 (${Date.now() - t0} ms)`);
}
