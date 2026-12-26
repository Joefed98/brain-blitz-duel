/**
 * Since 23 Dec 2026 the entry follows binRev 12, the flick (scripts/sports-controls/bintoss.ts); binRev 11's own assertions
 * below it still hold the same way.
 *
 * binRev 11 (22 Dec 2026, the agreed gameplay) is the dealt stamp (scripts/sports-gameplay/bintoss.ts); everything below
 * about binRev 10 and 9 is still asserted on them. What it said:
 *
 * arcade-standard-check's entry for `bintoss` (Swish). Since 18 Dec 2026 the standard revision is the comeback,
 * binRev 10 (docs/arcade-standard/bintoss.md): perfect runs are the oracle's ten banked baskets with a call on every
 * throw, on dealt seeds at every level, through the server's grade; Baskets 10 each up to 100; Bank points on a straight
 * line, full at 120, up to 50; Called shots 7 each up to 35; All ten in 15. binRev 9's rounds keep their parts exactly
 * (its whole case below runs in `extra`). What binRev 9's entry said:
 *
 * (Swish binRev 9, docs/arcade-standard/bintoss.md):
 * Buckets 13 each plus 1 a close miss, up to 130; Far buckets 6 each (throws 1–6), up to 36; Hoops 8 each of 3, up to
 * 24; All ten in 10. The core counts `baskets`; All ten in reads the per-throw `results` (every one of ten a basket).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  binTossGameFor,
  binTossStdParts,
  BINTOSS_FAR_THROWS,
  BINTOSS_HOOP_COUNT,
  BINTOSS_REV_SMALL_FAR,
  BINTOSS_REV_STD,
  BINTOSS_THROWS,
  BINTOSS_V9_BUCKET,
  BINTOSS_V9_FAR,
  BINTOSS_V9_FINISH,
  BINTOSS_V9_HOOP,
  type BinTossState,
} from "../../src/lib/arcade/binToss";
import { ARCADE_STANDARD } from "../../src/lib/arcade/standard";
import { caseEntry, type StdCase, type StdEntry } from "./entry";
import {
  SW_STD_SPEC, SW_BANK_FULL, SW_BANK_MAX, SW_CALLED_EACH, SW_CALLED_MAX, SW_FINISH, SW_LEVEL_NAMES, SW_THROWS, swInit, swishGame, swStdParts,
  type SwState, type SwThrow,
} from "../../src/lib/arcade/swish10";
import { SWISH_V10_DEAL } from "../../src/lib/duel/swishDealV10.server";
import { swish10ProofRun } from "../swish10-deal";
import { proof as routes } from "../sports-gameplay/bintoss";
import { proof } from "../sports-controls/bintoss";
import { gameplayEntry } from "../sports-gameplay/entry";
import { swOracleRun } from "../swish10-oracle";

const game = binTossGameFor(BINTOSS_REV_STD);
const SEED = 4242;

/** A final state built by hand from binRev 9's init: `baskets` in (`results` given separately), the features as set. */
function final(over: Partial<BinTossState>): BinTossState {
  const base = game.init(SEED);
  return { ...base, acted: 1, resolved: BINTOSS_THROWS, throwIndex: BINTOSS_THROWS, ...over };
}
const ones = (n: number) => Array.from({ length: n }, () => 1);
const part = (s: BinTossState, key: string) => binTossStdParts(s)!.find((p) => p.key === key)!.points;

export const stdCase: StdCase = {
  game,
  perfect: () => final({ baskets: BINTOSS_THROWS, results: ones(BINTOSS_THROWS), farIn: BINTOSS_FAR_THROWS, swishes: BINTOSS_HOOP_COUNT, close: 0 }),
  idle: () => final({ baskets: 0, results: Array.from({ length: BINTOSS_THROWS }, () => 0), farIn: 0, swishes: 0, close: 0 }),
  // The core line on `baskets` (and its matching per-throw `results`); All ten in is the finish a full core earns.
  core: (value: number) => {
    const b = Math.min(value, BINTOSS_THROWS);
    return final({ baskets: value, results: [...ones(b), ...Array.from({ length: BINTOSS_THROWS - b }, () => 0)], farIn: 0, swishes: 0, close: 0 });
  },
  fullAt: BINTOSS_THROWS,
  finishParts: ["finish"],
  older: () => binTossGameFor(BINTOSS_REV_SMALL_FAR).init(SEED),
  extra(ok) {
    // Every bucket 13, a far bucket 6 more, a hoop 8 more: a feature never costs core.
    for (let b = 0; b <= BINTOSS_THROWS; b++) {
      const s = final({ baskets: b, results: [...ones(b), ...Array.from({ length: BINTOSS_THROWS - b }, () => 0)], close: 0, farIn: 0, swishes: 0 });
      ok(part(s, "core") === BINTOSS_V9_BUCKET * b, `bintoss: ${b} buckets → core ${BINTOSS_V9_BUCKET * b}`);
      ok(part(s, "finish") === (b === BINTOSS_THROWS ? BINTOSS_V9_FINISH : 0), `bintoss: All ten in only with ten in (${b})`);
    }
    for (let f = 0; f <= BINTOSS_FAR_THROWS + 2; f++) {
      const s = final({ baskets: f, results: ones(f), farIn: f });
      ok(part(s, "far") === BINTOSS_V9_FAR * Math.min(f, BINTOSS_FAR_THROWS), `bintoss: ${f} far buckets → ${BINTOSS_V9_FAR * Math.min(f, BINTOSS_FAR_THROWS)}`);
      ok(part(s, "core") === BINTOSS_V9_BUCKET * f, `bintoss: a far bucket is still a bucket (${f})`);
    }
    for (let h = 0; h <= BINTOSS_HOOP_COUNT + 2; h++) {
      const s = final({ baskets: h, results: ones(h), swishes: h });
      ok(part(s, "hoops") === BINTOSS_V9_HOOP * Math.min(h, BINTOSS_HOOP_COUNT), `bintoss: ${h} hoops → ${BINTOSS_V9_HOOP * Math.min(h, BINTOSS_HOOP_COUNT)}`);
    }
    // Close misses: 1 each, inside the core's 130.
    for (let b = 0; b < BINTOSS_THROWS; b++) {
      const close = BINTOSS_THROWS - b;
      const s = final({ baskets: b, results: ones(b), close });
      ok(part(s, "core") === BINTOSS_V9_BUCKET * b + close, `bintoss: ${b} in and ${close} close → core ${BINTOSS_V9_BUCKET * b + close}`);
      ok(part(s, "core") <= 130, "bintoss: close misses stay inside the 130");
    }
    ok(game.score(final({ baskets: 0, results: ones(0), close: 3 })) === 3, "bintoss: three close misses and nothing in score 3");
    // The score is the parts' sum, no curve: 7 in, 2 close, 3 far, 2 hoops = 91 + 2 + 18 + 16.
    ok(game.score(final({ baskets: 7, results: ones(7), close: 2, farIn: 3, swishes: 2 })) === 127, "bintoss: 7 in, 2 close, 3 far, 2 hoops score 127");
    // Every binRev 9 run has exactly three hoops (binRev 8 dropped some).
    let three = 0;
    for (let seed = 1; seed <= 400; seed++) if ((game.init(seed * 7919).hoops ?? []).filter(Boolean).length === BINTOSS_HOOP_COUNT) three++;
    ok(three === 400, `bintoss: every binRev 9 run has exactly three hoops (${three} of 400)`);
  },
};

/** binRev 9's entry (stored rounds), run whole inside binRev 10's `extra`. */
const v9 = caseEntry("bintoss", { ...SW_STD_SPEC, rev: BINTOSS_REV_STD }, binTossStdParts, stdCase);

/* binRev 10 (the comeback). */
const t10 = (over: Partial<SwThrow>): SwThrow => ({ in: 1, bank: 0, called: 0, call: 0, order: [], out: 0, crack: 0, rim: 0, ...over });
function final10(throws: SwThrow[]): SwState {
  return { ...swInit(SEED, "normal"), acted: 1, ended: 1, throws, baskets: throws.filter((t) => t.in).length };
}
const rec10 = (s: SwState) => Object.fromEntries(swStdParts(s).map((p) => [p.key, p.points]));
const max10 = (s: SwState) => Object.fromEntries(swStdParts(s).map((p) => [p.key, p.max]));

const before: StdEntry = {
  type: "bintoss",
  field: "binRev",
  rev: 10,
  before: 9,
  parts: SW_STD_SPEC.parts,
  spec: SW_STD_SPEC,
  liveSpec: true,
  perfect: () =>
    SW_LEVEL_NAMES.flatMap((level) =>
      SWISH_V10_DEAL[level].slice(0, 2).map((seed) => {
        const r = swOracleRun(seed, level);
        const g = swish10ProofRun(level, seed);
        return { label: `${level} dealt seed ${seed}'s oracle run (server grade ${g.score}${g.flagged ? ", flagged" : ""})`, score: g.flagged ? 0 : g.score, parts: rec10(r.state), partMaxes: max10(r.state) };
      }),
    ),
  played: () => [{ label: "ten throws that all missed", score: swishGame("normal").score(final10(Array.from({ length: SW_THROWS }, () => t10({ in: 0 })))), want: 1 }],
  idle: () => [{ label: "an untouched init(12345)", score: swishGame("normal").score(swInit(12345, "normal")) }],
  help: { terms: ["Call", "bucket"] },
  core: {
    fullAt: SW_THROWS,
    at: (v: number) => final10(Array.from({ length: SW_THROWS }, (_, i) => t10({ in: i < v ? 1 : 0 }))),
    parts: (s: SwState) => (s && (s as { sw?: number }).sw ? swStdParts(s) : null),
    finishParts: ["finish"],
  },
  async extra(ok) {
    const pts = (throws: SwThrow[]) => rec10(final10(throws));
    // Bank points: a straight line on the throws' bank points, full at SW_BANK_FULL.
    let line = true;
    for (let v = 0; v <= SW_BANK_FULL + 30; v += 5) {
      const p = pts([t10({ bank: v })]);
      if (p.bank !== Math.floor((SW_BANK_MAX * Math.min(v, SW_BANK_FULL)) / SW_BANK_FULL)) line = false;
    }
    ok(line, `bintoss rev 10: bank points are floor(${SW_BANK_MAX} × min(bank, ${SW_BANK_FULL}) ÷ ${SW_BANK_FULL})`);
    const called = (n: number) => Array.from({ length: n }, () => t10({ called: 1 }));
    ok(pts(called(1)).called === SW_CALLED_EACH && pts(called(5)).called === SW_CALLED_MAX && pts(called(8)).called === SW_CALLED_MAX, `bintoss rev 10: called shots ${SW_CALLED_EACH} each, held to ${SW_CALLED_MAX}`);
    ok(pts(Array.from({ length: SW_THROWS }, () => t10({}))).finish === SW_FINISH && pts(Array.from({ length: SW_THROWS - 1 }, () => t10({}))).finish === 0, `bintoss rev 10: all ten in ${SW_FINISH}, only with ten in`);
    ok(pts([t10({ in: 0, bank: 0 })]).core === 0 && pts([t10({}), t10({})]).core === 20, "bintoss rev 10: a basket is 10, a miss 0");
    // binRev 9's stored rounds: its whole case as before, its parts null on a comeback state and the comeback's on it.
    ok(binTossStdParts(swInit(SEED, "normal")) === null, "bintoss: binRev 9's parts function gives no parts for a binRev 10 state");
    ok(ARCADE_STANDARD.bintoss.parts(binTossGameFor(BINTOSS_REV_SMALL_FAR).init(SEED)) === null, "bintoss: binRev 8 and older have no standard parts");
    const v9perfect = await v9.perfect();
    ok(v9perfect.every((r) => r.score === 200), "bintoss rev 9: its built perfect state still scores 200");
    const v9played = await v9.played!();
    ok(v9played.every((r) => r.score === 1), "bintoss rev 9: a built state that played and earned nothing still scores 1");
    for (let v = 0; v <= BINTOSS_THROWS; v++) {
      const p = binTossStdParts(stdCase.core(v))!;
      ok(p[0]!.points === Math.floor((130 * v) / BINTOSS_THROWS) && p[1]!.points === 0 && p[2]!.points === 0, `bintoss rev 9: core line at ${v}`);
    }
    await stdCase.extra!(ok);
  },
};

export const entry: StdEntry = gameplayEntry(proof, gameplayEntry(routes, before));
