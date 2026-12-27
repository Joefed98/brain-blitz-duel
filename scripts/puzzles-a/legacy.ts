/**
 * The five games of "Game changes, Puzzles A" (26 Dec 2026) as they dealt and graded before the change: what
 * puzzles-a-check compares with, and what scripts/puzzles-a/record.ts recorded (scripts/fixtures/puzzles-a-legacy.json.gz)
 * on the commit the change starts from. A row is a deal (its digest) and answers played on it with what each was graded.
 */
import { createHash } from "node:crypto";

import { gradeAnswer } from "../../src/lib/duel/gradeAnswer.server";
import { withDealOptions, type DealPin } from "../../src/lib/duel/dealEra";
import type { PuzzleData, PuzzleType } from "../../src/lib/duel/types";
import type { Level } from "../../src/lib/levels/levels";
import { dealAt } from "../level-tune";

export const PUZZLES_A: readonly PuzzleType[] = ["numhunt", "cups", "numline", "numpyramid", "wordsearch"];
/** Each game's stamp before the change ("live") and the one before that, by the pin that deals it. */
export const LEGACY_ERAS: Readonly<Record<string, readonly { era: string; pins: readonly DealPin[] }[]>> = {
  numhunt: [{ era: "live", pins: [] }, { era: "speedPreAgreed", pins: ["speedPreAgreed"] }],
  cups: [{ era: "live", pins: [] }, { era: "preAttentionPlay", pins: ["preAttentionPlay"] }],
  numline: [{ era: "live", pins: [] }, { era: "preNumberDec22", pins: ["preNumberDec22"] }],
  numpyramid: [{ era: "live", pins: [] }, { era: "preNumberDec22", pins: ["preNumberDec22"] }],
  wordsearch: [{ era: "live", pins: [] }, { era: "preWordPlay", pins: ["preWordPlay"] }],
};

export interface LegacyRow {
  type: PuzzleType;
  era: string;
  level: Level;
  n: number;
  deal: string;
  grades: { answer: string; msLeft: number; out: string }[];
}

export const digest = (v: unknown): string => createHash("sha256").update(JSON.stringify(v) ?? "").digest("hex").slice(0, 20);
export const legacyDeal = (type: PuzzleType, pins: readonly DealPin[], level: Level, n: number): PuzzleData => withDealOptions({ pins: [...pins] }, () => dealAt(type, level, n));
/** Everything a grade stores. */
export const gradeDigest = (p: PuzzleData, answer: string, msLeft: number, pins: readonly DealPin[]): string => withDealOptions({ pins: [...pins] }, () => digest(gradeAnswer(p, answer, msLeft)));
