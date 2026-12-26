/**
 * Recorded the five games' deals and grades before "Game changes, Puzzles A" (scripts/puzzles-a/legacy.ts), on the
 * commit the change starts from. It refuses to write over the fixture: that would record the new code as the old.
 */
import { existsSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

import { encodeCupsLog, type CupsPuzzleData } from "../../src/lib/duel/cups";
import { encodeNumline, numlineShare, numlineValue, NUMLINE_SCALE } from "../../src/lib/duel/numline";
import { pyramidPairsDealt, pyramidPairsSolution } from "../../src/lib/duel/pyramidPairs";
import { puzzleTimeLimitMs } from "../../src/lib/duel/registry";
import { ascendShuffling, encodeNumberTaps } from "../../src/lib/duel/tapLog";
import type { NumberHuntPuzzleData, NumlinePuzzleData, PuzzleData, WordSearchPuzzleData } from "../../src/lib/duel/types";
import { lookoutSolution } from "../../src/lib/duel/wordPlay/lookout.server";
import { wsEncode } from "../../src/lib/duel/wordSearch";
import { LEVELS } from "../number-gameplay/lib";
import { cupsKitPicks } from "../cups-kits";
import { sentAnswer } from "../standard-lib";
import { digest, gradeDigest, legacyDeal, LEGACY_ERAS, PUZZLES_A, type LegacyRow } from "./legacy";

const OUT = "scripts/fixtures/puzzles-a-legacy.json.gz";
type Play = { drafts: { answer: string; atMs: number }[]; submitted: boolean };

/** Plays of each game: a full one, one with mistakes, and one left part way. */
function plays(p: PuzzleData): Play[] {
  const limit = puzzleTimeLimitMs(p);
  const steps = (events: readonly string[], join: string, end: number) => events.map((_, i) => ({ answer: events.slice(0, i + 1).join(join), atMs: Math.round((end * (i + 1)) / events.length) }));
  switch (p.type) {
    case "numhunt": {
      const h = p as NumberHuntPuzzleData;
      const run = (end: number, wrongEvery: number, upTo: number) => {
        const taps = h.spots.slice(0, upTo).flatMap((s, i) => {
          let t = Math.round((end * (i + 1)) / h.spots.length);
          while (ascendShuffling(h, t)) t++;
          return wrongEvery && i % wrongEvery === 1 ? [{ n: h.spots[(i + 5) % h.spots.length]!.n, t }, { n: s.n, t: t + 1 }] : [{ n: s.n, t }];
        });
        return { drafts: [{ answer: encodeNumberTaps(taps), atMs: taps.at(-1)?.t ?? 0 }], submitted: upTo >= h.spots.length };
      };
      const n = h.spots.length;
      return [run(limit * 0.5, 0, n), run(limit * 0.9, 9, n), run(limit * 0.9, 4, Math.floor(n * 0.6)), run(limit * 0.99, 0, n)];
    }
    case "cups": {
      const c = p as unknown as CupsPuzzleData;
      return (["perfect", "great", "average", "random", "nothing"] as const).map((kit, i) => {
        const picks = cupsKitPicks(c, kit, 11 + i);
        return { drafts: [{ answer: encodeCupsLog(picks), atMs: Math.min(limit, picks.at(-1)?.t ?? limit) }], submitted: picks.length >= c.rounds.length };
      });
    }
    case "numline": {
      const q = p as NumlinePuzzleData;
      const truth = q.stages.flatMap((st, s) => st.items.map((_, i) => numlineShare(st, numlineValue(q.values![s]![i]!))));
      const spots = (off: number) => truth.map((t, i) => Math.round(Math.max(0, Math.min(1, t + (i % 2 ? off : -off))) * NUMLINE_SCALE));
      const drafts = (s: number[], end: number) => s.map((_, i) => ({ answer: encodeNumline(s.slice(0, i + 1)), atMs: Math.round((end * (i + 1)) / s.length) }));
      return [{ drafts: drafts(spots(0), limit * 0.4), submitted: true }, { drafts: drafts(spots(0.05), limit * 0.9), submitted: true }, { drafts: drafts(spots(0.02), limit).slice(0, 8), submitted: false }, { drafts: drafts(spots(0.3), limit * 0.7), submitted: true }];
    }
    case "numpyramid": {
      if (!pyramidPairsDealt(p)) return [{ drafts: [{ answer: "0:0,1:1", atMs: 5000 }], submitted: false }];
      const all = p.pairs.flatMap((_, i) => pyramidPairsSolution(p, i));
      // Two stones the wrong way round, Checked, then put right.
      const first = pyramidPairsSolution(p, 0);
      const [s0, s1] = first.map((e) => e.split(":")) as [string[], string[]];
      const slip = [...first.slice(0, -1), `${s0[0]}:${s1[1]}`, "c", `${s0[0]}:${s0[1]}`, `${s1[0]}:${s1[1]}`, "c", ...p.pairs.slice(1).flatMap((_, i) => pyramidPairsSolution(p, i + 1))];
      return [{ drafts: steps(all, ",", limit * 0.5), submitted: true }, { drafts: steps(slip, ",", limit * 0.9), submitted: true }, { drafts: steps(all, ",", limit * 1.4).filter((d) => d.atMs <= limit), submitted: false }];
    }
    case "wordsearch": {
      const w = p as WordSearchPuzzleData;
      const drags = (w.placements ?? []).map((x) => wsEncode([x.cells]));
      const gaps = w.messages ? lookoutSolution(w).gaps.join(".") : "";
      const search = steps(drags, ",", limit * 0.4);
      const last = search.at(-1)!;
      const read = (checks: string, at: number) => ({ answer: `${last.answer}${checks}`, atMs: Math.round(at) });
      const bonus = w.bonus ? [{ answer: `${last.answer},${wsEncode([w.bonus.cells])}`, atMs: Math.round(limit * 0.5) }] : [];
      return [
        { drafts: gaps ? [...search, read(`|${gaps}`, limit * 0.6)] : [...search, ...bonus], submitted: true },
        { drafts: gaps ? [...search, read("|1", limit * 0.6), read(`|1|${gaps}`, limit * 0.8)] : search, submitted: true },
        { drafts: [{ answer: `0.1,${drags[0]}`, atMs: 9000 }, { answer: `0.1,${drags.slice(0, 3).join(",")}`, atMs: 30_000 }], submitted: false },
      ];
    }
    default:
      return [];
  }
}

if (existsSync(OUT)) throw new Error(`${OUT} is the record of the games before the change; it is never written again`);
const rows: LegacyRow[] = [];
for (const type of PUZZLES_A)
  for (const { era, pins } of LEGACY_ERAS[type]!)
    for (const level of LEVELS)
      for (let n = 0; n < (era === "live" ? 12 : 4); n++) {
        const p = legacyDeal(type, pins, level, n);
        const limit = puzzleTimeLimitMs(p);
        const grades = plays(p).map(({ drafts, submitted }) => {
          const answer = sentAnswer(p, drafts);
          const msLeft = submitted ? Math.max(0, limit - drafts.at(-1)!.atMs) : 0;
          return { answer, msLeft, out: gradeDigest(p, answer, msLeft, pins) };
        });
        rows.push({ type, era, level, n, deal: digest(p), grades });
      }
writeFileSync(OUT, gzipSync(JSON.stringify(rows), { level: 9 }));
console.log(`${rows.length} deals, ${rows.reduce((a, r) => a + r.grades.length, 0)} grades`);
