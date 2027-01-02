/**
 * arcade-standard-check's entry for `outpost` (Outpost, outpostRev 1, Strategy; docs/arcade-standard/outpost.md): born
 * on the standard. Perfect runs are the oracle's proved runs through the server's replay at every level; the core is the
 * waves held on a straight line, full at every wave; Outpost intact 40 less 10 a heart lost; Coins 25 on a held outpost
 * (full at the deal's par or under, none 150 over it); Sent early 25 on the share of waves 2 onward called early and held.
 */
import { OP_HEARTS, OP_LEVELS, opDeal, opInit, outpostGameFor, outpostStdParts, type OpState } from "../../src/lib/arcade/outpost";
import { outpostOracleRun } from "../outpost-oracle";
import type { StdEntry } from "./entry";
import { OP_STD_SPEC } from "../../src/lib/arcade/outpost";
import { outpostValleysEntry } from "../outpost-valleys-entry";

const spec = OP_STD_SPEC;
const rec = (s: OpState) => Object.fromEntries((outpostStdParts(s) ?? []).map((p) => [p.key, p.points]));
const SEED = 1;
const deal = opDeal(SEED, "normal");
const N = deal.rules.waves;
/** A fallen outpost (every heart lost) that destroyed every orb of the first `v` waves and let the rest through. */
const fell = (v: number, early = 0): OpState => ({
  ...opInit(SEED),
  acted: 1,
  ended: 2,
  hearts: 0,
  wv: N,
  early,
  st: deal.orbs.map((o) => (o.wave < v ? 2 : 3)),
});
/** A held outpost (every wave's orbs destroyed) with `hearts` left and `coins` unspent, every wave from the second early. */
const held = (hearts: number, coins: number, early = ((1 << N) - 1) & ~1): OpState => ({
  ...opInit(SEED),
  acted: 1,
  ended: 1,
  hearts,
  coins,
  wv: N,
  early,
  st: deal.orbs.map(() => 2),
});

/** outpostRev 1's entry; its proofs still run as an archived one (release-standard.ts). */
export const firstEntry: StdEntry = {
  type: "outpost",
  field: "outpostRev",
  rev: 1,
  parts: spec.parts,
  spec,
  perfect: () =>
    OP_LEVELS.flatMap((level) =>
      [1, 77].map((seed) => {
        const r = outpostOracleRun(seed, level).result;
        return { label: `${level} seed ${seed}'s oracle run through the server replay`, score: r.score, parts: Object.fromEntries(r.parts.map((p) => [p.key, p.points])), partMaxes: Object.fromEntries(r.parts.map((p) => [p.key, p.max])) };
      }),
    ),
  played: () => [{ label: "the outpost fell with no wave held", score: outpostGameFor("normal").score(fell(0)), want: 1 }],
  idle: () => [{ label: "an untouched init(12)", score: outpostGameFor("normal").score(opInit(12)) }],
  help: { terms: ["wave", "heart"] },
  core: { fullAt: N, at: (v: number) => fell(v), parts: outpostStdParts },
  extra(ok) {
    ok(rec(held(OP_HEARTS, deal.par)).intact === 40 && rec(held(3, deal.par)).intact === 30 && rec(held(1, deal.par)).intact === 10, "outpost: intact is 40 less 10 for each heart lost");
    ok(rec(held(OP_HEARTS, deal.par)).coins === 25 && rec(held(OP_HEARTS, deal.par + 150)).coins === 0 && rec(held(OP_HEARTS, deal.par + 75)).coins === 12, "outpost: coins full at the par, none 150 over it, on a straight line");
    ok(rec(fell(N, ((1 << N) - 1) & ~1)).coins === 0, "outpost: no coins without a held outpost");
    ok(rec(held(OP_HEARTS, deal.par)).early === 25 && rec(held(OP_HEARTS, deal.par, 0)).early === 0 && rec(fell(4, 0b1110)).early === Math.floor((25 * 3) / (N - 1)), "outpost: Sent early on the share of waves 2 onward called early and held");
    ok(rec(held(OP_HEARTS, deal.par)).core === 110, "outpost: every wave held fills the core");
  },
};

/** Changed 22 Dec 2026 (routine consequence of outpostRev 2): the entry moved to outpostRev 2; 2 Jan 2027 to outpostRev 3. */
export const entry: StdEntry = outpostValleysEntry;
