/**
 * arcade-standard-check's entry for `vertigo` (Vertigo, vertigoRev 1, Action; docs/arcade-standard/vertigo.md): born
 * on the standard. Perfect runs are the oracle's proved runs through the server's replay at every level; the core is
 * the course flown on a straight line, full at the gate; gems 40 on the share taken; pace 40 for a finish, all of it at
 * the deal's par, none at the plain-speed time.
 */
import { ARCADE_STANDARD } from "../../src/lib/arcade/standard";
import { VG_FALL, VG_LEVEL_ORDER, vertigoGameFor, vertigoStdParts, vgDeal, vgInit, type VgState } from "../../src/lib/arcade/vertigo";
import { vertigoOracleRun } from "../vertigo-oracle";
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

export const entry: StdEntry = {
  type: "vertigo",
  field: "vertigoRev",
  rev: 1,
  parts: spec.parts,
  spec,
  liveSpec: true,
  perfect: () =>
    VG_LEVEL_ORDER.flatMap((level) =>
      [1, 77, 123456789].map((seed) => {
        const r = vertigoOracleRun(seed, level).result;
        return { label: `${level} seed ${seed}'s oracle run through the server replay`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
      }),
    ),
  played: () => [{ label: "over the edge at the start line, no gem", score: vertigoGameFor("normal").score(fell(0)), want: 1 }],
  idle: () => [{ label: "an untouched init(12)", score: vertigoGameFor("normal").score(vgInit(12)) }],
  help: { terms: ["gate", "par"] },
  core: { fullAt: 100, at: (v: number) => fell(v), parts: vertigoStdParts },
  extra(ok) {
    ok(rec(fell(50, deal.gems.length)).gems === 40 && rec(fell(50, 0)).gems === 0, "vertigo: gems on the share of the course's gems taken");
    ok(rec(fell(100, deal.gems.length)).pace === 0, "vertigo: no pace without the gate");
    ok(rec(won(deal.par)).pace === 40 && rec(won(deal.plain)).pace === 0, "vertigo: all the pace at the deal's par, none at the plain-speed time");
    ok(rec(won(deal.plain)).core === 120, "vertigo: the gate fills the course");
  },
};
