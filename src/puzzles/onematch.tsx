/**
 * One Match (Logic, oneMatchRev 2, Dec 2026): five boards of bombs, one burning match each. A bomb sends its blast out of its
 * own sides, and each blast sets off the first bomb in its way; find the one bomb that starts the chain that clears the
 * board, drag the match to it and let go. On Hard and Expert one bomb is loose and turns with a tap, and on Expert two burn
 * slowly, so the order things blow in matters. The sim is lib/arcade/onematch.ts; the server replays the log against the
 * stored boards and keeps its own score.
 */
import { useEffect, useMemo, useRef, useState } from "react";

import { ArcadeCanvasStage } from "@/components/puzzles/ArcadeCanvasStage";
import { looksEndSeconds } from "@/components/puzzles/attention/looksEnd";
import { reducedMotion } from "@/lib/arcade/art.renderer";
import type { CanvasSize } from "@/lib/arcade/engine";
import { drawingLive, finishPlaqueAge } from "@/lib/arcade/finishPlaque.renderer";
import { gameSheet } from "@/lib/arcade/gameSheets.renderer";
import {
  omBeatTicks,
  omAdvanceTap,
  OM_CHECKPOINT_INTERVAL,
  OM_INPUT,
  omBombs,
  ONE_MATCH_REV,
  oneMatchCheckpoint,
  oneMatchGameFor,
  oneMatchIsOver,
  oneMatchScore,
  type OneMatchBoard,
  type OneMatchLevel,
  type OneMatchState,
} from "@/lib/arcade/onematch";
import { arenaFrame, cancelArenaFrame } from "@/lib/battery";
import { omAim, omCancel, omKey } from "@/lib/arcade/onematchControls";
import { dealOneMatch, omTries } from "@/lib/arcade/onematchDeal";
import { drawOneMatch, drawOneMatchExample, drawOneMatchReveal, ONE_MATCH_FINISH_MS, ONE_MATCH_SHEETS, oneMatchOutcome, oneMatchScene } from "@/lib/arcade/onematch.renderer";
import { OM_H, OM_LEAD, OM_W, omBoardPoint, oneMatchView } from "@/lib/arcade/onematchView";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { encodeOneMatchRun, ONEMATCH_TIME_MS, replayOneMatchRun, type OneMatchPuzzleData } from "@/lib/duel/onematch";
import type { PuzzleData } from "@/lib/duel/types";
import type { Level } from "@/lib/levels/levels";
import { count, type Achieved } from "@/lib/finish/achieved";
import { roundEndNow } from "@/lib/roundEnd/moment";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { playSlotOr } from "@/lib/sound";

import { oneMatchLine } from "./newGameLines";
import { OneMatchBoxView } from "./onematchBox";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";

const BG = "#050a1c";

/* ---------------------------------- Intro ---------------------------------- */

/** The first blast goes right. The return blast crosses the gap it left. */
const EXAMPLE: OneMatchBoard = { w: 4, h: 4, cells: [0, 0, 0, 0, 4, 2, 8, 0, 1, 0, 0, 0, 0, 0, 0, 0] };

// Each has one solution. On Expert the short branch must vanish before the violet bomb sends its blast down.
const TURN_EXAMPLE: OneMatchBoard = { w: 4, h: 4, cells: [0, 0, 0, 0, 4, 2, 20, 0, 1, 0, 0, 0, 0, 0, 0, 0] };
const SLOW_EXAMPLE: OneMatchBoard = { w: 4, h: 4, cells: [0, 0, 0, 0, 0, 6, 36, 0, 33, 2, 20, 0, 0, 0, 1, 0] };

function IntroExample({ level }: { level?: Level | null }) {
  const board = level === "expert" ? SLOW_EXAMPLE : level === "hard" ? TURN_EXAMPLE : EXAMPLE;
  const canvas = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    const ratio = Math.min(2, arcadeCanvasRatio());
    ctx.canvas.width = Math.round(390 * ratio);
    ctx.canvas.height = Math.round(454 * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const still = reducedMotion();
    let last = performance.now();
    let age = 0;
    let frame = 0;
    let tries = 0;
    const paint = (now: number) => {
      if (now - last >= 32 || !tries) {
        const spin = board !== EXAMPLE;
        const slow = board === SLOW_EXAMPLE;
        age = (age + Math.min(80, now - last)) % (slow ? 5570 : spin ? 4610 : 3840);
        last = now;
        const turning = spin && !still && age < 1230;
        const turns = spin && (still || age >= 930) ? 1 : 0;
        const swing = turning && turns ? 1 - (age - 930) / 300 : 0;
        const beat = still ? -1 : (age - (spin ? 2420 : 1670)) / 535;
        drawOneMatchExample(ctx, board, 5, beat, turns, swing, turning);
        if (spin) {
          ctx.fillStyle = "#fff1ca";
          ctx.font = "bold 19px system-ui";
          ctx.textAlign = "center";
          ctx.fillText(slow && !turning ? "Violet waits two extra beats" : "Tap gold to turn", 195, 439);
        }
        tries++;
        if (still && (tries > 100 || ONE_MATCH_SHEETS.every((name) => gameSheet(name)))) return;
      }
      frame = arenaFrame(paint, 10_000);
    };
    paint(last);
    return () => cancelArenaFrame(paint, frame);
  }, [board]);
  return (
    <canvas
      ref={canvas}
      width={780}
      height={908}
      className="block w-full"
      role="img"
      aria-label={board === SLOW_EXAMPLE
        ? "Turn gold once. Violet waits until the bomb below has gone, then fires through the gap."
        : board === TURN_EXAMPLE ? "Turn gold once so it fires back through the gap after the middle bomb goes."
        : "Light the middle bomb. The right bomb fires back through the gap, reaching the two on the left."}
    />
  );
}

/* ---------------------------------- Stage ---------------------------------- */

/** The sound observer: the loose bomb's turn, the match touching down, each bomb as it goes, the board's end. Display only. */
function oneMatchSounds() {
  let seen: { board: number; turns: number; focus: number; missed: number; burning: boolean; gone: number; told: boolean; out: boolean } | null = null;
  return {
    frame(s: OneMatchState, _running: boolean) {
      const beat = s.burn ? Math.floor(s.burn.t / omBeatTicks(s)) : 0;
      const gone = s.burn ? s.burn.chain.when.reduce((n, q) => n + (q >= 0 && q <= beat ? 1 : 0), 0) : 0;
      const now = { board: s.i, turns: s.turns, focus: s.focus ?? -1, missed: s.miss?.tick ?? -1, burning: s.burn !== null, gone, told: false, out: s.out > 0 };
      if (seen && seen.board === now.board) {
        now.told = seen.told;
        if (now.turns !== seen.turns) playSlotOr("onematch.turn", "shared.celebrate.countTick", 0.4);
        else if (now.focus >= 0 && now.focus !== seen.focus) playSlotOr("onematch.turn", "shared.celebrate.countTick", 0.22);
        if (now.missed >= 0 && now.missed !== seen.missed) playSlotOr("onematch.short", "shared.celebrate.zap", 0.2);
        if (now.burning && !seen.burning) playSlotOr("onematch.light", "shared.celebrate.crackle1", 0.5);
        // Each bomb a little higher than the last, so a long chain climbs.
        if (now.gone > seen.gone) playSlotOr("onematch.blast", "shared.celebrate.crackle1", 0.65, Math.min(1.7, 0.85 + 0.05 * now.gone), true);
        if (s.burn && !now.told && beat > s.burn.chain.beats) {
          now.told = true;
          const board = s.boards[s.i];
          if (board && s.burn.chain.count === omBombs(board)) playSlotOr("onematch.lot", "shared.celebrate.chime", 0.8);
          else playSlotOr("onematch.short", "shared.celebrate.zap", 0.4);
        }
        if (now.out && !seen.out) playSlotOr("onematch.out", "shared.celebrate.zap", 0.4);
      }
      seen = now;
    },
    stop() {},
  };
}

/** One live frame; once the run is over its finish plays, on the shared round end's clock or from the first frame after. */
function drawStage(ctx: CanvasRenderingContext2D, s: OneMatchState, size: CanvasSize): void {
  const outcome = oneMatchOutcome(s);
  const shared = roundEndNow("onematch");
  const full = ONE_MATCH_FINISH_MS[outcome.result] / 1000;
  const still = reducedMotion();
  const seconds = !oneMatchIsOver(s) ? 0 : shared ? looksEndSeconds(shared, ONE_MATCH_FINISH_MS, performance.now()) : still ? full : finishPlaqueAge(ctx, s.tick, "onematch") / 1000;
  drawOneMatch(ctx, s, { size, still, end: { outcome: (shared?.outcome ?? outcome).result, s: Math.min(full, seconds) } });
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: OneMatchPuzzleData | null = puzzle.type === "onematch" ? puzzle : null;
  const level: OneMatchLevel = data?.level ?? "normal";
  const boards = data?.boards;
  const rev = data?.oneMatchRev;
  const modern = (rev ?? 1) >= 2;
  const waiting = useRef(false);
  const keyQueue = useRef<{ key: string; index: number; waiting: boolean }[]>([]);
  /** The play area as last drawn (CSS px) and the board in it: a touch is worked out through the same view. */
  const area = useRef<CanvasSize>({ width: OM_W, height: OM_H });
  const on = useRef<OneMatchBoard | null>(null);
  const game = useMemo(() => {
    const g = oneMatchGameFor(level, boards ?? [], rev);
    return {
      ...g,
      draw: (ctx: CanvasRenderingContext2D, s: OneMatchState, size: CanvasSize) => {
        area.current = { width: size.width, height: size.height };
        waiting.current = !!(s.burn || s.out);
        on.current = s.boards[Math.min(s.i, s.boards.length - 1)] ?? null;
        drawingLive(() => drawStage(ctx, s, size));
      },
    };
  }, [level, boards, rev]);
  useEffect(() => ONE_MATCH_SHEETS.forEach((name) => gameSheet(name)), []);
  /** The finger down: where, and whether it has moved enough to be carrying the match. */
  const touch = useRef<{ x: number; y: number; at: number; carry: boolean; board: OneMatchBoard; waiting: boolean } | null>(null);
  /** Where the match is now, sent on the next tick (one a tick, the newest). */
  const carried = useRef<{ k: number; a: number; b: number; c: number } | null>(null);
  if (!data) return null;
  return (
    <ArcadeCanvasStage
      diagKey="onematch"
      label={modern ? "One Match. Arrows trace, Enter lights or advances, R turns the loose bomb." : `${gameDisplayName("onematch")} board`}
      background={BG}
      seed={data.seed}
      enabled
      locked={locked}
      worldW={OM_W}
      worldH={OM_H}
      fitWorld
      fillSlot
      wholeSlot
      renderAtCanvasSize
      scene={oneMatchScene}
      game={game}
      checkpoint={oneMatchCheckpoint}
      interval={OM_CHECKPOINT_INTERVAL}
      encodeRun={encodeOneMatchRun}
      liveScore={oneMatchScore}
      inputKind={OM_INPUT}
      sounds={oneMatchSounds}
      endHoldMs={(s) => (reducedMotion() ? 900 : ONE_MATCH_FINISH_MS[oneMatchOutcome(s).result])}
      discrete
      keys={(kind, key, _send, s, event) => {
        if (!modern || !["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Enter", " ", "Escape", "r", "R"].includes(key)) return false;
        if (kind === "down" && (!event.repeat || key.startsWith("Arrow")) && !touch.current && keyQueue.current.length < 4) {
          keyQueue.current.push({ key, index: s.i, waiting: !!(s.burn || s.out) });
        }
        return true;
      }}
      discreteTick={(s) => {
        // Resolve against the current tick, including fast arrow + Enter pairs between two paints.
        const q = keyQueue.current.shift();
        if (q && q.index === s.i && q.waiting === !!(s.burn || s.out)) return omKey(s, q.key);
        const next = carried.current;
        carried.current = null;
        return !modern || s.boards[s.i] === on.current ? next : null;
      }}
      pointer={(kind, x, y, at) => {
        const board = on.current;
        if (!board) return null;
        // The stage hands over a touch as a share of the whole play area; the board sits in it through one view.
        const { width, height } = area.current;
        const v = oneMatchView(width, height, board.w, board.h);
        const px = ((x / OM_W) * width - v.ox) / v.k;
        const py = ((y / OM_H) * height - v.oy) / v.k;
        if (kind === "down") {
          keyQueue.current = [];
          touch.current = { x: px, y: py, at, carry: false, board, waiting: waiting.current };
          return null;
        }
        const from = touch.current;
        if (!from) return null;
        const gone = Math.hypot(px - from.x, py - from.y);
        if (modern) {
          // The lit cell is the cell under the finger at release, even if a short drag had no move event.
          const aim = (c: number) => ({ k: OM_INPUT, ...omAim(board, omBoardPoint(v, board.w, board.h, px, py)), c });
          if (gone >= 9) from.carry = true;
          const same = board === from.board && from.waiting === waiting.current;
          if (kind === "move") {
            if (same && !from.waiting && from.carry) carried.current = aim(1);
            return null;
          }
          touch.current = null;
          carried.current = null;
          if (!same) return null;
          if (from.waiting) return from.carry ? null : omAdvanceTap();
          return aim(from.carry ? 0 : 2);
        }
        // The head draws ahead of the thumb over the first stretch, so it is never under it.
        const send = (lead: number, c: number) => ({ k: OM_INPUT, ...omBoardPoint(v, board.w, board.h, px, py - lead), c });
        const lead = OM_LEAD * Math.min(1, 0.35 + gone / 60);
        if (kind === "move") {
          if (!from.carry && gone < 9) return null;
          from.carry = true;
          carried.current = send(lead, 1);
          return null;
        }
        touch.current = null;
        carried.current = null;
        if (from.carry) return send(lead, 0);
        return at - from.at < 500 ? send(0, 2) : null;
      }}
      cancelPointer={() => {
        // A touch the phone took away lights nothing: the match is let go well off the board.
        keyQueue.current = [];
        carried.current = touch.current?.carry ? omCancel() : null;
        touch.current = null;
      }}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

/* ---------------------------------- Reveal --------------------------------- */

interface RevealRow {
  board: OneMatchBoard;
  blown: number;
  of: number;
  start: number;
  turns: number;
  /** The bomb that clears it, and the loose bomb's turns when it does. */
  win: { start: number; turns: number };
}

/** The five boards after the round: what the player's own match left, and the bomb that took the lot. */
export function oneMatchRows(puzzle: OneMatchPuzzleData, answer: string): RevealRow[] {
  const run = replayOneMatchRun(puzzle, answer);
  return puzzle.boards.map((board, i) => {
    const bombs = omBombs(board);
    const win = omTries(board).find((t) => t.count === bombs) ?? { start: -1, turns: 0 };
    const mine = run.board[i];
    return { board, blown: mine?.blown ?? 0, of: bombs, start: mine?.start ?? -1, turns: mine?.turns ?? 0, win: { start: win.start, turns: win.turns } };
  });
}

function BoardPicture({ row, mine }: { row: RevealRow; mine: boolean }) {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    let left = 40;
    let timer = 0;
    const paint = () => {
      const ratio = arcadeCanvasRatio();
      const w = el.clientWidth || 100;
      const h = el.clientHeight || 130;
      el.width = Math.round(w * ratio);
      el.height = Math.round(h * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, w, h);
      drawOneMatchReveal(ctx, row.board, w, h, { start: row.start, turns: mine ? row.turns : row.win.turns, mine, ring: mine ? -1 : row.win.start });
      // Again as the pictures arrive.
      if (left-- > 0 && !ONE_MATCH_SHEETS.every((name) => gameSheet(name))) timer = window.setTimeout(paint, 120);
    };
    paint();
    const resize = new ResizeObserver(() => {
      window.clearTimeout(timer);
      paint();
    });
    resize.observe(el);
    return () => {
      resize.disconnect();
      window.clearTimeout(timer);
    };
  }, [row, mine]);
  return <canvas ref={canvas} className="block w-full" style={{ aspectRatio: `${row.board.w + 0.62} / ${row.board.h + 0.9}` }} aria-hidden="true" />;
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  const data = puzzle.type === "onematch" ? puzzle : null;
  const rows = useMemo(() => {
    if (!data) return null;
    try {
      return oneMatchRows(data, myAnswer ?? "");
    } catch {
      return null;
    }
  }, [data, myAnswer]);
  const [solution, setSolution] = useState(false);
  if (!rows) return null;
  const clean = rows.filter((r) => r.blown === r.of).length;
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center gap-2" data-onematch-reveal="">
      <div className="flex w-full flex-wrap items-start justify-center gap-x-2 gap-y-3" style={{ maxWidth: 380 }}>
        {rows.map((row, i) => (
          <figure key={i} className="m-0 flex flex-col items-center" style={{ width: "calc((100% - 16px) / 3)" }} aria-label={solution
              ? `Board ${i + 1}. Turn ${row.win.turns} times. Light row ${Math.floor(row.win.start / row.board.w) + 1}, column ${row.win.start % row.board.w + 1}.`
              : `Board ${i + 1}. ${row.blown} of ${row.of} bombs.`}>
            <BoardPicture row={row} mine={!solution} />
            <figcaption className="text-center text-sm font-semibold" style={{ color: row.blown === row.of ? "var(--jz-gold-ink)" : "var(--jz-text-2)" }}>
              {solution ? row.win.turns ? `Turn ×${row.win.turns}` : `Board ${i + 1}` : `${row.blown} of ${row.of}`}
            </figcaption>
          </figure>
        ))}
      </div>
      {clean === rows.length ? (
        <p className="text-center text-sm font-semibold text-foreground">Every board cleared</p>
      ) : (
        <button
          type="button"
          className="min-h-11 rounded-full border border-border px-4 py-2 text-center text-sm font-semibold text-foreground"
          onClick={() => setSolution((show) => !show)}
        >
          {solution ? "Show my matches" : "Show the winning starts"}
        </button>
      )}
    </div>
  );
}

/* ------------------------------- Definition -------------------------------- */

let practiceDeal: OneMatchPuzzleData | null = null;
/** A practice round when no room deals one: the fixed seed 1 Normal boards (the same proof as a room's deal). */
function practiceRound(): OneMatchPuzzleData {
  practiceDeal ??= { type: "onematch", oneMatchRev: ONE_MATCH_REV, seed: 1, boards: dealOneMatch(1, "normal") };
  return practiceDeal;
}

function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "onematch") return null;
  const result = replayOneMatchRun(puzzle, answer);
  return count(result.blown, result.of, "bombs", { one: "bomb" });
}

export const oneMatchPuzzle: PuzzleDefinition = {
  key: "onematch",
  name: gameDisplayName("onematch"),
  category: "logic",
  timeLimitMs: ONEMATCH_TIME_MS,
  revealMs: 6_000,
  arcadeRun: true,
  generate: practiceRound,
  check: () => false,
  revealHeading: "Your run",
  IntroExample,
  Stage,
  Reveal,
  achieved,
  roundEnd: arcadeRoundEnd<OneMatchState>({ outcome: oneMatchOutcome, finishMs: ONE_MATCH_FINISH_MS, Box: OneMatchBoxView, line: oneMatchLine }),
};
