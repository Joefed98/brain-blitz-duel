import { gameDisplayName } from "@/lib/duel/gameNames";
import { WordHuntBoard, WordHuntPuzzle } from "@/components/puzzles/WordHuntPuzzle";
import { WORDHUNT_TIME_MS, wordHuntPoints, type WordHuntPuzzleData } from "@/lib/duel/types";
import { wordHuntDepth, wordHuntLongHalves } from "@/lib/duel/wordHunt";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import type { PuzzleData } from "@/lib/duel/types";
import { count, type Achieved } from "@/lib/finish/achieved";
import "@/polish-layout/polish-nov3-word.css";
import { wordHuntCols, wordHuntRows } from "@/lib/duel/types";
import { forageLit, forageTileValue, forageWordValue, WORDHUNT_REV_LIT } from "@/lib/duel/wordRedesign";
import { RevealChips, RevealHeadline, RevealLabel, RevealNumbers, type RevealChip, dropEndsMs, stageWidth } from "@/components/puzzles/WordReveal";
import { overhaulReveal } from "@/lib/duel/wordOverhaul";
import { usesWordPlay, wordPlayDealt } from "@/lib/duel/wordPlay/stamps";
import { forageTally, forageWorth } from "@/lib/duel/wordPlay/forage";
import { FORAGE_FINISH_MS, ForageBoard, WoodlandRosetteBox } from "@/components/puzzles/ForageLook";
import { wordOutcome } from "@/components/puzzles/wordScene/sceneEnd";
import { forageLine } from "@/components/puzzles/wordScene/lines";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";

/** Fixed intro example — never randomised: a 6×6 board (wordHuntRev 6) with its golden tile on the A. */
const EXAMPLE_GRID = "TAPLEDNSROINEMCKUGGBEAHTWYTRSOLINESA".split("");
/** P → A → N → E, through touching letters and the golden A. */
const EXAMPLE_PATH = [2, 1, 6, 12];
const EXAMPLE_GOLDEN = 1;
const EXAMPLE_FOUND = [EXAMPLE_PATH, [30, 31, 32, 33, 34]].map((path) => {
  const { value, gold } = forageWordValue(EXAMPLE_GRID, path, EXAMPLE_GOLDEN);
  return { word: path.map((i) => EXAMPLE_GRID[i]).join(""), mark: gold ? "★" : "", points: value };
});
/** Words listed on the reveal before the rest are summed up. */
const REVEAL_WORDS = 30;

function IntroExample() {
  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-sm text-muted-foreground">
        Drag through touching letters to make words.
      </p>
      <div className="flex items-center gap-4 pr-3">
        <WordHuntBoard grid={EXAMPLE_GRID} path={EXAMPLE_PATH} size={150} golden={EXAMPLE_GOLDEN} values lit={new Set(EXAMPLE_PATH)} />
        <ul className="flex flex-col gap-1">
          {EXAMPLE_FOUND.map((entry) => (
            <li
              key={entry.word}
              className="flex items-center gap-3 font-mono text-xs uppercase tracking-widest"
            >
              <span>{entry.word}{entry.mark ? ` ${entry.mark}` : ""}</span>
              <span className="text-primary">{entry.points}</span>
            </li>
          ))}
        </ul>
      </div>
      <p className="text-xs text-muted-foreground">Add the letter values. Gold doubles a word. {wordPlayDealt("wordhunt") ? "Reach the target, then light tiles." : "Light every tile for 30 more points."}</p>
    </div>
  );
}

function Stage({ puzzle, phaseStartedAt, now, locked, onSubmit, onDraftAnswer, checkWord, stateKey }: PuzzleStageProps) {
  if (puzzle.type !== "wordhunt") return null;
  return (
    <WordHuntPuzzle
      puzzle={puzzle}
      phaseStartedAt={phaseStartedAt}
      now={now}
      locked={locked}
      onSubmit={onSubmit}
      onDraftAnswer={onDraftAnswer}
      {...(checkWord ? { checkWord } : {})}
      {...(stateKey ? { stateKey } : {})}
    />
  );
}

/** A path of touching cells (diagonals too, each cell once; a Qu tile reads two letters) that spells `word`, or []. */
export function wordHuntPathOf(grid: readonly string[], word: string): number[] {
  const n = wordHuntCols(grid);
  const rows = wordHuntRows(grid);
  const target = word.toUpperCase();
  const walk = (cell: number, at: number, used: number[]): number[] | null => {
    const tile = (grid[cell] ?? "").toUpperCase();
    if (!tile || !target.startsWith(tile, at) || used.includes(cell)) return null;
    const next = [...used, cell];
    const to = at + tile.length;
    if (to === target.length) return next;
    const r = Math.floor(cell / n);
    const c = cell % n;
    for (let dr = -1; dr <= 1; dr++)
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const rr = r + dr;
        const cc = c + dc;
        if (rr < 0 || cc < 0 || rr >= rows || cc >= n) continue;
        const found = walk(rr * n + cc, to, next);
        if (found) return found;
      }
    return null;
  };
  for (let cell = 0; cell < grid.length; cell++) {
    const found = walk(cell, 0, []);
    if (found) return found;
  }
  return [];
}

/**
 * The Word overhaul's reveal (wordHuntRev 4+): the board with your best word traced on it (the golden tile gold), your
 * words as chips (the best gold), the best words you missed, and the numbers the score is made of: word points, the
 * value with the long-word and golden-tile boosts, and misses past the free allowance.
 */
function RevealOverhaul({ puzzle, myAnswer, myExtra }: PuzzleRevealProps) {
  if (puzzle.type !== "wordhunt") return null;
  const depth = wordHuntDepth(puzzle);
  // The Word redesign (wordHuntRev 6): letter values and the lit board.
  const litRules = (puzzle.wordHuntRev ?? 0) >= WORDHUNT_REV_LIT;
  const goldWords = new Set(Array.isArray(myExtra?.["goldWords"]) ? (myExtra["goldWords"] as unknown[]).map(String) : []);
  // Only server-validated paths match the credited gold crossings and board coverage.
  const paths = myExtra?.["paths"];
  const played = new Map<string, number[]>();
  if (litRules && Array.isArray(paths) && Array.isArray(myExtra?.["words"])) {
    myExtra["words"].forEach((word, i) => {
      const path = paths[i];
      if (Array.isArray(path) && path.every((c) => Number.isInteger(c) && c >= 0 && c < puzzle.grid.length)) played.set(word, path);
    });
  }
  const pathOf = (word: string) => played.get(word) ?? wordHuntPathOf(puzzle.grid, word);
  const letterValue = (word: string) => pathOf(word).reduce((sum, cell) => sum + forageTileValue(puzzle.grid[cell]), 0);
  // wordHuntRev 7 (wordPlay/forage.ts): what a word paid, long words and the gold tile in.
  const play = usesWordPlay(puzzle, "wordhunt");
  const wordValue = (word: string) =>
    play ? forageWorth(puzzle.grid, pathOf(word), goldWords.has(word) ? puzzle.golden : null).value : litRules ? letterValue(word) * (goldWords.has(word) ? 2 : 1) : depth ? (wordHuntPoints(word) * wordHuntLongHalves(word.length) * (goldWords.has(word) ? 2 : 1)) / 2 : wordHuntPoints(word);
  const mine = (myAnswer ?? "").split(",").map((w) => w.trim().toUpperCase()).filter((w) => w.length > 0);
  const lit = litRules ? forageLit(mine.map(pathOf)) : null;
  const num = (k: string) => (typeof myExtra?.[k] === "number" ? (myExtra[k] as number) : null);
  const sorted = [...mine].sort((a, b) => wordValue(b) - wordValue(a) || b.length - a.length);
  const best = sorted[0] ?? "";
  const path = best ? pathOf(best) : [];
  const yours: RevealChip[] = sorted.slice(0, play ? 3 : REVEAL_WORDS).map((w, i) => ({ text: goldWords.has(w) ? `★ ${w}` : w, sub: wordValue(w), kind: i === 0 && mine.length > 1 ? "longest" : "found" }));
  const missed = (puzzle.words ?? []).filter((entry) => !mine.includes(entry.word)).sort((a, b) => b.word.length - a.word.length || b.points - a.points).slice(0, play ? 2 : 8);
  const misses = num("misses");
  return (
    <div data-word-reveal="wordhunt" data-wr-version="overhaul" className="wr" data-wr-compact={play ? "" : undefined} data-reveal-whole={play ? "" : undefined}>
      {/* The words are a number of their own beside the others: a heading above them took its height from the board. */}
      {play ? null : <RevealHeadline>{mine.length} {mine.length === 1 ? "word" : "words"}</RevealHeadline>}
      <RevealNumbers
        countAfterMs={play ? 0 : dropEndsMs(yours.length)}
        items={play ? [
          { id: "words", label: "Found", value: `${mine.length} ${mine.length === 1 ? "word" : "words"}` },
          { id: "value", label: "Target", value: `${num("value") ?? "–"}/${puzzle.target ?? 0}`, tone: (num("value") ?? 0) >= (puzzle.target ?? Infinity) ? "gold" : undefined },
          { id: "lit", label: "Tiles lit", value: `${num("lit") ?? "–"}/${puzzle.grid.length}`, tone: (num("lit") ?? 0) >= (puzzle.lightFor ?? Infinity) ? "gold" : undefined },
          num("reachedAtMs") !== null ? { id: "reached", label: "Target reached", value: `${(num("reachedAtMs")! / 1000).toFixed(1)}s` } : null,
        ] : litRules ? [
          { id: "value", label: "Letter points", value: num("value") ?? 0, tone: "gold" },
          { id: "lit", label: myExtra?.["allLit"] === true ? "Board lit" : "Tiles lit", value: `${num("lit") ?? 0} / ${num("tiles") ?? puzzle.grid.length}` },
          misses !== null ? { id: "misses", label: "Misses", value: misses, tone: (num("missCutPct") ?? 0) > 0 ? "warn" : undefined } : null,
        ] : [
          { id: "points", label: "Word points", value: num("points") ?? 0, tone: "gold" },
          num("value") !== null ? { id: "value", label: "With boosts", value: num("value") } : null,
          misses !== null ? { id: "misses", label: "Misses", value: misses, tone: (num("missCutPct") ?? 0) > 0 ? "warn" : undefined } : null,
        ]}
      />
      {/* G2 (21 Nov 2026): the board at the stage's width (was min(84vw, 320px)). */}
      <div className="flex flex-col items-center gap-1" style={{ width: play ? "min(100%, 420px, 34svh)" : stageWidth(420) }}>
        {best ? <RevealLabel>Best word · {best}</RevealLabel> : null}
        {play ? (
          // The December 2026 look carried into the reveal: the same woodland tiles, the best word traced in cyan.
          <div className="fg-reveal"><ForageBoard grid={puzzle.grid} path={path} golden={puzzle.golden} lit={lit ?? new Set()} style={{ inset: 0, ["--puzzle-cell-radius" as string]: "8px" }} /></div>
        ) : <WordHuntBoard grid={puzzle.grid} path={path} golden={puzzle.golden} lit={lit} values={false} />}
      </div>
      {yours.length > 0 ? (
        <div className="flex w-full flex-col items-center gap-1.5">
          <RevealLabel>{play ? "Your best finds" : "Your words"}</RevealLabel>
          <RevealChips id="yours" items={yours} drop />
          {mine.length > yours.length ? <p className="wr-label">+ {mine.length - yours.length} more</p> : null}
        </div>
      ) : null}
      {missed.length > 0 ? (
        <div className="flex w-full flex-col items-center gap-1.5">
          <RevealLabel>Best words you missed</RevealLabel>
          <RevealChips id="missed" items={missed.map((entry) => ({ text: entry.word, sub: play ? forageWorth(puzzle.grid, entry.path, null).value : litRules ? letterValue(entry.word) : entry.points, kind: "missed" as const }))} />
        </div>
      ) : null}
    </div>
  );
}

/**
 * Stage 12's shared finish: the words found ("14 words"), the reveal's headline; an open game, so no total. The answer
 * carries each word with its trace ("WORD:1-2-3") and rejected traces marked "!", which are not words.
 */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "wordhunt") return null;
  if (usesWordPlay(puzzle, "wordhunt")) {
    // wordHuntRev 7: the word value against the target (the stage's answer carries the traces, the stored one the words).
    const paths = (answer ?? "").split(",").filter(Boolean).map((entry) => (entry.includes(":") ? entry.split(":")[1]!.split("-").map(Number) : wordHuntPathOf(puzzle.grid, entry)));
    return count(Math.min(forageTally(puzzle, paths).value, puzzle.target ?? 0), puzzle.target ?? null, "points");
  }
  const words = new Set(
    (answer ?? "")
      .split(",")
      .map((entry) => entry.trim())
      .filter((entry) => entry.length > 0 && !entry.startsWith("!"))
      .map((entry) => entry.split(":")[0]!.toUpperCase())
      .filter((word) => /^[A-Z]+$/.test(word)),
  );
  return count(words.size, null, "words");
}

function Reveal(props: PuzzleRevealProps) {
  if (overhaulReveal(props.puzzle)) return <RevealOverhaul {...props} />;
  return <RevealOlder {...props} />;
}

function RevealOlder({ puzzle, myAnswer, myExtra }: PuzzleRevealProps) {
  if (puzzle.type !== "wordhunt") return null;
  // wordHuntRev 3: each word's points with its long-word and golden multipliers (golden words from the stored grade).
  const depth = wordHuntDepth(puzzle);
  const goldWords = new Set(Array.isArray(myExtra?.["goldWords"]) ? (myExtra["goldWords"] as unknown[]).map(String) : []);
  const wordValue = (word: string) => (depth ? (wordHuntPoints(word) * wordHuntLongHalves(word.length) * (goldWords.has(word) ? 2 : 1)) / 2 : wordHuntPoints(word));
  const mine = (myAnswer ?? "")
    .split(",")
    .map((word) => word.trim().toUpperCase())
    .filter((word) => word.length > 0);
  const missed = (puzzle.words ?? []).filter((entry) => !mine.includes(entry.word)).sort((a, b) => b.word.length - a.word.length || b.points - a.points).slice(0, 5);

  // Compact columns (14 px text) so a strong run fits one 375×667 screen; past
  // 30 words the shortest are summed up in a "+N more" line.
  const shown = [...mine].sort((a, b) => wordValue(b) - wordValue(a) || b.length - a.length).slice(0, REVEAL_WORDS);
  const more = mine.length - shown.length;
  return (
    <div data-word-reveal="wordhunt" className="flex w-full flex-col items-center gap-3">
      <p className="font-mono text-base uppercase tracking-widest text-foreground">{mine.length} {mine.length === 1 ? "word" : "words"}</p>

      {shown.length > 0 && (
        <ul className="word-reveal-list w-full">
          {shown.map((word) => (
            <li key={word}>
              <span>{goldWords.has(word) ? `${word} ★` : word}</span>
              <span className="text-primary">{wordValue(word)}</span>
            </li>
          ))}
        </ul>
      )}
      {more > 0 && <p className="font-mono text-sm text-muted-foreground">+ {more} more</p>}

      {missed.length > 0 && (
        <div className="flex w-full flex-col items-center gap-1">
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Missed</p>
          {/* 3 Nov 2026: wrapping chips (the fixed columns ran past the screen's right edge). */}
          <ul data-word-missed="" className="word-reveal-chips w-full">
            {missed.map((entry) => (
              <li key={entry.word}>
                <span>{entry.word}</span>
                <span>{entry.points}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/**
 * Word Hunt is built, checked and scored on the server: the dictionary and the
 * board's word list never reach a device.
 */
export const wordHuntPuzzle: PuzzleDefinition = {
  key: "wordhunt",
  name: gameDisplayName("wordhunt"),
  category: "word",
  timeLimitMs: WORDHUNT_TIME_MS,
  generate: () => ({ type: "wordhunt", grid: [] }) satisfies WordHuntPuzzleData,
  check: () => false,
  revealHeading: "Your words",
  IntroExample,
  Stage,
  Reveal,
  achieved,
  roundEnd: puzzleRoundEnd({ outcome: wordOutcome(), line: forageLine, finishMs: FORAGE_FINISH_MS, Box: WoodlandRosetteBox }),
};
