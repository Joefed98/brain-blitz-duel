/**
 * Circuit Duel's stage, reveal and intro example (circuitRev 1, Dec 2026; docs/arcade-standard/circuit.md), the first
 * half: written, unregistered. Nothing imports it yet; the second half registers `circuitPuzzleParts` (with key
 * "circuit", its category and `generateCircuit`). An unregistered stage reads its puzzle through `circuitDealOf` (the
 * PuzzleData union doesn't name it yet).
 *
 * Input: a tap on a tile turns it (kind 1, its column and row); the OVERDRIVE bar is held (kind 2, 1 on, 0 off) by its own
 * touch area laid over the bar, so one thumb can hold it while another taps tiles. The bar's wanted state is sent by the
 * stage's tick (discreteTick) whenever the sim's differs, so a lost lift never leaves overdrive stuck on. On a computer
 * the arrows move a key cursor over the board, Space turns its tile, and Shift (or O) holds overdrive.
 */
import { useMemo, useRef } from "react";
import { ArtStill } from "@/components/puzzles/ArtStill";
import { CardStill } from "@/components/puzzles/CardStill";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { puzzleLevel, type Level } from "@/lib/levels/levels";
import type { ArcadeInputEvent } from "@/lib/arcade/engine";
import {
  CT_CHECKPOINT_INTERVAL, CT_COLS, CT_DX, CT_DY, CT_INPUT_OVERDRIVE, CT_INPUT_TURN, CT_OPP, CT_ROWS, ctAccepts, ctAhead, ctCheckpoint, ctExitFor, ctIndex, ctOnBoard,
  type CtState,
} from "@/lib/arcade/circuit";
import {
  CT_BG, CT_OD_BOX, CT_WORLD_H, CT_WORLD_W, circuitArtGame, circuitScene, ctCellAt, ctNewView, ctOnOverdrive, drawCircuit,
} from "@/lib/arcade/circuit.renderer";
import { CIRCUIT_TIME_MS, circuitDealOf, encodeCircuitRun, replayCircuitRun, type CircuitResult } from "@/lib/duel/circuit";
import type { PuzzleRevealProps, PuzzleStageProps } from "./types";

export const CIRCUIT_NAME = "Circuit Duel";

/** A small autopilot for the intro still only: turn the tile ahead until it takes the pulse and keeps it on the board. */
function stillPilot(s: CtState): ArcadeInputEvent | null {
  const ahead = ctAhead(s);
  if (!ahead || s.tick % 3 !== 0) return null;
  const from = s.pulse ? CT_OPP[s.pulse.to]! : s.src.side;
  const m = s.grid[ctIndex(ahead.x, ahead.y)]!;
  const out = ctAccepts(m, from) ? ctExitFor(m, from) : 0;
  const ok = out !== 0 && ctOnBoard(ahead.x + CT_DX[out]!, ahead.y + CT_DY[out]!);
  return ok ? null : { t: s.tick + 1, k: CT_INPUT_TURN, a: ahead.x, b: ahead.y, c: 0, d: 0 };
}

function IntroExample() {
  const game = useMemo(() => circuitArtGame(), []);
  return (
    <ArtStill
      game={game}
      worldW={CT_WORLD_W}
      worldH={CT_WORLD_H}
      seed={7}
      ticks={420}
      input={stillPilot}
      caption="Tap a tile to turn it. Keep the pulse on the wire; hold OVERDRIVE to run it faster."
    />
  );
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data = circuitDealOf(puzzle);
  const level: Level = puzzleLevel(data);
  const view = useMemo(() => ctNewView(), []);
  const game = useMemo(() => circuitArtGame(view, level), [view, level]);
  /** The overdrive the player is holding (touch area, the canvas bar or a key); the tick sends it when the sim's differs. */
  const wantOd = useRef(false);
  const lastOdSend = useRef(-100);
  const canvasOd = useRef(false);

  const discreteTick = (state: CtState): PointerPayload | null => {
    const want = wantOd.current ? 1 : 0;
    if (want === state.od || state.tick - lastOdSend.current < 3) return null;
    lastOdSend.current = state.tick;
    return { k: CT_INPUT_OVERDRIVE, a: want, b: 0, c: 0 };
  };

  const pointer = (kind: "down" | "move" | "up", x: number, y: number): PointerPayload | null => {
    if (kind === "down") {
      if (ctOnOverdrive(x, y)) {
        canvasOd.current = true;
        wantOd.current = true;
        return null;
      }
      const cell = ctCellAt(x, y);
      return cell ? { k: CT_INPUT_TURN, a: cell.x, b: cell.y, c: 0 } : null;
    }
    if (kind === "up" && canvasOd.current) {
      canvasOd.current = false;
      wantOd.current = false;
    }
    return null;
  };

  const b = CT_OD_BOX;
  const pct = (v: number, of: number) => `${(100 * v) / of}%`;

  return (
    <ArcadeCanvasStage
      diagKey="circuit"
      label={`${CIRCUIT_NAME}: tap a tile to turn it, hold the overdrive bar to run the pulse faster`}
      background={CT_BG}
      fitWorld
      scene={circuitScene}
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={CT_WORLD_W}
      worldH={CT_WORLD_H}
      game={game}
      checkpoint={ctCheckpoint}
      interval={CT_CHECKPOINT_INTERVAL}
      encodeRun={encodeCircuitRun}
      discrete
      inputKind={CT_INPUT_TURN}
      pointer={pointer}
      discreteTick={discreteTick}
      overlay={
        // The OVERDRIVE bar's own touch area (over the bar the canvas draws), so it can be held while tiles are tapped.
        <div
          role="button"
          aria-label="Hold for overdrive"
          data-game-controls="overdrive"
          className="absolute touch-none select-none"
          style={{ left: pct(b.x, CT_WORLD_W), top: pct(b.y, CT_WORLD_H), width: pct(b.w, CT_WORLD_W), height: pct(b.h, CT_WORLD_H) }}
          onPointerDown={(event) => {
            event.preventDefault();
            if (locked) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            wantOd.current = true;
          }}
          onPointerUp={() => {
            wantOd.current = false;
          }}
          onPointerCancel={() => {
            wantOd.current = false;
          }}
          onLostPointerCapture={() => {
            wantOd.current = false;
          }}
          onContextMenu={(event) => event.preventDefault()}
        />
      }
      keys={(kind, key, send) => {
        if (key === "Shift" || key === "o" || key === "O") {
          wantOd.current = kind === "down";
          return true;
        }
        const moves: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
        if (kind !== "down") return key in moves || key === " ";
        if (key in moves) {
          const [dx, dy] = moves[key]!;
          const c = view.cursor ?? { x: 2, y: 3 };
          view.cursor = { x: Math.min(CT_COLS - 1, Math.max(0, c.x + dx)), y: Math.min(CT_ROWS - 1, Math.max(0, c.y + dy)) };
          return true;
        }
        if (key === " ") {
          const c = view.cursor ?? { x: 2, y: 3 };
          view.cursor = c;
          send({ k: CT_INPUT_TURN, a: c.x, b: c.y, c: 0 });
          return true;
        }
        return false;
      }}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

/** The reveal's headline for a replayed run. */
export function circuitLine(r: Pick<CircuitResult, "fresh" | "odFresh" | "best" | "burns" | "dead">): string {
  const end = r.dead ? "circuit dead" : r.burns === 0 ? "no burn-outs" : `${r.burns} burn-out${r.burns === 1 ? "" : "s"}`;
  return `${r.fresh} fresh tiles · ${r.odFresh} in overdrive · best streak ${r.best} · ${end}`;
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  const data = circuitDealOf(puzzle);
  const level = puzzleLevel(data);
  const result = useMemo(() => (data ? replayCircuitRun(data.seed, myAnswer ?? "", level) : null), [data?.seed, level, myAnswer]);
  if (!data || !result) return null;
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-2 overflow-y-auto">
      <CardStill
        width={CT_WORLD_W}
        height={CT_WORLD_H}
        shownW={170}
        caption="Your board at the end"
        draw={(ctx, size) => {
          ctx.save();
          ctx.scale(size.width / CT_WORLD_W, size.height / CT_WORLD_H);
          drawCircuit(ctx, { ...result.state, burnTick: -1 }, { width: CT_WORLD_W, height: CT_WORLD_H });
          ctx.restore();
        }}
      />
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">{circuitLine(result)}</p>
      {result.parts.map((part) => (
        <p key={part.key} className="shrink-0 text-center font-mono text-sm text-foreground">{`${part.label}: ${part.detail} · ${part.points} of ${part.max}`}</p>
      ))}
      <p className="shrink-0 text-center font-mono text-sm text-muted-foreground">The same board, tiles and sources for everyone</p>
    </div>
  );
}

/**
 * Everything a PuzzleDefinition needs but key ("circuit"), category and generate (`generateCircuit(gameSeed(...), level)`
 * from circuit.server.ts), which the second half adds beside the registry entry. `timeLimitMs` is the round's clock.
 */
export const circuitPuzzleParts = {
  name: CIRCUIT_NAME,
  timeLimitMs: CIRCUIT_TIME_MS,
  revealMs: 6_000,
  /** Graded from the replayed run, so any answer "passes" check(); the score is the server's. */
  check: () => false,
  revealHeading: "Your run",
  IntroExample,
  Stage,
  Reveal,
};

export { Stage as CircuitStage, Reveal as CircuitReveal, IntroExample as CircuitIntroExample };
