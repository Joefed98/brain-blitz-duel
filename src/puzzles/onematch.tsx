/**
 * One Match (Logic, oneMatchRev 1 and 2, Dec 2026): five boards of bombs, one burning match each. A bomb sends its blast out of its
 * own sides, and each blast sets off the first bomb in its way; find the one bomb that starts the chain that clears the
 * board, drag the match to it and let go. On Hard and Expert one bomb is loose and turns with a tap, and on Expert two burn
 * slowly, so the order things blow in matters. The sim is lib/arcade/onematch.ts; the server replays the log against the
 * stored boards and keeps its own score.
 */
import { useEffect, useMemo, useRef } from "react";

import { ArcadeCanvasStage } from "@/components/puzzles/ArcadeCanvasStage";
import { looksEndSeconds } from "@/components/puzzles/attention/looksEnd";
import { reducedMotion } from "@/lib/arcade/art.renderer";
import type { CanvasSize } from "@/lib/arcade/engine";
import { drawingLive, finishPlaqueAge } from "@/lib/arcade/finishPlaque.renderer";
import { gameSheet } from "@/lib/arcade/gameSheets.renderer";
import {
  OM_BEAT,
  OM_CHECKPOINT_INTERVAL,
  OM_INPUT,
  omBombs,
  ONE_MATCH_REV,
  ONE_MATCH_REV_CATCH,
  ONE_MATCH_REV_FIRST,
  oneMatchCheckpoint,
  oneMatchGameFor,
  oneMatchIsOver,
  oneMatchRevOf,
  oneMatchScore,
  type OneMatchBoard,
  type OneMatchLevel,
  type OneMatchState,
} from "@/lib/arcade/onematch";
import { dealOneMatch, omTries } from "@/lib/arcade/onematchDeal";
import { drawOneMatch, drawOneMatchReveal, ONE_MATCH_FINISH_MS, ONE_MATCH_SHEETS, oneMatchOutcome, oneMatchScene } from "@/lib/arcade/onematch.renderer";
import { OM_H, OM_LEAD, OM_W, omBoardPoint, oneMatchView } from "@/lib/arcade/onematchView";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { encodeOneMatchRun, ONEMATCH_TIME_MS, replayOneMatchRun, type OneMatchPuzzleData } from "@/lib/duel/onematch";
import type { PuzzleData } from "@/lib/duel/types";
import { count, type Achieved } from "@/lib/finish/achieved";
import { roundEndNow } from "@/lib/roundEnd/moment";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { playSlotOr } from "@/lib/sound";

import { oneMatchLine } from "./newGameLines";
import { OneMatchBoxView } from "./onematchBox";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";

const BG = "#0c0502";
/** Rev 2: a finger is carrying the match once it has moved this far, or stood still this long (ticks); before that it is a tap. */
const CARRY_PX = 14;
const CARRY_TICKS = 30;

/* ---------------------------------- Intro ---------------------------------- */

/** A fixed still: three bombs in a chain, the match at the one that starts it. */
function IntroExample() {
  const bomb = (x: number, y: number) => (
    <g transform={`translate(${x} ${y})`}>
      <circle r={13} fill="#1d1410" stroke="#d99a62" strokeWidth={1.4} />
      <circle r={4} fill="#d9a441" />
    </g>
  );
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <svg viewBox="0 0 180 120" width={180} height={120} aria-hidden="true" style={{ background: "#4a240f", borderRadius: 10 }}>
        <path d="M45 10V110M90 10V110M135 10V110M8 40H172M8 80H172" stroke="#1a0b05" strokeWidth={1.4} opacity={0.8} />
        <path d="M41 60H100M112 74V84" stroke="#ff9a3d" strokeWidth={8} strokeLinecap="round" />
        <path d="M41 60H100M112 74V84" stroke="#fff0c8" strokeWidth={3} strokeLinecap="round" />
        {bomb(27, 60)}
        {bomb(112, 60)}
        {bomb(112, 100)}
        <path d="M27 112L27 74" stroke="#cda46c" strokeWidth={5} strokeLinecap="round" />
        <path d="M27 76C17 66 24 56 27 46C30 56 37 66 27 76Z" fill="#ff9a3d" />
        <path d="M27 74C22 68 25 63 27 58C29 63 32 68 27 74Z" fill="#fff0c8" />
      </svg>
      <p className="text-center text-xs text-muted-foreground">Light the one bomb that sets off all the rest.</p>
    </div>
  );
}

/* ---------------------------------- Stage ---------------------------------- */

/** The head draws ahead of the thumb over the first stretch, so it is never under it. */
const leadOf = (gone: number): number => OM_LEAD * Math.min(1, 0.35 + gone / 60);

/** The sound observer: the loose bomb's turn, the match touching down, each bomb as it goes, the board's end. Display only. */
function oneMatchSounds() {
  let seen: { board: number; turns: number; burning: boolean; gone: number; told: boolean; out: boolean } | null = null;
  return {
    frame(s: OneMatchState, _running: boolean) {
      const beat = s.burn ? Math.floor(s.burn.t / OM_BEAT) : 0;
      const gone = s.burn ? s.burn.chain.when.reduce((n, q) => n + (q >= 0 && q <= beat ? 1 : 0), 0) : 0;
      const now = { board: s.i, turns: s.turns, burning: s.burn !== null, gone, told: false, out: s.out > 0 };
      if (seen && seen.board === now.board) {
        now.told = seen.told;
        if (now.turns !== seen.turns) playSlotOr("onematch.turn", "shared.celebrate.countTick", 0.4);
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
  const rev = data ? oneMatchRevOf(data) : ONE_MATCH_REV_FIRST;
  const forgiving = rev >= ONE_MATCH_REV_CATCH;
  /** The play area as last drawn (CSS px) and the board in it: a touch is worked out through the same view. */
  const area = useRef<CanvasSize>({ width: OM_W, height: OM_H });
  const on = useRef<OneMatchBoard | null>(null);
  const game = useMemo(() => {
    const g = oneMatchGameFor(level, boards ?? [], rev);
    return {
      ...g,
      draw: (ctx: CanvasRenderingContext2D, s: OneMatchState, size: CanvasSize) => {
        area.current = { width: size.width, height: size.height };
        on.current = s.boards[Math.min(s.i, s.boards.length - 1)] ?? null;
        drawingLive(() => drawStage(ctx, s, size));
      },
    };
  }, [level, boards, rev]);
  useEffect(() => ONE_MATCH_SHEETS.forEach((name) => gameSheet(name)), []);
  /** The finger down: where, and whether it has moved enough to be carrying the match. */
  const touch = useRef<{ x: number; y: number; at: number; carry: boolean; lx: number; ly: number; still: number } | null>(null);
  /** Where the match is now, sent on the next tick (one a tick, the newest). */
  const carried = useRef<{ k: number; a: number; b: number; c: number } | null>(null);
  if (!data) return null;
  return (
    <ArcadeCanvasStage
      diagKey="onematch"
      label={`${gameDisplayName("onematch")} board`}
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
      discreteTick={() => {
        // A finger held where it came down picks the match up too: the ring shows which bomb it means before anything is lit.
        const held = touch.current;
        const board = on.current;
        if (forgiving && held && board && !held.carry && ++held.still >= CARRY_TICKS) {
          held.carry = true;
          const v = oneMatchView(area.current.width, area.current.height, board.w, board.h);
          return { k: OM_INPUT, ...omBoardPoint(v, board.w, board.h, held.lx, held.ly - leadOf(Math.hypot(held.lx - held.x, held.ly - held.y))), c: 1 };
        }
        const next = carried.current;
        carried.current = null;
        return next;
      }}
      // A match being carried keeps its finger: a second one takes over only from a tap.
      fingers="taps"
      pointer={(kind, x, y, at) => {
        const board = on.current;
        if (!board) return null;
        // The stage hands over a touch as a share of the whole play area; the board sits in it through one view.
        const { width, height } = area.current;
        const v = oneMatchView(width, height, board.w, board.h);
        const px = ((x / OM_W) * width - v.ox) / v.k;
        const py = ((y / OM_H) * height - v.oy) / v.k;
        if (kind === "down") {
          touch.current = { x: px, y: py, at, carry: false, lx: px, ly: py, still: 0 };
          return null;
        }
        const from = touch.current;
        if (!from) return null;
        const gone = Math.hypot(px - from.x, py - from.y);
        const send = (lead: number, c: number) => ({ k: OM_INPUT, ...omBoardPoint(v, board.w, board.h, px, py - lead), c });
        const lead = leadOf(gone);
        from.lx = px;
        from.ly = py;
        if (kind === "move") {
          if (!from.carry && gone < (forgiving ? CARRY_PX : 9)) return null;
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
        carried.current = touch.current?.carry ? { k: OM_INPUT, a: -64, b: -64, c: 0 } : null;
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
  const clean = row.blown === row.of;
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
      drawOneMatchReveal(ctx, row.board, w, h, { start: row.start, turns: mine ? row.turns : row.win.turns, mine, ring: mine && clean ? -1 : row.win.start });
      // Again as the pictures arrive.
      if (left-- > 0 && !ONE_MATCH_SHEETS.every((name) => gameSheet(name))) timer = window.setTimeout(paint, 120);
    };
    paint();
    return () => window.clearTimeout(timer);
  }, [row, mine, clean]);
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
  if (!rows) return null;
  const clean = rows.filter((r) => r.blown === r.of).length;
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center gap-2" data-onematch-reveal="">
      <div className="flex w-full flex-wrap items-start justify-center gap-x-2 gap-y-3" style={{ maxWidth: 380 }}>
        {rows.map((row, i) => (
          <figure key={i} className="m-0 flex flex-col items-center" style={{ width: "calc((100% - 16px) / 3)" }} aria-label={`Board ${i + 1}: ${row.blown} of ${row.of} bombs`}>
            <BoardPicture row={row} mine={row.start >= 0} />
            <figcaption className="text-center text-sm font-semibold" style={{ color: row.blown === row.of ? "var(--jz-gold-ink)" : "var(--jz-text-2)" }}>{`${row.blown} of ${row.of}`}</figcaption>
          </figure>
        ))}
      </div>
      <p className="w-full whitespace-normal break-words text-center text-sm font-semibold text-foreground">
        {clean === rows.length ? "Every board cleared" : "Your start is white · A winning start is ringed in gold"}
      </p>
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
