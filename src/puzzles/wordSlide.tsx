import { gameDisplayName } from "@/lib/duel/gameNames";
import { solutionProgress } from "@/lib/duel/progressFigures";
import { Link2, Lock, LockOpen, RotateCcw, Undo2 } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import { gridCellAt } from "@/components/puzzles/GridDrag";
import { Button } from "@/components/ui/button";
import { NO_SCROLL_STYLE, useNoTouchScroll } from "@/components/puzzles/noScroll";
import { useGameKeys } from "@/lib/desktop";
import { useStageState } from "@/lib/duel/stageState";
import type { WordSlidePuzzleData } from "@/lib/duel/types";
import {
  decodeSlideTokens,
  markedRowWord,
  parseToken,
  replayWordSlide,
  shiftToken,
  slideSwapRow,
  slideSwapsOn,
  slideGridSide,
  swapToken,
  wordSlideSize,
  wsRows,
  WS_REVEAL_MS,
  WS_SHIFT_MS,
  WS_SIZE,
  WS_TIME_MS,
  type SlideShift,
  WORD_SLIDE_REV_PAR,
  wordSlideRevOf,
  sliderParLine,
} from "@/lib/duel/wordSlide";
import { decodeSliderActions, parseSliderAction, replaySlider, sliderColumns, sliderSwapToken } from "@/lib/duel/wordPlay/slider";
import { usesWordPlay } from "@/lib/duel/wordPlay/stamps";
import { playSound } from "@/lib/sound";
import { fx } from "@/lib/fx";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import type { PuzzleData } from "@/lib/duel/types";
import { count, type Achieved } from "@/lib/finish/achieved";
import { FoundWordMoment, type AcceptedWordMoment } from "@/components/puzzles/FoundWordMoment";
import { prefersReducedMotion } from "@/lib/motion";
import { puzzleReject } from "@/lib/fx/puzzleReject";
import { goldFlip, playFinish, useWordFinish, wordCue, type FinishStep } from "@/components/puzzles/wordFinish";
import { useFrameFigure, usePuzzleFrameOn } from "@/components/frame/PuzzleFrame";
import { frameFinishes, useWordBoardFinish } from "@/components/puzzles/wordBoardFinish";
import { BEAT_CLEAR_MS, FinishStamp, SOLVE_FINISH_MS, useFamilyFinish } from "@/components/puzzles/familyFinish";
import { effectCue, wordFx } from "@/components/puzzles/wordFx";
import { useBeforePaint } from "@/components/puzzles/useBeforePaint";
import { rightMoveFlash } from "@/lib/fx/gameToolkit";
import "@/polish-word/word-look.css";
import "@/polish-word/slider.css";
import { BoardPair, RevealKey, RevealNumbers, cellCss, cellFont, stageCell, type CellSize } from "@/components/puzzles/WordReveal";
import { overhaulReveal } from "@/lib/duel/wordOverhaul";
import "@/polish-layout/polish-nov3-word.css";
import { HudPills } from "@/components/puzzles/HudPills";
import { PlayActions, WordButton } from "@/components/frame/Placement";
import { easyDeal, SceneCount, WordScene } from "@/components/puzzles/wordScene/WordScene";
import { useSceneEnd, wordOutcome } from "@/components/puzzles/wordScene/sceneEnd";
import { sliderLine } from "@/components/puzzles/wordScene/lines";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import { DrumBoard, DrumFinish, DrumLocks, PadlockArt, ParIcon, SLIDER_FINISH_MS, SliderTokenBox, SlidesIcon, drumGeometry, drumPlace, sagOf, RevealDrum } from "./wordSlideLook";

// The Word overhaul: tiles as large as the width allows down to 44 px, so the board and its padlock column fit a
// 375 px phone (a 56 px floor ran past its edge).
const CELL = 44;
/** Wider phones grow the tiles (lock column 56, board frame and gaps 36 take the rest). */
const MAX_CELL = 72;
const cellFor = (width: number, size: number = WS_SIZE) =>
  size === WS_SIZE
    ? Math.max(CELL, Math.min(MAX_CELL, Math.floor((width - 84) / WS_SIZE)))
    : // D1 (21 Nov 2026): a level grid's tiles share the same width (one gap more or less a size), never under 36 px.
      Math.max(36, Math.min(MAX_CELL, Math.floor((width - 84 - GAP * (size - WS_SIZE)) / size)));
const GAP = 4;

/** A stored puzzle's replay on its own stamp's rules (wordSlideRev 8: wordPlay/slider.ts), without the dictionary. */
function replayOf(puzzle: WordSlidePuzzleData, tokens: string[]): { grid: string[]; moves: number; locked: number[]; spent: number } {
  if (usesWordPlay(puzzle)) return replaySlider(puzzle, tokens);
  const size = wordSlideSize(puzzle);
  return { ...replayWordSlide(puzzle.grid, tokens, { swaps: slideSwapsOn(puzzle), ...(size !== WS_SIZE ? { size } : {}) }), spent: 0 };
}

export function Board({
  grid,
  cell,
  good,
  rowGap = GAP,
  tileHeight = cell,
  boardRef,
  onPointerDown,
  locked,
  onLock,
  shut = false,
  swapRow = null,
  picked = null,
  canLock = true,
  links,
}: {
  grid: string[];
  cell: CellSize;
  good: Set<number>;
  rowGap?: number;
  tileHeight?: CellSize;
  boardRef?: React.RefObject<HTMLDivElement | null>;
  onPointerDown?: (event: React.PointerEvent) => void;
  locked?: Set<number>;
  onLock?: (row: number) => void;
  /** Solved: every padlock is drawn shut (display only). */
  shut?: boolean;
  /** wordSlideRev 4: the last unlocked row, whose tiles swap, and the tile picked to swap (display only). */
  swapRow?: number | null;
  picked?: number | null;
  /** wordSlideRev 8: false once the round's padlocks are spent (a locked row still unlocks). */
  canLock?: boolean;
  /** wordSlideRev 8, Expert: the pairs of columns that slide together, marked under the board. */
  links?: readonly (readonly [number, number])[] | undefined;
}) {
  const tiles = (
    <div
      ref={boardRef}
      onPointerDown={onPointerDown}
      className="puzzle-board grid shrink-0 rounded-xl border-2 border-border bg-card p-1.5"
      style={{ gridTemplateColumns: `repeat(${slideGridSide(grid)}, ${cellCss(cell)})`, rowGap, columnGap: GAP, ...(onPointerDown ? NO_SCROLL_STYLE : {}) }}
      aria-label={`${gameDisplayName("wordslide")} board`}
      data-slide-swap-row={swapRow ?? undefined}
      data-cryptex=""
    >
      {/* The redesign (Joe's Word gallery, 14 Dec 2026): every row is a cryptex drum, a dark cylinder held in brass rings,
          drawn behind its row's tiles (display only; the tiles keep their size, place and swipe areas). */}
      {Array.from({ length: slideGridSide(grid) }, (_, row) => (
        <span
          key={`drum-${row}`}
          aria-hidden="true"
          data-drum={row}
          data-drum-state={locked?.has(row) || shut ? "locked" : good.has(row) ? "word" : undefined}
          className="slide-drum"
          style={{ gridRow: row + 1, gridColumn: "1 / -1", marginBlock: -Math.max(0, (rowGap - 6) / 2) }}
        />
      ))}
      {grid.map((letter, i) => {
        const row = Math.floor(i / slideGridSide(grid));
        const tone = locked?.has(row)
          ? "border-primary bg-opponent/15"
          : good.has(row) ? "border-opponent bg-opponent/15" : "border-transparent bg-background/40";
        const swappable = swapRow === row;
        // The redesign: a row that reads a word clicks gold (was teal); a locked row shows it by its shut padlock.
        const waTone = swappable && picked === i % slideGridSide(grid) ? "sapphire" : locked?.has(row) || shut || good.has(row) ? "gold" : "black";
        return (
          <span
            key={i}
            data-cell={i}
            data-valid-row={good.has(row) ? "true" : undefined}
            data-slide-swap={swappable ? (picked === i % slideGridSide(grid) ? "picked" : "open") : undefined}
            data-wa="tile"
            data-wa-tone={waTone}
             className={`word-letter-tile flex items-center justify-center rounded-lg border-2 font-display font-bold text-foreground ${tone}`}
            style={{ height: tileHeight, fontSize: cellFont(cell, 0.5), gridRow: row + 1, gridColumn: (i % slideGridSide(grid)) + 1 }}
          >
            {letter}
          </span>
        );
      })}
    </div>
  );
  const board = links?.length ? (
    <div className="flex shrink-0 flex-col gap-1">
      {tiles}
      <div className="grid px-2" style={{ gridTemplateColumns: `repeat(${slideGridSide(grid)}, ${cellCss(cell)})`, columnGap: GAP }}>
        {links.map(([a, b]) => (
          <span key={a} data-slide-link={`${a}-${b}`} role="img" aria-label={`Columns ${a + 1} and ${b + 1} slide together`} className="flex h-4 items-center justify-center rounded-b-lg border-2 border-t-0 border-primary text-primary" style={{ gridColumn: `${a + 1} / ${b + 2}`, gridRow: 1 }}>
            <Link2 className="h-3 w-3" aria-hidden="true" />
          </span>
        ))}
      </div>
    </div>
  ) : (
    tiles
  );
  if (!onLock) return board;
  return (
    <div data-game-arena="fixed" data-word-first="" className="flex shrink-0 items-start gap-1">
      {board}
      <div className="flex flex-col py-1.5" style={{ gap: rowGap }}>
        {Array.from({ length: slideGridSide(grid) }, (_, row) => {
          const isLocked = locked?.has(row) ?? false;
          const can = isLocked || (canLock && good.has(row));
          const drawnShut = isLocked || shut;
          return (
            <button
              key={row}
              data-slide-lock={row}
              type="button"
              aria-label={isLocked ? `Unlock row ${row + 1}` : `Lock row ${row + 1}`}
              disabled={!can}
              onClick={() => onLock(row)}
              data-slide-lock-shut={drawnShut ? "" : undefined}
              className={`slide-lock flex w-11 shrink-0 items-center justify-center rounded-lg ${drawnShut ? "text-primary" : "text-foreground"} disabled:opacity-60`}
              style={{ height: tileHeight }}
            >
              {/* The padlocks are rendered pieces (public/word-art), the icon only for assistive tech's sake. */}
              <span aria-hidden="true" className="slide-lock-art" />
              {drawnShut ? <Lock className="sr-only" /> : <LockOpen className="sr-only" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function IntroExample() {
  const before = [..."TCABOXRUN"];
  const after = [..."CATBOXRUN"];
  const mini = (cells: string[], good: boolean) => (
    <div className="grid gap-1 rounded-lg border-2 border-border bg-card p-1" style={{ gridTemplateColumns: "repeat(3, 26px)" }}>
      {cells.map((l, i) => (
        <span
          key={i}
          className={`word-letter-tile flex h-[26px] items-center justify-center rounded border font-display text-xs font-bold ${i < 3 ? (good ? "border-opponent bg-opponent/15" : "border-primary bg-primary/10") : "border-transparent bg-background/40"}`}
        >
          {l}
        </span>
      ))}
    </div>
  );
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <div className="flex items-center gap-3">
        {mini(before, false)}
        <span className="font-mono text-xs text-muted-foreground">← swipe</span>
        {mini(after, true)}
      </div>
      <p className="text-center text-xs text-muted-foreground">One swipe left wraps the T round to the end: CAT.</p>
    </div>
  );
}

/** Word checks here are background validation: the shared wrapper plays no verdict for them. */
const SILENT_CHECKS = true;
function Stage({ puzzle, phaseStartedAt, now, locked, onSubmit, onDraftAnswer, checkWord, stateKey = "wordslide" }: PuzzleStageProps) {
  const data: WordSlidePuzzleData | null = puzzle.type === "wordslide" ? puzzle : null;
  const [tokens, setTokens] = useStageState<string[]>(stateKey, "slideTokens", () => []);
  const [verdicts, setVerdicts] = useState<Record<string, boolean>>({});
  const [accepted, setAccepted] = useState<AcceptedWordMoment | null>(null);
  const submitted = useRef(false);
  const [finished, setFinished] = useState(false);
  const [cell, setCell] = useState(CELL);
  const [tileHeight, setTileHeight] = useState(CELL);
  const [rowGap, setRowGap] = useState(GAP);
  const board = useRef<HTMLDivElement | null>(null);
  const root = useRef<HTMLDivElement | null>(null);
  const lastShift = useRef<SlideShift | null>(null);
  const lastSwap = useRef<[number, number, number] | null>(null);
  // The December 2026 look (wordSlideRev 8): the drum's own step from tile to tile, for the slide animations.
  const drumStep = useRef<{ x: number; y: number } | null>(null);
  // wordSlideRev 4: the tile picked in the last row, waiting for the tile to swap with (display state only).
  const [picked, setPicked] = useState<number | null>(null);
  // The Word overhaul: Reset asks first. The first tap arms it ("Reset?") for 3 s; a second tap resets.
  const [resetArmed, setResetArmed] = useState(false);
  const resetArmedRef = useRef(false);
  useEffect(() => {
    if (!resetArmed) return;
    const timer = window.setTimeout(() => {
      resetArmedRef.current = false;
      setResetArmed(false);
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [resetArmed]);
  useNoTouchScroll(root);

  useBeforePaint(() => {
    const node = root.current;
    if (!node) return;
    const measure = () => {
      const size = wordSlideSize(data);
      const tile = cellFor(node.clientWidth, size);
      setCell(tile);
      // Spend spare vertical space on the cylinder rims. Keep the grid and locks aligned.
      const available = node.clientHeight - (node.clientHeight < 550 ? 122 : 108) - (data?.links?.length ? 20 : 0);
      const gap = Math.max(GAP, Math.min(26, Math.floor((available - size * tile) / (size - 1))));
      setRowGap(gap);
      setTileHeight(Math.max(tile, Math.min(Math.round(tile * 1.37), Math.floor((available - gap * (size - 1)) / size))));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const swapsOn = slideSwapsOn(data);
  // The Word gameplay build (wordSlideRev 8): no Undo, limited padlocks, Expert's linked columns, the last row's swaps.
  const play = usesWordPlay(data);
  const replay = useMemo(() => (data ? replayOf(data, tokens) : null), [data, tokens]);
  const encoded = tokens.join(",");
  const lockedRows = new Set(replay?.locked ?? []);
  // Par moves (word depth d1): the phone shows the public par beside the moves; the server scores the bonus.
  const parOn = wordSlideRevOf(data) >= WORD_SLIDE_REV_PAR;
  const withinPar = !!data && !!replay && replay.moves <= sliderParLine(data).full;

  useEffect(() => {
    onDraftAnswer?.(encoded);
  }, [encoded, onDraftAnswer]);

  const rowWords = replay ? wsRows(wordSlideSize(data)).map((r) => markedRowWord(replay.grid, r, wordSlideSize(data))) : [];
  const rowKey = rowWords.join("|");
  // Four rows locked as words: the last row's tiles can be swapped (the server checks the locked rows are words).
  // wordSlideRev 8: the one row left that is not a word, once every row is checked, whether the others are locked or not.
  const openRows = rowWords.flatMap((w, r) => (verdicts[w] === true ? [] : [r]));
  const lastRow = openRows.length === 1 && verdicts[rowWords[openRows[0]!]!] === false ? openRows[0]! : null;
  const swapRow = play ? lastRow : swapsOn ? slideSwapRow(lockedRows, wordSlideSize(data)) : null;
  useEffect(() => {
    if (swapRow === null) setPicked(null);
  }, [swapRow]);

  // Rows that already read as words when the stage opened (a reload) get no "correct" (display only).
  const openingWords = useRef<Set<string> | null>(null);
  if (openingWords.current === null && replay) openingWords.current = new Set(rowWords);
  const lockedNow = useRef(locked);
  lockedNow.current = locked;
  useEffect(() => {
    lockedNow.current = locked;
    return () => { lockedNow.current = true; };
  }, [locked]);

  // Check all five rows on the server; lock the moment all read as words.
  useEffect(() => {
    if (!checkWord) return;
    for (const word of rowWords) {
      if (word in verdicts) continue;
      void checkWord(word, [])
        .then((v) => {
          if (v.valid) serverWords.add(word);
          if (lockedNow.current || submitted.current) return;
          setVerdicts((c) => ({ ...c, [word]: v.valid }));
          // Game review fix (15 Nov 2026): a row that already read as a word when the stage opened (a reload) is not
          // announced again in the found-word chip.
          if (v.valid && !openingWords.current?.has(word)) setAccepted(previous => ({ word: v.word, points: 22, serial: (previous?.serial ?? 0) + 1 }));
          // A row the player made into a word: the shared "correct" and its small burst, like the other word games.
          if (v.valid && !lockedNow.current && !openingWords.current?.has(word)) {
            fx.onCorrect();
            // Stage 2: a row becoming a word brightens with its own two-note.
            effectCue("wordslide.word");
            // Batch W (display only): the row that became a word gets the toolkit's right-move glow.
            rowWords.forEach((w, i) => {
              if (w !== word) return;
              const row = wsRows(wordSlideSize(data))[i]!;
              for (let col = 0; col < wordSlideSize(data); col++) rightMoveFlash(board.current?.querySelector(`[data-cell="${row * wordSlideSize(data) + col}"]`));
            });
          }
        })
        .catch(() => undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rowKey, checkWord]);

  useEffect(() => {
    if (!data || locked || submitted.current) return;
    if (rowWords.length && rowWords.every((w) => verdicts[w] === true)) {
      submitted.current = true;
      playSound("pz_padlock");
      setFinished(true);
      onSubmit(encoded);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rowKey, verdicts, locked, data]);

  useEffect(() => {
    if (!data || locked || submitted.current) return;
    if (now < phaseStartedAt + (data.timeLimitMs ?? WS_TIME_MS)) return;
    submitted.current = true;
    onSubmit(encoded);
  }, [now, phaseStartedAt, locked, data, encoded, onSubmit]);

  // A shift slides its line in over 120 ms; a swap slides its two tiles past each other.
  useLayoutEffect(() => {
    const swap = lastSwap.current;
    lastSwap.current = null;
    if (swap && board.current && !prefersReducedMotion()) {
      const [row, a, b] = swap;
      const step = (drumStep.current?.x ?? cell + GAP) * (b - a);
      board.current.querySelector<HTMLElement>(`[data-cell="${row * wordSlideSize(data) + a}"]`)?.animate([{ transform: `translateX(${step}px)` }, { transform: "none" }], { duration: WS_SHIFT_MS + 60, easing: "ease-out" });
      board.current.querySelector<HTMLElement>(`[data-cell="${row * wordSlideSize(data) + b}"]`)?.animate([{ transform: `translateX(${-step}px)` }, { transform: "none" }], { duration: WS_SHIFT_MS + 60, easing: "ease-out" });
    }
    const shift = lastShift.current;
    lastShift.current = null;
    if (!shift || !board.current || prefersReducedMotion()) return;
    const offset = -(shift.axis === "c" ? (drumStep.current?.y ?? tileHeight + rowGap) : (drumStep.current?.x ?? cell + GAP)) * shift.dir;
    for (let k = 0; k < wordSlideSize(data); k++) {
      if (shift.axis === "c" && lockedRows.has(k)) continue;
      const from = shift.axis === "r" ? `translateX(${offset}px)` : `translateY(${offset}px)`;
      for (const line of shift.axis === "r" ? [shift.index] : sliderColumns(data?.links, shift.index)) {
        const index = shift.axis === "r" ? line * wordSlideSize(data) + k : k * wordSlideSize(data) + line;
        const el = board.current.querySelector<HTMLElement>(`[data-cell="${index}"]`);
        el?.animate([{ transform: from }, { transform: "none" }], { duration: WS_SHIFT_MS, easing: "ease-out" });
      }
    }
  }, [tokens]);

  // Stage 2: at par with three rows already words, a nudge on the moves counter (once each time it happens).
  const goodNow = rowWords.filter((w) => verdicts[w] === true).length;
  const nudgeAt = useRef(-1);
  useEffect(() => {
    if (!data || !replay || !parOn || locked || submitted.current) return;
    if (replay.moves !== sliderParLine(data).full || goodNow < 3 || nudgeAt.current === replay.moves) return;
    nudgeAt.current = replay.moves;
    wordFx("nearMiss", root.current?.querySelector('[data-hud-pill="moves"]'), "wordslide.nudge");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [replay?.moves, goodNow]);

  // Stage 12's family finish (F1): a solve within par gets ON PAR slammed onto the board, after the rows turn gold.
  // Joe's rule (5 Dec 2026): the rows' gold flip and the signature beat play first and in full; ON PAR lands after them.
  const onPar = useFamilyFinish(finished && parOn && withinPar, "wordslide", SOLVE_FINISH_MS, false, BEAT_CLEAR_MS);

  // All five rows are words: the padlocks click shut down the rows in a cascade (display only).
  useWordFinish(finished, () => {
    // The redesign: on the puzzle frame the board's own finish clicks each drum gold in turn (useWordBoardFinish).
    if (frameFinishes()) return;
    wordCue("wordslide.finish");
    const steps: FinishStep[] = [];
    for (let row = 0; row < wordSlideSize(data); row++) {
      steps.push({
        el: root.current?.querySelector(`[data-slide-lock="${row}"]`),
        keyframes: [
          { transform: "scale(1)", filter: "none" },
          { transform: "scale(0.8)", offset: 0.3 },
          { transform: "scale(1.15)", filter: "drop-shadow(0 0 6px var(--primary))", offset: 0.6 },
          { transform: "scale(1)", filter: "none" },
        ],
        delay: row * 170,
        duration: 320,
      });
      for (let col = 0; col < wordSlideSize(data); col++)
        // Stage 12 (F1): each row turns over to gold, top to bottom, tile by tile.
        steps.push({ el: board.current?.querySelector(`[data-cell="${row * wordSlideSize(data) + col}"]`), keyframes: goldFlip("X"), delay: row * 150 + col * 35, duration: 460 });
    }
    return playFinish(steps);
  });

  // The redesign: moves are the frame's big figure, par beside it at the same size (Joe's Word gallery). Display only.
  const frameOn = usePuzzleFrameOn();
  useFrameFigure(
    // The figure row (Joe's Word gallery, round 3): moves at the left, par big on the right (red once past it).
    // The December 2026 look draws its own count row over the drum.
    data && replay && !play
      ? {
          layout: "row",
          value: replay.moves,
          unit: "moves",
          side: [
            ...(parOn ? [{ kind: "big" as const, label: "par", value: sliderParLine(data).full }] : []),
            { kind: "big" as const, label: "Words", value: `${goodNow}/${rowWords.length}` },
          ],
          ...(parOn && !withinPar ? { tone: "warn" as const } : {}),
        }
      : null,
  );
  // A row that starts reading as a word clicks: its drum's brass rings flash gold with a click (display only).
  const goodKey = rowWords.map((w) => (verdicts[w] === true ? 1 : 0)).join("");
  const goodBefore = useRef(goodKey);
  useEffect(() => {
    const before = goodBefore.current;
    goodBefore.current = goodKey;
    if (locked || submitted.current) return;
    for (let row = 0; row < goodKey.length; row++)
      if (goodKey[row] === "1" && before[row] !== "1") wordFx("tap", board.current?.querySelector(`[data-drum="${row}"]`), "wordslide.drumClick", { noHaptic: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goodKey]);
  // The finish on the board: a win clicks each drum gold, top to bottom; at the buzzer the rows not reading words are
  // marked in the loss colour, row by row.
  const rowEls = (row: number) => [board.current?.querySelector(`[data-drum="${row}"]`), ...Array.from({ length: wordSlideSize(data) }, (_, c) => board.current?.querySelector(`[data-cell="${row * wordSlideSize(data) + c}"]`))];
  const latestGood = useRef(goodKey);
  latestGood.current = goodKey;
  // The December 2026 look ends with its own signed finish (its roundEnd), which plays in place of these.
  useWordBoardFinish(play ? {} : {
    win: () => wsRows(wordSlideSize(data)).map((_, row) => rowEls(row)),
    loss: () => wsRows(wordSlideSize(data)).flatMap((_, row) => (latestGood.current[row] === "1" ? [] : [rowEls(row)])),
  });

  // Desktop keys: R = Reset; before wordSlideRev 8 also Z or Backspace = Undo.
  useGameKeys((kind, key, event) => {
    if (!data || !replay) return false;
    const used = key === "r" || (!play && (key === "z" || key === "Backspace"));
    if (!used || kind !== "down" || event.repeat) return used;
    if (frozen || !canUndo) return true;
    push(key === "r" ? "X" : "U");
    return true;
  });

  const scene = useSceneEnd("wordslide");
  const cancelDrag = useRef<(() => void) | null>(null);
  useEffect(() => () => cancelDrag.current?.(), [locked, tokens]);
  if (!data || !replay) return null;
  const frozen = locked || submitted.current;
  const good = new Set(wsRows(wordSlideSize(data)).filter((r, i) => verdicts[rowWords[i]!] === true));
  const canUndo = play ? replay.moves > 0 : tokens.reduce((depth, token) => token.startsWith("L") ? depth : token === "X" ? 0 : token === "U" ? Math.max(0, depth - 1) : depth + 1, 0) > 0;

  const locksLeft = play && data.padlocks !== undefined ? Math.max(0, data.padlocks - replay.spent) : Infinity;

  const push = (token: string) => {
    if (lockedNow.current || submitted.current) return;
    // The Word overhaul: Reset (the button or R) asks first; the first press only arms it, any other move disarms it.
    if (token === "X" && !resetArmedRef.current) {
      resetArmedRef.current = true;
      setResetArmed(true);
      wordFx("tap", null, "wordslide.resetArm");
      return;
    }
    resetArmedRef.current = false;
    setResetArmed(false);
    if (frozen) return;
    const parsed = play ? parseSliderAction(token, wordSlideSize(data)) : parseToken(token, wordSlideSize(data));
    if (parsed && typeof parsed === "object" && "swap" in parsed) {
      if (swapRow === null) return puzzleReject(board.current);
      // wordSlideRev 8: two copies of one letter change nothing, so the swap is refused and costs nothing.
      if (play && replay.grid[swapRow * wordSlideSize(data) + parsed.swap[0]] === replay.grid[swapRow * wordSlideSize(data) + parsed.swap[1]]) return puzzleReject(board.current);
      lastSwap.current = [swapRow, parsed.swap[0], parsed.swap[1]];
      effectCue("wordslide.swap");
    } else if (parsed && typeof parsed === "object" && !("lock" in parsed)) {
      if (parsed.axis === "r" && lockedRows.has(parsed.index)) return puzzleReject(board.current);
      // wordSlideRev 8: a column with one free row has nowhere to go, so the slide is refused and costs nothing.
      if (play && parsed.axis === "c" && lockedRows.size >= wordSlideSize(data) - 1) return puzzleReject(board.current);
      lastShift.current = parsed;
      // Stage 2: the swipe slides its line with a tile rattle (the line's own slide is the layout effect above).
      effectCue("wordslide.slide");
    } else if (parsed && typeof parsed === "object" && "lock" in parsed) {
      // Stage 2: the padlock snaps shut (or opens again) on its own art.
      const row = parsed.lock;
      wordFx("drop", root.current?.querySelector(`[data-slide-lock="${row}"] .slide-lock-art`), lockedRows.has(row) ? "wordslide.unlock" : "wordslide.lock", { silent: true });
    }
    setTokens([...tokens, token]);
  };

  const onPointerDown = (event: React.PointerEvent) => {
    if (frozen || !event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    const start = gridCellAt(board.current, event.clientX, event.clientY, wordSlideSize(data), wordSlideSize(data));
    if (start === null) return;
    const sx = event.clientX;
    const sy = event.clientY;
    cancelDrag.current?.();
    const detach = () => {
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("blur", detach);
      cancelDrag.current = null;
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== event.pointerId) return;
      detach();
      if (e.type === "pointercancel" || lockedNow.current || submitted.current) return;
      const dx = e.clientX - sx;
      const dy = e.clientY - sy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 16) {
        // wordSlideRev 4: a tap in the open last row picks a tile; a tap on another tile there swaps the two.
        if (swapRow === null) return;
        const col = start % wordSlideSize(data);
        if (Math.floor(start / wordSlideSize(data)) !== swapRow) return setPicked(null);
        if (picked === null) {
          return setPicked(col);
        }
        if (picked === col) return setPicked(null);
        setPicked(null);
        push(play ? sliderSwapToken(swapRow, picked, col) : swapToken(picked, col));
        return;
      }
      setPicked(null);
      const shift: SlideShift =
        Math.abs(dx) >= Math.abs(dy)
          ? { axis: "r", index: Math.floor(start / wordSlideSize(data)), dir: dx > 0 ? 1 : -1 }
          : { axis: "c", index: start % wordSlideSize(data), dir: dy > 0 ? 1 : -1 };
      if (shift.axis === "r" && lockedRows.has(shift.index)) return puzzleReject(board.current);
      push(shiftToken(shift));
    };
    cancelDrag.current = detach;
    window.addEventListener("blur", detach);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  if (play) {
    return (
      <WordScene game="wordslide" rootRef={root} attrs={scene.attrs} style={{ ...NO_SCROLL_STYLE, ...scene.style }}>
        {({ w, h }) => {
          const place = drumPlace(w, h, !!data.links?.length, easyDeal(data) ? wordSlideSize(data) : 0);
          const g = drumGeometry(wordSlideSize(data), place.frameW, place.frameH);
          drumStep.current = { x: g.tileW + g.gapX, y: g.tileH + g.gapY };
          return (
            <>
              <SceneCount
                y={26}
                className="slider-count"
                end={scene.end}
                items={[
                  { id: "moves", label: "Moves", icon: <SlidesIcon />, value: replay.moves },
                  { id: "par", label: "Par", icon: <ParIcon />, value: sliderParLine(data).full },
                  { id: "locks", label: "Padlocks left", icon: <PadlockArt shut size={20} />, value: Number.isFinite(locksLeft) ? locksLeft : <span className="font-medium">∞</span> },
                ]}
              />
              <div data-game-arena="fixed" data-word-first="" className="absolute" style={{ left: place.x, top: place.y, width: place.frameW, height: place.frameH }}>
                <DrumBoard grid={replay.grid} g={g} good={good} locked={lockedRows} boardRef={board} onPointerDown={onPointerDown} swapRow={frozen ? null : swapRow} picked={picked} links={data.links} sag={scene.end?.result === "loss" ? sagOf(g.n, good) : undefined} />
                <DrumLocks won={scene.end?.result === "win"} g={g} good={good} locked={lockedRows} canLock={locksLeft > 0} disabled={frozen} onLock={(row) => { playSound("pz_padlock"); push(`L${row}`); }} />
                {scene.end ? <DrumFinish end={scene.end} grid={replay.grid} g={g} lit={good} place={place} scene={{ w, h }} /> : null}
              </div>
              <div className="absolute inset-x-0" style={{ top: h - 64 }}>
                {/* The word just made, between the drums and Reset, never over the button; with no room there the row's own
                    green says it. Nothing once the round is over. */}
                <div className={h - 64 - (place.y + place.frameH) >= 34 ? "word-moment-float" : "sr-only"} style={{ top: -34 }}>
                  <FoundWordMoment value={scene.end ? null : accepted} />
                </div>
                <PlayActions>
                <WordButton
                  tone="teal"
                  data-slide-action="reset"
                  data-slide-reset-armed={resetArmed ? "" : undefined}
                  aria-label={resetArmed ? "Tap again to reset the board" : "Reset the board for one move"}
                  title="Reset the board"
                  disabled={frozen || !canUndo}
                  onClick={() => push("X")}
                  data-puzzle-label=""
                  className="slider-reset"
                >
                  {resetArmed ? "Reset?" : "Reset"}
                </WordButton>
                </PlayActions>
              </div>
            </>
          );
        }}
      </WordScene>
    );
  }

  return (
    <div ref={root} data-polish="wordslide" data-word-polish="wordslide" data-stage-column="3" className="relative flex min-h-0 flex-1 flex-col items-center justify-center gap-3" style={NO_SCROLL_STYLE}>
      <Board grid={replay.grid} cell={cell} tileHeight={tileHeight} rowGap={rowGap} good={good} boardRef={board} onPointerDown={onPointerDown} locked={lockedRows} shut={finished} swapRow={frozen ? null : swapRow} picked={picked} canLock={locksLeft > 0} links={data.links} onLock={(row) => { playSound("pz_padlock"); push(`L${row}`); }} />
      <div data-game-controls="status" data-word-controls-first="" style={{ display: frameOn ? "none" : undefined }} className="relative flex h-8 shrink-0 items-center justify-center">
        {/* Live summary (display only) as separate pills (3 Nov 2026): rows reading as words, rows locked, moves and,
            on wordSlideRev 1+, the par: gold while the moves are within it, red once past. */}
        <HudPills
          testId="wordslide"
          items={[
            // Joe's Word gallery, round 3: with the frame's figure row nothing stands under the drums.
            frameOn ? null : { id: "words", label: "Words", value: `${good.size} / ${wsRows(wordSlideSize(data)).length}` },
            frameOn ? null : { id: "locked", label: "Locked", value: lockedRows.size },
            frameOn ? null : { id: "moves", label: "Moves", value: replay.moves },
            parOn && !frameOn ? { id: "par", label: "Par", value: data ? sliderParLine(data).full : undefined, tone: withinPar ? "gold" : "warn" } : null,
          ]}
        />
      </div>
      <div data-game-controls="actions" className="flex shrink-0 gap-3 px-2">
        {onPar ? <FinishStamp text="On par" sub={`${replay.moves} moves`} /> : null}
        <div className="word-moment-float top-0">
          <FoundWordMoment value={accepted} />
        </div>
        {play ? (
          <p data-slide-locks={Number.isFinite(locksLeft) ? locksLeft : "all"} aria-live="polite" className="flex h-11 w-28 items-center justify-center gap-1 text-center text-sm font-bold text-foreground">
            <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
            {Number.isFinite(locksLeft) ? `${locksLeft} padlock${locksLeft === 1 ? "" : "s"}` : "No limit"}
          </p>
        ) : <Button
          type="button"
          data-slide-action="undo"
          aria-label="Undo last move"
          title="Undo last move"
          disabled={frozen || !canUndo}
          onClick={() => push("U")}
          data-wa-btn="navy"
          className="h-11 w-28 rounded-xl font-display text-sm font-bold uppercase tracking-widest disabled:opacity-40"
        >
          <Undo2 className="h-4 w-4" aria-hidden="true" />
          Undo
        </Button>}
        <Button
          type="button"
          data-slide-action="reset"
          data-slide-reset-armed={resetArmed ? "" : undefined}
          aria-label={resetArmed ? "Tap again to reset the board" : play ? "Reset the board for one move" : "Reset the board"}
          title="Reset the board"
          disabled={frozen || !canUndo}
          onClick={() => push("X")}
          data-wa-btn={resetArmed ? "gold" : "navy"}
          className={`h-11 ${play ? "w-36" : "w-28"} rounded-xl font-display text-sm font-bold uppercase tracking-widest disabled:opacity-40`}
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          {play ? (
            <span className="flex flex-col leading-tight">
              {resetArmed ? "Reset?" : "Reset"}
              <span className="text-xs normal-case tracking-normal">costs 1 move</span>
            </span>
          ) : resetArmed ? "Reset?" : "Reset"}
        </Button>
      </div>
    </div>
  );
}

/** The player's final grid for an answer, as both reveals replay it. */
function replayMine(puzzle: WordSlidePuzzleData, answer: string | null | undefined) {
  const size = wordSlideSize(puzzle);
  return replayOf(puzzle, usesWordPlay(puzzle) ? decodeSliderActions(answer ?? "", size) : decodeSlideTokens(answer ?? "", size));
}

/** Row words the server has called words on this phone (its dictionary never ships): what a rev 8 result line may count. */
const serverWords = new Set<string>();

/**
 * Stage 12's shared finish: rows made into the dealt words ("3 of 5 rows"). Without the words (the public half at the
 * buzzer), the slides made.
 */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "wordslide") return null;
  const size = wordSlideSize(puzzle);
  const rows = wsRows(size);
  const replay = replayMine(puzzle, answer);
  // Which rows are words is the server's to say (the dictionary never ships): the buzzer counts the slides made.
  if (!puzzle.words?.length) return count(replay.moves, null, "slides made", { one: "slide made" });
  const left = puzzle.words.map((w) => w.toUpperCase());
  let made = 0;
  for (const r of rows) {
    const at = left.indexOf(markedRowWord(replay.grid, r, size));
    if (at < 0) {
      // wordSlideRev 8 pays any row that is a word, so the line counts the ones the server called words too.
      if (usesWordPlay(puzzle) && serverWords.has(markedRowWord(replay.grid, r, size))) made++;
      continue;
    }
    left.splice(at, 1);
    made++;
  }
  return count(made, rows.length, "rows");
}

/**
 * The Word overhaul's reveal (wordSlideRev 6+): the five dealt words as a solved grid (gold) and your final grid, one at
 * a time and large (the shared Solution / Yours switch), your rows that read as words in teal; the numbers the score is
 * made of: rows made, moves used and par (the proven fewest).
 */
function RevealOverhaul({ puzzle, myAnswer, myCorrect, validRows }: PuzzleRevealProps) {
  if (puzzle.type !== "wordslide") return null;
  const replay = replayMine(puzzle, myAnswer);
  const words = puzzle.words ?? [];
  const good = new Set<number>(wsRows(wordSlideSize(puzzle)).filter((r) => myCorrect || validRows?.includes(r)));
  // G2 (21 Nov 2026): the cell from the stage's width (the board's gaps, 6 px padding and 2 px edge each side); a level's
  // own grid side (D1) in place of Normal's five.
  const cell = stageCell(wordSlideSize(puzzle), (wordSlideSize(puzzle) - 1) * GAP + 16, 60);
  return (
    <div data-word-reveal="wordslide" data-wr-version="overhaul" className="wr">
      <RevealNumbers
        countAfterMs={200}
        items={[
          { id: "rows", label: "Rows made", value: `${good.size}/${wsRows(wordSlideSize(puzzle)).length}`, tone: myCorrect ? "gold" : undefined },
          { id: "moves", label: "Moves used", value: replay.moves, tone: myCorrect && replay.moves <= sliderParLine(puzzle).full ? "gold" : undefined },
          { id: "par", label: "Par (fewest)", value: puzzle.par },
        ]}
      />
      {usesWordPlay(puzzle) ? (
        // The December 2026 look carried into the reveal: the same drum, words mint.
        <BoardPair
          solution={<RevealDrum grid={[...words.join("")]} n={wordSlideSize(puzzle)} good={new Set(wsRows(wordSlideSize(puzzle)).map((_, i) => i))} links={puzzle.links} />}
          yours={
            <>
              <RevealDrum grid={replay.grid} n={wordSlideSize(puzzle)} good={good} links={puzzle.links} />
              <div data-wr-key="" className="wr-key">
                <span className="wr-key-item"><span className="reel-tile reveal-drum-key" data-reel-tone="mint" />A real word</span>
                <span className="wr-key-item"><span className="reel-tile reveal-drum-key" data-reel-tone="cream" />Not a word</span>
              </div>
            </>
          }
        />
      ) : <BoardPair
        solution={<Board grid={[...words.join("")]} cell={cell} good={new Set()} shut />}
        // Joe (15 Nov 2026): the key belongs to Yours only (the solution is all locked gold).
        yours={
          <>
            <Board grid={replay.grid} cell={cell} good={good} />
            <RevealKey items={[{ tone: "teal", label: "A real word" }, { tone: "black", label: "Not a word" }]} />
          </>
        }
      />}
    </div>
  );
}

function Reveal(props: PuzzleRevealProps) {
  if (overhaulReveal(props.puzzle)) return <RevealOverhaul {...props} />;
  return <RevealOlder {...props} />;
}

function RevealOlder({ timeLimitMs, puzzle, myAnswer, myCorrect, myMsRemaining, validRows }: PuzzleRevealProps) {
  if (puzzle.type !== "wordslide") return null;
  const replay = replayMine(puzzle, myAnswer);
  const words = puzzle.words ?? [];
  const good = new Set<number>(wsRows(wordSlideSize(puzzle)).filter((r) => myCorrect || validRows?.includes(r)));
  const elapsed = myMsRemaining === undefined ? null : ((timeLimitMs - myMsRemaining) / 1000).toFixed(1);
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-3 overflow-y-auto">
      <Board grid={replay.grid} cell={40} good={good} />
      {words.length > 0 && (
        <div className="flex flex-col items-center gap-0.5 font-mono text-base text-muted-foreground">
          {words.map((w) => (
            <span key={w}>{w}</span>
          ))}
        </div>
      )}
      {myCorrect ? null : (
        <p className="text-center font-mono text-base font-bold text-foreground">
          {solutionProgress(puzzle, myAnswer ?? "", validRows ? { validRows } : null)?.text ?? `${good.size} / 5 rows`}
        </p>
      )}
      <p className="text-center font-mono text-base text-muted-foreground">
        Par {puzzle.par} – you used {replay.moves}
      </p>
    </div>
  );
}

export const wordSlidePuzzle: PuzzleDefinition = {
  key: "wordslide",
  name: gameDisplayName("wordslide"),
  category: "word",
  timeLimitMs: WS_TIME_MS,
  revealMs: WS_REVEAL_MS,
  generate: () =>
     ({ type: "wordslide", grid: [..."HOUSEWATERSTONEPLANTLIGHT"], par: 6 }) satisfies WordSlidePuzzleData,
  check: () => false,
  revealHeading: "Your grid",
  IntroExample,
  Stage,
  Reveal,
  achieved,
  // The December 2026 looks build: the drum's own finish (wordSlideLook.tsx) and its brass token. The stored verdict decides.
  roundEnd: puzzleRoundEnd({ outcome: wordOutcome(), line: sliderLine, finishMs: SLIDER_FINISH_MS, Box: SliderTokenBox }),
};
(Stage as { silentWordChecks?: boolean }).silentWordChecks = SILENT_CHECKS;
