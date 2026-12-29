/**
 * Downhill's round ends by real play on the live stamp, as the input log. The win is the oracle's own run; the losses are
 * straight down the hill past the gates (penalty), a run that makes every gate but slows until its first split is behind
 * par (slower), and one so slow from the start that it never reaches a split (the clock). Mid-play is the hardest
 * turn past a gate on the oracle's line, held still for the picture.
 */
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { DH_INPUT_LEAN, DH_LEAN_MAX, downhillGameFor, downhillStep, DOWNHILL_REV, type DownhillState } from "../../../src/lib/arcade/downhill";
import { DV_PX_PER_M } from "../../../src/lib/arcade/downhillView";
import { downhillSetback } from "../../../src/lib/roundEnd/downhillSetback";
import { downhillLineLean, downhillObjectives, downhillOracleEvents, ORACLE_LINE } from "../../downhill-oracle";
import type { AuditInput, DriverCtx, FullPuzzle } from "../driver";
import { driveOn } from "./drive";
import type { Recipes } from "./recipe";

type Level = Parameters<typeof downhillGameFor>[0];
const deal = (p: FullPuzzle) => p as unknown as { seed: number; level?: Level; downhillRev: number };
const lean = (s: DownhillState, a: number): ArcadeInputEvent | null => (a === s.lean ? null : { t: s.tick + 1, k: DH_INPUT_LEAN, a, b: 0, c: 0, d: 0 });

/** The oracle's run to `from` gates, then every gate still made but as slowly as the hill allows: wide to a side, then back. */
export function downhillSlow(seed: number, level: Level, from: number): { events: ArcadeInputEvent[]; state: DownhillState } {
  const g = downhillGameFor(level, DOWNHILL_REV), start = g.init(seed) as DownhillState, objs = downhillObjectives(start).filter((o) => o.kind === "gate"), line = { ...ORACLE_LINE, gold: false };
  const quick = new Map((from ? downhillOracleEvents(seed, level, 2, undefined, DOWNHILL_REV).events : []).map((e) => [e.t, e])), events: ArcadeInputEvent[] = [];
  const plan = (s0: DownhillState): number => {
    let best = 0, top = -Infinity;
    for (const side of [-DH_LEAN_MAX, DH_LEAN_MAX]) for (const hold of [0, 10, 20, 40, 60, 90, 130, 170]) {
      let s = s0, i = 0;
      for (; i < 260 && !s.ended && s.next < s0.next + 2; i++) s = downhillStep(s, lean(s, i < hold ? side : downhillLineLean(s, objs, line)));
      const v = -(s.missed - s0.missed) * 1e6 - ((s.py - s0.py) / 256 / Math.max(1, i)) * 1000;
      if (v > top) (top = v), (best = hold ? side : downhillLineLean(s0, objs, line));
    }
    return best;
  };
  let s = start, a = 0;
  const at: { s: DownhillState; n: number }[] = [];
  while (!g.isOver(s)) {
    if (s.tick % 30 === 0) at.push({ s, n: events.length });
    let e = quick.get(s.tick + 1) ?? null;
    if (s.next >= from) {
      if (s.tick % 6 === 0) a = plan(s);
      e = lean(s, a);
    }
    if (e) events.push(e);
    s = g.step(s, e) as DownhillState;
  }
  // Its last seconds on the quick line instead, when that ends him in a turn beside a gate as signed, for the same cause.
  const cause = downhillSetback(s);
  let pick = { events, state: s }, top = 0;
  for (const from of at.slice(-60, -6)) {
    const tail: ArcadeInputEvent[] = [];
    let q = from.s;
    while (!g.isOver(q)) {
      const e = lean(q, downhillLineLean(q, objs, line));
      if (e) tail.push(e);
      q = g.step(q, e) as DownhillState;
    }
    const near = q.plan.gates[q.next - 1], past = near ? (q.py / 256 - near.y) / DV_PX_PER_M : 99, v = past < 0.5 || past > 5 ? 0 : Math.abs(q.vx) / 256 + 1 / past;
    if (v > top && q.missed === s.missed && downhillSetback(q) === cause) (top = v), (pick = { events: [...events.slice(0, from.n), ...tail], state: q });
  }
  return pick;
}
/** He leans once and goes where the hill takes him. */
export function downhillAstray(seed: number, level: Level): { events: ArcadeInputEvent[]; state: DownhillState } {
  const g = downhillGameFor(level, DOWNHILL_REV), events: ArcadeInputEvent[] = [{ t: 2, k: DH_INPUT_LEAN, a: DH_LEAN_MAX, b: 0, c: 0, d: 0 }];
  let s = g.init(seed) as DownhillState;
  while (!g.isOver(s)) s = g.step(s, s.tick === 1 ? events[0]! : null) as DownhillState;
  return { events, state: s };
}
export const DOWNHILL_LOSSES = {
  "loss-clock": (seed: number, level: Level) => downhillSlow(seed, level, 0),
  "loss-penalty": downhillAstray,
  "loss-slower": (seed: number, level: Level) => downhillSlow(seed, level, 9),
} as const;

/** On down the line from wherever he is, to his hardest turn just past one of the next gates. */
const toTurn = (ctx: DriverCtx) =>
  driveOn<DownhillState>(ctx, "__DUELZ_DOWNHILL_STATE__", (s) => downhillStep(s, null), (from) => {
    const objs = downhillObjectives(from).filter((o) => o.kind === "gate"), events: ArcadeInputEvent[] = [], line = { ...ORACLE_LINE, gold: false };
    let s = from, best = -1, tick = from.tick;
    while (!s.ended && s.next < from.next + 9) {
      const e = lean(s, downhillLineLean(s, objs, line));
      if (e) events.push(e);
      s = downhillStep(s, e);
      const gate = s.plan.gates[s.next - 1];
      if (gate && s.next > from.next + 2 && s.py / 256 - gate.y < 22 && Math.abs(s.vx) > best) (best = Math.abs(s.vx)), (tick = s.tick);
    }
    return { events, tick };
  });

/** Stood in the start gate: the signed first picture. */
const atGate = ({ page }: DriverCtx) =>
  page.evaluate(
    () =>
      new Promise<void>((done) => {
        const raf = window.requestAnimationFrame.bind(window);
        const look = () => {
          if (((window as unknown as { __DUELZ_DOWNHILL_STATE__?: DownhillState }).__DUELZ_DOWNHILL_STATE__?.tick ?? 0) < 1) return void raf(look);
          window.requestAnimationFrame = () => 0;
          done();
        };
        raf(look);
      }),
  );

const loss = (id: keyof typeof DOWNHILL_LOSSES) => (p: FullPuzzle): AuditInput => ({ events: DOWNHILL_LOSSES[id](deal(p).seed, deal(p).level ?? "normal").events });
export default {
  easy: { level: "easy", play: atGate },
  expert: { level: "expert", play: toTurn },
  win: { audit: (p) => ({ events: downhillOracleEvents(deal(p).seed, deal(p).level, 2, undefined, DOWNHILL_REV).events }) },
  "loss-clock": { audit: loss("loss-clock") },
  "loss-penalty": { audit: loss("loss-penalty") },
  "loss-slower": { audit: loss("loss-slower") },
} satisfies Recipes;
