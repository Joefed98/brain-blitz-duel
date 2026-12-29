/**
 * arcade-standard-check's entry for `vertigo` (Vertigo, vertigoRev 3, the race by drag from anywhere, Action; docs/arcade-standard/vertigo.md). Perfect
 * runs are the drag and tilt players' through the server's replay on dealt seeds at every level; the core is the course flown
 * on a straight line, under 150 short of the gate and 150 at it; speed 50 for a finish, all of it at the course's target,
 * none at the buzzer. vertigoRev 1's own parts (120 / 40 / 40) are still held here for its stored rounds.
 */
import { ARCADE_STANDARD } from "../../src/lib/arcade/standard";
import { VG_FALL, VG_LEVEL_ORDER, VG_RUN_TICKS, vertigoGameFor, vertigoStdParts, vgDeal, vgInit, type VgState } from "../../src/lib/arcade/vertigo";
import { VERTIGO_V3_DEAL } from "../../src/lib/duel/vertigoDealV3.server";
import { vertigoDragProof } from "../vertigo-drag-deal";
import type { StdEntry } from "./entry";

const spec = ARCADE_STANDARD.vertigo!.spec!;
const rec = (s: VgState) => Object.fromEntries((vertigoStdParts(s) ?? []).map((p) => [p.key, p.points]));
const maxes = (s: VgState) => Object.fromEntries((vertigoStdParts(s) ?? []).map((p) => [p.key, p.max]));
const SEED = 1;
const deal = vgDeal(SEED, "normal");
const total = deal.gate - deal.s0;
/** A run that went over the edge `pct` % of the way down, with `gems` gems. */
const fell = (pct: number, gems = 0): VgState => {
  const at = deal.s0 + Math.ceil((total * pct) / 100);
  return { ...vgInit(SEED), acted: 1, phase: VG_FALL, ended: 2, s: at, fs: at, endTick: 900, gems };
};
/** Through the gate at `endTick` with every gem. */
const won = (endTick: number): VgState => ({ ...vgInit(SEED), acted: 1, ended: 1, s: deal.gate, endTick, gems: deal.gems.length });

// vertigoRev 2.
const deal2 = vgDeal(SEED, "normal", 2);
const total2 = deal2.gate - deal2.s0;
/** A race that ran out of time `pct` % of the way, or (100) went through the gate at `endTick`. */
const raced = (pct: number, endTick = VG_RUN_TICKS): VgState => {
  const at = deal2.s0 + Math.ceil((total2 * pct) / 100);
  return { ...vgInit(SEED, "normal", 2), acted: 1, ended: pct >= 100 ? 1 : 3, s: at, best: at, tick: endTick, endTick };
};

export const entry: StdEntry = {
  type: "vertigo",
  field: "vertigoRev",
  rev: 3,
  parts: spec.parts,
  spec,
  liveSpec: true,
  perfect: () =>
    VG_LEVEL_ORDER.flatMap((level) =>
      VERTIGO_V3_DEAL[level].slice(0, 3).flatMap((seed) =>
        (["drag", "tilt"] as const).map((by) => {
          const r = vertigoDragProof(seed, level, by);
          return { label: `${level} seed ${seed} by ${by} through the server's grade`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
        }),
      ),
    ),
  played: () => [{ label: "out of time at the start line", score: vertigoGameFor("normal", 2).score(raced(0)), want: 1 }],
  idle: () => [{ label: "an untouched init(12)", score: vertigoGameFor("normal", 2).score(vgInit(12, "normal", 2)) }],
  help: { terms: ["gate", "target"] },
  core: { fullAt: 100, at: (v: number) => raced(v), parts: vertigoStdParts },
  extra(ok) {
    ok(rec(raced(100, deal2.par)).pace === 50 && rec(raced(100)).pace === 0 && rec(raced(99)).pace === 0, "vertigo: all the speed at the course's target, none at the buzzer or without the gate");
    ok(rec(raced(99.99)).core! < 150 && rec(raced(100)).core === 150, "vertigo: 150 only through the gate");
    // vertigoRev 1 (its stored rounds).
    ok(rec(fell(50, deal.gems.length)).gems === 40 && rec(fell(50, 0)).gems === 0, "vertigo: gems on the share of the course's gems taken");
    ok(rec(fell(100, deal.gems.length)).pace === 0, "vertigo: no pace without the gate");
    ok(rec(won(deal.par)).pace === 40 && rec(won(deal.plain)).pace === 0, "vertigo: all the pace at the deal's par, none at the plain-speed time");
    ok(rec(won(deal.plain)).core === 120, "vertigo: the gate fills the course");
  },
};
