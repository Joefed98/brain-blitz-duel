import { puzzleLevel } from "@/lib/levels/levels";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useEffect, useRef, useState } from "react";

import { useGridPointer } from "@/components/puzzles/GridDrag";
import { devDiagnosticsOn } from "@/lib/arcade/diagnostics";
import { useStageState } from "@/lib/duel/stageState";
import { WORDSEARCH_TIME_MS, type WordSearchPlacement, type WordSearchPuzzleData } from "@/lib/duel/types";
import { encodeLookout, LOOKOUT_SPACE, lookoutDrags, messageWorth, replayLookout } from "@/lib/duel/wordPlay/lookout";
import { encodeLookoutClues, LOOKOUT_CLUE, replayLookoutClues, usesLookoutClues, type LitLetter, type LookoutCheck, type LookoutClue } from "@/lib/duel/wordPlay/lookoutClues";
import { usesWordPlay } from "@/lib/duel/wordPlay/stamps";
import { LOOKOUT_HINT, wsChipSlots, wsDecode, wsEncode, wsGrade, wsHasBonus, wsRowsOf, wsSnapLine, wsSplitBonus, WS_SIZE, WS_WORDS } from "@/lib/duel/wordSearch";
import { fx } from "@/lib/fx";
import { rightMoveFlash } from "@/lib/fx/gameToolkit";
import { goldPulse, playFinish, useWordFinish, wordCue, type FinishStep } from "@/components/puzzles/wordFinish";
import { effectCue, stagger, stepCue, wordFx } from "@/components/puzzles/wordFx";
import { useRoundEnd, useRoundEndRevealed } from "@/lib/roundEnd/moment";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import { lookFinish } from "./looks/kit";
import { LookoutBoard, LookoutLook, RouteChart, routeLine } from "./looks/lookout";

/** Stage 2 effects: a found word's chime, pitched by its length (4 letters to 9+). */
const FOUND_CUES = ["wordsearch.found4", "wordsearch.found5", "wordsearch.found6", "wordsearch.found7", "wordsearch.found8", "wordsearch.found9"] as const;

/** Inks a loop in: its stroke drawn along its length (an SVG path's own dash; display only; Reduce Motion: there at once). */
function inkLoop(path: Element | null | undefined, delay = 0): void {
  if (!(path instanceof SVGPathElement) || typeof path.getTotalLength !== "function" || prefersReducedMotion()) return;
  const length = path.getTotalLength();
  path.animate([{ strokeDasharray: `${length}`, strokeDashoffset: `${length}` }, { strokeDasharray: `${length}`, strokeDashoffset: "0" }], { duration: 360, delay, easing: "ease-out" });
}

import { useGoalProgress } from "@/components/duel/GameFrame";
import "@/polish-word/word-look.css";
import "@/polish-word/lookout.css";
import { Button } from "@/components/ui/button";
import { overhaulReveal, usesWordOverhaul } from "@/lib/duel/wordOverhaul";
import { RevealChips, RevealNumbers, type RevealChip, dropEndsMs, stageWidth } from "@/components/puzzles/WordReveal";
import { useFrameFigure, usePuzzleFrameOn } from "@/components/frame/PuzzleFrame";
import { frameFinishes, useWordBoardFinish } from "@/components/puzzles/wordBoardFinish";
import { prefersReducedMotion } from "@/lib/motion";
import { LOOKOUT_REV_LINE, lookoutLineCells, lookoutLineWords } from "@/lib/duel/wordRedesign";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import type { PuzzleData } from "@/lib/duel/types";
import { count, type Achieved } from "@/lib/finish/achieved";

export function Grid({
  grid,
  size,
  rows = size,
  gold,
  live,
  bad,
  missedPath,
  bonusHint,
  pointer,
  small = false,
  foundPaths = [],
  missedPaths = [],
  lineCells,
  lineBonus,
}: {
  /**
   * The Word redesign (wordSearchRev 7): once every listed word is found, the squares no word used light up (they spell
   * the line under the board), the bonus word's squares gold, and the squares already used step back.
   */
  lineCells?: ReadonlySet<number> | null;
  lineBonus?: ReadonlySet<number> | null;
  /** The overhaul's reveal: loops round the words not found (red). */
  missedPaths?: readonly (readonly number[])[];
  grid: string;
  size: number;
  /** A taller level board's rows (the Word overhaul's levels, 15 Nov 2026); absent: a square board, drawn as before. */
  rows?: number;
  gold: ReadonlySet<number>;
  live?: ReadonlySet<number>;
  bad?: ReadonlySet<number>;
  /** Reveal: cells along every word the player did not find. */
  missedPath?: ReadonlySet<number>;
  /** Reveal (wordSearchRev 3): the bonus word's cells when the player missed it (a gold outline, not a miss). */
  bonusHint?: ReadonlySet<number>;
  pointer?: ReturnType<typeof useGridPointer>;
  small?: boolean;
  foundPaths?: readonly (readonly number[])[];
}) {
  return (
    <div
      ref={pointer?.ref}
      {...(pointer ? pointer.handlers : {})}
      data-play-area
      className="relative grid h-full w-full select-none"
      style={{ ...(pointer?.handlers.style ?? {}), gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`, gap: small ? 1 : 2 }}
    >
      {Array.from({ length: size * rows }, (_, cell) => {
        const missedOnly = (missedPath?.has(cell) ?? false) && !gold.has(cell);
        // Unfound reveal path: red letters on a faint red fill; crossings with found words stay gold.
        const fill = bad?.has(cell)
          ? "bg-destructive text-destructive-foreground"
          : live?.has(cell)
            ? "bg-primary/40 text-foreground"
            : gold.has(cell)
              ? "bg-primary text-primary-foreground"
              : missedOnly
                ? "bg-destructive/15 text-destructive"
                : "bg-card text-foreground";
        const missedOutline = missedPath?.has(cell) ? "ring-2 ring-inset ring-destructive" : bonusHint?.has(cell) && !gold.has(cell) ? "ring-2 ring-inset ring-primary/70" : "";
        return (
          <div
            key={cell}
            data-ws-cell={cell}
            data-bw-live={live?.has(cell) && !bad?.has(cell) ? "" : undefined}
            data-wa="tile-sm"
            // Joe (15 Nov 2026): a found word keeps its glazed tiles and is circled by the gold capsule loop, like a pen
            // ring round it (concept A); its tiles are no longer filled gold.
            data-ws-line-cell={lineCells ? (lineBonus?.has(cell) ? "bonus" : lineCells.has(cell) ? "line" : "used") : undefined}
            data-wa-tone={bad?.has(cell) ? "red" : live?.has(cell) ? "sapphire" : lineBonus?.has(cell) ? "gold" : lineCells?.has(cell) ? "sapphire" : lineCells ? "dim" : gold.has(cell) ? "black" : missedOnly ? "dim" : "black"}
            data-ws-found={gold.has(cell) && !bad?.has(cell) && !live?.has(cell) ? "" : undefined}
            className={`word-letter-tile flex aspect-square items-center justify-center rounded-sm font-mono font-bold ${fill} ${missedOutline}`}
            style={{ fontSize: small ? "max(11px, 5.6cqw)" : rows === size ? `clamp(16px, calc(min(100cqw, 100cqh) * ${(0.6 / size).toFixed(4)}), 28px)` : `clamp(16px, calc(min(100cqw / ${size}, 100cqh / ${rows}) * 0.6), 28px)` }}
          >
            {grid[cell]}
          </div>
        );
      })}
      <svg preserveAspectRatio="none" viewBox={`0 0 ${size} ${rows}`} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
        {foundPaths.map((path, i) => {
          const a = path[0], b = path.at(-1);
          if (a === undefined || b === undefined) return null;
          // The Word overhaul: a found word is circled by a gold capsule loop (the letters stay readable inside it).
          return <path key={i} data-ws-line="" className="lookout-loop" d={capsule(a % size + 0.5, Math.floor(a / size) + 0.5, b % size + 0.5, Math.floor(b / size) + 0.5, 0.42)} />;
        })}
        {missedPaths.map((path, i) => {
          const a = path[0], b = path.at(-1);
          if (a === undefined || b === undefined) return null;
          return <path key={`m${i}`} data-ws-missed-line="" className="lookout-loop lookout-loop-missed" d={capsule(a % size + 0.5, Math.floor(a / size) + 0.5, b % size + 0.5, Math.floor(b / size) + 0.5, 0.42)} />;
        })}
      </svg>
    </div>
  );
}

/** A capsule round the segment (x1, y1)–(x2, y2), radius r, as an SVG path (Lookout's found-word loop). */
export function capsule(x1: number, y1: number, x2: number, y2: number, r: number): string {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const nx = (-(y2 - y1) / len) * r;
  const ny = ((x2 - x1) / len) * r;
  const f = (v: number) => Number(v.toFixed(3));
  return `M${f(x1 + nx)} ${f(y1 + ny)}L${f(x2 + nx)} ${f(y2 + ny)}A${r} ${r} 0 0 0 ${f(x2 - nx)} ${f(y2 - ny)}L${f(x1 - nx)} ${f(y1 - ny)}A${r} ${r} 0 0 0 ${f(x1 + nx)} ${f(y1 + ny)}Z`;
}

/** Fixed 5×5 example: LION found on a diagonal, read backwards. */
const EXAMPLE_GRID = "NTEKARNSIGBMOUPWELIDCAHYL";
const EXAMPLE_CELLS = [24, 18, 12, 6];

function IntroExample() {
  return (
    <div className="flex flex-col items-center gap-2">
      <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
        Animals · <span className="text-primary">1</span> / 6
      </p>
      <div className="lk-plate" data-look-sky="lookout" style={{ width: 166 }}>
        <LookoutBoard grid={EXAMPLE_GRID} size={5} rows={5} found={[EXAMPLE_CELLS]} />
      </div>
      <p className="max-w-[260px] text-center text-xs text-muted-foreground">
        LION, found diagonally and backwards. On Easy, words run only across and down.
      </p>
    </div>
  );
}

/** The one sound a Lookout drag's verdict plays (game review fix, 15 Nov 2026): none for a word already found. */
export function wordSearchVerdictSound(verdict: { valid: boolean; reason?: string }): "correct" | "wrong" | null {
  if (verdict.valid) return "correct";
  return verdict.reason === "Already found" ? null : "wrong";
}

/** Rev 9: each Check with the drags made before it. */
const cluedChecks = (checks: readonly number[][], after: readonly number[]): LookoutCheck[] => checks.map((gaps, i) => ({ after: after[i] ?? 0, gaps }));

/** Rev 9: the message's letters in order, a blank (null) for each still dark. */
function cluedLetters(count: number, lit: readonly LitLetter[]): (string | null)[] {
  const out: (string | null)[] = Array.from({ length: count }, () => null);
  for (const l of lit) if (l.at < count) out[l.at] = l.ch;
  return out;
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer, checkWord, stateKey }: PuzzleStageProps) {
  const lockedNow = useRef(locked);
  lockedNow.current = locked;
  useEffect(() => {
    lockedNow.current = locked;
    return () => { lockedNow.current = true; };
  }, [locked]);
  const data: WordSearchPuzzleData | null = puzzle.type === "wordsearch" ? puzzle : null;
  const key = stateKey ?? "wordsearch";
  const [selections, setSelections] = useStageState<number[][]>(key, "wsSelections", () => []);
  const [found, setFound] = useStageState<WordSearchPlacement[]>(key, "wsFound", () => []);
  // wordSearchRev 3: the hidden bonus word, once the server confirmed a drag on it (display only; the server grades).
  const [bonus, setBonus] = useStageState<WordSearchPlacement | null>(key, "wsBonus", () => null);
  const bonusChip = useRef<HTMLSpanElement | null>(null);
  const [line, setLine] = useState<number[]>([]);
  const [bad, setBad] = useState<number[]>([]);
  const start = useRef<number | null>(null);
  const current = useRef<number[]>([]);
  const submitted = useRef(false);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const size = data?.size ?? WS_SIZE;
  // A taller level board (the Word overhaul's levels): `size` columns, `rows` rows; Normal's board is square.
  const rows = data ? wsRowsOf(data) : size;
  const total = data?.wordCount ?? WS_WORDS;
  // wordSearchRev 8 (the Word gameplay build): no bonus word; the leftover letters are a message to space, then Check.
  const play = usesWordPlay(data, "wordsearch");
  const [gaps, setGaps] = useStageState<number[]>(key, "wsGaps", () => []);
  const [checks, setChecks] = useStageState<number[][]>(key, "wsChecks", () => []);
  // wordSearchRev 9: the message runs beside the search. How many drags came before each Check, the letters lit so far
  // and the spaces the found words have set (the server's, one verdict at a time).
  const clued = usesLookoutClues(data);
  const [after, setAfter] = useStageState<number[]>(key, "wsAfter", () => []);
  const [lit, setLit] = useStageState<LitLetter[]>(key, "wsLit", () => []);
  const [fixed, setFixed] = useStageState<number[]>(key, "wsFixed", () => []);
  const [earned, setEarned] = useStageState<number>(key, "wsEarned", () => 0);
  const [checking, setChecking] = useState(false);
  const [notYet, setNotYet] = useState(false);
  // The look (Dec 2026, display only): the gap last touched, and whether the message has been read right.
  const [cursor, setCursor] = useStageState<number | null>(key, "wsCursor", () => null);
  const [read, setRead] = useStageState<boolean>(key, "wsRead", () => false);
  const fin = lookFinish(useRoundEnd("wordsearch"));
  // Where the words lie, for the loss finish: Practice, the Daily and a challenge only (null in every room, moment.ts).
  const answers = useRoundEndRevealed("wordsearch")?.placements;
  const encoded = clued ? encodeLookoutClues(selections, cluedChecks(checks, after)) : play ? encodeLookout(selections, checks) : wsEncode(selections);

  useEffect(() => {
    onDraftAnswer?.(encoded);
  }, [encoded, onDraftAnswer]);

  // wordSearchRev 6 (the Word overhaul): finding the last listed word no longer ends the round; the bonus can still
  // be found, and Done ends it (or the clock). With the bonus found too there is nothing left, so it ends at once.
  const runsOn = play || (usesWordOverhaul(data, "wordsearch") && !!data && wsHasBonus(data));
  const allFound = found.length >= total;
  const finish = () => {
    if (submitted.current || locked) return;
    submitted.current = true;
    onSubmit(encoded);
  };
  useEffect(() => {
    if (submitted.current || locked || !allFound) return;
    // Rev 9: a message already read leaves nothing to do once the last word is found.
    if (clued && read) return finish();
    if (runsOn && !bonus) return;
    finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [found.length, locked, bonus, read]);

  const done = locked || submitted.current || (allFound && !runsOn);
  // Batch W (display only): the found count moves to the frame's goal line in a live round; intros keep theirs.
  // The redesign: words found as the frame's one big figure; the goal line then keeps only its bar (no number twice).
  // The figure row (Joe's Word gallery, round 3): words found of the six at the left, the category as a pill on the right.
  const frameOn = usePuzzleFrameOn();
  // Rev 8's look says it on the board: the category is its own title, so the slot stays empty.
  useFrameFigure(data && !play ? { layout: "row", value: found.length, of: total, unit: "words", side: [{ value: data.category }] } : null);
  const inFrame = useGoalProgress({ done: found.length, total, text: frameOn && !play ? "" : `${found.length} of ${total} found` });
  const check = useRef(checkWord);
  check.current = checkWord;
  const takeClue = (clue: LookoutClue) => {
    setEarned((n) => Math.max(n, clue.found));
    setLit((l) => (clue.letters.length > l.length ? clue.letters : l));
    setFixed((g) => (clue.gaps.length > g.length ? clue.gaps : g));
  };
  const pointer = useGridPointer({
    cols: size,
    rows,
    onCell: done
      ? undefined
      : (cell) => {
          if (start.current === null) start.current = cell;
          const next = wsSnapLine(start.current, cell, size, rows);
          if (next.join(".") !== current.current.join(".")) {
            // Stage 2: the marker squeaks as the loop grows (one short squeak a letter).
            if (next.length > current.current.length && next.length > 1) effectCue("wordsearch.drag");
            current.current = next;
            setLine(next);
          }
        },
    onRelease: () => {
      const path = current.current;
      start.current = null;
      current.current = [];
      setLine([]);
      if (submitted.current || lockedNow.current || path.length < 2 || !checkWord) return;
      setSelections((s) => [...s, path]);
      const already = [...found.map((f) => f.word), ...(bonus ? [bonus.word] : [])];
      void checkWord("", already, path).then((verdict) => {
        if (submitted.current || lockedNow.current) return;
        // Game review fix (15 Nov 2026): the checks are silent in FeedbackStage (silentWordChecks), so each drag plays
        // exactly one sound here: one `correct` for a word or the bonus (was two for the bonus), one `wrong` for a
        // drag that is not a word, and nothing for re-dragging a word already found (was `wrong`).
        const sound = wordSearchVerdictSound(verdict);
        if (sound === "correct" && !lockedNow.current) fx.onCorrect();
        else if (sound === "wrong" && !lockedNow.current) fx.onWrong();
        if (verdict.valid && (verdict as { bonus?: boolean }).bonus) {
          setBonus((b) => b ?? { word: verdict.word, cells: path });
          rightMoveFlash(bonusChip.current);
          // Stage 2: the bonus has its own sparkle and brighter chime.
          if (!lockedNow.current) wordFx("combo", bonusChip.current, "wordsearch.bonus", { count: 2, silent: true });
          inkNext.current = true;
        } else if (verdict.valid) {
          if (verdict.clue) takeClue(verdict.clue);
          setFound((f) => (f.some((x) => x.word === verdict.word) ? f : [...f, { word: verdict.word, cells: path }]));
          // Stage 2: the loop inks in, the chip ticks with a pen stroke; the chime is pitched by the word's length.
          if (!lockedNow.current) effectCue(stepCue(FOUND_CUES, verdict.word.length - 4));
          inkNext.current = true;
        } else if (verdict.reason === "Already found") {
          // Stage 2: re-dragging a found word is a gentle bump on its chip, never an error.
          if (!lockedNow.current) wordFx("nearMiss", stageRef.current?.querySelector('[data-ws-chip="found"]'), "wordsearch.already", { noHaptic: true, silent: true });
        } else if (verdict.reason !== "Already found") {
          setBad(path);
          setTimeout(() => setBad([]), 350);
        }
      });
    },
  });

  // Stage 2: the newest loop inks in and its chip ticks (after the found word or the bonus lands on screen).
  const inkNext = useRef(false);
  const loopCount = found.length + (bonus ? 1 : 0);
  useEffect(() => {
    if (!inkNext.current) return;
    inkNext.current = false;
    const lines = stageRef.current?.querySelectorAll("[data-ws-line]");
    inkLoop(lines?.[lines.length - 1]);
    const chips = stageRef.current?.querySelectorAll('[data-ws-chip="found"]');
    wordFx("drop", chips?.[found.length - 1], null, { silent: true });
  }, [loopCount, found.length]);

  // All six found: every found word glows in the grid together (display only).
  useWordFinish(total > 0 && found.length >= total, () => {
    // The redesign (14 Dec 2026): on the puzzle frame the line lighting and the board's own finish play instead.
    if (frameFinishes()) return;
    wordCue("wordsearch.finish");
    // Stage 2: the last word redraws every loop in order.
    effectCue("wordsearch.redraw");
    const lines = stageRef.current?.querySelectorAll("[data-ws-line]") ?? [];
    stagger(lines.length, 90, (i) => inkLoop(lines[i]));
    const root = stageRef.current;
    const cells = new Set(found.flatMap((f) => f.cells));
    const steps: FinishStep[] = [...cells].map((cell) => ({
      el: root?.querySelector(`[data-ws-cell="${cell}"]`),
      keyframes: goldPulse(1.06),
      delay: 0,
      duration: 900,
    }));
    root?.querySelectorAll("[data-ws-line]").forEach((line) =>
      steps.push({
        el: line,
        keyframes: [{ opacity: 0.7 }, { opacity: 1, strokeWidth: 0.14, offset: 0.4 }, { opacity: 0.7 }],
        delay: 0,
        duration: 900,
      }),
    );
    return playFinish(steps);
  });

  // Rev 9: two words sent close together can be answered out of step (each verdict counts the words found when it was
  // sent), so a phone that knows more words than its clues stand for asks for the rest.
  const behind = clued && !read && !allFound && !done && found.length > earned;
  const foundPaths = wsEncode(found.map((f) => f.cells));
  useEffect(() => {
    if (!behind) return;
    const timer = window.setTimeout(() => {
      void check.current?.(LOOKOUT_CLUE, foundPaths.split(","))
        .then((v) => { if (v.clue && !submitted.current && !lockedNow.current) takeClue(v.clue); })
        .catch(() => undefined);
    }, 350);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [behind, foundPaths]);

  // The Word redesign (wordSearchRev 7): once every listed word is found, the squares no word used spell the line.
  const [hint, setHint] = useStageState<WordSearchPuzzleData["line"]>(key, "wsHint", () => data?.line);
  const needsHint = !play && (data?.wordSearchRev ?? 0) >= LOOKOUT_REV_LINE && allFound && !bonus && !hint && !done;
  const proof = wsEncode(found.map((f) => f.cells));
  useEffect(() => {
    if (!needsHint || !check.current) return;
    let cancelled = false;
    let retry: number | undefined;
    const request = async (attempt: number) => {
      const result = await check.current?.(LOOKOUT_HINT, proof.split(",")).catch(() => null);
      if (cancelled || submitted.current || lockedNow.current) return;
      if (result?.valid && result.line) setHint(result.line);
      else if (attempt < 2) retry = window.setTimeout(() => void request(attempt + 1), 800);
    };
    void request(0);
    return () => { cancelled = true; window.clearTimeout(retry); };
  }, [needsHint, proof, setHint]);
  const lineOn = !!hint && allFound;
  const cellsOfLine = lineOn && data ? lookoutLineCells(size * rows, found.map((f) => f.cells)) : [];
  const lineWords = lineOn && data && hint ? lookoutLineWords(data.grid, cellsOfLine, hint.lengths) : [];
  const bonusCellsOfLine = (() => {
    if (!lineOn || !hint) return [] as number[];
    const at = hint.lengths.slice(0, hint.bonusAt).reduce((a, b) => a + b, 0);
    return cellsOfLine.slice(at, at + (hint.lengths[hint.bonusAt] ?? 0));
  })();
  // The line lights square by square in reading order (no movement under reduced motion), with its own cue.
  const litOnce = useRef(false);
  useEffect(() => {
    if (!lineOn || litOnce.current) return;
    litOnce.current = true;
    effectCue("wordsearch.lineon");
    if (prefersReducedMotion()) return;
    const step = Math.min(30, Math.floor(1200 / Math.max(1, cellsOfLine.length)));
    cellsOfLine.forEach((cell, i) => {
      const el = stageRef.current?.querySelector(`[data-ws-cell="${cell}"]`);
      (el as HTMLElement | null)?.animate?.([{ filter: "brightness(0.5)", transform: "scale(0.92)" }, { filter: "brightness(1.35)", transform: "scale(1.06)", offset: 0.5 }, { filter: "none", transform: "scale(1)" }], { delay: i * step, duration: 320, easing: "cubic-bezier(.2,.9,.25,1)", fill: "backwards" });
    });
    window.setTimeout(() => wordFx("combo", stageRef.current?.querySelector("[data-ws-line-text]"), "wordsearch.linebonus", { count: 1, silent: true }), cellsOfLine.length * step + 200);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lineOn]);
  // The board's own finishes: a win lights the found words (then the bonus) one by one; at the buzzer the words still to
  // find are marked on their chips (where they are stays private until the reveal). Display only.
  const cellEl = (cell: number) => stageRef.current?.querySelector(`[data-ws-cell="${cell}"]`) ?? null;
  useWordBoardFinish({
    win: () => [...found.map((f) => f.cells.map(cellEl)), ...(bonus ? [bonus.cells.map(cellEl)] : [])],
    loss: () => [...(stageRef.current?.querySelectorAll('[data-ws-chip="open"]') ?? [])].map((el) => [el]),
  });

  if (!data) return null;
  const hasBonus = !play && wsHasBonus(data);
  // Rev 8: the leftover squares light once every listed word is found, and their letters are the message.
  const leftover = play && allFound ? lookoutLineCells(size * rows, found.map((f) => f.cells)) : [];
  const letters = leftover.map((cell) => data.grid[cell]).join("");
  const worth = messageWorth(checks.length);
  const spaces = clued ? [...new Set([...gaps, ...fixed])] : gaps;
  const checkMessage = () => {
    if (done || checking || !checkWord) return;
    const tried = [...spaces].sort((a, b) => a - b);
    if (checks.some((c) => c.join(".") === tried.join("."))) return setNotYet(true);
    setChecking(true);
    if (clued) return void checkClued(tried, checkWord);
    void checkWord(LOOKOUT_SPACE, found.map((f) => wsEncode([f.cells])), tried)
      .then((verdict) => {
        if (submitted.current || lockedNow.current) return;
        // The server's own refusals (a lost connection, too many checks) are never a wrong Check.
        if (!verdict.valid && verdict.reason) return;
        const next = [...checks, tried];
        setChecks(next);
        if (verdict.valid) {
          fx.onCorrect();
          setRead(true);
          submitted.current = true;
          onSubmit(encodeLookout(selections, next));
        } else {
          fx.onWrong();
          setNotYet(true);
        }
      })
      .catch(() => undefined)
      .finally(() => setChecking(false));
  };
  /** Rev 9: a Check at any time, sent with every drag so far (the word it uncovers is the replay's own). */
  const checkClued = (tried: number[], ask: NonNullable<typeof checkWord>) => {
    const before = selections.length;
    void ask(LOOKOUT_SPACE, [...new Set(selections.map((cells) => wsEncode([cells])))], tried)
      .then((verdict) => {
        if (submitted.current || lockedNow.current) return;
        // The server's own refusals (a lost connection, too many checks) are never a wrong Check.
        if (!verdict.valid && verdict.reason) return;
        setChecks((c) => [...c, tried]);
        setAfter((a) => [...a, before]);
        if (!verdict.valid) {
          fx.onWrong();
          setNotYet(true);
          return;
        }
        fx.onCorrect();
        setRead(true);
        setGaps(tried);
        if (verdict.clue) takeClue(verdict.clue);
        const more = verdict.clue?.uncovered;
        if (!more) return;
        inkNext.current = true;
        effectCue(stepCue(FOUND_CUES, more.word.length - 4));
        setFound((f) => (f.some((x) => x.word === more.word) ? f : [...f, more]));
      })
      .catch(() => undefined)
      .finally(() => setChecking(false));
  };
  if (play) {
    const foundWords = new Set(found.map((f) => f.word));
    return (
      <LookoutLook
        root={stageRef} category={data.category} grid={data.grid} size={size} rows={rows} square={puzzleLevel(data) === "easy"}
        found={found.map((f) => f.cells)} live={line} bad={bad} pointer={pointer}
        chips={wsChipSlots(data.wordLengths, found.map((f) => f.word))} total={total}
        leftover={clued && !allFound ? lit.map((l) => l.cell) : leftover} letters={clued ? cluedLetters(data.messageLetters ?? 0, allFound ? leftover.map((cell, at) => ({ at, cell, ch: data.grid[cell]! })) : lit) : letters} gaps={spaces} cursor={cursor ?? (clued ? null : 1)} lengths={data.messageLengths} words={data.messageWords}
        {...(clued ? { fixed, always: true, canBank: allFound } : {})}
        onGap={(gap) => {
          setNotYet(false);
          setCursor(gap);
          setGaps((g) => (g.includes(gap) ? g.filter((x) => x !== gap) : [...g, gap]));
        }}
        read={read} missed={answers ? answers.filter((x) => !foundWords.has(x.word)).map((x) => x.cells) : null}
        done={done} checking={checking} notYet={notYet} worth={worth} onCheck={checkMessage} onDone={finish}
        onCancel={() => {
          // GridPointer also releases on cancellation. Discard the interrupted line before that callback.
          start.current = null;
          current.current = [];
          setLine([]);
        }}
        fin={fin}
      />
    );
  }
  const gold = new Set([...found.flatMap((f) => f.cells), ...(bonus?.cells ?? [])]);
  // Stored rounds before rev 1 carry no lengths and keep their blank chips.
  const slots = wsChipSlots(data.wordLengths, found.map((f) => f.word));
  return (
    <div ref={stageRef} onPointerCancelCapture={() => {
      // GridPointer also releases on cancellation. Discard the interrupted line before that callback.
      start.current = null;
      current.current = [];
      setLine([]);
    }} data-polish="wordsearch" data-stage-column="2" data-ws-row={frameOn ? "" : undefined} className="flex min-h-0 flex-1 flex-col items-center gap-2 py-1">
      <div data-ws-title="" className="flex shrink-0 flex-col items-center">
        <p className="font-display text-2xl font-bold leading-tight text-foreground">{data.category}</p>
        {inFrame ? null : (
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            <span className="text-primary">{found.length}</span> / {total} found
          </p>
        )}
      </div>
      <div data-game-arena="board" className="flex min-h-0 w-full flex-1 items-center justify-center" style={{ containerType: "size" }}>
        <div style={{ width: `min(100cqw, calc((100cqh - 26px) * ${size} / ${rows}))`, height: `min(100cqh - 26px, calc(130cqw * ${rows} / ${size}))` }}>
          <Grid grid={data.grid} size={size} {...(rows === size ? {} : { rows })} gold={gold} foundPaths={[...found.map((f) => f.cells), ...(bonus ? [bonus.cells] : [])]} live={new Set(line)} bad={new Set(bad)} pointer={pointer}
            {...(lineOn && !bonus ? { lineCells: new Set(cellsOfLine), lineBonus: new Set(bonusCellsOfLine) } : {})} />
        </div>
      </div>
      {lineOn && !bonus ? (
        // The line the unused squares spell, word by word, the bonus word gold (it still scores only once traced).
        <p
          data-game-controls="clue"
          data-ws-line-text=""
          className="lookout-line shrink-0 text-center"
        >
          {lineWords.map((w, i) => (
            <span key={i} data-ws-line-word={i === hint?.bonusAt ? "bonus" : "word"}>{w}</span>
          ))}
        </p>
      ) : null}
      <div data-game-controls="words" className="lookout-words flex w-full shrink-0 flex-wrap justify-center gap-1.5" aria-label={`${found.length} found, ${Math.max(0, total - found.length)} still to find`}>
        {slots
          ? // Rev 1: one chip per hidden word in a fixed order; an open chip shows only its letter count. (Expert on
            // wordSearchRev 7 deals no lengths, so its chips are the plain ones below.)
            slots.map((slot, i) =>
              slot.word ? (
                <span key={`slot-${i}`} className="lookout-word-chip" data-ws-chip="found">{slot.word}</span>
              ) : (
                <span key={`slot-${i}`} className="lookout-word-placeholder gap-1" data-ws-chip="open" data-ws-length={slot.length} aria-label={`Word still to find, ${slot.length} letters`}>
                  <span aria-hidden="true" className="font-mono text-[11px] leading-none tracking-[0.12em] text-muted-foreground">{"_".repeat(slot.length)}</span>
                  <span aria-hidden="true" className="rounded-sm bg-muted px-1 font-mono text-[11px] font-bold leading-4 text-foreground">{slot.length}</span>
                </span>
              ),
            )
          : <>
              {found.map((entry) => <span key={entry.word} className="lookout-word-chip">{entry.word}</span>)}
              {frameOn && (data.wordSearchRev ?? 0) >= 7
                ? null
                : Array.from({ length: Math.max(0, total - found.length) }, (_, i) => <span key={`empty-${i}`} className="lookout-word-placeholder" aria-label="Word still to find" />)}
            </>}
        {hasBonus ? (
          // Rev 3: the hidden bonus word's chip, drawn from the first paint at a fixed size so nothing moves when it fills.
          <span
            ref={bonusChip}
            className="lookout-bonus-chip"
            data-ws-chip="bonus"
            data-found={bonus ? "" : undefined}
            aria-label={bonus ? `Bonus word found: ${bonus.word}` : "Bonus word: one more theme word is hidden"}
          >
            <span aria-hidden="true" className="lookout-bonus-star">★</span>
            <span aria-hidden="true" className="lookout-bonus-text">{bonus ? bonus.word : "?"}</span>
          </span>
        ) : null}
      </div>
      {runsOn ? (
        <div data-game-controls="actions" className="flex h-11 w-full shrink-0 items-center justify-center gap-3">
          {allFound ? (
            <>
              <span className="text-sm font-semibold text-muted-foreground">
                {bonus
                  ? "Bonus found"
                  : lineOn
                    ? "Bonus unlocked"
                    : `All ${total} found · bonus still hidden`}
              </span>
              <Button type="button" data-ws-done="" data-wa-btn="gold" className="h-11 w-28 font-bold uppercase tracking-widest" disabled={done} onClick={finish}>
                Done
              </Button>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/**
 * The Word overhaul's reveal (wordSearchRev 6+): the grid large, your found words gold in their loops and the words you
 * missed in red loops; every hidden word as a chip (found, missed, the bonus); the numbers the score is made of: words
 * found, the bonus word and wrong drags.
 */
function RevealOverhaul({ puzzle, myAnswer, myExtra }: PuzzleRevealProps) {
  if (puzzle.type !== "wordsearch") return null;
  const placements = puzzle.placements ?? [];
  const play = usesWordPlay(puzzle, "wordsearch");
  const split = wsSplitBonus(puzzle.bonus, wsDecode(lookoutDrags(myAnswer), puzzle.size, wsRowsOf(puzzle)));
  // Rev 9: a word the message uncovered counts as found, so the replay's own list is the one drawn.
  const clued = usesLookoutClues(puzzle) ? replayLookoutClues(puzzle, myAnswer ?? "") : null;
  const verdict = clued ?? wsGrade(placements, split.rest);
  const message = clued ?? (play ? replayLookout(puzzle, myAnswer ?? "") : null);
  const foundSet = new Set(verdict.found);
  const bonusCells = puzzle.bonus?.cells ?? [];
  const gold = new Set([...verdict.found.flatMap((i) => placements[i]?.cells ?? []), ...(split.bonusFound ? bonusCells : [])]);
  const missedPaths = placements.filter((_, i) => !foundSet.has(i)).map((p) => p.cells);
  const wrong = typeof myExtra?.["wrong"] === "number" ? (myExtra["wrong"] as number) : null;
  const chips: RevealChip[] = [
    ...placements.map((p, i): RevealChip => ({ text: p.word, kind: foundSet.has(i) ? "found" : "missed" })),
    ...(puzzle.bonus ? [{ text: `★ ${puzzle.bonus.word}`, kind: split.bonusFound ? ("longest" as const) : ("missed" as const) }] : []),
  ];
  return (
    <div data-word-reveal="wordsearch" data-wr-version="overhaul" data-wr-compact={play ? "" : undefined} data-reveal-whole={play ? "" : undefined} className="wr">
      <RevealNumbers
        countAfterMs={play ? 0 : dropEndsMs(chips.length)}
        items={[
          { id: "found", label: "Words found", value: `${verdict.found.length}/${placements.length}`, tone: verdict.found.length === placements.length ? "gold" : undefined },
          puzzle.bonus ? { id: "bonus", label: "Bonus word", value: split.bonusFound ? "Found" : "Missed", tone: split.bonusFound ? "gold" : undefined } : null,
          message ? { id: "bonus", label: "Message", value: message.spacedRight ? "Read" : "Missed", tone: message.spacedRight ? "gold" : undefined } : null,
          message ? { id: "wrong", label: "Failed Checks", value: message.failed, tone: message.failed > 0 ? "warn" : undefined } : null,
          wrong !== null && !play ? { id: "wrong", label: "Wrong drags", value: wrong, tone: wrong > 0 ? "warn" : undefined } : null,
        ]}
      />
      {/* G2 (21 Nov 2026): the sheet at the stage's width (was min(84vw, 340px)). */}
      <div style={{ width: play ? "min(100%, 420px, 36svh)" : stageWidth(420), containerType: "inline-size" }}>
        {play ? (
          // Rev 8's look (Dec 2026): the board as it was played, the words not found outlined.
          <div className="lk-plate" data-look-sky="lookout">
            <LookoutBoard grid={puzzle.grid} size={puzzle.size} rows={wsRowsOf(puzzle)} found={verdict.found.map((i) => placements[i]?.cells ?? [])} missed={missedPaths}
              leftover={message?.finished ? new Set(lookoutLineCells(puzzle.size * wsRowsOf(puzzle), placements.map((p) => p.cells))) : null} />
          </div>
        ) : (
          <Grid grid={puzzle.grid} size={puzzle.size} {...(wsRowsOf(puzzle) === puzzle.size ? {} : { rows: wsRowsOf(puzzle) })} gold={gold} foundPaths={[...verdict.found.map((i) => placements[i]?.cells ?? []), ...(split.bonusFound ? [bonusCells] : [])]} missedPaths={missedPaths} />
        )}
      </div>
      {message && puzzle.messages?.[0] ? <p data-ws-reveal-message="" className="text-balance text-center text-base font-bold text-primary">{message.spacedRight ? "You read" : "Message"} · {puzzle.messages[0]}</p> : null}
      <RevealChips id="words" items={play ? [...chips].sort((a, b) => Number(b.kind === "missed") - Number(a.kind === "missed")) : chips} drop={!play} />
    </div>
  );
}

/**
 * Stage 12's shared finish: listed words found ("4 of 6 words"), the reveal's own count (the bonus word set aside as the
 * grader does). Without the placements (the public half at the buzzer) no drag can be judged, so it counts the drags.
 */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "wordsearch") return null;
  if (usesLookoutClues(puzzle) && puzzle.placements) return count(replayLookoutClues(puzzle, answer).found.length, puzzle.placements.length, "words");
  const drags = wsDecode(lookoutDrags(answer), puzzle.size, wsRowsOf(puzzle));
  if (!puzzle.placements) return count(new Set(drags.map((cells) => cells.join("."))).size, null, "drags");
  const split = wsSplitBonus(puzzle.bonus, drags);
  return count(wsGrade(puzzle.placements, split.rest).found.length, puzzle.placements.length, "words");
}

function Reveal(props: PuzzleRevealProps) {
  if (overhaulReveal(props.puzzle)) return <RevealOverhaul {...props} />;
  return <RevealOlder {...props} />;
}

function RevealOlder({ timeLimitMs, puzzle, myAnswer, myMsRemaining }: PuzzleRevealProps) {
  const [dev, setDev] = useState(false);
  useEffect(() => setDev(devDiagnosticsOn()), []);
  if (puzzle.type !== "wordsearch") return null;
  const placements = puzzle.placements ?? [];
  // Rev 3: the bonus word's drags are set aside as the grader does.
  const split = wsSplitBonus(puzzle.bonus, wsDecode(myAnswer ?? "", puzzle.size, wsRowsOf(puzzle)));
  const verdict = wsGrade(placements, split.rest);
  const bonusCells = puzzle.bonus?.cells ?? [];
  const foundSet = new Set(verdict.found);
  const gold = new Set([...verdict.found.flatMap((i) => placements[i]?.cells ?? []), ...(split.bonusFound ? bonusCells : [])]);
  const missed = new Set(placements.flatMap((p, i) => (foundSet.has(i) ? [] : p.cells)));
  const all = verdict.found.length === placements.length && placements.length > 0;
  const elapsed = Math.max(0, timeLimitMs - (myMsRemaining ?? 0));
  return (
    <div data-word-reveal="wordsearch" className="flex w-full flex-col items-center gap-2">
      <div style={{ width: "min(100%, 256px)", containerType: "inline-size" }}>
        <Grid grid={puzzle.grid} size={puzzle.size} {...(wsRowsOf(puzzle) === puzzle.size ? {} : { rows: wsRowsOf(puzzle) })} gold={gold} foundPaths={[...verdict.found.map((i) => placements[i]?.cells ?? []), ...(split.bonusFound ? [bonusCells] : [])]} missedPath={missed} bonusHint={new Set(bonusCells)} small />
      </div>
      <div className="flex flex-wrap justify-center gap-x-3 gap-y-0.5 font-mono text-sm uppercase tracking-wider">
        {placements.map((p, i) => (
          <span key={p.word} data-ws-reveal-word={p.word} className={foundSet.has(i) ? "text-primary" : "text-destructive"}>
            {p.word}
            {/* Letter count, as the chips show it during play (every round, stored ones too). */}
            <span className="ml-0.5 align-super text-[10px] opacity-70">{p.word.length}</span>
          </span>
        ))}
        {puzzle.bonus ? (
          <span data-ws-reveal-word={puzzle.bonus.word} data-ws-reveal-bonus={split.bonusFound ? "found" : "missed"} className={split.bonusFound ? "text-primary" : "text-muted-foreground"}>
            ★ {puzzle.bonus.word}
            <span className="ml-0.5 align-super text-[10px] opacity-70">bonus</span>
          </span>
        ) : null}
      </div>
      <p className="font-mono text-base text-primary">
        {all
          ? `6 / 6 · ${(elapsed / 1000).toFixed(1)}s`
          : `${verdict.found.length} / ${placements.length} found`}
      </p>
      {dev && (
        <div className="font-mono text-[10px] text-muted-foreground">
          {placements.map((p) => (
            <div key={p.word}>
              dev · {p.word}: [{p.cells.join(", ")}]
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export const wordSearchPuzzle: PuzzleDefinition = {
  key: "wordsearch",
  name: gameDisplayName("wordsearch"),
  category: "word",
  timeLimitMs: WORDSEARCH_TIME_MS,
  revealMs: 8_000,
  generate: () =>
    ({ type: "wordsearch", size: WS_SIZE, grid: "E".repeat(WS_SIZE * WS_SIZE), category: "Animals", wordCount: WS_WORDS }) satisfies WordSearchPuzzleData,
  check: (answer, puzzle) =>
    puzzle.type === "wordsearch" &&
    (usesLookoutClues(puzzle) ? replayLookoutClues(puzzle, answer).found : wsGrade(puzzle.placements ?? [], wsDecode(lookoutDrags(answer), puzzle.size, wsRowsOf(puzzle))).found).length === (puzzle.placements?.length ?? -1),
  revealHeading: "The hidden words",
  IntroExample,
  Stage,
  Reveal,
  achieved,
  // Every listed word found is the win (the stored verdict); the message is a bonus (outcomes.data.ts).
  roundEnd: puzzleRoundEnd({ finishMs: { win: 3900, loss: 3500 }, Box: RouteChart, boxParts: ["Finish", "Progress", "Speed", "Message"], line: routeLine }),
};
// Game review fix (15 Nov 2026): the stage plays each check's one sound itself (wordSearchVerdictSound).
(Stage as { silentWordChecks?: boolean }).silentWordChecks = true;
