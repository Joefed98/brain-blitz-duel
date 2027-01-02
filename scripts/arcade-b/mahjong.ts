/**
 * Mahjong Solitaire's mahjongRev 7 (26 Dec 2026, "Game changes, Arcade B"): 24 pairs round two bridges on a 75 s clock.
 * The flawless run is the deal's own clearing order, a tap every 0.9 s from the first second on: 43 s, inside every
 * level's full-Speed time. scripts/mahjong-two-check.ts proves the rest (every deal, both orders, the display).
 */
import {
  mahjongBridgeDown, mahjongBridgeGame, mahjongCheckpoint, MAHJONG_CHECKPOINT_INTERVAL, MAHJONG_INPUT_TAP, mahjongLayoutFor, MAHJONG_REV_TWO, mahjongStdParts,
  mahjongTwoBuild, mahjongTwoDig, MAHJONG_TWO_CORE, MAHJONG_TWO_PAIRS, MAHJONG_TWO_RULES, MAHJONG_TWO_SECONDS, MAHJONG_TWO_SPEC, MAHJONG_TWO_SPEED, MAHJONG_TWO_STACKS, MAHJONG_TWO_TILES,
} from "../../src/lib/arcade/mahjong";
import { MAHJONG_TWO_DEALS } from "../../src/lib/duel/mahjongTwoDeals.server";
import type { PuzzleData } from "../../src/lib/duel/types";
import { LEVELS, type GameplayProof, type Level } from "../sports-gameplay/proof";

/** The flawless run's pace: a tap every 0.9 s. */
export const MAHJONG_TWO_GAP = 54;

const levelOf = (level: Level) => {
  const r = MAHJONG_TWO_RULES[level];
  return { tiles: MAHJONG_TWO_TILES, bridges: 2, dig: r.dig.map((d) => d[0]), quads: r.quads, hints: r.hints ? "free" : "none", speedFullS: r.speedFullS, seconds: MAHJONG_TWO_SECONDS };
};

export const proof: GameplayProof = {
  type: "mahjong",
  field: "mahjongRev",
  rev: MAHJONG_REV_TWO,
  // mahjongRev 8 (2 Jan 2027): the same deals on a clock for each level.
  laterPin: "arcadePreDifficulty",
  laterLevels: true,
  spec: MAHJONG_TWO_SPEC,
  game: (level) => mahjongBridgeGame(level, MAHJONG_REV_TWO),
  checkpoint: mahjongCheckpoint,
  keys: ["tick", "pairs", "shuffles", "checksum"],
  interval: MAHJONG_CHECKPOINT_INTERVAL,
  parts: mahjongStdParts,
  puzzle: (level, seed) => ({ type: "mahjong", seed, mahjongRev: MAHJONG_REV_TWO, timeLimitMs: 78_000, ...(level === "normal" ? {} : { level }) }) as unknown as PuzzleData,
  oracle: (level, seed) => mahjongTwoBuild(seed, level).order.flat().map((a, i) => ({ t: 60 + i * MAHJONG_TWO_GAP, k: MAHJONG_INPUT_TAP, a, b: 0, c: 0, d: 0 })),
  seeds: (level) => MAHJONG_TWO_DEALS[level],
  levels: Object.fromEntries(LEVELS.map((l) => [l, levelOf(l)])) as Record<Level, unknown>,
  rules: (ok) => {
    ok(MAHJONG_TWO_CORE === 6 * MAHJONG_TWO_PAIRS && MAHJONG_TWO_CORE + MAHJONG_TWO_SPEED === 200, "6 a pair for 24 pairs, and speed for the rest");
    ok(MAHJONG_TWO_STACKS.every((s) => s.layout.tiles === MAHJONG_TWO_TILES && s.rows.length === 2 && mahjongTwoDig(s).filter((d) => d < 0).length >= 16), "every stack: 48 tiles, two bridges, at least 16 tiles reached only through them");
    for (const level of LEVELS) {
      const deal = mahjongTwoBuild(MAHJONG_TWO_DEALS[level][0]!, level);
      const lay = mahjongLayoutFor({ rev: MAHJONG_REV_TWO, ...deal });
      ok([0, 1].every((b) => mahjongBridgeDown(deal.face, lay, b)) && deal.keys.every((k) => k.every((s) => mahjongTwoDig(MAHJONG_TWO_STACKS[deal.stack!]!)[s]! >= 0)), `${level}: both bridges start down and either can be lifted first`);
    }
  },
};
