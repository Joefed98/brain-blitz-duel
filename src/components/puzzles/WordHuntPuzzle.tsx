import { LoadingMark } from "@/design/components/LoadingMark";
import { inLongRound } from "@/lib/duel/longRound";
import { FitText } from "@/components/app/FitText";
import { useGameKeys } from "@/lib/desktop";
import { playWrong } from "@/lib/sound";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AcceptedWordChip } from "./AcceptedWordChip";
import { HudPills, type HudPillItem } from "./HudPills";
import { extendWordHuntPath, wordHuntInnerCell } from "./wordInput";

import {
  gridGeometry,
} from "@/components/puzzles/GridDrag";
import { pointsBetween, TAP_SLIP_PX } from "./touch";
import {
  wordHuntCols,
  wordHuntRows,
  wordHuntMinLength,
  WORDHUNT_TIME_MS,
  type WordHuntPuzzleData,
} from "@/lib/duel/types";
import { scoreWordHuntDepth, wordHuntDepth, wordHuntFullAtOf, wordHuntValue } from "@/lib/duel/wordHunt";
import type { CheckWord } from "@/puzzles/types";
import { puzzleReject } from "@/lib/fx/puzzleReject";
import { effectCue, flyFrom, stepCue, wordFx } from "./wordFx";

/** Stage 2 effects: one soft note a letter while tracing, rising up the scale. */
const TRACE_CUES = ["wordhunt.trace1", "wordhunt.trace2", "wordhunt.trace3", "wordhunt.trace4", "wordhunt.trace5", "wordhunt.trace6", "wordhunt.trace7", "wordhunt.trace8", "wordhunt.trace9"] as const;
import { useShownState, useStageState } from "@/lib/duel/stageState";
import { scoreWordHunt, WORDHUNT_MAX_MISSES, WORDHUNT_MISS_MARK, WORDHUNT_REV_MISSES } from "@/lib/duel/scoring";
import { rightMoveFlash } from "@/lib/fx/gameToolkit";
import "@/polish-word/word-look.css";
import "@/polish-word/forage.css";
import { wordHuntFreeMissesOf, wordHuntMissKeptPct } from "@/lib/duel/scoring";
import { goldWave, rippleDelay, useWordFinish, wordCue, WORD_FINISH_SCORE } from "./wordFinish";
import { useFamilyFinish } from "./familyFinish";
import { usesWordPlay } from "@/lib/duel/wordPlay/stamps";
import { forageTally, forageWorth } from "@/lib/duel/wordPlay/forage";
import { useFrameFigure, usePuzzleFrameOn } from "@/components/frame/PuzzleFrame";
import { frameFinishes, useWordBoardFinish } from "./wordBoardFinish";
import { ForageBoard, foragePlace, ForagePlaque, ForageTarget, setForageKeystone, WoodlandGround } from "./ForageLook";
import { easyDeal, WordScene } from "./wordScene/WordScene";
import { useSceneEnd } from "./wordScene/sceneEnd";
import { forageLit, forageTileValue, forageWordValue, scoreForageLit, WORDHUNT_REV_LIT } from "@/lib/duel/wordRedesign";

/** How long Forage's gold trace stays over the grid (inside the beat's 2.6 s finish hold). */
const WORDHUNT_TRACE_MS = 1800;

interface Found {
  word: string;
  points: number;
  path: number[];
}

/** The answer: every word "WORD:cells", newest first, then (wordHuntRev 2) every rejected trace "!cells". */
function encodeHunt(found: readonly Found[], misses: readonly number[][]): string {
  return [...found.map((entry) => `${entry.word}:${entry.path.join("-")}`), ...misses.map((cells) => `${WORDHUNT_MISS_MARK}${cells.join("-")}`)].join(",");
}

/** A cell's centre in the board's 0–100 box, on a `N`-wide board (5, or 6 on wordHuntRev 3) of `rows` rows (6×7 on wordHuntRev 6's Hard and Expert). */
const centreOn = (N: number, rows = N) => (cell: number) => ({
  x: ((cell % N) + 0.5) * (100 / N),
  y: (Math.floor(cell / N) + 0.5) * (100 / rows),
});

/** "×1.5", "×2", "×3", "×4": the multiplier a found word scored on wordHuntRev 3 ("" for ×1). */
function multLabel(base: number, value: number): string {
  if (!(base > 0) || value === base) return "";
  const m = value / base;
  return `×${Number.isInteger(m) ? m : m.toFixed(1)}`;
}

/** The letter grid, with an optional gold path drawn through it (and, on wordHuntRev 3, the golden tile). */
export function WordHuntBoard({
  grid,
  path = [],
  size,
  interactive = false,
  onPathStart,
  gridRef,
  pointer,
  golden,
  finish,
  lit,
  values = true,
}: {
  grid: string[];
  path?: number[];
  size?: number;
  interactive?: boolean;
  onPathStart?: (cell: number, event: React.PointerEvent) => void;
  gridRef?: React.Ref<HTMLDivElement>;
  pointer?: { x: number; y: number } | null;
  golden?: number | undefined;
  /** Stage 12's family finish (F1): the round's longest trace, drawn gold over the grid with its word under it. */
  finish?: { cells: readonly number[]; word: string; count: number } | null;
  /**
   * The Word redesign (wordHuntRev 6): the tiles lit so far. With it each tile shows its letter's value in its corner and
   * stays dark until a word passes through it. Absent: today's board.
   */
  lit?: ReadonlySet<number> | null;
  /** The letter values in each tile's corner (the live board; the reveal's small board lists them in its chips). */
  values?: boolean;
}) {
  const N = wordHuntCols(grid);
  const rows = wordHuntRows(grid);
  const centre = centreOn(N, rows);
  // 6×6 tiles sit a little closer (5 px gaps instead of 6) so each keeps as much width as it can.
  const gap = N > 5 ? 5 : 6;
  return (
    <div
      data-wordhunt-board=""
      data-wordhunt-rows={rows !== N ? rows : undefined}
      className={`relative w-full select-none ${rows === N ? "aspect-square" : ""}`}
      style={{
        ...(size ? { width: size, height: (size * rows) / N } : {}),
        ...(rows !== N ? { aspectRatio: `${N} / ${rows}` } : {}),
        containerType: "inline-size",
      }}
    >
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 z-10 h-full w-full"
        aria-hidden="true"
      >
        {path.length > 1 && (
          <polyline
            points={path.map((cell) => `${centre(cell).x},${centre(cell).y}`).join(" ")}
            fill="none"
            stroke="var(--category-accent)"
            strokeWidth={2.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={0.8}
          />
        )}
        {path.length > 0 && pointer && (
          <line
            x1={centre(path[path.length - 1] ?? 0).x}
            y1={centre(path[path.length - 1] ?? 0).y}
            x2={pointer.x}
            y2={pointer.y}
            stroke="var(--category-accent)"
            strokeWidth={2.6}
            strokeLinecap="round"
            opacity={0.8}
          />
        )}
      </svg>
      {finish && finish.cells.length > 1 ? (
        <>
          <svg data-finish-trace="" viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full" aria-hidden="true">
            <path
              d={finish.cells.map((cell, i) => `${i ? "L" : "M"}${centre(cell).x} ${centre(cell).y}`).join(" ")}
              pathLength={1000}
              strokeWidth={5}
              strokeDasharray={1000}
            />
            {finish.cells.map((cell, i) => (
              <circle key={cell} cx={centre(cell).x} cy={centre(cell).y} r={3.4} style={{ animationDelay: `${Math.round((i / Math.max(1, finish.cells.length - 1)) * 600)}ms` }} />
            ))}
          </svg>
          <div data-finish-trace-word="">
            {finish.word}
            <span>
              {finish.count} {finish.count === 1 ? "word" : "words"}
            </span>
          </div>
        </>
      ) : null}
      <div ref={gridRef} className="puzzle-board grid h-full w-full"
        style={{ gridTemplateColumns: `repeat(${N}, minmax(0, 1fr))`, gap }}>
        {grid.map((letter, cell) => {
          const traced = path.includes(cell);
          // wordHuntRev 6: a tile no word has passed through yet is dark.
          const dark = lit ? !lit.has(cell) : false;
          return (
            <div
              key={cell}
              data-cell={cell}
              data-bw-lit={traced ? "" : undefined}
              data-golden={cell === golden ? "" : undefined}
              data-fg-lit={lit ? (dark ? "dark" : "lit") : undefined}
              data-wa="tile"
              data-wa-tone={traced ? "sapphire" : cell === golden ? "gold" : "black"}
              onPointerDown={
                interactive && onPathStart ? (event) => onPathStart(cell, event) : undefined
              }
              className={`word-letter-tile relative flex items-center justify-center rounded-lg border font-display font-bold uppercase transition-colors duration-100 ${
                traced
                  ? "border-primary bg-primary/20 text-primary"
                  : "border-border bg-card text-foreground"
              }`}
              style={{
                fontSize: `max(10px, calc((100cqw - ${(N - 1) * gap}px) / ${N} * ${interactive && lit ? 0.61 : 0.55}))`,
                lineHeight: 1,
                touchAction: "none",
              }}
            >
              {letter === "QU" ? "Qu" : letter}
              {lit && values ? <span data-fg-value="" aria-hidden="true">{forageTileValue(letter)}</span> : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface WordHuntPuzzleProps {
  puzzle: WordHuntPuzzleData;
  phaseStartedAt: number;
  now: number;
  locked: boolean;
  onSubmit: (answer: string) => void;
  /** The answer as it stands, for the room's time-out (a reveal that arrives before this stage locks in). */
  onDraftAnswer?: ((answer: string) => void) | undefined;
  checkWord?: CheckWord;
  /** The room round's stage-state key (stageState.ts): the found words and misses survive a re-render and, in a room, a reload. */
  stateKey?: string;
}

export function WordHuntPuzzle({
  puzzle,
  phaseStartedAt,
  now,
  locked,
  onSubmit,
  onDraftAnswer,
  checkWord,
  stateKey = "wordhunt",
}: WordHuntPuzzleProps) {
  const grid = puzzle.grid;
  const N = wordHuntCols(grid);
  const rows = wordHuntRows(grid);
  const centre = useMemo(() => centreOn(N, rows), [N, rows]);
  // The Word redesign (wordHuntRev 6): letter values, tiles lighting as words pass through them, the lit-board bonus.
  const litRules = (puzzle.wordHuntRev ?? 0) >= WORDHUNT_REV_LIT;
  // wordHuntRev 3: long words and the golden tile multiply a word's points (wordHunt.ts); the counter shows them.
  const depth = wordHuntDepth(puzzle);
  const golden = depth ? puzzle.golden : undefined;
  // wordHuntRev 7 (wordPlay/forage.ts): a target to reach, its time banked, then coverage to the buzzer; misses cost nothing.
  const play = usesWordPlay(puzzle, "wordhunt");
  const worthOf = useCallback((cells: readonly number[]) => (play ? forageWorth(grid, cells, golden) : forageWordValue(grid, cells, golden)), [play, grid, golden]);
  const [reachedMs, setReachedMs] = useStageState<number | null>(stateKey, "wordHuntReached", () => null);
  const [path, setPath] = useShownState<number[]>(stateKey, "path", []);
  // Stage 2: a soft note for each letter the trace takes, rising; crossing the golden tile sparkles.
  const tracedLength = useRef(0);
  useEffect(() => {
    const grew = path.length > tracedLength.current;
    tracedLength.current = path.length;
    if (!grew || path.length === 0) return;
    const cell = path[path.length - 1]!;
    effectCue(stepCue(TRACE_CUES, path.length - 1));
    if (golden !== undefined && cell === golden) wordFx("combo", gridRef.current?.querySelector(`[data-cell="${cell}"]`), "wordhunt.golden", { count: 1, silent: true });
  }, [path, golden]);
  const [found, setFound] = useStageState<Found[]>(stateKey, "wordHuntFound", () => []);
  // wordHuntRev 2: traces of 4+ letters the check rejected; the server judges which are misses.
  const [misses, setMisses] = useStageState<number[][]>(stateKey, "wordHuntMisses", () => []);
  const sendsMisses = !play && (puzzle.wordHuntRev ?? 0) >= WORDHUNT_REV_MISSES;
  const [flash, setFlash] = useShownState<"good" | "bad" | null>(stateKey, "flash", null);
  const [message, setMessage] = useShownState<string | null>(stateKey, "message", null);
  const [acceptedWord, setAcceptedWord] = useShownState<string | null>(stateKey, "acceptedWord", null);
  const [pointer, setPointer] = useShownState<{ x: number; y: number } | null>(stateKey, "pointer", null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const tracing = useRef(false);
  const activePointer = useRef<number | null>(null);
  const dragging = useRef(false);
  /** The press in play: where it landed and was last read, the word tapped before it, and whether it has reached another letter (a trace). */
  const pointerStart = useRef<{ cell: number; x: number; y: number; at: { x: number; y: number }; before: number[]; reached: boolean } | null>(null);
  const livePath = useRef<number[]>([]);
  const foundRef = useRef<Found[]>([]);
  const missesRef = useRef<number[][]>([]);
  const submitted = useRef(false);
  const closed = useRef(locked);
  closed.current = locked || submitted.current;
  useEffect(() => {
    closed.current = locked || submitted.current;
    return () => { closed.current = true; };
  }, [locked]);
  const [runEnded, setRunEnded] = useState(false);
  foundRef.current = found;
  missesRef.current = misses;

  const points = found.reduce((sum, entry) => sum + entry.points, 0);
  /** What each found word shows on this board: its points, multiplied on wordHuntRev 3. */
  const valueOf = (entry: Found) =>
    litRules ? worthOf(entry.path).value : depth ? wordHuntValue(entry.word, entry.path, golden, wordHuntMinLength(puzzle)).value : entry.points;
  const lit = litRules ? forageLit(found.map((entry) => entry.path)) : null;
  const allLit = lit !== null && lit.size >= grid.length;
  const shownPoints = depth ? found.reduce((sum, entry) => sum + valueOf(entry), 0) : points;
  const free = wordHuntFreeMissesOf(puzzle);
  const kept = wordHuntMissKeptPct(misses.length, found.length, free.base, free.perWord);
  const depthScore = play
    ? shownPoints >= (puzzle.target ?? Infinity) ? WORD_FINISH_SCORE : 0
    : litRules
    ? scoreForageLit(shownPoints, allLit, kept, puzzle.valueFullAt).score
    : depth
    ? scoreWordHuntDepth(points, found.reduce((sum, entry) => sum + (valueOf(entry) - entry.points), 0), kept, puzzle.wordHuntRev ?? 0, wordHuntFullAtOf(puzzle)).score
    : 0;

  const lockIn = useCallback(() => {
    if (submitted.current) return;
    closed.current = submitted.current = true;
    setRunEnded(true);
    onSubmit(encodeHunt(foundRef.current, missesRef.current));
  }, [onSubmit]);

  // Every change goes to the room as a draft, so a reveal that arrives before this stage locks in
  // (a backgrounded phone, a stalled clock) still sends the answer as it stands, never "".
  useEffect(() => {
    onDraftAnswer?.(encodeHunt(found, misses));
  }, [found, misses, onDraftAnswer]);

  // A run worth 120+ on this phone's count: a ripple runs out across the letter grid (display only).
  const ownFinish = runEnded && (depth ? depthScore : scoreWordHunt(points, puzzle.wordHuntRev, misses.length, found.length)) >= WORD_FINISH_SCORE;
  useWordFinish(ownFinish, () => {
    // The redesign (14 Dec 2026): on the puzzle frame the board's own finish plays instead (useWordBoardFinish).
    if (frameFinishes()) return;
    wordCue("wordhunt.finish");
    const mid = (N - 1) / 2;
    // A gold wave out from the centre (Joe, 5 Dec 2026): each tile solid gold with a dark edge for 0.3 s as it passes.
    return goldWave([...(gridRef.current?.children ?? [])].map((el, cell) => ({ el, delay: rippleDelay(cell, N, mid, mid, 130) })));
  });

  // Stage 12's family finish (F1): every run that found a word ends on its longest trace, drawn gold over the grid with
  // the word and the count beneath (display only). The 120+ ripple stays as its top note.
  const longestTrace = found.reduce<Found | null>((best, entry) => (!best || entry.word.length > best.word.length ? entry : best), null);
  // Joe's rule (5 Dec 2026): a 120+ run keeps its own finish and the beat, untouched; the trace fills the other runs.
  const trace = useFamilyFinish(runEnded && !ownFinish && found.length > 0, "wordhunt", WORDHUNT_TRACE_MS);

  // Use the full dealt clock.
  useEffect(() => {
    if (locked) return;
    // Levels (the Word overhaul, stage 3): a level's own clock rides on the puzzle; Normal's is WORDHUNT_TIME_MS.
    const remaining = phaseStartedAt + (puzzle.timeLimitMs ?? WORDHUNT_TIME_MS) - now;
    if (remaining <= 0) lockIn();
  }, [locked, now, phaseStartedAt, lockIn, puzzle.timeLimitMs]);

  // wordHuntRev 7: the time the target is reached is banked and play goes on; a certain 200 ends the run.
  useEffect(() => {
    if (!play || locked || submitted.current) return;
    const t = forageTally(puzzle, found.map((entry) => entry.path));
    if (!t.reached) return;
    const at = reachedMs ?? Math.max(0, now - phaseStartedAt);
    if (reachedMs === null) setReachedMs(at);
    if (at <= (puzzle.fullByMs ?? 0) && t.lit >= (puzzle.lightFor ?? Infinity)) lockIn();
  }, [found]); // eslint-disable-line react-hooks/exhaustive-deps

  const wordOf = useCallback(
    (cells: number[]) =>
      cells
        .map((cell) => grid[cell] ?? "")
        .join("")
        .toUpperCase(),
    [grid],
  );

  const pending = useRef(new Set<string>());
  const [checking, setChecking] = useShownState<string | null>(stateKey, "checking", null);
  const finish = useCallback(async () => {
    if (closed.current) return;
    const cells = livePath.current;
    tracing.current = false;
    livePath.current = [];
    setPath([]);
    setPointer(null);
    if (cells.length < 2) return;
    const word = wordOf(cells);
    if (word.length < wordHuntMinLength(puzzle)) {
      playWrong();
      setFlash("bad");
      puzzleReject(gridRef.current, false);
      setMessage(`${wordHuntMinLength(puzzle)} letters or more`);
      return;
    }
    if (!checkWord) return;
    if (pending.current.has(word) || foundRef.current.some((entry) => entry.word === word)) {
      setMessage(pending.current.has(word) ? "Checking…" : play ? "Already banked" : "Already found");
      return;
    }
    pending.current.add(word);
    setChecking(word);
    const verdict = await checkWord(
      word,
      foundRef.current.map((entry) => entry.word),
      cells,
    ).catch(() => null).finally(() => {
      pending.current.delete(word);
      setChecking((latest) => latest === word ? null : latest);
    });
    if (closed.current) return;
    if (!verdict) {
      setMessage("Try again");
      return;
    }
    if (verdict.valid) {
      if (litRules) {
        // wordHuntRev 6: the tiles this word lights for the first time glow up in turn; the last dark tile lit pays the
        // board's bonus with a gold sweep across it.
        const before = forageLit(foundRef.current.map((entry) => entry.path));
        const fresh = cells.filter((cell) => !before.has(cell));
        fresh.forEach((cell, i) => window.setTimeout(() => wordFx("tap", gridRef.current?.querySelector(`[data-cell="${cell}"]`), i === 0 ? "wordhunt.light" : null, { silent: i > 0 }), i * 40));
        if (fresh.length > 0 && before.size + fresh.length >= grid.length) {
          window.setTimeout(() => {
            wordFx("win", gridRef.current, "wordhunt.boardlit");
            setMessage(null);
          }, fresh.length * 40 + 120);
        }
      }
      foundRef.current = [{ word: verdict.word, points: verdict.points, path: cells }, ...foundRef.current];
      setFound(foundRef.current);
      setFlash("good");
      setMessage(null);
      if (litRules) {
        const v = worthOf(cells);
        setAcceptedWord(`${verdict.word}${v.gold ? " ★ ×2" : ""} · ${v.value}`);
      } else if (depth) {
        const v = wordHuntValue(verdict.word, cells, golden, wordHuntMinLength(puzzle));
        setAcceptedWord(`${verdict.word}${v.extra > 0 ? ` ${multLabel(v.base, v.value)}` : ""}${v.gold ? " ★" : ""} · ${v.value}`);
      } else setAcceptedWord(verdict.word);
      cells.forEach((cell) => rightMoveFlash(gridRef.current?.querySelector(`[data-cell="${cell}"]`)));
      // Stage 2: the path flashes, the word flies up to the list from its last letter and its points pop; 7+ letters
      // a bigger chord.
      const from = gridRef.current?.querySelector(`[data-cell="${cells[cells.length - 1]}"]`)?.getBoundingClientRect();
      effectCue(verdict.word.length >= 7 ? "wordhunt.long" : "wordhunt.word");
      requestAnimationFrame(() => {
        const chip = gridRef.current?.closest("[data-stage-column]")?.querySelector(".accepted-word-chip");
        flyFrom(chip, from);
        window.setTimeout(() => wordFx("countUp", chip, "wordhunt.points", { silent: true }), 260);
      });
    } else {
      setFlash("bad");
      // Game review fix (15 Nov 2026): one error sound for one invalid word. The check already plays `wrong`
      // (FeedbackStage), so the shake here is silent.
      puzzleReject(gridRef.current, false);
      setMessage(verdict.reason ?? "Not a word");
      if (sendsMisses && verdict.reason === "Not a word" && missesRef.current.length < WORDHUNT_MAX_MISSES) {
        missesRef.current = [...missesRef.current, cells];
        setMisses(missesRef.current);
      }
    }
  }, [checkWord, wordOf, sendsMisses, depth, golden, litRules, grid, play, worthOf]);

  // Desktop keys: typing a letter taps a cell with it next to the path's end (the first such cell; anywhere to
  // start), Backspace taps the end again (taking it off), Enter submits the word.
  useGameKeys((kind, key, event) => {
    if (/^[a-z]$/.test(key)) {
      if (kind === "down" && !closed.current && !tracing.current) {
        const current = livePath.current;
        const last = current[current.length - 1];
        const letter = key.toUpperCase();
        for (let cell = 0; cell < N * rows; cell++) {
          if (String(grid[cell] ?? "").toUpperCase() !== letter || current.includes(cell)) continue;
          if (last !== undefined && (Math.abs(Math.floor(cell / N) - Math.floor(last / N)) > 1 || Math.abs((cell % N) - (last % N)) > 1)) continue;
          tapCell(cell);
          break;
        }
      }
      return true;
    }
    if (key === "Backspace") {
      const last = livePath.current[livePath.current.length - 1];
      if (kind === "down" && !closed.current && !tracing.current && last !== undefined) tapCell(last);
      return true;
    }
    if (key === "Enter") {
      if (kind === "down" && !event.repeat && !closed.current && !tracing.current && livePath.current.length > 0) void finish();
      return true;
    }
    return false;
  });

  useEffect(() => {
    if (!flash) return;
    const id = setTimeout(() => setFlash(null), 420);
    return () => clearTimeout(id);
  }, [flash]);

  const startTrace = (cell: number, event: React.PointerEvent) => {
    if (closed.current) return;
    // Two quick thumbs: the first one's tap counts as the second lands. A word being traced keeps the board.
    if (tracing.current && pointerStart.current?.reached) return;
    settleTap();
    event.preventDefault();
    try {
      (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    } catch {
      // Capture is a nicety; the window listeners still follow the finger.
    }
    tracing.current = true;
    activePointer.current = event.pointerId;
    dragging.current = false;
    pointerStart.current = { cell, x: event.clientX, y: event.clientY, at: { x: event.clientX, y: event.clientY }, before: livePath.current, reached: false };
    setPointer(centre(cell));
    setMessage(null);
  };

  const tapCell = useCallback((cell: number) => {
    const current = livePath.current;
    const last = current[current.length - 1];
    const next = last === cell ? current.slice(0, -1) : extendWordHuntPath(current, cell, N);
    livePath.current = next;
    setPath(next);
    setPointer(centre(cell));
  }, [N, centre]);

  /** Ends a press without sending a word: the word tapped before it stands, with its own letter tapped (`counts`) or not. */
  const endPress = useCallback((counts: boolean) => {
    const press = pointerStart.current;
    if (dragging.current && press) {
      livePath.current = press.before;
      setPath(press.before);
    }
    tracing.current = false;
    dragging.current = false;
    activePointer.current = null;
    pointerStart.current = null;
    if (counts && press) tapCell(press.cell);
    else setPointer(null);
  }, [tapCell]);
  /** A finger still down on its letter has tapped it: another finger's tap, or Submit, comes after that letter. */
  const settleTap = () => {
    if (tracing.current && !pointerStart.current?.reached) endPress(true);
  };
  const submitWord = () => {
    settleTap();
    void finish();
  };

  useEffect(() => {
    const move = (event: PointerEvent) => {
      if (closed.current || !tracing.current || activePointer.current !== event.pointerId) return;
      const origin = pointerStart.current;
      if (!dragging.current) {
        if (!origin || Math.hypot(event.clientX - origin.x, event.clientY - origin.y) <= TAP_SLIP_PX) return;
        dragging.current = true;
        livePath.current = [origin.cell];
        setPath([origin.cell]);
      }
      const current = livePath.current;
      if (!origin || current.length === 0) return;
      const geometry = gridGeometry(gridRef.current, event.clientX, event.clientY, N, rows);
      if (geometry) {
        setPointer({
          x: (geometry.x / geometry.width) * 100,
          y: (geometry.y / geometry.height) * 100,
        });
      }
      // Every tile on the way: a quick swipe's readings jump whole tiles.
      const step = (gridRef.current?.getBoundingClientRect().width ?? 0) / N / 4;
      let next = current;
      for (const point of pointsBetween(origin.at, { x: event.clientX, y: event.clientY }, step)) {
        const cell = wordHuntInnerCell(gridGeometry(gridRef.current, point.x, point.y, N, rows), N, rows);
        if (cell === null) continue;
        if (cell !== origin.cell) origin.reached = true;
        next = extendWordHuntPath(next, cell, N);
      }
      origin.at = { x: event.clientX, y: event.clientY };
      if (next.join() === current.join()) return;
      livePath.current = next;
      setPath(next);
    };
    const up = (event: PointerEvent) => {
      if (closed.current || !tracing.current || activePointer.current !== event.pointerId) return;
      const origin = pointerStart.current;
      if (event.type === "pointercancel") return endPress(false);
      if (!dragging.current || !origin?.reached) {
        // No other letter reached: a tap, however far the thumb slid on its own tile.
        const g = origin && gridGeometry(gridRef.current, origin.at.x, origin.at.y, N, rows);
        const home = !!g && Math.floor(g.y / (g.cellH + g.gapY)) * N + Math.floor(g.x / (g.cellW + g.gapX)) === origin?.cell;
        return endPress(!dragging.current || home);
      }
      tracing.current = false;
      dragging.current = false;
      activePointer.current = null;
      pointerStart.current = null;
      void finish();
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [finish, endPress, N, rows]);

  // The redesign (14 Dec 2026): the frame's one big figure, tiles lit of the board on wordHuntRev 6 (words found before).
  // The figure row (Joe's Word gallery, round 3): tiles lit of the board at the left; Words and Points as pills on the
  // right (Misses joins them from the first miss, so the free allowance is still on screen when it matters).
  const missesNow = misses.length;
  const freeNow = free.base + free.perWord * found.length;
  // wordHuntRev 7 draws no figure: its count, bar and tiles stand on the woodland (the December 2026 look).
  const figureShown = useFrameFigure(
    play
      ? null
      : litRules
      ? {
          layout: "row",
          value: lit?.size ?? 0,
          of: grid.length,
          unit: "lit",
          side: [
            { label: "Words", value: found.length },
            { label: "Points", value: shownPoints, tone: "gold" as const },
            ...(sendsMisses && missesNow > 0 ? [{ label: "Misses", value: `${missesNow}/${freeNow}`, ...(missesNow > freeNow ? { tone: "warn" as const } : {}) }] : []),
          ],
        }
      : { label: "Words", value: found.length, unit: "words" },
  );
  const rowFigure = usePuzzleFrameOn() && litRules;
  // The board's own finishes: a win lights the words found one by one (their traced tiles); at the buzzer the tiles
  // still dark (rev 6), else the tiles no word used, are marked. Display only.
  const tileEl = (cell: number) => gridRef.current?.querySelector(`[data-cell="${cell}"]`) ?? null;
  // The December 2026 look ends with its own signed finish (its roundEnd), which plays in place of these.
  useWordBoardFinish(play ? {} : {
    win: () => [...foundRef.current].reverse().slice(-8).map((entry) => entry.path.map(tileEl)),
    loss: () => {
      const used = forageLit(foundRef.current.map((entry) => entry.path));
      return grid.map((_, cell) => cell).filter((cell) => !used.has(cell)).map((cell) => [tileEl(cell)]);
    },
  });

  const scene = useSceneEnd("wordhunt");
  // The box's keystone is the golden tile (display only).
  useEffect(() => {
    if (play) setForageKeystone(grid[golden ?? foundRef.current[0]?.path[0] ?? 0] ?? "");
  }, [play, grid, golden, scene.end]);

  const freeMisses = free.base + free.perWord * found.length;
  // Batch W live summary (display only): what the status line shows when no message is up.
  const best = found.reduce<Found | null>((top, entry) => (!top || valueOf(entry) > valueOf(top) || (valueOf(entry) === valueOf(top) && entry.word.length > top.word.length) ? entry : top), null);
  // Puzzle polish (3 Nov 2026): separate pills, never one line with dots in it.
  const summary: Array<HudPillItem | null> = path.length > 0
    ? [
        { id: "letters", label: path.length === 1 ? "Letter" : "Letters", value: path.length },
        path.length < wordHuntMinLength(puzzle) ? { id: "needed", label: "Need", value: wordHuntMinLength(puzzle), tone: "gold" } : null,
      ]
    : best
      ? [
          { id: "best", label: "Best", value: best.word },
          { id: "points", label: "Pts", value: valueOf(best), tone: "gold" },
        ]
      : [
          { id: "min", label: "Min", value: `${wordHuntMinLength(puzzle)}+` },
        ];

  if (play) {
    const traced = path.length ? wordOf(path) : "";
    const banked = traced !== "" && found.some((entry) => entry.word === traced);
    const last = found[0];
    // No clock to end the round: once the target is reached the empty plaque is Done.
    const canEnd = inLongRound() && shownPoints >= (puzzle.target ?? Infinity);
    return (
      <WordScene game="wordhunt" attrs={scene.attrs} style={scene.style}>
        {({ w, h }) => {
          const at = foragePlace(w, h, easyDeal(puzzle) ? { cols: wordHuntCols(grid), rows: wordHuntRows(grid) } : undefined);
          return (
            <>
              <WoodlandGround end={scene.end} />
              <ForageTarget value={shownPoints} target={puzzle.target ?? 0} y={at.bar} ended={!!scene.end} />
              <div data-game-arena="word" className="absolute" style={at.board}>
                <ForageBoard
                  grid={grid}
                  path={path}
                  pointer={dragging.current ? pointer : null}
                  golden={golden}
                  lit={lit ?? new Set()}
                  gridRef={gridRef}
                  onPathStart={!locked && !runEnded ? startTrace : undefined}
                  end={scene.end}
                  traces={found.map((entry) => entry.path)}
                  style={{ inset: 0 }}
                />
              </div>
              <ForagePlaque
                y={at.word}
                end={scene.end}
                words={found.map((entry) => entry.path)}
                disabled={locked || runEnded || (path.length === 0 && !canEnd)}
                {...(canEnd && !traced ? { "aria-label": "Done", "data-fg-done": "" } : null)}
                onClick={() => (canEnd && !traced ? lockIn() : submitWord())}
              >
                {canEnd && !traced && !message ? (
                  <span className="min-w-0" data-fg-word-text="">Done</span>
                ) : traced ? (
                  <>
                    <FitText as="span" className="min-w-0" data-fg-word-text="">{traced}</FitText>
                    {traced.length >= wordHuntMinLength(puzzle) ? <span data-fg-word-value="" data-tone={banked ? "banked" : undefined}>{banked ? "Banked" : `+${worthOf(path).value}`}</span> : null}
                  </>
                ) : checking ? (
                  <>
                    <FitText as="span" className="min-w-0">{checking}</FitText>
                    <LoadingMark size={20} label="Checking word" />
                  </>
                ) : message ? (
                  <FitText as="span" className="min-w-0" data-tone="wrong">{message}</FitText>
                ) : last ? (
                  <>
                    <FitText as="span" className="min-w-0" data-tone="banked">{last.word}</FitText>
                    <span data-fg-word-value="">+{valueOf(last)}</span>
                  </>
                ) : null}
              </ForagePlaque>
              <span className="sr-only" role="status" data-live-summary="wordhunt">{traced || (checking ? "Checking " + checking : message || acceptedWord || "")}</span>
            </>
          );
        }}
      </WordScene>
    );
  }

  return (
    <div data-polish="wordhunt" data-stage-column="2" data-fg-row={rowFigure ? "" : undefined} className="flex min-h-0 flex-1 flex-col gap-2">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1 font-mono text-base font-semibold uppercase text-foreground">
        <span>
          points <span className="text-primary">{shownPoints}</span>
        </span>
        {/* The Word overhaul: the miss allowance on screen (it was invisible): "Misses 3 / 14 free", red once past it. */}
        {sendsMisses ? (
          <HudPills
            testId="wordhunt-misses"
            items={[{ id: "misses", label: "Misses", value: `${misses.length} / ${freeMisses} free`, tone: misses.length > freeMisses ? "warn" : undefined }]}
          />
        ) : <span />}
        <span className="text-right">{figureShown && !litRules ? "" : `words: ${found.length}`}</span>
      </div>

      <div
        data-game-arena="word" className={`flex min-h-0 flex-1 flex-col items-center rounded-xl transition-colors duration-150 ${
          flash === "good" ? "bg-ok/25" : "bg-transparent"
        }`}
      >
        <AcceptedWordChip word={acceptedWord} tracing={path.length > 0 ? wordOf(path) : null} />
        <div className="word-confirmation-board-space">
        <div className="word-confirmation-board">
          <WordHuntBoard
            grid={grid}
            path={path}
            interactive={!locked && !runEnded}
            onPathStart={startTrace}
            gridRef={gridRef}
            pointer={pointer}
            golden={golden}
            finish={trace ? { cells: longestTrace?.path ?? [], word: longestTrace?.word ?? "", count: found.length } : null}
            lit={lit}
          />
        </div>
        </div>
      </div>

      {rowFigure ? (
        // The gallery's bottom row: the word being traced in a black box, its value in gold at the box's end (a refused
        // word's message in its place), and Submit beside it.
        <div data-game-controls="actions" data-fg-entry="" className="flex shrink-0 items-center gap-3">
          <div aria-live="polite" aria-label="Current word" data-fg-word="" data-message={message ? "" : undefined} className="flex min-w-0 flex-1 items-center justify-between rounded-2xl border px-5">
            {trace && longestTrace ? (
              <FitText as="span" className="min-w-0 text-primary">
                {longestTrace.word}
              </FitText>
            ) : message ? (
              <FitText as="span" data-live-summary="wordhunt" className="min-w-0 text-warn">{message}</FitText>
            ) : (
              <>
                <FitText as="span" className="min-w-0" data-fg-word-text="">{path.length ? wordOf(path) : ""}</FitText>
                {path.length >= wordHuntMinLength(puzzle) ? <span data-fg-word-value="">{play && found.some((entry) => entry.word === wordOf(path)) ? "Banked" : `+${worthOf(path).value}`}</span> : null}
              </>
            )}
          </div>
          <button
            type="button"
            onClick={submitWord}
            disabled={locked || runEnded || path.length === 0}
            data-wa-btn="gold" data-fg-submit="" className="press tap-target shrink-0 rounded-2xl px-5 font-display font-bold disabled:opacity-60"
          >
            Submit
          </button>
        </div>
      ) : message ? (
        <FitText as="p" data-game-controls="status" data-live-summary="wordhunt" className="h-6 shrink-0 text-center font-mono text-xs leading-6 text-warn">{message}</FitText>
      ) : (
        <div data-game-controls="status" data-live-summary="wordhunt" className="h-6 shrink-0">
          <HudPills testId="wordhunt" items={summary} />
        </div>
      )}

      {rowFigure ? null : <button
        type="button"
        onClick={() => void finish()}
        disabled={locked || runEnded || path.length === 0}
        data-game-controls="actions" data-wa-btn="gold" className="press tap-target h-11 rounded-xl font-display text-sm font-semibold uppercase tracking-widest disabled:opacity-40"
      >
        Submit
      </button>}
    </div>
  );
}
