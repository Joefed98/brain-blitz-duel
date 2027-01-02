/**
 * poolRev 10 (Cue Ball, 2 Jan 2027): poolRev 8's proved banks and runs. The table and every ball roll as they did, and each run clears its
 * table with no foul and five positions, so it is 200 on the new points too.
 */
import { readFileSync } from "node:fs";
import { POOL_REV_BUILD } from "../../../src/lib/arcade/pool";
import { POOL_BANK_V8 } from "../../../src/lib/duel/poolBankV8.server";
import { playV8, POOL_WITNESS_V8 } from "../../pool-bank-v8";
import { dealtWith, type Proof } from "../proof";

const witness = JSON.parse(readFileSync(POOL_WITNESS_V8, "utf8")) as Record<string, number[][]>;
export const proof: Proof = {
  type: "pool",
  field: "poolRev",
  rev: POOL_REV_BUILD,
  before: 9,
  count: (level) => POOL_BANK_V8[level].length,
  win: (level, n) => {
    const seed = POOL_BANK_V8[level][n]!;
    const shots = (witness[`${level}:${seed}`] ?? []).map(([a, b, c, d]) => ({ a: a!, b: b!, c: c!, d: d! }));
    return { puzzle: dealtWith("pool", level, { seed }), raw: playV8(seed, shots, level).raw };
  },
  holds: (level, puzzle) => POOL_BANK_V8[level].includes(puzzle.seed),
};
