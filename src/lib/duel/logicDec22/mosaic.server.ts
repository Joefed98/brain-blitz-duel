/**
 * Mosaic's drawn pictures (mosaicRev 1): the deal. A picture that isn't the same both ways round may also be shown mirrored.
 * Server only.
 */
import { cluesForRect } from "../nonogram";
import type { NonoPuzzleData } from "../types";
import type { LogicDec22Context } from "./deal.server";
import { LOGIC_DEC22_LEVELS, type LogicDec22Level } from "./live";
import { MOSAIC_PICTURES, type MosaicPicture } from "./mosaicPictures.server";
import { MOSAIC_LEVELS, MOSAIC_REV_DRAWN } from "./mosaicRules";

const mirrored = (p: MosaicPicture): MosaicPicture => ({ name: p.name, rows: p.rows.map((r) => [...r].reverse().join("")) });

const SHOWN = Object.fromEntries(
  LOGIC_DEC22_LEVELS.map((level) => [level, MOSAIC_PICTURES[level].flatMap((p) => (mirrored(p).rows.every((r, i) => r === p.rows[i]) ? [p] : [p, mirrored(p)]))]),
) as Record<LogicDec22Level, MosaicPicture[]>;

export function dealMosaic(base: Record<string, unknown>, context: LogicDec22Context): Record<string, unknown> {
  const { rows: _r, cols: _c, pattern: _p, timeLimitMs: _t, lockLines: _l, ...stamps } = base;
  const set = MOSAIC_LEVELS[context.level];
  const pool = SHOWN[context.level];
  const picture = pool[context.pick(pool.length)]!;
  const pattern = [...picture.rows.join("")].map((c) => c === "#");
  const puzzle: NonoPuzzleData = {
    type: "nonogram",
    mosaicRev: MOSAIC_REV_DRAWN,
    ...cluesForRect(pattern, set.cols, set.rows),
    pattern,
    picture: picture.name,
    timeLimitMs: set.timeLimitMs,
    fullByS: set.fullByS,
    ...(set.lockLines ? { lockLines: true } : {}),
  };
  return { ...stamps, ...puzzle };
}
