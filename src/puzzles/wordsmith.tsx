import { gameDisplayName } from "@/lib/duel/gameNames";
import { usesWordPlay, wordPlayDealt } from "@/lib/duel/wordPlay/stamps";
import { runNucleus } from "@/lib/duel/wordPlay/nucleus";
import { roundMaxFor } from "@/lib/duel/roundMax";
import { WordsmithRing } from "@/components/puzzles/WordsmithRing";
import { WordsmithPuzzle } from "@/components/puzzles/WordsmithPuzzle";
import { wordsmithPoints, type WordsmithPuzzleData } from "@/lib/duel/types";
import { WORDSMITH_TIME_MS } from "@/lib/duel/types";
import { WORDSMITH_V3_PANGRAM_BONUS } from "@/lib/duel/scoring";

import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import { NUCLEUS_FINISH_MS, bankedStuck, chargeLine, NucleusOrbit, SpecimenSlide } from "./looks/nucleus";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import type { PuzzleData } from "@/lib/duel/types";
import { count, type Achieved } from "@/lib/finish/achieved";
import { WORDSMITH_REV_EVERYDAY } from "@/lib/duel/wordOverhaul";
import { WordDropList } from "@/components/puzzles/WordDropList";
import { RevealChips, RevealHeadline, RevealLabel, RevealNumbers, TileRow, type RevealChip, dropEndsMs, stageCell } from "@/components/puzzles/WordReveal";

/** Fixed intro example — never randomised. Centre letter is index 4. */
const EXAMPLE_TILES = ["C", "A", "R", "E", "P", "N", "T", "E", "R"];
const EXAMPLE_WORDS = ["CARPENTER", "PARENT", "CARPET", "REPENT"];

function IntroExample() {
  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-sm text-muted-foreground">
        Tap the round tiles to make words – the glowing centre letter must be in every word.
      </p>
      <div className="flex items-center gap-4 pr-3">
        {wordPlayDealt("wordsmith") ? (
          <div className="nu-plate w-[176px] shrink-0" data-look-sky="nucleus">
            <div><NucleusOrbit letters={EXAMPLE_TILES} charges={EXAMPLE_TILES.map(() => 3)} /></div>
          </div>
        ) : (
          <div className="wordsmith-ring-example w-[160px] shrink-0">
            <WordsmithRing letters={EXAMPLE_TILES} />
          </div>
        )}
        <ul className="flex flex-col gap-1">
          {EXAMPLE_WORDS.map((word) => (
            <li key={word} className="flex items-center gap-3 font-mono text-xs uppercase tracking-widest">
              <span>{word}</span>
              <span className="text-primary">{wordsmithPoints(word)}</span>
            </li>
          ))}
        </ul>
      </div>
      <p className="text-xs text-muted-foreground">{wordPlayDealt("wordsmith") ? "Reach the target. Each outer letter has 3 uses; the word that uses every tile is free and refills them." : <>No plurals. Longer words score more: 9+ letters is 15 word points. More word points, higher score; the word that uses every tile adds a {WORDSMITH_V3_PANGRAM_BONUS}-point bonus, {roundMaxFor("wordsmith")} only with it. You have 100 seconds.</>}</p>
    </div>
  );
}

function Stage({ puzzle, phaseStartedAt, now, locked, onSubmit, onDraftAnswer, checkWord, stateKey }: PuzzleStageProps) {
  if (puzzle.type !== "wordsmith") return null;
  return (
    <WordsmithPuzzle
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

/** The words in an answer, as both reveals list them. */
function myWords(answer: string | null | undefined): string[] {
  return (answer ?? "")
    .split(",")
    .map((word) => word.trim().toUpperCase())
    .filter((word) => word.length > 0);
}

/** Stage 12's shared finish: the words made ("14 words"), the reveal's headline; an open game, so no total. */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "wordsmith") return null;
  if (usesWordPlay(puzzle, "wordsmith")) return count(Math.min(runNucleus(puzzle, myWords(answer)).value, puzzle.target ?? 0), puzzle.target ?? null, "points");
  return count(myWords(answer).length, null, "words");
}

/**
 * The Word overhaul's reveal (wordsmithRev 5+): the every-tile word drawn large in gold tiles, your words as chips (the
 * longest gold, obscure ones marked bonus), the best words you missed, and the numbers the score is made of: word
 * points, the board's everyday words you found and the every-tile word.
 */
function RevealOverhaul({ puzzle, myAnswer, myExtra }: PuzzleRevealProps) {
  if (puzzle.type !== "wordsmith") return null;
  const mine = myWords(myAnswer);
  const everyday = new Set((puzzle.words ?? []).map((entry) => entry.word));
  const pangram = puzzle.source ?? (puzzle.words ?? []).find((entry) => entry.word.length === puzzle.letters.length)?.word ?? "";
  const pangramFound = mine.some((w) => w.length >= puzzle.letters.length);
  const points = typeof myExtra?.["points"] === "number" ? (myExtra["points"] as number) : mine.reduce((sum, w) => sum + wordsmithPoints(w), 0);
  const counted = mine.filter((w) => everyday.has(w)).length;
  // wordsmithRev 8 (wordPlay/nucleus.ts): the value against the target and the outer uses against par.
  const run = usesWordPlay(puzzle, "wordsmith") ? runNucleus(puzzle, mine) : null;
  const paid = new Map(run?.words.map((w) => [w.word, w.points]));
  const longest = mine.reduce((best, w) => (w.length > best.length ? w : best), "");
  const yours: RevealChip[] = [...mine]
    .sort((a, b) => b.length - a.length || a.localeCompare(b))
    .map((w) => ({ text: w, sub: paid.get(w) ?? wordsmithPoints(w), kind: w === longest && mine.length > 1 ? "longest" : everyday.has(w) ? "found" : "bonus" }));
  const missed = (puzzle.words ?? [])
    .filter((entry) => !mine.includes(entry.word))
    .sort((a, b) => b.word.length - a.word.length || b.points - a.points)
    // Four, so the orbit keeps its size (30 Dec 2026; eight squeezed it to a third of the stage).
    .slice(0, run ? 4 : 8);
  // G2 (21 Nov 2026): the tile from the stage's width (was a fixed 330 px budget).
  const size = stageCell(Math.max(1, pangram.length), (Math.max(1, pangram.length) - 1) * 4, 44);
  return (
    <div data-word-reveal="wordsmith" data-wr-version="overhaul" className="wr">
      <RevealHeadline>{mine.length} {mine.length === 1 ? "word" : "words"}</RevealHeadline>
      <RevealNumbers
        countAfterMs={dropEndsMs(yours.length)}
        items={run ? [
          { id: "points", label: "Points", value: `${run.value}/${puzzle.target ?? 0}`, tone: run.reached ? "gold" : undefined },
          { id: "uses", label: "Uses / par", value: `${run.uses}/${puzzle.usesPar ?? 0}`, tone: run.reached && run.uses <= (puzzle.usesPar ?? 0) ? "gold" : undefined },
          { id: "pangram", label: "Every-tile word", value: pangramFound ? "Found" : "Missed", tone: pangramFound ? "gold" : undefined },
        ] : [
          { id: "points", label: "Word points", value: points, tone: "gold" },
          { id: "counted", label: "Board words found", value: `${counted}/${puzzle.wordCount ?? everyday.size}` },
          { id: "pangram", label: "Every-tile word", value: pangramFound ? "Found" : "Missed", tone: pangramFound ? "gold" : undefined },
        ]}
      />
      <div data-wr-board="wordsmith" className="flex flex-col items-center gap-1">
        {run ? null : <RevealLabel>The board</RevealLabel>}
        {run ? (
          // The orbit as the round left it: what each letter still held.
          <div className="nu-plate shrink-0" style={{ width: 240 }} data-look-sky="nucleus">
            <div><NucleusOrbit letters={puzzle.letters} charges={run.state.charges} /></div>
          </div>
        ) : (
          <div className="wordsmith-ring-example w-[132px] shrink-0">
            <WordsmithRing letters={puzzle.letters} />
          </div>
        )}
      </div>
      {pangram ? (
        <div className="flex flex-col items-center gap-1">
          <RevealLabel>The every-tile word</RevealLabel>
          <TileRow id="pangram" letters={[...pangram]} tones={[...pangram].map(() => (pangramFound ? "gold" : "black"))} size={size} />
        </div>
      ) : null}
      {yours.length > 0 ? (
        <div className="flex w-full flex-col items-center gap-1.5">
          <RevealLabel>Your words</RevealLabel>
          <RevealChips id="yours" items={yours} drop />
        </div>
      ) : null}
      {missed.length > 0 ? (
        <div className="flex w-full flex-col items-center gap-1.5">
          <RevealLabel>Best words you missed</RevealLabel>
          <RevealChips id="missed" items={missed.map((entry) => ({ text: entry.word, sub: entry.points, kind: "missed" as const }))} />
        </div>
      ) : null}
    </div>
  );
}

function Reveal(props: PuzzleRevealProps) {
  if (props.puzzle.type === "wordsmith" && (props.puzzle.wordsmithRev ?? 0) >= WORDSMITH_REV_EVERYDAY) return <RevealOverhaul {...props} />;
  return <RevealOlder {...props} />;
}

function RevealOlder({ puzzle, myAnswer, myExtra }: PuzzleRevealProps) {
  if (puzzle.type !== "wordsmith") return null;
  const mine = myWords(myAnswer);
  const missed = (puzzle.words ?? [])
    .filter((entry) => !mine.includes(entry.word))
    .sort((a, b) => b.word.length - a.word.length || b.points - a.points)
    .slice(0, 5);
  const everyday = (puzzle.wordsmithRev ?? 0) >= WORDSMITH_REV_EVERYDAY && puzzle.words ? new Set(puzzle.words.map((entry) => entry.word)) : null;
  const pangram = puzzle.source ?? (puzzle.words ?? []).find((entry) => entry.word.length === puzzle.letters.length)?.word;

  // Sized so all 25-odd words of a board fit on one 375×667 screen: the ring sits
  // beside the counts, and both lists run in compact columns (14 px text).
  return (
    <div data-word-reveal="wordsmith" className="flex w-full flex-col items-center gap-3">
      <div className="flex items-center gap-4">
        <div className="wordsmith-ring-example w-[112px] shrink-0">
          <WordsmithRing letters={puzzle.letters} />
        </div>
        <div className="flex flex-col gap-1 text-sm">
          <p className="text-base font-semibold text-foreground">{mine.length} {mine.length === 1 ? "word" : "words"}</p>
          {pangram && (
            <p className="text-muted-foreground">
              {puzzle.letters.length}-letter word:
              <br />
              <span className="text-primary">{pangram}</span>
              {/* wordsmithRev 3: the stored pangram bonus (never computed here). */}
              {typeof myExtra?.["pangramBonus"] === "number" && myExtra["pangramBonus"] > 0 ? (
                <span className="text-primary"> +{myExtra["pangramBonus"]}</span>
              ) : null}
            </p>
          )}
        </div>
      </div>

      {mine.length > 0 && (
        <WordDropList
          className="word-reveal-list w-full"
          words={mine.map((word) => ({
            word,
            points: wordsmithPoints(word),
            // wordsmithRev 5: a word off the board's everyday list was a bonus word.
            bonus: everyday ? !everyday.has(word) : false,
          }))}
        />
      )}

      {missed.length > 0 && (
        <div className="flex w-full flex-col items-center gap-1">
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">You missed</p>
          <ul className="word-reveal-list word-reveal-missed w-full">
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
 * Wordsmith is generated, checked and scored entirely on the server (the
 * dictionary never reaches a device), so the client definition only renders.
 */
export const wordsmithPuzzle: PuzzleDefinition = {
  key: "wordsmith",
  name: gameDisplayName("wordsmith"),
  category: "word",
  timeLimitMs: WORDSMITH_TIME_MS,
  generate: () => ({ type: "wordsmith", letters: [] }) satisfies WordsmithPuzzleData,
  check: () => false,
  revealHeading: "Your words",
  IntroExample,
  Stage,
  Reveal,
  achieved,
  // The word value at its target is the win (the stored verdict); a banked run with nothing left to make is "stuck".
  roundEnd: puzzleRoundEnd({
    finishMs: NUCLEUS_FINISH_MS,
    Box: SpecimenSlide,
    boxParts: ["Finish", "Progress", "Speed", "Letters"],
    line: chargeLine,
    outcome: (end) => (end.correct === null ? null : end.correct ? { result: "win" } : { result: "loss", cause: end.by === "submit" && end.answer === bankedStuck.answer ? "stuck" : "clock" }),
  }),
};
