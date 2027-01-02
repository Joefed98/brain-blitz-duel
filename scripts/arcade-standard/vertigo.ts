/**
 * arcade-standard-check's entry for `vertigo` (Vertigo, vertigoRev 5, the rolling race with its levels made real, Action; docs/arcade-standard/vertigo.md). Perfect
 * runs are the best runs stored with the deal, through the server's replay on dealt seeds at every level; the core is the course
 * rolled on a straight line, under 150 short of the gate and 150 at it; speed 50 for a finish, all of it at the course's target,
 * none at the 90 second buzzer. vertigoRev 4, the same race before, is `earlierToo`. vertigoRev 1's own parts (120 / 40 / 40) and the first race's (revs 2 and 3) are still held here
 * for their stored rounds.
 */
import { ARCADE_STANDARD } from "../../src/lib/arcade/standard";
import { VG_FALL, VG_LEVEL_ORDER, VG_RUN_TICKS, vertigoGameFor, vertigoStdParts, vgDeal, vgInit, type VgState } from "../../src/lib/arcade/vertigo";
import { VR_RUN_TICKS, vertigoRollGameFor, vrCourseOf, vrInit, VG_STD_SPEC_ROLL, vrStdParts, vrTarget, type VrState } from "../../src/lib/arcade/vertigoRoll";
import { VR_ALL } from "../../src/lib/arcade/vertigoRollCourse";
import { replayVertigoRun } from "../../src/lib/duel/vertigo";
import { VERTIGO_V3_DEAL } from "../../src/lib/duel/vertigoDealV3.server";
import { VERTIGO_V4_DEAL } from "../../src/lib/duel/vertigoDealV4.server";
import { VERTIGO_V5_DEAL } from "../../src/lib/duel/vertigoDealV5.server";
import { vertigoDragProof } from "../vertigo-drag-deal";
import { vertigoRollProof } from "../vertigo-roll-line";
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

// vertigoRev 4.
const SEED4 = VERTIGO_V4_DEAL.normal[0]!;
const rolled = (pct: number, endTick: number = VR_RUN_TICKS): VrState => {
  const best = Math.min(VR_ALL, Math.ceil((VR_ALL * pct) / 100));
  return { ...vrInit(SEED4, "normal"), acted: 1, ended: pct >= 100 ? 1 : 3, best, tick: endTick, endTick };
};
const par4 = vrCourseOf(rolled(0)).par;
const rec4 = (s: VrState) => Object.fromEntries(vrStdParts(s).map((p) => [p.key, p.points]));

/** The rolling race on vertigoRev 4; kept for the rounds stored on it. */
export const earlierToo: StdEntry = {
  type: "vertigo",
  field: "vertigoRev",
  rev: 4,
  parts: VG_STD_SPEC_ROLL.parts,
  spec: VG_STD_SPEC_ROLL,
  liveSpec: true,
  perfect: () =>
    VG_LEVEL_ORDER.flatMap((level) =>
      VERTIGO_V4_DEAL[level].slice(0, 3).map((seed) => {
        const r = replayVertigoRun(seed, vertigoRollProof(seed, level).raw, 4, level), parts = vrStdParts(r.state as unknown as VrState);
        return { label: `${level} seed ${seed} by the best run through the server's grade`, score: r.score, parts: Object.fromEntries(parts.map((p) => [p.key, p.points])), partMaxes: Object.fromEntries(parts.map((p) => [p.key, p.max])) };
      }),
    ),
  played: () => [{ label: "out of time at the start line", score: vertigoRollGameFor("normal").score(rolled(0)), want: 1 }],
  idle: () => [{ label: "an untouched init", score: vertigoRollGameFor("normal").score(vrInit(SEED4, "normal")) }],
  help: { terms: ["gate", "target"] },
  core: { fullAt: 100, at: (v: number) => rolled(v), parts: vrStdParts },
  extra(ok) {
    ok(rec4(rolled(100, par4)).pace === 50 && rec4(rolled(100)).pace === 0 && rec4(rolled(99)).pace === 0, "vertigo: all the speed at the course's target, none at the buzzer or without the gate");
    ok(rec4(rolled(99.9999)).core! < 150 && rec4(rolled(100)).core === 150, "vertigo: 150 only through the gate");
  },
};

// vertigoRev 5: the same race on its own courses, all of the speed part for a finish a few seconds behind the best run.
const SEED5 = VERTIGO_V5_DEAL.normal[0]!;
const levelled = (pct: number, endTick: number = VR_RUN_TICKS): VrState => ({ ...rolled(pct, endTick), seed: SEED5, rev: 5 });
const target5 = vrTarget(levelled(0));

export const entry: StdEntry = {
  type: "vertigo",
  field: "vertigoRev",
  rev: 5,
  parts: spec.parts,
  spec,
  liveSpec: true,
  perfect: () =>
    VG_LEVEL_ORDER.flatMap((level) =>
      VERTIGO_V5_DEAL[level].slice(0, 3).map((seed) => {
        const r = replayVertigoRun(seed, vertigoRollProof(seed, level, 5).raw, 5, level), parts = vrStdParts(r.state as unknown as VrState);
        return { label: `${level} seed ${seed} by the best run through the server's grade`, score: r.score, parts: Object.fromEntries(parts.map((p) => [p.key, p.points])), partMaxes: Object.fromEntries(parts.map((p) => [p.key, p.max])) };
      }),
    ),
  played: () => [{ label: "out of time at the start line", score: vertigoRollGameFor("normal", 5).score(levelled(0)), want: 1 }],
  idle: () => [{ label: "an untouched init", score: vertigoRollGameFor("normal", 5).score(vrInit(SEED5, "normal", 5)) }],
  help: { terms: ["gate", "target"] },
  core: { fullAt: 100, at: (v: number) => levelled(v), parts: vrStdParts },
  extra(ok) {
    ok(rec4(levelled(100, target5)).pace === 50 && rec4(levelled(100)).pace === 0 && rec4(levelled(99)).pace === 0, "vertigo: all the speed at the course's target, none at the buzzer or without the gate");
    ok(target5 === vrCourseOf(levelled(0)).par + 240 && rec4(levelled(100, target5 + 60)).pace! < 50, "vertigo: the target on Normal is 4 s behind the course's best run");
    ok(rec4(levelled(99.9999)).core! < 150 && rec4(levelled(100)).core === 150, "vertigo: 150 only through the gate");
    // vertigoRev 3 and 2 (their stored rounds): the drag and tilt players still make 200 through the server's grade.
    for (const level of VG_LEVEL_ORDER)
      for (const seed of VERTIGO_V3_DEAL[level].slice(0, 3))
        for (const by of ["drag", "tilt"] as const) {
          const r = vertigoDragProof(seed, level, by);
          ok(r.score === 200 && Object.entries(maxes(r.state)).every(([k, m]) => rec(r.state)[k] === m), `vertigo: rev 3 ${level} seed ${seed} by ${by} scores 200, every part full`);
        }
    ok(vertigoGameFor("normal", 2).score(raced(0)) === 1 && vertigoGameFor("normal", 2).score(vgInit(12, "normal", 2)) === 0, "vertigo: rev 2 out of time at the start line scores 1, untouched 0");
    ok(rec(raced(100, deal2.par)).pace === 50 && rec(raced(100)).pace === 0 && rec(raced(99)).pace === 0, "vertigo: all the speed at the course's target, none at the buzzer or without the gate");
    ok(rec(raced(99.99)).core! < 150 && rec(raced(100)).core === 150, "vertigo: 150 only through the gate");
    // vertigoRev 1 (its stored rounds).
    ok(rec(fell(50, deal.gems.length)).gems === 40 && rec(fell(50, 0)).gems === 0, "vertigo: gems on the share of the course's gems taken");
    ok(rec(fell(100, deal.gems.length)).pace === 0, "vertigo: no pace without the gate");
    ok(rec(won(deal.par)).pace === 40 && rec(won(deal.plain)).pace === 0, "vertigo: all the pace at the deal's par, none at the plain-speed time");
    ok(rec(won(deal.plain)).core === 120, "vertigo: the gate fills the course");
  },
};
