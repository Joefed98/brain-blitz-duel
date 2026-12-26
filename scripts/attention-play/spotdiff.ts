/** Double Take spotRev 6 (docs/gameplay/games/spotdiff.md): the deal's rules, the score's parts and 200 on every deal. */
import { SPOT_PLAY_LEVELS, SPOT_PLAY_STD, SPOT_REV_PLAY } from "../../src/lib/duel/attentionPlay/doubleTake";
import { spotMirrored, spotMissLimit, spotPerPicture } from "../../src/lib/duel/attentionLevels";
import { PAINT_COLS, PAINT_ROWS, paintDiff, usesPaintedSpot } from "../../src/lib/duel/doubleTakePainted";
import { puzzleTimeLimitMs } from "../../src/lib/duel/registry";
import { splitPuzzle } from "../../src/lib/duel/secrets";
import type { SpotPuzzleData } from "../../src/lib/duel/types";
import { sentAnswer } from "../standard-lib";
import { LEVELS, dealAt, dealsPerLevel, extraOf, gradeAnswer, norm, type Fail } from "./lib";

const WANT = { easy: [4, 8, 60], normal: [6, 5, 60], hard: [8, 3, 75], expert: [9, 2, 90] } as const;

export function checkSpot(fail: Fail): string {
  let deals = 0;
  for (const level of LEVELS) {
    const [count, misses, clockS] = WANT[level];
    for (let i = 0; i < dealsPerLevel(150, 1500); i++) {
      const seed = 9_001 + i * 37;
      const p = dealAt("spotdiff", level, seed) as SpotPuzzleData;
      const tag = `spotdiff ${level} seed ${seed}`;
      deals++;
      const limit = puzzleTimeLimitMs(p);
      const diffs = p.differences ?? [];
      if (p.spotRev !== SPOT_REV_PLAY || !usesPaintedSpot(p)) { fail(`${tag}: spotRev ${p.spotRev}`); continue; }
      if (spotMirrored(p) || p.mirror) fail(`${tag}: mirrored`);
      if (p.bonus || p.painted.some((x) => x.hidden)) fail(`${tag}: a hidden difference`);
      if (p.painted.length !== 2 || p.painted[0]!.scene === p.painted[1]!.scene) fail(`${tag}: the scenes are not two different ones`);
      if (limit !== clockS * 1000 || spotMissLimit(p) !== misses || spotPerPicture(p) !== count) fail(`${tag}: clock ${limit}, misses ${spotMissLimit(p)}, count ${spotPerPicture(p)}`);
      p.painted.forEach((pic, s) => {
        if (pic.changes.length !== count || diffs.filter((d) => d.scene === s).length !== count) fail(`${tag}: scene ${s + 1} doesn't show its whole count`);
        if (pic.changes.some((id) => !paintDiff(pic.scene, id))) fail(`${tag}: an unknown change`);
      });
      const pub = splitPuzzle(p).pub as unknown as SpotPuzzleData;
      if (pub.differences || norm(pub.play) !== norm(p.play)) fail(`${tag}: the public half leaks the differences or loses its rules`);

      // Every difference in order, one tap each, by the full-speed time: exactly 200, in 150 + 30 + 20.
      const fullBy = SPOT_PLAY_LEVELS[level].fullByS * 1000;
      const cells = [0, 1].map((s) => diffs.filter((d) => d.scene === s).map((d) => d.cells[0]!));
      const drafts: { answer: string; atMs: number }[] = [];
      cells.forEach((list, s) => list.forEach((_, k) => drafts.push({ answer: s === 0 ? `${list.slice(0, k + 1).join(",")}|` : `${cells[0]!.join(",")}|${list.slice(0, k + 1).join(",")}`, atMs: ((drafts.length + 1) * fullBy) / (2 * count) })));
      const perfect = sentAnswer(p, drafts);
      const top = gradeAnswer(p, perfect, limit - fullBy);
      if (top.score !== 200 || !top.isCorrect) fail(`${tag}: a perfect run scores ${top.score}`);
      const late = gradeAnswer(p, perfect, 0);
      if (late.score !== 150 + SPOT_PLAY_STD.accuracy) fail(`${tag}: a finish on the bell scores ${late.score}`);

      if (i >= 12) continue;
      const known = new Set(diffs.filter((d) => d.scene === 0).flatMap((d) => d.cells));
      const empty = Array.from({ length: PAINT_COLS * PAINT_ROWS }, (_, c) => c).filter((c) => !known.has(c));
      const withWrong = (n: number, found = count) => `${[...empty.slice(0, n), ...cells[0]!].join(",")}|${cells[1]!.slice(0, found).join(",")}`;
      for (let w = 1; w <= misses; w++) {
        const g = gradeAnswer(p, withWrong(w), limit - fullBy);
        if (g.score !== 180 + Math.max(0, 20 - 5 * w) || !g.isCorrect) fail(`${tag}: ${w} wrong taps score ${g.score}`);
      }
      const over = gradeAnswer(p, withWrong(misses + 1), limit - fullBy);
      if (over.isCorrect || over.score > 130) fail(`${tag}: ${misses + 1} wrong taps in a scene still finish (${over.score})`);
      const short = gradeAnswer(p, withWrong(0, count - 1), 0);
      if (short.isCorrect || short.score > 130) fail(`${tag}: one difference short scores ${short.score}`);
      const facts = extraOf(gradeAnswer(p, withWrong(1, count - 1), 0));
      if (facts["found"] !== 2 * count - 1 || facts["wrongTaps"] !== 1) fail(`${tag}: facts ${norm(facts)}`);
      if (gradeAnswer(p, "", 0).score !== 0) fail(`${tag}: an untouched run scores`);
      // Every square tapped: never a finish, and nothing left after the wrong taps.
      const all = empty.concat([...known]).join(",");
      if (gradeAnswer(p, `${all}|${all}`, limit - 5_000).score !== 0) fail(`${tag}: tapping everywhere scores`);
    }
  }
  return `spotdiff: ${deals} deals reach 200`;
}
