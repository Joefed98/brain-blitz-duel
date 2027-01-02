/**
 * Outpost's live entry in arcade-standard-check: outpostRev 3 (the forked valleys, 2 Jan 2027; docs/arcade-standard/outpost.md
 * "outpostRev 3"). Perfect runs are the proved deal's stored witnesses, replayed through the server. outpostRev 2's and
 * outpostRev 1's entries still run as archived ones (release-standard.ts).
 */
import { decodeInputEvents } from "../src/lib/arcade/engine";
import { vyDeal, vyEarlyFull, vyParts, vyScore, vyStart, VY_BUILD, VY_INPUT, VY_STD, VY_WAVES, OUTPOST_REV_VALLEYS, type VyState } from "../src/lib/arcade/outpostValleys";
import { OUTPOST_DEAL_VALLEYS } from "../src/lib/duel/outpostDealValleys.server";
import { replayValleysRun } from "../src/lib/duel/outpostValleys";
import type { StdEntry } from "./arcade-standard/entry";
import { OUTPOST_VALLEYS_BANK, valleysRunString } from "./outpost-valleys-deal";
import { candidateSeed, readWitnesses } from "./strategy-deal-lib";

const SEED = OUTPOST_DEAL_VALLEYS.normal[0]!;
const deal = vyDeal(SEED, "normal");
const rec = (s: VyState) => Object.fromEntries(vyParts(s).map((p) => [p.key, p.points]));
/** A finished defence with these figures. */
const after = (q: Partial<VyState>): VyState => ({
  ...vyStart(deal), acts: 1, ended: 1, hp: 100, stopped: deal.weight, coins: deal.rules.keep, saved: vyEarlyFull(deal.rules), out: Array.from({ length: VY_WAVES }, () => [1, 0] as const), ...q,
});

export const outpostValleysEntry: StdEntry = {
  type: "outpost",
  field: "outpostRev",
  rev: OUTPOST_REV_VALLEYS,
  before: 2,
  parts: VY_STD.parts,
  spec: VY_STD,
  liveSpec: true,
  perfect: () =>
    readWitnesses(OUTPOST_VALLEYS_BANK.witness)
      .witnesses.filter((_, n) => n % 40 === 0)
      .map((w) => {
        const seed = candidateSeed(w.i);
        const r = replayValleysRun(seed, valleysRunString(seed, w.level, decodeInputEvents(w.log)), w.level);
        return { label: `the outpostRev 3 deal's witness on ${w.level} seed ${seed}, server replay`, score: r.flagged ? -1 : r.score, parts: Object.fromEntries(r.parts.map((p) => [p.key, p.points])) };
      }),
  played: () => [{ label: "one build, every enemy let through", score: vyScore(after({ hp: 0, ended: 2, stopped: 0, saved: 0, out: [] })), want: 1 }],
  idle: () => [{ label: `seed ${SEED}: no input`, score: replayValleysRun(SEED, valleysRunString(SEED, "normal", []), "normal").score }],
  help: { terms: ["health the base has left", "every enemy", "coins unspent", "start early"] },
  extra: (ok) => {
    ok(vyScore(after({})) === 200, "outpost: a whole base, every enemy stopped, the coins kept and the waves sent early are 200");
    ok([100, 80, 33, 1].every((hp) => rec(after({ hp }))["core"] === hp), "outpost: a point for each health left");
    ok(rec(after({ stopped: Math.trunc(deal.weight / 2) }))["stopped"] === 30, "outpost: enemies stopped by weight, on a straight line");
    ok(rec(after({ coins: 0 }))["coins"] === 0 && rec(after({ ended: 2, hp: 0 }))["coins"] === 0, "outpost: no coins part for a fallen base");
    ok(rec(after({ saved: 0 }))["early"] === 0 && rec(after({ saved: Math.trunc(vyEarlyFull(deal.rules) / 2) }))["early"] === 10, "outpost: sent early on a straight line");
    ok(replayValleysRun(SEED, valleysRunString(SEED, "normal", [{ t: 40, k: VY_INPUT, a: VY_BUILD, b: 0, c: deal.shop[0]!, d: 0 }]), "normal").score >= 1, "outpost: a played run scores at least 1");
  },
};
