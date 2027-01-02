/**
 * arcade-standard-check's entry for `blockfall` (Blockzone, blockfallRev 2 since 3 Nov 2026, Retro;
 * docs/arcade-standard/blockfall.md): born on the standard at blockfallRev 1, re-fitted on blockfallRev 2 (90 s, no
 * hold). Perfect runs are the oracle's logs on the stamp's own deal seeds through the server's replay; the core is
 * lines on a straight line, full at BF_ZONE_CORE_FULL; 1 for every piece placed up to 65; multi-line clears 4 / 8 / 12
 * up to 24; a low stack 16 at 4 rows or lower, 0 from 10 up. blockfallRev 1's three parts still score its states. That is
 * `earlier`. Since 22 Dec 2026 rooms deal cascades (blockfallRev 6, and 7 with its own levels since 2 Jan 2027): `entry`, one part, the rows cleared.
 */
import {
  BF6_EXTRA_CAP, BF_LADDER_SPEC, BLOCKFALL_REV_LADDER, bf6ChainPoints, bf6Init, blockfallGameFor, BF_ROWS, BF_W, BF_ZONE_CORE_FULL, BF_ZONE_LOW_MAX, BF_ZONE_MULTI_MAX, BF_ZONE_PIECES_MAX, bfInit, blockfallStdParts, blockzoneGame, bzInit, type BfState,
} from "../../src/lib/arcade/blockfall";
import { BLOCKFALL_DEAL_V2 } from "../../src/lib/duel/blockfallDealV2.server";
import { BLOCKFALL6_DEAL_NORMAL } from "../../src/lib/duel/blockfallDealV6.server";
import { blockfallOracleRun } from "../blockfall-oracle";
import { blockzone6OracleRun } from "../blockzone6-oracle";
import type { StdEntry } from "./entry";

import { BF_ZONE_STD_SPEC_OC as spec } from "../../src/lib/arcade/blockfall";
const rec = (s: BfState) => Object.fromEntries((blockfallStdParts(s) ?? []).map((p) => [p.key, p.points]));
const maxes = (s: BfState) => Object.fromEntries((blockfallStdParts(s) ?? []).map((p) => [p.key, p.max]));

/** A state with `lines` cleared, no piece counted, no multi-line clear and a stack too high for the low part. */
function coreOnly(lines: number): BfState {
  const s = bzInit(3);
  const board = s.board.slice();
  for (let y = BF_ROWS - 10; y < BF_ROWS; y++) board[y * BF_W] = 1;
  return { ...s, board, lines, pieces: 0, acted: 1, ended: 1 };
}

/** blockfallRev 4's entry (release-standard.ts wraps it for blockfallRev 5's): still proved, as an archive. */
export const earlier: StdEntry = {
  type: "blockfall",
  field: "blockfallRev",
  rev: 4, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): Normal's play is blockfallRev 2's, the levels' 3's
  before: 3, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
  parts: spec.parts,
  spec,
  liveSpec: true,
  perfect: () =>
    [BLOCKFALL_DEAL_V2[0]!, BLOCKFALL_DEAL_V2[1]!, BLOCKFALL_DEAL_V2[77]!, BLOCKFALL_DEAL_V2[299]!].map((seed) => {
      const r = blockfallOracleRun(seed, 4).result; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
      return { label: `deal seed ${seed}'s oracle run through the server replay`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
    }),
  played: () => [{ label: "a turn and nothing cleared, topped out", score: blockzoneGame.score({ ...bzInit(4), acted: 1, ended: 2 }), want: 1 }],
  idle: () => [{ label: "an untouched init(12)", score: blockzoneGame.score(bzInit(12)) }],
  help: { terms: ["lines", "four", "piece"] },
  core: { fullAt: BF_ZONE_CORE_FULL, at: coreOnly, parts: blockfallStdParts },
  older: () => (blockfallStdParts({ ...bfInit(5), acted: 1 }) ?? []).length === 3,
  extra(ok) {
    const s = { ...bzInit(5), acted: 1, ended: 1 };
    const part = (st: BfState, key: string) => blockfallStdParts(st)!.find((p) => p.key === key)!.points;
    const multi = (d: number, t: number, q: number) => part({ ...s, doubles: d, triples: t, quads: q }, "multi");
    ok(multi(1, 0, 0) === 4 && multi(0, 1, 0) === 8 && multi(0, 0, 1) === 12 && multi(2, 1, 0) === 16 && multi(0, 0, 4) === BF_ZONE_MULTI_MAX, "blockfall: multi-line clears 4 / 8 / 12, held to 24");
    ok(part({ ...s, pieces: 1 }, "pieces") === 1 && part({ ...s, pieces: 200 }, "pieces") === BF_ZONE_PIECES_MAX, "blockfall: 1 a piece placed, held to 65");
    const low = (h: number) => {
      const board = new Array<number>(BF_ROWS * BF_W).fill(0);
      if (h > 0) board[(BF_ROWS - h) * BF_W] = 1;
      return part({ ...s, board }, "low");
    };
    ok([0, 1, 4].every((h) => low(h) === BF_ZONE_LOW_MAX) && low(10) === 0 && low(14) === 0 && low(7) === 8, "blockfall: a low stack 16 at 4 rows or lower, 0 from 10, a straight line between");
    ok(part({ ...s, ended: 2 }, "low") === 0, "blockfall: a topped-out run earns no low-stack points");
  },
};

const seven = blockfallGameFor(7);
/** A blockfallRev 7 state with these points and nothing else. */
const scored = (pts: number): BfState => ({ ...bf6Init(3, "normal", BLOCKFALL_REV_LADDER), acted: 1, ended: 1, pts });

export const entry: StdEntry = {
  type: "blockfall",
  field: "blockfallRev",
  rev: 7, // 6 before the difficulty pass (2 Jan 2027)
  before: 6,
  parts: BF_LADDER_SPEC.parts,
  spec: BF_LADDER_SPEC,
  liveSpec: true,
  perfect: () =>
    [0, 1, 77, 119].map((i) => {
      const seed = BLOCKFALL6_DEAL_NORMAL[i]!;
      const r = blockzone6OracleRun(seed, "normal", 4, 2, 7).result;
      return { label: `deal seed ${seed}'s oracle run through the server replay`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
    }),
  played: () => [{ label: "a turn and nothing cleared, the way in blocked", score: seven.score({ ...bf6Init(4, "normal", 7), acted: 1, ended: 2 }), want: 1 }],
  idle: () => [{ label: "an untouched init(12)", score: seven.score(bf6Init(12, "normal", 7)) }],
  help: { terms: ["1, 2, 3 or 4", "3, 7, 12 or 18", "cascade"] },
  core: { fullAt: 112, at: scored, parts: blockfallStdParts },
  older: () => (blockfallStdParts({ ...bzInit(5), acted: 1 }) ?? []).length === 4,
  extra(ok) {
    ok(bf6ChainPoints(0, 1) === 4 && bf6ChainPoints(0, 2) === 8 && bf6ChainPoints(14, 2) === 7 && bf6ChainPoints(BF6_EXTRA_CAP, 3) === 9, "blockfall: a cascade row pays 3, and 1 more for the first 15");
    ok(seven.score({ ...scored(0), pts: 260 }) === 200, "blockfall: held to 200");
  },
};
