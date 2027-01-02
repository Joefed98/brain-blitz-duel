import { sameLockedBoard } from "./sameLockedBoard";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { memo, useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

import { Button } from "@/components/ui/button";
import { useShownState, useStageState } from "@/lib/duel/stageState";
import {
  decodeTileGrid,
  encodeTileGrid,
  placedCount,
  TG_REVEAL_MS,
  TG_TIME_MS,
  tileGridSize,
  tileGridSizeOfCells,
  tileGridTiles,
  tileGridConnected,
  tileGridResultLine,
  tileGridRuns,
  tileGridWordCells,
} from "@/lib/duel/tileGrid";
import type { TileGridPuzzleData } from "@/lib/duel/types";
import { playLock, playWrong } from "@/lib/sound";
import { fx } from "@/lib/fx";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import type { PuzzleData } from "@/lib/duel/types";
import { count, type Achieved } from "@/lib/finish/achieved";
import { FoundWordMoment, type AcceptedWordMoment } from "@/components/puzzles/FoundWordMoment";
import { TAP_SLIP_PX } from "@/components/puzzles/touch";
import { goldPulse, playFinish, useWordFinish, wordCue, type FinishStep } from "@/components/puzzles/wordFinish";
import { useFrameFigure } from "@/components/frame/PuzzleFrame";
import { frameFinishes, useWordBoardFinish } from "@/components/puzzles/wordBoardFinish";
import { effectCue, stagger, stepCue, wordFx } from "@/components/puzzles/wordFx";

/** Stage 2 effects: a run becoming a word plays a chord that grows with it (3 letters to 7). */
const TG_WORD_CUES = ["tilegrid.word3", "tilegrid.word4", "tilegrid.word5", "tilegrid.word6", "tilegrid.word7"] as const;
import { useBeforePaint } from "@/components/puzzles/useBeforePaint";
import { useGameKeys } from "@/lib/desktop";
import { rightMoveFlash } from "@/lib/fx/gameToolkit";
import "@/polish-word/word-look.css";
import "@/polish-word/interlock.css";
import { BoardPair, RevealChips, RevealNumbers, cellCss, cellFont, stageCell, type CellSize } from "@/components/puzzles/WordReveal";
import { overhaulReveal } from "@/lib/duel/wordOverhaul";
import { HudPills } from "@/components/puzzles/HudPills";
import { Cross } from "lucide-react";
import { usesWordPlay } from "@/lib/duel/wordPlay/stamps";
import { encodeInterlock, filledCrossings, INTERLOCK_PLAY_MISS, type Crossing } from "@/lib/duel/wordPlay/interlock";
import { PlayActions, WordButton } from "@/components/frame/Placement";
import { easyDeal, WordScene } from "@/components/puzzles/wordScene/WordScene";
import { timed, useSceneEnd, wordOutcome } from "@/components/puzzles/wordScene/sceneEnd";
import { interlockLine } from "@/components/puzzles/wordScene/lines";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import { INTERLOCK_FINISH_MS, InterlockBoard, interlockPlace, KeystoneDominoBox, RackFront, rackLayout } from "./tileGridLook";

const GAP = 2;
/** The oak tray's padding top and bottom together (the redesign; interlock.css's 6 px each side, border-box). */
const OAK_PAD_Y = 12;
const TRAY_TILE = 44; // eight per row at 360px, with no overlapping targets
/**
 * Levels (D1, Joe 21 Nov 2026): a tray of more than 16 tiles (Hard's 19, Expert's 23) takes three rows of 40 px tiles,
 * the tray's height following its rows; Normal's 15 keep the two rows of 44 px exactly (no style on the tray).
 */
const TRAY_TILE_BIG = 40;
const TRAY_ROW_GAP = 4;
/** Reveal: two 7×7 grids side by side in 343px (375 phone), letters 14px. */
const REVEAL_CELL = 22;

function MiniGrid({ cells, cell = 20, font, gold }: { cells: string[]; cell?: CellSize; font?: number; /** Cells drawn gold (the overhaul's reveal). */ gold?: ReadonlySet<number> }) {
  return (
    <div
      className="grid rounded-md border border-border bg-card p-0.5"
      style={{ gridTemplateColumns: `repeat(${tileGridSizeOfCells(cells)}, ${cellCss(cell)})`, gap: 1 }}
    >
      {cells.map((letter, i) => (
        <span
          key={i}
          data-wa={letter ? "tile" : gold ? "well" : undefined}
          data-wa-tone={letter && gold?.has(i) ? "gold" : undefined}
          className={`word-letter-tile flex items-center justify-center rounded-[3px] font-display font-bold ${letter ? "bg-primary text-primary-foreground" : "bg-background/40"}`}
          style={{ height: cell, fontSize: font ?? cellFont(cell, 0.6) }}
        >
          {letter}
        </span>
      ))}
    </div>
  );
}

/** tileGridRev 6: a required crossing's hollow cross, filled once a real word runs each way through it (in the corner of a tile, or of the letter Hard asks for). */
function CrossMark({ filled, small }: { filled: boolean; small: boolean }) {
  return (
    <span className={`pointer-events-none absolute flex items-center justify-center ${small ? "right-0.5 top-0.5" : "inset-0"}`}>
      <Cross aria-label={filled ? "Cross filled" : "Cross to fill"} className={small ? "h-2.5 w-2.5 text-background" : "h-3/4 w-3/4 text-background"} fill={filled ? "currentColor" : "none"} strokeWidth={small ? 2.5 : 1.5} />
    </span>
  );
}

function IntroExample() {
  // CAT across, with the T going down into TOP.
  const cells = Array.from({ length: 9 }, () => "");
  cells[0] = "C";
  cells[1] = "A";
  cells[2] = "T";
  cells[5] = "O";
  cells[8] = "P";
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <div className="grid gap-1 rounded-lg border-2 border-border bg-card p-1" style={{ gridTemplateColumns: "repeat(3, 30px)" }}>
        {cells.map((letter, i) => (
          <span
            key={i}
            data-wa={letter ? "tile" : "well"}
            data-wa-tone={letter ? "gold" : undefined}
            className={`word-letter-tile flex h-[30px] items-center justify-center rounded font-display text-sm font-bold ${letter ? "bg-primary text-primary-foreground shadow-[inset_0_-3px_0_var(--opponent)]" : "bg-background/40"}`}
          >
            {letter}
          </span>
        ))}
      </div>
      <p className="text-center text-xs text-muted-foreground">CAT across, and its T starts TOP going down.</p>
    </div>
  );
}

/** Word checks here are background validation: the shared wrapper plays no verdict for them. */
const SILENT_CHECKS = true;
function Stage({ puzzle, phaseStartedAt, now, locked, onSubmit, onDraftAnswer, checkWord, stateKey = "tilegrid" }: PuzzleStageProps) {
  const data: TileGridPuzzleData | null = puzzle.type === "tilegrid" ? puzzle : null;
  /** Which tray tile sits in each cell, or null. */
  const [placed, setPlaced] = useStageState<(number | null)[]>(stateKey, "placed", () =>
    Array.from({ length: tileGridSize(data) ** 2 }, () => null),
  );
  /** tileGridRev 6 (wordPlay/interlock.ts): the full grids whose Done failed, sent with the answer. */
  const [failed, setFailed] = useStageState<string[]>(stateKey, "tgFailed", () => []);
  const [verdicts, setVerdicts] = useShownState<Record<string, boolean>>(stateKey, "verdicts", {});
  const [flash, setFlash] = useShownState<Set<number>>(stateKey, "flash", new Set());
  const [selected, setSelected] = useShownState<number | null>(stateKey, "selected", null);
  const [checking, setChecking] = useState(false);
  const [accepted, setAccepted] = useState<AcceptedWordMoment | null>(null);
  const lastTap = useRef<{ tile: number; time: number } | null>(null);
  const drag = useRef<{ tile: number; x: number; y: number; moved: boolean } | null>(null);
  const swallowClick = useRef(false);
  /** The tiles whose press in play has already counted as a tap. */
  const tapped = useRef(new Set<number>());
  const placedRef = useRef(placed);
  placedRef.current = placed;
  const lastWordAt = useRef(0);
  const submitted = useRef(false);
  const boardSpace = useRef<HTMLDivElement | null>(null);
  const [cellSize, setCellSize] = useState(40);
  const [cellHeight, setCellHeight] = useState(40);
  const [finished, setFinished] = useState(false);
  /** The empty square the tile in hand is over (the December 2026 look). */
  const [aim, setAim] = useState<number | null>(null);
  const scene = useSceneEnd("tilegrid");

  useBeforePaint(() => {
    const space = boardSpace.current;
    if (!space) return;
    // The Word overhaul: the size the space allows (a 44 px floor clipped the board on short screens), allow nine rows on short screens.
    const measure = () => {
      const n = tileGridSize(data);
      const inset = 12 + GAP * (n - 1);
      const height = (space.clientHeight - inset) / n;
      const width = Math.min((space.clientWidth - inset) / n, height * 1.12);
      setCellSize(Math.max(22, Math.floor(width)));
      setCellHeight(Math.max(22, Math.floor(Math.min(height, width * 1.24))));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(space);
    return () => observer.disconnect();
  }, []);

  const tray = data?.tray ?? [];
  const trayRows = Math.ceil(tileGridTiles(data) / 8);
  const bigTray = tileGridTiles(data) > 16;
  const cells = useMemo(() => placed.map((t) => (t === null ? "" : (tray[t] ?? ""))), [placed, tray]);
  const runs = useMemo(() => tileGridRuns(cells), [cells]);
  const gridText = encodeTileGrid(cells, tileGridSize(data));
  const play = !!data && usesWordPlay(data, "tilegrid");
  const encoded = play ? encodeInterlock(gridText, failed) : gridText;
  const crossings: readonly Crossing[] = data?.crossings ?? [];
  // Words light as they are built; on Expert only on Done, and (tileGridRev 6) while the board it checked stands.
  const lit = !data?.lightsOnDone || finished || (play && failed[failed.length - 1] === gridText);
  const holds = lit ? filledCrossings(cells, runs, crossings, (word) => verdicts[word] === true) : crossings.map(() => false);
  const runsRef = useRef(runs);
  runsRef.current = runs;

  useEffect(() => {
    onDraftAnswer?.(encoded);
  }, [encoded, onDraftAnswer]);

  // Runs already on the board when the stage opened (a reload) get no "correct" (display only).
  const openingWords = useRef<Set<string> | null>(null);
  if (openingWords.current === null) openingWords.current = new Set(runs.map((run) => run.word));
  const lockedNow = useRef(locked);
  lockedNow.current = locked;
  useEffect(() => {
    lockedNow.current = locked;
    return () => { lockedNow.current = true; };
  }, [locked]);

  // Live word feedback: each new run of three or more is checked on the server once.
  const pending = useRef(new Set<string>());
  const verify = useCallback(
    async (word: string): Promise<boolean> => {
      const cached = verdicts[word];
      if (cached !== undefined) return cached;
      if (!checkWord) return false;
      pending.current.add(word);
      const verdict = await checkWord(word, []).catch(() => ({ valid: false }));
      pending.current.delete(word);
      if (lockedNow.current || submitted.current) return false;
      setVerdicts((v) => ({ ...v, [word]: verdict.valid }));
      if (verdict.valid && !data?.lightsOnDone) setAccepted(previous => ({ word, points: "points" in verdict && typeof verdict.points === "number" ? verdict.points : 0, serial: (previous?.serial ?? 0) + 1 }));
      // A word the player built: the shared "correct" and its small burst, like the other word games.
      if (verdict.valid && !data?.lightsOnDone && !lockedNow.current && !openingWords.current?.has(word)) {
        fx.onCorrect();
        // Batch W (display only): the word's tiles get the toolkit's right-move glow.
        for (const run of runsRef.current)
          if (run.word === word) {
            run.cells.forEach((cell) => rightMoveFlash(boardSpace.current?.querySelector(`[data-tg-cell="${cell}"]`)));
            // Stage 2: the run lights tile by tile with a chord that grows with the word; two words at once a combo.
            stagger(run.cells.length, 45, (i) => wordFx("tap", boardSpace.current?.querySelector(`[data-tg-cell="${run.cells[i]}"]`), null, { silent: true }));
          }
        effectCue(stepCue(TG_WORD_CUES, word.length - 3));
        const at = Date.now();
        if (at - lastWordAt.current < 400) wordFx("combo", boardSpace.current?.querySelector("[data-word-cell]"), "tilegrid.combo", { count: 2 });
        lastWordAt.current = at;
      } else if (!verdict.valid && !data?.lightsOnDone && !lockedNow.current && !openingWords.current?.has(word)) {
        // A run that isn't a word: it stays faintly red while it stands, with one quiet note (no haptic: not a refusal).
        wordFx("wrong", null, "tilegrid.notword", { noHaptic: true });
      }
      return verdict.valid;
    },
    [checkWord, verdicts],
  );
  useEffect(() => {
    for (const run of runs) {
      if (run.word.length >= 3 && !(run.word in verdicts) && !pending.current.has(run.word)) void verify(run.word);
    }
  }, [runs, verdicts, verify]);

  useEffect(() => {
    if (!data || locked || submitted.current) return;
    if (now < phaseStartedAt + (data.timeLimitMs ?? TG_TIME_MS)) return;
    submitted.current = true;
    onSubmit(encoded);
  }, [now, phaseStartedAt, locked, data, encoded, onSubmit]);

  const goodCells = useMemo(
    () => (!lit ? new Set<number>() : tileGridWordCells(cells, (word) => verdicts[word] === true)),
    [cells, verdicts, lit],
  );
  // The Word overhaul: a run the server says is no word stays faintly red while it stands (it used to show only for
  // 0.7 s after Done). Cells also in a good word stay good.
  const badCells = useMemo(() => {
    const out = new Set<number>();
    for (const run of runs) if (lit && !finished && run.word.length >= 3 && verdicts[run.word] === false) run.cells.forEach((c) => out.add(c));
    for (const c of goodCells) out.delete(c);
    return out;
  }, [runs, verdicts, goodCells, lit, finished]);

  // A valid grid on Done: its words light up one after another (display only).
  useWordFinish(finished, () => {
    // The redesign: on the puzzle frame the board's own finish lights the words one by one (useWordBoardFinish).
    if (frameFinishes()) return;
    wordCue("tilegrid.finish");
    const words = runs.filter((run) => run.word.length >= 2);
    const gap = Math.min(240, 560 / Math.max(1, words.length - 1));
    const steps: FinishStep[] = words.flatMap((run, k) =>
      run.cells.map((cell, j) => ({
        el: boardSpace.current?.querySelector(`[data-tg-cell="${cell}"]`),
        keyframes: goldPulse(1.1),
        delay: Math.round(k * gap + j * 30),
        duration: 480,
      })),
    );
    // Stage 2: then the bonus counts up on the words pill.
    setTimeout(() => wordFx("countUp", document.querySelector('[data-hud-pills="tilegrid"] [data-hud-pill="words"]'), "tilegrid.bonus", { inGame: false }), Math.min(900, words.length * gap + 300));
    return playFinish(steps);
  });

  // The redesign (Joe's Word gallery, 14 Dec 2026): the words built are the frame's big figure, the tiles placed under
  // it (Expert, whose words light only on Done: the tiles placed). The answer's own word count stays on the server.
  const wordsBuilt = runs.filter((run) => run.word.length >= 3 && verdicts[run.word] === true).length;
  // The figure row (Joe's Word gallery, round 3): words built at the left (the answer's word count stays on the server,
  // so no "of"), tiles placed as a pill on the right. Expert, whose words light only on Done, counts them from Done on.
  // tileGridRev 6 draws no figure: the board, the rack and the crosses say it (the December 2026 look).
  const figureShown = useFrameFigure(
    data && !play
      ? {
          layout: "row",
          // tileGridRev 6: the required crosses filled, in place of the words built.
          ...(crossings.length ? { value: holds.filter(Boolean).length, of: crossings.length, unit: crossings.length === 1 ? "cross" : "crosses" } : { value: !lit ? 0 : wordsBuilt, unit: "words" }),
          side: [{ label: "Placed", value: `${placedCount(cells)}/${tileGridTiles(data)}` }],
        }
      : null,
  );
  // The finish on the board: a win lights the finished crossword's words one by one (the squares no word uses fade
  // back); at the buzzer the runs that aren't words and the tiles never placed are marked in the loss colour.
  const latestRuns = useRef(runs);
  latestRuns.current = runs;
  const latestVerdicts = useRef(verdicts);
  latestVerdicts.current = verdicts;
  const cellEl = (cell: number) => boardSpace.current?.querySelector(`[data-tg-cell="${cell}"]`);
  // The December 2026 look ends with its own signed finish (its roundEnd), which plays in place of these.
  useWordBoardFinish(play ? {} : {
    win: () => latestRuns.current.filter((run) => run.word.length >= 2).map((run) => run.cells.map(cellEl)),
    loss: () => {
      const bad = latestRuns.current.filter((run) => run.word.length >= 3 && latestVerdicts.current[run.word] !== true).map((run) => run.cells.map(cellEl));
      const left = Array.from(boardSpace.current?.parentElement?.querySelectorAll("[data-game-controls='tray'] [data-wa]") ?? []);
      return left.length ? [...bad, left] : bad;
    },
  });

  // Desktop keys: a letter selects (or deselects) the first tray tile with it, as tapping it does; Enter = Done.
  useGameKeys((kind, key, event) => {
    if (!data) return false;
    const used = /^[a-z]$/.test(key) || key === "Enter";
    if (!used || kind !== "down" || event.repeat) return used;
    if (key === "Enter") {
      if (!(frozen || checking) && allPlaced) void done();
      return true;
    }
    const tile = inTray.find((t) => (tray[t] ?? "").toLowerCase() === key);
    if (tile !== undefined && !frozen) setSelected((current) => current === tile ? null : tile);
    return true;
  });

  if (!data) return null;
  const frozen = locked || submitted.current || checking;
  const inTray = tray.map((_, i) => i).filter((i) => !placed.includes(i));
  /** Done needs every tray tile on the board; a shorter grid stays a draft, sent at the time-out. */
  const allPlaced = placedCount(cells) === tileGridTiles(data);


  const place = (tile: number, hit: number) => {
    // The board as it stands now: another finger may have placed a tile since this one was picked up.
    const now = placedRef.current;
    if (now[hit] !== null) return;
    const from = now.indexOf(tile);
    const next = [...now];
    if (from >= 0) next[from] = null;
    next[hit] = tile;
    setPlaced(next);
    setSelected(null);
    // Stage 2: the tile lands on its square with a wooden clack.
    requestAnimationFrame(() => wordFx("drop", boardSpace.current?.querySelector(`[data-tg-cell="${hit}"]`), "tilegrid.place"));
  };
  const returnToTray = (tile: number) => {
    const from = placedRef.current.indexOf(tile);
    if (from < 0) return;
    const next = [...placedRef.current]; next[from] = null;
    setPlaced(next); setSelected(null);
    wordFx("slide", null, "tilegrid.back");
  };
  const clearAll = () => {
    if (frozen) return;
    setPlaced(Array.from({ length: tileGridSize(data) ** 2 }, () => null));
    setSelected(null);
  };
  const tapPlaced = (tile: number) => {
    tapped.current.add(tile);
    const previous = lastTap.current;
    const isDouble = previous?.tile === tile && Date.now() - previous.time < 350;
    lastTap.current = isDouble ? null : { tile, time: Date.now() };
    if (isDouble) returnToTray(tile);
    else setSelected((current) => current === tile ? null : tile);
  };
  const tapLoose = (tile: number, lift: Element | null = null) => {
    tapped.current.add(tile);
    // Stage 2: picking a tile up lifts it with a shadow (it stays up until it is placed or put down).
    if (selected !== tile) wordFx("pickUp", lift, "tilegrid.pick");
    setSelected((current) => current === tile ? null : tile);
  };
  /**
   * Drag (the Word overhaul): a tile dragged from the tray or the board drops on an empty square, or, dragged off the
   * board onto the tray, goes back to it. A press within a thumb's slip is a tap (the click handlers stay as they are), and
   * so is one on a placed tile that never leaves its square.
   */
  const startDrag = (tile: number, event: ReactPointerEvent) => {
    if (frozen || event.button !== 0) return;
    const d = { tile, x: event.clientX, y: event.clientY, moved: false };
    const finger = event.pointerId, own = placedRef.current.indexOf(tile), was = selected;
    const pressed = event.currentTarget;
    let away = false;
    tapped.current.delete(tile);
    drag.current = d;
    const move = (e: PointerEvent) => {
      if (e.pointerId !== finger) return;
      if (d.moved || Math.hypot(e.clientX - d.x, e.clientY - d.y) <= TAP_SLIP_PX) {
        if (d.moved && squareAt(e.clientX, e.clientY) !== own) away = true;
        if (d.moved && play) setAim(emptyAt(e.clientX, e.clientY));
        return;
      }
      d.moved = true;
      away = squareAt(e.clientX, e.clientY) !== own;
      setSelected(d.tile);
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== finger) return;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      drag.current = null;
      setAim(null);
      if (e.type === "pointercancel") return;
      const hit = document.elementFromPoint(e.clientX, e.clientY);
      const home = own >= 0 && squareAt(e.clientX, e.clientY) === own;
      // A tap that ends over its tile's edge: the browser gives the tile no click.
      if (!d.moved) {
        if (pressed.contains(hit) || tapped.current.has(tile) || lockedNow.current || submitted.current) return;
        if (own >= 0) tapPlaced(tile);
        else tapLoose(tile);
        return;
      }
      swallowClick.current = true;
      window.setTimeout(() => { swallowClick.current = false; }, 0);
      if (home && !away) {
        if (lockedNow.current || submitted.current) return;
        setSelected(was);
        tapPlaced(tile);
        return;
      }
      dropAt(d.tile, hit);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };
  const squareAt = (x: number, y: number): number | null => {
    const at = document.elementFromPoint(x, y)?.closest?.("[data-tg-cell]")?.getAttribute("data-tg-cell");
    return at === null || at === undefined ? null : Number(at);
  };
  const emptyAt = (x: number, y: number): number | null => {
    const at = squareAt(x, y);
    return at === null || placedRef.current[at] !== null ? null : at;
  };
  const dropAt = (tile: number, hit: Element | null) => {
    if (frozen || lockedNow.current || submitted.current) return;
    const cellEl = hit?.closest?.("[data-tg-cell]");
    if (cellEl) {
      const at = Number(cellEl.getAttribute("data-tg-cell"));
      if (placedRef.current[at] === null) place(tile, at);
      else setSelected(null);
      return;
    }
    if (hit?.closest?.("[data-game-controls='tray']")) returnToTray(tile);
    else setSelected(null);
  };
  const done = async () => {
    if (frozen || checking || placedCount(cells) !== tileGridTiles(data)) return;
    setChecking(true);
    const results = await Promise.all(runs.map(async (run) => (run.word.length >= 3 ? verify(run.word) : false)));
    if (lockedNow.current || submitted.current) return;
    setChecking(false);
    if (placedRef.current !== placed) return;
    const bad = new Set<number>();
    runs.forEach((run, i) => {
      if (!results[i]) run.cells.forEach((c) => bad.add(c));
    });
    const connected = tileGridConnected(cells);
    if (!connected) cells.forEach((c, i) => c && bad.add(i));
    // tileGridRev 6: a required crossing without its two words (or its letter) fails the Done too.
    const real = new Set(runs.filter((_, i) => results[i]).map((run) => run.word));
    filledCrossings(cells, runs, crossings, (word) => real.has(word)).forEach((on, i) => on || bad.add(crossings[i]!.cell));
    if (bad.size === 0 && runs.length > 0 && placedCount(cells) === tileGridTiles(data)) {
      submitted.current = true;
      playLock();
      setFinished(true);
      onSubmit(encoded);
      return;
    }
    if (play) setFailed([...failed, gridText]);
    playWrong();
    setFlash(bad.size ? bad : new Set(cells.map((c, i) => (c ? i : -1)).filter((i) => i >= 0)));
    window.setTimeout(() => setFlash(new Set()), 700);
  };

  if (play) {
    const size = tileGridSize(data);
    const tapCell = (i: number) => {
      if (frozen || swallowClick.current) return;
      const tile = placed[i];
      if (tile !== null && tile !== undefined) tapPlaced(tile);
      else if (selected !== null) { setAim(null); place(selected, i); }
    };
    return (
      <WordScene game="tilegrid" attrs={scene.attrs} style={scene.style}>
        {({ w, h }) => {
          const at = interlockPlace(w, h, tileGridTiles(data), easyDeal(puzzle) ? size : undefined);
          const rack = rackLayout(at.w, at.rackH, inTray.length);
          return (
            <>
              <div ref={boardSpace} data-game-arena="board" data-tg-finished={finished ? "" : undefined} className="absolute" style={{ left: at.boardX, top: at.top, width: at.boardW, height: at.boardH }}>
                <InterlockBoard
                  cells={cells}
                  size={size}
                  looks={cells.map((letter, i) => !letter ? undefined : selected !== null && placed[i] === selected ? "picked" : flash.has(i) || badCells.has(i) ? "bad" : goodCells.has(i) ? "word" : undefined)}
                  aim={frozen || selected === null ? null : aim}
                  crossings={crossings}
                  holds={holds}
                  style={{ width: "100%", height: "100%" }}
                  onCellDown={(i, event) => { const tile = placed[i]; if (tile !== null && tile !== undefined) startDrag(tile, event); }}
                  onCell={tapCell}
                  onHover={setAim}
                  end={scene.end}
                  runs={runs}
                />
              </div>
              <div
                data-game-controls="tray"
                className="il-rack"
                style={{ left: at.x, top: at.rack, width: at.w, height: at.rackH }}
                onClick={(event) => {
                  if (frozen || selected === null || (event.target as Element).closest("[data-tg-loose]") || placed.indexOf(selected) < 0) return;
                  returnToTray(selected);
                }}
              >
                <RackFront end={scene.end} tiles={tileGridTiles(data)}>
                  <span aria-hidden="true" className="il-well" style={rack.well} />
                  {inTray.map((tile, i) => (
                    <span
                      key={tile}
                      data-tg-loose={tile}
                      data-bw-selected={selected === tile ? "" : undefined}
                      className="il-loose"
                      style={{ ...rack.at(i), fontSize: rack.font }}
                      onPointerDown={(event) => startDrag(tile, event)}
                      onClick={() => {
                        if (frozen || swallowClick.current) return;
                        tapLoose(tile);
                      }}
                    >
                      <span className="word-cap"><span>{tray[tile]}</span></span>
                    </span>
                  ))}
                </RackFront>
              </div>
              <div className="il-actions" style={{ top: at.buttons }}>
                <PlayActions>
                  <WordButton tone="walnut" disabled={frozen || placedCount(cells) === 0} onClick={clearAll}>Clear</WordButton>
                  <WordButton tone="amber" data-face="amber" disabled={frozen || checking || !allPlaced} title={allPlaced ? undefined : `Place all ${tileGridTiles(data)} tiles`} onClick={() => void done()}>Done</WordButton>
                </PlayActions>
                {scene.end && (scene.end.result === "loss" || scene.end.boxed) ? <span aria-hidden="true" data-t="" className="il-dusk" style={timed(300, 700)} /> : null}
              </div>
            </>
          );
        }}
      </WordScene>
    );
  }

  return (
    <div data-polish="tilegrid" data-word-polish="tilegrid" data-tg-row={figureShown ? "" : undefined} data-stage-column="1" className="flex min-h-0 flex-1 flex-col items-center gap-1">
      <div ref={boardSpace} data-game-arena="board" data-word-first="" className="relative flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden">
      <div
        data-tg-finished={finished ? "" : undefined}
        className="grid shrink-0 rounded-xl border-2 border-border bg-card p-1"
        style={{ gridTemplateColumns: `repeat(${tileGridSize(data)}, ${cellSize}px)`, gap: GAP }}
        aria-label={`${gameDisplayName("tilegrid")} board`}
      >
        {placed.map((tile, i) => {
          const letter = cells[i];
          const cross = crossings.findIndex((c) => c.cell === i);
          return (
            <span
              key={i}
              data-tg-cell={i}
              data-tg-cross={cross < 0 ? undefined : holds[cross] ? "filled" : "open"}
              data-word-cell={letter && goodCells.has(i) ? "true" : undefined}
              data-bw-slot={letter ? undefined : selected !== null ? "open" : "empty"}
              data-bw-selected={selected === tile && tile !== null ? "" : undefined}
              data-tg-bad={letter && badCells.has(i) ? "" : undefined}
              data-wa={letter ? "tile" : "well"}
              data-wa-tone={letter ? (flash.has(i) || badCells.has(i) ? "red" : selected === tile ? "sapphire" : goodCells.has(i) ? "gold" : "black") : undefined}
              onPointerDown={tile !== null ? (event) => startDrag(tile, event) : undefined}
              onClick={() => {
                if (frozen || swallowClick.current) return;
                if (tile !== null) tapPlaced(tile);
                else if (selected !== null) place(selected, i);
              }}
              className={`word-letter-tile interlock-cell relative flex items-center justify-center rounded-md font-display text-xl font-bold transition-colors ${
                letter
                  ? flash.has(i)
                    ? "bg-warn text-foreground"
                    : "bg-primary text-primary-foreground"
                  : selected !== null ? "bg-primary/15" : "bg-background/40"
              } ${selected === tile && tile !== null ? "ring-2 ring-primary shadow-[0_0_16px_var(--primary)]" : ""}`}
              style={{ height: cellHeight }}
            >
              {cross >= 0 ? <CrossMark filled={!!holds[cross]} small={!!letter || !!crossings[cross]!.letter} /> : null}
              {letter || (cross >= 0 && crossings[cross]!.letter ? <span className="text-background/60">{crossings[cross]!.letter}</span> : null)}
            </span>
          );
        })}
      </div>
      </div>
      <div onClick={(event) => {
        if (frozen || selected === null || event.target !== event.currentTarget || placed.indexOf(selected) < 0) return;
        returnToTray(selected);
      }} data-game-controls="tray" data-word-controls-first="" data-oak-tray="" data-tg-folded={finished && inTray.length === 0 ? "" : undefined} className="interlock-tray grid w-full shrink-0 grid-cols-8 justify-items-center" style={bigTray ? { height: trayRows * TRAY_TILE_BIG + (trayRows - 1) * TRAY_ROW_GAP + OAK_PAD_Y, gridAutoRows: TRAY_TILE_BIG } : undefined}>
        {inTray.map((tile) => (
          <span
            key={tile}
            data-bw-selected={selected === tile ? "" : undefined}
            data-wa="tile"
            data-wa-tone={selected === tile ? "sapphire" : "black"}
            onPointerDown={(event) => startDrag(tile, event)}
            onClick={(event) => {
              if (frozen || swallowClick.current) return;
              tapLoose(tile, event.currentTarget);
            }}
            className={`word-letter-tile flex items-center justify-center rounded-lg bg-primary font-display text-xl font-bold text-primary-foreground ${selected === tile ? "ring-2 ring-primary shadow-[0_0_16px_var(--primary)]" : ""}`}
            style={bigTray ? { width: TRAY_TILE_BIG, height: TRAY_TILE_BIG, minWidth: TRAY_TILE_BIG, minHeight: TRAY_TILE_BIG } : { width: TRAY_TILE, height: TRAY_TILE }}
          >
            {tray[tile]}
          </span>
        ))}
      </div>
      <div data-game-controls="actions" className="flex w-full shrink-0 items-center gap-2">
        <div className="word-moment-float top-0">
          <FoundWordMoment value={accepted} />
        </div>
        {/* Batch W live summary (display only): tiles placed and tiles in words, from what the board shows. */}
        {/* The Word overhaul: separate pills that fit at 375 px (the one line was cut off at 390 px). */}
        <div data-tg-hint="" data-live-summary="tilegrid" className="min-w-0 flex-1">
          <HudPills
            testId="tilegrid"
            className="justify-start"
            items={[
              { id: "placed", label: "Placed", value: `${placedCount(cells)}/${tileGridTiles(data)}` },
              { id: "words", label: "In words", value: goodCells.size, tone: "gold" },
              crossings.length > 0 ? { id: "crosses", label: "Crosses", value: `${holds.filter(Boolean).length}/${crossings.length}` } : null,
              badCells.size > 0 ? { id: "bad", label: "Not words", value: badCells.size, tone: "warn" } : null,
            ]}
          />
        </div>
        <Button
          type="button"
          variant="ghost"
          disabled={frozen || placedCount(cells) === 0}
          onClick={clearAll}
          data-wa-btn="navy"
          className="ml-auto h-11 w-20 shrink-0 font-display font-bold uppercase tracking-widest"
        >
          Clear
        </Button>
        <Button
          type="button"
          disabled={frozen || checking || !allPlaced}
          title={allPlaced ? undefined : `Place all ${tileGridTiles(data)} tiles`}
          onClick={() => void done()}
          data-wa-btn="gold"
          className={`h-11 w-24 shrink-0 font-display font-bold uppercase tracking-widest ${play ? "flex-col gap-0" : ""}`}
        >
          Done
          {/* tileGridRev 6: what a Done that fails costs, on the control. */}
          {play ? <span className="text-xs font-semibold normal-case tracking-normal">Fail: −{INTERLOCK_PLAY_MISS}</span> : null}
        </Button>
      </div>
    </div>
  );
}

/**
 * The Word overhaul's reveal (tileGridRev 4+): the dealt crossword (gold) and your grid, one at a time and large (the
 * shared Solution / Yours switch), your big words gold on it; the numbers the score is made of: tiles placed, tiles in
 * real words and the big-word points, and the big words themselves as chips.
 */
function RevealOverhaul({ puzzle, myAnswer, myExtra }: PuzzleRevealProps) {
  if (puzzle.type !== "tilegrid") return null;
  const mine = decodeTileGrid(myAnswer ?? "", tileGridSize(puzzle));
  const num = (k: string) => (typeof myExtra?.[k] === "number" ? (myExtra[k] as number) : null);
  const bigWords = Array.isArray(myExtra?.["bigWords"]) ? (myExtra["bigWords"] as unknown[]).map(String) : [];
  // tileGridRev 6: the words of the group that counted, instead of the big ones.
  const goldWords = Array.isArray(myExtra?.["groupWords"]) ? (myExtra["groupWords"] as unknown[]).map(String) : bigWords;
  const bigCells = new Set(tileGridRuns(mine).filter((r) => goldWords.includes(r.word)).flatMap((r) => r.cells));
  const inWords = num("countedTiles") ?? num("wordTiles");
  // G2 (21 Nov 2026): the cell from the stage's width (seven columns, 1 px gaps, the grid's 2 px padding and 1 px edge);
  // a level's own board side (D1: 6 or 8) in place of Normal's seven.
  const side = tileGridSize(puzzle);
  const cell = stageCell(side, (side - 1) + 6, 52);
  const solution = puzzle.solution ?? [];
  return (
    <div data-word-reveal="tilegrid" data-wr-version="overhaul" className="wr">
      <RevealNumbers
        items={[
          { id: "placed", label: "Tiles placed", value: `${placedCount(mine)}/${tileGridTiles(puzzle)}` },
          inWords !== null ? { id: "in-words", label: "Tiles in words", value: `${inWords}/${tileGridTiles(puzzle)}`, tone: inWords === tileGridTiles(puzzle) ? "gold" : undefined } : null,
          num("bigWordPoints") !== null ? { id: "big", label: "Big-word points", value: num("bigWordPoints"), tone: (num("bigWordPoints") ?? 0) > 0 ? "gold" : undefined } : null,
          num("crossings") !== null ? { id: "crosses", label: "Crosses filled", value: `${num("crossings")}/${puzzle.crossings?.length ?? 0}`, tone: num("crossings") === puzzle.crossings?.length ? "gold" : undefined } : null,
        ]}
      />
      {usesWordPlay(puzzle, "tilegrid") ? (
        // The December 2026 look carried into the reveal: the same bench, mint under the words that counted.
        <BoardPair
          solution={<InterlockBoard cells={solution} size={side} looks={solution.map((letter) => (letter ? "word" : undefined))} crossings={puzzle.crossings ?? []} holds={(puzzle.crossings ?? []).map(() => true)} style={{ width: stageCell(1, 0, 340), aspectRatio: "1 / 1.06", ["--puzzle-cell-radius" as string]: "7px" }} />}
          yours={<InterlockBoard cells={mine} size={side} looks={mine.map((letter, i) => (letter && bigCells.has(i) ? "word" : undefined))} crossings={puzzle.crossings ?? []} holds={filledCrossings(mine, tileGridRuns(mine), puzzle.crossings ?? [], (word) => goldWords.includes(word))} style={{ width: stageCell(1, 0, 340), aspectRatio: "1 / 1.06", ["--puzzle-cell-radius" as string]: "7px" }} />}
        />
      ) : <BoardPair
        solution={<MiniGrid cells={solution} cell={cell} gold={new Set(solution.map((l, i) => (l ? i : -1)).filter((i) => i >= 0))} />}
        yours={<MiniGrid cells={mine} cell={cell} gold={bigCells} />}
      />}
      {bigWords.length > 0 ? <RevealChips id="big-words" items={bigWords.map((w) => ({ text: w, kind: "longest" as const }))} /> : null}
    </div>
  );
}

/** Stage 12's shared finish: tiles placed on the grid ("12 of 15 tiles"), the reveal's own count. */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "tilegrid") return null;
  // Which runs are words is the server's to say (the dictionary never ships): the tiles placed, said as such.
  return count(placedCount(decodeTileGrid(answer ?? "", tileGridSize(puzzle))), tileGridTiles(puzzle), "tiles placed", { one: "tile placed" });
}

function Reveal(props: PuzzleRevealProps) {
  if (overhaulReveal(props.puzzle)) return <RevealOverhaul {...props} />;
  return <RevealOlder {...props} />;
}

function RevealOlder({ puzzle, myAnswer, myCorrect, myExtra }: PuzzleRevealProps) {
  if (puzzle.type !== "tilegrid") return null;
  const mine = decodeTileGrid(myAnswer ?? "", tileGridSize(puzzle));
  const count = placedCount(mine);
  // The stored extra says what counted; a finish is all fifteen in a valid grid (display only).
  const storedPlaced = myExtra?.["placed"];
  const storedValid = myExtra?.["valid"];
  const storedWords = myExtra?.["wordTiles"];
  const storedCounted = myExtra?.["countedTiles"];
  const line = tileGridResultLine({
    placed: typeof storedPlaced === "number" ? storedPlaced : count,
    valid: typeof storedValid === "boolean" ? storedValid : myCorrect,
    wordTiles: typeof storedWords === "number" ? storedWords : null,
    countedTiles: typeof storedCounted === "number" ? storedCounted : null,
  }, tileGridTiles(puzzle));
  return (
    <div data-word-reveal="tilegrid" className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-3 overflow-y-auto">
      <div className="flex flex-wrap justify-center gap-3">
        <div className="flex flex-col items-center gap-1">
          <span className="text-xs uppercase tracking-widest text-muted-foreground">Yours</span>
          <MiniGrid cells={mine} cell={REVEAL_CELL} font={14} />
        </div>
        {puzzle.solution && (
          <div className="flex flex-col items-center gap-1">
            <span className="text-xs uppercase tracking-widest text-muted-foreground">One solution</span>
            <MiniGrid cells={puzzle.solution} cell={REVEAL_CELL} font={14} />
          </div>
        )}
      </div>
      <p className={`text-balance text-center font-mono text-base font-bold ${line.finish ? "text-primary" : "text-foreground"}`}>
        {line.text}
      </p>
    </div>
  );
}

export const tileGridPuzzle: PuzzleDefinition = {
  key: "tilegrid",
  name: gameDisplayName("tilegrid"),
  category: "word",
  timeLimitMs: TG_TIME_MS,
  revealMs: TG_REVEAL_MS,
  generate: () => ({ type: "tilegrid", tray: [..."PLANETSCOMLEXBN"] }) satisfies TileGridPuzzleData,
  check: () => false,
  revealHeading: "Your grid",
  IntroExample,
  Stage: memo(Stage, sameLockedBoard),
  Reveal,
  achieved,
  roundEnd: puzzleRoundEnd({ outcome: wordOutcome(), line: interlockLine, finishMs: INTERLOCK_FINISH_MS, Box: KeystoneDominoBox }),
};
(tileGridPuzzle.Stage as { silentWordChecks?: boolean }).silentWordChecks = SILENT_CHECKS;
