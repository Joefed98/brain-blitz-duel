/**
 * Mosaic's drawn pictures (mosaicRev 1): the deal. A picture that isn't the same both ways round may also be shown mirrored.
 * Server only.
 */
import { cluesForRect } from "../nonogram";
import type { NonoPuzzleData } from "../types";
import type { LogicDec22Context } from "./deal.server";
import { LOGIC_DEC22_LEVELS, type LogicDec22Level } from "./live";
import { levelPaceLive } from "../levelPace";
import { MOSAIC_WIDE } from "./mosaicWide.data.server";
import { MOSAIC_PICTURES, type MosaicPicture } from "./mosaicPictures.server";
import { MOSAIC_LEVELS, MOSAIC_PACE_LEVELS, MOSAIC_REV_DRAWN } from "./mosaicRules";

const mirrored = (p: MosaicPicture): MosaicPicture => ({ name: p.name, rows: p.rows.map((r) => [...r].reverse().join("")) });

const SHOWN = Object.fromEntries(
  LOGIC_DEC22_LEVELS.map((level) => [level, MOSAIC_PICTURES[level].flatMap((p) => (mirrored(p).rows.every((r, i) => r === p.rows[i]) ? [p] : [p, mirrored(p)]))]),
) as Record<LogicDec22Level, MosaicPicture[]>;

/** The wide set (2 Jan 2027, mosaicWide.data.server.ts), a level at a time as "subject|picture", unpacked when dealt. */
const wide = new Map<LogicDec22Level, string[]>();
function wideOf(level: LogicDec22Level): string[] {
  let list = wide.get(level);
  if (!list) wide.set(level, (list = Object.entries(MOSAIC_WIDE[level]).flatMap(([name, all]) => all.split(" ").map((p) => `${name}|${p}`))));
  return list;
}
function unpacked(entry: string, cols: number): MosaicPicture {
  const [name = "", rows = ""] = entry.split("|");
  return { name, rows: (rows.match(/../g) ?? []).map((r) => parseInt(r, 36).toString(2).padStart(cols, "0").replace(/0/g, ".").replace(/1/g, "#")) };
}

export function dealMosaic(base: Record<string, unknown>, context: LogicDec22Context): Record<string, unknown> {
  const { rows: _r, cols: _c, pattern: _p, timeLimitMs: _t, lockLines: _l, ...stamps } = base;
  const set = (levelPaceLive() ? MOSAIC_PACE_LEVELS : MOSAIC_LEVELS)[context.level];
  const pool = levelPaceLive() ? wideOf(context.level) : null;
  const picture = pool ? unpacked(pool[context.pick(pool.length)]!, set.cols) : SHOWN[context.level][context.pick(SHOWN[context.level].length)]!;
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
