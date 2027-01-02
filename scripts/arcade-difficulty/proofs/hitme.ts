import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { HIT_REV_COUNT } from "../../../src/lib/arcade/hitme";
import { HITME_DEALS_V3 } from "../../../src/lib/duel/hitmeDealV3.server";
import type { Level } from "../../../src/lib/levels/levels";
import { hitmeRunOf } from "../../hitme-lib";
import { dealtWith, type Proof } from "../proof";

/** The proving logs (scripts/hitme-rev3-deal.ts): ticks since the last move, then the lane × 2, and 1 more for a shot. */
const witness = JSON.parse(gunzipSync(readFileSync(new URL("../../fixtures/hitme-rev3-witness.json.gz", import.meta.url))).toString("utf8")) as Record<Level, { seed: number; log: number[] }[]>;
const unpack = (packed: readonly number[]): ArcadeInputEvent[] => {
  let t = 0;
  const log: ArcadeInputEvent[] = [];
  for (let i = 0; i < packed.length; i += 2) {
    t += packed[i]!;
    log.push({ t, k: 1, a: packed[i + 1]! >> 1, b: packed[i + 1]! & 1, c: 0, d: 0 });
  }
  return log;
};

export const proof: Proof = {
  type: "hitme",
  field: "hitRev",
  rev: HIT_REV_COUNT,
  before: 2,
  count: (level) => HITME_DEALS_V3[level].length,
  win: (level, n) => {
    const seed = HITME_DEALS_V3[level][n]!;
    const row = witness[level].find((r) => r.seed === seed)!;
    return { puzzle: dealtWith("hitme", level, { seed }), raw: hitmeRunOf(seed, level, unpack(row.log), HIT_REV_COUNT).raw };
  },
  holds: (level, p) => HITME_DEALS_V3[level].includes(p.seed),
};
