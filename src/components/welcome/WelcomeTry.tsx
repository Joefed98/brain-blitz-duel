/**
 * The welcome's lesson, "your go" (signed, 25 Dec 2026; docs/welcome.md): one real move on the real board, in the game's own
 * play screen, with no clock and nothing counted. Ascend's is the coming round's own board, as dealt, drawn by the game's own
 * stage, whose clock stands still; Blockzone's is a well set up for it (tryBoard.ts). Nothing here reaches the round: it
 * starts on Go, from its first moment, and the lesson's tap or drag is no part of it.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import { GameLayout, PhoneShell } from "@/components/duel/PhoneShell";
import { armStart } from "@/components/moments/startGate";
import { PracticeGameStage } from "@/components/practice/practiceRound";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { BF_CHECKPOINT_INTERVAL, BF_INPUT_MOVE, BLOCKFALL_REV_CASCADE, bfCheckpoint, type BfState } from "@/lib/arcade/blockfall";
import { BF_BG, BF_VIEW, bfNewView, blockfallArtGame, blockfallScene } from "@/lib/arcade/blockfall.renderer";
import { blockzoneLayout, drawBlockzoneNeon } from "@/lib/arcade/blockzoneNeon.renderer";
import { retroFoot, type FootSize } from "@/lib/arcade/retroFoot.renderer";
import { puzzleTimeLimitMs, usesArcadeClock } from "@/lib/duel/catalogue";
import { gameDisplayName } from "@/lib/duel/gameNames";
import type { PuzzleData } from "@/lib/duel/types";
import type { WelcomeKind } from "@/lib/firstOpen";
import { blockfallSounds } from "@/lib/fx/gameSounds";
import { puzzleLevel } from "@/lib/levels/levels";

import { Guide, type Box, type Find } from "./guide";
import { lessonDrawn } from "./held";
import { barCells, moveBar, tickTry, TRY_GAP, TRY_GAP_TOP, tryRun } from "./tryBoard";

/** The coin's own turn to gold is seen before the panel comes over it. */
const COIN_MS = 450;
/** The rows have lit before the panel comes. */
const ROWS_MS = 160;

/** "You get a minute.", "You get 90 seconds.": the round's own time. */
export function timeLine(ms: number): string {
  const seconds = Math.round(ms / 1000);
  return `You get ${seconds === 60 ? "a minute" : `${seconds} seconds`}.`;
}

/** Ascend's own stage on the coming board, its clock standing at nought. */
function AscendTry({ puzzle, done, onDone }: { puzzle: PuzzleData; done: boolean; onDone: () => void }) {
  const [at] = useState(() => Date.now());
  const root = useRef<HTMLDivElement | null>(null);
  // Only the lowest coin can be reached, by touch (the guide covers the rest) or by keyboard.
  useEffect(() => {
    const read = () => root.current?.querySelectorAll<HTMLElement>("[data-ascend-spot]").forEach((coin) => coin.toggleAttribute("inert", coin.dataset["ascendSpot"] !== "0"));
    read();
    const watch = new MutationObserver(read);
    if (root.current) watch.observe(root.current, { childList: true, subtree: true });
    return () => watch.disconnect();
  }, []);
  return (
    <div ref={root} className="contents">
      <PracticeGameStage
        steady={false}
        stateKey="welcome-try"
        practice
        puzzle={puzzle}
        phaseStartedAt={at}
        roundNow={() => at}
        now={at}
        locked={done}
        // Its first tap is the lesson's; it is counted nowhere.
        onDraftAnswer={onDone}
        onSubmit={() => undefined}
      />
    </div>
  );
}

const findCoin: Find = () => {
  const coin = document.querySelector('[data-ascend-spot="0"] .ascend-coin')?.getBoundingClientRect();
  return coin && coin.width > 0 ? { from: { x: coin.left, y: coin.top, w: coin.width, h: coin.height } } : null;
};

/** The set-up well, drawn by the game's own renderer in the game's own canvas; the stage's own run never ticks. */
function BlockzoneTry({ find, onDone }: { find: { current: Find }; onDone: () => void }) {
  const run = useRef(tryRun());
  const shown = useRef<FootSize>({ ...BF_VIEW });
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const started = useRef<{ x: number; y: number; cols: number } | null>(null);
  const last = useRef<number | null>(null);
  const told = useRef(false);
  const latest = useRef(onDone);
  latest.current = onDone;
  const foot = useMemo(
    () =>
      retroFoot<BfState>((ctx, state, size) => {
        if (!size.strip) {
          shown.current = size;
          canvas.current = ctx.canvas as HTMLCanvasElement;
        }
        drawBlockzoneNeon(ctx, state, size);
      }),
    [],
  );
  const layout = () => blockzoneLayout(shown.current.width, shown.current.height + (shown.current.foot ?? 0));
  find.current = () => {
    const at = canvas.current?.getBoundingClientRect();
    if (!at || at.width === 0) return null;
    const L = layout();
    const k = at.width / shown.current.width;
    const box = (col: number, row: number, cols: number, rows: number): Box => ({ x: at.left + (L.x + col * L.s) * k, y: at.top + (L.y + row * L.s) * k, w: cols * L.s * k, h: rows * L.s * k });
    const cells = barCells(run.current.state);
    return { from: box(cells[0]![0], Math.min(...cells.map(([, row]) => row)), 1, 4), to: box(TRY_GAP, TRY_GAP_TOP, 1, 4) };
  };
  const game = useMemo(() => {
    const base = blockfallArtGame(bfNewView(), BLOCKFALL_REV_CASCADE, "easy");
    const advance = () => {
      const now = performance.now();
      const ticks = last.current === null ? 0 : Math.min(6, Math.floor((now - last.current) * 0.06));
      if (last.current === null || ticks > 0) last.current = last.current === null || ticks === 6 ? now : last.current + ticks / 0.06;
      for (let i = 0; i < ticks; i++) tickTry(run.current);
      if (run.current.filled !== null && !told.current) {
        told.current = true;
        latest.current();
      }
    };
    return {
      ...base,
      step: (state: BfState) => state,
      isOver: () => false,
      score: () => 0,
      draw: (ctx: CanvasRenderingContext2D, _state: BfState, size: FootSize) => {
        advance();
        foot.draw(ctx, run.current.state, size);
      },
    };
  }, [foot]);
  // The game's own sounds, heard from the lesson's well.
  const sounds = useCallback(() => {
    const own = blockfallSounds();
    return { ...own, frame: () => own.frame(run.current.state, true) };
  }, []);
  const pointer = (kind: "down" | "move" | "up", wx: number, y: number): PointerPayload | null => {
    const { width, height } = shown.current;
    // The game's own measure of a drag: a column for every column drawn (puzzles/blockfall.tsx).
    const x = wx * (width / BF_VIEW.width) * (BF_VIEW.height / height);
    const cell = (layout().s * BF_VIEW.height) / height;
    if (kind === "down") started.current = { x, y, cols: 0 };
    const from = started.current;
    if (kind === "move" && from && Math.abs(x - from.x) >= Math.abs(y - from.y) * 0.7) {
      const cols = Math.trunc((x - from.x) / cell);
      moveBar(run.current, cols - from.cols);
      from.cols = cols;
    }
    if (kind === "up") started.current = null;
    return null;
  };
  return (
    <ArcadeCanvasStage
      diagKey="blockfall"
      label={`${gameDisplayName("blockfall")}: drag the block over the gap`}
      background={BF_BG}
      fitWorld
      fillSlot
      renderAtCanvasSize
      scene={(ctx, at) => {
        blockfallScene(ctx, at);
        foot.attach(ctx, at);
      }}
      seed={1}
      enabled
      locked={false}
      worldW={BF_VIEW.width}
      worldH={BF_VIEW.height}
      game={game}
      sounds={sounds}
      checkpoint={bfCheckpoint}
      interval={BF_CHECKPOINT_INTERVAL}
      encodeRun={() => ""}
      // The stage's own run never starts: nothing is ticked, logged, timed or sent.
      startHold={() => true}
      discrete
      inputKind={BF_INPUT_MOVE}
      pointer={pointer}
      keys={(kind, key) => {
        if (key !== "ArrowLeft" && key !== "ArrowRight") return false;
        if (kind === "down") moveBar(run.current, key === "ArrowLeft" ? -1 : 1);
        return true;
      }}
      onSubmit={() => undefined}
    />
  );
}

export function WelcomeTry({ kind, puzzle, onGo }: { kind: WelcomeKind; puzzle: PuzzleData; onGo: () => void }) {
  const [done, setDone] = useState(false);
  const [ready, setReady] = useState(false);
  const find = useRef<Find>(kind === "puzzle" ? findCoin : () => null);
  const look = useCallback<Find>(() => find.current(), []);
  const finish = useCallback(() => setDone(true), []);
  useEffect(() => {
    if (!done) return;
    const timer = window.setTimeout(() => setReady(true), kind === "puzzle" ? COIN_MS : ROWS_MS);
    return () => window.clearTimeout(timer);
  }, [done, kind]);
  // The board stays, as a picture, until the round's own first frame is under it (startGate.ts): no blank between them.
  const root = useRef<HTMLSpanElement | null>(null);
  useEffect(() => lessonDrawn, []);
  const arena = usesArcadeClock(puzzle.type);
  useLayoutEffect(
    () => () => {
      if (root.current) armStart(root.current, { arena, counted: false, ownClock: true });
    },
    [arena],
  );
  const lowest = puzzle.type === "numhunt" ? (puzzle.spots[0]?.n ?? 1) : 1;
  const count = puzzle.type === "numhunt" ? puzzle.spots.length : 0;
  const words =
    kind === "puzzle"
      ? { goal: "Tap the lowest number", tip: `Tap ${lowest}`, spoken: `Tap the lowest number, ${lowest}. No clock yet`, title: `Now all ${count}, lowest first` }
      : { goal: "Drag the block over the gap", tip: "Into the gap", spoken: "Drag the block over the gap, or press the right arrow key. No clock yet", title: "Now fill all the rows you can" };
  return (
    <>
      <PhoneShell constrained gameScreen play gameType={puzzle.type}>
        <GameLayout label="Practice" level={puzzleLevel(puzzle)} title={gameDisplayName(puzzle.type)} overlay={<span ref={root} hidden data-welcome-lesson="" />}>
          {kind === "puzzle" ? <AscendTry puzzle={puzzle} done={done} onDone={finish} /> : <BlockzoneTry find={find} onDone={finish} />}
        </GameLayout>
      </PhoneShell>
      <Guide
        kind={kind}
        find={look}
        onFound={lessonDrawn}
        goal={words.goal}
        tip={words.tip}
        spoken={words.spoken}
        done={done}
        ready={ready ? {
          title: words.title,
          // An arcade game's first three seconds are its count in, as the round's intro says (RoundIntro.tsx).
          time: timeLine(puzzleTimeLimitMs(puzzle) - (arena ? 3000 : 0)),
        } : null}
        onGo={onGo}
      />
    </>
  );
}
