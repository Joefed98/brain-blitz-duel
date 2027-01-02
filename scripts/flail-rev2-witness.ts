/**
 * Flail's proofs on flailRev 2 (tool code; docs/arcade-standard/flail.md): the deal is flailRev 1's. Most of its stored proofs
 * (FLAIL_WITNESS, never rewritten) score 200 on flailRev 2 as they stand; for the dealt seeds whose proof does not, the oracle
 * finds another on the new rules, and only those logs are kept, in their own file (FLAIL_WITNESS_V2).
 *
 *   bun scripts/flail-rev2-witness.ts <level>   # one level at a time; keeps what the file already holds and still proves
 */
import { existsSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { ARCADE_INPUT_DRAG } from "../src/lib/arcade/engine";
import { FLAIL_REV_FAIR } from "../src/lib/arcade/flail";
import { FLAIL_DEALS } from "../src/lib/duel/flailDeal.server";
import type { Level } from "../src/lib/levels/levels";
import { FLAIL_WITNESS, FLAIL_WITNESS_V2, flailThroughServer } from "./flail-deal";
import { solveFlail } from "./flail-oracle";
import { packLog, readWitness, unpackLog, type Witness } from "./proved-deal-lib";

const level = process.argv[2] as Level;
if (!FLAIL_DEALS[level]) throw new Error("say which level: easy, normal, hard or expert");
const first = readWitness(FLAIL_WITNESS)[level];
const kept: Witness = existsSync(FLAIL_WITNESS_V2) ? readWitness(FLAIL_WITNESS_V2) : { easy: [], normal: [], hard: [], expert: [] };
const wins = (seed: number, log: readonly number[] | undefined): boolean => {
  if (!log) return false;
  const r = flailThroughServer(seed, level, unpackLog(log, ARCADE_INPUT_DRAG), FLAIL_REV_FAIR).result;
  return r.score === 200 && !r.flagged;
};
const out: Witness[Level] = [];
const lost: number[] = [];
let stand = 0;
for (const seed of FLAIL_DEALS[level]) {
  if (wins(seed, first.find((w) => w.seed === seed)?.log)) {
    stand++;
    continue;
  }
  let log = kept[level].find((w) => w.seed === seed)?.log;
  // The search as the deal ran it, then wider.
  for (let salt = 0; !wins(seed, log) && salt < 14; salt++) {
    const p = solveFlail(seed, level, { salt, rev: FLAIL_REV_FAIR, ...(salt > 4 ? { tries: 26, beam: 9 } : {}) });
    log = p.score === 200 ? packLog(p.log) : undefined;
  }
  if (log && wins(seed, log)) out.push({ seed, log });
  else lost.push(seed);
}
writeFileSync(FLAIL_WITNESS_V2, gzipSync(JSON.stringify({ ...kept, [level]: out }), { level: 9 }));
console.log(`${level}: ${stand} proofs stand, ${out.length} found anew, ${lost.length} not proved${lost.length ? ` (${lost.join(", ")})` : ""}`);
