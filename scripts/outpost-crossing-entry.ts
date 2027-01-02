/**
 * Outpost's archived entry in arcade-standard-check since outpostRev 3 (2 Jan 2027, scripts/outpost-valleys-entry.ts): outpostRev 2 (The Crossing, 22 Dec 2026; docs/arcade-standard/outpost.md
 * "outpostRev 2"). Perfect runs are the proved deal's stored witnesses, replayed through the server. outpostRev 1's entry
 * (scripts/arcade-standard/outpost.ts firstEntry) still runs as an archived one.
 */
import { decodeInputEvents } from "../src/lib/arcade/engine";
import { initWith, opCrossingDeal, outpostScore, outpostStdParts, OP_BUILD, OP_INPUT, OUTPOST_REV, OUTPOST_REV_CROSSING, type OpState } from "../src/lib/arcade/outpost";
import { OP_X_STD } from "../src/lib/arcade/outpostCrossing";
import { OUTPOST_DEAL_CROSSING } from "../src/lib/duel/outpostDealCrossing.server";
import { replayOutpostRun } from "../src/lib/duel/outpost";
import type { StdEntry } from "./arcade-standard/entry";
import { crossingRunString, OUTPOST_CROSSING_BANK } from "./outpost-crossing-deal";
import { candidateSeed, readWitnesses } from "./strategy-deal-lib";

const SEED = OUTPOST_DEAL_CROSSING.normal[0]!;
const deal = opCrossingDeal(SEED, "normal");
const rec = (s: OpState) => Object.fromEntries((outpostStdParts(s) ?? []).map((p) => [p.key, p.points]));
/** A finished defence: every orb of the waves in `lost` got through, the rest destroyed. */
const after = (hearts: number, over: number, lost: readonly number[] = []): OpState => ({
  ...initWith(deal, SEED, "normal"), acted: 1, ended: hearts ? 1 : 2, hearts, over, wv: deal.rules.waves, st: deal.orbs.map((o) => (lost.includes(o.wave) ? 3 : 2)),
});

export const outpostCrossingEntry: StdEntry = {
  type: "outpost",
  field: "outpostRev",
  rev: OUTPOST_REV_CROSSING,
  before: OUTPOST_REV,
  parts: OP_X_STD.parts,
  spec: OP_X_STD,
  // Changed 2 Jan 2027 (routine consequence of outpostRev 3): archived, so the live parts are outpostRev 3's.
  liveSpec: false,
  perfect: () =>
    readWitnesses(OUTPOST_CROSSING_BANK.witness)
      .witnesses.filter((_, n) => n % 40 === 0)
      .map((w) => {
        const seed = candidateSeed(w.i);
        const r = replayOutpostRun(seed, crossingRunString(seed, w.level, decodeInputEvents(w.log)), OUTPOST_REV_CROSSING, w.level === "normal" ? undefined : w.level);
        return { label: `the outpostRev 2 deal's witness on ${w.level} seed ${seed}, server replay`, score: r.flagged ? -1 : r.score, parts: Object.fromEntries(r.parts.map((p) => [p.key, p.points])) };
      }),
  played: () => [{ label: "one build, every enemy let through", score: outpostScore({ ...after(0, 0), st: deal.orbs.map(() => 3) }), want: 1 }],
  idle: () => [{ label: `seed ${SEED}: no input`, score: replayOutpostRun(SEED, crossingRunString(SEED, "normal", []), OUTPOST_REV_CROSSING).score }],
  help: { terms: ["every enemy the waves bring", "each heart", "still on the road"] },
  extra: (ok) => {
    const all = (1 << deal.rules.waves) - 2;
    ok(outpostScore(after(4, all)) === 200, "outpost: every enemy destroyed, four hearts and the early waves are 200");
    ok([4, 3, 2, 1, 0].every((h) => rec(after(h, 0)).health === 10 * h), "outpost: 10 points a heart");
    ok(rec(after(4, 0b10)).early === 10 && rec(after(4, 0b1110)).early === 30 && rec(after(4, 0b111110)).early === 40, "outpost: 10 an early wave, four count");
    ok(rec(after(2, 0b110, [2])).early === 10, "outpost: an early wave that lost one enemy to the core pays nothing");
    ok(rec(after(2, 0, [2])).core === Math.trunc((120 * (deal.x!.roster - deal.x!.weight[2]!)) / deal.x!.roster), "outpost: the enemies destroyed, by weight, over the deal's roster");
    ok(replayOutpostRun(SEED, crossingRunString(SEED, "normal", [{ t: 40, k: OP_INPUT, a: OP_BUILD, b: 0, c: 0, d: 0 }]), OUTPOST_REV_CROSSING).score >= 1, "outpost: a played run scores at least 1");
  },
};
